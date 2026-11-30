import { failure, success } from './schema'
import type { Result, Status } from './schema'
import { unmeasured } from './results'

export type Domain = 'document' | 'sheet' | 'integration'
export type ScoreMethod = 'binary' | 'ratio' | 'anchor' | 'effort'
export interface EvaluationUnit {
  unitId: string
  caseId: string
  attributeId: string
  method: ScoreMethod
  applicability: 'ALL_IN_DOMAIN'
  expected: string
  required: boolean
  gate?: string
}
export interface RubricGroup {
  criterion: string
  component: string
  direction: 'EXCEL_TO_EDITOR' | 'EDITOR_TO_EXCEL' | 'INTERNAL'
  domain: Domain
  milliPoints: number
  units: readonly EvaluationUnit[]
}
export interface Rubric {
  schemaVersion: 1
  criteriaVersion: string
  weightScale: 1000
  groups: readonly RubricGroup[]
  mandatoryGates: readonly string[]
  domainDenominators: Readonly<Record<Domain, number>>
}
export type Observation =
  | { unitId: string; status: 'PASS'; method: 'binary' }
  | { unitId: string; status: 'PASS'; method: 'ratio'; value: number }
  | { unitId: string; status: 'PASS'; method: 'anchor'; checks: readonly (boolean | null)[] }
  | { unitId: string; status: 'PASS'; method: 'effort'; hours: number }
  | { unitId: string; status: Exclude<Status, 'PASS'> }
export interface ScoreSummary {
  score: number
  unmeasuredWeight: number
  coverage: number
  denominator: number
  interval: readonly [number, number]
  result: 'INCOMPLETE' | 'GATE_FAILED' | 'ELIGIBLE_FOR_REVIEW'
}
const domains = ['document', 'sheet', 'integration'] as const
const budget = { document: 8, sheet: 8, integration: 4 }
const weights = [15000, 15000, 15000, 10000, 20000, 5000, 10000, 5000, 3000, 2000]

export function validateRubric(rubric: Rubric): Result<true> {
  if (rubric.schemaVersion !== 1 || rubric.weightScale !== 1000) return failure('VERSION')
  const units = new Set<string>()
  const groups = new Set<string>()
  const total = new Map<string, number>()
  const domain = { document: 0, sheet: 0, integration: 0 }
  const gates = new Set(rubric.mandatoryGates)
  if (gates.size !== rubric.mandatoryGates.length || !gates.size) return failure('INVALID', ['mandatoryGates'])
  for (const group of rubric.groups) {
    const key = [group.criterion, group.domain, group.direction, group.component].join('.')
    if (!/^W(?:0[1-9]|10)$/.test(group.criterion) || !domains.includes(group.domain) ||
        !Number.isSafeInteger(group.milliPoints) || group.milliPoints <= 0 || !group.units.length ||
        groups.has(key)) return failure('INVALID', ['groups', key])
    groups.add(key)
    total.set(group.criterion, (total.get(group.criterion) ?? 0) + group.milliPoints)
    domain[group.domain] += group.milliPoints
    for (const unit of group.units) {
      if (units.has(unit.unitId) || unit.unitId !== [key, unit.caseId, unit.attributeId].join('.') ||
          !unit.expected.trim() || unit.applicability !== 'ALL_IN_DOMAIN' ||
          unit.required !== Boolean(unit.gate) || (unit.gate && !gates.has(unit.gate)) ||
          !['binary', 'ratio', 'anchor', 'effort'].includes(unit.method)) return failure('INVALID', ['units', unit.unitId])
      units.add(unit.unitId)
    }
  }
  if (weights.some((weight, i) => total.get('W' + String(i + 1).padStart(2, '0')) !== weight) ||
      domains.some(key => domain[key] !== rubric.domainDenominators[key] * 1000)) return failure('INVALID', ['groups'])
  return success(true)
}

