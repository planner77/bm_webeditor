export type Json = null | boolean | number | string | readonly Json[] | { readonly [key: string]: Json }
export type IssuePath = readonly (string | number)[]
export type Status = 'PASS' | 'FAIL' | 'BLOCKED' | 'NOT_TESTED' | 'UNSUPPORTED' | 'UNKNOWN' | 'N/A'
export type ErrorCode = 'INVALID' | 'VERSION' | 'LIMIT' | 'UNSAFE' | 'TOPOLOGY' | 'BLOCKED' | 'UNSUPPORTED' | 'ORDER' | 'STALE' | 'IO'
export interface Range { startRow: number; startCol: number; endRow: number; endCol: number }
export interface Loss {
  code: string
  field: string
  range?: Range
  expected?: Json
  actual?: Json
  severity: 'warning' | 'critical'
  action: string
}
export type LossReport = readonly Loss[]
export interface ContractError {
  code: ErrorCode
  path: IssuePath
  severity: 'error'
  retryable: boolean
  lossReport: LossReport
  unchangedSource: true
}
export type Result<T> = { ok: true; value: T } | { ok: false; error: ContractError }
export const success = <T>(value: T): Result<T> => ({ ok: true, value })
export function failure(code: ErrorCode, path: IssuePath = [], retryable = false, lossReport: LossReport = []): Result<never> {
  return { ok: false, error: { code, path, severity: 'error', retryable, lossReport, unchangedSource: true } }
}

export const MAX_JSON_BYTES = 128 * 1024 * 1024
const forbidden = new Set(['__proto__', 'prototype', 'constructor'])
class Invalid extends Error {
  constructor(readonly code: ErrorCode, readonly path: IssuePath) { super(code) }
}
export function reject(code: ErrorCode, path: IssuePath = []): never { throw new Invalid(code, [...path]) }
export function checked<T>(input: unknown, decode: (input: Json) => T): Result<T> {
  try {
    validateJson(input)
    return success(decode(input))
  } catch (error) {
    if (error instanceof Invalid) return failure(error.code, error.path)
    throw error
  }
}

export function validateJson(input: unknown): asserts input is Json {
  const ancestors = new Set<object>()
  let bytes = 0
  function add(count: number, path: IssuePath) {
    bytes += count
    if (bytes > MAX_JSON_BYTES) reject('LIMIT', path)
  }
  function string(value: string, path: IssuePath) {
    if (value.length > MAX_JSON_BYTES - bytes) reject('LIMIT', path)
    add(2, path)
    for (let i = 0; i < value.length; i++) {
      const code = value.charCodeAt(i)
      if (code === 0x22 || code === 0x5c || [8, 9, 10, 12, 13].includes(code)) add(2, path)
      else if (code < 0x20) add(6, path)
      else if (code < 0x80) add(1, path)
      else if (code < 0x800) add(2, path)
      else if (code >= 0xd800 && code <= 0xdfff) {
        const next = value.charCodeAt(i + 1)
        if (code <= 0xdbff && next >= 0xdc00 && next <= 0xdfff) {
          i++
          add(4, path)
        } else add(6, path)
      } else add(3, path)
    }
  }
  function visit(value: unknown, path: IssuePath): void {
    if (path.length > 64) reject('LIMIT', path)
    if (value === null || typeof value === 'boolean') return add(value === false ? 5 : 4, path)
    if (typeof value === 'string') return string(value, path)
    if (typeof value === 'number' && Number.isFinite(value)) return add(String(value).length, path)
    if (typeof value !== 'object' || value === null || ancestors.has(value)) reject('INVALID', path)
    const array = Array.isArray(value)
    const prototype = Object.getPrototypeOf(value)
    if (prototype !== (array ? Array.prototype : Object.prototype) && (array || prototype !== null)) reject('INVALID', path)
    if (array && value.length > MAX_JSON_BYTES - bytes) reject('LIMIT', path)
    ancestors.add(value)
    const keys = Reflect.ownKeys(value).filter(key => !array || key !== 'length')
    if (array && value.length !== keys.length) reject('INVALID', path)
    add(2 + Math.max(0, keys.length - 1), path)
    for (const [index, key] of keys.entries()) {
      if (typeof key !== 'string' || forbidden.has(key)) reject('INVALID', [...path, String(key)])
      if (array && key !== String(index)) reject('INVALID', [...path, key])
      const child = [...path, array ? index : key]
      const descriptor = Object.getOwnPropertyDescriptor(value, key)
      if (!descriptor?.enumerable || !('value' in descriptor)) reject('INVALID', child)
      if (!array) {
        string(key, child)
        add(1, child)
      }
      visit(descriptor.value, child)
    }
    ancestors.delete(value)
  }
  visit(input, [])
}

