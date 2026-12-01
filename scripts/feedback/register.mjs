import { feedbackMarker, feedbackRepo } from '../../packages/contracts/src/feedback.mts'
import { issueNumber, issueUrl, readIssue, remoteError } from './github.mjs'

const limit = 10
function census(remote) {
  const rows = new Map()
  for (let page = 1; page <= limit; page++) {
    const items = remote.page(page)
    if (!Array.isArray(items) || items.length > 100) throw remoteError('REMOTE_UNVERIFIED')
    for (const issue of items) {
      if (!issueNumber(issue?.number) || rows.has(issue.number)) throw remoteError('REMOTE_UNVERIFIED')
      if (!issue.pull_request) readIssue(issue)
      rows.set(issue.number, issue)
    }
    if (items.length < 100) return rows
  }
  throw remoteError('REMOTE_UNVERIFIED')
}
function candidates(rows, id) {
  return [...rows.values()].filter(issue =>
    !issue.pull_request && issue.body?.toLowerCase().includes(id)).map(issue => issue.number)
}
function verified(remote, number, item, publication, state) {
  const issue = readIssue(remote.get(number), number)
  if (issue.title !== publication.title || issue.body !== publication.body) throw remoteError('REMOTE_CONFLICT')
  const id = item.payload.feedbackId
  return {
    schemaVersion: 1, repository: feedbackRepo, feedbackId: id, marker: feedbackMarker(id), hash: item.approval.hash,
    issueNumber: number, issueUrl: issueUrl(number), state,
  }
}
function match(rows, id) {
  const numbers = candidates(rows, id)
  if (numbers.length > 1) throw remoteError('REMOTE_CONFLICT')
  return numbers[0]
}

export function feedbackRegistrar(queue, remote, now = Date.now) {
  const store = queue.registration
  return {
    register(id) {
      const { item, token } = store.claim(id, now())
      if (!token) return item
      let intent = false
      try {
        const publication = store.approval(id)
        remote.preflight({ write: true })
        const first = census(remote)
        const existing = match(first, id)
        if (existing) return store.complete(id, token, now(), verified(remote, existing, item, publication, 'DUPLICATE_LINKED'))
        const checked = census(remote)
        const discovered = match(checked, id)
        if (discovered) return store.complete(id, token, now(), verified(remote, discovered, item, publication, 'DUPLICATE_LINKED'))
        if (first.size !== checked.size || [...first.keys()].some(number => !checked.has(number))) throw remoteError('REMOTE_UNVERIFIED')
        store.checkpoint(id, token, now())
        intent = true
        store.assertLease(id, token, now())
        const created = remote.create(publication)
        if (!issueNumber(created?.number)) throw remoteError('REMOTE_UNVERIFIED')
        return store.complete(id, token, now(), verified(remote, created.number, item, publication, 'REGISTERED'))
      } catch (error) {
        let reason = 'REMOTE_ACCESS'
        if (['REMOTE_CONFLICT', 'PUBLIC_REVIEW', 'REAPPROVAL'].includes(error.code)) reason = error.code
        else if (intent || error.code === 'REMOTE_UNVERIFIED') reason = 'REMOTE_UNVERIFIED'
        return store.stop(id, token, now(), reason)
      }
    },
    reconcile(id) {
      const item = store.recover(id, now())
      if (item.state !== 'UNKNOWN_REMOTE' || !store.lookup(id)?.intent) return item
      const publication = store.approval(id)
      remote.preflight()
      const existing = match(census(remote), id)
      if (!existing) return item
      return store.reconcile(id, item.revision, verified(remote, existing, item, publication, 'REGISTERED'))
    },
    suggest(id) {
      const publication = store.approval(id)
      remote.preflight()
      const clean = title => title.normalize('NFKC').toLowerCase().replace(/[^\p{L}\d]/gu, '')
      const key = clean(publication.title.split(': ').at(-1))
      if (key.length < 4) return []
      const suggestions = []
      for (const issue of census(remote).values()) {
        if (issue.pull_request || issue.body?.includes(id)) continue
        const title = clean(issue.title.split(': ').at(-1))
        if (title.includes(key) || (title.length >= 4 && key.includes(title))) suggestions.push(issueUrl(issue.number))
      }
      return suggestions.slice(0, 10)
    },
  }
}
