import type { JSONContent } from '@tiptap/core'
import type { AnchorCell, CellStyle, CellValue, NeutralTable } from '@bm/contracts'
import { sizes, coordinateCells } from '../../../packages/fixtures/src/coordinate.mjs'
import f01 from '../../../packages/fixtures/data/v1/F01/input.json'
import f02 from '../../../packages/fixtures/data/v1/F02/input.json'
import f03 from '../../../packages/fixtures/data/v1/F03/input.json'
import f04 from '../../../packages/fixtures/data/v1/F04/input.json'
import f05 from '../../../packages/fixtures/data/v1/F05/input.json'
import f06 from '../../../packages/fixtures/data/v1/F06/input.html?raw'
import f11 from '../../../packages/fixtures/data/v1/F11/input.json'
import image from '../../../packages/fixtures/data/v1/F06/image.png?url&no-inline'

export const fixtureImage = new URL(image, location.origin).pathname
export const documentSizes = sizes.slice(0, 2)

export function display(value: CellValue): string {
  if (value.displayText !== undefined) return value.displayText
  if (value.kind === 'blank') return ''
  if (value.kind === 'date') return value.originalText ?? value.iso ?? String(value.serial ?? '')
  if (value.kind === 'formula') return display(value.cached)
  if (value.kind === 'error') return value.code === 'DIV_ZERO' ? '#DIV/0!' : value.code
  return String(value.value)
}

export function paragraph(text: string, style?: CellStyle): JSONContent {
  const marks: NonNullable<JSONContent['marks']> = []
  if (style?.fontFamily || style?.fontSizePt || style?.color) {
    marks.push({ type: 'textStyle', attrs: {
      fontFamily: style.fontFamily ?? null, fontSize: style.fontSizePt ? style.fontSizePt + 'pt' : null,
      color: style.color ?? null,
    } })
  }
  if (style?.weight === 'bold') marks.push({ type: 'bold' })
  if (style?.italic) marks.push({ type: 'italic' })
  if (style?.underline) marks.push({ type: 'underline' })
  if (style?.strike) marks.push({ type: 'strike' })
  return {
    type: 'paragraph', ...(style?.align && { attrs: { textAlign: style.align } }),
    ...(text && { content: [{ type: 'text', text, ...(marks.length && { marks }) }] }),
  }
}

function seedTable(rows: number, cells: Iterable<AnchorCell>, headerRows = 0, columnWidths?: readonly number[]): JSONContent {
  const rowNodes: JSONContent[][] = Array.from({ length: rows }, () => [])
  for (const cell of cells) {
    rowNodes[cell.row].push({
      type: cell.row < headerRows ? 'tableHeader' : 'tableCell',
      attrs: { rowspan: cell.rowSpan, colspan: cell.colSpan,
        colwidth: columnWidths?.slice(cell.col, cell.col + cell.colSpan) ?? null },
      content: [paragraph(display(cell.value), cell.style)],
    })
  }
  return { type: 'doc', content: [{ type: 'table', content: rowNodes.map(content => ({ type: 'tableRow', content })) }] }
}

// Constructs the Web-side synthetic source. Browser paste and copy stay with ProseMirror.
export function fixtureContent(caseId: string, size: number): string | JSONContent {
  switch (caseId) {
    case 'F01-C01': return seedTable(f01.rows, f01.cells as AnchorCell[])
    case 'F02-C01': return seedTable(f02.rows, f02.cells as AnchorCell[], 2)
    case 'F03-C01': return seedTable(f03.rows, f03.cells as AnchorCell[], 0, f03.colWidths)
    case 'F04-C01': return seedTable(f04.rows, f04.cells as AnchorCell[])
    case 'F05-C01': return seedTable(f05.rows, f05.cells as AnchorCell[])
    case 'F06-C01':
      return f06.replaceAll(/<h([1-6]) id="([^"]+)">/g, '<h$1 id="$2" data-toc-id="$2">')
        .replace('src="image.png"', 'src="' + fixtureImage + '"')
    case 'F10-C01': {
      const [rows, cols] = documentSizes[size]
      return seedTable(rows, coordinateCells(rows, cols))
    }
    case 'F11-C01': return { type: 'doc', content: f11.literals.map(text => paragraph(text)) }
    default: throw new TypeError('Unsupported DOC-A fixture')
  }
}

export function fixtureNeutralTable(caseId: string, size: number): NeutralTable | undefined {
  const make = (data: Pick<NeutralTable, 'rows' | 'cols' | 'cells' | 'rowHeights' | 'colWidths'>): NeutralTable => ({
    ...data, schemaVersion: 1,
    source: { kind: 'EXCEL', version: 'fixture-v1', provenance: 'SYNTHETIC',
      range: { startRow: 0, startCol: 0, endRow: data.rows - 1, endCol: data.cols - 1 } },
  })
  switch (caseId) {
    case 'F01-C01': return make({ rows: f01.rows, cols: f01.cols, cells: f01.cells as AnchorCell[] })
    case 'F02-C01': return make({ rows: f02.rows, cols: f02.cols, cells: f02.cells as AnchorCell[] })
    case 'F03-C01': return make({ rows: f03.rows, cols: f03.cols, cells: f03.cells as AnchorCell[],
      rowHeights: f03.rowHeights, colWidths: f03.colWidths })
    case 'F04-C01': return make({ rows: f04.rows, cols: f04.cols, cells: f04.cells as AnchorCell[] })
    case 'F05-C01': return make({ rows: f05.rows, cols: f05.cols, cells: f05.cells as AnchorCell[] })
    case 'F10-C01': {
      const [rows, cols] = documentSizes[size]
      return make({ rows, cols, cells: [...coordinateCells(rows, cols)] })
    }
  }
}
