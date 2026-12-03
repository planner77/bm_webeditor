import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  copyFileSync, chmodSync, lstatSync, mkdirSync, readFileSync, readdirSync, readlinkSync, watch,
} from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { blockedPackage, checkRuntimeSource } from '../admission-boundary.mjs'

export const sha = value => createHash('sha256').update(value).digest('hex')
export const digest = value => sha(JSON.stringify(value))
export const readJson = file => JSON.parse(readFileSync(file, 'utf8'))
export const fileHash = file => sha(readFileSync(file))
export const criteriaPath = 'packages/fixtures/data/v1/criteria.json'
// Issue #13 adds only the existing @bm/exchange workspace edge to DOC-A.
const docAExtendedLock = '6722878df0fcba0d607bd7c3377dcaad5d02b5ea42b4bbae253ab50c3a9ce531'
// Issue #20 adds the DOC-A-only OSS Markdown package and its Marked dependency.
const docAExportLock = '79f7153d463cfea64cc8905f5e59227d84c90382cfb7f8aa7bd544be1368e079'
const approved = {
  'package-lock.json': '3fbb32614218ae963026b4b81966d657035a6c952b54374cc37eab5cd01ab019',
  [criteriaPath]: 'fe4f838fe83736857d8a90ec1b0e8d57a7d24e7930873526b87aad8d2d92b6b9',
  '.npmrc': '4e2023d3d3f218f0a389b340669dc3884bd110bd2b5c1ac9350e2783ecc919a7',
  'packages/ui/src/admission.ts': '015333b78c059f28d33bb32f67ae175693756784a69fcb39413598a4f72e0b36',
}

export function git(root, ...args) {
  return execFileSync('git', ['-C', root, ...args], { encoding: 'buffer', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 32 * 1024 * 1024 })
}

function fields(bytes) {
  const decoded = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes)
  if (decoded && !decoded.endsWith('\0')) throw new Error('Incomplete Git path list')
  return decoded.split('\0').slice(0, -1)
}

function safeSource(root, path) {
  const components = path.split('/')
  if (components.some(part => !part || ['.', '..', '.git'].includes(part.toLowerCase()))) {
    throw new Error('Unsupported source path')
  }
  let file = root
  for (const [index, part] of components.entries()) {
    file = join(file, part)
    try {
      const stat = lstatSync(file)
      if (index < components.length - 1 ? !stat.isDirectory() : !stat.isFile()) {
        throw new Error('Source contains a symlink, gitlink or unsupported file type')
      }
    } catch (error) {
      if (error.code === 'ENOENT') return null
      throw error
    }
  }
  return file
}

export function changedPaths(bytes) {
  const entries = fields(bytes)
  const changes = []
  for (let i = 0; i < entries.length;) {
    const status = entries[i++]
    const width = /^[RC]/.test(status) ? 2 : 1
    const paths = entries.slice(i, i += width)
    if (paths.length !== width || !/^[ACDMRTUXB]/.test(status)) throw new Error('Malformed Git change list')
    changes.push({ status, paths })
  }
  return changes
}

export function sourceState(root, base) {
  const head = git(root, 'rev-parse', 'HEAD').toString().trim()
  git(root, 'merge-base', '--is-ancestor', base, head)
  const index = git(root, 'ls-files', '--stage', '-z')
  if (fields(index).some(row => !/^100(?:644|755) [a-f0-9]+ 0\t/.test(row))) {
    throw new Error('Unmerged index, symlink or submodule')
  }
  const untracked = fields(git(root, 'ls-files', '--others', '--exclude-standard', '-z'))
  const tracked = fields(git(root, 'ls-files', '-z'))
  const basePaths = fields(git(root, 'ls-tree', '-r', '--name-only', '-z', base))
  const paths = [...new Set([...tracked, ...basePaths, ...untracked])].sort()
  const files = paths.map(path => {
    const file = safeSource(root, path)
    return [path, file ? lstatSync(file).mode & 0o111 : null, file ? fileHash(file) : null]
  })
  const diff = args => changedPaths(git(root, 'diff', '--name-status', '--no-ext-diff', '-M', '-C', '-z', ...args))
  const changes = [...diff([base, 'HEAD']), ...diff(['--cached']), ...diff([]),
    ...untracked.map(path => ({ status: '?', paths: [path] }))]
  const hashes = Object.fromEntries(files.map(([path, , hash]) => [path, hash]))
  return {
    base, head, changes, files,
    hash: digest({ files, index: sha(index), head }),
    lock: hashes['package-lock.json'],
    criteria: hashes[criteriaPath],
    fixtures: digest(files.filter(([path]) => path.startsWith('packages/fixtures/data/'))),
    registry: digest(files.filter(([path]) => path.startsWith('scripts/verify/'))),
    hashes,
  }
}

