import { createHash, randomUUID } from 'node:crypto'
import { closeSync, lstatSync, mkdirSync, openSync, realpathSync, fsyncSync } from 'node:fs'
import { basename, join, resolve } from 'node:path'
import { DatabaseSync, backup } from 'node:sqlite'
import {
  canonicalFeedback, editableFeedback, feedbackRepo, feedbackStates, publicFeedbackIssue, sensitiveFeedback,
  validateFeedbackReceipt, validateFeedbackText,
} from '../../packages/contracts/src/feedback.mts'

import { createRegistrationSchema, registrationStore, validatePublicationPayload } from './registration-store.mjs'

export class QueueError extends Error {
  constructor(code, status = 400) {
    super(code)
    this.code = code
    this.status = status
  }
}

const hash = bytes => createHash('sha256').update(bytes).digest('hex')
const now = () => new Date().toISOString()
const stat = path => lstatSync(path, { throwIfNoEntry: false })
const privatePath = (path, directory) => {
  const info = stat(path)
  if (!info) return false
  if (!(directory ? info.isDirectory() : info.isFile() && info.nlink === 1) ||
      (process.getuid && info.uid !== process.getuid()) || (info.mode & 0o077) !== 0 ||
      realpathSync(path) !== path) throw new QueueError('PRIVATE_PATH', 503)
  return true
}
function createPrivate(path) {
  try {
    closeSync(openSync(path, 'wx', 0o600))
    return true
  } catch (error) {
    if (error.code !== 'EEXIST') throw error
    return false
  }
}

