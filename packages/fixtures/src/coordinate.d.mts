import type { AnchorCell } from '@bm/contracts'
export const sizes: readonly (readonly [number, number])[]
export function coordinateCells(rows: number, cols: number): Generator<AnchorCell>
