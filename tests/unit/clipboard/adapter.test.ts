import { expect, it } from 'vitest'
import { candidateIds, dimensionMatches, fontSizeMatches, validateTable } from '@bm/contracts'
import type { AnchorCell, CellValue, ClipboardPayload, NeutralTable, Result } from '@bm/contracts'
import { createClipboardAdapter } from '@bm/exchange'
import f01 from '../../../packages/fixtures/data/v1/F01/input.json'
import o01 from '../../../packages/fixtures/data/v1/F01/expected.json'
import f02 from '../../../packages/fixtures/data/v1/F02/input.json'
import o02 from '../../../packages/fixtures/data/v1/F02/expected.json'
import f03 from '../../../packages/fixtures/data/v1/F03/input.json'
import o03 from '../../../packages/fixtures/data/v1/F03/expected.json'
import f04 from '../../../packages/fixtures/data/v1/F04/input.json'
import o04 from '../../../packages/fixtures/data/v1/F04/expected.json'
import o05 from '../../../packages/fixtures/data/v1/F05/expected.json'
import html05 from '../../../packages/fixtures/data/v1/F05/input.html?raw'
import tsv05 from '../../../packages/fixtures/data/v1/F05/input.tsv?raw'
import f11 from '../../../packages/fixtures/data/v1/F11/input.json'

const adapter = createClipboardAdapter({ kind: 'EXCEL', evidence: 'SYNTHETIC' })
const read = <T>(result: Result<T>) => {
  if (!result.ok) throw new Error(result.error.code + ' ' + result.error.path.join('.'))
  return result.value
}
type Content = ClipboardPayload['content']
function payload(content: Content): ClipboardPayload {
  return { metadata: { source: 'EXCEL', permission: 'granted',
    formats: (Object.keys(content) as (keyof Content)[]).map(mime => ({ mime, bytes: new TextEncoder().encode(content[mime]).length })) }, content }
}
const extract = (content: Content) => adapter.extract(payload(content), 'EXTENDED')
const html = (rows: string) => '<table>' + rows + '</table>'
const single = (cell: string) => html('<tr>' + cell + '</tr>')
const escape = (input: string) => input.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;')
const label = (row: number, col: number) => String.fromCharCode(65 + col) + (row + 1)
function valueOf(value: CellValue) {
  switch (value.kind) {
    case 'blank': return null
    case 'date': return value.iso ?? value.originalText
    case 'formula': return value.expression
    case 'error': return value.displayText ?? value.code
    default: return value.value
  }
}
const independentRows = (input: NeutralTable, cell: (cell: AnchorCell) => string) => Array.from({ length: input.rows }, (_, row) =>
  '<tr>' + input.cells.filter(cell => cell.row === row).map(cell).join('') + '</tr>').join('')
const knownValueCell = (cell: AnchorCell) => {
  const { value } = cell
  const content = 'displayText' in value ? value.displayText! : String(valueOf(value) ?? '')
  const attrs = []
  if (cell.rowSpan > 1) attrs.push(`rowspan="${cell.rowSpan}"`)
  if (cell.colSpan > 1) attrs.push(`colspan="${cell.colSpan}"`)
  if (value.kind === 'text') attrs.push('x:str=""')
  if (value.kind === 'number') attrs.push(`x:num="${value.value}"`)
  if (value.kind === 'boolean') attrs.push(`x:bool="${value.value ? 1 : 0}"`)
  return '<td ' + attrs.join(' ') + '>' + escape(content) + '</td>'
}

