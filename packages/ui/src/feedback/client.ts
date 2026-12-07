const endpoint = '/api/feedback/v1/'
let token: Promise<string> | undefined

export class FeedbackRequestError extends Error {}

async function request<T>(path: string, init: RequestInit): Promise<T> {
  const response = await fetch(endpoint + path, { ...init, credentials: 'omit', redirect: 'error', cache: 'no-store' })
  const result = await response.json()
  if (!response.ok) throw new FeedbackRequestError(result.code)
  return result
}

export function requestBuildInfo(signal: AbortSignal): Promise<unknown> {
  return request('build-info', { signal })
}

export async function feedbackRequest<T>(path: string, method = 'GET', body?: object): Promise<T> {
  if (!/^(?:drafts|items(?:\?[a-zA-Z0-9_=&%-]+|\/[a-f0-9-]{36}(?:\/(?:draft|preview|approve|cancel))?)?)$/.test(path)) {
    throw new FeedbackRequestError('INVALID')
  }
  const getToken = () => request<{ token: string }>('session', {}).then(result => result.token)
  const attempt = async () => {
    token ??= getToken().catch(error => { token = undefined; throw error })
    const headers: Record<string, string> = { 'X-BM-Feedback': await token }
    if (body) headers['Content-Type'] = 'application/json'
    return request<T>(path, { method, headers, body: body && JSON.stringify(body) })
  }
  try { return await attempt() }
  catch (error) {
    if (!(error instanceof FeedbackRequestError) || error.message !== 'SESSION') throw error
    token = undefined
    return attempt()
  }
}
