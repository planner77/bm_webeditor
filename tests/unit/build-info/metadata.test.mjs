import assert from 'node:assert/strict'
import { test } from 'vitest'
import { isProductVersion, isExactRevision, parseBuildInfo, isReleaseIdentityMatch } from '../../../scripts/build-info.mjs'

const hub = { schemaVersion: 1, app: 'HUB', productVersion: '0.1.0',
  sourceRevision: 'a'.repeat(40), buildMode: 'production', engineVersion: null }
const editor = { ...hub, app: 'DOC-A', engineVersion: '3.35.1' }

test('I32-V01 accepts canonical SemVer only', () => {
  for (const value of ['0.1.0', '1.2.3-rc.1+build.001', '1.0.0-alpha.0']) assert.equal(isProductVersion(value), true)
  for (const value of ['01.2.3', '1.2.3-01', '1.2', 'v1.2.3', '1.2.3\n', '1.2.3+', '1.2.3+한글', null]) assert.equal(isProductVersion(value), false)
})

test('I32-V01 requires exact nonzero lower-case SHA', () => {
  assert.equal(isExactRevision(hub.sourceRevision), true)
  for (const value of ['0'.repeat(40), 'A'.repeat(40), 'a'.repeat(39), 'UNKNOWN', null]) assert.equal(isExactRevision(value), false)
})

test('I32-V01 keeps product and actual engine identity separate', () => {
  assert.deepEqual(parseBuildInfo(hub), hub)
  assert.deepEqual(parseBuildInfo(editor), editor)
  assert.equal(parseBuildInfo({ ...hub, engineVersion: '3.35.1' }), null)
  assert.equal(parseBuildInfo({ ...editor, engineVersion: null }), null)
  assert.equal(parseBuildInfo({ ...editor, app: 'DOC-B' }), null)
})

test('I32-V01 rejects invalid shape or extra private fields', () => {
  const { sourceRevision, ...missing } = hub
  for (const value of [missing, null, [], { ...hub, path: '/private' }, { ...hub, schemaVersion: 2 }, { ...hub, buildMode: 'preview' }]) assert.equal(parseBuildInfo(value), null)
})

test('I32-V01 allows explicit UNKNOWN locally but rejects it for release', () => {
  const local = { ...hub, sourceRevision: 'UNKNOWN', buildMode: 'development' }
  assert.deepEqual(parseBuildInfo(local), local)
  assert.equal(isReleaseIdentityMatch(local, local), false)
  const unknownEngine = { ...editor, engineVersion: 'UNKNOWN' }
  assert.deepEqual(parseBuildInfo(unknownEngine), unknownEngine)
  assert.equal(isReleaseIdentityMatch(unknownEngine, unknownEngine), false)
})

test('I32-V01 release equality detects stale source, version, mode or app/engine', () => {
  assert.equal(isReleaseIdentityMatch(hub, hub), true)
  assert.equal(isReleaseIdentityMatch(editor, editor), true)
  for (const value of [editor, { ...hub, sourceRevision: 'b'.repeat(40) }, { ...hub, productVersion: '0.1.1' }, { ...hub, buildMode: 'development' }, { ...hub, sourceRevision: 'UNKNOWN' }]) assert.equal(isReleaseIdentityMatch(hub, value), false)
  assert.equal(isReleaseIdentityMatch(editor, { ...editor, engineVersion: '3.35.2' }), false)
})
