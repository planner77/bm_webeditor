import { Extension } from '@tiptap/core'
import type { JSONContent } from '@tiptap/core'
import type { Node, Schema } from '@tiptap/pm/model'
import { Plugin } from '@tiptap/pm/state'
import { TableMap } from '@tiptap/pm/tables'
import { failure, success, validateCellValue, validateTable } from '@bm/contracts'
import type { AnchorCell, CellStyle, CellValue, Loss, NeutralTable, Range, Result } from '@bm/contracts'
import { projectTable } from '@bm/exchange/table'
import { display, paragraph } from '../fixture-input'

const sides = ['top', 'right', 'bottom', 'left'] as const
const exportableMarks = new Set(['textStyle', 'bold', 'italic', 'underline', 'strike'])
const color = /^#[\da-f]{6}$/i
const font = /^[\p{L}\p{N} ._-]{1,80}$/u
const dimension = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n) && n > 0 && n <= 4096
const cellNode = (node: Node) => ['cell', 'header_cell'].includes(node.type.spec.tableRole ?? '')
const visibleText = (cell: Node) => cell.textBetween(0, cell.content.size, '\n', '\n')
const point = (row: number, col: number, rowSpan = 1, colSpan = 1): Range =>
  ({ startRow: row, startCol: col, endRow: row + rowSpan - 1, endCol: col + colSpan - 1 })

type CellPresentation = Pick<CellStyle, 'fill' | 'borders' | 'verticalAlign' | 'wrap' | 'numberFormat'>
const provenance = ['SYNTHETIC', 'USER_DECLARED', 'OBSERVED', 'neutral-table'] as const
type CellOrigin = { value: CellValue; rowSpan: number; colSpan: number; provenance: typeof provenance[number] }

function cellPresentation(style: CellStyle) {
  const { fill, borders, verticalAlign, wrap, numberFormat } = style
  return { ...(fill && { fill }), ...(borders && { borders }), ...(verticalAlign && { verticalAlign }),
    ...(wrap !== undefined && { wrap }), ...(numberFormat !== undefined && { numberFormat }) }
}
function legalFormat(style: CellStyle) {
  return (!style.fontFamily || font.test(style.fontFamily)) &&
    (style.numberFormat === undefined || style.numberFormat.length <= 255 && !/[\u0000-\u001f]/.test(style.numberFormat))
}
function css(attrs: Record<string, unknown>) {
  const style = attrs.presentation as CellPresentation | null
  if (!style) return {}
  const properties: string[] = []
  if (style.fill && color.test(style.fill)) properties.push('background-color:' + style.fill)
  if (style.verticalAlign && ['top', 'middle', 'bottom'].includes(style.verticalAlign)) {
    properties.push('vertical-align:' + style.verticalAlign)
  }
  if (style.wrap === false) properties.push('white-space:pre', 'overflow-wrap:normal')
  for (const side of sides) {
    const border = style.borders?.[side]
    if (!border || !['none', 'solid', 'dashed', 'dotted', 'double'].includes(border.style)) continue
    properties.push('border-' + side + ':' + (dimension(border.widthPx) ? border.widthPx : 0) + 'px ' +
      border.style + ' ' + (border.color && color.test(border.color) ? border.color : 'currentColor'))
  }
  return properties.length ? { style: properties.join(';') } : {}
}

function coherent(cell: Node, origin: CellOrigin) {
  return origin.rowSpan === cell.attrs.rowspan && origin.colSpan === cell.attrs.colspan &&
    visibleText(cell) === display(origin.value)
}

export const TableMetadata = Extension.create({
  name: 'verifiedTableMetadata',
  addGlobalAttributes() {
    return [
      { types: ['tableCell', 'tableHeader'], attributes: {
        origin: { default: null, rendered: false, parseHTML: () => null },
        presentation: { default: null, parseHTML: () => null, renderHTML: css },
      } },
      { types: ['tableRow'], attributes: {
        heightPx: { default: null, parseHTML: () => null,
          renderHTML: attrs => dimension(attrs.heightPx) ? { 'data-row-height': '', style: 'height:' + attrs.heightPx + 'px' } : {} },
      } },
    ]
  },
  addProseMirrorPlugins() {
    return [new Plugin({
      appendTransaction(transactions, _old, next) {
        if (!transactions.some(tr => tr.docChanged)) return null
        const clean = next.tr
        next.doc.descendants((node, pos) => {
          if (cellNode(node) && node.attrs.origin && !coherent(node, node.attrs.origin)) {
            const presentation = node.attrs.presentation as CellPresentation | null
            const remaining = { ...presentation }
            delete remaining.numberFormat
            clean.setNodeMarkup(pos, undefined, { ...node.attrs, origin: null,
              presentation: Object.keys(remaining).length ? remaining : null })
          }
        })
        return clean.docChanged ? clean : null
      },
    })]
  },
})

