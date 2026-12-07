import { randomBytes } from 'node:crypto'
import { openQueue, QueueError } from './queue.mjs'
import { resolveTarget } from './context.mjs'
import { feedbackKinds, feedbackPages, feedbackRecord, feedbackUuid } from '../../packages/contracts/src/feedback.mts'

const prefix = '/api/feedback/v1'
const bodyLimit = 64 * 1024
const invalid = () => { throw new QueueError('INVALID') }

function send(response, status, data) {
  response.statusCode = status
  response.setHeader('Content-Type', 'application/json; charset=utf-8')
  response.end(JSON.stringify(data))
}
async function readBody(request) {
  const contentLength = request.headers['content-length']
  if (request.headers['content-type'] !== 'application/json' || request.headers['content-encoding']) invalid()
  if (!contentLength || !/^\d+$/.test(contentLength)) invalid()
  if (Number(contentLength) > bodyLimit) throw new QueueError('LIMIT', 413)
  const chunks = []
  let bytes = 0
  for await (const chunk of request) {
    bytes += chunk.length
    if (bytes > bodyLimit) throw new QueueError('LIMIT', 413)
    chunks.push(chunk)
  }
  try { return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks))) }
  catch { invalid() }
}
function query(url) {
  const values = {}
  for (const [key, value] of url.searchParams) {
    if (!['state', 'kind', 'page', 'limit', 'offset'].includes(key) || Object.hasOwn(values, key)) invalid()
    values[key] = value
  }
  const count = (key, fallback, max) => {
    if (values[key] === undefined) return fallback
    if (!/^\d{1,5}$/.test(values[key]) || Number(values[key]) > max) invalid()
    return Number(values[key])
  }
  if (values.kind && !feedbackKinds.includes(values.kind) || values.page && !Object.hasOwn(feedbackPages, values.page)) invalid()
  const limit = count('limit', 50, 100)
  if (!limit) invalid()
  return { ...values, limit, offset: count('offset', 0, 10000) }
}

export function feedbackMiddleware({ root, app, port, getBuild = () => 'UNKNOWN', getBuildInfo = () => null }) {
  const host = '127.0.0.1:' + port
  const origin = 'http://' + host
  const sessions = new Map()
  let queue
  const handle = async (request, response, next) => {
    const raw = request.url ?? ''
    const rawPath = raw.split('?', 1)[0]
    let decoded = rawPath
    try { decoded = decodeURIComponent(rawPath) } catch {}
    if (/(?:^|[/\\])[.]local[/\\]feedback(?:[/\\]|$)/i.test(decoded)) {
      response.setHeader('Cache-Control', 'no-store')
      return send(response, 404, { code: 'NOT_FOUND' })
    }
    if (!raw.startsWith('/api/feedback/') && raw !== '/api/feedback') return next()
    response.setHeader('Cache-Control', 'no-store')
    response.setHeader('X-Content-Type-Options', 'nosniff')
    response.setHeader('X-Frame-Options', 'DENY')
    const h = request.headers
    const method = request.method
    const write = method === 'POST' || method === 'PATCH'
    try {
      if (h.host !== host || !['GET', 'POST', 'PATCH'].includes(method) || h['sec-fetch-site'] !== 'same-origin' ||
          !['cors', 'same-origin'].includes(h['sec-fetch-mode']) || h['sec-fetch-dest'] !== 'empty' ||
          h.forwarded || h['x-forwarded-host'] || h['x-forwarded-for'] || h['x-forwarded-proto'] ||
          (h.origin !== undefined || write) && h.origin !== origin) throw new QueueError('ORIGIN', 403)
      const url = new URL(raw, origin)
      if (url.origin !== origin || raw.includes('%') && raw.split('?')[0].includes('%') ||
          raw.split('?')[0] !== url.pathname || !url.pathname.startsWith(prefix + '/')) invalid()
      const path = url.pathname.slice(prefix.length)
      if (path === '/build-info') {
        if (method !== 'GET' || raw !== prefix + '/build-info') invalid()
        const identity = getBuildInfo()
        return identity ? send(response, 200, identity) : send(response, 503, { code: 'UNKNOWN' })
      }
      const time = Date.now()
      for (const [key, session] of sessions) if (session.expires <= time) sessions.delete(key)
      if (path === '/session' && method === 'GET' && !url.search) {
        if (sessions.size >= 128) throw new QueueError('RATE', 429)
        const token = randomBytes(32).toString('base64url')
        sessions.set(token, { expires: time + 15 * 60_000, minute: Math.floor(time / 60_000), count: 0 })
        return send(response, 200, { token })
      }
      const session = sessions.get(h['x-bm-feedback'])
      if (!session) throw new QueueError('SESSION', 403)
      if (session.minute !== Math.floor(time / 60_000)) {
        session.minute = Math.floor(time / 60_000)
        session.count = 0
      }
      if (++session.count > 120) throw new QueueError('RATE', 429)
      const match = /^\/items\/([^/]+)(?:\/(draft|preview|approve|cancel))?$/.exec(path)
      const id = match?.[1]
      const action = match?.[2]
      if (id && !feedbackUuid.test(id)) invalid()
      if (url.search && !(path === '/items' && method === 'GET')) invalid()
      if (!(match || method === 'GET' && path === '/items' || method === 'POST' && path === '/drafts')) {
        throw new QueueError('NOT_FOUND', 404)
      }
      queue ??= openQueue(root)
      if (method === 'GET' && path === '/items') return send(response, 200, queue.list(query(url)))
      if (method === 'GET' && id && !action) return send(response, 200, queue.get(id))
      if (method === 'GET' && id && action === 'preview') return send(response, 200, queue.preview(id))
      if (!write) throw new QueueError('NOT_FOUND', 404)
      const body = await readBody(request)
      if (path === '/drafts' && method === 'POST') {
        if (!feedbackRecord(body, ['requestId', 'target', 'text']) || typeof body.requestId !== 'string' || !feedbackUuid.test(body.requestId)) invalid()
        const target = resolveTarget(body.target, { app, build: getBuild() })
        if (!target) invalid()
        return send(response, 200, queue.create(body.requestId, target, body.text))
      }
      const fields = method === 'PATCH' && action === 'draft' ? ['text'] :
        method === 'POST' && action === 'approve' ? ['hash', 'publicationHash', 'consent'] :
        method === 'POST' && action === 'cancel' ? [] : null
      if (!fields) throw new QueueError('NOT_FOUND', 404)
      if (!feedbackRecord(body, ['requestId', 'revision', ...fields]) || !Number.isSafeInteger(body.revision) || body.revision < 1 ||
          typeof body.requestId !== 'string' || !feedbackUuid.test(body.requestId)) invalid()
      if (action === 'approve' && (body.consent !== true ||
          [body.hash, body.publicationHash].some(value => typeof value !== 'string' || !/^[a-f0-9]{64}$/.test(value)))) invalid()
      const command = { draft: 'EDIT', approve: 'APPROVE', cancel: 'CANCEL' }[action]
      const input = action === 'draft' ? body.text : action === 'approve' ? { hash: body.hash, publicationHash: body.publicationHash, consent: body.consent } : null
      return send(response, 200, queue.change(id, body.requestId, body.revision, command, input))
    } catch (error) {
      if (!response.destroyed) send(response, error instanceof QueueError ? error.status : 503,
        { code: error instanceof QueueError ? error.code : 'STORAGE' })
    }
  }
  return { handle, close: () => queue?.close() }
}
