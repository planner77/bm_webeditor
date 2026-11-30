import {
  bool, candidateIds, canonicalJson, checked, documentIds, hash, id, immutableJson, list, modes, num,
  oneOf, readAdmission, readFixture, record, reject, spreadsheetIds, str, success, failure, v1,
} from './schema'
import type { Admission, CandidateId, CandidatePair, FixtureRef, IssuePath, Json, LossReport, Mode, Result, Status } from './schema'
import { readLoss } from './table'

export const statuses = ['PASS', 'FAIL', 'BLOCKED', 'NOT_TESTED', 'UNSUPPORTED', 'UNKNOWN', 'N/A'] as const
export const unmeasured = (status: Status) => status === 'BLOCKED' || status === 'NOT_TESTED' || status === 'UNKNOWN'
const observed = (status: Status) => !unmeasured(status) && status !== 'N/A'
const evidenceKinds = ['CONTRACT_TEST', 'SYNTHETIC_ENGINE', 'WINDOWS_EXCEL', 'ADMISSION_DIAGNOSTIC', 'PUBLIC_RESEARCH'] as const

export interface RunFingerprint {
  source: { gitSha: string; dirty: boolean; fingerprint: string; lockHash: string }
  fixture: FixtureRef
  criteria: { criteriaVersion: string; hash: string }
  environment: {
    fingerprint: string; os: string; arch: string; locale: string
    node: string; npm: string; cpu: string; ramMiB: number
    browser: string; font: string; dpi: number; zoom: number
    engineVersions: Partial<Record<CandidateId, string>>
    wsl?: string; windows?: string; excel?: { build: string; bitness: '32' | '64'; locale: string }
  }
}
export interface Metric {
  name: string
  unit: 'ms' | 'bytes' | 'percent' | 'count' | 'hours'
  sampleCount: number
  median: number
  p95?: number
  max: number
}
export interface BenchmarkResult extends RunFingerprint {
  schemaVersion: 1
  runId: string
  resultId: string
  caseId: string
  requirementIds: readonly string[]
  candidate: CandidateId | CandidatePair
  mode: Mode
  admission: readonly Admission[]
  evidenceKind: typeof evidenceKinds[number]
  productEvaluation: boolean
  evidence: {
    timestamp: string
    command?: { id: string; exit: number }
    manual?: { observer: string; procedure: string }
    artifact?: { id: string; hash: string }
    source?: { url: string; date: string }
  }
  status: Status
  expected: Json
  actual?: Json
  metrics: readonly Metric[]
  losses: LossReport
  reason?: string
  failureId?: string
}
const requirementId = /^R(?:0[1-9]|1[0-7])$/
const dateTime = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/

function requiredText(fields: ReturnType<typeof record>, keys: readonly string[], path: IssuePath) {
  for (const key of keys) str(fields[key], [...path, key], /\S/)
}
function timestamp(value: Json | undefined, path: IssuePath, format = dateTime) {
  const text = str(value, path, format)
  const instant = new Date(text)
  if (!Number.isFinite(instant.getTime()) || !instant.toISOString().startsWith(text.replace(/Z$/, ''))) reject('INVALID', path)
}
function readEvidence(input: Json | undefined, status: Status, kind: BenchmarkResult['evidenceKind']) {
  const path = ['evidence']
  const evidence = record(input, path, ['timestamp'], ['command', 'manual', 'artifact', 'source'])
  timestamp(evidence.timestamp, [...path, 'timestamp'])
  if (evidence.command !== undefined) {
    const cmd = record(evidence.command, [...path, 'command'], ['id', 'exit'])
    str(cmd.id, [...path, 'command', 'id'], id)
    const exit = num(cmd.exit, [...path, 'command', 'exit'], 0, 255, true)
    if (status === 'PASS' && exit !== 0) reject('INVALID', [...path, 'command', 'exit'])
  }
  if (evidence.manual !== undefined) {
    const p = [...path, 'manual']
    const manual = record(evidence.manual, p, ['observer', 'procedure'])
    for (const key of ['observer', 'procedure']) str(manual[key], [...p, key], id)
  }
  if (kind === 'WINDOWS_EXCEL' && observed(status) && evidence.manual === undefined) reject('INVALID', [...path, 'manual'])
  if (observed(status) && evidence.command === undefined && evidence.manual === undefined && evidence.source === undefined) reject('INVALID', path)
  if (kind === 'PUBLIC_RESEARCH' && observed(status) && evidence.source === undefined) reject('INVALID', [...path, 'source'])
  if (evidence.artifact !== undefined) {
    const p = [...path, 'artifact']
    const artifact = record(evidence.artifact, p, ['id', 'hash'])
    str(artifact.id, [...p, 'id'], id)
    str(artifact.hash, [...p, 'hash'], hash)
  }
  if (evidence.source !== undefined) {
    const p = [...path, 'source']
    const source = record(evidence.source, p, ['url', 'date'])
    const url = str(source.url, [...p, 'url'], /^https:\/\/[a-z0-9.-]+\.[a-z]{2,}(?:\/[a-z0-9._~/%:-]*)?$/i)
    if (url.includes('%') || /(?:localhost|\.internal|\.local|\.invalid)(?:\/|$)/i.test(url)) reject('UNSAFE', [...p, 'url'])
    timestamp(source.date, [...p, 'date'], /^\d{4}-\d{2}-\d{2}$/)
  }
}

