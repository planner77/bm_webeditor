import { describe, expect, it } from 'vitest'
import { validateTable, validateCellValue, validateInertTableMarkup, numericMatch } from '@bm/contracts'
import type { AnchorCell, CellValue } from '@bm/contracts'
import { fixtureCases, rubric } from '@bm/fixtures'
import { coordinateCells, sizes } from '../../../packages/fixtures/src/coordinate.mjs'
import f01 from '../../../packages/fixtures/data/v1/F01/input.json'
import o01 from '../../../packages/fixtures/data/v1/F01/expected.json'
import f02 from '../../../packages/fixtures/data/v1/F02/input.json'
import o02 from '../../../packages/fixtures/data/v1/F02/expected.json'
import f03 from '../../../packages/fixtures/data/v1/F03/input.json'
import o03 from '../../../packages/fixtures/data/v1/F03/expected.json'
import f04 from '../../../packages/fixtures/data/v1/F04/input.json'
import o04 from '../../../packages/fixtures/data/v1/F04/expected.json'
import f05 from '../../../packages/fixtures/data/v1/F05/input.json'
import o05 from '../../../packages/fixtures/data/v1/F05/expected.json'
import raw05 from '../../../packages/fixtures/data/v1/F05/input.html?raw'
import f06 from '../../../packages/fixtures/data/v1/F06/input.json'
import o06 from '../../../packages/fixtures/data/v1/F06/expected.json'
import f07 from '../../../packages/fixtures/data/v1/F07/input.json'
import o07 from '../../../packages/fixtures/data/v1/F07/expected.json'
import f08 from '../../../packages/fixtures/data/v1/F08/input.json'
import o08 from '../../../packages/fixtures/data/v1/F08/expected.json'
import f09 from '../../../packages/fixtures/data/v1/F09/input.json'
import o09 from '../../../packages/fixtures/data/v1/F09/expected.json'
import o10 from '../../../packages/fixtures/data/v1/F10/expected.json'
import f12 from '../../../packages/fixtures/data/v1/F12/input.json'
import o12 from '../../../packages/fixtures/data/v1/F12/expected.json'

const address = (row: number, col: number) => String.fromCharCode(65 + col) + (row + 1)
function values(cell: CellValue) {
  switch (cell.kind) {
    case 'blank': return null
    case 'date': return cell.iso ?? cell.originalText
    case 'error': return cell.displayText ?? cell.code
    case 'formula': return cell.expression
    default: return cell.value
  }
}

