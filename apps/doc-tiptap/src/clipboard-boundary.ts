import type { EditorView } from '@tiptap/pm/view'
import { fixtureImage } from './fixture-input'

const clipboardBytes = 2 * 1024 * 1024
const allowedElements = new Set(('HTML HEAD BODY META TITLE TABLE CAPTION COLGROUP COL THEAD TBODY TFOOT TR TH TD ' +
  'H1 H2 H3 H4 H5 H6 P DIV SPAN BR B STRONG I EM S STRIKE DEL U INS SUB SUP MARK FONT UL OL LI BLOCKQUOTE PRE CODE HR A IMG').split(' '))
const allowedAttrs = new Set(('id class lang dir style width height title alt size color face colspan rowspan colwidth ' +
  'data-colwidth data-toc-id data-pm-slice border cellpadding cellspacing align valign bgcolor start nowrap').split(' '))

export function safeLink(href: string) {
  return /^#[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(href)
}
export function safeStyle(value: string) {
  return value.length <= 4096 && !/[\\<>]|\/\*|(?:url|image-set|expression|var)\s*\(|@\s*import/i.test(value)
}
function numericLiteral(value: string) {
  return /^[+-](?:\d+(?:[.,]\d+)*|[.,]\d+)(?:e[+-]?\d+)?%?$/i.test(value)
}
function formulaLike(text: string) {
  const value = text.trimStart()
  return /^[=+@\-]/.test(value) && !numericLiteral(value.trimEnd())
}

function safeContext(value: string) {
  const match = /^\d{1,2} \d{1,2}(?: -\d{1,2})? (.*)$/.exec(value)
  if (!match) return false
  try {
    const context: unknown = JSON.parse(match[1])
    return Array.isArray(context) && context.length % 2 === 0 && context.length <= 64 &&
      context.every((item, i) => i % 2 ? item === null : typeof item === 'string' && /^[A-Za-z]+$/.test(item))
  } catch { return false }
}

function allowedAttribute(element: Element, name: string, value: string) {
  if (name === 'style') return safeStyle(value)
  if (name === 'href') return element.tagName === 'A' && safeLink(value)
  if (name === 'src') return element.tagName === 'IMG' && value === fixtureImage
  if (name === 'data-pm-slice') return safeContext(value)
  if (['colspan', 'rowspan'].includes(name)) return /^[1-9]\d{0,2}$/.test(value) && Number(value) <= 256
  if (['colwidth', 'data-colwidth'].includes(name)) return /^\d{1,5}(?:,\d{1,5}){0,255}$/.test(value)
  return allowedAttrs.has(name)
}

function safeTransfer(data: DataTransfer | null) {
  if (!data || data.files.length) return false
  const supported = ['text/plain', 'text/html']
  const payload = supported.filter(type => data.types.includes(type)).map(type => data.getData(type))
  if (!payload.length || payload.some(value => value.length > clipboardBytes) ||
      payload.reduce((bytes, value) => bytes + new TextEncoder().encode(value).length, 0) > clipboardBytes) return false
  const text = data.getData('text/plain')
  if (text.split(/[\t\r\n]/).some(formulaLike)) return false
  const html = data.getData('text/html')
  if (!html) return true

  // A template is inert. Only decide whether the entire event may reach the native handler.
  const template = document.createElement('template')
  template.innerHTML = html
  for (const element of template.content.querySelectorAll('*')) {
    if (!allowedElements.has(element.tagName) ||
        [...element.attributes].some(attr => !allowedAttribute(element, attr.name, attr.value))) return false
    if (element.tagName === 'IMG' && element.getAttribute('src') !== fixtureImage) return false
    if (['TD', 'TH', 'P', 'DIV'].includes(element.tagName) &&
        element.textContent?.split(/[\t\r\n]/).some(formulaLike)) return false
  }
  return !formulaLike(template.content.textContent ?? '')
}

export function clipboardBoundary(report: (message: string) => void) {
  function blocked(event: Event, reason: string) {
    event.preventDefault()
    report(reason)
    return true
  }
  function copy(view: EditorView, event: ClipboardEvent) {
    const { selection, doc } = view.state
    if (selection.empty) return false
    let unsafe = doc.textBetween(selection.from, selection.to, '\n', '\n').split(/[\t\r\n]/).some(formulaLike)
    selection.content().content.descendants(node => {
      if (node.isTextblock && node.textBetween(0, node.content.size, '\n', '\n').split(/[\t\r\n]/).some(formulaLike)) unsafe = true
    })
    return unsafe && blocked(event, '스프레드시트에서 수식으로 실행될 수 있는 선택 영역의 복사를 차단했습니다.')
  }
  return {
    paste: (view: EditorView, event: ClipboardEvent) =>
      (!view.editable || !safeTransfer(event.clipboardData)) && blocked(event, '안전한 텍스트 또는 표만 붙여넣을 수 있습니다.'),
    drop: (view: EditorView, event: DragEvent) => {
      if (!view.editable || !safeTransfer(event.dataTransfer)) return blocked(event, '이 항목을 놓을 수 없습니다.')
      return false
    },
    copy,
    cut: (view: EditorView, event: ClipboardEvent) =>
      (!view.editable && blocked(event, '읽기 모드에서는 잘라낼 수 없습니다.')) || copy(view, event),
  }
}

// Read-only browser selections may deliver copy to the document instead of the editor.
export function preventUnsafeNativeCopy(view: EditorView, report: (message: string) => void) {
  const owner = view.dom.ownerDocument
  const guard = (event: Event) => {
    const selection = owner.getSelection()
    if (!selection?.rangeCount || !selection.getRangeAt(0).intersectsNode(view.dom)) return
    if (event.type === 'cut' && !view.editable || selection.toString().split(/[\t\r\n]/).some(formulaLike)) {
      event.preventDefault()
      event.stopPropagation()
      report('스프레드시트에서 수식으로 실행될 수 있는 선택 영역의 복사를 차단했습니다.')
    }
  }
  owner.addEventListener('copy', guard, true)
  owner.addEventListener('cut', guard, true)
  return () => {
    owner.removeEventListener('copy', guard, true)
    owner.removeEventListener('cut', guard, true)
  }
}
