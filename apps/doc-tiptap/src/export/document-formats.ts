import { canonicalJson } from '@bm/contracts'
import type { Json, NativeSnapshot } from '@bm/contracts'
import type { Node } from '@tiptap/pm/model'
import type { TiptapDocument } from '../native'
import { blockHtml, checkedHtml, parseHtml } from './html'

export type Format = 'json' | 'html' | 'md'
export type ConversionLoss = { path: string; code: 'DERIVED_CHANGE' | 'HTML_FALLBACK' | 'LOCAL_ASSET' | 'ORPHAN_LINK' }
export const labels: Record<Format, string> = { json: 'JSON', html: 'HTML', md: 'Markdown' }
export const fileTypes: Record<Format, string> = { json: 'application/json', html: 'text/html', md: 'text/markdown' }

export function mismatchPaths(source: Node, result: Node, path = 'doc'): ConversionLoss[] {
  if (source.eq(result)) return []
  if (!source.sameMarkup(result) || source.isText || source.childCount !== result.childCount) {
    return [{ path, code: 'DERIVED_CHANGE' }]
  }
  const losses: ConversionLoss[] = []
  source.forEach((child, _, index) => {
    losses.push(...mismatchPaths(child, result.child(index), path + '/' + child.type.name + '[' + index + ']'))
  })
  return losses
}

export interface MarkdownFormat {
  serialize: (content: Node) => { raw: string; losses: ConversionLoss[] }
  parse: (raw: string) => Node
}

export async function digestBytes(bytes: BufferSource) {
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))]
    .map(byte => byte.toString(16).padStart(2, '0')).join('')
}

export function formatLimit(doc: TiptapDocument) {
  return (doc.scope.mode === 'NATIVE' ? 1 : 32) * 1024 * 1024
}

export async function outputDocument(doc: TiptapDocument, format: Format, markdown?: MarkdownFormat) {
  const editor = doc.editor
  const source = doc.getNativeSnapshot()
  if (!editor || !source.ok || editor.view.composing) throw new Error('BLOCKED')
  const original = editor.state.doc
  let raw: string
  let losses: ConversionLoss[] = []
  if (format === 'json') {
    raw = canonicalJson(source.value as unknown as Json)
    if (!doc.decodeSnapshot(source.value).ok) throw new Error('INVALID')
  } else if (format === 'html') {
    raw = editor.getHTML()
    losses = mismatchPaths(original, parseHtml(raw, editor.schema))
  } else {
    if (!markdown) throw new Error('UNSUPPORTED')
    const result = markdown.serialize(original)
    raw = result.raw
    losses = [...result.losses, ...mismatchPaths(original, markdown.parse(raw))]
  }
  const ids = new Set<string>()
  original.descendants(node => { if (typeof node.attrs.id === 'string') ids.add(node.attrs.id) })
  original.descendants((node, position) => {
    if (node.marks.some(mark => mark.type.name === 'link' && !ids.has(mark.attrs.href.slice(1)))) {
      losses.push({ path: 'doc@' + position, code: 'ORPHAN_LINK' })
    }
    if (node.type.name === 'localAsset' || node.type.name === 'image') {
      losses.push({ path: 'doc@' + position, code: 'LOCAL_ASSET' })
    }
  })
  const bytes = new TextEncoder().encode(raw)
  if (bytes.byteLength > formatLimit(doc)) throw new Error('LIMIT')
  const digest = await digestBytes(bytes)
  if (doc.editor !== editor || editor.view.composing || doc.revision !== Number(source.value.revision.slice(1))) throw new Error('STALE')
  return { raw, losses, digest, bytes: bytes.byteLength, revision: source.value.revision, format }
}

function htmlImport(raw: string, editor: NonNullable<TiptapDocument['editor']>) {
  const fragment = checkedHtml(raw)
  const content = parseHtml(raw, editor.schema)
  const normalized = checkedHtml(serializeContent(content))
  const losses: ConversionLoss[] = fragment.isEqualNode(normalized) ? [] : [{ path: 'doc', code: 'DERIVED_CHANGE' }]
  return { content, losses }
}

function serializeContent(content: Node) {
  const blocks: string[] = []
  content.forEach(node => blocks.push(blockHtml(node)))
  return blocks.join('')
}


export async function prepareDocument(doc: TiptapDocument, format: Format, file: File, markdown?: MarkdownFormat) {
  const editor = doc.editor
  const revision = doc.revision
  if (!editor?.isEditable || editor.view.composing || !file.size || file.size > formatLimit(doc)) throw new Error('BLOCKED')
  const bytes = await file.arrayBuffer()
  const raw = new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  let snapshot: NativeSnapshot
  let losses: ConversionLoss[] = []
  const original = doc.getNativeSnapshot()
  if (!original.ok) throw new Error('BLOCKED')
  if (format === 'json') snapshot = JSON.parse(raw)
  else {
    const result = format === 'html' ? htmlImport(raw, editor) :
      markdown ? { content: markdown.parse(raw), losses: [] } : undefined
    if (!result) throw new Error('UNSUPPORTED')
    losses = result.losses
    snapshot = { ...original.value, content: result.content.toJSON() as Json }
  }
  const checked = doc.decodeSnapshot(snapshot)
  if (!checked.ok) throw new Error(checked.error.code)
  const digest = await digestBytes(bytes)
  await doc.checkSnapshotReferences(checked.value.content)
  if (doc.editor !== editor || !editor.isEditable || editor.view.composing || doc.revision !== revision) throw new Error('STALE')
  return { snapshot, revision, digest, losses, content: checked.value.content }
}

export function downloadFile(raw: Blob, name: string) {
  const url = URL.createObjectURL(raw)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  // Keep the URL alive while the browser schedules its download.
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
