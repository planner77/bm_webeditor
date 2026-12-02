import {
  appendFileSync, constants, existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync,
} from 'node:fs'
import { dirname, join } from 'node:path'
import { casesFor, exactIssuePlan, planChanges, registry } from './registry.mjs'
import { loopbackOnly } from './offline.mjs'
import { coverage } from './reporters.mjs'
import { digest, readJson, sha, treeRecords } from './source.mjs'

const runId = /^\d{14}-[a-f0-9]{12}$/
export const evidenceVersion = 1

export function privateDirectory(dir) {
  const parent = dirname(dir)
  if (!existsSync(parent)) privateDirectory(parent)
  if (!existsSync(dir)) mkdirSync(dir, { mode: 0o700 })
  const stat = lstatSync(dir)
  if (!stat.isDirectory() || stat.uid !== process.getuid() || stat.mode & 0o077) {
    throw new Error('Evidence directory must be private, owned and symlink-free')
  }
}

function atomic(file, data) {
  writeFileSync(file + '.tmp', data, { flag: 'wx', mode: 0o600, flush: true })
  renameSync(file + '.tmp', file)
}

function artifactLedger(dir) {
  privateDirectory(join(dir, 'artifacts'))
  const records = treeRecords(join(dir, 'artifacts'))
  if (records.some(([path, type]) => type === 'link' || lstatSync(join(dir, 'artifacts', path)).nlink !== 1)) {
    throw new Error('Linked evidence artifact')
  }
  return records
}

export function seal(dir, result) {
  const artifacts = artifactLedger(dir)
  const complete = { ...result, version: evidenceVersion, artifacts }
  const body = JSON.stringify(complete)
  atomic(join(dir, 'result.json'), body)
  atomic(join(dir, 'seal.sha256'), sha(body))
  return complete
}

export function receiptIdentity(source, environment, plan) {
  return digest({ source: source.hash, base: source.base, lock: source.lock, criteria: source.criteria,
    fixtures: source.fixture, registry: source.registry, environment: environment?.hash ?? null, plan })
}

export function receiptTaskKey(task, receipt) {
  const dependencies = (task.needs ?? []).map(id => {
    const row = receipt.results[id]
    return [id, row.key, row.details, row.observed?.map(item => item.id), row.outputHash]
  })
  const install = ['install.strict', 'offline.install'].includes(task.id) ? null : receipt.phases[task.phase]?.installedHash ?? null
  return digest({ source: receipt.source.hash, task, expected: casesFor(task), dependencies,
    install, env: receipt.identity, scope: receipt.plan.scope })
}

