import { validateSnapshot } from '@bm/contracts'
import type { Json, NativeSnapshot, SnapshotScope } from '@bm/contracts'
import { admissionById } from '@bm/ui/admission'
import { foundationDocument } from '@bm/fixtures'
import type { JSONContent } from '@tiptap/core'

export const scope: SnapshotScope = {
  engineId: 'DOC-A', engineVersion: '3.35.1', mode: 'NATIVE', fixture: foundationDocument.fixture,
}
export const storageKey = ['bm-draft', 'v1', scope.engineId, scope.mode, scope.fixture.caseId, scope.fixture.fixtureVersion, scope.fixture.hash].join(':')
const draftByteLimit = 1024 * 1024

export function locationAllowed(path: string, search: string) {
  if (path !== '/' || admissionById[scope.engineId].eligibility !== 'ALLOWED') return false
  const input = new URLSearchParams(search)
  if (!input.size) return true
  return input.size === 3 &&
    input.get('candidate') === scope.engineId &&
    input.get('mode') === scope.mode &&
    input.get('case') === scope.fixture.caseId
}
export const hubUrl = () => `http://127.0.0.1:${import.meta.env.DEV ? 5173 : 4173}/document?` +
  new URLSearchParams({ candidate: scope.engineId, mode: scope.mode, case: scope.fixture.caseId })

export function startContent(): JSONContent {
  return { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: foundationDocument.paragraph }] }] }
}
function plainObject(value: Json | undefined, allowed: readonly string[]): value is Record<string, Json> {
  return typeof value === 'object' && value !== null && !Array.isArray(value) &&
    Object.keys(value).every(key => allowed.includes(key))
}
function validContent(value: Json): value is Json & JSONContent {
  return plainObject(value, ['type', 'content']) && value.type === 'doc' &&
    Array.isArray(value.content) && value.content.length > 0 &&
    value.content.every(p => plainObject(p, ['type', 'content']) && p.type === 'paragraph' &&
      (p.content === undefined || Array.isArray(p.content) &&
        p.content.every(text => plainObject(text, ['type', 'text']) && text.type === 'text' && typeof text.text === 'string' && text.text.length > 0)))
}
export type Draft =
  | { kind: 'fresh' }
  | { kind: 'restored'; content: JSONContent; revision: number }
  | { kind: 'blocked'; message: string }

export function readDraft(storage: Storage): Draft {
  try {
    const raw = storage.getItem(storageKey)
    if (raw === null) return { kind: 'fresh' }
    if (raw.length > draftByteLimit || new TextEncoder().encode(raw).length > draftByteLimit) return blocked()
    const result = validateSnapshot(JSON.parse(raw), scope)
    if (!result.ok || !validContent(result.value.content) || !/^r[1-9]\d{0,8}$/.test(result.value.revision)) return blocked()
    return { kind: 'restored', content: result.value.content, revision: Number(result.value.revision.slice(1)) }
  } catch {
    return blocked()
  }
}

export function blocked(): Draft {
  return { kind: 'blocked', message: '초안을 복원할 수 없습니다. 저장된 원본을 보존했습니다. 읽기 전용으로 열었습니다.' }
}

export function storeDraft(storage: Storage, content: JSONContent, revision: number) {
  const snapshot: NativeSnapshot = {
    ...scope, schemaVersion: 1, kind: 'document', revision: 'r' + revision, content: content as Json,
  }
  const raw = JSON.stringify(snapshot)
  if (raw.length > draftByteLimit || new TextEncoder().encode(raw).length > draftByteLimit) throw new RangeError('Draft limit')
  if (revision > 999999999 || !validContent(snapshot.content)) throw new TypeError('Invalid draft')
  storage.setItem(storageKey, raw)
}