export function materialize(schema: Schema, input: NeutralTable, headerRows = 0) {
  const checked = validateTable(input)
  if (!checked.ok) return checked
  let sourceTable = checked.value
  const losses: Loss[] = []
  if (sourceTable.cells.some(cell => cell.value.kind === 'formula')) {
    if (sourceTable.source.kind !== 'EXCEL') return failure('UNSAFE', ['formula'])
    const range = sourceTable.source.range
    const copied = projectTable({ schemaVersion: 1, direction: 'SHEET_TO_DOC', table: sourceTable,
      selection: range, destination: range,
      features: { completeness: 'UNKNOWN', entries: [] } })
    if (!copied.ok) return copied
    sourceTable = copied.value.table
    losses.push(...copied.value.losses)
  }
  const { cells, rows, rowHeights, colWidths, source } = sourceTable
  if ([...(rowHeights ?? []), ...(colWidths ?? [])].some(n => !dimension(n))) return failure('LIMIT', ['dimensions'])
  if (cells.some(cell => cell.style && !legalFormat(cell.style))) return failure('UNSAFE', ['style'])
  const sourceEvidence = provenance.find(item => item === source.provenance) ?? 'neutral-table'
  const rowNodes: JSONContent[][] = Array.from({ length: rows }, () => [])
  for (const cell of [...cells].sort((a, b) => a.row - b.row || a.col - b.col)) {
    const { value } = cell
    if (cell.style?.confidence === 'UNKNOWN') losses.push({
      code: 'STYLE_UNKNOWN', field: 'style', severity: 'warning', action: 'preserve-known-style',
      range: point(cell.row + source.range.startRow, cell.col + source.range.startCol, cell.rowSpan, cell.colSpan),
    })
    const text = display(value)
    if (text.length > 32767) return failure('LIMIT', ['cell'])
    if (/[\u0000\uD800-\uDFFF]/u.test(text)) return failure('INVALID', ['cell'])
    const style = cell.style && cellPresentation(cell.style)
    rowNodes[cell.row].push({
      type: cell.row < headerRows ? 'tableHeader' : 'tableCell',
      attrs: {
        rowspan: cell.rowSpan, colspan: cell.colSpan,
        colwidth: colWidths?.slice(cell.col, cell.col + cell.colSpan).map(Math.round) ?? null,
        origin: { value, rowSpan: cell.rowSpan, colSpan: cell.colSpan, provenance: sourceEvidence } satisfies CellOrigin,
        presentation: style && Object.keys(style).length ? style : null,
      },
      content: [paragraph(text, cell.style)],
    })
  }
  try {
    const table = schema.nodeFromJSON({ type: 'table', content: rowNodes.map((content, i) =>
      ({ type: 'tableRow', attrs: { heightPx: rowHeights?.[i] ?? null }, content })) })
    table.check()
    if (TableMap.get(table).problems?.length) return failure('TOPOLOGY')
    return success({ table, losses })
  } catch { return failure('INVALID') }
}

function actualStyle(cell: Node) {
  const children: Node[] = []
  cell.descendants(node => { if (node.isText) children.push(node) })
  const all = (name: string) => children.length > 0 && children.every(node => node.marks.some(mark => mark.type.name === name))
  const uniform = (key: string) => {
    const values = children.map(node => node.marks.find(mark => mark.type.name === 'textStyle')?.attrs[key] ?? null)
    return values.every(value => value === values[0]) ? values[0] : null
  }
  const family = uniform('fontFamily')
  const size = /^([\d.]+)pt$/.exec(uniform('fontSize') ?? '')
  const foreground = uniform('color')
  const align = cell.firstChild?.attrs.textAlign
  const style: CellStyle = { ...cell.attrs.presentation,
    ...(typeof family === 'string' && font.test(family) && { fontFamily: family }),
    ...(size && Number(size[1]) > 0 && { fontSizePt: Number(size[1]) }),
    ...(typeof foreground === 'string' && color.test(foreground) && { color: foreground }),
    ...(all('bold') && { weight: 'bold' }), ...(all('italic') && { italic: true }),
    ...(all('strike') && { strike: true }), ...(all('underline') && { underline: true }), ...(align && { align }),
  }
  return Object.keys(style).length ? style : undefined
}