export type Fields = Readonly<Record<string, Json | undefined>>
export function record(value: Json | undefined, path: IssuePath, required: readonly string[], optional: readonly string[] = []): Fields {
  if (!value || typeof value !== 'object' || Array.isArray(value)) reject('INVALID', path)
  for (const key of Object.keys(value)) {
    if (!required.includes(key) && !optional.includes(key)) reject('INVALID', [...path, key])
  }
  for (const key of required) if (!Object.hasOwn(value, key)) reject('INVALID', [...path, key])
  return value as Fields
}
export function list(value: Json | undefined, path: IssuePath): readonly Json[] {
  if (!Array.isArray(value)) reject('INVALID', path)
  return value
}
export function oneOf<T extends string>(value: Json | undefined, choices: readonly T[], path: IssuePath): T {
  const match = choices.find(choice => value === choice)
  if (!match) reject('INVALID', path)
  return match
}
export function str(value: Json | undefined, path: IssuePath, pattern?: RegExp): string {
  if (typeof value !== 'string' || (pattern && !pattern.test(value))) reject('INVALID', path)
  return value
}
export function num(value: Json | undefined, path: IssuePath, min = -Infinity, max = Infinity, integer = false): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max || (integer && !Number.isSafeInteger(value))) reject('INVALID', path)
  return value
}
export function bool(value: Json | undefined, path: IssuePath): boolean {
  if (typeof value !== 'boolean') reject('INVALID', path)
  return value
}
export const id = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,127}$/
export const hash = /^[a-f0-9]{64}$/
export function v1(version: Json | undefined, path: IssuePath = ['schemaVersion']): void {
  if (version !== 1) reject('VERSION', path)
}

export function canonicalJson(value: Json): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value)
  if (Array.isArray(value)) return '[' + value.map(canonicalJson).join(',') + ']'
  const fields = value as Record<string, Json>
  return '{' + Object.keys(fields).sort().map(key => JSON.stringify(key) + ':' + canonicalJson(fields[key])).join(',') + '}'
}
export function immutableJson<T extends Json>(input: T): T {
  const copy = JSON.parse(JSON.stringify(input)) as T
  function freeze(value: Json): void {
    if (value && typeof value === 'object') {
      Object.values(value).forEach(freeze)
      Object.freeze(value)
    }
  }
  freeze(copy)
  return copy
}

