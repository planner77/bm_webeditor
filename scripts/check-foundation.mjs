import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseSync } from 'vite'
import { blockedPackage, checkRuntimeSource, extendedModule } from './admission-boundary.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const sourceOnly = process.argv.includes('--source')
const read = path => readFileSync(join(root, path), 'utf8')
const json = path => JSON.parse(read(path))
const policy = [
  ['apps/benchmark', 'hub'], ['apps/doc-tiptap', 'doc-a'], ['packages/ui', 'common'],
  ['packages/exchange', 'exchange'], ['packages/fixtures', 'common'], ['packages/contracts', 'common'],
]
const installed = execFileSync('npm', ['ls', '--all', '--parseable'], { cwd: root, encoding: 'utf8' }).trim().split('\n')
const lock = json('package-lock.json')
assert.equal(lock.lockfileVersion, 3)
assert.deepEqual(Object.keys(lock.packages).filter(path => /^(?:apps|packages)\//.test(path)).sort(), policy.map(([path]) => path).sort())
for (const [directory, info] of Object.entries(lock.packages)) {
  assert(!blockedPackage.test(directory) && !blockedPackage.test(info.name ?? ''), 'Forbidden lock entry: ' + directory)
  if (directory.includes('node_modules/') && !info.link) {
    const nodePackage = directory.split('node_modules/').at(-1)
    const installedManifest = join(root, directory, 'package.json')
    assert(/^https:\/\/registry\.npmjs\.org\//.test(info.resolved) && /^sha(?:512|1)-/.test(info.integrity),
      'Missing official SRI at ' + directory)
    if (existsSync(installedManifest)) {
      const pkg = json(join(directory, 'package.json'))
      assert.equal(pkg.name, info.name ?? nodePackage)
      assert.equal(pkg.version, info.version)
    } else assert(info.optional || info.devOptional, 'Missing mandatory path: ' + directory)
  }
}
for (const path of installed) assert(!blockedPackage.test(relative(root, path)), 'Forbidden installed package')
for (const [path] of [['', 'tools'], ...policy]) {
  const pkg = json(join(path, 'package.json'))
  for (const [name, version] of Object.entries({ ...pkg.dependencies, ...pkg.devDependencies, ...pkg.peerDependencies })) {
    assert(/^\d+\.\d+\.\d+$/.test(version) && !blockedPackage.test(name), 'Direct version outside approval: ' + name)
    const resolved = lock.packages['node_modules/' + name]
    assert.equal(resolved.link ? lock.packages[resolved.resolved].version : resolved.version, version)
    if (name.startsWith('@tiptap/')) assert.equal(path, 'apps/doc-tiptap')
  }
}
function* files(folder) {
  for (const name of readdirSync(join(root, folder))) {
    const path = join(folder, name)
    if (statSync(join(root, path)).isDirectory()) yield* files(path)
    else yield path
  }
}
for (const [folder, area] of policy) {
  for (const path of files(join(folder, 'src'))) {
    const source = read(path)
    const violations = checkRuntimeSource(source, area, relative(root, path).replaceAll('\\', '/'), parseSync)
    assert.deepEqual(violations, [], path)
    if (/\.css$/.test(path)) assert(!/\b(?:url\s*\(|@import\b)/i.test(source), 'External CSS source: ' + path)
  }
  if (folder.startsWith('apps/')) {
    const html = read(join(folder, 'index.html'))
    assert(!/(?:src|href)\s*=\s*['"](?:https?:)?\/\//i.test(html), 'External HTML resource: ' + folder)
  }
}
const classified = [
  ["import CKEditor from 'ckeditor5'", 'hub'], ["export * from '@univerjs/presets'", 'doc-a'],
  ["import '@fortune-sheet/core'", 'hub'], ["import { Page } from '@tiptap-pro/extension-pages'", 'doc-a'],
  ["import '@tiptap/extension-pages'", 'doc-a'], ["import '@tiptap/core'", 'hub'],
  ["import { createClipboardAdapter } from '@bm/exchange'", 'doc-a'],
  ["fetch('/api/feedback/v1/session')", 'common'],
  ["const endpoint = '/api/feedback/v1/'; fetch(endpoint + other)", 'common', 'packages/ui/src/feedback/client.ts'],
  ["import './extended/entry'", 'doc-a', 'apps/doc-tiptap/src/main.tsx'],
  ["import 'parse5'", 'doc-a', 'apps/doc-tiptap/src/extended/entry.tsx'],
  ["import '@bm/exchange/private'", 'doc-a', 'apps/doc-tiptap/src/extended/entry.tsx'],
  ["import(location.search)", 'doc-a'], ["import('./editor')", 'hub'],
  ["import('https://fixture.invalid/example.js')", 'doc-a'], ["import.meta.glob('./engine/*.ts')", 'doc-a'],
]
for (const [sample, area, file] of classified) assert(checkRuntimeSource(sample, area, file, parseSync).length > 0, 'Missed policy negative')
const docEntry = 'apps/doc-tiptap/src/main.tsx'
assert.deepEqual(checkRuntimeSource("void import('./editor'); void import('./extended/entry')", 'doc-a', docEntry), [])
assert.deepEqual(checkRuntimeSource("import { readPaste } from '@bm/exchange/browser'", 'doc-a', 'apps/doc-tiptap/src/extended/entry.tsx'), [])
if (!sourceOnly) {
  for (const [folder, area] of policy.slice(0, 2)) {
    for (const notice of ['LICENSE', 'THIRD_PARTY_NOTICES.txt']) {
      assert.equal(read(join(folder, 'dist', notice)), read(notice), 'Build notice drift: ' + notice)
    }
    const graph = json(join(folder, 'dist/module-graph.json'))
    assert(graph.length && graph.some(path => /react-dom\//.test(path)))
    const tiptap = graph.some(path => /\/node_modules\/@tiptap\/core\//.test(path))
    assert.equal(tiptap, area === 'doc-a')
    for (const path of graph) assert(!/scripts\/(?:local-feedback|local-exchange)\//.test(path) &&
      !blockedPackage.test(path) && (area === 'doc-a' || !extendedModule.test(path) && !path.includes('@tiptap/')), 'Forbidden bundled module: ' + path)
    const modes = json(join(folder, 'dist/mode-graphs.json'))
    assert.deepEqual(Object.keys(modes), area === 'doc-a' ? ['NATIVE', 'EXTENDED'] : ['HUB'])
    for (const mode of Object.values(modes)) {
      assert(mode.modules.length && mode.modules.every(path => graph.includes(path)))
      assert(mode.chunks.length && mode.chunks.every(path => /^assets\/[a-zA-Z0-9_.-]+\.js$/.test(path) && existsSync(join(folder, 'dist', path))))
    }
    assert(!(modes.NATIVE ?? modes.HUB).modules.some(path => extendedModule.test(path)))
    if (modes.EXTENDED) assert(modes.EXTENDED.modules.some(path => /node_modules\/parse5\//.test(path)))
    for (const path of files(join(folder, 'dist'))) {
      const text = read(path)
      assert(!/\b(?:https?:)?\/\/[^ '"<>]+\/(?:assets|scripts)\//i.test(text), 'Unexpected external asset prefix: ' + path)
    }
  }
}
console.log(`Foundation policy: ${policy.length} workspaces, ${installed.length - 1} installed graph paths, ${classified.length} negatives, ${sourceOnly ? 'source graph' : 'source and production graphs'}`)
