import { randomUUID } from 'node:crypto'
import { canonicalFeedback, feedbackReasons, feedbackRecord, feedbackRepo, feedbackUuid, publicFeedbackIssue, validateFeedbackReceipt, validateFeedbackText } from '../../packages/contracts/src/feedback.mts'

import { resolveTarget } from './context.mjs'

export function validatePublicationPayload(payload) {
  const { schemaVersion, repository, feedbackId, target, ...text } = payload ?? {}
  if (schemaVersion !== 1 || repository !== feedbackRepo || typeof feedbackId !== 'string' ||
      !feedbackUuid.test(feedbackId) || !validateFeedbackText(text) || !target) return false
  const { pageKey, componentKey, candidateId, caseId, build, mode } = target
  const app = pageKey === 'document-editor' ? 'doc-a' : 'hub'
  const expected = resolveTarget({ pageKey, componentKey, candidateId, caseId,
    ...(mode === 'EXTENDED' && { mode, route: (app === 'doc-a' ? '/' : '/document') + '?' +
      new URLSearchParams({ candidate: candidateId, mode, case: caseId }) }),
  }, { app, build })
  return Boolean(expected) && feedbackRecord(target, Object.keys(expected)) &&
    canonicalFeedback({ ...payload, target: expected }) === canonicalFeedback(payload)
}

export function createRegistrationSchema(db) {
  db.exec(`
    CREATE TABLE registration(
      id TEXT PRIMARY KEY REFERENCES items(id), approval_hash TEXT, transfer TEXT,
      lease TEXT, expires INTEGER, intent TEXT, reason TEXT
    ) STRICT;
    CREATE TABLE registration_intents(
      token TEXT PRIMARY KEY, id TEXT UNIQUE NOT NULL REFERENCES items(id),
      revision INTEGER NOT NULL, created_at INTEGER NOT NULL
    ) STRICT;
    PRAGMA user_version=2;
  `)
}

