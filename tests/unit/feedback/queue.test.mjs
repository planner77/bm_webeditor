import { createHash, randomUUID } from 'node:crypto'
import { execFileSync, spawn, spawnSync } from 'node:child_process'
import { once } from 'node:events'
import { mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync, mkdirSync, statSync } from 'node:fs'
import { createServer, request } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { afterEach, expect, it } from 'vitest'
import { canonicalFeedback, feedbackMarker, feedbackRepo, validateFeedbackText } from '@bm/contracts/feedback'
import { artifactHash, previewBuild, resolveTarget, verifiedBuild } from '../../../scripts/local-feedback/context.mjs'
import { feedbackMiddleware } from '../../../scripts/local-feedback/http.mjs'
import { acceptVerifiedReceipt, openQueue } from '../../../scripts/local-feedback/queue.mjs'

const roots = []
const privateRoot = () => {
  const root = mkdtempSync(join(tmpdir(), 'bm-feedback-'))
  roots.push(root)
  return root
}
afterEach(() => { while (roots.length) rmSync(roots.pop(), { recursive: true, force: true }) })
const text = { kind: 'BUG', title: '합성 오류 tiếng Việt', description: 'Line 1\r\nLine 2\t𐐷', reproduction: '', expected: '' }
const req = { pageKey: 'document-compare', componentKey: 'candidate-shell', candidateId: 'DOC-A', caseId: 'F06-C01' }
const build = 'a'.repeat(40)
const target = resolveTarget(req, { app: 'hub', build })

it('I6-V01 resolves only registered semantic combinations and derives fixture and build metadata', () => {
  for (const [pageKey, ids, caseId] of [
    ['document-compare', ['DOC-A', 'DOC-B'], 'F06-C01'], ['sheet-compare', ['SHEET-A', 'SHEET-B'], 'F01-C01'],
  ]) for (const candidateId of ids) {
    expect(resolveTarget({ ...req, pageKey, candidateId, caseId }, { app: 'hub', build })).toMatchObject({
      candidateId, fixture: { caseId, fixtureVersion: 'v1' }, mode: 'NATIVE', engineVersion: 'UNKNOWN', build, targetScope: 'COMPONENT',
    })
  }
  for (const pageKey of ['integration-compare', 'results', 'invalid-route']) {
    const page = { pageKey, componentKey: null, candidateId: null, caseId: null }
    expect(resolveTarget(page, { app: 'hub', build })).toMatchObject({ targetScope: 'PAGE', mode: 'N/A' })
  }
  expect(resolveTarget({ ...req, pageKey: 'document-editor', componentKey: 'editor-surface' }, { app: 'doc-a', build }))
    .toMatchObject({ engineVersion: '3.35.1' })
  for (const forged of [{ ...req, candidateId: 'SHEET-B' }, { ...req, mode: 'EXTENDED' }, { ...req, componentKey: 'inner-cell' },
    { ...req, caseId: 'unknown' }, { ...req, document: 'private' }, { ...req, build }, { ...req, pageKey: 'toString' }]) {
    expect(resolveTarget(forged, { app: 'hub', build })).toBeNull()
  }
  expect(validateFeedbackText({ ...text, title: '𐐷'.repeat(160) })).toBe(true)
  expect(validateFeedbackText({ ...text, title: '𐐷'.repeat(161) })).toBe(false)
  expect(validateFeedbackText({ ...text, title: ' ' })).toBe(false)
  expect(validateFeedbackText({ ...text, title: '\ud800' })).toBe(false)
})

