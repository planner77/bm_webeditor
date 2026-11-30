export const sizes = [[50, 20], [500, 20], [1000, 30], [10000, 30]]
export function* coordinateCells(rows, cols) {
  if (!sizes.some(([y, x]) => y === rows && x === cols)) throw new RangeError('Unsupported fixture size')
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const value = (row + col) % 11 === 0 ? { kind: 'blank' } : { kind: 'number', value: row * 1000 + col }
      const cell = { row, col, rowSpan: 1, colSpan: 1, value }
      if ((row + col) % 7 === 0) cell.style = { color: '#172938', weight: 'bold' }
      yield cell
    }
  }
}