function checkReceipts(store, dir, result, seen, validated) {
  const complete = ['ELIGIBLE', 'SCOPED'].includes(result.gate)
  const required = result.plan?.required
  if (!Array.isArray(required) || new Set(required).size !== required.length || !result.results ||
      required.some(id => !registry[id] || !result.results[id])) throw new Error('Incomplete evidence plan')
  if (!complete) return
  const { source, environment, plan, phases } = result
  if (!['QUICK', 'VERIFY', 'FULL'].includes(plan.mode) || !Number.isSafeInteger(plan.issue) || plan.issue < 1) {
    throw new Error('Invalid completed run mode or issue')
  }
  const expectedPlan = planChanges(source.changes, plan.mode, plan.issue)
  if (result.exit !== 0 || !required.length || Object.keys(result.results).length !== required.length ||
      digest(expectedPlan) !== digest(plan) || receiptIdentity(source, environment, plan) !== result.identity ||
      (result.gate === 'ELIGIBLE' ? !exactIssuePlan(plan) : plan.scope !== 'SCOPED')) {
    throw new Error('Invalid completed run plan or identity')
  }
  const plannedPhases = [...new Set(required.map(id => registry[id].phase))].filter(phase => phase !== 'host').sort()
  if (digest(Object.keys(phases).sort()) !== digest(plannedPhases) || plannedPhases.some(phase =>
    !/^[0-9a-f]{64}$/.test(phases[phase].installedHash) ||
    phases[phase].hash !== digest([phase, environment.hash, phases[phase].installedHash]))) {
    throw new Error('Invalid completed phase provenance')
  }
  const paths = new Set(result.artifacts.map(([path]) => path))
  for (const id of required) {
    const row = result.results[id]
    const task = registry[id]
    if (row.status !== 'PASS' || row.exit !== 0 || row.reason || row.key !== receiptTaskKey(task, result) ||
        task.command && digest(row.argv) !== digest(task.command) || task.phase !== 'host' && row.cwd !== task.phase) {
      throw new Error('Missing successful task proof')
    }
    if (task.kind?.startsWith('unit') || task.kind?.startsWith('browser')) {
      const list = task.kind.endsWith('-list')
      const expected = casesFor(task)
      if (digest(expected) !== digest(row.expected) || coverage(expected, row.observed, list).status !== 'PASS' ||
          !list && coverage(expected, row.discovered.map(id => ({ id, status: 'DISCOVERED' })), true).status !== 'PASS') {
        throw new Error('Incomplete case proof')
      }
    }
    if (row.disposition === 'REUSED') {
      const { result: origin } = openRun(store, row.origin, seen, validated)
      const original = origin.results[id]
      if (reuseReason(origin, { identity: result.identity, scope: result.plan.scope, key: row.key }, task) ||
          digest({ ...original, disposition: 'REUSED', origin: row.origin, elapsedMs: 0 }) !== digest(row)) {
        throw new Error('Incomplete reused proof')
      }
      continue
    }
    const mandatory = ['stdout', 'stderr']
    if (task.phase === 'offline') mandatory.push('namespace.json')
    if (task.kind === 'unit') mandatory.push('report.json')
    if (task.kind === 'browser') mandatory.push('net-' + task.mode + '.json')
    if (task.output) mandatory.push('dist/module-graph.json')
    if (task.kind === 'inventory') mandatory.push('inventory/inventory.json', 'inventory/THIRD_PARTY_NOTICES.txt')
    if (row.disposition !== 'EXECUTED' || mandatory.some(file => !paths.has(id + '/' + file))) {
      throw new Error('Required raw task proof is missing')
    }
    if (task.phase === 'offline') {
      const proof = readJson(join(dir, 'artifacts', id, 'namespace.json'))
      if (row.isolation !== true || proof.parent !== environment.connected ||
          !loopbackOnly(proof.interfaces, proof.ipv4, proof.ipv6, proof.namespace, proof.parent)) {
        throw new Error('Invalid sealed isolation proof')
      }
    }
    if (task.kind === 'docs' && digest(readJson(join(dir, 'artifacts', id, 'stdout'))) !== digest(row.details)) {
      throw new Error('Invalid sealed document proof')
    }
  }
}

export function openRun(store, id, seen = new Set(), validated = new Map()) {
  if (!runId.test(id) || seen.has(id) || seen.size > 8) throw new Error('Invalid run ID or evidence chain')
  if (validated.has(id)) return validated.get(id)
  const ancestors = new Set([...seen, id])
  const dir = join(store, id)
  for (const path of [store, dir]) {
    if (!existsSync(path)) throw new Error('Run evidence unavailable')
    privateDirectory(path)
  }
  for (const file of ['result.json', 'seal.sha256']) {
    const stat = lstatSync(join(dir, file))
    if (!stat.isFile() || stat.nlink !== 1) throw new Error('Invalid evidence seal file')
  }
  const body = readFileSync(join(dir, 'result.json'))
  if (sha(body) !== readFileSync(join(dir, 'seal.sha256'), 'utf8')) throw new Error('Evidence seal mismatch')
  const result = JSON.parse(body)
  if (result.id !== id || result.version !== evidenceVersion || digest(artifactLedger(dir)) !== digest(result.artifacts)) {
    throw new Error('Evidence artifact mismatch')
  }
  checkReceipts(store, dir, result, ancestors, validated)
  const receipt = { dir, result }
  validated.set(id, receipt)
  return receipt
}