it('I6-V02 verifies exact canonical approval, idempotency, CAS, and reapproval after edits', () => {
  const queue = openQueue(privateRoot())
  try {
    const requestId = randomUUID()
    const item = queue.create(requestId, target, text)
    expect(queue.create(requestId, target, text)).toEqual(item)
    expect(() => queue.create(requestId, target, { ...text, title: 'Different' })).toThrow('STALE')
    const id = item.payload.feedbackId
    const preview = queue.preview(id)
    expect(preview.bytes).toBe(canonicalFeedback(preview.payload))
    expect(JSON.parse(preview.bytes)).toEqual(item.payload)
    expect(preview.hash).toBe(createHash('sha256').update(preview.bytes, 'utf8').digest('hex'))
    expect(() => queue.change(id, randomUUID(), 1, 'APPROVE', { hash: preview.hash, publicationHash: preview.publicationHash, consent: false })).toThrow('REVIEW_REQUIRED')
    expect(() => queue.change(id, randomUUID(), 1, 'APPROVE', { hash: '0'.repeat(64), consent: true })).toThrow('REVIEW_REQUIRED')
    const queued = queue.change(id, randomUUID(), 1, 'APPROVE', { hash: preview.hash, publicationHash: preview.publicationHash, consent: true })
    expect(queued).toMatchObject({ revision: 2, state: 'QUEUED', approval: { hash: preview.hash, revision: 1 }, receipt: null })
    const edited = queue.change(id, randomUUID(), 2, 'EDIT', { ...text, title: 'New title' })
    expect(edited).toMatchObject({ revision: 3, state: 'DRAFT', approval: null })
    expect(() => queue.change(id, randomUUID(), 1, 'APPROVE', { hash: preview.hash, publicationHash: preview.publicationHash, consent: true })).toThrow('STALE')
    expect(queue.preview(id).hash).not.toBe(preview.hash)
    expect(queue.change(id, randomUUID(), 3, 'CANCEL')).toMatchObject({ state: 'CANCELLED' })
    expect(() => queue.change(id, randomUUID(), 4, 'EDIT', text)).toThrow('STATE')
  } finally { queue.close() }
})

function worker(root, code, args = []) {
  const module = new URL('../../../scripts/local-feedback/queue.mjs', import.meta.url).href
  return spawn(process.execPath, ['--input-type=module', '-e', `import {openQueue} from ${JSON.stringify(module)};
    const [root, ...args] = process.argv.slice(1); const queue = openQueue(root); ${code}`, root, ...args],
  { stdio: ['ignore', 'pipe', 'pipe'] })
}

it('I6-V03 restores a committed draft after process kill, serializes writers and opens private backup', async () => {
  const root = privateRoot()
  const child = worker(root, `const row = queue.create(args[0], JSON.parse(args[1]), JSON.parse(args[2]));
    console.log(row.payload.feedbackId); setInterval(() => {}, 1e4);`, [randomUUID(), JSON.stringify(target), JSON.stringify(text)])
  const [data] = await Promise.race([
    once(child.stdout, 'data'),
    once(child, 'exit').then(([code]) => { throw new Error('Queue child exited ' + code) }),
  ])
  const id = data.toString().trim()
  child.kill('SIGKILL')
  expect((await once(child, 'exit'))[1]).toBe('SIGKILL')
  const code = `try { queue.change(args[0], args[1], 1, 'EDIT', JSON.parse(args[2])); }
    catch (error) { if (error.code !== 'STALE') throw error; process.exitCode = 7; } finally { queue.close(); }`
  const exits = await Promise.all([1, 2].map(index => once(worker(root, code,
    [id, randomUUID(), JSON.stringify({ ...text, title: 'Contender ' + index })]), 'exit')))
  expect(exits.map(([status]) => status).sort()).toEqual([0, 7])
  const queue = openQueue(root)
  try {
    expect(queue.get(id)).toMatchObject({ revision: 2, payload: { description: text.description } })
    await queue.backupTo('backup-verified.sqlite')
    await expect(queue.backupTo('backup-verified.sqlite')).rejects.toThrow('BACKUP_EXISTS')
    expect(statSync(join(root, '.local/feedback/backup-verified.sqlite')).mode & 0o777).toBe(0o600)
    const restored = openQueue(root, 'backup-verified.sqlite')
    try { expect(restored.get(id)).toEqual(queue.get(id)) }
    finally { restored.close() }
  } finally { queue.close() }
})