export const candidateIds = ['DOC-A', 'DOC-B', 'SHEET-A', 'SHEET-B'] as const
export const documentIds = ['DOC-A', 'DOC-B'] as const
export const spreadsheetIds = ['SHEET-A', 'SHEET-B'] as const
export type CandidateId = typeof candidateIds[number]
export type DocumentId = typeof documentIds[number]
export type SpreadsheetId = typeof spreadsheetIds[number]
export interface CandidatePair { document: DocumentId; spreadsheet: SpreadsheetId }
export const candidatePairs: readonly CandidatePair[] = documentIds.flatMap(document =>
  spreadsheetIds.map(spreadsheet => ({ document, spreadsheet })),
)
export const modes = ['NATIVE', 'EXTENDED'] as const
export type Mode = typeof modes[number]
export type InputSource = 'EXCEL' | Mode
export type Capability = Mode | 'UNSUPPORTED'
export type GateState = 'VALIDATION_REQUIRED' | 'PASS' | 'FAIL' | 'BLOCKED' | 'UNKNOWN'
export type Admission = Readonly<{
  candidateId: CandidateId
  reason: string
  evidenceScope: 'FOUNDATION' | 'ADMISSION'
} & (
  { eligibility: 'ALLOWED'; gateState: 'VALIDATION_REQUIRED' | 'PASS'; gateIssue?: never } |
  { eligibility: 'BLOCKED'; gateState: 'FAIL' | 'BLOCKED' | 'UNKNOWN'; gateIssue: number }
)>
export function readAdmission(value: Json, path: IssuePath): Admission {
  const data = record(value, path, ['candidateId', 'eligibility', 'gateState', 'reason', 'evidenceScope'], ['gateIssue'])
  const candidateId = oneOf(data.candidateId, candidateIds, [...path, 'candidateId'])
  const reason = str(data.reason, [...path, 'reason'], /\S/)
  const evidenceScope = oneOf(data.evidenceScope, ['FOUNDATION', 'ADMISSION'], [...path, 'evidenceScope'])
  const eligibility = oneOf(data.eligibility, ['ALLOWED', 'BLOCKED'], [...path, 'eligibility'])
  if (eligibility === 'ALLOWED') {
    if (data.gateIssue !== undefined) reject('INVALID', [...path, 'gateIssue'])
    return { candidateId, reason, evidenceScope, eligibility, gateState: oneOf(data.gateState, ['VALIDATION_REQUIRED', 'PASS'], [...path, 'gateState']) }
  }
  return {
    candidateId, reason, evidenceScope, eligibility,
    gateState: oneOf(data.gateState, ['FAIL', 'BLOCKED', 'UNKNOWN'], [...path, 'gateState']),
    gateIssue: num(data.gateIssue, [...path, 'gateIssue'], 1, Infinity, true),
  }
}
export const validateAdmission = (input: unknown) => checked(input, value => readAdmission(value, []))

export interface FixtureRef { caseId: string; fixtureVersion: string; hash: string }
export function readFixture(value: Json | undefined, path: IssuePath): FixtureRef {
  const data = record(value, path, ['caseId', 'fixtureVersion', 'hash'])
  return {
    caseId: str(data.caseId, [...path, 'caseId'], /^F(?:0[1-9]|1[0-2])-C\d{2}$/),
    fixtureVersion: str(data.fixtureVersion, [...path, 'fixtureVersion'], id),
    hash: str(data.hash, [...path, 'hash'], hash),
  }
}
export interface NativeSnapshot {
  schemaVersion: 1
  engineId: CandidateId
  engineVersion: string
  kind: 'document' | 'workbook'
  revision: string
  mode: Mode
  fixture: FixtureRef
  content: Json
}
export type SnapshotScope = Pick<NativeSnapshot, 'engineId' | 'engineVersion' | 'mode' | 'fixture'>
export function validateSnapshot(input: unknown, scope?: SnapshotScope): Result<Readonly<NativeSnapshot>> {
  return checked(input, value => {
    const data = record(value, [], ['schemaVersion', 'engineId', 'engineVersion', 'kind', 'revision', 'mode', 'fixture', 'content'])
    v1(data.schemaVersion)
    const engineId = oneOf(data.engineId, candidateIds, ['engineId'])
    const engineVersion = str(data.engineVersion, ['engineVersion'], id)
    const kind = oneOf(data.kind, ['document', 'workbook'], ['kind'])
    if (engineId.startsWith('DOC-') !== (kind === 'document')) reject('INVALID', ['kind'])
    const mode = oneOf(data.mode, modes, ['mode'])
    const fixture = readFixture(data.fixture, ['fixture'])
    const revision = str(data.revision, ['revision'], id)
    if (scope) {
      for (const [key, actual] of Object.entries({ engineId, engineVersion, mode } as const)) {
        if (scope[key as 'engineId' | 'engineVersion' | 'mode'] !== actual) reject('STALE', [key])
      }
      for (const key of ['caseId', 'fixtureVersion', 'hash'] as const) {
        if (scope.fixture[key] !== fixture[key]) reject('STALE', ['fixture', key])
      }
    }
    return Object.freeze({
      schemaVersion: 1, engineId, engineVersion, kind, mode, revision,
      fixture: Object.freeze(fixture), content: immutableJson(data.content!),
    })
  })
}
