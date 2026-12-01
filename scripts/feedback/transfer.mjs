import { createHash, createPrivateKey, createPublicKey, randomUUID, sign, verify } from 'node:crypto'
import { closeSync, constants, fstatSync, fsyncSync, lstatSync, mkdirSync, openSync, readSync, realpathSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { feedbackRecord, feedbackRepo, feedbackUuid } from '../../packages/contracts/src/feedback.mts'

const limit = 256 * 1024
const fileName = /^[a-z\d][a-z\d.-]{0,100}\.(?:pem|json)$/
const invalid = () => { throw Object.assign(new Error('TRANSFER'), { code: 'TRANSFER' }) }
const natural = value => Number.isSafeInteger(value) && value > 0
const digest = value => createHash('sha256').update(value).digest('hex')
const localOwned = stat => !(stat.mode & 0o077) && (!process.getuid || stat.uid === process.getuid())

export function transferFiles(root) {
  if (root !== realpathSync(root)) invalid()
  const local = join(root, '.local')
  const queueDir = join(local, 'feedback')
  const dir = join(queueDir, 'transfers')
  for (const path of [local, queueDir, dir]) {
    try { mkdirSync(path, { mode: 0o700 }) }
    catch (error) { if (error.code !== 'EEXIST') throw error }
    const stat = lstatSync(path)
    if (!stat.isDirectory() || realpathSync(path) !== path || !localOwned(stat)) invalid()
  }
  const pathFor = name => {
    if (!fileName.test(name)) invalid()
    return join(dir, name)
  }
  return {
    read(name) {
      const fd = openSync(pathFor(name), constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK)
      try {
        const stat = fstatSync(fd)
        if (!stat.isFile() || stat.nlink !== 1 || !localOwned(stat) || stat.size > limit || !stat.size) invalid()
        const buffer = Buffer.alloc(stat.size + 1)
        let read = 0
        while (read < buffer.length) {
          const bytes = readSync(fd, buffer, read, buffer.length - read, null)
          if (!bytes) break
          read += bytes
        }
        if (read !== stat.size) invalid()
        return buffer.subarray(0, read)
      } finally { closeSync(fd) }
    },
    write(name, data) {
      const dataBytes = Buffer.from(data)
      if (!dataBytes.length || dataBytes.length > limit) invalid()
      const fd = openSync(pathFor(name), 'wx', 0o600)
      try { writeFileSync(fd, dataBytes); fsyncSync(fd) }
      finally { closeSync(fd) }
    },
  }
}

export function transferIdentity(privatePem, peerPem) {
  const privateKey = createPrivateKey(privatePem)
  const peer = createPublicKey(peerPem)
  if (privateKey.asymmetricKeyType !== 'ed25519' || peer.asymmetricKeyType !== 'ed25519') invalid()
  const fingerprint = key => digest(key.export({ type: 'spki', format: 'der' }))
  const own = fingerprint(createPublicKey(privateKey))
  const other = fingerprint(peer)
  if (own === other) invalid()
  return { privateKey, peer, own, other }
}
function signed(identity, purpose, body) {
  const value = { schemaVersion: 1, purpose, body }
  return { ...value, signature: sign(null, Buffer.from(JSON.stringify(value)), identity.privateKey).toString('base64url') }
}
function unpack(identity, purpose, envelope) {
  if (!feedbackRecord(envelope, ['schemaVersion', 'purpose', 'body', 'signature'])) invalid()
  const { schemaVersion, body, signature } = envelope
  if (schemaVersion !== 1 || purpose !== envelope.purpose || typeof signature !== 'string' ||
      !/^[a-zA-Z\d_-]{86}$/.test(signature) ||
      !verify(null, Buffer.from(JSON.stringify({ schemaVersion, purpose, body })), identity.peer, Buffer.from(signature, 'base64url'))) invalid()
  return body
}
const token = ({ transferId, origin, worker }) => [transferId, origin, worker].join(':')
const binding = ['transferId', 'origin', 'worker', 'repository', 'revision']

export function exportFeedback(queue, id, identity) {
  const existing = queue.registration.lookup(id)?.transfer
  const transferId = existing?.startsWith('OUT:') ? existing.split(':')[1] : randomUUID()
  if (!feedbackUuid.test(transferId)) invalid()
  const fields = { transferId, origin: identity.own, worker: identity.other, repository: feedbackRepo }
  if (existing && existing !== 'OUT:' + token(fields)) invalid()
  const { item, publication } = queue.registration.reserveTransfer(id, token(fields))
  return signed(identity, 'TRANSFER', { ...fields, revision: item.revision, payload: item.payload, approval: item.approval, publication })
}
export function receiveFeedback(queue, registrar, identity, envelope) {
  const body = unpack(identity, 'TRANSFER', envelope)
  if (!feedbackRecord(body, [...binding, 'payload', 'approval', 'publication']) ||
      body.origin !== identity.other || body.worker !== identity.own || body.repository !== feedbackRepo ||
      typeof body.transferId !== 'string' || !feedbackUuid.test(body.transferId) || !natural(body.revision) ||
      !feedbackRecord(body.approval, ['hash', 'revision', 'at']) || !natural(body.approval.revision) ||
      body.revision <= body.approval.revision + 1 ||
      !feedbackRecord(body.publication, ['title', 'body'])) invalid()
  const item = queue.receiveTransfer({ ...body, transferId: token(body) })
  const processed = ['QUEUED', 'BLOCKED', 'PROCESSING'].includes(item.state) ? registrar.register(item.payload.feedbackId) : item
  if (!processed.receipt) return { item: processed, envelope: null }
  const receipt = signed(identity, 'RECEIPT', {
    ...Object.fromEntries(binding.map(key => [key, body[key]])), receipt: processed.receipt,
  })
  return { item: processed, envelope: receipt }
}
export function importFeedbackReceipt(queue, identity, envelope) {
  const body = unpack(identity, 'RECEIPT', envelope)
  if (!feedbackRecord(body, [...binding, 'receipt']) || body.origin !== identity.own || body.worker !== identity.other ||
      body.repository !== feedbackRepo || typeof body.transferId !== 'string' || !feedbackUuid.test(body.transferId) ||
      !natural(body.revision) || typeof body.receipt?.feedbackId !== 'string' || !feedbackUuid.test(body.receipt.feedbackId)) invalid()
  return queue.registration.importReceipt(body.receipt.feedbackId, token(body), body.revision, body.receipt)
}