const privateKey = /(?:^|[_-])(?:password|credential|secret|token|authorization|rawclipboard|rawhtml|rawfile)(?:$|[_-])|^(?:rawClipboard|rawHtml|rawFile|clipboardText)$/i
const privateText = /\b(?:gh[pousr]_|github_pat_|Bearer\s+)[a-z0-9_=-]{12,}|-----BEGIN [A-Z ]*PRIVATE KEY-----/i
function publishedMetadata(value: Json, path: IssuePath) {
  if (typeof value === 'string' && (value.length > 4096 || privateText.test(value))) reject('UNSAFE', path)
  if (value === null || typeof value !== 'object') return
  for (const [key, item] of Object.entries(value)) {
    if (privateKey.test(key)) reject('UNSAFE', [...path, key])
    publishedMetadata(item, [...path, key])
  }
}

export function validateBenchmarkResult(input: unknown): Result<Readonly<BenchmarkResult>> {
  return checked(input, value => {
    const data = record(value, [], [
      'schemaVersion', 'runId', 'resultId', 'caseId', 'requirementIds', 'candidate', 'mode',
      'admission', 'evidenceKind', 'productEvaluation', 'status', 'source', 'fixture', 'criteria',
      'environment', 'expected', 'metrics', 'losses', 'evidence',
    ], ['actual', 'reason', 'failureId'])
    v1(data.schemaVersion)
    for (const key of ['runId', 'resultId']) str(data[key], [key], id)
    oneOf(data.mode, modes, ['mode'])
    const declared = list(data.requirementIds, ['requirementIds']).map((item, i) => str(item, ['requirementIds', i], requirementId))
    if (!declared.length || new Set(declared).size !== declared.length) reject('INVALID', ['requirementIds'])
    const fixture = readFixture(data.fixture, ['fixture'])
    if (data.caseId !== fixture.caseId) reject('INVALID', ['caseId'])
    const candidates: CandidateId[] = []
    if (typeof data.candidate === 'string') candidates.push(oneOf(data.candidate, candidateIds, ['candidate']))
    else {
      const pair = record(data.candidate, ['candidate'], ['document', 'spreadsheet'])
      candidates.push(oneOf(pair.document, documentIds, ['candidate', 'document']), oneOf(pair.spreadsheet, spreadsheetIds, ['candidate', 'spreadsheet']))
    }
    const admissions = list(data.admission, ['admission']).map((item, i) => readAdmission(item, ['admission', i]))
    if (admissions.length !== candidates.length || candidates.some((id, i) => admissions[i].candidateId !== id)) reject('INVALID', ['admission'])
    const status = oneOf(data.status, statuses, ['status'])
    const kind = oneOf(data.evidenceKind, evidenceKinds, ['evidenceKind'])
    const product = bool(data.productEvaluation, ['productEvaluation'])
    if (product && (kind === 'CONTRACT_TEST' || kind === 'ADMISSION_DIAGNOSTIC' || !observed(status))) reject('INVALID', ['productEvaluation'])
    if (observed(status) && (kind === 'SYNTHETIC_ENGINE' || kind === 'WINDOWS_EXCEL') &&
      admissions.some(a => a.eligibility === 'BLOCKED')) reject('BLOCKED', ['admission'])
    if (product && admissions.some(a => a.eligibility === 'BLOCKED' || a.gateState !== 'PASS' || a.evidenceScope !== 'ADMISSION')) reject('BLOCKED', ['admission'])
    if (status !== 'PASS') str(data.reason, ['reason'], /\S/)
    else if (data.reason !== undefined) str(data.reason, ['reason'])
    if (data.failureId !== undefined || status === 'FAIL') str(data.failureId, ['failureId'], id)
    if (!observed(status) && data.actual !== undefined) reject('INVALID', ['actual'])
    if ((status === 'PASS' || status === 'FAIL') && data.actual === undefined) reject('INVALID', ['actual'])
    const source = record(data.source, ['source'], ['gitSha', 'dirty', 'fingerprint', 'lockHash'])
    str(source.gitSha, ['source', 'gitSha'], /^[a-f0-9]{40}$/)
    bool(source.dirty, ['source', 'dirty'])
    for (const key of ['fingerprint', 'lockHash']) str(source[key], ['source', key], hash)
    const criteria = record(data.criteria, ['criteria'], ['criteriaVersion', 'hash'])
    str(criteria.criteriaVersion, ['criteria', 'criteriaVersion'], id)
    str(criteria.hash, ['criteria', 'hash'], hash)
    const envPath = ['environment']
    const env = record(data.environment, envPath,
      ['os', 'arch', 'locale', 'node', 'npm', 'cpu', 'ramMiB', 'browser', 'font', 'dpi', 'zoom', 'fingerprint', 'engineVersions'],
      ['windows', 'wsl', 'excel'])
    requiredText(env, ['os', 'arch', 'locale', 'node', 'npm', 'cpu', 'browser', 'font'], envPath)
    for (const key of ['ramMiB', 'dpi', 'zoom']) num(env[key], [...envPath, key], Number.MIN_VALUE)
    str(env.fingerprint, [...envPath, 'fingerprint'], hash)
    const versions = record(env.engineVersions, [...envPath, 'engineVersions'], [], candidates)
    for (const [key, version] of Object.entries(versions)) str(version, [...envPath, 'engineVersions', key], id)
    if (observed(status) && (kind === 'SYNTHETIC_ENGINE' || kind === 'WINDOWS_EXCEL') && candidates.some(candidate => !versions[candidate])) reject('INVALID', [...envPath, 'engineVersions'])
    if (env.wsl !== undefined) str(env.wsl, [...envPath, 'wsl'], /\S/)
    if (env.windows !== undefined || kind === 'WINDOWS_EXCEL') str(env.windows, [...envPath, 'windows'], /\S/)
    if (env.excel !== undefined || kind === 'WINDOWS_EXCEL') {
      const p = [...envPath, 'excel']
      const excel = record(env.excel, p, ['build', 'bitness', 'locale'])
      requiredText(excel, ['build', 'locale'], p)
      oneOf(excel.bitness, ['32', '64'], [...p, 'bitness'])
    }
    const metrics = list(data.metrics, ['metrics'])
    const losses = list(data.losses, ['losses'])
    if (!observed(status) && (metrics.length || losses.length)) reject('INVALID', ['metrics'])
    const names = new Set<string>()
    metrics.forEach((entry, index) => {
      const p = ['metrics', index]
      const metric = record(entry, p, ['name', 'unit', 'sampleCount', 'median', 'max'], ['p95'])
      const name = str(metric.name, [...p, 'name'], id)
      if (names.has(name)) reject('INVALID', [...p, 'name'])
      names.add(name)
      oneOf(metric.unit, ['ms', 'bytes', 'percent', 'count', 'hours'], [...p, 'unit'])
      num(metric.sampleCount, [...p, 'sampleCount'], 1, Infinity, true)
      const max = num(metric.max, [...p, 'max'], 0)
      const median = num(metric.median, [...p, 'median'], 0, max)
      if (metric.p95 !== undefined) num(metric.p95, [...p, 'p95'], median, max)
    })
    const report = losses.map((loss, index) => readLoss(loss, ['losses', index]))
    if (status === 'PASS' && report.some(loss => loss.severity === 'critical')) reject('INVALID', ['losses'])
    readEvidence(data.evidence, status, kind)
    publishedMetadata(value, [])
    return immutableJson(value) as unknown as Readonly<BenchmarkResult>
  })
}

