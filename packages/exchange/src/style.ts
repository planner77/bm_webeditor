import { reject } from '@bm/contracts'
import type { Border, CellStyle } from '@bm/contracts'

const sides = ['top', 'right', 'bottom', 'left'] as const
type Declarations = Map<string, string>
type Rule = { tag: string; className: string; declarations: Declarations }

function unsafeCss(text: string) {
  return /[\\<>\u0000-\u0008\u000b\u000e-\u001f]|\/\*|@(?:import|font-face|namespace)\b|(?:url|expression|var|image-set|image)\s*\(|(?:javascript|vbscript|data|file|https?)\s*:|(?:^|[;{])\s*(?:behavior|-moz-binding)\s*:/i.test(text)
}

export function declarations(text: string) {
  if (text.length > 8192) reject('LIMIT', ['style'])
  if (unsafeCss(text)) reject('UNSAFE', ['style'])
  const result: Declarations = new Map()
  let unknown = false
  const segments: string[] = []
  let start = 0
  let quote = ''
  for (let at = 0; at < text.length; at++) {
    const char = text[at]
    if (quote) { if (char === quote) quote = '' }
    else if (char === '"' || char === "'") quote = char
    else if (char === ';') {
      if (segments.length >= 128) reject('LIMIT', ['style'])
      segments.push(text.slice(start, at))
      start = at + 1
    }
  }
  if (quote) reject('INVALID', ['style'])
  segments.push(text.slice(start))
  for (const segment of segments) {
    if (!segment.trim()) continue
    const match = /^\s*([a-z-]+)\s*:\s*(.*?)\s*$/is.exec(segment)
    if (!match || !match[2]) { unknown = true; continue }
    const [, key, value] = match
    if (/^(?:display|visibility|opacity|content-visibility|clip|clip-path|filter|position|mso-hide)$/i.test(key)) reject('UNSAFE', ['style'])
    if (/!|[{}]/.test(value)) { unknown = true; continue }
    const property = key.toLowerCase()
    if (property === 'border') for (const side of sides) result.set('border-' + side, value)
    else result.set(property === 'background' ? 'background-color' : property, value)
  }
  return { result, unknown }
}

export function readStylesheet(text: string) {
  if (text.length > 65536) reject('LIMIT', ['stylesheet'])
  const source = text.trim().replace(/^<!--|-->$/g, '')
  if (unsafeCss(source)) reject('UNSAFE', ['stylesheet'])
  const rules: Rule[] = []
  let unknown = false
  let start = 0
  while (start < source.length) {
    const open = source.indexOf('{', start)
    if (open === -1) { unknown ||= Boolean(source.slice(start).trim()); break }
    const close = source.indexOf('}', open + 1)
    if (close === -1 || source.slice(open + 1, close).includes('{')) reject('INVALID', ['stylesheet'])
    const selector = /^(td|th|tr|col)?(?:\.([\w-]{1,64}))?$/.exec(source.slice(start, open).trim())
    const parsed = declarations(source.slice(open + 1, close))
    start = close + 1
    if (!selector || !selector[1] && !selector[2]) { unknown = true; continue }
    unknown ||= parsed.unknown
    rules.push({ tag: selector[1] ?? '', className: selector[2] ?? '', declarations: parsed.result })
    if (rules.length > 1024) reject('LIMIT', ['stylesheet'])
  }
  return { rules, unknown }
}

type StyleIndex = Map<string, { rule: Rule; order: number }[]>
export function compileStyles(rules: Rule[]): StyleIndex {
  const index: StyleIndex = new Map()
  for (const [order, rule] of rules.entries()) {
    const key = rule.tag + '.' + rule.className
    const list = index.get(key) ?? []
    list.push({ rule, order })
    if (list.length > 64) reject('LIMIT', ['stylesheet'])
    index.set(key, list)
  }
  return index
}

export function styleDeclarations(tag: string, attributes: Record<string, string>, rules: StyleIndex) {
  const matched = new Map<string, { value: string; rank: number; order: number }>()
  const names = new Set((attributes.class ?? '').trim().split(/\s+/).filter(Boolean))
  if (names.size > 16) reject('LIMIT', ['classes'])
  const keys = [tag + '.', ...[...names].flatMap(name => ['.' + name, tag + '.' + name])]
  let matchedClass = false
  let total = 0
  for (const key of keys) for (const { rule, order } of rules.get(key) ?? []) {
    if (++total > 64) reject('LIMIT', ['stylesheet'])
    matchedClass ||= Boolean(rule.className)
    const rank = (rule.className ? 10 : 0) + (rule.tag ? 1 : 0)
    for (const [key, value] of rule.declarations) {
      const previous = matched.get(key)
      if (!previous || previous.rank < rank || previous.rank === rank && previous.order < order) matched.set(key, { value, rank, order })
    }
  }
  const inline = declarations(attributes.style ?? '')
  const result = new Map([...matched].map(([key, item]) => [key, item.value]))
  for (const [key, value] of inline.result) result.set(key, value)
  return { result, unknown: inline.unknown || names.size > 0 && !matchedClass }
}

export function cssLength(value: string | undefined, unit: 'pt' | 'px') {
  const match = /^(\d+(?:\.\d+)?|\.\d+)(px|pt)$/i.exec(value ?? '')
  if (!match) return undefined
  const converted = Number(match[1]) * (match[2].toLowerCase() === unit ? 1 : unit === 'px' ? 4 / 3 : 3 / 4)
  return converted <= 4096 ? converted : undefined
}
const rgb = (value: string) => /^#[\da-f]{6}$/i.test(value) ? value.toUpperCase() : undefined
const literal = (value: string) => /^(['"])[^'"]*\1$/.test(value) ? value.slice(1, -1) : value
export const safeFont = (value: string) => /^[\p{L}\p{N}][\p{L}\p{N} _-]{0,79}$/u.test(value)
export const safeFormat = (value: string) => /^[a-z\d @.,%#?+:/_()\-]{1,100}$/i.test(value)

function readBorder(value: string): Border | undefined {
  const parts = value.trim().toLowerCase().split(/\s+/)
  const styles = ['none', 'solid', 'dashed', 'dotted', 'double'] as const
  const style = styles.find(key => parts.includes(key))
  const width = parts.find(part => cssLength(part, 'px') !== undefined)
  const color = parts.find(part => rgb(part) !== undefined)
  if (!style || parts.length !== 1 + Number(Boolean(width)) + Number(Boolean(color))) return undefined
  return { style, ...(width ? { widthPx: cssLength(width, 'px') } : {}), ...(color ? { color: rgb(color) } : {}) }
}

export function cellStyle(raw: Declarations, inheritedUnknown: boolean, inlineTags: ReadonlySet<string>) {
  const style: CellStyle = {}
  let unknown = inheritedUnknown
  for (const [key, original] of raw) {
    const value = original.toLowerCase()
    let applied = true
    if (key === 'font-family' && safeFont(literal(original))) style.fontFamily = literal(original)
    else if (key === 'font-size' && (cssLength(value, 'pt') ?? 0) >= 0.1) style.fontSizePt = cssLength(value, 'pt')
    else if (key === 'font-weight' && /^(?:normal|bold|400|700)$/.test(value)) style.weight = /bold|700/.test(value) ? 'bold' : 'normal'
    else if (key === 'font-style' && /^(?:normal|italic)$/.test(value)) style.italic = value === 'italic'
    else if (key === 'text-decoration' && /^(?:none|underline(?: line-through)?|line-through(?: underline)?)$/.test(value)) {
      style.underline = value.includes('underline')
      style.strike = value.includes('line-through')
    } else if (key === 'color' && rgb(value)) style.color = rgb(value)
    else if (['background', 'background-color'].includes(key) && rgb(value)) style.fill = rgb(value)
    else if (key === 'text-align' && /^(?:left|center|right|justify)$/.test(value)) style.align = value as CellStyle['align']
    else if (key === 'vertical-align' && /^(?:top|middle|bottom)$/.test(value)) style.verticalAlign = value as CellStyle['verticalAlign']
    else if (key === 'white-space' && /^(?:normal|nowrap|pre|pre-wrap)$/.test(value)) style.wrap = value === 'normal' || value === 'pre-wrap'
    else if (key === 'mso-number-format' && safeFormat(literal(original))) style.numberFormat = literal(original)
    else if (key === 'mso-wrap-text' && /^(?:yes|no)$/.test(value)) style.wrap = value === 'yes'
    else if (key === 'border' || sides.some(side => key === 'border-' + side)) {
      const border = readBorder(value)
      if (border) {
        style.borders ??= {}
        for (const side of sides) if (key === 'border' || key === 'border-' + side) style.borders[side] = border
      } else applied = false
    } else applied = false
    unknown ||= !applied
  }
  if (inlineTags.has('b') || inlineTags.has('strong')) style.weight = 'bold'
  if (inlineTags.has('i') || inlineTags.has('em')) style.italic = true
  if (inlineTags.has('u')) style.underline = true
  if (inlineTags.has('s')) style.strike = true
  if (unknown) style.confidence = 'UNKNOWN'
  return Object.keys(style).length ? style : undefined
}

export function writeStyle(style: CellStyle) {
  const declarations: string[] = []
  let unknown = style.confidence === 'UNKNOWN'
  const add = (name: string, value: string | undefined) => {
    if (value !== undefined) declarations.push(name + ':' + value)
  }
  if (style.fontFamily !== undefined) {
    if (safeFont(style.fontFamily)) add('font-family', '"' + style.fontFamily + '"')
    else unknown = true
  }
  if (style.fontSizePt !== undefined) add('font-size', style.fontSizePt + 'pt')
  add('font-weight', style.weight)
  if (style.italic !== undefined) add('font-style', style.italic ? 'italic' : 'normal')
  if (style.underline !== undefined || style.strike !== undefined) {
    add('text-decoration', [style.underline && 'underline', style.strike && 'line-through'].filter(Boolean).join(' ') || 'none')
    unknown ||= style.underline === undefined || style.strike === undefined
  }
  add('color', style.color)
  add('background-color', style.fill)
  add('text-align', style.align)
  add('vertical-align', style.verticalAlign)
  if (style.wrap !== undefined) add('white-space', style.wrap ? 'pre-wrap' : 'nowrap')
  if (style.numberFormat !== undefined) {
    if (safeFormat(style.numberFormat)) add('mso-number-format', '"' + style.numberFormat + '"')
    else unknown = true
  }
  for (const side of sides) {
    const border = style.borders?.[side]
    if (border) add('border-' + side, [border.widthPx === undefined ? undefined : border.widthPx + 'px',
      border.style, border.color].filter(part => part !== undefined).join(' '))
  }
  return { css: declarations.join(';'), unknown }
}

export function exactNumber(input: string) {
  if (!/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)(?:e[+-]?\d{1,3})?$/i.test(input)) return undefined
  const [digits] = input.toLowerCase().split('e')
  const parsed = Number(input)
  if (!Number.isFinite(parsed) || digits.replace(/[^\d]/g, '').replace(/^0+|0+$/g, '').length > 15 ||
      !Number.isSafeInteger(parsed) && Number.isInteger(parsed) || parsed === 0 && /[1-9]/.test(digits)) return undefined
  return Object.is(parsed, -0) ? 0 : parsed
}