it('I6-V03 rejects corrupt, unknown-version, lock-held and symlink paths without replacing originals', () => {
  const root = privateRoot()
  const queue = openQueue(root)
  try {
    const item = queue.create(randomUUID(), target, text)
    const directory = join(root, '.local/feedback')
    const file = join(directory, 'queue.sqlite')
    const writer = new DatabaseSync(file)
    try {
      writer.exec('BEGIN IMMEDIATE')
      expect(() => queue.change(item.payload.feedbackId, randomUUID(), 1, 'CANCEL')).toThrow()
      expect(queue.get(item.payload.feedbackId).state).toBe('DRAFT')
      writer.exec('ROLLBACK')
    } finally { writer.close() }
    const corrupted = join(directory, 'corrupt.sqlite')
    const bytes = Buffer.from('corrupt synthetic file')
    writeFileSync(corrupted, bytes, { mode: 0o600 })
    expect(() => openQueue(root, 'corrupt.sqlite')).toThrow()
    expect(readFileSync(corrupted)).toEqual(bytes)
    const old = join(directory, 'old.sqlite')
    writeFileSync(old, '', { mode: 0o600 })
    const oldDb = new DatabaseSync(old)
    oldDb.exec('PRAGMA user_version=20')
    oldDb.close()
    expect(() => openQueue(root, 'old.sqlite')).toThrow('DB_VERSION')
    symlinkSync(file, join(directory, 'link.sqlite'))
    expect(() => openQueue(root, 'link.sqlite')).toThrow('PRIVATE_PATH')
    expect(queue.get(item.payload.feedbackId).revision).toBe(1)
  } finally { queue.close() }
  const second = privateRoot()
  mkdirSync(join(second, '.local'), { mode: 0o700 })
  symlinkSync(join(root, '.local/feedback'), join(second, '.local/feedback'))
  expect(() => openQueue(second)).toThrow('PRIVATE_PATH')
})

it('I6-V04 enforces local HTTP Origin, Fetch Metadata, CSRF, schema and request size', async () => {
  const root = privateRoot()
  const server = createServer((req, res) => { void bridge.handle(req, res, () => { res.statusCode = 404; res.end('{}') }) })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const { port } = server.address()
  const origin = 'http://127.0.0.1:' + port
  const bridge = feedbackMiddleware({ root, app: 'hub', port })
  const path = '/api/feedback/v1/'
  const standard = { 'sec-fetch-site': 'same-origin', 'sec-fetch-mode': 'cors', 'sec-fetch-dest': 'empty' }
  const call = (suffix, method = 'GET', headers = {}, body) => new Promise((resolve, reject) => {
    const raw = body && JSON.stringify(body)
    const req = request({ hostname: '127.0.0.1', port, path: path + suffix, method, headers: {
      ...standard, ...(raw && { 'content-length': Buffer.byteLength(raw), 'content-type': 'application/json' }), ...headers,
    } }, async response => {
      const chunks = []
      for await (const chunk of response) chunks.push(chunk)
      resolve({ status: response.statusCode, body: JSON.parse(Buffer.concat(chunks).toString()), headers: response.headers })
    })
    req.on('error', reject)
    req.end(raw)
  })
  try {
    const session = await call('session')
    expect(session).toMatchObject({ status: 200, headers: { 'cache-control': 'no-store' } })
    const authenticated = { origin, 'x-bm-feedback': session.body.token }
    const draft = { requestId: randomUUID(), target: req, text }
    for (const headers of [{ origin: 'null' }, { origin: 'http://127.0.0.1:1' }, { origin: undefined }, { host: 'fixture.invalid' },
      { forwarded: 'host=fixture.invalid' }, { 'sec-fetch-site': 'cross-site' }, { 'x-bm-feedback': 'wrong' }]) {
      const combined = { ...authenticated, ...headers }
      if (!combined.origin) delete combined.origin
      expect((await call('drafts', 'POST', combined, draft)).status).toBe(403)
    }
    expect((await call('drafts', 'OPTIONS', authenticated)).status).toBe(403)
    expect((await call('items')).status).toBe(403)
    expect((await call('drafts', 'POST', authenticated, { ...draft, text: { ...text, title: 'ghp_syntheticSecret123' } })).body.code).toBe('SENSITIVE')
    expect((await call('drafts', 'POST', authenticated, { ...draft, text: { ...text, title: 'x'.repeat(65536) } })).status).toBe(413)
    expect((await call('drafts', 'POST', authenticated, { ...draft, target: { ...req, componentKey: '__proto__' } })).status).toBe(400)
    const safe = await call('drafts', 'POST', authenticated, { ...draft, text: { ...text, title: `a' OR '1'='1 <b>합성</b>` } })
    expect(safe.status).toBe(200)
    expect(safe.body.payload.title).toBe(`a' OR '1'='1 <b>합성</b>`)
    expect((await call(`items/${safe.body.payload.feedbackId}/receipt`, 'POST', authenticated, { issueNumber: 20 })).status).toBe(404)
    expect((await call('items/%2e%2e/private', 'GET', authenticated)).status).toBe(400)
    expect((await call('items?limit=101', 'GET', authenticated)).status).toBe(400)
    expect((await call('items?kind=BUG&state=DRAFT', 'GET', authenticated)).body).toHaveLength(1)
  } finally {
    server.close()
    await once(server, 'close')
    bridge.close()
  }
})