// Scope is supplied by the runner. Matching only a result's self-reported fingerprint is insufficient.
export function createResultLedger(scope: RunFingerprint, admission: readonly Admission[]) {
  const seen = new Set<string>()
  const runKeys = new Map<string, string>()
  const scopeKey = fingerprintKey(scope)
  const gateSnapshot = admission.map(item => ({ ...item }))
  const entries: Readonly<BenchmarkResult>[] = []
  return {
    append(input: unknown) {
      const result = validateBenchmarkResult(input)
      if (!result.ok) return result
      const r = result.value
      if (fingerprintKey(r) !== scopeKey) return failure('STALE', ['source'])
      if (seen.has(r.resultId)) return failure('ORDER', ['resultId'])
      if (r.admission.some(actual => {
        const expected = gateSnapshot.find(a => a.candidateId === actual.candidateId)
        return !expected || actual.eligibility !== expected.eligibility || actual.gateState !== expected.gateState ||
          actual.gateIssue !== expected.gateIssue || actual.evidenceScope !== expected.evidenceScope || actual.reason !== expected.reason
      })) return failure('BLOCKED', ['admission'])
      const target = typeof r.candidate === 'string' ? [r.candidate] : [r.candidate.document, r.candidate.spreadsheet]
      const runKey = JSON.stringify([r.mode, r.evidenceKind, r.productEvaluation, target])
      if (runKeys.has(r.runId) && runKeys.get(r.runId) !== runKey) return failure('ORDER', ['runId'])
      seen.add(r.resultId)
      runKeys.set(r.runId, runKey)
      entries.push(r)
      return success(r)
    },
    entries: () => Object.freeze([...entries]),
  }
}


function fingerprintKey(data: RunFingerprint) {
  return canonicalJson([data.source, data.fixture, data.criteria, data.environment] as unknown as Json)
}
