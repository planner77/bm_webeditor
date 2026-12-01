import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'

const readJson = file => JSON.parse(readFileSync(file, 'utf8'))
const digest = bytes => createHash('sha256').update(bytes).digest('hex')
const out = resolve(process.argv[2] ?? '.local/evidence/licenses')
const cache = process.env.npm_config_cache
const root = new URL('../', import.meta.url).pathname
const npmDir = resolve(dirname(process.execPath), '../lib/node_modules/npm')
const require = createRequire(join(npmDir, 'package.json'))
const pacote = require('pacote')
const tar = require('tar')
const lock = readJson(join(root, 'package-lock.json'))
const archives = join(out, 'archives')
mkdirSync(archives, { recursive: true })
const licenseName = /(?:^|\/)(?:copying|copyright|licen[cs]e|notice|third[-_ ]?party[-_ ]?licen[cs]e)(?:$|[._ -][^/]*$)/i
const notices = new Map()
const entries = new Map()

for (const [path, meta] of Object.entries(lock.packages)) {
  if (!meta.integrity) continue
  const name = meta.name ?? path.split('node_modules/').at(-1)
  const id = name + '@' + meta.version
  const current = entries.get(id) ?? {
    id, name, version: meta.version, source: meta.resolved, integrity: meta.integrity, license: meta.license,
    keys: [], production: false, optional: [], installed: [],
  }
  assert.equal(current.integrity, meta.integrity)
  assert.equal(current.source, meta.resolved)
  current.keys.push(path)
  current.production ||= meta.dev !== true
  if (meta.optional || meta.devOptional) current.optional.push(path)
  if (existsSync(join(root, path, 'package.json'))) current.installed.push(path)
  entries.set(id, current)
}

const inventory = [...entries.values()].sort((a, b) => a.id < b.id ? -1 : a.id === b.id ? 0 : 1)
let next = 0
async function worker() {
  for (let i; (i = next++) < inventory.length;) {
    const item = inventory[i]
    assert.match(item.source, /^https:\/\/registry\.npmjs\.org\//)
    const archive = join(archives, digest(item.id) + '.tgz')
    const dist = await pacote.tarball.file(item.source, archive, { integrity: item.integrity, cache, preferOffline: true })
    assert.equal(dist.integrity, item.integrity, item.id)
    const files = new Map()
    let manifest
    await tar.t({
      file: archive,
      onentry(entry) {
        const isManifest = /^[^/]+\/package\.json$/.test(entry.path)
        if (entry.type !== 'File' || !(isManifest || licenseName.test(entry.path))) return
        const pieces = []
        entry.on('data', piece => pieces.push(piece))
        entry.on('end', () => {
          const bytes = Buffer.concat(pieces)
          if (isManifest) manifest = JSON.parse(bytes.toString('utf8'))
          else files.set(entry.path, bytes)
        })
      },
    })
    assert.equal(manifest?.name, item.name, item.id)
    assert.equal(manifest?.version, item.version, item.id)
    assert.equal(manifest?.license, item.license, item.id)
    assert(['MIT', 'Apache-2.0', 'BSD-3-Clause', 'BSD-2-Clause', 'ISC', 'MPL-2.0'].includes(item.license), 'License outside approved investigation: ' + item.id)
    assert(!item.production || item.license !== 'MPL-2.0', 'MPL needs separate production review: ' + item.id)
    item.repository = manifest.repository ?? null
    item.platform = { os: manifest.os, cpu: manifest.cpu, libc: manifest.libc }
    item.engines = manifest.engines ?? {}
    item.lifecycle = Object.keys(manifest.scripts ?? {}).filter(key => ['preinstall', 'install', 'postinstall'].includes(key))
    item.files = [...files].sort(([a], [b]) => a < b ? -1 : a === b ? 0 : 1)
      .map(([path, bytes]) => ({ path, sha256: digest(bytes), size: bytes.length }))
    notices.set(item.id, files)
  }
}
await Promise.all(Array.from({ length: 8 }, worker))

const letterPath = /\/(?:licen[cs]e|copying)(?:[._ -]|$)/i
function packageNotices(item) {
  const files = notices.get(item.id)
  if ([...files.keys()].some(path => letterPath.test(path))) return files
  // #2 found that the platform bindings share Rolldown's release LICENSE and bundled third-party terms.
  if (/^@rolldown\/binding-/.test(item.name)) {
    const upstream = notices.get('rolldown@' + item.version)
    assert(upstream?.size && [...upstream.keys()].some(path => letterPath.test(path)), item.id)
    item.noticeSource = 'rolldown@' + item.version
    return upstream
  }
  return files
}
const unresolved = []
for (const item of inventory) {
  if (![...packageNotices(item).keys()].some(path => letterPath.test(path))) unresolved.push(item.id)
}
writeFileSync(join(out, 'inventory.json'), JSON.stringify(inventory, null, 2) + '\n')
console.log(JSON.stringify({
  registryPackages: inventory.length, productionPackages: inventory.filter(item => item.production).length,
  installedPackages: inventory.filter(item => item.installed.length).length,
  absentOptional: inventory.filter(item => !item.installed.length).length,
  unresolved, inventoryHash: digest(readFileSync(join(out, 'inventory.json'))),
}, null, 2))
assert.deepEqual(unresolved, [])
const aggregate = inventory.filter(item => item.production).map(item => {
  const files = packageNotices(item)
  const contents = [...files].sort(([a], [b]) => a < b ? -1 : a === b ? 0 : 1).map(([name, bytes]) =>
    `${name}\n${bytes.toString('utf8').replaceAll('\r\n', '\n').trimEnd()}\n`)
  return `\n=== ${item.id} (${item.license}) ===\n${item.source}\n\n${contents.join('\n')}`
})
const notice = 'BM Web Editor Foundation runtime dependencies\n' +
  'These upstream terms accompany the production npm graph. The project LICENSE applies to project code.\n' +
  aggregate.join('')
const generated = join(out, 'THIRD_PARTY_NOTICES.txt')
writeFileSync(generated, notice)
const published = join(root, 'THIRD_PARTY_NOTICES.txt')
if (existsSync(published)) assert.equal(readFileSync(published, 'utf8'), notice, 'Runtime NOTICE drift')
console.log('Runtime NOTICE SHA-256: ' + digest(notice))
