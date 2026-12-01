import { spawnSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import {
  appendFileSync, closeSync, constants, cpSync, existsSync, fstatSync, ftruncateSync, lstatSync, mkdirSync, openSync, readFileSync, realpathSync, rmSync,
  writeFileSync,
} from 'node:fs'
import { join, resolve } from 'node:path'
import { setImmediate as settle } from 'node:timers/promises'
import { pathToFileURL } from 'node:url'
import { performance } from 'node:perf_hooks'
import { parseArgs } from 'node:util'
import { git, digest, sourceState, snapshot, checkSnapshot, validateAdmission, readJson, sha, treeRecords, watchSource } from './source.mjs'
import { admission, casesFor, planChanges, registry } from './registry.mjs'
import { environment, installState } from './environment.mjs'
import { loopbackOnly } from './offline.mjs'
import { evaluate } from './reporters.mjs'
import { exitFor, prerequisites, runProcess } from './process.mjs'
import { checkDocumentation, ignoredEvidence } from './docs.mjs'
import { appendEvents, excerpt, failureGroups, findOrigin, openRun, priorRuns, privateDirectory, reuseReason, seal, summary } from './evidence.mjs'

const help = `Usage: npm run verify -- --mode QUICK|VERIFY|FULL --issue N --base <full SHA>
Options: --plan | --list | --no-reuse | --resume <run-id> | --baseline
         --summary <run-id> [--failure <signature> [--offset N] [--limit 1..8192]]
         --profile foundation-linux | --help
         --phase host|connected|offline (plan/list view)
QUICK evidence is SCOPED. VERIFY/FULL exact eligibility covers Issue #5 Foundation.
Exit: 0 complete, 1 check failure, 2 blocked/incomplete, 3 invalid/internal, 124 timeout, 130 cancelled.`

const optionTypes = {
  mode: 'string', issue: 'string', base: 'string', profile: 'string', phase: 'string', plan: 'boolean', list: 'boolean',
  'no-reuse': 'boolean', resume: 'string', baseline: 'boolean', summary: 'string', failure: 'string',
  offset: 'string', limit: 'string', help: 'boolean',
}
const idPattern = /^\d{14}-[a-f0-9]{12}$/
const print = out => process.stdout.write(JSON.stringify(out) + '\n')
const timed = start => Math.round(performance.now() - start)
const gateReceipts = {
  26: 'ea6b63436c0565030ee4bd802ec78dc4f04097b9c08bf94750bf2e44e0aa360a',
  27: '1bc26ee8d4a48d3050569df705e94f0f88bcb941ac6f2d16ebc762cc13326ced',
  28: '2e30cd5040b31efe27a1ad8f8ceae043bd60a00b3ad90c7e01f7b98833c7efd5',
}

export function argumentsFor(args) {
  const { values } = parseArgs({ args, strict: true,
    options: Object.fromEntries(Object.entries(optionTypes).map(([name, type]) => [name, { type }])) })
  if (values.help) return values
  if (values.summary) {
    if (!idPattern.test(values.summary) || Object.keys(values).some(key => !['summary', 'failure', 'offset', 'limit'].includes(key)) ||
        values.failure && !/^[0-9a-f]{20}$/.test(values.failure) ||
        !values.failure && (values.offset || values.limit)) throw new Error('Invalid evidence query')
    return values
  }
  if (!['QUICK', 'VERIFY', 'FULL'].includes(values.mode) || !/^[1-9][0-9]{0,8}$/.test(values.issue ?? '') ||
      !/^[a-f0-9]{40}$/.test(values.base ?? '') ||
      values.profile && values.profile !== 'foundation-linux' ||
      values.phase && (!['host', 'connected', 'offline'].includes(values.phase) || !values.plan && !values.list) || values.failure || values.offset || values.limit ||
      values.plan && values.list || values.baseline && (values.resume || values['no-reuse'] || values.mode !== 'FULL') ||
      values.resume && (!idPattern.test(values.resume) || values['no-reuse']) ||
      (values.plan || values.list) && (values.resume || values.baseline || values['no-reuse'])) throw new Error('Invalid run arguments')
  return { ...values, issue: Number(values.issue) }
}

function roots(root) {
  for (const path of ignoredEvidence) git(root, 'check-ignore', '--quiet', '--no-index', '--', path)
  const local = join(root, '.local')
  if (!existsSync(local)) mkdirSync(local, { mode: 0o700 })
  if (!lstatSync(local).isDirectory() || lstatSync(local).uid !== process.getuid()) throw new Error('Invalid .local directory')
  const base = join(local, 'verify')
  const store = join(base, 'runs')
  privateDirectory(base)
  privateDirectory(store)
  return { base, store }
}

function lookup(root, store, opts) {
  const { dir, result } = openRun(store, opts.summary)
  if (!opts.failure) { print(summary(result)); return 0 }
  const group = result.groups.find(item => item.signature === opts.failure)
  if (!group) throw new Error('Failure signature unavailable')
  const offset = Number(opts.offset ?? 0)
  const limit = Number(opts.limit ?? 8192)
  const artifact = result.artifacts.find(([path, size]) => path === group.task + '/stderr' && size) ??
    result.artifacts.find(([path]) => path === group.task + '/stdout')
  if (!artifact) { print({ signature: group.signature, task: group.task, reason: group.reason, rawBytes: 0 }); return 0 }
  const bytes = readFileSync(join(dir, 'artifacts', artifact[0]))
  const data = excerpt(bytes, offset, limit, root)
  print({ signature: group.signature, artifact: artifact[0], ...data })
  return 0
}

const gateCommand = ['gh', 'api', 'repos/planner77/bm_webeditor/issues?state=open&per_page=100',
  '--jq', '[.[] | select(.number == 26 or .number == 27 or .number == 28) | {number,body,state}]']
export function validateGates(rows) {
  return Array.isArray(rows) && rows.length === 3 && new Set(rows.map(row => row.number)).size === 3 &&
    rows.every(row => row.state === 'open' && typeof row.body === 'string' && sha(row.body) === gateReceipts[row.number])
}

function pathsFor(dir, id) {
  const task = join(dir, 'artifacts', id)
  privateDirectory(task)
  return { dir: task, stdout: join(task, 'stdout'), stderr: join(task, 'stderr'), report: join(task, 'report.json') }
}

function filesFor(task, workspace, paths) {
  if (task.output && existsSync(join(workspace, task.output))) {
    cpSync(join(workspace, task.output), join(paths.dir, 'dist'), { recursive: true, errorOnExist: true })
  }
  if (task.kind !== 'browser') return
  const output = join(workspace, 'output/playwright')
  for (const name of ['net-' + task.mode + '.json', 'run-' + task.mode]) {
    const source = join(output, name)
    if (existsSync(source)) cpSync(source, join(paths.dir, name), { recursive: true, errorOnExist: true })
  }
}

function requiredArtifacts(task, paths) {
  if (task.output) return existsSync(join(paths.dir, 'dist/module-graph.json'))
  if (task.kind === 'browser') return existsSync(join(paths.dir, 'net-' + task.mode + '.json'))
  return true
}

async function execute(task, ctx, paths) {
  const argv = task.command?.map(arg => arg.replace('@artifact', paths.dir))
  const start = performance.now()
  if (task.kind === 'docs') {
    try {
      const details = checkDocumentation(ctx.root, ctx.source)
      writeFileSync(paths.stdout, JSON.stringify(details) + '\n', { mode: 0o600 })
      writeFileSync(paths.stderr, '', { mode: 0o600 })
      return { argv: ['git', 'diff --check', 'check-ignore', 'relative links', 'regression map'], exit: 0,
        status: 'PASS', details, elapsedMs: timed(start) }
    } catch (error) {
      writeFileSync(paths.stderr, String(error) + '\n', { mode: 0o600 })
      return { exit: 1, status: 'FAIL', reason: 'DOCUMENTATION_INTEGRITY', elapsedMs: timed(start) }
    }
  }
  if (task.kind === 'gates') {
    const child = await runProcess(gateCommand, { ...paths, cwd: ctx.root, timeout: 30_000, signal: ctx.signal })
    let valid = false
    try { valid = validateGates(readJson(paths.stdout)) } catch { /* missing or stale receipt */ }
    return { ...child, argv: gateCommand, status: child.exit === 0 && valid && !child.reason ? 'PASS' : 'BLOCKED',
      reason: child.reason ?? (child.exit === 0 && valid ? null : 'ADMISSION_EVIDENCE_UNAVAILABLE') }
  }
  const workspace = ctx.workspaces[task.phase]
  const isOffline = task.phase === 'offline'
  const wrapped = isOffline ? ['unshare', '-Urn', '--pid', '--fork', '--kill-child', '--mount-proc', 'node', 'scripts/verify/offline.mjs', task.id, paths.dir, ctx.env.parentNamespace] : argv
  const child = await runProcess(wrapped, { ...paths, cwd: workspace.root, signal: ctx.signal,
    env: { ...ctx.env.child(workspace.home), ...task.env },
    timeout: (task.timeout ?? 120) * 1000,
  })
  let isolation
  if (isOffline) {
    try {
      const proof = readJson(join(paths.dir, 'namespace.json'))
      isolation = proof.parent === ctx.env.parentNamespace && loopbackOnly(proof.interfaces, proof.ipv4, proof.ipv6, proof.namespace, proof.parent)
    } catch { isolation = false }
    if (!isolation && !child.reason) child.reason = 'ISOLATION_UNAVAILABLE'
  }
  filesFor(task, workspace.root, paths)
  const discovered = ctx.results[(task.needs ?? []).find(id => id === 'unit.discovery' || id.startsWith('e2e.list.'))]?.observed
  let verdict = evaluate(task, child, paths, workspace.root, discovered)
  if (verdict.status === 'PASS' && !requiredArtifacts(task, paths)) verdict = { status: 'BLOCKED', reason: 'REQUIRED_ARTIFACT_MISSING' }
  if (verdict.status === 'PASS' && ['offline.install', 'install.strict'].includes(task.id)) {
    workspace.install = installState(workspace.root)
    verdict.details = { installedHash: workspace.install }
  }
  return { ...child, argv: task.command, cwd: task.phase, isolation, ...verdict }
}

function makeWorkspace(dir, root, source, phase) {
  const target = join(dir, 'work', phase)
  const home = join(target, 'home')
  const workspace = join(target, 'checkout')
  privateDirectory(home)
  privateDirectory(workspace)
  snapshot(root, workspace, source.files)
  return { root: workspace, home, install: null }
}

function taskKey(task, ctx) {
  const workspace = ctx.workspaces[task.phase]
  const dependencies = (task.needs ?? []).map(id => {
    const row = ctx.results[id]
    return [id, row.key, row.details, row.observed?.map(item => item.id), row.outputHash]
  })
  return digest({ source: ctx.source.hash, task, expected: casesFor(task), dependencies,
    install: workspace?.install || null, env: ctx.identity, scope: ctx.plan.scope })
}

function reportMetrics(results, artifacts, start, baseline, coverage) {
  return {
    elapsedMs: timed(start),
    commands: Object.values(results).filter(row => row.disposition === 'EXECUTED' && row.startedAt).length,
    executed: Object.values(results).filter(row => row.disposition === 'EXECUTED').length,
    reused: Object.values(results).filter(row => row.disposition === 'REUSED').length,
    cases: coverage,
    taskMs: Object.values(results).reduce((sum, row) => sum + (row.elapsedMs ?? 0), 0),
    logBytes: artifacts.filter(([path]) => path.endsWith('/stdout') || path.endsWith('/stderr')).reduce((sum, [, size]) => sum + size, 0),
    rawBytes: artifacts.reduce((sum, [, size]) => sum + size, 0),
    baseline, excerptBytes: 0, llmCalls: 0, tokens: 'UNKNOWN',
  }
}

export function acquireLease(file) {
  const fd = openSync(file, constants.O_NOFOLLOW | constants.O_CREAT | constants.O_RDWR, 0o600)
  try {
    const stat = fstatSync(fd)
    if (!stat.isFile() || stat.nlink !== 1 || stat.uid !== process.getuid() || stat.mode & 0o077) {
      throw new Error('Invalid resource lock file')
    }
    const lock = spawnSync('flock', ['-n', '-E', '99', '3'], { stdio: ['ignore', 'ignore', 'ignore', fd], timeout: 3_000 })
    if (lock.status === 99) throw Object.assign(new Error('Verification resource busy'), { code: 'EEXIST' })
    if (lock.status !== 0) throw new Error('Resource lock unavailable')
    ftruncateSync(fd, 0)
    return fd
  } catch (error) {
    closeSync(fd)
    throw error
  }
}

async function run(root, locations, opts, source, plan) {
  const start = performance.now()
  const id = new Date().toISOString().slice(0, 19).replace(/\D/g, '') + '-' + randomBytes(6).toString('hex')
  const dir = join(locations.store, id)
  const lock = join(locations.base, 'run.lock')
  const lease = acquireLease(lock)
  const controller = new AbortController()
  const abort = () => controller.abort()
  for (const name of ['SIGINT', 'SIGTERM']) process.once(name, abort)
  const workspaces = {}
  const results = {}
  let identity = null
  let cache = { misses: [] }
  let env
  let drift = false
  const watchers = []
  const changed = () => { drift = true }
  try {
    writeFileSync(lease, JSON.stringify({ pid: process.pid, id }), { flush: true })
    privateDirectory(dir)
    privateDirectory(join(dir, 'artifacts'))
    try {
      const needsToolchain = plan.required.some(name => registry[name].phase !== 'host' || name === 'admission.gates')
      if (needsToolchain) {
        validateAdmission(root, source)
        env = environment()
      }
      identity = digest({ source: source.hash, base: source.base, lock: source.lock, criteria: source.criteria,
        fixtures: source.fixtures, registry: source.registry, environment: env?.hash ?? null, plan })
      const origins = opts.resume ? [opts.resume] : priorRuns(locations.store).filter(candidate => candidate !== id)
      if (!opts['no-reuse'] && !opts.baseline) cache = findOrigin(locations.store, origins, identity)
      if (opts.resume && !cache.origin) {
        results['run.resume'] = { status: 'BLOCKED', reason: 'INVALID_RESUME_EVIDENCE', disposition: 'NOT_RUN' }
        throw new Error('Explicit resume receipt is missing, invalid or from a different source, scope or environment')
      }
      for (const phase of ['connected', 'offline']) {
        if (plan.required.some(name => registry[name].phase === phase)) workspaces[phase] = makeWorkspace(dir, root, source, phase)
      }
      watchers.push(watchSource(root, source.files, changed, true))
      for (const ws of Object.values(workspaces)) watchers.push(watchSource(ws.root, source.files, changed))
      const validated = new Map()
      const ctx = { root, source, plan, identity, results, workspaces, env, signal: controller.signal }
      for (const name of plan.required) {
        const task = registry[name]
        const blocked = prerequisites(task, results)
        if (controller.signal.aborted || drift || blocked.length) {
          results[name] = { status: 'BLOCKED', reason: controller.signal.aborted ? 'CANCELLED' : drift ? 'DRIFT' : 'PREREQUISITE', blocked,
            disposition: 'NOT_RUN', expected: casesFor(task) }
          continue
        }
        // Live admission preflight is mandatory before installing the Foundation dependency graph.
        if (task.phase !== 'host' && results['admission.gates']?.status !== 'PASS') {
          results[name] = { status: 'BLOCKED', reason: 'ADMISSION_EVIDENCE_UNAVAILABLE', disposition: 'NOT_RUN', expected: casesFor(task) }
          continue
        }
        const key = taskKey(task, ctx)
        const selectedOrigin = cache.origin?.result
        const referenced = selectedOrigin?.results[name]?.origin
        const origin = referenced ? openRun(locations.store, referenced, new Set(), validated).result : selectedOrigin
        const reuse = reuseReason(origin, { identity, scope: plan.scope, key }, task)
        if (!reuse) {
          const original = origin.results[name]
          results[name] = { ...original, disposition: 'REUSED', origin: origin.id, elapsedMs: 0 }
          continue
        }
        const paths = pathsFor(dir, name)
        const row = await execute(task, ctx, paths)
        const outputHash = task.output && existsSync(join(paths.dir, 'dist')) ?
          digest(treeRecords(join(paths.dir, 'dist'))) : undefined
        results[name] = { ...row, key, disposition: 'EXECUTED', cacheEligible: !task.fresh,
          cacheDecision: opts['no-reuse'] ? 'NO_REUSE_REQUESTED' : reuse, ...(outputHash ? { outputHash } : {}) }
        if (opts.baseline) {
          const transcript = join(dir, 'artifacts', 'direct-commands.log')
          const append = bytes => appendFileSync(transcript, bytes, { mode: 0o600 })
          append(JSON.stringify({ task: name, argv: row.argv, exit: row.exit }) + '\n')
          for (const file of [paths.stdout, paths.stderr]) if (existsSync(file)) append(readFileSync(file))
        }
      }
      for (const origin of new Set(Object.values(results).filter(row => row.origin).map(row => row.origin))) {
        openRun(locations.store, origin)
      }
      await settle()
      const checks = {
        sourceEvents: !drift,
        source: sourceState(root, source.base).hash === source.hash,
        environment: !env || env.check(),
      }
      for (const [phase, ws] of Object.entries(workspaces)) {
        checks[phase + '.source'] = checkSnapshot(ws.root, source.files)
        checks[phase + '.install'] = Boolean(!ws.install || installState(ws.root) === ws.install)
      }
      if (Object.values(checks).includes(false) || controller.signal.aborted) {
        const details = Object.keys(checks).filter(name => !checks[name])
        const paths = pathsFor(dir, 'run.integrity')
        writeFileSync(paths.stderr, JSON.stringify({ failed: details }) + '\n', { mode: 0o600 })
        results['run.integrity'] = { status: 'BLOCKED', reason: controller.signal.aborted ? 'CANCELLED' : 'DRIFT',
          disposition: 'NOT_RUN', details }
      }
    } catch (error) {
      const paths = pathsFor(dir, 'run.integrity')
      writeFileSync(paths.stderr, String(error) + '\n', { mode: 0o600 })
      results['run.integrity'] = { status: 'BLOCKED', reason: controller.signal.aborted ? 'CANCELLED' :
        results['run.resume'] ? 'INVALID_RESUME_EVIDENCE' : identity ? 'INTERNAL_ERROR' : 'PREFLIGHT_BLOCKED', disposition: 'NOT_RUN' }
    } finally {
      for (const close of watchers) close()
      // Build/browser artifacts already live in the private per-task bundle.
      rmSync(join(dir, 'work'), { recursive: true, force: true })
    }
    for (const task of plan.required) {
      results[task] ??= { status: 'NOT_TESTED', reason: 'MISSING_TASK', disposition: 'NOT_RUN', expected: casesFor(registry[task]) }
    }
    const complete = Object.values(results).every(row => row.status === 'PASS')
    const gate = !complete ? 'BLOCKED' : plan.scope === 'SCOPED' ? 'SCOPED' :
      plan.issueCoverage === 'ISSUE_5_FOUNDATION' && !plan.unresolved?.length ? 'ELIGIBLE' : 'BLOCKED'
    const exit = exitFor(Object.values(results), gate)
    const groups = failureGroups(results, root)
    const artifacts = treeRecords(join(dir, 'artifacts'))
    const coverage = Object.fromEntries(Object.entries(results).filter(([, row]) => row.counts)
      .map(([name, row]) => [name, { expected: row.expected.length, seen: row.observed.length, ...row.counts }]))
    const logs = Object.fromEntries(artifacts.filter(([path]) => /\/(?:stdout|stderr)$/.test(path))
      .map(([path, bytes, hash]) => {
        const raw = readFileSync(join(dir, 'artifacts', path))
        const lines = raw.reduce((sum, byte) => sum + Number(byte === 10), 0) + Number(bytes > 0 && raw.at(-1) !== 10)
        return [path, { bytes, hash, lines }]
      }))
    const metrics = reportMetrics(results, artifacts, start, Boolean(opts.baseline),
      Object.fromEntries(Object.entries(coverage).filter(([name]) => ['unit.all', 'e2e.preview', 'e2e.dev'].includes(name))
        .map(([name, counts]) => [name, [counts.PASS, counts.expected]])))
    const result = { id, gate, exit, identity, results, groups, metrics, coverage, logs, plan, cacheMisses: cache.misses,
      source: { head: source.head, base: source.base, hash: source.hash, lock: source.lock, criteria: source.criteria,
        fixture: source.fixtures, registry: source.registry },
      environment: env ? { ...env.details, hash: env.hash } : null,
      phases: Object.fromEntries(Object.entries(workspaces).map(([phase, ws]) =>
        [phase, { hash: digest([phase, env.hash, ws.install]), installedHash: ws.install }])),
    }
    const compact = summary(result)
    appendEvents(join(locations.base, 'events.jsonl'), groups.map(group => ({
      eventId: digest([id, group.signature]), createdAt: new Date().toISOString(), run: id,
      issue: plan.issue, source: result.source, environment: env?.hash, ...group,
      command: results[group.task]?.argv, exit: results[group.task]?.exit, signal: results[group.task]?.signal,
      artifacts: artifacts.filter(([path]) => path.startsWith(group.task + '/')),
    })))
    seal(dir, result)
    print(compact)
    return exit
  } finally {
    for (const name of ['SIGINT', 'SIGTERM']) process.removeListener(name, abort)
    closeSync(lease)
  }
}

async function main() {
  const opts = argumentsFor(process.argv.slice(2))
  if (opts.help) { process.stdout.write(help + '\n'); return 0 }
  process.umask(0o077)
  const root = realpathSync(resolve(git(process.cwd(), 'rev-parse', '--show-toplevel').toString().trim()))
  if (opts.summary) {
    try { return lookup(root, roots(root).store, opts) } catch {
      print({ gate: 'BLOCKED', exit: 2, reason: 'INVALID_OR_INCOMPLETE_EVIDENCE' })
      return 2
    }
  }
  let source
  try { source = sourceState(root, opts.base) } catch {
    print({ gate: 'BLOCKED', exit: 2, reason: 'SOURCE_OR_BASE_UNAVAILABLE' })
    return 2
  }
  const plan = planChanges(source.changes, opts.mode, opts.issue)
  if (opts.plan || opts.list) {
    const tasks = plan.required.filter(id => !opts.phase || registry[id].phase === opts.phase)
    print({ gate: 'NOT_TESTED', source: { head: source.head, base: source.base, hash: source.hash }, plan,
      ...(opts.phase ? { phase: opts.phase, phaseTasks: tasks } : {}),
      ...(opts.list ? { tasks: tasks.map(id => ({ ...registry[id], cases: casesFor(registry[id]) })) } : {}) })
    return 0
  }
  try {
    return await run(root, roots(root), opts, source, plan)
  } catch (error) {
    if (error.code !== 'EEXIST') throw error
    print({ gate: 'BLOCKED', exit: 2, reason: 'RESOURCE_LOCK_OR_COLLISION' })
    return 2
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().then(code => { process.exitCode = code }).catch(() => {
    print({ gate: 'BLOCKED', exit: 3, reason: 'INVALID_ARGUMENT_OR_INTERNAL_ERROR' })
    process.exitCode = 3
  })
}
