import { bool, checked, list, num, oneOf, record, reject, str, v1 } from './schema'
import type { InputSource, IssuePath, Json, Loss, Mode, CandidateId, Range } from './schema'
import { candidateIds, modes, id } from './schema'

export type DateSystem = '1900' | '1904' | 'UNKNOWN'
export type Scalar =
  | { kind: 'blank' }
  | { kind: 'text'; value: string; typeConfidence?: 'UNKNOWN'; provenance?: string }
  | { kind: 'number'; value: number }
  | { kind: 'boolean'; value: boolean }
  | { kind: 'date'; iso?: string; serial?: number; dateSystem: DateSystem; originalText?: string }
  | { kind: 'error'; code: 'DIV_ZERO' | 'REF' | 'CIRCULAR' | 'VALUE' | 'NUM' | 'NA' | 'NAME' | 'NULL' }
export type CellValue = (Scalar | { kind: 'formula'; expression: string; cached: Scalar }) & { displayText?: string }

type BorderStyle = 'none' | 'solid' | 'dashed' | 'dotted' | 'double'
export interface Border { style: BorderStyle; widthPx?: number; color?: string }
export interface CellStyle {
  fontFamily?: string
  fontSizePt?: number
  weight?: 'normal' | 'bold'
  italic?: boolean
  underline?: boolean
  strike?: boolean
  color?: string
  fill?: string
  borders?: Partial<Record<'top' | 'right' | 'bottom' | 'left', Border>>
  align?: 'left' | 'center' | 'right' | 'justify'
  verticalAlign?: 'top' | 'middle' | 'bottom'
  wrap?: boolean
  numberFormat?: string
  confidence?: 'UNKNOWN'
}
export interface AnchorCell {
  row: number
  col: number
  rowSpan: number
  colSpan: number
  value: CellValue
  style?: CellStyle
}
export interface NeutralTable {
  schemaVersion: 1
  rows: number
  cols: number
  cells: readonly AnchorCell[]
  rowHeights?: readonly number[]
  colWidths?: readonly number[]
  source: { kind: InputSource; provenance: string; version: string; range: Range; engineId?: CandidateId; mode?: Mode }
}
export type TableTarget =
  | { kind: 'copy'; table: NeutralTable }
  | { kind: 'reference'; workbookId: string; sheetId: string; range: Range; revision: string }

export const tableLimits = Object.freeze({ rows: 10000, cols: 256, positions: 300000 })
const rgb = /^#[0-9a-f]{6}$/i
const ops = new Set(['+', '-', '*', '/', '^', '=', '<>', '>=', '<=', '>', '<'])
const arities: Record<string, readonly [number, number]> = {
  SUM: [1, 255], AVERAGE: [1, 255], MIN: [1, 255], MAX: [1, 255],
  COUNT: [1, 255], IF: [3, 3], ROUND: [2, 2],
}
// Recognizes the benchmark expression subset. Calculating results belongs to the engine.
function formula(value: string, path: IssuePath) {
  if (value.length > 4096) reject('LIMIT', path)
  if (!value.startsWith('=')) reject('INVALID', path)
  const tokens = value.slice(1).match(/'(?:[^'\[\]\r\n!]|'')+'!|[a-z_][a-z0-9_.]*!|\$?[a-z]{1,3}\$?\d{1,7}(?![\p{L}\d_.])|[a-z_]+|\d+(?:\.\d*)?(?:e[+-]?\d+)?|\.\d+(?:e[+-]?\d+)?|<>|>=|<=|[+*/^=<>:,()\-]|\s+|./giu)
    ?.filter(token => !/^\s+$/u.test(token)) ?? []
  let at = 0
  function reference() {
    if (tokens[at]?.endsWith('!')) at++
    const token = tokens[at++]
    if (!token || !/^\$?[a-z]{1,3}\$?[1-9]\d{0,6}$/i.test(token)) reject('UNSAFE', path)
    const [, letters, row] = /^\$?([a-z]+)\$?(\d+)$/i.exec(token)!
    const column = [...letters.toUpperCase()].reduce((n, char) => 26 * n + char.charCodeAt(0) - 64, 0)
    if (column > 16384 || Number(row) > 1048576) reject('INVALID', path)
  }
  function take(token: string) {
    if (tokens[at] !== token) return false
    at++
    return true
  }
  function expect(token: string) { if (!take(token)) reject('UNSAFE', path) }
  function primary(depth: number): void {
    if (depth > 32) reject('LIMIT', path)
    if (take('+') || take('-')) return primary(depth + 1)
    if (take('(')) {
      expression(depth + 1)
      return expect(')')
    }
    const token = tokens[at] ?? ''
    if (tokens[at + 1] === '(') {
      const arity = arities[token.toUpperCase()]
      if (!arity) reject('UNSAFE', path)
      at += 2
      let args = 1
      expression(depth + 1)
      while (take(',')) { args++; expression(depth + 1) }
      expect(')')
      if (args < arity[0] || args > arity[1]) reject('INVALID', path)
      return
    }
    if (/^\d|^\.\d/.test(token)) {
      at++
      if (!Number.isFinite(Number(token))) reject('INVALID', path)
      return
    }
    reference()
    if (take(':')) reference()
  }
  function expression(depth: number) {
    primary(depth)
    while (ops.has(tokens[at] ?? '')) {
      at++
      primary(depth)
    }
  }
  expression(0)
  if (at !== tokens.length) reject('UNSAFE', path)
}

