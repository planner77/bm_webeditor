import { DOMParser, DOMSerializer } from '@tiptap/pm/model'
import type { Node, Schema } from '@tiptap/pm/model'
import { safeLink, safeStyle } from '../clipboard-boundary'
import { fixtureImage } from '../fixture-input'

const tags = new Set(('H1 H2 H3 H4 H5 H6 P BR HR BLOCKQUOTE B STRONG I EM U S DEL STRIKE MARK SPAN PRE CODE ' +
  'OL UL LI A IMG DIV TABLE THEAD TBODY TFOOT COLGROUP COL TR TD TH').split(' '))
const styleProperties = new Set(('color background-color font font-family font-size text-align vertical-align ' +
  'width min-width height white-space overflow-wrap border-top border-right border-bottom border-left').split(' '))
const styleTags = /^(?:H[1-6]|P|SPAN|MARK|TABLE|COL|TR|TD|TH)$/
const anchor = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/
const dimension = /^\d{1,5}$/

function validStyle(element: Element, value: string) {
  return styleTags.test(element.tagName) && safeStyle(value) &&
    value.split(';').every(part => !part.trim() || (/^\s*([a-z-]+)\s*:\s*[\w #.,()%'"-]+\s*$/i.test(part) &&
      styleProperties.has(part.slice(0, part.indexOf(':')).trim().toLowerCase())))
}

function validAttribute(element: Element, name: string, value: string) {
  const tag = element.tagName
  if (name === 'style') return validStyle(element, value)
  if (name === 'id') return /^(?:H[1-6]|P)$/.test(tag) && anchor.test(value)
  if (name === 'data-toc-id') return /^H[1-6]$/.test(tag) && value === element.id && anchor.test(value)
  if (name === 'href') return tag === 'A' && safeLink(value)
  if (name === 'src') return tag === 'IMG' && value === fixtureImage
  if (name === 'alt') return tag === 'IMG'
  if (name === 'title') return tag === 'A' || tag === 'IMG'
  if (name === 'width' || name === 'height') return tag === 'IMG' && dimension.test(value) && Number(value) <= 4096
  if (name === 'class') return tag === 'DIV' && value === 'tableWrapper' || tag === 'CODE' && /^language-[\w+-]{1,80}$/.test(value)
  if (name === 'start') return tag === 'OL' && /^[1-9]\d{0,6}$/.test(value)
  if (name === 'data-row-height') return tag === 'TR' && value === ''
  if (name === 'data-color') return tag === 'MARK' && /^#[\da-f]{3,8}$/i.test(value)
  if (name === 'rowspan' || name === 'colspan') return /^(?:TD|TH)$/.test(tag) && /^[1-9]\d{0,4}$/.test(value)
  if (name === 'colwidth' || name === 'data-colwidth') {
    return /^(?:TD|TH)$/.test(tag) && /^\d{1,5}(?:,\d{1,5}){0,255}$/.test(value)
  }
  return false
}

export function checkedHtml(raw: string) {
  const template = document.createElement('template')
  template.innerHTML = raw
  const ids = new Set<string>()
  let count = 0
  for (const element of template.content.querySelectorAll('*')) {
    if (++count > 300000 || element.namespaceURI !== 'http://www.w3.org/1999/xhtml' ||
        !tags.has(element.tagName) || [...element.attributes].some(attr => !validAttribute(element, attr.name, attr.value)) ||
        element.tagName === 'IMG' && element.getAttribute('src') !== fixtureImage) throw new Error('HTML_POLICY')
    if (element.id && ids.has(element.id)) throw new Error('HTML_POLICY')
    if (element.id) ids.add(element.id)
    let depth = 0
    for (let parent = element.parentElement; parent; parent = parent.parentElement) {
      if (++depth > 64) throw new Error('LIMIT')
    }
    // A fragment ID on a heading is also its Tiptap TOC anchor.
    if (/^H[1-6]$/.test(element.tagName) && element.id) element.setAttribute('data-toc-id', element.id)
  }
  return template.content
}

export function parseHtml(raw: string, schema: Schema) {
  return DOMParser.fromSchema(schema).parse(checkedHtml(raw))
}

export function blockHtml(node: Node) {
  const container = document.createElement('div')
  container.append(DOMSerializer.fromSchema(node.type.schema).serializeNode(node))
  return container.innerHTML
}