export function reuseReason(origin, current, task) {
  if (task.fresh) return 'FRESH_REQUIRED'
  if (!origin || origin.gate !== 'ELIGIBLE' && origin.gate !== 'SCOPED') return 'NO_COMPLETE_ORIGIN'
  if (origin.identity !== current.identity || origin.plan.scope !== current.scope) return 'SOURCE_ENV_OR_SCOPE_MISMATCH'
  const proof = origin.results[task.id]
  if (!proof || proof.key !== current.key || proof.status !== 'PASS' || proof.disposition !== 'EXECUTED' ||
      proof.exit !== 0 || proof.reason) return 'NO_MATCHING_PASS'
  return null
}

export function findOrigin(store, ids, identity) {
  const misses = []
  for (const id of ids) {
    try {
      // Check newest metadata cheaply before hashing the raw bundle.
      const candidate = join(store, id)
      if (!lstatSync(candidate).isDirectory() || !lstatSync(join(candidate, 'result.json')).isFile()) {
        misses.push('INVALID_OR_INCOMPLETE_EVIDENCE')
        continue
      }
      const result = readJson(join(candidate, 'result.json'))
      if (result.identity !== identity || !['ELIGIBLE', 'SCOPED'].includes(result.gate)) {
        misses.push('SOURCE_ENV_SCOPE_OR_GATE_MISMATCH')
        continue
      }
      if (!Object.values(result.results).some(row => row.cacheEligible && row.status === 'PASS')) {
        continue
      }
      return { origin: openRun(store, id), misses }
    } catch {
      misses.push('INVALID_OR_INCOMPLETE_EVIDENCE')
    }
  }
  return { origin: null, misses: [...new Set(misses)] }
}

export function priorRuns(store) {
  return readdirSync(store).filter(id => runId.test(id)).sort().reverse()
}