export function registrationStore({ db, get, write, transition, digest, ErrorType }) {
  const query = db.prepare('SELECT * FROM registration WHERE id=?')
  const replace = db.prepare(`INSERT INTO registration VALUES(?,?,?,?,?,?,?)
    ON CONFLICT(id) DO UPDATE SET approval_hash=excluded.approval_hash, transfer=excluded.transfer,
      lease=excluded.lease, expires=excluded.expires, intent=excluded.intent, reason=excluded.reason`)
  const fail = code => { throw new ErrorType(code, 409) }
  const lookup = id => query.get(id)
  const empty = id => ({ id, approval_hash: null, transfer: null, lease: null, expires: null, intent: null, reason: null })
  const save = ({ id, approval_hash, transfer, lease, expires, intent, reason }) =>
    replace.run(id, approval_hash, transfer, lease, expires, intent, reason)
  const locked = id => { const row = lookup(id); return Boolean(row?.intent || row?.transfer) }
  const publicationHash = publication => digest(JSON.stringify(publication))
  function approval(item, row) {
    if (!item.approval || !row?.approval_hash || item.approval.revision >= item.revision) fail('REAPPROVAL')
    if (!validatePublicationPayload(item.payload)) fail('PUBLIC_REVIEW')
    const payloadHash = digest(canonicalFeedback(item.payload))
    const publication = publicFeedbackIssue(item.payload, payloadHash)
    if (item.approval.hash !== payloadHash || !publication || publicationHash(publication) !== row.approval_hash) fail('PUBLIC_REVIEW')
    return publication
  }
  function advance(item, row, state, reason = null, receipt = null) {
    save({ ...row, reason })
    return transition(item, state, receipt)
  }
  function lease(item, row, token, now) {
    if (item.state !== 'PROCESSING' || !row || row.lease !== token || row.expires <= now || token === null) fail('STALE')
  }
  function normalize(item, row, now) {
    if (item.state !== 'PROCESSING' || !row || row.expires === null || row.expires > now) return item
    const expired = { ...row, lease: null, expires: null }
    return advance(item, expired, row?.intent ? 'UNKNOWN_REMOTE' : 'QUEUED', row?.intent ? 'REMOTE_UNVERIFIED' : null)
  }
  function verifyReceipt(item, row, receipt) {
    approval(item, row)
    if (!validateFeedbackReceipt(receipt, item)) fail('RECEIPT')
  }
  return {
    lookup, locked,
    approved(id, publication) { save({ ...empty(id), approval_hash: publicationHash(publication) }) },
    clear(id) { db.prepare('DELETE FROM registration WHERE id=?').run(id) },
    approval: id => approval(get(id), lookup(id)),
    recover(id, now) { return write(() => normalize(get(id), lookup(id), now)) },
    claim(id, now) {
      return write(() => {
        const item = normalize(get(id), lookup(id), now)
        const row = lookup(id)
        const retryableTransfer = item.state === 'BLOCKED' && row?.transfer?.startsWith('IN:') && row.reason === 'REMOTE_ACCESS'
        if ((item.state !== 'QUEUED' && !retryableTransfer) || row?.intent || row?.transfer?.startsWith('OUT:')) return { item, token: null }
        try {
          if (!db.prepare("SELECT 1 FROM events WHERE id=? AND revision=? AND state='QUEUED'").get(id, item.approval?.revision + 1 || 0)) fail('REAPPROVAL')
          approval(item, row)
        } catch (error) {
          if (!['PUBLIC_REVIEW', 'REAPPROVAL'].includes(error.code)) throw error
          return { item: advance(item, row ?? empty(id), 'REVIEW_REQUIRED', error.code), token: null }
        }
        const token = randomUUID()
        return { item: advance(item, { ...row, lease: token, expires: now + 120_000 }, 'PROCESSING'), token }
      })
    },
    checkpoint(id, token, now) {
      return write(() => {
        const item = get(id)
        const row = lookup(id)
        lease(item, row, token, now)
        approval(item, row)
        if (row.intent) fail('STALE')
        db.prepare('INSERT INTO registration_intents VALUES(?,?,?,?)').run(token, id, item.revision, now)
        save({ ...row, intent: token })
      })
    },
    assertLease(id, token, now) { lease(get(id), lookup(id), token, now) },
    complete(id, token, now, receipt) {
      return write(() => {
        const item = get(id)
        const row = lookup(id)
        lease(item, row, token, now)
        verifyReceipt(item, row, receipt)
        if ((receipt.state === 'REGISTERED') !== Boolean(row.intent)) fail('RECEIPT')
        return advance(item, { ...row, lease: null, expires: null }, receipt.state, null, receipt)
      })
    },
    stop(id, token, now, reason) {
      if (!feedbackReasons.includes(reason)) fail('INVALID')
      return write(() => {
        const item = get(id)
        const row = lookup(id)
        if (row?.lease !== token || item.state !== 'PROCESSING') return item
        if (row.expires <= now) return normalize(item, row, now)
        const uncertain = Boolean(row.intent)
        const state = uncertain ? 'UNKNOWN_REMOTE' : reason === 'REMOTE_ACCESS' ? 'BLOCKED' : 'REVIEW_REQUIRED'
        return advance(item, { ...row, lease: null, expires: null }, state, reason)
      })
    },
    reconcile(id, revision, receipt) {
      return write(() => {
        const item = get(id)
        const row = lookup(id)
        if (item.revision !== revision || item.state !== 'UNKNOWN_REMOTE' || !row?.intent || row.transfer?.startsWith('OUT:')) fail('STALE')
        verifyReceipt(item, row, receipt)
        if (receipt.state !== 'REGISTERED') fail('RECEIPT')
        return advance(item, row, receipt.state, null, receipt)
      })
    },
    reserveTransfer(id, transfer) {
      return write(() => {
        const item = get(id)
        const row = lookup(id)
        const publication = approval(item, row)
        if (item.state === 'PROCESSING' && row.transfer === 'OUT:' + transfer && !row.lease && !row.intent) {
          return { item, publication }
        }
        if (item.state !== 'QUEUED' || row.lease || row.transfer || row.intent) fail('STALE')
        return { item: advance(item, { ...row, transfer: 'OUT:' + transfer }, 'PROCESSING', 'TRANSFER_PENDING'), publication }
      })
    },
    bindTransfer(id, transfer, payloadHash, publication) {
      save({ ...empty(id), transfer: 'IN:' + transfer, approval_hash: publicationHash(publication) })
      const item = get(id)
      if (item.approval?.hash !== payloadHash) fail('STALE')
      approval(item, lookup(id))
    },
    importReceipt(id, transfer, revision, receipt) {
      return write(() => {
        const item = get(id)
        const row = lookup(id)
        if (row?.transfer !== 'OUT:' + transfer) fail('STALE')
        if (item.receipt) {
          if (item.revision === revision + 1 && JSON.stringify(item.receipt) === JSON.stringify(receipt)) return item
          fail('STALE')
        }
        if (item.revision !== revision || item.state !== 'PROCESSING') fail('STALE')
        verifyReceipt(item, row, receipt)
        return advance(item, row, receipt.state, null, receipt)
      })
    },
  }
}