export function observeTable(table: Node, version: string, selection?: Range): Result<{ table: NeutralTable; losses: Loss[] }> {
  const map = TableMap.get(table)
  if (map.problems?.length) return failure('TOPOLOGY')
  const range = selection ?? point(0, 0, map.height, map.width)
  const { startRow, startCol, endRow, endCol } = range
  if (![startRow, startCol, endRow, endCol].every(Number.isInteger) ||
      startRow < 0 || startCol < 0 || startRow > endRow || startCol > endCol ||
      endRow >= map.height || endCol >= map.width) return failure('TOPOLOGY', ['selection'])
  const rows = endRow - startRow + 1
  const cols = endCol - startCol + 1
  const rect = { top: startRow, left: startCol, bottom: endRow + 1, right: endCol + 1 }
  const cells: AnchorCell[] = []
  const losses: Loss[] = []
  const widths = Array<number | undefined>(cols).fill(undefined)
  const heights = Array.from({ length: rows }, (_, row) => table.child(startRow + row).attrs.heightPx as number | null)
  // A rectangle can intersect a merged cell anchored outside it. Scan all occupied slots.
  const offsets = new Set<number>()
  for (let row = rect.top; row < rect.bottom; row++) {
    for (let col = rect.left; col < rect.right; col++) offsets.add(map.map[row * map.width + col])
  }
  for (const offset of offsets) {
    const { top, left, bottom, right } = map.findCell(offset)
    if (top < rect.top || left < rect.left || bottom > rect.bottom || right > rect.right) return failure('TOPOLOGY', ['selection', 'merge'])
    const cell = table.nodeAt(offset)!
    const row = top - startRow
    const col = left - startCol
    const origin = cell.attrs.origin as CellOrigin | null
    const current = visibleText(cell)
    const value: CellValue = origin && coherent(cell, origin) ? origin.value :
      { kind: 'text', value: current, typeConfidence: 'UNKNOWN', provenance: 'edited-document-text' }
    const style = actualStyle(cell)
    if (cell.type.spec.tableRole === 'header_cell') losses.push({
      code: 'HEADER_NOT_EXPORTED', field: 'cell.header', severity: 'warning', action: 'export-as-cell', range: point(top, left, bottom - top, right - left),
    })
    if (cell.childCount !== 1 || cell.firstChild?.type.name !== 'paragraph' ||
        cell.firstChild.children.some(node => !node.isText || !node.sameMarkup(cell.firstChild!.firstChild!) ||
          node.marks.some(mark => !exportableMarks.has(mark.type.name)))) losses.push({
      code: 'RICH_CELL_FLATTENED', field: 'cell.content', severity: 'warning', action: 'export-display-text', range: point(top, left, bottom - top, right - left),
    })
    cells.push({ row, col, rowSpan: bottom - top, colSpan: right - left, value, ...(style && { style }) })
    if (cell.attrs.colwidth) {
      cell.attrs.colwidth.forEach((width: number, i: number) => { if (dimension(width)) widths[col + i] = width })
    }
  }
  const allWidths = widths.every(dimension)
  const allHeights = heights.every(dimension)
  if (!allWidths && widths.some(dimension)) losses.push({ code: 'DIMENSION_NOT_EXPORTED', field: 'colWidths', severity: 'warning', action: 'omit-partial-vector' })
  if (!allHeights && heights.some(dimension)) losses.push({ code: 'DIMENSION_NOT_EXPORTED', field: 'rowHeights', severity: 'warning', action: 'omit-partial-vector' })
  const checked = validateTable({
    schemaVersion: 1, rows, cols, cells,
    ...(allWidths && { colWidths: widths }), ...(allHeights && { rowHeights: heights }),
    source: { kind: 'EXTENDED', engineId: 'DOC-A', mode: 'EXTENDED', version, provenance: 'document-selection', range },
  })
  return checked.ok ? success({ table: checked.value, losses }) : checked
}

export function validExtendedNode(doc: Node) {
  let valid = true
  doc.descendants(node => {
    if (node.type.spec.tableRole === 'row' && node.attrs.heightPx !== null && !dimension(node.attrs.heightPx)) valid = false
    if (!cellNode(node)) return valid
    const { origin, presentation } = node.attrs
    if (origin !== null) {
      if (!origin || typeof origin !== 'object' || Object.keys(origin).length !== 4 || !provenance.includes(origin.provenance) ||
          !validateCellValue(origin.value).ok || origin.value.kind === 'formula' || !coherent(node, origin)) valid = false
    }
    if (presentation !== null && (!presentation || typeof presentation !== 'object' ||
        Object.keys(presentation).some(key => !['fill', 'borders', 'verticalAlign', 'wrap', 'numberFormat'].includes(key)))) valid = false
    if (valid && presentation !== null) {
      const probe = validateTable({ schemaVersion: 1, rows: 1, cols: 1,
        cells: [{ row: 0, col: 0, rowSpan: 1, colSpan: 1, value: { kind: 'blank' }, style: presentation }],
        source: { kind: 'EXCEL', provenance: 'snapshot', version: '1', range: point(0, 0) },
      })
      if (!probe.ok || presentation && !legalFormat(presentation)) valid = false
    }
    return valid
  })
  return valid
}

export function cellRange(table: Node, anchor: number, head: number): Range {
  const { top, left, bottom, right } = TableMap.get(table).rectBetween(anchor, head)
  return point(top, left, bottom - top, right - left)
}
