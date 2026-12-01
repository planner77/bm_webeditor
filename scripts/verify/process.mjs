import { spawn, spawnSync } from 'node:child_process'
import { closeSync, openSync } from 'node:fs'
import { constants } from 'node:os'
import { performance } from 'node:perf_hooks'

export function runProcess(argv, options) {
  const { cwd, env, stdout, stderr, timeout = 120_000, signal, grace = 750 } = options
  const startedAt = new Date().toISOString()
  const start = performance.now()
  return new Promise((resolve, reject) => {
    let out
    let err
    try {
      out = openSync(stdout, 'wx', 0o600)
      err = openSync(stderr, 'wx', 0o600)
    } catch (error) {
      if (out !== undefined) closeSync(out)
      reject(error)
      return
    }
    const child = spawn(argv[0], argv.slice(1), {
      cwd, env, shell: false, detached: true, stdio: ['ignore', out, err],
    })
    closeSync(out)
    closeSync(err)
    let reason = null
    let killTimer
    let finished = false
    let exit
    let exitSignal
    const kill = name => {
      if (!child.pid) return
      try { process.kill(-child.pid, name) } catch (error) {
        if (error.code !== 'ESRCH') throw error
      }
    }
    const complete = () => {
      if (finished) return
      finished = true
      clearTimeout(timer)
      clearTimeout(killTimer)
      signal?.removeEventListener('abort', abort)
      resolve({ startedAt, elapsedMs: Math.round(performance.now() - start), exit, signal: exitSignal, reason })
    }
    const stop = why => {
      if (reason || finished) return
      reason = why
      kill('SIGTERM')
      killTimer = setTimeout(() => {
        killTimer = undefined
        kill('SIGKILL')
        if (exit !== undefined) complete()
      }, grace)
    }
    const abort = () => stop('CANCELLED')
    const timer = setTimeout(() => stop('TIMED_OUT'), timeout)
    child.once('error', () => { reason ??= 'SPAWN_FAILED' })
    child.once('close', (code, name) => {
      exit = code
      exitSignal = name
      if (!killTimer) complete()
    })
    signal?.addEventListener('abort', abort, { once: true })
    if (signal?.aborted) abort()
  })
}

export function commandOutput(argv, options = {}) {
  const result = spawnSync(argv[0], argv.slice(1), {
    ...options, shell: false, encoding: 'utf8', timeout: options.timeout ?? 15_000, maxBuffer: 2 * 1024 * 1024,
  })
  if (result.status !== 0 || result.error) throw new Error('Preflight command failed: ' + argv[0])
  return result.stdout.trim()
}

export function exitFor(results, gate) {
  const reasons = results.map(result => result.reason)
  if (reasons.includes('CANCELLED')) return 128 + constants.signals.SIGINT
  if (reasons.includes('TIMED_OUT')) return 124
  if (reasons.includes('INTERNAL_ERROR')) return 3
  if (results.some(result => result.status === 'FAIL')) return 1
  if (results.some(result => result.status !== 'PASS') || gate === 'BLOCKED') return 2
  return 0
}

export function prerequisites(task, results) {
  return (task.needs ?? []).filter(id => results[id]?.status !== 'PASS')
}
