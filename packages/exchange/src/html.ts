import { defaultTreeAdapter, parse } from 'parse5'
import type { DefaultTreeAdapterTypes as Tree } from 'parse5'
import { decodeHTML } from 'entities'
import { reject, tableLimits, validateCellValue } from '@bm/contracts'
import type { AnchorCell, CellValue, Loss, Scalar } from '@bm/contracts'
import { checkText, dimensions, loss, point, textLimit, unknownText } from './common'
import { cellStyle, compileStyles, cssLength, exactNumber, readStylesheet, styleDeclarations } from './style'

const sections = new Set(['thead', 'tbody', 'tfoot'])
const formatting = new Set(['b', 'strong', 'i', 'em', 'u', 's', 'span', 'br'])
const wrappers = new Set(['html', 'head', 'body', 'div', 'center'])
const elements = new Set([...sections, ...formatting, ...wrappers, 'table', 'colgroup', 'col', 'tr', 'td', 'th', 'meta', 'style'])
const admittedAttrs = new Set(['class', 'style', 'colspan', 'rowspan', 'span', 'width', 'height', 'align', 'valign',
  'charset', 'content', 'http-equiv', 'name', 'lang', 'dir', 'xmlns', 'xmlns:x', 'xmlns:o',
  'x:num', 'x:str', 'x:bool', 'x:err', 'x:fmla', 'data-bm-value', 'data-bm-dates', 'data-bm-protected'])
