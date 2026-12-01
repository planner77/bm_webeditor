import { spawnSync } from 'node:child_process'
import { feedbackRepo } from '../../packages/contracts/src/feedback.mts'

const api = 'repos/' + feedbackRepo
const ownerId = 45478892
const repoId = 1477912337
export const actorPattern = /^[a-z\d](?:[a-z\d-]{0,37}[a-z\d])?$/i
export const remoteError = (code = 'REMOTE_ACCESS') => Object.assign(new Error(code), { code })

function ghApi(method, endpoint, payload, token) {
  const args = ['api', '--hostname', 'github.com', '--method', method, endpoint,
    '-H', 'Accept: application/vnd.github+json', '-H', 'X-GitHub-Api-Version: 2022-11-28']
  if (payload) args.push('--input', '-')
  const result = spawnSync('gh', args, {
    input: payload && JSON.stringify(payload), encoding: 'utf8', shell: false, timeout: 6000,
    killSignal: 'SIGKILL', maxBuffer: 8 * 1024 * 1024, stdio: ['pipe', 'pipe', 'pipe'],
    env: { ...process.env, ...(token && { GH_TOKEN: token }), GH_HOST: 'github.com',
      GH_PROMPT_DISABLED: '1', GH_NO_UPDATE_NOTIFIER: '1', GH_DEBUG: '', DEBUG: '' },
  })
  if (result.error || result.status !== 0) throw remoteError()
  try { return JSON.parse(result.stdout) }
  catch { throw remoteError('REMOTE_UNVERIFIED') }
}
export const issueNumber = number => Number.isSafeInteger(number) && number > 0
export const issueUrl = number => `https://github.com/${feedbackRepo}/issues/${number}`

export function githubRemote(expectedActor, { call = ghApi, credential } = {}) {
  if (typeof expectedActor !== 'string' || !actorPattern.test(expectedActor)) throw remoteError()
  const get = path => call('GET', path, undefined, credential?.token)
  return {
    preflight({ write = false } = {}) {
      if (write && !credential) throw remoteError()
      const actor = get('user')
      const repo = get(api)
      if (typeof actor?.login !== 'string' || actor.login.toLowerCase() !== expectedActor.toLowerCase() ||
          !issueNumber(actor.id) || repo?.id !== repoId || repo.owner?.id !== ownerId ||
          repo.full_name !== feedbackRepo || repo.archived !== false || repo.visibility !== 'public' ||
          repo.has_issues !== true || repo.html_url !== 'https://github.com/' + feedbackRepo) throw remoteError()
      if (write && (actor.id !== credential.actorId || (!repo.permissions?.admin && !repo.permissions?.push && !repo.permissions?.triage) ||
          get(api + '/actions/permissions')?.enabled !== false)) throw remoteError()
    },
    page(page) { return get(api + '/issues?state=all&sort=created&direction=asc&per_page=100&page=' + page) },
    get(number) {
      if (!issueNumber(number)) throw remoteError('REMOTE_UNVERIFIED')
      return get(api + '/issues/' + number)
    },
    create(publication) {
      if (!credential) throw remoteError()
      return call('POST', api + '/issues', publication, credential.token)
    },
  }
}

export function readIssue(issue, number = issue?.number) {
  if (!issueNumber(number) || issue?.number !== number || issue.pull_request ||
      issue.repository_url !== 'https://api.github.com/' + api ||
      issue.html_url !== issueUrl(number) || !['open', 'closed'].includes(issue.state) ||
      typeof issue.title !== 'string' || (issue.body !== null && typeof issue.body !== 'string')) throw remoteError('REMOTE_CONFLICT')
  return issue
}
