import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { statSync } from 'node:fs'

const revision = process.env.BM_EXPECTED_SHA
assert.match(revision ?? '', /^[0-9a-f]{40}$/)
const product = process.env.BM_EXPECTED_PRODUCT_VERSION
const engine = process.env.BM_EXPECTED_ENGINE_VERSION
const appOrigins = ['http://127.0.0.1:4173', 'http://127.0.0.1:4174']
const sessionHeaders = { 'sec-fetch-site': 'same-origin', 'sec-fetch-mode': 'cors', 'sec-fetch-dest': 'empty' }
const title = 'Container synthetic draft'

async function request(origin, path, expectedStatus, options = {}) {
  const response = await fetch(origin + path, { ...options, signal: AbortSignal.timeout(5000), redirect: 'error' })
  assert.equal(response.status, expectedStatus, path)
  return response
}
let ready = false
for (let attempt = 0; attempt < 40; attempt++) {
  try {
    for (const origin of appOrigins) await request(origin, '/', 200)
    ready = true
    break
  } catch {
    await new Promise(resolve => setTimeout(resolve, 250))
  }
}
assert(ready, 'Both loopback servers should start')
assert(process.getuid() > 0)
for (const origin of appOrigins) {
  const page = await request(origin, '/', 200)
  const html = await page.text()
  assert.match(html, /Content-Security-Policy/i)
  assert.match(html, /default-src &#39;none&#39;|default-src 'none'/)
  const script = html.match(/src="(\/assets\/[^"]+\.js)"/)?.[1]
  assert(script, 'Expected a built local entry point')
  const asset = await request(origin, script, 200)
  assert.match(asset.headers.get('content-type') ?? '', /javascript/)
  if (product !== undefined) {
    const info = await request(origin, '/api/feedback/v1/build-info', 200, { headers: sessionHeaders })
    assert.equal(info.headers.get('cache-control'), 'no-store')
    const hub = origin.endsWith(':4173')
    assert.deepEqual(await info.json(), { schemaVersion: 1, app: hub ? 'HUB' : 'DOC-A', productVersion: product,
      sourceRevision: revision, buildMode: 'production', engineVersion: hub ? null : engine })
    await request(origin, '/api/feedback/v1/build-info', 403, { headers: { ...sessionHeaders, origin: 'https://fixture.invalid' } })
  }
  await request(origin, '/.local/feedback/queue.sqlite', 404)
  await request(origin, '/api/feedback/v1/session', 403, { headers: { ...sessionHeaders, origin: 'https://fixture.invalid' } })
}
const origin = appOrigins[1]
await request(origin, '/api/feedback/v1/items', 403, { headers: sessionHeaders })
const { token } = await (await request(origin, '/api/feedback/v1/session', 200, { headers: sessionHeaders })).json()
assert.match(token ?? '', /^[A-Za-z0-9_-]{43}$/)
const headers = { ...sessionHeaders, 'x-bm-feedback': token }
if (process.env.BM_SMOKE_RESTORE !== '1') {
  const payload = {
    requestId: randomUUID(),
    target: { pageKey: 'document-editor', componentKey: 'editor-surface', candidateId: 'DOC-A', caseId: 'F06-C01' },
    text: { kind: 'BUG', title, description: 'Synthetic smoke observation', reproduction: '', expected: '' },
  }
  const saved = await request(origin, '/api/feedback/v1/drafts', 200, {
    method: 'POST', headers: { ...headers, origin, 'content-type': 'application/json' }, body: JSON.stringify(payload),
  })
  const draft = await saved.json()
  assert.equal(draft.state, 'DRAFT')
  assert.equal(draft.payload.target.build, revision)
}
const listed = await (await request(origin, '/api/feedback/v1/items', 200, { headers })).json()
assert(listed.some(item => item.state === 'DRAFT' && item.payload.title === title && item.payload.target.build === revision))
assert.equal(statSync('.local/feedback/queue.sqlite').mode & 0o077, 0)
console.log(JSON.stringify({ revision, ports: [4173, 4174], product, engine, queue: process.env.BM_SMOKE_RESTORE === '1' ? 'restored' : 'written', originAndSessionGuards: 'PASS', nonRoot: true }))
