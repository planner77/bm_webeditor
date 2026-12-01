import { reject, tableLimits } from '@bm/contracts'
import type { AnchorCell, Loss } from '@bm/contracts'
import { checkText, dimensions, loss, point, textLimit, unknownText } from './common'

export interface Field { value: string; quoted: boolean }

export function readTsv(input: string) {
  const grid: Field[][] = []
  let row: Field[] = []
  let text = ''
  let quoted = false
  let state: 'start' | 'plain' | 'quote' | 'end' = 'start'
  let ended = false
  function field() {
    if (row.length >= tableLimits.cols) reject('LIMIT', ['columns'])
    row.push({ value: checkText(text), quoted })
    text = ''
    quoted = false
    state = 'start'
  }
  function record() {
    field()
    dimensions(grid.length + 1, row.length)
    if (grid[0] && grid[0].length !== row.length) reject('TOPOLOGY', ['rows', grid.length])
    grid.push(row)
    row = []
  }
  for (let index = 0; index < input.length; index++) {
    const char = input[index]
    ended = false
    if (state === 'quote') {
      if (char === '"') {
        if (input[index + 1] === '"') { text += '"'; index++ }
        else state = 'end'
      } else text += char
    } else if (char === '\t') field()
    else if (char === '\r' || char === '\n') {
      record()
      ended = true
      if (char === '\r' && input[index + 1] === '\n') index++
    } else if (state === 'start' && char === '"') {
      quoted = true
      state = 'quote'
    } else {
      if (state === 'end' || char === '"') reject('INVALID', ['quoting'])
      text += char
      state = 'plain'
    }
    if (text.length > textLimit) reject('LIMIT', ['cell'])
  }
  if (state === 'quote') reject('INVALID', ['quoting'])
  if (!ended) record()
  return grid
}

export function tsvTable(grid: Field[][], limits: Loss[]) {
  const cells: AnchorCell[] = []
  for (const [row, fields] of grid.entries()) for (const [col, { value, quoted }] of fields.entries()) {
    cells.push({ row, col, rowSpan: 1, colSpan: 1,
      value: !value && !quoted ? { kind: 'blank' } : quoted && !value ? { kind: 'text', value } : unknownText(value, 'TSV_DISPLAY') })
  }
  if (cells.some(cell => cell.value.kind === 'text' && cell.value.typeConfidence)) {
    limits.push(loss('TYPE_UNKNOWN', 'value.kind', 'Preserved TSV display as text'))
  }
  return { rows: grid.length, cols: grid[0].length, cells }
}

export function requireSameTsv(left: Field[][], right: Field[][]) {
  if (left.length !== right.length || left[0].length !== right[0].length ||
      left.some((row, y) => row.some((field, x) => field.value !== right[y][x].value ||
        !field.value && field.quoted !== right[y][x].quoted))) reject('INVALID', ['mime-conflict'])
}

export function compareGrid(cells: AnchorCell[], grid: Field[][], rows: number, cols: number, protectedCells: ReadonlySet<string>, readDisplay: (cell: AnchorCell) => string) {
  if (rows !== grid.length || cols !== grid[0].length) reject('TOPOLOGY', ['mime-conflict'])
  for (const cell of cells) {
    const { row, col, rowSpan, colSpan } = cell
    const plain = grid[row][col].value
    const normalize = (s: string) => s.replace(/\r\n?/g, '\n')
    const current = readDisplay(cell)
    const protectedText = "'" + current
    const protectedMatch = plain === protectedText && dangerousPrefix(current) && protectedCells.has(row + ':' + col)
    if (!protectedMatch && (normalize(current) !== normalize(plain) || !plain && grid[row][col].quoted && cell.value.kind === 'blank')) reject('INVALID', ['mime-conflict', row, col])
    if (!protectedMatch && plain !== current) {
      if (cell.value.kind === 'text' && cell.value.value === current) cell.value = { ...cell.value, value: plain, displayText: plain }
      else cell.value = { ...cell.value, displayText: plain }
    }
    for (let y = row; y < row + rowSpan; y++) for (let x = col; x < col + colSpan; x++) {
      if ((y !== row || x !== col) && (grid[y][x].value || grid[y][x].quoted)) reject('TOPOLOGY', ['covered-value', y, x])
    }
  }
}

export const dangerousPrefix = (text: string) => /^[\s\p{Cc}\p{Cf}]*[=+\-@＝＋－＠−]/u.test(text)
export function safeDisplay(text: string, numeric: boolean, losses: Loss[], row: number, col: number) {
  if (!dangerousPrefix(text) || numeric && /^-\d+(?:\.\d+)?(?:e[+-]?\d+)?$/i.test(text)) return text
  losses.push(loss('TEXT_PROTECTED', 'value.displayText', 'Prefixed a literal for spreadsheet paste', point(row, col)))
  return "'" + text
}
export function quoteTsv(text: string, explicitEmpty = false) {
  return /[\r\n\t"]/.test(text) || explicitEmpty && !text ? '"' + text.replaceAll('"', '""') + '"' : text
}
