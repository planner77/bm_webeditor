import type { JSONContent } from '@tiptap/core'
import type { AnchorCell, CellValue } from '@bm/contracts'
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

type SeedCell = Pick<AnchorCell, 'row' | 'col' | 'rowSpan' | 'colSpan'> & { value: CellValue }

export function display(value: CellValue): string {
  if (value.displayText !== undefined) return value.displayText
  if (value.kind === 'blank') return ''
  if (value.kind === 'date') return value.originalText ?? value.iso ?? String(value.serial ?? '')
  if (value.kind === 'formula') return display(value.cached)
  if (value.kind === 'error') return value.code === 'DIV_ZERO' ? '#DIV/0!' : value.code
  return String(value.value)
}

const paragraph = (text: string): JSONContent => ({
  type: 'paragraph', ...(text && { content: [{ type: 'text', text }] }),
})

function seedTable(rows: number, cells: Iterable<SeedCell>, headerRows = 0): JSONContent {
  const rowNodes: JSONContent[][] = Array.from({ length: rows }, () => [])
  for (const cell of cells) {
    rowNodes[cell.row].push({
      type: cell.row < headerRows ? 'tableHeader' : 'tableCell',
      attrs: { rowspan: cell.rowSpan, colspan: cell.colSpan, colwidth: null },
      content: [paragraph(display(cell.value))],
    })
  }
  return { type: 'doc', content: [{ type: 'table', content: rowNodes.map(content => ({ type: 'tableRow', content })) }] }
}

// Constructs the Web-side synthetic source. Browser paste and copy stay with ProseMirror.
export function fixtureContent(caseId: string, size: number): string | JSONContent {
  switch (caseId) {
    case 'F01-C01': return seedTable(f01.rows, f01.cells as SeedCell[])
    case 'F02-C01': return seedTable(f02.rows, f02.cells as SeedCell[], 2)
    case 'F03-C01': return seedTable(f03.rows, f03.cells as SeedCell[])
    case 'F04-C01': return seedTable(f04.rows, f04.cells as SeedCell[])
    case 'F05-C01': return seedTable(f05.rows, f05.cells as SeedCell[])
    case 'F06-C01':
      return f06.replaceAll(/<h([1-6]) id="([^"]+)">/g, '<h$1 id="$2" data-toc-id="$2">')
        .replace('src="image.png"', 'src="' + fixtureImage + '"')
    case 'F10-C01': {
      const [rows, cols] = documentSizes[size]
      return seedTable(rows, coordinateCells(rows, cols))
    }
    case 'F11-C01': return { type: 'doc', content: f11.literals.map(paragraph) }
    default: throw new TypeError('Unsupported DOC-A fixture')
  }
}