function normalized(text, workspace) {
  return String(text).replaceAll(workspace, '<workspace>').replaceAll(/\x1b\[[0-9;]*m/g, '')
    .replaceAll(/\b\d{4}-\d{2}-\d{2}T[\d:.]+Z\b/g, '<timestamp>')
    .replaceAll(/0x[0-9a-f]+/gi, '<address>')
    .replaceAll(/\d{14}-[a-f0-9]{12}/g, '<run>')
}

export function failureGroups(results, workspace) {
  const groups = new Map()
  for (const [id, result] of Object.entries(results)) {
    if (result.status === 'PASS' || result.reason === 'PREREQUISITE') continue
    const failed = result.observed?.filter(row => row.status !== 'PASS' && row.status !== 'DISCOVERED') ?? []
    for (const row of failed.length ? failed : [{ id: null }]) {
      const category = normalized(row.errors?.[0]?.split('\n').slice(0, 6).join('\n') ?? result.reason ?? '', workspace)
      const signature = digest([id, row.id, result.status, result.reason, category]).slice(0, 20)
      const group = groups.get(signature) ?? { signature, task: id, status: result.status, reason: result.reason, cases: [], count: 0 }
      if (row.id) group.cases.push(row.id)
      group.count++
      groups.set(signature, group)
    }
  }
  return [...groups.values()]
}

export function summary(run) {
  const results = Object.values(run.results)
  const statuses = Object.fromEntries(['PASS', 'FAIL', 'BLOCKED', 'NOT_TESTED', 'UNKNOWN'].map(status =>
    [status, results.filter(row => row.status === status).length]))
  const visible = run.groups.slice(0, 4).map(({ signature, task, status, reason, count }) =>
    ({ signature, task, status, reason, count }))
  const compact = {
    run: run.id, gate: run.gate, exit: run.exit, mode: run.plan.mode, effective: run.plan.effectiveMode,
    scope: run.plan.scope, required: run.plan.required.length, statuses, manual: run.plan.manual,
    candidateGate: Object.fromEntries(Object.entries(run.plan.admission).map(([id, record]) => [id, record.gate])),
    reasons: [...new Set(results.map(row => row.reason).filter(Boolean))],
    groups: visible, overflow: run.groups.length - visible.length,
    metrics: run.metrics,
  }
  if (run.plan.manualRequired) {
    compact.deferred = run.plan.deferred
    compact.releaseGate = run.gate === 'ELIGIBLE' && run.plan.manualRequired.every(id => run.plan.manual[id] === 'PASS')
      ? 'ELIGIBLE' : 'BLOCKED'
  }
  if (run.plan.issueCoverage === 'UNREGISTERED_ISSUE') compact.issueCoverage = run.plan.issueCoverage
  let bytes
  do {
    bytes = Buffer.byteLength(JSON.stringify(compact)) + 1
    if (compact.metrics.summaryBytes === bytes) break
    compact.metrics.summaryBytes = bytes
  } while (true)
  return compact
}

function redact(line, workspace) {
  return normalized(line, workspace).replaceAll(/[\x00-\x08\x0b-\x1f\x7f]/g, '')
    .replaceAll(/(?:[A-Za-z]:[\\/]|\/)[^\s"'<>]+/g, '<path>')
    .replaceAll(/https?:\/\/[^\s"'<>]+/g, '<url>')
    .replaceAll(/\b(?:gh[pousr]_[a-z0-9_]+|github_pat_[a-z0-9_]+|npm_[a-z0-9_]+|sk-[a-z0-9_-]+)\b/gi, '<redacted>')
    .replace(/^.*(?:authorization|bearer |secret|password|token|clipboard|paste\s+payload|credential|private key).*$/i, '<redacted line>')
}

export function excerpt(bytes, offset, limit, workspace) {
  if (!Number.isSafeInteger(offset) || offset < 0 || offset > bytes.length ||
      !Number.isSafeInteger(limit) || limit < 1 || limit > 8192 ||
      offset > 0 && bytes[offset - 1] !== 10) throw new Error('Offset must be on a raw line boundary; limit is 1–8192')
  const stop = Math.min(offset + limit, bytes.length)
  let end = offset
  let rendered = ''
  let oversized = false
  let lines = 0
  while (end < stop && lines < 40) {
    const newline = bytes.indexOf(10, end)
    const next = newline < 0 ? bytes.length : newline + 1
    if (next > stop) {
      if (end === offset) {
        oversized = true
        rendered = '<line exceeds byte budget>'.slice(0, limit)
        end = next
        lines++
      }
      break
    }
    const line = redact(bytes.subarray(end, next).toString('utf8').replace(/\r?\n$/, ''), workspace)
    if (Buffer.byteLength(rendered + line) + 1 > limit) {
      if (end === offset) {
        oversized = true
        rendered = '<line exceeds byte budget>'.slice(0, limit)
        end = next
      }
      break
    }
    rendered += line + '\n'
    end = next
    lines++
  }
  return { offset, nextOffset: end, rawBytes: bytes.length, excerptBytes: Buffer.byteLength(rendered),
    truncated: end < bytes.length || oversized, lines, text: rendered }
}

export function appendEvents(file, events) {
  const stat = lstatSync(file, { throwIfNoEntry: false })
  if (stat && (!stat.isFile() || stat.nlink !== 1 || stat.mode & 0o077 || stat.uid !== process.getuid())) {
    throw new Error('Unsafe event journal')
  }
  const current = stat ? readFileSync(file, { encoding: 'utf8', flag: constants.O_RDONLY | constants.O_NOFOLLOW }) : ''
  if (current && !current.endsWith('\n')) throw new Error('Incomplete event journal')
  const known = new Set()
  for (const line of current.split('\n').slice(0, -1)) {
    const event = JSON.parse(line)
    if (typeof event.eventId !== 'string' || known.has(event.eventId)) throw new Error('Duplicate or invalid event journal record')
    known.add(event.eventId)
  }
  for (const event of events) {
    if (typeof event.eventId !== 'string' || known.has(event.eventId) ||
        [event.recheckOf, event.correctionOf].some(id => id && !known.has(id))) {
      throw new Error('Duplicate or invalid event append')
    }
    known.add(event.eventId)
  }
  if (events.length) appendFileSync(file, events.map(event => JSON.stringify(event) + '\n').join(''), { mode: 0o600, flush: true, flag: constants.O_APPEND | constants.O_CREAT | constants.O_WRONLY | constants.O_NOFOLLOW })
}