export function readValue(value: Json | undefined, path: IssuePath, cached = false): CellValue {
  const type = record(value, path, ['kind'], ['value', 'displayText', 'expression', 'cached', 'code', 'iso', 'serial', 'dateSystem', 'originalText', 'typeConfidence', 'provenance'])
  const kind = oneOf(type.kind, ['blank', 'text', 'number', 'boolean', 'date', 'error', 'formula'], [...path, 'kind'])
  const keys = {
    blank: [], text: ['value'], number: ['value'], boolean: ['value'],
    date: ['dateSystem'], error: ['code'], formula: ['expression', 'cached'],
  }
  const optional = ['displayText']
  if (kind === 'text') optional.push('typeConfidence', 'provenance')
  if (kind === 'date') optional.push('iso', 'serial', 'originalText')
  const cell = record(value, path, ['kind', ...keys[kind]], optional)
  if (cell.displayText !== undefined) str(cell.displayText, [...path, 'displayText'])
  if (kind === 'text') {
    str(cell.value, [...path, 'value'])
    if (cell.typeConfidence !== undefined) {
      oneOf(cell.typeConfidence, ['UNKNOWN'], [...path, 'typeConfidence'])
      str(cell.provenance, [...path, 'provenance'], /\S/)
    } else if (cell.provenance !== undefined) reject('INVALID', [...path, 'provenance'])
  }
  if (kind === 'number') num(cell.value, [...path, 'value'])
  if (kind === 'boolean') bool(cell.value, [...path, 'value'])
  if (kind === 'error') oneOf(cell.code, ['DIV_ZERO', 'REF', 'CIRCULAR', 'VALUE', 'NUM', 'NA', 'NAME', 'NULL'], [...path, 'code'])
  if (kind === 'date') {
    const system = oneOf(cell.dateSystem, ['1900', '1904', 'UNKNOWN'], [...path, 'dateSystem'])
    const isoPath = [...path, 'iso']
    if (cell.iso !== undefined) {
      const iso = str(cell.iso, isoPath, /^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z)?$/)
      const date = new Date(iso)
      if (!Number.isFinite(date.getTime()) ||
        date.toISOString().slice(0, 19) !== (iso.length === 10 ? iso + 'T00:00:00' : iso.slice(0, 19))) reject('INVALID', isoPath)
    }
    if (cell.originalText !== undefined) str(cell.originalText, [...path, 'originalText'])
    if (system === 'UNKNOWN' && (cell.iso !== undefined || cell.originalText === undefined)) reject('INVALID', isoPath)
    if (cell.serial !== undefined) {
      const serial = num(cell.serial, [...path, 'serial'])
      if (system === '1900' && Math.floor(serial) === 60) reject('INVALID', [...path, 'serial'])
    }
    if (cell.iso === undefined && cell.serial === undefined && cell.originalText === undefined) reject('INVALID', path)
  }
  if (kind === 'formula') {
    if (cached) reject('INVALID', path)
    const expressionPath = [...path, 'expression']
    formula(str(cell.expression, expressionPath), expressionPath)
    readValue(cell.cached, [...path, 'cached'], true)
  }
  return value as CellValue
}
export const validateCellValue = (input: unknown) => checked(input, value => readValue(value, []))

