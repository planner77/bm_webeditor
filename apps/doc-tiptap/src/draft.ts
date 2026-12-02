import { canonicalJson, failure, success, validateSnapshot } from '@bm/contracts'
import type { FixtureRef, Json, NativeSnapshot, SnapshotScope } from '@bm/contracts'
import { foundationDocument } from '@bm/fixtures'
import type { JSONContent } from '@tiptap/core'
import type { Node, Schema } from '@tiptap/pm/model'
import { TableMap } from '@tiptap/pm/tables'
import { safeLink, safeStyle } from './clipboard-boundary'
import { fixtureImage } from './fixture-input'

const draftByteLimit = 1024 * 1024
const revisionPattern = /^r[1-9]\d{0,8}$/
const anchorPattern = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/

export function startContent(fixture: FixtureRef): JSONContent {
  const text = fixture.caseId === foundationDocument.fixture.caseId ? foundationDocument.paragraph : ''
  return { type: 'doc', content: [{ type: 'paragraph', ...(text && { content: [{ type: 'text', text }] }) }] }
}
export const draftKey = (scope: SnapshotScope) =>
  ['bm-draft', 'v1', scope.engineId, scope.mode, scope.fixture.caseId, scope.fixture.fixtureVersion, scope.fixture.hash].join(':')

export type Draft =
  | { kind: 'fresh' }
  | { kind: 'restored'; content: Node; revision: number }
  | { kind: 'blocked'; message: string }

export function blocked(): Extract<Draft, { kind: 'blocked' }> {
  return { kind: 'blocked', message: '초안을 복원할 수 없습니다. 저장된 원본을 보존했습니다. 읽기 전용으로 열었습니다.' }
}

export function withinLimit(raw: string) {
  return raw.length <= draftByteLimit && new TextEncoder().encode(raw).length <= draftByteLimit
}

export function snapshotOf(scope: SnapshotScope, content: Node, revision: number): NativeSnapshot {
  return { ...scope, schemaVersion: 1, kind: 'document', revision: 'r' + revision, content: content.toJSON() as Json }
}

function integer(value: unknown, low: number, high: number) {
  return typeof value === 'number' && Number.isInteger(value) && value >= low && value <= high
}
const safeValue = (value: unknown) => typeof value === 'string' && !/[;{}]/.test(value) && safeStyle(value)

function validTable(node: Node) {
  if (node.childCount > 10000) return false
  let valid = true
  const widths = Array<number>(node.childCount + 1).fill(0)
  node.forEach((row, _, index) => row.forEach(cell => {
    const { colspan, rowspan, colwidth } = cell.attrs
    if (!integer(colspan, 1, 256) || !integer(rowspan, 1, node.childCount - index) ||
        colwidth !== null && (!Array.isArray(colwidth) || colwidth.length !== colspan ||
          colwidth.some(width => !integer(width, 0, 99999)))) {
      valid = false
      return
    }
    widths[index] += colspan
    widths[index + rowspan] -= colspan
  }))
  // Bound native occupancy allocation before asking TableMap to diagnose malformed geometry.
  let width = 0
  let maxWidth = 0
  for (const delta of widths) {
    width += delta
    maxWidth = Math.max(maxWidth, width)
  }
  if (!valid || !maxWidth || maxWidth > 256 || node.childCount * maxWidth > 300000) return false
  const map = TableMap.get(node)
  return map.width <= 256 && map.width * map.height <= 300000 && !map.problems?.length
}

export function validNativeNode(doc: Node) {
  const anchors = new Set<string>()
  let valid = true
  doc.descendants(node => {
    const { attrs } = node
    const name = node.type.name
    if (name === 'heading') {
      const anchor = attrs['data-toc-id']
      if (!integer(attrs.level, 1, 6) || attrs.id !== anchor ||
          anchor !== null && (typeof anchor !== 'string' || !anchorPattern.test(anchor) || anchors.has(anchor))) valid = false
      if (typeof anchor === 'string') anchors.add(anchor)
    }
    if (attrs.textAlign != null && !['left', 'center', 'right', 'justify'].includes(attrs.textAlign)) valid = false
    if (name === 'table' && !validTable(node)) valid = false
    if (name === 'orderedList' && !integer(attrs.start, 1, 9999999)) valid = false
    if (name === 'image' && (attrs.src !== fixtureImage ||
        !['alt', 'title'].every(key => attrs[key] === null || typeof attrs[key] === 'string') ||
        !['width', 'height'].every(key => attrs[key] === null || integer(attrs[key], 1, 4096)))) valid = false
    for (const mark of node.marks) {
      if (mark.type.name === 'link' && (typeof mark.attrs.href !== 'string' || !safeLink(mark.attrs.href) ||
          mark.attrs.target !== null || mark.attrs.rel !== null || mark.attrs.class !== null ||
          mark.attrs.title != null && typeof mark.attrs.title !== 'string')) valid = false
      if (['textStyle', 'highlight'].includes(mark.type.name) &&
          Object.values(mark.attrs).some(value => value !== null && !safeValue(value))) valid = false
    }
    return valid
  })
  return valid
}

function legacyParagraphDocument(content: Node): Json | undefined {
  const paragraphs: Json[] = []
  for (let index = 0; index < content.childCount; index++) {
    const paragraph = content.child(index)
    if (paragraph.type.name !== 'paragraph' || paragraph.attrs.textAlign !== null) return
    const nodes: Json[] = []
    for (let child = 0; child < paragraph.childCount; child++) {
      const text = paragraph.child(child)
      if (!text.isText || text.marks.length) return
      nodes.push({ type: 'text', text: text.text! })
    }
    paragraphs.push({ type: 'paragraph', ...(nodes.length ? { content: nodes } : {}) })
  }
  return { type: 'doc', content: paragraphs }
}

export function decodeDraft(input: unknown, scope: SnapshotScope, schema: Schema) {
  const envelope = validateSnapshot(input, scope)
  if (!envelope.ok) return envelope
  const snapshot = envelope.value
  if (!revisionPattern.test(snapshot.revision)) return failure('INVALID')
  if (!withinLimit(JSON.stringify(snapshot))) return failure('LIMIT')
  try {
    const content = schema.nodeFromJSON(snapshot.content)
    content.check()
    if (content.type !== schema.topNodeType || !validNativeNode(content)) return failure('INVALID')
    const original = canonicalJson(snapshot.content)
    if (original !== canonicalJson(content.toJSON() as Json)) {
      const legacy = legacyParagraphDocument(content)
      if (!legacy || original !== canonicalJson(legacy)) return failure('INVALID')
    }
    return success({ content, revision: Number(snapshot.revision.slice(1)) })
  } catch { return failure('INVALID') }
}

export function readDraft(storage: Storage, scope: SnapshotScope, schema: Schema): Draft {
  try {
    const raw = storage.getItem(draftKey(scope))
    if (raw === null) return { kind: 'fresh' }
    if (!withinLimit(raw)) return blocked()
    const draft = decodeDraft(JSON.parse(raw), scope, schema)
    return draft.ok ? { kind: 'restored', ...draft.value } : blocked()
  } catch { return blocked() }
}

export function storeDraft(storage: Storage, scope: SnapshotScope, content: Node, revision: number) {
  const snapshot = snapshotOf(scope, content, revision)
  const raw = JSON.stringify(snapshot)
  if (!withinLimit(raw)) throw new RangeError('Draft limit')
  if (!revisionPattern.test(snapshot.revision) || !validNativeNode(content)) throw new TypeError('Invalid draft')
  storage.setItem(draftKey(scope), raw)
}
