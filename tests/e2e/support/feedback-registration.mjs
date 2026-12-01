import { realpathSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { feedbackRepo } from '../../../packages/contracts/src/feedback.mts'
import { issueUrl, remoteError } from '../../../scripts/feedback/github.mjs'
import { feedbackRegistrar } from '../../../scripts/feedback/register.mjs'
import { openQueue } from '../../../scripts/local-feedback/queue.mjs'

export function browserRegistration(title) {
  const queue = openQueue(realpathSync(fileURLToPath(new URL('../../..', import.meta.url))))
  const item = queue.list({ state: 'QUEUED' }).find(row => row.payload.title === title)
  if (!item) { queue.close(); throw new Error('Synthetic queue item missing') }
  const id = item.payload.feedbackId
  let time = Date.now()
  let issue
  let writes = 0
  const number = 123456
  const registrar = feedbackRegistrar(queue, {
    preflight() {},
    page() { return issue ? [issue] : [] },
    get() { return issue },
    create(publication) {
      writes++
      issue = { ...publication, number, repository_url: 'https://api.github.com/repos/' + feedbackRepo,
        html_url: issueUrl(number), state: 'open' }
      throw remoteError()
    },
  }, () => time)
  return {
    hold() { queue.registration.claim(id, time) },
    lose() { time += 120_001; registrar.register(id) },
    reconcile() { registrar.reconcile(id) },
    writes() { return writes },
    close() { queue.close() },
  }
}
