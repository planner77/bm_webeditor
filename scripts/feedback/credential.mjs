import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'

const credentialError = () => Object.assign(new Error('CREDENTIAL'), { code: 'CREDENTIAL' })

export function existingGitHubProcess(environment = process.env, spawn = spawnSync) {
  if (environment.GH_TOKEN && environment.GITHUB_TOKEN ||
      environment.GH_HOST && environment.GH_HOST !== 'github.com') throw credentialError()

  const env = { ...environment, GH_HOST: 'github.com', GH_PAGER: 'cat',
    GH_FORCE_TTY: '', GH_PROMPT_DISABLED: '1', GH_NO_UPDATE_NOTIFIER: '1', GH_DEBUG: '', DEBUG: '' }

  return (args, { input, maxBuffer = 8 * 1024 * 1024 } = {}) => spawn('gh', args, {
    input, shell: false, timeout: 6000, killSignal: 'SIGKILL', maxBuffer, stdio: ['pipe', 'pipe', 'ignore'], env,
  })
}

export function credentialFingerprint(run) {
  // Consume the resolved secret in a private pipe. Only the in-memory digest leaves this function.
  const { status, error, stdout } = run(['auth', 'token', '--hostname', 'github.com'], { maxBuffer: 1024 })
  if (!Buffer.isBuffer(stdout)) throw credentialError()
  try {
    let end = stdout.length
    if (stdout[end - 1] === 10) end--
    if (stdout[end - 1] === 13) end--
    const bytes = stdout.subarray(0, end)
    if (error || status !== 0 || bytes.length < 20 || bytes.some(byte => byte <= 32 || byte >= 127)) throw credentialError()
    return createHash('sha256').update(bytes).digest('hex')
  } finally {
    stdout.fill(0)
  }
}