export function openQueue(root, name = 'queue.sqlite') {
  if (root !== realpathSync(root) || basename(name) !== name || !/^[a-z0-9-]+\.sqlite$/.test(name)) {
    throw new QueueError('PRIVATE_PATH', 503)
  }
  const local = join(root, '.local')
  const directory = join(local, 'feedback')
  for (const folder of [local, directory]) {
    try { mkdirSync(folder, { mode: 0o700 }) }
    catch (error) { if (error.code !== 'EEXIST') throw error }
    if (folder === directory) privatePath(folder, true)
    else {
      const info = stat(folder)
      if (!info?.isDirectory() || realpathSync(folder) !== folder || (info.mode & 0o022) ||
          (process.getuid && info.uid !== process.getuid())) throw new QueueError('PRIVATE_PATH', 503)
    }
  }
  const path = join(directory, name)
  const created = createPrivate(path)
  if (!privatePath(path, false)) throw new QueueError('PRIVATE_PATH', 503)
  for (const suffix of ['-wal', '-shm', '-journal']) privatePath(path + suffix, false)
  const db = new DatabaseSync(path, { timeout: 600 })
  function write(fn) {
    db.exec('BEGIN IMMEDIATE')
    try {
      const value = fn()
      db.exec('COMMIT')
      return value
    } catch (error) {
      if (db.isTransaction) db.exec('ROLLBACK')
      throw error
    }
  }
  let find, previous, event, insert, update, registration
  try {
    db.exec('PRAGMA trusted_schema=OFF; PRAGMA foreign_keys=ON; PRAGMA synchronous=FULL;')
    write(() => {
      const { user_version: version } = db.prepare('PRAGMA user_version').get()
      if (created && version === 0) {
        db.exec(`
          CREATE TABLE items(
            id TEXT PRIMARY KEY, revision INTEGER NOT NULL, state TEXT NOT NULL,
            created TEXT NOT NULL, updated TEXT NOT NULL, payload TEXT NOT NULL,
            approval TEXT, receipt TEXT
          ) STRICT;
          CREATE INDEX item_history ON items(updated DESC, id DESC);
          CREATE TABLE events(
            request_id TEXT PRIMARY KEY, id TEXT NOT NULL REFERENCES items(id),
            revision INTEGER NOT NULL, state TEXT NOT NULL, at TEXT NOT NULL, request_hash TEXT NOT NULL,
            UNIQUE(id, revision)
          ) STRICT;
        `)
        createRegistrationSchema(db)
      } else if (version !== 1 && version !== 2) throw new QueueError('DB_VERSION', 503)
      if (db.prepare('PRAGMA quick_check(1)').get().quick_check !== 'ok') throw new QueueError('DB_INTEGRITY', 503)
      if (version === 1) {
        const target = join(directory, 'backup-v1-' + randomUUID() + '.sqlite')
        if (!createPrivate(target)) throw new QueueError('BACKUP_EXISTS', 409)
        // A second read connection takes the recovery copy while BEGIN IMMEDIATE excludes writers.
        const reader = new DatabaseSync(path, { readOnly: true, timeout: 600 })
        try { reader.prepare('VACUUM INTO ?').run(target) }
        finally { reader.close() }
        for (const durable of [target, directory]) {
          const descriptor = openSync(durable, 'r')
          try { fsyncSync(descriptor) }
          finally { closeSync(descriptor) }
        }
        createRegistrationSchema(db)
      }
    })
    db.exec('PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL;')
    find = db.prepare('SELECT * FROM items WHERE id=?')
    previous = db.prepare('SELECT * FROM events WHERE request_id=?')
    event = db.prepare('INSERT INTO events VALUES(?,?,?,?,?,?)')
    insert = db.prepare('INSERT INTO items VALUES(?,?,?,?,?,?,?,?)')
    update = db.prepare('UPDATE items SET revision=?, state=?, updated=?, payload=?, approval=?, receipt=? WHERE id=? AND revision=?')
    registration = registrationStore({ db, get, write, transition, digest: hash, ErrorType: QueueError })
  } catch (error) {
    db.close()
    throw error
  }
  function decode(row) {
    if (!row) throw new QueueError('NOT_FOUND', 404)
    const metadata = registration.lookup(row.id)
    return {
      payload: JSON.parse(row.payload), revision: row.revision, state: row.state,
      createdAt: row.created, updatedAt: row.updated,
      approval: row.approval && JSON.parse(row.approval), receipt: row.receipt && JSON.parse(row.receipt),
      ...(metadata?.reason && { reason: metadata.reason }),
      ...(registration.locked(row.id) && { publicationLocked: true }),
    }
  }
  function get(id) { return decode(find.get(id)) }
  function preview(id) {
    const item = get(id)
    if (item.state !== 'DRAFT') throw new QueueError('REVIEW_REQUIRED', 409)
    if (!validatePublicationPayload(item.payload)) throw new QueueError('PUBLIC_REVIEW', 422)
    if (sensitiveFeedback(item.payload)) throw new QueueError('SENSITIVE', 422)
    const bytes = canonicalFeedback(item.payload)
    const digest = hash(bytes)
    const publication = publicFeedbackIssue(item.payload, digest)
    if (!publication) throw new QueueError('PUBLIC_REVIEW', 422)
    return { payload: item.payload, bytes, hash: digest, revision: item.revision, publication, publicationHash: hash(JSON.stringify(publication)) }
  }
  function request(requestId, descriptor, fn) {
    const fingerprint = hash(JSON.stringify(descriptor))
    return write(() => {
      const seen = previous.get(requestId)
      if (seen) {
        if (seen.request_hash !== fingerprint) throw new QueueError('STALE', 409)
        return get(seen.id)
      }
      const item = fn()
      event.run(requestId, item.payload.feedbackId, item.revision, item.state, item.updatedAt, fingerprint)
      return item
    })
  }
  function create(requestId, target, text) {
    if (!validateFeedbackText(text)) throw new QueueError('INVALID')
    if (sensitiveFeedback(text)) throw new QueueError('SENSITIVE', 422)
    return request(requestId, ['CREATE', target, text], () => {
      const id = randomUUID()
      const payload = { ...text, schemaVersion: 1, repository: feedbackRepo, feedbackId: id, target }
      const at = now()
      insert.run(id, 1, 'DRAFT', at, at, canonicalFeedback(payload), null, null)
      return get(id)
    })
  }
  function change(id, requestId, revision, operation, input = null) {
    return request(requestId, [id, revision, operation, input], () => {
      const item = get(id)
      if (item.revision !== revision) throw new QueueError('STALE', 409)
      if (!editableFeedback(item.state) || registration.locked(id)) throw new QueueError('STATE', 409)
      let { payload, approval } = item
      let state
      const at = now()
      if (operation === 'EDIT') {
        if (!validateFeedbackText(input)) throw new QueueError('INVALID')
        if (sensitiveFeedback(input)) throw new QueueError('SENSITIVE', 422)
        payload = { ...payload, ...input }
        approval = null
        state = 'DRAFT'
        registration.clear(id)
      } else if (operation === 'APPROVE') {
        const current = preview(id)
        if (input?.consent !== true || input.hash !== current.hash || input.publicationHash !== current.publicationHash) throw new QueueError('REVIEW_REQUIRED', 409)
        approval = { hash: current.hash, revision, at }
        state = 'QUEUED'
        registration.approved(id, current.publication)
      } else if (operation === 'CANCEL') {
        approval = null
        state = 'CANCELLED'
        registration.clear(id)
      } else throw new QueueError('INVALID')
      const changed = update.run(revision + 1, state, at, canonicalFeedback(payload),
        approval && JSON.stringify(approval), null, id, revision)
      if (changed.changes !== 1) throw new QueueError('STALE', 409)
      return get(id)
    })
  }
  function list({ state = null, kind = null, page = null, limit = 50, offset = 0 } = {}) {
    if (state !== null && !feedbackStates.includes(state)) throw new QueueError('INVALID')
    return db.prepare(`SELECT * FROM items WHERE (? IS NULL OR state=?)
      AND (? IS NULL OR json_extract(payload,'$.kind')=?)
      AND (? IS NULL OR json_extract(payload,'$.target.pageKey')=?)
      ORDER BY updated DESC, id DESC LIMIT ? OFFSET ?`)
      .all(state, state, kind, kind, page, page, limit, offset).map(decode)
  }
  async function backupTo(name) {
    if (!/^backup-[a-z0-9-]+\.sqlite$/.test(name)) throw new QueueError('PRIVATE_PATH', 503)
    const target = resolve(directory, name)
    if (!createPrivate(target)) throw new QueueError('BACKUP_EXISTS', 409)
    await backup(db, target)
    if (!privatePath(target, false)) throw new QueueError('PRIVATE_PATH', 503)
  }
  function transition(item, state, receipt = null) {
    const id = item.payload.feedbackId
    const revision = item.revision + 1
    const at = now()
    const changed = update.run(revision, state, at, canonicalFeedback(item.payload), JSON.stringify(item.approval),
      receipt && JSON.stringify(receipt), id, item.revision)
    if (changed.changes !== 1) throw new QueueError('STALE', 409)
    event.run(randomUUID(), id, revision, state, at, hash(JSON.stringify([state, id, revision])))
    return get(id)
  }
  function receiveTransfer(transfer) {
    const { payload, approval, publication, transferId, revision: originRevision } = transfer
    const binding = transferId + ':' + originRevision
    const id = payload.feedbackId
    if (!validatePublicationPayload(payload) || !Number.isSafeInteger(approval.revision) || approval.revision < 1 ||
        approval.revision >= Number.MAX_SAFE_INTEGER - 10 || !Number.isFinite(Date.parse(approval.at)) ||
        hash(canonicalFeedback(payload)) !== approval.hash ||
        JSON.stringify(publication) !== JSON.stringify(publicFeedbackIssue(payload, approval.hash))) throw new QueueError('PUBLIC_REVIEW', 422)
    return write(() => {
      const existing = find.get(id)
      if (existing) {
        if (registration.lookup(id)?.transfer !== 'IN:' + binding || existing.payload !== canonicalFeedback(payload) ||
            existing.approval !== JSON.stringify(approval)) throw new QueueError('STALE', 409)
        return get(id)
      }
      const revision = approval.revision + 1
      const at = now()
      insert.run(id, revision, 'QUEUED', at, at, canonicalFeedback(payload), JSON.stringify(approval), null)
      event.run(randomUUID(), id, revision, 'QUEUED', at, hash(JSON.stringify(['TRANSFER', transferId])))
      registration.bindTransfer(id, binding, approval.hash, publication)
      return get(id)
    })
  }
  return { get, list, create, change, preview, backupTo, registration, receiveTransfer, close: () => db.close() }
}

// #7 independently verifies the remote marker before calling this structural boundary.
export function acceptVerifiedReceipt(item, receipt) {
  if (!validateFeedbackReceipt(receipt, item)) throw new QueueError('RECEIPT', 409)
  return { ...item, state: receipt.state, receipt: { ...receipt } }
}
