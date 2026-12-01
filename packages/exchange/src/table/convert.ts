import { checked, failure, immutableJson, reject, success, validateTable } from '@bm/contracts'
import type { AnchorCell, Json, Loss, NeutralTable, Range, Result, TableTarget } from '@bm/contracts'
import { id, list, oneOf, record, str, v1 } from '../../../contracts/src/schema'
import { readRange } from '../../../contracts/src/table'

export type Direction = 'DOC_TO_SHEET' | 'SHEET_TO_DOC'
export type Feature = 'validation' | 'filter' | 'other'
export interface FeatureInventory {
  completeness: 'KNOWN' | 'UNKNOWN'
  entries: readonly { field: Feature; range: Range }[]
}
export interface CopyProjection extends Extract<TableTarget, { kind: 'copy' }> {
  losses: readonly Loss[]
}
export const immutable = <T>(value: T): T => immutableJson(value as unknown as Json) as unknown as T
export const dimensions = (range: Range) => ({
  rows: range.endRow - range.startRow + 1, cols: range.endCol - range.startCol + 1,
})
export const intersects = (a: Range, b: Range) => a.startRow <= b.endRow && b.startRow <= a.endRow &&
  a.startCol <= b.endCol && b.startCol <= a.endCol
export const contains = (outer: Range, inner: Range) => outer.startRow <= inner.startRow && outer.startCol <= inner.startCol &&
  outer.endRow >= inner.endRow && outer.endCol >= inner.endCol
const compareCells = (a: AnchorCell, b: AnchorCell) => a.row - b.row || a.col - b.col
const coord = (cell: AnchorCell, range: Range): Range => ({
  startRow: range.startRow + cell.row, startCol: range.startCol + cell.col,
  endRow: range.startRow + cell.row + cell.rowSpan - 1, endCol: range.startCol + cell.col + cell.colSpan - 1,
})

export function readInventory(input: Json | undefined): FeatureInventory {
  const fields = record(input, ['features'], ['completeness', 'entries'])
  const completeness = oneOf(fields.completeness, ['KNOWN', 'UNKNOWN'], ['features', 'completeness'])
  const entries = list(fields.entries, ['features', 'entries'])
  if (entries.length > 1000) reject('LIMIT', ['features', 'entries'])
  return {
    completeness,
    entries: entries.map((entry, index) => {
      const path = ['features', 'entries', index]
      const fields = record(entry, path, ['field', 'range'])
      return { field: oneOf(fields.field, ['validation', 'filter', 'other'], [...path, 'field']), range: readRange(fields.range, [...path, 'range']) }
    }),
  }
}

export function readSelection(input: Json | undefined, path: string[]) {
  const fields = record(input, path, ['modelId', 'range'])
  return { modelId: str(fields.modelId, [...path, 'modelId'], id), range: readRange(fields.range, [...path, 'range']) }
}

export function projectTable(input: unknown): Result<CopyProjection> {
  return checked(input, value => {
    const fields = record(value, [], ['schemaVersion', 'direction', 'table', 'selection', 'destination', 'features'])
    v1(fields.schemaVersion)
    const direction = oneOf(fields.direction, ['DOC_TO_SHEET', 'SHEET_TO_DOC'], ['direction'])
    const tableResult = validateTable(fields.table)
    if (!tableResult.ok) reject(tableResult.error.code, ['table', ...tableResult.error.path])
    const table = tableResult.value
    const selection = readRange(fields.selection, ['selection'])
    const destination = readRange(fields.destination, ['destination'])
    const features = readInventory(fields.features)
    const origin = table.source.range
    if (!contains(origin, selection)) reject('TOPOLOGY', ['selection'])
    if (features.entries.some(entry => !contains(origin, entry.range))) reject('TOPOLOGY', ['features'])
    const { rows, cols } = dimensions(selection)
    const size = dimensions(destination)
    if (size.rows !== rows || size.cols !== cols) reject('TOPOLOGY', ['destination'])

    const losses: Loss[] = []
    for (const { field, range } of features.entries) {
      if (intersects(range, selection)) losses.push({ code: 'FEATURE_OMITTED', field, range, severity: 'warning', action: 'omit-with-warning' })
    }
    if (features.completeness === 'UNKNOWN') losses.push({
      code: 'FEATURE_UNKNOWN', field: 'feature-inventory', range: selection, severity: 'warning', action: 'omit-with-warning',
    })
    const rowOffset = selection.startRow - origin.startRow
    const colOffset = selection.startCol - origin.startCol
    const cells: AnchorCell[] = []
    for (const cell of table.cells) {
      const range = coord(cell, origin)
      if (!intersects(range, selection)) continue
      if (!contains(selection, range)) reject('TOPOLOGY', ['selection', 'merge'])
      let value = cell.value
      if (value.kind === 'formula') {
        if (direction === 'DOC_TO_SHEET') reject('UNSAFE', ['table', 'formula'])
        losses.push({ code: 'FORMULA_CACHED', field: 'formula', range, severity: 'warning', action: 'copy-cached-value' })
        value = { ...value.cached, ...(value.displayText === undefined ? {} : { displayText: value.displayText }) }
      }
      cells.push({ ...cell, value, row: cell.row - rowOffset, col: cell.col - colOffset })
    }
    const compareField = (a: Loss, b: Loss) => a.field < b.field ? -1 : a.field > b.field ? 1 : 0
    losses.sort((a, b) => compareField(a, b) || a.range!.startRow - b.range!.startRow ||
      a.range!.startCol - b.range!.startCol || a.range!.endRow - b.range!.endRow || a.range!.endCol - b.range!.endCol)
    return immutable({
      kind: 'copy', losses,
      table: { ...table, rows, cols, cells: cells.sort(compareCells), source: { ...table.source, range: destination },
        ...(table.rowHeights && { rowHeights: table.rowHeights.slice(rowOffset, rowOffset + rows) }),
        ...(table.colWidths && { colWidths: table.colWidths.slice(colOffset, colOffset + cols) }),
      },
    })
  })
}

export function overlay(target: NeutralTable, projection: NeutralTable): Result<NeutralTable> {
  const origin = target.source.range
  const range = projection.source.range
  if (!contains(origin, range)) return failure('TOPOLOGY', ['target', 'range'])
  const cells: AnchorCell[] = []
  for (const cell of target.cells) {
    const extent = coord(cell, origin)
    if (!intersects(extent, range)) cells.push(cell)
    else if (!contains(range, extent)) return failure('TOPOLOGY', ['target', 'merge'])
  }
  const rowOffset = range.startRow - origin.startRow
  const colOffset = range.startCol - origin.startCol
  const applySizes = (base: readonly number[] | undefined, next: readonly number[] | undefined, offset: number, size: number) =>
    !next ? base : base ? [...base.slice(0, offset), ...next, ...base.slice(offset + next.length)] : next.length === size ? next : undefined
  const rowHeights = applySizes(target.rowHeights, projection.rowHeights, rowOffset, target.rows)
  const colWidths = applySizes(target.colWidths, projection.colWidths, colOffset, target.cols)
  for (const cell of projection.cells) cells.push({ ...cell, row: cell.row + rowOffset, col: cell.col + colOffset })
  return success(immutable({
    ...target, cells: cells.sort(compareCells), ...(rowHeights && { rowHeights }), ...(colWidths && { colWidths }),
  }))
}