it('I12-V01 requires declared source, allowed MIME, exact bytes and EXTENDED', () => {
  const sample = payload(Object.freeze({ 'text/plain': '한글\tabc' }))
  Object.freeze(sample.metadata.formats)
  Object.freeze(sample.metadata)
  Object.freeze(sample)
  expect(adapter.validatePayload(sample).ok).toBe(true)
  expect(adapter.extract(sample, 'NATIVE')).toMatchObject({ ok: false, error: { code: 'ORDER', unchangedSource: true } })
  expect(createClipboardAdapter().extract(sample, 'EXTENDED')).toMatchObject({ ok: false, error: { code: 'UNSUPPORTED' } })
  expect(adapter.validatePayload({ ...sample, metadata: { ...sample.metadata, permission: 'denied' } })).toMatchObject({ error: { code: 'BLOCKED' } })
  expect(adapter.validatePayload({ ...sample, metadata: { ...sample.metadata, formats: [{ mime: 'text/plain', bytes: 7 }] } })).toMatchObject({ error: { code: 'INVALID' } })
  expect(adapter.validatePayload({ ...sample, metadata: { ...sample.metadata, formats: [...sample.metadata.formats, ...sample.metadata.formats] } }).ok).toBe(false)
  expect(adapter.validatePayload({ ...sample, content: { 'application/x-unknown': '1' } })).toMatchObject({ error: { code: 'UNSUPPORTED' } })
  expect(adapter.validatePayload({ ...sample, content: { get 'text/plain'() { throw new Error('getter reached') } } }).ok).toBe(false)
  expect(read(adapter.extract(sample, 'EXTENDED')).table.source).toMatchObject({ kind: 'EXCEL', provenance: 'SYNTHETIC' })
  expect(sample.content['text/plain']).toBe('한글\tabc')
})

it('I12-V02 compares all F01 cells and distinguishes explicit blank, empty text and unknown display', () => {
  const original = read(validateTable(f01))
  const { table, losses } = read(extract({ 'text/html': html(independentRows(original, knownValueCell)) }))
  expect([table.rows, table.cols]).toEqual(o01.dimensions)
  expect(table.cells).toHaveLength(o01.positions)
  for (const { row, col, value } of table.cells) {
    expect(value.kind).toBe(o01.types[row].split(' ')[col])
    expect(valueOf(value)).toEqual(o01.values[row][col])
  }
  expect(losses.map(item => item.code)).toContain('BLANK_UNKNOWN')
  const untyped = read(extract({ 'text/plain': '000123\t0\t \t\t""' }))
  expect(untyped.table.cells.map(cell => [cell.value.kind, valueOf(cell.value)])).toEqual([
    ['text', '000123'], ['text', '0'], ['text', ' '], ['blank', null], ['text', ''],
  ])
  expect(untyped.losses.map(item => item.code)).toContain('TYPE_UNKNOWN')
})

it('I12-V03 compares F02 spanning coverage and rejects ambiguous topology', () => {
  const original = read(validateTable(f02))
  const { table } = read(extract({ 'text/html': html(independentRows(original, knownValueCell)) }))
  expect(table.cells).toHaveLength(o02.anchors)
  for (let row = 0; row < table.rows; row++) for (let col = 0; col < table.cols; col++) {
    const anchor = table.cells.find(cell => row >= cell.row && col >= cell.col &&
      row < cell.row + cell.rowSpan && col < cell.col + cell.colSpan)!
    const address = label(anchor.row, anchor.col)
    expect(address).toBe(o02.topology[row].split(' ')[col])
    expect(valueOf(anchor.value)).toBe(o02.anchorValues[address as keyof typeof o02.anchorValues])
  }
  for (const malformed of [single('<td colspan="0">x</td>'), single('<td rowspan="2">x</td>'),
    html('<tr><td>a</td><td rowspan="2">b</td></tr><tr><td colspan="2">x</td></tr>'),
    html('<tr><td>x</td><td>y</td></tr><tr><td>x</td></tr>'), single('<td>' + single('<td>x</td>') + '</td>'),
    single('<td colspan="1" colspan="2">x</td>'), single('<td>x</td>') + single('<td>y</td>'),
    html('<thead><tr><td rowspan="2">x</td></tr></thead><tbody><tr></tr></tbody>')]) {
    expect(extract({ 'text/html': malformed }), malformed).toMatchObject({ ok: false, error: { unchangedSource: true } })
  }
})