export function snapshot(root, target, files) {
  for (const [path, mode, hash] of files) {
    if (hash === null) continue
    const file = safeSource(root, path)
    if (!file) throw new Error('Source disappeared while copying')
    const to = join(target, path)
    mkdirSync(dirname(to), { recursive: true, mode: 0o700 })
    copyFileSync(file, to)
    chmodSync(to, 0o600 | mode)
    if (fileHash(to) !== hash) throw new Error('Source changed while copying')
  }
}

const generated = /^(?:[.]local\/feedback(?:\/|$)|output(?:\/|$)|(?:node_modules|(?:apps|packages)\/[^/]+\/node_modules)(?:\/|$)|apps\/(?:benchmark|doc-tiptap)\/dist(?:\/|$))/

export function checkSnapshot(root, files) {
  const expected = new Set(files.filter(([, , hash]) => hash !== null).map(([path]) => path))
  const observed = treeRecords(root, path => generated.test(path))
  if (observed.length !== expected.size || observed.some(([path]) => !expected.has(path))) return false
  return files.every(([path, mode, hash]) => {
    const file = safeSource(root, path)
    return hash === null ? file === null : file && fileHash(file) === hash && (lstatSync(file).mode & 0o111) === mode
  })
}

export function watchSource(root, files, callback, watchIndex = false) {
  const paths = files.filter(([, , hash]) => hash !== null).map(([path]) => join(root, path))
  if (watchIndex) paths.push(resolve(root, git(root, 'rev-parse', '--git-path', 'index').toString().trim()))
  const grouped = Map.groupBy(paths, dirname)
  const watchers = []
  try {
    for (const [dir, list] of grouped) {
      const names = new Set(list.map(path => relative(dir, path)))
      const handle = watch(dir, { persistent: false }, (_event, name) => {
        if (!name || names.has(name)) callback()
      })
      handle.on('error', callback)
      watchers.push(handle)
    }
  } catch (error) {
    for (const handle of watchers) handle.close()
    throw error
  }
  return () => { for (const handle of watchers) handle.close() }
}

export function treeRecords(root, ignore = () => false, dir = root) {
  return readdirSync(dir).sort().flatMap(name => {
    const file = join(dir, name)
    const path = relative(root, file)
    if (ignore(path)) return []
    const stat = lstatSync(file)
    if (stat.isDirectory()) return treeRecords(root, ignore, file)
    if (stat.isSymbolicLink()) return [[path, 'link', readlinkSync(file)]]
    if (!stat.isFile()) throw new Error('Unsupported evidence file type')
    return [[path, stat.size, fileHash(file), stat.mode & 0o111]]
  })
}

export function validateAdmission(root, source) {
  for (const [path, expected] of Object.entries(approved)) {
    const actual = source.hashes[path]
    if (actual !== expected && !(path === 'package-lock.json' && [docAExtendedLock, docAExportLock].includes(actual))) {
      throw new Error('Foundation approval drift: ' + path)
    }
  }
  const lock = readJson(join(root, 'package-lock.json'))
  const workspaces = Object.keys(lock.packages).filter(path => /^(apps|packages)\//.test(path))
  const lifecycle = ['preinstall', 'install', 'postinstall', 'prepublish', 'preprepare', 'prepare', 'postprepare']
  const fields = ['name', 'version', 'dependencies', 'devDependencies', 'optionalDependencies', 'peerDependencies']
  for (const path of ['', ...workspaces]) {
    const pkg = readJson(join(root, path, 'package.json'))
    const locked = lock.packages[path]
    if (fields.some(key => digest(pkg[key] ?? null) !== digest(locked[key] ?? null)) ||
        lifecycle.some(key => Object.hasOwn(pkg.scripts ?? {}, key)) ||
        digest(pkg.workspaces ?? null) !== digest(locked.workspaces ?? null) ||
        Object.keys(pkg).some(key => ['overrides', 'bundleDependencies', 'bundledDependencies'].includes(key))) {
      throw new Error('Unapproved package manifest: ' + (path || '.'))
    }
  }
  for (const [path, , hash] of source.files) {
    if (!hash) continue
    if (/^(apps|packages)\/[^/]+\/package\.json$/.test(path) && !workspaces.includes(dirname(path))) {
      throw new Error('Unapproved workspace')
    }
    if (/(^|\/)\.npmrc$/.test(path) && path !== '.npmrc') throw new Error('Unapproved npm configuration')
    if (!/^(apps|packages)\/[^/]+\/src\/.*\.[cm]?[jt]sx?$/.test(path)) continue
    const area = path.startsWith('apps/doc-tiptap/') ? 'doc-a' : path.startsWith('packages/exchange/') ? 'exchange' : 'common'
    if (blockedPackage.test(path) || checkRuntimeSource(readFileSync(join(root, path), 'utf8'), area, path).length) {
      throw new Error('Runtime source outside Foundation admission: ' + path)
    }
  }
}
