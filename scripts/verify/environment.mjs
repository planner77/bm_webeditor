import { accessSync, constants, existsSync, readFileSync, readlinkSync, realpathSync } from 'node:fs'
import { arch, cpus, homedir, platform, release, totalmem } from 'node:os'
import { delimiter, dirname, isAbsolute, join, resolve } from 'node:path'
import { commandOutput } from './process.mjs'
import { digest, fileHash, sha, treeRecords } from './source.mjs'

const tools = ['node', 'npm', 'python3', 'git', 'ip', 'unshare', 'flock', 'fc-match', 'gh', 'pdftotext', 'pdffonts', 'pdfimages', 'pdftoppm']
export function environment() {
  if (platform() !== 'linux' || process.version !== 'v24.22.3') throw new Error('Foundation requires Linux and Node 24.22.3')
  const path = (process.env.PATH ?? '').split(delimiter).filter(item => isAbsolute(item))
  if (!path.length) throw new Error('Executable PATH unavailable')
  const executables = Object.fromEntries(tools.map(name => {
    const file = path.map(dir => join(dir, name)).find(candidate => {
      try { accessSync(candidate, constants.X_OK); return true } catch { return false }
    })
    if (!file) throw new Error('Missing executable: ' + name)
    return [name, realpathSync(file)]
  }))
  if (executables.node !== realpathSync(process.execPath)) throw new Error('Child Node differs from runner Node')
  const toolEnv = { PATH: path.join(delimiter), LANG: 'C.UTF-8', LC_ALL: 'C.UTF-8', TZ: 'UTC' }
  if (commandOutput(['npm', '--version'], { env: toolEnv }) !== '11.19.1') throw new Error('Foundation requires npm 11.19.1')
  const browser = realpathSync(resolve(process.env.PLAYWRIGHT_BROWSERS_PATH ?? join(homedir(), '.cache/ms-playwright')))
  const cache = realpathSync(resolve(process.env.npm_config_cache ?? join(homedir(), '.npm')))
  const browserDir = join(browser, 'chromium_headless_shell-1255')
  const shell = join(browserDir, 'chrome-headless-shell-linux64', 'chrome-headless-shell')
  if (!existsSync(shell)) throw new Error('Pinned Playwright Chromium revision 1255 is unavailable')
  const npmTree = dirname(dirname(executables.npm))
  const fonts = ['sans-serif', 'sans-serif:lang=ko', 'sans-serif:lang=vi'].map(pattern =>
    commandOutput(['fc-match', '-f', '%{file}', pattern], { env: toolEnv }))
  const parentNamespace = readlinkSync('/proc/self/ns/net')
  const toolHash = () => digest(Object.values(executables).map(file => fileHash(file)))
  const browserHash = () => digest(treeRecords(browserDir))
  const npmHash = () => digest(treeRecords(npmTree))
  const fontHash = () => digest(fonts.map(fileHash))
  const envInputs = () => ({
    platform: platform(), release: release(), arch: arch(), os: sha(readFileSync('/etc/os-release')),
    cpu: cpus()[0]?.model, cores: cpus().length, ram: totalmem(), tools: toolHash(), npm: npmHash(),
    browser: browserHash(), font: fontHash(), path: digest(path), connected: parentNamespace,
    cache: digest(cache), locale: toolEnv.LC_ALL, timezone: toolEnv.TZ,
  })
  const details = envInputs()
  const hash = digest(details)
  return {
    hash, details, parentNamespace,
    check: () => readlinkSync('/proc/self/ns/net') === parentNamespace && digest(envInputs()) === hash,
    // Local npm configuration and credentials are absent from product subprocesses.
    child: home => ({ ...toolEnv, HOME: home, XDG_CONFIG_HOME: join(home, 'config'),
      PLAYWRIGHT_BROWSERS_PATH: browser, npm_config_cache: cache, npm_config_userconfig: '/dev/null',
      npm_config_globalconfig: join(home, 'global.npmrc'), npm_config_update_notifier: 'false', npm_config_registry: 'https://registry.npmjs.org/',
      npm_config_fetch_retries: '0', npm_config_fund: 'false', npm_config_progress: 'false',
    }),
  }
}

export function installState(root) {
  const directories = ['node_modules', ...['apps/benchmark', 'apps/doc-tiptap', 'packages/contracts',
    'packages/fixtures', 'packages/ui', 'packages/exchange'].map(path => path + '/node_modules')]
  return digest(directories.filter(path => existsSync(join(root, path))).map(path =>
    [path, treeRecords(join(root, path), name => /(?:^|\/)\.vite(?:-temp)?(?:\/|$)/.test(name))])
    .filter(([, entries]) => entries.length))
}