it('I12-V04 matches F03 formatting with independent CSS, cascade and dimensions', () => {
  const markup = `<style>td { color:#111111 } .c { color:#222222; font-size:20px }
    td.c { color:#333333; font-family:Arial } .c { font-family:Fallback }</style>
    <table><colgroup><col style="width:112px"><col style="width:84px"></colgroup>
    <tr style="height:28px"><td x:str="" class="c" style="font-size:11pt;font-weight:bold;font-style:italic;
    text-decoration:underline;color:#172938;background-color:#EDF3F7;border-top:1px solid #172938;
    border-right:2px dashed #27455F;border-bottom:3px double #172938;border-left:1px dotted #172938;
    text-align:center;vertical-align:middle;white-space:pre-wrap;mso-number-format:'@'">Styled</td>
    <td x:num="0.125" style="mso-number-format:'0.0%'">12.5%</td></tr>
    <tr style="height:20px"><td class="unmapped"></td><td x:str="">Plain</td></tr></table>`
  const { table, losses } = read(extract({ 'text/html': markup }))
  const expected = read(validateTable(f03))
  expect([table.rows, table.cols]).toEqual(o03.dimensions)
  expect(table.cells.map(cell => valueOf(cell.value))).toEqual(o03.values)
  expect(table.cells.map(cell => cell.value.kind)).toEqual(o03.types)
  const style = table.cells[0].style!
  expect({ ...style, borders: undefined, fontSizePt: undefined })
    .toEqual({ ...expected.cells[0].style, borders: undefined, fontSizePt: undefined })
  expect(fontSizeMatches(expected.cells[0].style!.fontSizePt!, style.fontSizePt!)).toBe(true)
  expect(Object.fromEntries(Object.entries(style.borders!).map(([side, border]) => [side, border.style])))
    .toEqual({ top: o03.styleAttributes['border-top'], right: o03.styleAttributes['border-right'],
      bottom: o03.styleAttributes['border-bottom'], left: o03.styleAttributes['border-left'] })
  expect(table.rowHeights?.every((size, i) => dimensionMatches(o03.styleAttributes['row-height'][i], size))).toBe(true)
  expect(table.colWidths?.every((size, i) => dimensionMatches(o03.styleAttributes['col-width'][i], size))).toBe(true)
  expect(table.cells[1].style?.numberFormat).toBe(o03.styleAttributes['number-format'][1])
  expect(table.cells[2].style?.confidence).toBe('UNKNOWN')
  expect(losses.map(item => item.code)).toContain('STYLE_UNKNOWN')
})

it('I12-V05 compares all F04 typed values and preserves unrepresentable number and serial display', () => {
  const input = read(validateTable(f04))
  const markup = html(independentRows(input, cell => {
    const { value, row, col } = cell
    const key = label(row, col) as keyof typeof o04.display
    const display = o04.display[key] ?? String(valueOf(value) ?? '')
    const metadata = escape(JSON.stringify({ ...value, displayText: display }))
    return `<td data-bm-value="${metadata}">${escape(display)}</td>`
  }))
  const { table } = read(extract({ 'text/html': markup }))
  for (const { row, col, value } of table.cells) {
    expect(valueOf(value)).toBe(o04.values[row][col])
    expect(value.kind).toBe(o04.types[row].split(' ')[col])
    if (value.kind === 'date') expect([value.dateSystem, value.serial]).toEqual(o04.serials[label(row, col) as keyof typeof o04.serials])
  }
  const date = read(extract({ 'text/html': '<table data-bm-dates="1900"><tr><td x:num="60">2/29/1900</td></tr></table>' }))
  expect(date.table.cells[0].value).toMatchObject({ dateSystem: 'UNKNOWN', serial: 60, originalText: '2/29/1900' })
  expect(date.losses.map(item => item.code)).toContain('DATE_UNKNOWN')
  const precision = read(extract({ 'text/html': single('<td x:num="12345678901234567890">12345678901234567890</td>') }))
  expect(precision.table.cells[0].value).toMatchObject({ kind: 'text', value: '12345678901234567890' })
  expect(precision.losses.map(item => item.code)).toContain('TYPE_PRECISION')
})

