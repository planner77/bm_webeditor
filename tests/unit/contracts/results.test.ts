import { describe, expect, it } from 'vitest'
import { createResultLedger, scoreRubric, thresholdChecks, validateBenchmarkResult, validateRubric } from '@bm/contracts'
import type { Admission, BenchmarkResult, Observation, Status } from '@bm/contracts'
import { criteriaHash, foundationDocument, rubric } from '@bm/fixtures'
import { admissionById } from '../../../packages/ui/src/admission'

const h = 'a'.repeat(64)
const input: BenchmarkResult = {
  schemaVersion: 1, runId: 'run-1', resultId: 'result-1',
  caseId: foundationDocument.fixture.caseId, requirementIds: ['R05', 'R06'],
  mode: 'NATIVE', candidate: 'DOC-A', admission: [admissionById['DOC-A']],
  evidenceKind: 'CONTRACT_TEST', productEvaluation: false, status: 'PASS',
  fixture: foundationDocument.fixture, criteria: { criteriaVersion: 'v1-rev1', hash: criteriaHash },
  source: { gitSha: 'a'.repeat(40), dirty: false, fingerprint: h, lockHash: h },
  environment: { fingerprint: h, os: 'synthetic-linux', arch: 'x64', locale: 'ko-KR', node: '24.22.3',
    npm: '11.19.1', cpu: 'synthetic-model', ramMiB: 4096, browser: 'synthetic', font: 'sans-serif', dpi: 96, zoom: 100, engineVersions: {} },
  evidence: { timestamp: '2026-12-01T00:00:00Z', command: { id: 'I4-V07', exit: 0 } },
  expected: { synthetic: 'heading-accepted' }, actual: { synthetic: 'heading-accepted' },
  metrics: [], losses: [],
}
describe('I4-V07 result provenance and append-only evidence', () => {
  it('returns frozen records and rejects stale fingerprint fields, duplicate IDs and mixed runs', () => {
    const ledger = createResultLedger(input, input.admission)
    const appended = ledger.append(input)
    expect(appended.ok).toBe(true)
    expect(Object.isFrozen(ledger.entries()[0].expected)).toBe(true)
    expect(ledger.append(input)).toMatchObject({ error: { code: 'ORDER' } })
    expect(ledger.append({ ...input, resultId: 'result-2', source: { ...input.source, dirty: true } })).toMatchObject({ error: { code: 'STALE' } })
    expect(ledger.append({ ...input, resultId: 'result-2', environment: { ...input.environment, locale: 'en-US' } })).toMatchObject({ error: { code: 'STALE' } })
    expect(ledger.append({ ...input, resultId: 'result-2', mode: 'EXTENDED' })).toMatchObject({ error: { code: 'ORDER' } })
    expect(ledger.entries()).toHaveLength(1)
  })
  it('rejects product PASS from contract, blocked engine and pending Foundation admission', () => {
    expect(validateBenchmarkResult({ ...input, productEvaluation: true })).toMatchObject({ error: { path: ['productEvaluation'] } })
    expect(validateBenchmarkResult({ ...input, candidate: 'DOC-B', admission: [admissionById['DOC-B']], evidenceKind: 'SYNTHETIC_ENGINE' })).toMatchObject({ error: { code: 'BLOCKED' } })
    expect(validateBenchmarkResult({ ...input, productEvaluation: true, evidenceKind: 'SYNTHETIC_ENGINE' })).toMatchObject({ error: { code: 'BLOCKED' } })
    const admitted: Admission = { ...admissionById['DOC-A'], eligibility: 'ALLOWED', gateState: 'PASS', evidenceScope: 'ADMISSION', gateIssue: undefined }
    const verified = JSON.parse(JSON.stringify({ ...input, admission: [admitted], evidenceKind: 'SYNTHETIC_ENGINE', productEvaluation: true,
      environment: { ...input.environment, engineVersions: { 'DOC-A': '3.35.1' } } }))
    expect(validateBenchmarkResult(verified).ok).toBe(true)
    expect(createResultLedger(input, input.admission).append(verified)).toMatchObject({ error: { code: 'STALE' } })
  })
  it('keeps FAIL separate from unmeasured statuses and requires manual Excel context', () => {
    const { actual: _, ...pending } = input
    expect(validateBenchmarkResult({ ...pending, status: 'NOT_TESTED', reason: 'off-scope' }).ok).toBe(true)
    expect(validateBenchmarkResult({ ...input, status: 'BLOCKED', reason: 'blocked' })).toMatchObject({ error: { path: ['actual'] } })
    expect(validateBenchmarkResult({ ...input, status: 'FAIL', reason: 'fixture-mismatch' })).toMatchObject({ error: { path: ['failureId'] } })
    expect(validateBenchmarkResult({ ...input, evidenceKind: 'WINDOWS_EXCEL', environment: { ...input.environment, engineVersions: { 'DOC-A': '3.35.1' } } })).toMatchObject({ error: { path: ['environment', 'windows'] } })
    expect(validateBenchmarkResult({ ...input, evidenceKind: 'WINDOWS_EXCEL', environment: {
      ...input.environment, engineVersions: { 'DOC-A': '3.35.1' }, windows: 'synthetic', excel: { bitness: '64', build: 'synthetic', locale: 'ko-KR' },
    }, evidence: { timestamp: input.evidence.timestamp, manual: { observer: 'synthetic', procedure: 'not-an-excel-pass' } } }).ok).toBe(true)
  })
  it('rejects raw artifact, secret, inconsistent metrics and major loss PASS', () => {
    for (const actual of [{ rawClipboard: 'synthetic' }, { summary: 'github_pat_' + 'x'.repeat(20) }]) {
      expect(validateBenchmarkResult({ ...input, actual })).toMatchObject({ error: { code: 'UNSAFE' } })
    }
    expect(validateBenchmarkResult({ ...input, evidence: { ...input.evidence, artifact: { id: '../unsafe', hash: h } } })).toMatchObject({ error: { path: ['evidence', 'artifact', 'id'] } })
    expect(validateBenchmarkResult({ ...input, metrics: [{ name: 'load', unit: 'ms', sampleCount: 30, median: 2, max: 9, p95: 10 }] })).toMatchObject({ error: { path: ['metrics', 0, 'p95'] } })
    expect(validateBenchmarkResult({ ...input, losses: [{ code: 'loss', field: 'value', severity: 'critical', action: 'fail' }] })).toMatchObject({ error: { path: ['losses'] } })
  })
})

