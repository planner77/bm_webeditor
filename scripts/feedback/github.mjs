import { credentialFingerprint, existingGitHubProcess } from './credential.mjs'
import { feedbackRepo } from '../../packages/contracts/src/feedback.mts'

const api = 'repos/' + feedbackRepo
const ownerId = 45478892
const repoId = 1477912337
export const actorPattern = /^[a-z\d](?:[a-z\d-]{0,37}[a-z\d])?$/i
export const remoteError = (code = 'REMOTE_ACCESS') => Object.assign(new Error(code), { code })

function ghApi(run, method, endpoint, payload) {
  const args = ['api', '--hostname', 'github.com', '--method', method, endpoint, '--include',
    '-H', 'Accept: application/vnd.github+json', '-H', 'X-GitHub-Api-Version: 2022-11-28']
  if (payload) args.push('--input', '-')
  const result = run(args, { input: payload && JSON.stringify(payload) })
  if (result.error || result.status !== 0) throw remoteError()
  const response = result.stdout.toString('utf8')
  const separator = /\r?\n\r?\n/.exec(response)
  if (!separator) throw remoteError('REMOTE_UNVERIFIED')
  const headers = response.slice(0, separator.index)
  const code = method === 'POST' ? 201 : 200
  if (!new RegExp('^HTTP/[0-9.]+ ' + code + '(?: |\\r?\\n)').test(headers)) throw remoteError('REMOTE_UNVERIFIED')
  const scopes = [...headers.matchAll(/^x-oauth-scopes:[ \t]*([^\r\n]*)/gim)]
  try {
    return { body: JSON.parse(response.slice(separator.index + separator[0].length)),
      scopes: scopes.length === 1 ? scopes[0][1].split(',').map(scope => scope.trim()).filter(Boolean) : [] }
  } catch { throw remoteError('REMOTE_UNVERIFIED') }
}
export const issueNumber = number => Number.isSafeInteger(number) && number > 0
export const issueUrl = number => `https://github.com/${feedbackRepo}/issues/${number}`

export function githubRemote(expectedActor, options = {}) {
  if (typeof expectedActor !== 'string' || !actorPattern.test(expectedActor)) throw remoteError()
  const run = options.run ?? existingGitHubProcess()
  const fingerprint = options.fingerprint ?? (() => credentialFingerprint(run))
  let binding
  let boundActor
  let writeAllowed = false

  function assertCredential() {
    const current = fingerprint()
    if (typeof current !== 'string' || !/^[a-f0-9]{64}$/.test(current) || binding && current !== binding) throw remoteError()
    binding = current
  }
  function request(method, endpoint, payload) {
    assertCredential()
    const response = ghApi(run, method, endpoint, payload)
    assertCredential()
    return response
  }
  const get = path => request('GET', path).body
  return {
    preflight({ write = false } = {}) {
      writeAllowed = false
      const { body: actor, scopes } = request('GET', 'user')
      const repo = get(api)
      if (typeof actor?.login !== 'string' || actor.login.toLowerCase() !== expectedActor.toLowerCase() ||
          !issueNumber(actor.id) || boundActor !== undefined && actor.id !== boundActor ||
          repo?.id !== repoId || repo.owner?.id !== ownerId ||
          repo.full_name !== feedbackRepo || repo.archived !== false || repo.visibility !== 'public' ||
          repo.has_issues !== true || repo.html_url !== 'https://github.com/' + feedbackRepo) throw remoteError()
      boundActor = actor.id
      if (write) {
        if (!Array.isArray(scopes) || !scopes.some(scope => scope === 'repo' || scope === 'public_repo') ||
            !['admin', 'push', 'triage'].some(role => repo.permissions?.[role] === true) ||
            get(api + '/actions/permissions')?.enabled !== false) throw remoteError()
        writeAllowed = true
      }
    },
    page(page) {
      if (!Number.isInteger(page) || page < 1 || page > 10) throw remoteError('REMOTE_UNVERIFIED')
      return get(api + '/issues?state=all&sort=created&direction=asc&per_page=100&page=' + page)
    },
    get(number) {
      if (!issueNumber(number)) throw remoteError('REMOTE_UNVERIFIED')
      return get(api + '/issues/' + number)
    },
    create(publication) {
      if (!writeAllowed) throw remoteError()
      writeAllowed = false
      return request('POST', api + '/issues', publication).body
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