const unsafeContent = /(?:\[if|(?:script|macro|vbscript|worksheet)\s*>|<!\[endif)/i
const attr = (node: Tree.Element) => Object.fromEntries(node.attrs.map(({ name, value }) => [name, value]))
const isElement = defaultTreeAdapter.isElementNode
const isText = defaultTreeAdapter.isTextNode

function checkAttributes(tag: string, attributes: Tree.Element['attrs']) {
  if (attributes.length > 32) reject('LIMIT', ['attributes'])
  for (const { name, value, namespace } of attributes) {
    if (namespace || !admittedAttrs.has(name)) reject('UNSAFE', ['attribute'])
    if (value.length > (name === 'data-bm-value' ? 196608 : 8192)) reject('LIMIT', ['attributes'])
    if (name === 'http-equiv' && !/^content-type$/i.test(value)) reject('UNSAFE', ['meta'])
    if (name.startsWith('xmlns') && !/^(?:https?:\/\/www\.w3\.org\/1999\/xhtml|urn:schemas-microsoft-com:office:(?:excel|office))$/.test(value)) {
      reject('UNSAFE', ['namespace'])
    }
    if (name === 'style') styleDeclarations(tag, { style: value }, new Map())
    if ((['rowspan', 'colspan', 'data-bm-value', 'data-bm-protected'].includes(name) || name.startsWith('x:')) &&
        tag !== 'td' && tag !== 'th') reject('INVALID', ['attribute'])
  }
}
function parseInert(input: string) {
  let nodes = 0
  let depth = 0
  let tables = 0
  let rows = 0
  let anchors = 0
  const count = () => { if (++nodes > 600000) reject('LIMIT', ['nodes']) }
  return parse(input, {
    sourceCodeLocationInfo: true,
    onParseError(error) {
      if (error.code === 'missing-doctype') return
      if (error.code === 'control-character-reference' && /(?:&#0*13|&#x0*d);$/i.test(input.slice(Math.max(0, error.endOffset - 32), error.endOffset))) return
      reject('INVALID', ['html', error.code])
    },
    treeAdapter: {
      ...defaultTreeAdapter,
      createElement(tag, ns, attributes) {
        count()
        if (!elements.has(tag) || ns !== 'http://www.w3.org/1999/xhtml') reject('UNSAFE', ['element'])
        if (tag === 'table' && ++tables > 1) reject('TOPOLOGY', ['table'])
        if (tag === 'tr' && ++rows > tableLimits.rows || (tag === 'td' || tag === 'th') && ++anchors > tableLimits.positions) {
          reject('LIMIT', ['table'])
        }
        checkAttributes(tag, attributes)
        return defaultTreeAdapter.createElement(tag, ns, attributes)
      },
      adoptAttributes(node, attributes) {
        checkAttributes(node.tagName, attributes)
        defaultTreeAdapter.adoptAttributes(node, attributes)
      },
      createCommentNode(value) {
        count()
        if (unsafeContent.test(value)) reject('UNSAFE', ['comment'])
        return defaultTreeAdapter.createCommentNode(value)
      },
      insertText(parent, text) {
        const previous = parent.childNodes.at(-1)
        if (!previous || !isText(previous)) count()
        defaultTreeAdapter.insertText(parent, text)
      },
      insertTextBefore(parent, text, ref) {
        count()
        defaultTreeAdapter.insertTextBefore(parent, text, ref)
      },
      onItemPush() { if (++depth > 32) reject('LIMIT', ['depth']) },
      onItemPop() { depth-- },
    },
  })
}

function children(node: Tree.ParentNode, permit: (child: Tree.Element) => boolean) {
  const result: Tree.Element[] = []
  for (const child of node.childNodes) {
    if (isElement(child)) {
      if (!permit(child)) reject('TOPOLOGY', ['element-order'])
      result.push(child)
    } else if (isText(child) && child.value.trim()) reject('TOPOLOGY', ['stray-text'])
  }
  return result
}

function span(value: string | undefined, maximum: number) {
  if (value === undefined) return 1
  if (!/^[1-9]\d{0,4}$/.test(value)) reject('TOPOLOGY', ['span'])
  const n = Number(value)
  if (n > maximum) reject('LIMIT', ['span'])
  return n
}

function cellText(node: Tree.Element, original: string) {
  const tags = new Set<string>()
  let partial = false
  let result = ''
  function walk(parent: Tree.Element) {
    for (const child of parent.childNodes) {
      if (isText(child)) {
        const loc = child.sourceCodeLocation
        if (!loc) reject('INVALID', ['text-location'])
        const raw = original.slice(loc.startOffset, loc.endOffset)
        if (decodeHTML(raw.replace(/\r\n?/g, '\n')) !== child.value) reject('INVALID', ['html-text'])
        result += decodeHTML(raw)
        if (result.length > textLimit) reject('LIMIT', ['cell'])
      } else if (isElement(child)) {
        if (!formatting.has(child.tagName)) reject('TOPOLOGY', ['cell-content'])
        tags.add(child.tagName)
        if (child.tagName === 'br') result += '\n'
        else {
          if (child.attrs.length || parent.childNodes.length !== 1) partial = true
          walk(child)
        }
      }
    }
  }
  walk(node)
  return { text: checkText(result), tags: partial ? new Set<string>() : tags, partial }
}

const codes = { '#DIV/0!': 'DIV_ZERO', '#REF!': 'REF', '#CIRCULAR!': 'CIRCULAR', '#VALUE!': 'VALUE',
  '#NUM!': 'NUM', '#N/A': 'NA', '#NAME?': 'NAME', '#NULL!': 'NULL' } as const
function rawValue(attrs: Record<string, string>, text: string, dates: string | undefined, losses: Loss[], row: number, col: number): CellValue {
  const types = ['x:num', 'x:str', 'x:bool', 'x:err'].filter(name => Object.hasOwn(attrs, name))
  const companionText = types.length === 1 && types[0] === 'x:str' && attrs['x:str'] === ''
  if (types.length > 1 || attrs['data-bm-value'] !== undefined && (types.length && !companionText || attrs['x:fmla'] !== undefined)) reject('INVALID', ['type'])
  if (attrs['data-bm-value'] !== undefined) {
    let parsed: unknown
    try { parsed = JSON.parse(attrs['data-bm-value']) } catch { reject('INVALID', ['type']) }
    const valid = validateCellValue(parsed)
    if (!valid.ok) reject(valid.error.code, ['type'])
    if (companionText && valid.value.kind !== 'text') reject('INVALID', ['type'])
    if (attrs['data-bm-protected'] !== undefined && (attrs['data-bm-protected'] !== '1' || !text.startsWith("'"))) reject('INVALID', ['protection'])
    const actual = attrs['data-bm-protected'] === '1' ? text.slice(1) : text
    if (valid.value.displayText !== actual || valid.value.kind === 'blank' && actual !== '') reject('INVALID', ['display'])
    return valid.value
  }
  if (attrs['data-bm-protected'] !== undefined) reject('INVALID', ['protection'])
  let value: Scalar | undefined
  if (types[0] === 'x:str') {
    if (attrs['x:str'] && attrs['x:str'] !== text) reject('INVALID', ['display'])
    value = { kind: 'text', value: text }
  } else if (types[0] === 'x:num') {
    const numeric = exactNumber(attrs['x:num'] || text)
    if (numeric === undefined) losses.push(loss('TYPE_PRECISION', 'value', 'Preserved numeric display as text', point(row, col)))
    else if (dates) {
      if (dates !== '1900' && dates !== '1904' && dates !== 'UNKNOWN') reject('INVALID', ['date-system'])
      value = { kind: 'date', serial: numeric, dateSystem: dates === '1900' && Math.floor(numeric) === 60 ? 'UNKNOWN' : dates, originalText: text }
      if (value.dateSystem === 'UNKNOWN') losses.push(loss('DATE_UNKNOWN', 'value.dateSystem', 'Preserved serial and display', point(row, col)))
    } else value = { kind: 'number', value: numeric }
  } else if (types[0] === 'x:bool') {
    if (!/^[01]$/.test(attrs['x:bool'])) reject('INVALID', ['boolean'])
    value = { kind: 'boolean', value: attrs['x:bool'] === '1' }
  } else if (types[0] === 'x:err') {
    const code = codes[(attrs['x:err'] || text) as keyof typeof codes]
    if (!code) reject('INVALID', ['error-value'])
    value = { kind: 'error', code }
  }
  if (attrs['x:fmla'] !== undefined) {
    if (!value) reject('UNSAFE', ['formula-cache'])
    const formula = validateCellValue({ kind: 'formula', expression: attrs['x:fmla'], cached: value, displayText: text })
    if (!formula.ok) reject(formula.error.code, ['formula'])
    return formula.value
  }
  if (value) return { ...value, displayText: text }
  return text ? unknownText(text, 'HTML_DISPLAY') : { kind: 'blank' }
}

export function readHtml(input: string, losses: Loss[]) {
  const tree = parseInert(input)
  const sheets: ReturnType<typeof readStylesheet>['rules'] = []
  const tables: Tree.Element[] = []
  let unsupported = false
  function locate(parent: Tree.ParentNode) {
    for (const node of children(parent, child => wrappers.has(child.tagName) || ['table', 'style', 'meta'].includes(child.tagName))) {
      if (node.tagName === 'table') tables.push(node)
      else if (node.tagName === 'style') {
        const parsed = readStylesheet(node.childNodes.map(child => isText(child) ? child.value : '').join(''))
        sheets.push(...parsed.rules)
        if (sheets.length > 1024) reject('LIMIT', ['stylesheet'])
        unsupported ||= parsed.unknown
      } else if (node.tagName !== 'meta') {
        const attrs = attr(node)
        unsupported ||= Boolean(attrs.style || attrs.class || attrs.dir)
        locate(node)
      }
    }
  }
  locate(tree)
  if (tables.length !== 1) reject('TOPOLOGY', ['table'])
  const table = tables[0]
  const attrs = attr(table)
  const dates = attrs['data-bm-dates']
  if (dates !== undefined && !['1900', '1904', 'UNKNOWN'].includes(dates)) reject('INVALID', ['date-system'])
  const rules = compileStyles(sheets)
  const rows: { node: Tree.Element; groupEnd: number }[] = []
  const protectedCells = new Set<string>()
  const colSizes: (number | undefined)[] = []
  for (const group of children(table, node => sections.has(node.tagName) || node.tagName === 'colgroup')) {
    if (sections.has(group.tagName)) {
      const groupRows = children(group, node => node.tagName === 'tr')
      const groupEnd = rows.length + groupRows.length
      rows.push(...groupRows.map(node => ({ node, groupEnd })))
    } else {
      const cols = children(group, node => node.tagName === 'col')
      if (!cols.length) {
        const spanCount = span(attr(group).span, tableLimits.cols)
        if (colSizes.length + spanCount > tableLimits.cols) reject('LIMIT', ['columns'])
        for (let index = 0; index < spanCount; index++) colSizes.push(undefined)
      }
      for (const node of cols) {
        const attributes = attr(node)
        const mapped = styleDeclarations('col', attributes, rules)
        const width = cssLength(mapped.result.get('width') ?? (attributes.width ? attributes.width + 'px' : undefined), 'px')
        unsupported ||= mapped.unknown || [...mapped.result.keys()].some(key => key !== 'width')
        const spanCount = span(attributes.span, tableLimits.cols)
        if (colSizes.length + spanCount > tableLimits.cols) reject('LIMIT', ['columns'])
        for (let index = 0; index < spanCount; index++) colSizes.push(width)
      }
    }
  }
  if (!rows.length) reject('TOPOLOGY', ['rows'])
  const occupied = Array.from({ length: rows.length }, () => new Uint8Array(tableLimits.cols))
  const cells: AnchorCell[] = []
  const rowSizes: (number | undefined)[] = []
  let width = 0
  let total = 0
  let unknownType = false
  let ambiguousBlank = false
  let unknownStyle = false
  for (const [row, { node: rowNode, groupEnd }] of rows.entries()) {
    const attributes = attr(rowNode)
    const mapped = styleDeclarations('tr', attributes, rules)
    rowSizes.push(cssLength(mapped.result.get('height') ?? (attributes.height ? attributes.height + 'px' : undefined), 'px'))
    unsupported ||= mapped.unknown || [...mapped.result.keys()].some(key => key !== 'height')
    let col = 0
    for (const node of children(rowNode, item => item.tagName === 'td' || item.tagName === 'th')) {
      while (col < tableLimits.cols && occupied[row][col]) col++
      const attrs = attr(node)
      const rowSpan = span(attrs.rowspan, tableLimits.rows)
      const colSpan = span(attrs.colspan, tableLimits.cols)
      if (row + rowSpan > groupEnd || col + colSpan > tableLimits.cols) reject('TOPOLOGY', ['span', row, col])
      total += rowSpan * colSpan
      if (total > tableLimits.positions) reject('LIMIT', ['positions'])
      for (let y = row; y < row + rowSpan; y++) for (let x = col; x < col + colSpan; x++) {
        if (occupied[y][x]) reject('TOPOLOGY', ['overlap', y, x])
        occupied[y][x] = 1
      }
      const { text, tags, partial } = cellText(node, input)
      const mapped = styleDeclarations(node.tagName, attrs, rules)
      if (attrs.align && !mapped.result.has('text-align')) mapped.result.set('text-align', attrs.align)
      if (attrs.valign && !mapped.result.has('vertical-align')) mapped.result.set('vertical-align', attrs.valign)
      const style = cellStyle(mapped.result, mapped.unknown || partial, tags)
      unknownStyle ||= style?.confidence === 'UNKNOWN'
      const value = rawValue(attrs, text, dates, losses, row, col)
      if (attrs['data-bm-protected'] === '1') protectedCells.add(row + ':' + col)
      unknownType ||= value.kind === 'text' && value.typeConfidence === 'UNKNOWN'
      ambiguousBlank ||= value.kind === 'blank' && !Object.hasOwn(attrs, 'data-bm-value')
      cells.push({ row, col, rowSpan, colSpan, value, ...(style && { style }) })
      col += colSpan
      width = Math.max(width, col)
    }
  }
  dimensions(rows.length, width)
  if (total !== rows.length * width || colSizes.length && colSizes.length !== width) reject('TOPOLOGY', ['coverage'])
  const complete = (values: (number | undefined)[]): values is number[] => values.length > 0 && values.every(value => value !== undefined && value > 0)
  if (unknownType) losses.push(loss('TYPE_UNKNOWN', 'value.kind', 'Preserved HTML display as text'))
  if (ambiguousBlank) losses.push(loss('BLANK_UNKNOWN', 'value.kind', 'Empty HTML cell may have originated as empty text'))
  if (unknownStyle || unsupported || attrs.style || attrs.class) losses.push(loss('STYLE_UNKNOWN', 'style', 'Preserved allowlisted properties'))
  if (colSizes.some(value => value !== undefined) && !complete(colSizes) || rowSizes.some(value => value !== undefined) && !complete(rowSizes)) {
    losses.push(loss('DIMENSION_UNKNOWN', 'dimensions', 'Partial dimension vector omitted'))
  }
  return { protectedCells, content: { rows: rows.length, cols: width, cells,
    ...(complete(rowSizes) && { rowHeights: rowSizes }), ...(complete(colSizes) && { colWidths: colSizes }) } }
}