it('I12-V06 preserves F05 literal and decoded control characters through HTML and TSV', () => {
  const decode = (value: string) => value.replace(/\\([rnt"])/g, (_full, token: string) => ({ r: '\r', n: '\n', t: '\t', '"': '"' })[token]!)
  const raw = read(extract({ 'text/html': html05 }))
  expect(raw.table.cells.map(cell => valueOf(cell.value))).toEqual(o05.values.flat())
  const decodedHtml = decode(html05)
  const decodedTsv = decode(tsv05).trimEnd() + '\r\n'
  for (const content of [{ 'text/html': decodedHtml }, { 'text/plain': decodedTsv },
    { 'text/html': decodedHtml, 'text/tab-separated-values': decodedTsv, 'text/plain': decodedTsv }]) {
    const { table } = read(extract(content))
    expect([table.rows, table.cols]).toEqual(o05.dimensions)
    expect(table.cells.map(cell => valueOf(cell.value))).toEqual(o05.values.flat().map(decode))
  }
  for (const content of [{ 'text/plain': '"unterminated' }, { 'text/plain': 'a\tb\r\nc' },
    { 'text/html': decodedHtml, 'text/plain': decodedTsv.replace('English', 'different') }]) expect(extract(content).ok).toBe(false)
  expect(read(extract({ 'text/plain': '\t\r\n\t\r\n' })).table.cells).toHaveLength(4)
})

it('I12-V07 rejects F11 active content and formulas and preserves protected literals inertly', () => {
  for (const markup of f11.markup.concat(['<svg><text>x</text></svg>', '<img src="&#104;ttps://fixture.invalid">', '<span hidden>x</span>',
    '<span style="display:none !important">x</span>', '<style>@import "x";</style>', '<meta http-equiv="refresh" content="0">'])) {
    expect(extract({ 'text/html': single('<td>' + markup + '</td>'), 'text/plain': 'safe' }), markup).toMatchObject({
      ok: false, error: { unchangedSource: true },
    })
  }
  for (const formula of f11.formulas) expect(extract({ 'text/html': single(`<td x:num="1" x:fmla="${escape(formula)}">1</td>`) }).ok).toBe(false)
  const { table } = read(extract({ 'text/plain': f11.literals.join('\t') + '\t\ufeff＠literal' }))
  expect(table.cells.map(cell => valueOf(cell.value))).toEqual([...f11.literals, '\ufeff＠literal'])
  const result = read(adapter.serialize(table, 'EXTENDED'))
  expect(result.payload.content['text/plain']).toBe(f11.literals.map(value => "'" + value).join('\t') + "\t'\ufeff＠literal\r\n")
  expect(result.losses.some(item => item.code === 'TEXT_PROTECTED')).toBe(true)
  expect(extract(result.payload.content).ok).toBe(true)
})

it('I12-V08 exports deterministic escaped HTML and independent TSV with explicit loss', () => {
  const input = read(validateTable(f02))
  const cells = input.cells.map((cell, index) => {
    if (index === 0) return { ...cell, value: { kind: 'formula', expression: '=SUM(A2:A5)', cached: { kind: 'number', value: 10 } } } as AnchorCell
    if (index === 1) return { ...cell, value: { kind: 'text', value: '<tag>&"\r\nend' } } as AnchorCell
    return cell
  })
  const table = { ...input, cells: Object.freeze(cells) }
  const result = read(adapter.serialize(table, 'EXTENDED'))
  expect(result).toEqual(read(adapter.serialize({ ...table, cells: [...cells].reverse() }, 'EXTENDED')))
  expect(result.payload.content['text/html']).toContain('rowspan="2" colspan="2"')
  expect(result.payload.content['text/html']).toContain('&lt;tag&gt;&amp;&quot;&#13;\nend')
  expect(result.payload.content['text/html']).not.toContain('=SUM')
  expect(result.payload.content['text/plain']?.split('\r\n')[0]).toBe('10\t\t"<tag>&""')
  expect(result.losses.map(item => item.code)).toEqual(expect.arrayContaining(['FORMULA_NOT_EXPORTED', 'MERGE_LOSS', 'TYPE_LOSS']))
  const roundtrip = read(adapter.extract(result.payload, 'EXTENDED')).table
  expect(roundtrip.cells[0]).toMatchObject({ rowSpan: 2, colSpan: 2, value: { kind: 'number', value: 10 } })
  expect(roundtrip.cells[1].value).toMatchObject({ kind: 'text', value: '<tag>&"\r\nend' })
  const numeric = read(adapter.serialize(read(validateTable(f04)), 'EXTENDED'))
  expect(numeric.payload.content['text/plain']?.split('\r\n')[0]).toBe('000123\t12345678901234567890\t0\t-1.25\t12.5%')
})

it('I12-V10 bounds bytes, depths, rows, widths, position count and seeded malformed inputs', () => {
  const singleCell = single('<td>' + 'a'.repeat(32767) + '</td>')
  expect(extract({ 'text/html': singleCell }).ok).toBe(true)
  expect(extract({ 'text/plain': 'a'.repeat(32768) })).toMatchObject({ error: { code: 'LIMIT' } })
  expect(extract({ 'text/plain': '\t'.repeat(255) }).ok).toBe(true)
  expect(extract({ 'text/plain': '\t'.repeat(256) })).toMatchObject({ error: { code: 'LIMIT' } })
  expect(extract({ 'text/plain': 'x\n'.repeat(10000) }).ok).toBe(true)
  expect(extract({ 'text/plain': 'x\n'.repeat(10001) })).toMatchObject({ error: { code: 'LIMIT' } })
  expect(extract({ 'text/plain': ('\t'.repeat(255) + '\n').repeat(1172) })).toMatchObject({ error: { code: 'LIMIT' } })
  expect(extract({ 'text/plain': 'é'.repeat(8 * 1024 * 1024 + 1) })).toMatchObject({ error: { code: 'LIMIT' } })
  expect(extract({ 'text/html': single('<td>' + '<span>'.repeat(35) + 'x' + '</span>'.repeat(35) + '</td>') }))
    .toMatchObject({ error: { code: 'LIMIT' } })
  expect(extract({ 'text/html': single('<td>' + '<br>'.repeat(600000) + '</td>') }))
    .toMatchObject({ error: { code: 'LIMIT', path: ['nodes'] } })
  let seed = 7521
  const choose = (n: number) => (seed = (seed * 48271) % 2147483647) % n
  for (let sample = 0; sample < 80; sample++) {
    const raw = Array.from({ length: choose(150) + 1 }, () => ['<', '>', '"', '\t', '&', '\r', 'a'][choose(7)]).join('')
    const input = payload(Object.freeze({ 'text/plain': raw }))
    const first = adapter.extract(input, 'EXTENDED')
    expect(first).toEqual(adapter.extract(input, 'EXTENDED'))
    expect(input.content['text/plain']).toBe(raw)
    if (first.ok) expect(Object.isFrozen(first.value.table.cells)).toBe(true)
  }
})

it('I12-V11 four logical consumers share the contract without changing NATIVE source', () => {
  const input = read(validateTable(f01))
  for (const engineId of candidateIds) {
    const engine = createClipboardAdapter({ kind: 'NATIVE', evidence: 'SYNTHETIC', engineId })
    const converted = payload({ 'text/plain': '001' })
    converted.metadata.source = 'NATIVE'
    expect(engine.extract(converted, 'NATIVE')).toMatchObject({ error: { code: 'ORDER' } })
    expect(read(engine.extract(converted, 'EXTENDED')).table.source).toMatchObject({ engineId, kind: 'NATIVE', mode: 'NATIVE' })
    expect(engine.serialize(input, 'NATIVE')).toMatchObject({ error: { code: 'ORDER' } })
  }
})