describe('I4-V06 groups, denominators and fixed observable anchors', () => {
  const allGates: Record<string, Status> = Object.fromEntries(rubric.mandatoryGates.map(gate => [gate, 'PASS']))
  const groups = rubric.groups
  function full(): Observation[] {
    return groups.flatMap(group => group.units.map(unit => {
      if (unit.method === 'anchor') return { unitId: unit.unitId, status: 'PASS', method: 'anchor', checks: Array(5).fill(true) }
      if (unit.method === 'effort') return { unitId: unit.unitId, status: 'PASS', method: 'effort', hours: 0 }
      if (unit.method === 'ratio') return { unitId: unit.unitId, status: 'PASS', method: 'ratio', value: 1 }
      return { unitId: unit.unitId, status: 'PASS', method: 'binary' }
    }))
  }
  it('uses frozen weights and full and independent coverage', () => {
    expect(validateRubric(rubric).ok).toBe(true)
    expect(rubric.domainDenominators).toEqual({ document: 54.5, sheet: 37.5, integration: 8 })
    const run = scoreRubric(rubric, 'combination', full(), allGates)
    expect(run).toMatchObject({ ok: true, value: { coverage: 100, unmeasuredWeight: 0, denominator: 100, result: 'ELIGIBLE_FOR_REVIEW' } })
    if (run.ok) expect(run.value.score).toBeCloseTo(100, 12)
    for (const domain of ['document', 'sheet', 'integration'] as const) {
      const ids = new Set(groups.filter(g => g.domain === domain).flatMap(g => g.units.map(unit => unit.unitId)))
      const scope = scoreRubric(rubric, domain, full().filter(o => ids.has(o.unitId)), allGates)
      expect(scope).toMatchObject({ ok: true, value: { denominator: rubric.domainDenominators[domain], coverage: rubric.domainDenominators[domain] } })
    }
    expect(scoreRubric(rubric, 'combination', [], {})).toMatchObject({ ok: true, value: { score: 0, interval: [0, 100], coverage: 0, result: 'INCOMPLETE' } })
  })
  it('treats absent W05 as 20 unknown and separately computes zero on observed FAIL', () => {
    const active = full().filter(o => !o.unitId.startsWith('W05.')).map(o =>
      o.unitId.startsWith('W03.') || o.unitId.startsWith('W04.') || o.unitId.startsWith('W09.')
        ? { unitId: o.unitId, status: 'FAIL' as const }
        : o,
    )
    const run = scoreRubric(rubric, 'combination', active, allGates)
    expect(run).toMatchObject({ ok: true, value: { coverage: 80, unmeasuredWeight: 20, result: 'GATE_FAILED' } })
    if (run.ok) {
      expect(run.value.score).toBeCloseTo(52, 12)
      expect(run.value.interval[1]).toBeCloseTo(72, 12)
    }
  })
  it('keeps partial anchor uncertainty, prevents N/A and refuses duplicate and out-of-domain units', () => {
    const all = full()
    const api = all.findIndex(o => o.unitId.startsWith('W07.document.INTERNAL.api.'))
    all[api] = { unitId: all[api].unitId, status: 'PASS', method: 'anchor', checks: [true, true, null, false, false] }
    const run = scoreRubric(rubric, 'combination', all, allGates)
    expect(run).toMatchObject({ ok: true, value: { result: 'INCOMPLETE', unmeasuredWeight: 0.24 } })
    expect(scoreRubric(rubric, 'combination', [...all, all[0]], allGates).ok).toBe(false)
    expect(scoreRubric(rubric, 'combination', [{ unitId: all[0].unitId, status: 'N/A' }], allGates).ok).toBe(false)
    expect(scoreRubric(rubric, 'sheet', [all[0]], allGates).ok).toBe(false)
    expect(scoreRubric(rubric, 'combination', full(), { ...allGates, 'windows-ime': 'NOT_TESTED' })).toMatchObject({ value: { result: 'INCOMPLETE' } })
    expect(thresholdChecks(90, [730, 365, 180, 90, 30], 'atMost')).toEqual([true, true, true, true, false])
    expect(thresholdChecks(0.8, [0.2, 0.4, 0.6, 0.8, 0.95], 'atLeast')).toEqual([true, true, true, true, false])
    expect(thresholdChecks(null, [1, 3, 5, 10, 20], 'atLeast')).toEqual(Array(5).fill(null))
  })
})