it('I6-V09 validates synthetic receipt identity and keeps unresolved remote work outside browser edits', () => {
  const id = randomUUID()
  const hash = 'd'.repeat(64)
  const item = { state: 'UNKNOWN_REMOTE', payload: { feedbackId: id }, approval: { hash, revision: 1 } }
  const receipt = { schemaVersion: 1, repository: feedbackRepo, feedbackId: id, hash, marker: feedbackMarker(id),
    issueNumber: 7, issueUrl: 'https://github.com/planner77/bm_webeditor/issues/7', state: 'REGISTERED' }
  expect(acceptVerifiedReceipt(item, receipt)).toMatchObject({ state: 'REGISTERED', receipt })
  for (const forged of [{ ...receipt, hash: '1'.repeat(64) }, { ...receipt, repository: 'fixture/wrong' }, { ...receipt, marker: id },
    { ...receipt, issueUrl: 'https://fixture.invalid/' }, { ...receipt, state: 'QUEUED' }]) {
    expect(() => acceptVerifiedReceipt(item, forged)).toThrow('RECEIPT')
  }
  expect(() => acceptVerifiedReceipt({ ...item, state: 'QUEUED' }, receipt)).toThrow('RECEIPT')
})

it('I6-V01 verifies preview provenance against the running HTML and bundle bytes', () => {
  const dist = privateRoot()
  const path = join(dist, 'index.html')
  const content = '<!DOCTYPE html><title>synthetic</title>'
  writeFileSync(path, content)
  const marker = join(dist, 'feedback-build.json')
  writeFileSync(marker, JSON.stringify({ build, assets: [['index.html', artifactHash(content)]] }))
  expect(previewBuild(dist)).toBe(build)
  writeFileSync(path, content + ' drift')
  expect(previewBuild(dist)).toBe('UNKNOWN')
})

