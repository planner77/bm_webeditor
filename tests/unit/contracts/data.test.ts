import { describe, expect, it } from 'vitest'
import {
  canonicalJson, checked, dimensionMatches, fontSizeMatches, immutableJson, MAX_JSON_BYTES,
  numericMatch, validateCellValue, validateClipboardMetadata, validateFeedbackMetadata, validateInertTableMarkup,
  validateSnapshot, validateTable, validateTableTarget,
} from '@bm/contracts'
import type { Json, NativeSnapshot } from '@bm/contracts'
import { foundationDocument } from '@bm/fixtures'
import f02 from '../../../packages/fixtures/data/v1/F02/input.json'
import f04 from '../../../packages/fixtures/data/v1/F04/input.json'
import f11 from '../../../packages/fixtures/data/v1/F11/input.json'
import f12 from '../../../packages/fixtures/data/v1/F12/input.json'

const failure = (code: string, path?: readonly (number | string)[]) =>
  ({ ok: false, error: { code, unchangedSource: true, ...(path ? { path } : {}) } })

describe('I4-V01 JSON, snapshot and boundary schemas', () => {
  it('keeps Unicode bytes, key order and frozen source separate from returned source', () => {
    const source = { z: ['e\u0301', 'é', '한글', 'tiếng Việt'], a: { b: false, a: 0 } }
    expect(canonicalJson(source)).toBe('{"a":{"a":0,"b":false},"z":["e\\u0301","é","한글","tiếng Việt"]}'.replace('\\u0301', '\u0301'))
    const copy = immutableJson(source)
    expect(copy).toStrictEqual(source)
    expect(copy).not.toBe(source)
    expect(Object.isFrozen(copy.z)).toBe(true)
  })
  it.each([NaN, Infinity, undefined, new Date(), Array(2), Object.create({ z: 1 }), JSON.parse('{"__proto__":42}')])('rejects non-JSON without coercion %#', value => {
    expect(checked(value, item => item)).toMatchObject(failure('INVALID'))
  })
  it('rejects cycles, depth and size before decoding, without invoking getters', () => {
    const cyclic: Record<string, unknown> = {}
    cyclic.self = cyclic
    const getter = Object.defineProperty({}, 'x', { enumerable: true, get() { throw new Error('Getter invoked') } })
    const tooDeep = Array.from({ length: 65 }).reduce<Json>(value => [value], null)
    expect(checked(cyclic, item => item)).toMatchObject(failure('INVALID', ['self']))
    expect(checked(getter, item => item)).toMatchObject(failure('INVALID', ['x']))
    expect(checked(tooDeep, () => { throw new Error('Decoded') })).toMatchObject(failure('LIMIT'))
    expect(checked('x'.repeat(MAX_JSON_BYTES + 1), () => { throw new Error('Decoded') })).toMatchObject(failure('LIMIT'))
  })
  it('roundtrips typed snapshot and rejects unknown versions, extra keys and wrong scope', () => {
    const snapshot: NativeSnapshot = {
      schemaVersion: 1, engineId: 'DOC-A', engineVersion: '3.35.1', kind: 'document', mode: 'NATIVE',
      revision: 'r1', fixture: foundationDocument.fixture, content: { paragraphs: [''] },
    }
    const decoded = validateSnapshot(JSON.parse(canonicalJson(snapshot as unknown as Json)), snapshot)
    expect(decoded).toEqual({ ok: true, value: snapshot })
    if (decoded.ok) expect(Object.isFrozen(decoded.value.content)).toBe(true)
    expect(validateSnapshot({ ...snapshot, schemaVersion: 2 })).toMatchObject(failure('VERSION', ['schemaVersion']))
    expect(validateSnapshot({ ...snapshot, extra: 0 })).toMatchObject(failure('INVALID', ['extra']))
    expect(validateSnapshot({ ...snapshot, engineId: 'DOC-B' }, snapshot)).toMatchObject(failure('STALE', ['engineId']))
    expect(validateSnapshot({ ...snapshot, kind: 'workbook' })).toMatchObject(failure('INVALID', ['kind']))
    expect(validateSnapshot({ ...snapshot, mode: 'EXTENDED' }, snapshot)).toMatchObject(failure('STALE', ['mode']))
  })
  it('validates opaque feedback and bounded MIME metadata', () => {
    expect(validateFeedbackMetadata({ page: 'doc', component: 'editor', build: 'a'.repeat(40) })).toMatchObject({ ok: true })
    expect(validateFeedbackMetadata({ page: 'doc', component: 'editor', build: 'a'.repeat(40), token: 'synthetic' })).toMatchObject(failure('INVALID', ['token']))
    const meta = { source: 'EXCEL', permission: 'granted', formats: [{ mime: 'text/plain', bytes: 2 }, { mime: 'text/html', bytes: 4 }] }
    expect(validateClipboardMetadata(meta)).toEqual({ ok: true, value: meta })
    expect(validateClipboardMetadata({ ...meta, formats: [meta.formats[0], meta.formats[0]] })).toMatchObject(failure('INVALID'))
    expect(validateClipboardMetadata({ ...meta, formats: [{ mime: 'text/html', bytes: MAX_JSON_BYTES }, meta.formats[0]] })).toMatchObject(failure('LIMIT'))
  })
})

