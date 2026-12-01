import { reject, immutableJson } from '@bm/contracts'
import type { CellValue, ClipboardPayload, Json, Loss, NeutralTable } from '@bm/contracts'
import { byteLength, checkText, display, loss, outputLimit, point } from './common'
import { quoteTsv, safeDisplay } from './tsv'
import { writeStyle } from './style'

const escape = (text: string) => text.replace(/[&<>"'\r]/g, char =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '\r': '&#13;' })[char]!)
const px = (value: number) => value > 0 && value <= 4096 && !String(value).includes('e')

export function serializeTable(table: NeutralTable) {
  const losses: Loss[] = []
  const html: string[] = []
  const plain: string[] = []
  let totalBytes = 0
  const append = (target: string[], text: string) => {
    totalBytes += byteLength(text)
    if (totalBytes > outputLimit) reject('LIMIT', ['output'])
    target.push(text)
  }
  const write = (value: string) => append(html, value)
  const cells = [...table.cells].sort((a, b) => a.row - b.row || a.col - b.col)
  write('<table xmlns:x="urn:schemas-microsoft-com:office:excel">')
  if (table.colWidths?.every(px)) {
    write('<colgroup>')
    for (const width of table.colWidths) write(`<col style="width:${width}px">`)
    write('</colgroup>')
  } else if (table.colWidths) losses.push(loss('DIMENSION_NOT_EXPORTED', 'colWidths', 'Unsupported column sizes omitted'))
  const rowHeights = table.rowHeights?.every(px) ? table.rowHeights : undefined
  if (table.rowHeights && !rowHeights) losses.push(loss('DIMENSION_NOT_EXPORTED', 'rowHeights', 'Unsupported row sizes omitted'))
  write('<tbody>')
  let index = 0
  let hasMerges = false
  let hasTypes = false
  let hasStyles = Boolean(table.rowHeights || table.colWidths)
  for (let row = 0; row < table.rows; row++) {
    write(rowHeights ? `<tr style="height:${rowHeights[row]}px">` : '<tr>')
    const fields = Array<string>(table.cols).fill('')
    while (index < cells.length && cells[index].row === row) {
      const cell = cells[index++]
      const { col, rowSpan, colSpan, value, style } = cell
      const raw = checkText(display(value))
      const numeric = value.kind === 'formula' ? value.cached : value
      const safe = safeDisplay(raw, numeric.kind === 'number' && raw === String(numeric.value), losses, row, col)
      const snapshot: CellValue = value.kind === 'formula' ? { ...value.cached, displayText: raw } : { ...value, displayText: raw }
      if (value.kind === 'formula') losses.push(loss('FORMULA_NOT_EXPORTED', 'value.expression', 'Exported cached display', point(row, col)))
      const span = (rowSpan > 1 ? ` rowspan="${rowSpan}"` : '') + (colSpan > 1 ? ` colspan="${colSpan}"` : '')
      const excelText = snapshot.kind === 'text' ? ' x:str=""' : ''
      const protectedAttr = raw === safe ? '' : ' data-bm-protected="1"'
      const preparedStyle = style && writeStyle(style)
      const css = preparedStyle?.css ? ` style="${escape(preparedStyle.css)}"` : ''
      if (preparedStyle?.unknown) losses.push(loss('STYLE_NOT_EXPORTED', 'style', 'Part of the style cannot be emitted', point(row, col)))
      const marker = JSON.stringify(snapshot)
      if (marker.length > 196608) reject('LIMIT', ['metadata'])
      write(`<td${span}${css}${excelText}${protectedAttr} data-bm-value="${escape(marker)}">${escape(safe)}</td>`)
      fields[col] = quoteTsv(safe, snapshot.kind === 'text')
      hasMerges ||= Boolean(span)
      hasTypes ||= snapshot.kind !== 'text' && snapshot.kind !== 'blank' || snapshot.kind === 'text' && snapshot.typeConfidence === undefined
      hasStyles ||= Boolean(style)
    }
    write('</tr>')
    // A terminal CRLF distinguishes the last empty record from the previous row's terminator.
    append(plain, fields.join('\t') + '\r\n')
  }
  write('</tbody></table>')
  if (hasMerges) losses.push(loss('MERGE_LOSS', 'text/plain', 'Covered spreadsheet positions exported as blank'))
  if (hasTypes) losses.push(loss('TYPE_LOSS', 'text/plain', 'Typed values exported as display text'))
  if (hasStyles) losses.push(loss('STYLE_LOSS', 'text/plain', 'TSV has no formatting'))
  const content = { 'text/html': html.join(''), 'text/plain': plain.join('') } as const
  const payload: ClipboardPayload = {
    metadata: {
      source: table.source.kind, permission: 'granted',
      formats: (Object.keys(content) as (keyof typeof content)[]).map(mime => ({ mime, bytes: byteLength(content[mime]) })),
    },
    content,
  }
  return immutableJson({ payload, losses } as unknown as Json) as unknown as { payload: ClipboardPayload; losses: readonly Loss[] }
}