describe('I4-V03 independent fixture evaluation', () => {
  it('matches F01 25 positions, cell type and actual blank/empty separation', () => {
    const result = validateTable(f01)
    if (!result.ok) throw new Error(result.error.code)
    const { cells, rows, cols } = result.value
    expect(cells).toHaveLength(o01.positions)
    expect([rows, cols]).toEqual(o01.dimensions)
    for (const { row, col, value } of cells) {
      expect(value.kind).toBe(o01.types[row].split(' ')[col])
      expect(values(value)).toEqual(o01.values[row][col])
    }
  })
  it('matches F02 topology and split/undo state with an independent point lookup', () => {
    const result = validateTable(f02)
    if (!result.ok) throw new Error(result.error.code)
    const { cells, rows, cols } = result.value
    expect(cells).toHaveLength(o02.anchors)
    const covered: string[] = []
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const anchor = cells.find(cell => cell.row <= y && cell.row + cell.rowSpan > y &&
          cell.col <= x && cell.col + cell.colSpan > x)!
        const start = address(anchor.row, anchor.col)
        expect(start).toBe(o02.topology[y].split(' ')[x])
        expect(values(anchor.value)).toBe(o02.anchorValues[start as keyof typeof o02.anchorValues])
        if (y !== anchor.row || x !== anchor.col) covered.push(address(y, x))
      }
    }
    expect(covered.sort()).toEqual([...o02.split.blanks].sort())
    expect(o02.anchors + covered.length).toBe(o02.split.anchors)
    expect(o02.undo.anchors).toBe(o02.restore.anchors)
    expect(o02.redo.anchors).toBe(o02.split.anchors)
  })
  it('matches F03 attributes and F04 display value, datatype and date-system oracles', () => {
    const styled = validateTable(f03)
    const typed = validateTable(f04)
    if (!styled.ok || !typed.ok) throw new Error('Fixture validation')
    const style = styled.value.cells[0].style!
    const refs = o03.styleAttributes
    expect({
      'font-family': style.fontFamily, 'font-size': style.fontSizePt, 'font-weight': style.weight,
      italic: style.italic, underline: style.underline, strike: style.strike, 'font-color': style.color, fill: style.fill,
      'border-top': style.borders?.top?.style, 'border-right': style.borders?.right?.style,
      'border-bottom': style.borders?.bottom?.style, 'border-left': style.borders?.left?.style,
      align: style.align, 'vertical-align': style.verticalAlign, wrap: style.wrap,
      'number-format': [style.numberFormat, styled.value.cells[1].style?.numberFormat],
      'row-height': styled.value.rowHeights, 'col-width': styled.value.colWidths,
    }).toEqual(refs)
    expect(styled.value.cells.map(({ value }) => values(value))).toEqual(o03.values)
    expect(styled.value.cells.map(({ value }) => value.kind)).toEqual(o03.types)
    expect(styled.value.cells[2].style?.confidence).toBe('UNKNOWN')
    for (const { row, col, value } of typed.value.cells) {
      expect(values(value)).toBe(o04.values[row][col])
      expect(value.kind).toBe(o04.types[row].split(' ')[col])
      const addr = address(row, col)
      if (value.kind === 'date') expect([value.dateSystem, value.serial]).toEqual(o04.serials[addr as keyof typeof o04.serials])
      if (value.displayText !== undefined) expect(value.displayText).toBe(o04.display[addr as keyof typeof o04.display])
    }
  })
  it('matches F05 original Unicode, tab, ampersand and newlines on an inert path', () => {
    const input = validateTable(f05)
    if (!input.ok) throw new Error(input.error.code)
    expect(input.value.cells.map(cell => values(cell.value))).toEqual(o05.values.flat())
    expect(input.value.cells.map(cell => cell.value.kind)).toEqual(o05.types)
    expect(validateInertTableMarkup(raw05).ok).toBe(true)
  })
  it('derives F06 heading order/hierarchy from independent outline expectations', () => {
    const parentList = (blocks: typeof f06.blocks) => {
      const output: Record<string, string | null> = {}
      for (const [i, block] of blocks.entries()) {
        output[block.id] = blocks.slice(0, i).findLast(parent => parent.heading < block.heading)?.id ?? null
      }
      return output
    }
    expect(f06.blocks.map(block => [block.heading, block.text])).toEqual(o06.headings)
    expect(parentList(f06.blocks)).toEqual(o06.parents)
    const [move, alter] = f06.edits
    const block = f06.blocks.find(item => item.id === move.move)!
    const updated = f06.blocks.filter(item => item.id !== block.id).map(item =>
      item.id === alter.id ? { id: item.id, text: alter.text!, heading: alter.heading! } : item)
    updated.splice(updated.findIndex(item => item.id === move.before), 0, block)
    expect(updated.map(item => item.id)).toEqual(o06.updated)
    expect(parentList(updated)).toEqual(o06.updatedParents)
    expect(f06.paragraph).toBe(o06.paragraph)
    expect(f06.formats).toEqual(o06.formats)
  })
  it('crosschecks F07 and F08 calculations and expected errors using independent arithmetic', () => {
    const cached = { kind: 'number', value: 0 }
    const inputs = Object.values(f07.cells).filter(value => typeof value === 'string')
    const workbook = Object.values(f08.sheets.Summary)
    for (const expression of [...inputs, ...workbook]) expect(validateCellValue({ kind: 'formula', expression, cached }).ok, expression).toBe(true)
    const calculate = (middle: number) => {
      const a = f07.cells.A1
      const c = f07.cells.A3
      return { B1: a + middle + c, B2: (a + middle + c) / 3, B3: Math.min(a, middle, c), B4: Math.max(a, middle, c),
        B5: 3, B6: a > 0 ? 1 : 0, B7: 124 / 100, B8: (a + middle) * c / 2 - 1 }
    }
    expect(calculate(f07.cells.A2)).toEqual(o07.calculated)
    const changed = calculate(f07.change.A2)
    for (const [key, expected] of Object.entries(o07.afterChange)) expect(numericMatch(expected, changed[key as keyof typeof changed])).toBe(true)
    expect(o07.fill).toBe('=B2+$A$1+B$1+$A2')
    expect(f08.sheets.Data.A1 * 2).toBe(o08.initial.A1)
    expect(f08.change.value * 2).toBe(o08.afterChange.A1)
    expect([o08.initial.A2, o08.initial.A3, o08.initial.A4, o08.initial.A5]).toEqual(['DIV_ZERO', 'REF', 'CIRCULAR', 'CIRCULAR'])
  })
  it('independently checks F09 tie order, filter, validation and visible styles', () => {
    const ordered = [...f09.rows].sort((a, b) => a.value - b.value || a.id.localeCompare(b.id))
    const [lower, upper] = f09.operations.validationRange
    expect(ordered.map(row => row.id)).toEqual(o09.order)
    expect(ordered.filter(row => row.value >= 2).map(row => row.id)).toEqual(o09.visible)
    expect(f09.operations.valuesToCheck.filter(value => lower <= value && value <= upper)).toEqual(o09.accepted)
    expect(f09.operations.valuesToCheck.filter(value => value < lower || value > upper)).toEqual(o09.rejected)
    expect(ordered.filter(row => row.value >= 3).map(row => row.id)).toEqual(o09.highlighted)
    expect(f09.operations.freeze).toEqual(o09.freeze)
    expect(f09.operations.fill).toEqual(o09.filled)
  })
  it('validates full F10 occupancy at the maximum size and fixed independent samples', { timeout: 20000 }, () => {
    for (const [i, [rows, cols]] of sizes.entries()) {
      const cells: AnchorCell[] = [...coordinateCells(rows, cols)]
      expect(cells).toHaveLength(o10.positions[i])
      expect(cells[0].value).toEqual(o10.first)
      expect(cells[1].value).toEqual(o10.second)
      expect(values(cells.at(-1)!.value)).toBe(o10.finalValues[i])
      const result = validateTable({
        schemaVersion: 1, rows, cols, cells,
        source: { kind: 'EXCEL', provenance: 'F10', version: '1',
          range: { startRow: 0, startCol: 0, endRow: rows - 1, endCol: cols - 1 } },
      })
      expect(result.ok).toBe(true)
    }
  })
  it('checks F12 copy vs live state and requires explicit conversion loss', () => {
    const first = f12.revisions.r1
    const second = f12.revisions.r2
    expect([first.A1, first.B1.cached]).toEqual(o12.copyR1)
    expect([second.A1, second.B1.cached]).toEqual(o12.liveR2)
    expect(o12.restoreR1).toEqual(o12.copyR1)
    expect(o12.losses.map(loss => loss.field)).toEqual(f12.lostFeatures)
    expect(o12.cancelUnchanged && o12.previewUnchanged).toBe(true)
  })
  it('links all required cases and criteria without duplicate IDs', () => {
    expect(fixtureCases).toHaveLength(12)
    expect(new Set(fixtureCases.map(entry => entry.caseId)).size).toBe(12)
    expect(new Set(fixtureCases.flatMap(entry => entry.requirementIds)).size).toBeGreaterThanOrEqual(12)
    for (const group of rubric.groups) for (const unit of group.units) {
      const entry = fixtureCases.find(entry => entry.caseId === unit.caseId)!
      expect(entry.criteriaIds, unit.unitId).toContain(group.criterion)
      expect(entry.domains, unit.unitId).toContain(group.domain)
      expect(entry.directions, unit.unitId).toContain(group.direction)
      expect(entry.attributes, unit.unitId).toContain(unit.attributeId)
    }
  })
})

it('I4-V01/V03 rejects fixture schema drift, unknown version and unsafe paths', async () => {
  const { validateFixtureManifest } = await import('@bm/contracts')
  const { default: manifest } = await import('../../../packages/fixtures/data/v1/manifest.json')
  expect(validateFixtureManifest(manifest).ok).toBe(true)
  expect(validateFixtureManifest({ ...manifest, schemaVersion: 2 })).toMatchObject({ error: { code: 'VERSION' } })
  expect(validateFixtureManifest({ ...manifest, cases: manifest.cases.slice(1) })).toMatchObject({ error: { code: 'INVALID', path: ['cases'] } })
  expect(validateFixtureManifest({ ...manifest, files: { '../file.json': '1'.repeat(64) } })).toMatchObject({ error: { code: 'UNSAFE' } })
})