it('I6-V03 rolls back a real filesystem-full write and recovers the original revision', () => {
  const root = privateRoot()
  const queueModule = new URL('../../../scripts/local-feedback/queue.mjs', import.meta.url).href
  const code = `
    import assert from 'node:assert/strict';
    import { randomUUID } from 'node:crypto';
    import { openSync, writeSync, closeSync, unlinkSync } from 'node:fs';
    import { openQueue } from ${JSON.stringify(queueModule)};
    const [root, target, text] = process.argv.slice(1);
    const queue = openQueue(root);
    const item = queue.create(randomUUID(), JSON.parse(target), JSON.parse(text));
    const disk = root + '/fill';
    const handle = openSync(disk, 'wx', 0o600);
    try { for (;;) writeSync(handle, Buffer.alloc(4096)); }
    catch (error) { assert.equal(error.code, 'ENOSPC'); }
    finally { closeSync(handle); }
    const title = '복구';
    const changed = { ...item.payload, title, description: '𐐷'.repeat(8000), reproduction: '', expected: '' };
    const input = Object.fromEntries(['kind','title','description','reproduction','expected'].map(key => [key, changed[key]]));
    assert.throws(() => queue.change(item.payload.feedbackId, randomUUID(), 1, 'EDIT', input),
      error => /(?:full|disk I\\/O)/i.test(error.message));
    assert.equal(queue.get(item.payload.feedbackId).revision, 1);
    unlinkSync(disk);
    queue.close();
    const restored = openQueue(root);
    assert.deepEqual(restored.get(item.payload.feedbackId), item);
    assert.equal(restored.change(item.payload.feedbackId, randomUUID(), 1, 'EDIT', input).payload.title, title);
    restored.close();`
  const child = spawnSync('unshare', ['-Urnm', '--propagation', 'private', 'sh', '-c',
    'mount -t tmpfs -o size=192k,mode=0700 tmpfs "$1" && exec "$2" --input-type=module -e "$3" "$1" "$4" "$5"',
    'queue-test', root, process.execPath, code, JSON.stringify(target), JSON.stringify(text)],
  { encoding: 'utf8', timeout: 10000 })
  expect(child.status, child.stderr || String(child.error ?? child.signal)).toBe(0)
})

it('I6-V01 never inherits an ancestor Git SHA for an isolated build snapshot', () => {
  const root = privateRoot()
  const git = (...args) => execFileSync('git', args, { cwd: root, stdio: 'ignore' })
  git('init', '-q')
  git('-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.invalid', 'commit', '--allow-empty', '-qm', 'Synthetic build origin')
  const snapshot = join(root, '.git', 'isolated')
  mkdirSync(snapshot)
  expect(verifiedBuild(root)).toMatch(/^[a-f0-9]{40}$/)
  expect(verifiedBuild(snapshot)).toBe('UNKNOWN')
})

it('I13-V12 validates the EXTENDED route and preserves the mode in review and approval', () => {
  const scoped = { ...req, mode: 'EXTENDED',
    route: '/document?candidate=DOC-A&case=F06-C01&mode=EXTENDED' }
  const derived = resolveTarget(scoped, { app: 'hub', build })
  expect(derived).toMatchObject({ mode: 'EXTENDED', build, candidateId: 'DOC-A', fixture: { caseId: 'F06-C01' } })
  expect(derived).not.toHaveProperty('route')
  for (const forged of [
    { ...scoped, candidateId: 'DOC-B' },
    { ...scoped, caseId: 'F12-C01' },
    { ...scoped, route: scoped.route + '&case=F06-C01' },
    { ...scoped, route: scoped.route.replace('/document', '/sheet') },
    { ...scoped, route: scoped.route.replace('EXTENDED', 'NATIVE') },
    { ...scoped, route: scoped.route.replace('F06-C01', 'F01-C01') },
    { ...scoped, pageKey: 'document-editor' },
  ]) expect(resolveTarget(forged, { app: 'hub', build })).toBeNull()
  const queue = openQueue(privateRoot())
  try {
    const item = queue.create(randomUUID(), derived, text)
    const review = queue.preview(item.payload.feedbackId)
    expect(review.payload.target.mode).toBe('EXTENDED')
    expect(review.publication.body).toContain('모드: EXTENDED')
    const approved = queue.change(item.payload.feedbackId, randomUUID(), item.revision,
      'APPROVE', { consent: true, hash: review.hash, publicationHash: review.publicationHash })
    expect(approved.state).toBe('QUEUED')
    expect(approved.approval.hash).toBe(review.hash)
  } finally { queue.close() }
})
