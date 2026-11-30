import { bool, checked, hash, id, list, num, oneOf, readFixture, record, reject, str, v1 } from './schema'
import type { FixtureRef, IssuePath, Json, Result } from './schema'
import type { Domain } from './scoring'

export type Direction = 'EXCEL_TO_EDITOR' | 'EDITOR_TO_EXCEL' | 'INTERNAL'
export interface FixtureCase extends FixtureRef {
  fixtureId: string
  title: string
  requirementIds: readonly string[]
  domains: readonly Domain[]
  directions: readonly Direction[]
  required: boolean
  files: Readonly<Record<string, string>>
  expectedVersion: string
  inputVersion: string
  attributes: readonly string[]
  criteriaIds: readonly string[]
  negativeExpected?: readonly string[]
  lossExpected?: readonly string[]
}
export interface FixtureManifest {
  schemaVersion: 1
  fixtureVersion: string
  files: Readonly<Record<string, string>>
  generated: readonly { rows: number; cols: number; count: number; finalValue: number; hash: string }[]
  cases: readonly FixtureCase[]
  canonicalHash: string
}

function unique<T>(items: readonly T[], path: IssuePath) {
  if (!items.length || new Set(items).size !== items.length) reject('INVALID', path)
  return items
}
function strings(item: Json | undefined, path: IssuePath, pattern: RegExp) {
  return unique(list(item, path).map((value, i) => str(value, [...path, i], pattern)), path)
}
const filename = /^[a-z][a-z0-9.-]+\.[a-z0-9]+$/i
const fixtureId = /^F(?:0[1-9]|1[0-2])$/
function hashes(item: Json | undefined, path: IssuePath, prefix?: string) {
  if (typeof item !== 'object' || item === null || Array.isArray(item)) reject('INVALID', path)
  const entries = Object.entries(item)
  if (!entries.length) reject('INVALID', path)
  for (const [file, value] of entries) {
    const part = prefix && file.startsWith(prefix + '/') ? file.slice(prefix.length + 1) : file
    if (!filename.test(part) || part.includes('..')) reject('UNSAFE', [...path, file])
    str(value, [...path, file], hash)
  }
}

export function validateFixtureManifest(input: unknown): Result<FixtureManifest> {
  return checked(input, value => {
    const top = record(value, [], ['schemaVersion', 'fixtureVersion', 'files', 'generated', 'cases', 'canonicalHash'])
    v1(top.schemaVersion)
    const version = str(top.fixtureVersion, ['fixtureVersion'], id)
    str(top.canonicalHash, ['canonicalHash'], hash)
    hashes(top.files, ['files'])
    const declarations = list(top.generated, ['generated'])
    const dimensions = declarations.map((entry, i) => {
      const p = ['generated', i]
      const data = record(entry, p, ['rows', 'cols', 'count', 'finalValue', 'hash'])
      const rows = num(data.rows, [...p, 'rows'], 1, 10000, true)
      const cols = num(data.cols, [...p, 'cols'], 1, 256, true)
      if (rows * cols > 300000 || data.count !== rows * cols) reject('LIMIT', p)
      num(data.finalValue, [...p, 'finalValue'])
      str(data.hash, [...p, 'hash'], hash)
      return rows + 'x' + cols
    })
    unique(dimensions, ['generated'])
    const cases = new Set<string>()
    const fixtureIds = new Set<string>()
    for (const [index, entry] of list(top.cases, ['cases']).entries()) {
      const p = ['cases', index]
      const data = record(entry, p, [
        'fixtureId', 'fixtureVersion', 'caseId', 'hash', 'title', 'requirementIds', 'domains', 'directions',
        'criteriaIds', 'attributes', 'required', 'inputVersion', 'expectedVersion', 'files',
      ], ['negativeExpected', 'lossExpected'])
      const fixture = str(data.fixtureId, [...p, 'fixtureId'], fixtureId)
      const ref = readFixture({ caseId: data.caseId!, fixtureVersion: data.fixtureVersion!, hash: data.hash! }, p)
      if (!ref.caseId.startsWith(fixture + '-') || cases.has(ref.caseId) || ref.fixtureVersion !== version) reject('INVALID', p)
      cases.add(ref.caseId)
      fixtureIds.add(fixture)
      str(data.title, [...p, 'title'], /\S/)
      str(data.inputVersion, [...p, 'inputVersion'], id)
      str(data.expectedVersion, [...p, 'expectedVersion'], id)
      bool(data.required, [...p, 'required'])
      strings(data.requirementIds, [...p, 'requirementIds'], /^R(?:0[1-9]|1[0-7])$/)
      strings(data.criteriaIds, [...p, 'criteriaIds'], /^W(?:0[1-9]|10)$/)
      strings(data.attributes, [...p, 'attributes'], id)
      for (const key of ['negativeExpected', 'lossExpected']) {
        if (data[key] !== undefined) strings(data[key], [...p, key], id)
      }
      unique(list(data.domains, [...p, 'domains']).map((value, i) =>
        oneOf(value, ['document', 'sheet', 'integration'], [...p, 'domains', i])), [...p, 'domains'])
      unique(list(data.directions, [...p, 'directions']).map((value, i) =>
        oneOf(value, ['EXCEL_TO_EDITOR', 'EDITOR_TO_EXCEL', 'INTERNAL'], [...p, 'directions', i])), [...p, 'directions'])
      hashes(data.files, [...p, 'files'], fixture)
      const files = data.files as Record<string, Json>
      for (const name of ['input.json', 'expected.json']) {
        if (!files[fixture + '/' + name]) reject('INVALID', [...p, 'files', name])
      }
    }
    if (fixtureIds.size !== 12) reject('INVALID', ['cases'])
    return value as unknown as FixtureManifest
  })
}
