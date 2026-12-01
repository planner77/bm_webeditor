import { clipboardMimeTypes, tableLimits, validateClipboardMetadata, validateTable, checked, reject, failure } from '@bm/contracts'
import type { CellValue, ClipboardPayload, Loss, NeutralTable, Range, Result } from '@bm/contracts'

export const inputLimit = 16 * 1024 * 1024
export const outputLimit = 32 * 1024 * 1024
export const textLimit = 32767
export const byteLength = (value: string) => new TextEncoder().encode(value).length
const mimeTypes = new Set<string>(clipboardMimeTypes)

export function readPayload(input: unknown, budget = inputLimit): Result<ClipboardPayload> {
  // Bound strings before the generic JSON walk and never invoke accessors.
  if (input === null || typeof input !== 'object') return failure('INVALID')
  const content = Object.getOwnPropertyDescriptor(input, 'content')?.value
  if (content === null || typeof content !== 'object') return failure('INVALID', ['content'])
  let total = 0
  for (const mime of Reflect.ownKeys(content)) {
    if (typeof mime !== 'string' || !mimeTypes.has(mime)) return failure('UNSUPPORTED', ['content'])
    const property = Object.getOwnPropertyDescriptor(content, mime)
    if (typeof property?.value !== 'string') return failure('INVALID', ['content', mime])
    if (property.value.length > budget - total) return failure('LIMIT', ['content'])
    total += byteLength(property.value)
    if (total > budget) return failure('LIMIT', ['content'])
  }
  return checked(input, json => {
    const payload = json as unknown as ClipboardPayload
    if (Object.keys(payload).length !== 2 || !Object.hasOwn(payload, 'metadata') || !Object.hasOwn(payload, 'content')) reject('INVALID')
    const metadata = validateClipboardMetadata(payload.metadata)
    if (!metadata.ok) reject(metadata.error.code, metadata.error.path)
    if (metadata.value.permission !== 'granted') reject('BLOCKED', ['permission'])
    if (Object.keys(payload.content).length !== metadata.value.formats.length) reject('INVALID', ['formats'])
    for (const { mime, bytes } of metadata.value.formats) {
      const value = payload.content[mime]
      if (typeof value !== 'string' || bytes !== byteLength(value)) reject('INVALID', ['formats', mime])
    }
    if (!total) reject('INVALID', ['content'])
    return { metadata: metadata.value, content: { ...payload.content } }
  })
}

export const point = (row: number, col: number): Range => ({ startRow: row, startCol: col, endRow: row, endCol: col })
export const loss = (code: string, field: string, action: string, range?: Range): Loss => ({
  code, field, severity: 'warning', action, ...(range ? { range } : {}),
})

export function requireTable(table: unknown) {
  const validated = validateTable(table)
  if (!validated.ok) reject(validated.error.code, validated.error.path)
  return validated.value
}

export function dimensions(rows: number, cols: number) {
  if (rows > tableLimits.rows || cols > tableLimits.cols || rows * cols > tableLimits.positions) reject('LIMIT')
  if (!rows || !cols) reject('TOPOLOGY')
}

export function display(value: CellValue): string {
  if (value.displayText !== undefined) return value.displayText
  switch (value.kind) {
    case 'blank': return ''
    case 'text': return value.value
    case 'number': return String(value.value)
    case 'boolean': return value.value ? 'TRUE' : 'FALSE'
    case 'date': return value.originalText ?? value.iso ?? String(value.serial ?? '')
    case 'error': return { DIV_ZERO: '#DIV/0!', REF: '#REF!', CIRCULAR: '#CIRCULAR!', VALUE: '#VALUE!',
      NUM: '#NUM!', NA: '#N/A', NAME: '#NAME?', NULL: '#NULL!' }[value.code]
    case 'formula': return display(value.cached)
  }
}
export function checkText(text: string) {
  if (text.length > textLimit) reject('LIMIT', ['cell'])
  if (/\u0000|[\uD800-\uDFFF]/u.test(text)) reject('INVALID', ['cell'])
  return text
}
export function unknownText(value: string, provenance: string): CellValue {
  return { kind: 'text', value, displayText: value, typeConfidence: 'UNKNOWN', provenance }
}
export type TableContent = Pick<NeutralTable, 'rows' | 'cols' | 'cells' | 'rowHeights' | 'colWidths'>