export function readRange(value: Json | undefined, path: IssuePath): Range {
  const range = record(value, path, ['startRow', 'startCol', 'endRow', 'endCol'])
  const startRow = num(range.startRow, [...path, 'startRow'], 0, 1048575, true)
  const startCol = num(range.startCol, [...path, 'startCol'], 0, 16383, true)
  const endRow = num(range.endRow, [...path, 'endRow'], startRow, 1048575, true)
  const endCol = num(range.endCol, [...path, 'endCol'], startCol, 16383, true)
  return { startRow, startCol, endRow, endCol }
}

const sides = ['top', 'right', 'bottom', 'left'] as const
function readStyle(value: Json, path: IssuePath) {
  const style = record(value, path, [], [
    'fontFamily', 'fontSizePt', 'weight', 'italic', 'underline', 'strike',
    'color', 'fill', 'borders', 'align', 'verticalAlign', 'wrap', 'numberFormat', 'confidence',
  ])
  for (const [key, item] of Object.entries(style)) {
    const p = [...path, key]
    switch (key) {
      case 'color': case 'fill': str(item, p, rgb); break
      case 'fontSizePt': num(item, p, 0.1, 4096); break
      case 'weight': oneOf(item, ['normal', 'bold'], p); break
      case 'italic': case 'underline': case 'strike': case 'wrap': bool(item, p); break
      case 'align': oneOf(item, ['left', 'center', 'right', 'justify'], p); break
      case 'verticalAlign': oneOf(item, ['top', 'middle', 'bottom'], p); break
      case 'confidence': oneOf(item, ['UNKNOWN'], p); break
      case 'borders': {
        const borders = record(item, p, [], sides)
        for (const [side, spec] of Object.entries(borders)) {
          const edge = [...p, side]
          const border = record(spec, edge, ['style'], ['widthPx', 'color'])
          oneOf(border.style, ['none', 'solid', 'dashed', 'dotted', 'double'], [...edge, 'style'])
          if (border.widthPx !== undefined) num(border.widthPx, [...edge, 'widthPx'], 0, 4096)
          if (border.color !== undefined) str(border.color, [...edge, 'color'], rgb)
        }
        break
      }
      default: str(item, p)
    }
  }
}