export function thresholdChecks(value: number | null, thresholds: readonly number[], direction: 'atMost' | 'atLeast') {
  return thresholds.map(threshold => value === null || !Number.isFinite(value)
    ? null : direction === 'atMost' ? value <= threshold : value >= threshold)
}

// Weights are integer millipoints per group. Identical denominators are accumulated
// before division so scope totals do not depend on the order of observations.
export function scoreRubric(
  rubric: Rubric, scope: Domain | 'combination', observations: readonly Observation[],
  gates: Readonly<Record<string, Status>>,
): Result<ScoreSummary> {
  const valid = validateRubric(rubric)
  if (!valid.ok) return valid
  if (scope !== 'combination' && !domains.includes(scope)) return failure('INVALID', ['scope'])
  const groups = rubric.groups.filter(group => scope === 'combination' || group.domain === scope)
  const applicable = new Set(groups.flatMap(group => group.units.map(unit => unit.unitId)))
  const index = new Map<string, Observation>()
  for (const item of observations) {
    if (!applicable.has(item.unitId) || index.has(item.unitId) || item.status === 'N/A' ||
        !['PASS', 'FAIL', 'UNSUPPORTED', 'BLOCKED', 'NOT_TESTED', 'UNKNOWN'].includes(item.status)) {
      return failure('INVALID', ['observations', item.unitId])
    }
    index.set(item.unitId, item)
  }
  let unknown = 0
  let earned = 0
  let incomplete = false
  let failed = false
  let denominator = 0
  for (const group of groups) {
    let groupUnknown = 0
    let groupEarned = 0
    denominator += group.milliPoints
    for (const unit of group.units) {
      const item = index.get(unit.unitId)
      if (!item || unmeasured(item.status)) {
        groupUnknown++
        incomplete = true
        continue
      }
      if (item.status !== 'PASS') {
        failed ||= unit.required
        continue
      }
      if (item.method !== unit.method) return failure('INVALID', ['observations', item.unitId, 'method'])
      switch (item.method) {
        case 'binary': groupEarned++; break
        case 'anchor': {
          if (item.checks.length !== 5 || item.checks.some(check => check !== null && typeof check !== 'boolean')) {
            return failure('INVALID', ['observations', item.unitId, 'checks'])
          }
          const missing = item.checks.filter(check => check === null).length
          groupEarned += item.checks.filter(check => check === true).length / 5
          groupUnknown += missing / 5
          incomplete ||= missing > 0
          break
        }
        case 'ratio':
          if (!Number.isFinite(item.value) || item.value < 0 || item.value > 1) return failure('INVALID', ['observations', item.unitId, 'value'])
          groupEarned += item.value
          failed ||= unit.required && item.value < 1
          break
        case 'effort':
          if (!Number.isFinite(item.hours) || item.hours < 0) return failure('INVALID', ['observations', item.unitId, 'hours'])
          groupEarned += Math.max(0, 1 - item.hours / budget[group.domain])
          break
      }
    }
    unknown += group.milliPoints * (groupUnknown / group.units.length)
    earned += group.milliPoints * (groupEarned / group.units.length)
  }
  const scopeGates = scope === 'combination' ? rubric.mandatoryGates :
    [...new Set([...groups.flatMap(group => group.units.flatMap(unit => unit.gate ? [unit.gate] : [])),
      'text-values', 'windows-ime', 'windows-excel-roundtrip', 'stability'])]
  for (const gate of scopeGates) {
    const status = gates[gate]
    failed ||= status === 'FAIL' || status === 'UNSUPPORTED'
    incomplete ||= status !== 'PASS'
  }
  const points = (amount: number) => amount / rubric.weightScale
  return success({
    score: points(earned), unmeasuredWeight: points(unknown),
    denominator: points(denominator), coverage: points(denominator - unknown),
    interval: [points(earned), points(earned + unknown)],
    result: failed ? 'GATE_FAILED' : incomplete ? 'INCOMPLETE' : 'ELIGIBLE_FOR_REVIEW',
  })
}