describe('I4-V02 and I4-V04 table topology and tolerances', () => {
  it('accepts the compound merges without mutating input', () => {
    const table = immutableJson(f02 as Json)
    expect(validateTable(table)).toEqual({ ok: true, value: f02 })
    expect(table).toEqual(f02)
  })
  it.each([
    ['missing', f02.cells.slice(1), 'TOPOLOGY'],
    ['duplicate', [...f02.cells, f02.cells[0]], 'TOPOLOGY'],
    ['overlap', [{ ...f02.cells[0], colSpan: 4 }, ...f02.cells.slice(1)], 'TOPOLOGY'],
    ['too wide', [{ ...f02.cells[0], colSpan: 6 }, ...f02.cells.slice(1)], 'TOPOLOGY'],
    ['zero span', [{ ...f02.cells[0], colSpan: 0 }, ...f02.cells.slice(1)], 'INVALID'],
    ['negative', [{ ...f02.cells[0], row: -1 }, ...f02.cells.slice(1)], 'INVALID'],
  ])('rejects %s span', (_, cells, code) => {
    expect(validateTable({ ...f02, cells })).toMatchObject(failure(code))
  })
  it('rejects dimension cap, row vector and out-of-bounds source range', () => {
    expect(validateTable({ ...f02, rows: 10001 })).toMatchObject(failure('LIMIT'))
    expect(validateTable({ ...f02, rows: 10000, cols: 31 })).toMatchObject(failure('LIMIT'))
    expect(validateTable({ ...f02, rowHeights: [5] })).toMatchObject(failure('TOPOLOGY', ['rowHeights']))
    expect(validateTable({ ...f02, source: { ...f02.source, range: { ...f02.source.range, endCol: 5 } } })).toMatchObject(failure('TOPOLOGY', ['source', 'range']))
  })
  it('preserves date systems and literals, rejects malformed original values', () => {
    expect(validateTable(f04).ok).toBe(true)
    expect(validateCellValue({ kind: 'date', dateSystem: '1900', serial: 60 })).toMatchObject(failure('INVALID', ['serial']))
    expect(validateCellValue({ kind: 'date', dateSystem: '1900', iso: '2026-02-30' })).toMatchObject(failure('INVALID', ['iso']))
    expect(validateCellValue({ kind: 'number', value: '000123' })).toMatchObject(failure('INVALID', ['value']))
    expect(validateCellValue({ kind: 'blank', value: '' })).toMatchObject(failure('INVALID', ['value']))
    for (const text of f11.literals) expect(validateCellValue({ kind: 'text', value: text }).ok).toBe(true)
  })
  it('allows the fixed formula grammar and rejects non-benchmark or malformed input without evaluation', () => {
    const make = (expression: string) => ({ kind: 'formula', expression, cached: { kind: 'number', value: 1 } })
    for (const expression of ['=SUM(A1:A3)', '=IF(A1>0,1,0)', '=A1+$A$1+B$1+$A2', "='Sheet Two'!A1/2", '=1/0', '=ROUND(1.235,2)', '=-1.2e-4+0.5'])
      expect(validateCellValue(make(expression)).ok, expression).toBe(true)
    for (const expression of [...f11.formulas, '=1)', '=SUM(A1:)', '=1;2', '=']) {
      expect(validateCellValue(make(expression)), expression).toMatchObject(failure('UNSAFE', ['expression']))
    }
    expect(validateCellValue(make('=IF(A1,1)'))).toMatchObject(failure('INVALID'))
    expect(validateCellValue({ ...make('=1'), cached: make('=1') })).toMatchObject(failure('INVALID', ['cached']))
  })
  it('rejects active or external markup in the inert synthetic subset', () => {
    const allowed = '<table><tr><td rowspan="2">한국어 &amp; e\u0301</td></tr></table>'
    expect(validateInertTableMarkup(allowed)).toEqual({ ok: true, value: allowed })
    for (const markup of f11.markup) expect(validateInertTableMarkup(markup)).toMatchObject(failure('UNSAFE'))
    expect(validateInertTableMarkup('<table><tr></table>')).toMatchObject(failure('INVALID'))
  })
  it('implements exact tolerance boundaries and revision validation', () => {
    expect(numericMatch(0, 1e-9)).toBe(true)
    expect(numericMatch(0, 1.001e-9)).toBe(false)
    expect(numericMatch(1e9, 1e9 + 1)).toBe(true)
    expect(fontSizeMatches(11, 11.5)).toBe(true)
    expect(fontSizeMatches(11, 11.51)).toBe(false)
    expect(dimensionMatches(20, 22)).toBe(true)
    expect(dimensionMatches(200, 210)).toBe(true)
    expect(dimensionMatches(200, 211)).toBe(false)
    expect(validateTableTarget(f12.reference, 'r1').ok).toBe(true)
    expect(validateTableTarget(f12.reference, 'r2')).toMatchObject(failure('STALE', ['revision']))
    const { revision: _, ...missing } = f12.reference
    expect(validateTableTarget(missing)).toMatchObject(failure('INVALID', ['revision']))
    expect(validateTableTarget({ kind: 'copy', table: f02 }).ok).toBe(true)
  })
})