function readTable(value: Json | undefined, path: IssuePath): NeutralTable {
  const table = record(value, path, ['schemaVersion', 'rows', 'cols', 'cells', 'source'], ['rowHeights', 'colWidths'])
  v1(table.schemaVersion, [...path, 'schemaVersion'])
  const rows = num(table.rows, [...path, 'rows'], 1, Infinity, true)
  const cols = num(table.cols, [...path, 'cols'], 1, Infinity, true)
  const positions = rows * cols
  if (rows > tableLimits.rows || cols > tableLimits.cols || positions > tableLimits.positions) reject('LIMIT', path)
  const sourcePath = [...path, 'source']
  const source = record(table.source, sourcePath, ['kind', 'provenance', 'version', 'range'], ['engineId', 'mode'])
  const kind = oneOf(source.kind, ['EXCEL', ...modes], [...sourcePath, 'kind'])
  const range = readRange(source.range, [...sourcePath, 'range'])
  if (range.endRow - range.startRow + 1 !== rows || range.endCol - range.startCol + 1 !== cols) reject('TOPOLOGY', [...sourcePath, 'range'])
  str(source.version, [...sourcePath, 'version'], id)
  str(source.provenance, [...sourcePath, 'provenance'], /\S/)
  if (kind !== 'EXCEL') {
    oneOf(source.engineId, candidateIds, [...sourcePath, 'engineId'])
    oneOf(source.mode, [kind], [...sourcePath, 'mode'])
  } else if (source.engineId !== undefined || source.mode !== undefined) reject('INVALID', sourcePath)
  for (const [key, length] of [['rowHeights', rows], ['colWidths', cols]] as const) {
    if (table[key] === undefined) continue
    const dimensions = list(table[key], [...path, key])
    if (dimensions.length !== length) reject('TOPOLOGY', [...path, key])
    dimensions.forEach((dimension, i) => num(dimension, [...path, key, i], Number.MIN_VALUE))
  }
  const cells = list(table.cells, [...path, 'cells'])
  if (cells.length > positions) reject('TOPOLOGY', [...path, 'cells'])
  const occupied = new Uint8Array(positions)
  let covered = 0
  cells.forEach((value, index) => {
    const p = [...path, 'cells', index]
    const cell = record(value, p, ['row', 'col', 'rowSpan', 'colSpan', 'value'], ['style'])
    const row = num(cell.row, [...p, 'row'], 0, rows - 1, true)
    const col = num(cell.col, [...p, 'col'], 0, cols - 1, true)
    const rowSpan = num(cell.rowSpan, [...p, 'rowSpan'], 1, Infinity, true)
    const colSpan = num(cell.colSpan, [...p, 'colSpan'], 1, Infinity, true)
    if (rowSpan > rows - row || colSpan > cols - col) reject('TOPOLOGY', p)
    for (let y = row; y < row + rowSpan; y++) {
      for (let x = col; x < col + colSpan; x++) {
        const slot = y * cols + x
        if (occupied[slot]) reject('TOPOLOGY', p)
        occupied[slot] = 1
        covered++
      }
    }
    readValue(cell.value, [...p, 'value'])
    if (cell.style !== undefined) readStyle(cell.style, [...p, 'style'])
  })
  if (covered !== positions) reject('TOPOLOGY', [...path, 'cells', occupied.indexOf(0)])
  return value as unknown as NeutralTable
}
export const validateTable = (input: unknown) => checked(input, value => readTable(value, []))

export function validateTableTarget(input: unknown, currentRevision?: string) {
  return checked(input, value => {
    const fields = record(value, [], ['kind'], ['workbookId', 'sheetId', 'range', 'revision', 'table'])
    const kind = oneOf(fields.kind, ['copy', 'reference'], ['kind'])
    if (kind === 'copy') {
      const data = record(value, [], ['kind', 'table'])
      return { kind, table: readTable(data.table, ['table']) } as const
    }
    const data = record(value, [], ['kind', 'workbookId', 'sheetId', 'range', 'revision'])
    const revision = str(data.revision, ['revision'], id)
    if (currentRevision !== undefined && currentRevision !== revision) reject('STALE', ['revision'])
    return { kind, revision, range: readRange(data.range, ['range']), workbookId: str(data.workbookId, ['workbookId'], id), sheetId: str(data.sheetId, ['sheetId'], id) } as const
  })
}

export function readLoss(value: Json, path: IssuePath): Loss {
  const data = record(value, path, ['code', 'field', 'severity', 'action'], ['range', 'expected', 'actual'])
  str(data.code, [...path, 'code'], id)
  str(data.field, [...path, 'field'], /\S/)
  str(data.action, [...path, 'action'], /\S/)
  oneOf(data.severity, ['warning', 'critical'], [...path, 'severity'])
  if (data.range !== undefined) readRange(data.range, [...path, 'range'])
  return value as unknown as Loss
}

export function numericMatch(expected: number, actual: number) {
  return Number.isFinite(expected) && Number.isFinite(actual) &&
    Math.abs(expected - actual) <= Math.max(1e-9, Math.abs(expected) * 1e-9)
}
export const fontSizeMatches = (expected: number, actual: number) => Math.abs(expected - actual) <= 0.5
export const dimensionMatches = (expected: number, actual: number) => Math.abs(expected - actual) <= Math.max(2, Math.abs(expected) * 0.05)
