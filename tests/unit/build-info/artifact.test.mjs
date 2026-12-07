import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, test } from 'vitest'
import { artifactHash, buildInfoAsset, buildRevision, expectedBuildInfo, previewBuild, previewBuildInfo,
  requireReleaseBuildInfo } from '../../../scripts/build-artifact.mjs'

const revision = 'a'.repeat(40)
const identity = { schemaVersion: 1, app: 'HUB', productVersion: '0.1.0', sourceRevision: revision,
  buildMode: 'production', engineVersion: null }
const temp = []
afterEach(() => {
  for (const path of temp.splice(0)) rmSync(path, { recursive: true, force: true })
})
function folder() {
  const path = mkdtempSync(join(tmpdir(), 'bm-build-info-'))
  temp.push(path)
  return path
}
function write(root, path, bytes) {
  const file = join(root, path)
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, bytes)
}
const json = (root, path, value) => write(root, path, JSON.stringify(value))

test('I32-V02 derives exact clean commits and rejects mismatched or dirty release arguments', () => {
  const root = folder()
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim()
  git('init', '-q')
  json(root, 'package.json', { version: '0.1.0' })
  git('add', 'package.json')
  const commit = (...args) => git('-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.invalid', 'commit', '-qm', 'Synthetic', ...args)
  const release = sha => ({ BM_SOURCE_REVISION: sha, BM_PRODUCT_VERSION: '0.1.0' })
  commit()
  const first = git('rev-parse', 'HEAD')
  assert.equal(buildRevision(root), first)
  assert.equal(buildRevision(root, release(first)), first)
  commit('--allow-empty')
  const second = git('rev-parse', 'HEAD')
  assert.notEqual(first, second)
  assert.equal(buildRevision(root), second)
  assert.throws(() => buildRevision(root, release(first)))
  assert.throws(() => buildRevision(root, { ...release(second), BM_PRODUCT_VERSION: '0.1.1' }))
  write(root, 'untracked', 'synthetic drift')
  assert.equal(buildRevision(root), 'UNKNOWN')
  assert.throws(() => buildRevision(root, release(second)))
  const archive = folder()
  json(archive, 'package.json', { version: '0.1.0' })
  assert.equal(buildRevision(archive), 'UNKNOWN')
  assert.throws(() => buildRevision(archive, release('0'.repeat(40))))
})

test('I32-V02 verifies product manifests and the installed DOC-A engine independently', () => {
  const root = folder()
  const dependencies = { '@tiptap/core': '3.35.1' }
  const app = { version: '0.1.0', dependencies }
  const lock = { version: '0.1.0', packages: { '': { version: '0.1.0' },
    'apps/doc-tiptap': app, 'apps/benchmark': { version: '0.1.0' },
    'node_modules/@tiptap/core': { version: '3.35.1' },
  } }
  json(root, 'package.json', { version: '0.1.0' })
  json(root, 'package-lock.json', lock)
  json(root, 'apps/doc-tiptap/package.json', app)
  json(root, 'apps/benchmark/package.json', { version: '0.1.0' })
  const core = 'node_modules/@tiptap/core/package.json'
  json(root, core, { name: '@tiptap/core', version: '3.35.1' })
  assert.deepEqual(expectedBuildInfo(root, 'hub', 'production', revision), identity)
  const dev = expectedBuildInfo(root, 'doc-a', 'development', 'UNKNOWN')
  assert.equal(dev.engineVersion, '3.35.1')
  assert.equal(dev.sourceRevision, 'UNKNOWN')
  json(root, core, { name: '@tiptap/core', version: '3.35.2' })
  assert.equal(expectedBuildInfo(root, 'doc-a', 'production', revision).engineVersion, 'UNKNOWN')
  json(root, 'package-lock.json', { ...lock, version: '0.1.1' })
  assert.throws(() => expectedBuildInfo(root, 'hub', 'production', revision))
})

test('I32-V03 checks complete artifact hashes and rejects missing, invalid and stale release markers', () => {
  const dist = folder()
  const html = '<!DOCTYPE html><title>Synthetic</title>'
  const chunk = 'synthetic chunk'
  write(dist, 'index.html', html)
  write(dist, 'assets/entry.js', chunk)
  function marker({ info = identity, build = revision, assets, writeInfo = true } = {}) {
    const encoded = JSON.stringify(info)
    if (writeInfo) write(dist, buildInfoAsset, encoded)
    json(dist, 'feedback-build.json', { build, assets: assets ?? [
      ['index.html', artifactHash(html)], ['assets/entry.js', artifactHash(chunk)],
      [buildInfoAsset, artifactHash(encoded)],
    ] })
  }
  marker()
  assert.deepEqual(requireReleaseBuildInfo(dist, identity), identity)
  const stale = { ...identity, sourceRevision: 'b'.repeat(40) }
  marker({ info: stale, build: stale.sourceRevision })
  assert.equal(previewBuildInfo(dist, identity)?.sourceRevision, stale.sourceRevision)
  assert.throws(() => requireReleaseBuildInfo(dist, identity))
  marker({ info: stale })
  assert.equal(previewBuildInfo(dist, identity), null)
  assert.equal(previewBuild(dist, identity), 'UNKNOWN')
  marker({ info: { ...identity, extra: 'synthetic' } })
  assert.equal(previewBuildInfo(dist, identity), null)
  marker({ info: { ...identity, app: 'DOC-A', engineVersion: '3.35.1' } })
  assert.equal(previewBuildInfo(dist, identity), null)
  marker({ assets: [['index.html', artifactHash(html)], ['index.html', artifactHash(html)]] })
  assert.equal(previewBuildInfo(dist, identity), null)
  marker({ assets: [['index.html', artifactHash(html)], ['../outside', artifactHash(html)]] })
  assert.equal(previewBuildInfo(dist, identity), null)
  marker()
  write(dist, 'assets/entry.js', chunk + ' drift')
  assert.equal(previewBuildInfo(dist, identity), null)
  write(dist, 'assets/entry.js', chunk)
  rmSync(join(dist, buildInfoAsset))
  assert.equal(previewBuildInfo(dist, identity), null)
  marker({ writeInfo: false, assets: [['index.html', artifactHash(html)], ['assets/entry.js', artifactHash(chunk)]] })
  assert.equal(previewBuildInfo(dist, identity), null)
  assert.equal(previewBuild(dist, identity), revision)
  rmSync(join(dist, 'feedback-build.json'))
  assert.equal(previewBuildInfo(dist, identity), null)
})
