import type { CandidateId, FixtureRef } from './schema'

export const feedbackRepo = 'planner77/bm_webeditor'
export const feedbackPages = {
  'document-compare': ['toolbar', 'candidate-navigation', 'candidate-shell'],
  'sheet-compare': ['toolbar', 'candidate-navigation', 'candidate-shell'],
  'integration-compare': ['combination-list'],
  results: ['result-panel'],
  'invalid-route': ['status-panel'],
  'document-editor': ['editor-surface', 'status-panel'],
} as const
export const feedbackKinds = ['IMPROVEMENT', 'QUESTION', 'BUG'] as const
export const feedbackStates = [
  'DRAFT', 'QUEUED', 'CANCELLED', 'PROCESSING', 'UNKNOWN_REMOTE', 'REGISTERED',
  'DUPLICATE_LINKED', 'FAILED', 'BLOCKED', 'REVIEW_REQUIRED',
] as const

export type FeedbackPage = keyof typeof feedbackPages
export type FeedbackKind = typeof feedbackKinds[number]
export type FeedbackState = typeof feedbackStates[number]
export interface FeedbackTarget {
  pageKey: FeedbackPage
  componentKey: string | null
  candidateId: CandidateId | null
  caseId: string | null
}
export interface FeedbackContext extends FeedbackTarget {
  targetScope: 'PAGE' | 'COMPONENT'
  mode: 'NATIVE' | 'N/A'
  build: string
  engineVersion: string
  fixture: FixtureRef | null
}
export interface FeedbackText {
  kind: FeedbackKind
  title: string
  description: string
  reproduction: string
  expected: string
}
export interface FeedbackPayload extends FeedbackText {
  schemaVersion: 1
  repository: typeof feedbackRepo
  feedbackId: string
  target: FeedbackContext
}
export interface QueueItem {
  payload: FeedbackPayload
  revision: number
  state: FeedbackState
  createdAt: string
  updatedAt: string
  approval: { hash: string; revision: number; at: string } | null
  receipt: VerifiedReceipt | null
}
export interface VerifiedReceipt {
  schemaVersion: 1
  repository: typeof feedbackRepo
  feedbackId: string
  marker: string
  hash: string
  issueNumber: number
  issueUrl: string
  state: 'REGISTERED' | 'DUPLICATE_LINKED'
}
export interface QueuePreview { payload: FeedbackPayload; bytes: string; hash: string; revision: number }

export const feedbackUuid = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/
export const editableFeedback = (state: FeedbackState) =>
  ['DRAFT', 'QUEUED', 'FAILED', 'BLOCKED', 'REVIEW_REQUIRED'].includes(state)

export function feedbackRecord(input: unknown, keys: readonly string[]): input is Record<string, unknown> {
  if (input === null || typeof input !== 'object' || Object.getPrototypeOf(input) !== Object.prototype) return false
  const actual = Reflect.ownKeys(input)
  return actual.length === keys.length && keys.every(key => {
    const property = Object.getOwnPropertyDescriptor(input, key)
    return property?.enumerable === true && Object.hasOwn(property, 'value')
  })
}

export function validateFeedbackText(input: unknown): input is FeedbackText {
  if (!feedbackRecord(input, ['kind', 'title', 'description', 'reproduction', 'expected'])) return false
  if (!feedbackKinds.some(kind => kind === input.kind)) return false
  return ([['title', 160, true], ['description', 8000, true], ['reproduction', 4000, false], ['expected', 4000, false]] as const)
    .every(([key, limit, required]) => {
      const value = input[key]
      return typeof value === 'string' && [...value].length <= limit && (!required || value.trim().length > 0) &&
        !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\uD800-\uDFFF]/u.test(value)
    })
}

export function sensitiveFeedback(text: FeedbackText) {
  return [text.title, text.description, text.reproduction, text.expected].some(value =>
    /(?:\b(?:gh[pousr]_|github_pat_|sk-(?:proj-)?|xox[baprs]-|AKIA)[\w-]{8,}|-----BEGIN [A-Z ]*PRIVATE KEY-----|\b(?:password|passwd|secret|api[_ -]?key|access[_ -]?token|authorization)\s*[:=]|\bbearer\s+[\w.-]+|\b(?:localhost|[a-z\d-]+\.(?:internal|corp|lan|local))\b|\b(?:10\.|127\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.|169\.254\.)\d{1,3}\.|(?<![\w:])(?:\[?(?:::1|f[cd][a-f\d]{2}:|fe[89ab][a-f\d]:))|(?:^|\s)(?:file:\/\/|\\\\))/iu.test(value))
}

export function canonicalFeedback(payload: FeedbackPayload) {
  return JSON.stringify(payload, (_key, value: unknown) => {
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      return Object.fromEntries(Object.entries(value).sort(([a], [b]) => a < b ? -1 : a === b ? 0 : 1))
    }
    return value
  })
}

export const feedbackMarker = (id: string) => `<!-- bm-feedback-id: ${id} -->`

export function validateFeedbackReceipt(receipt: unknown, item: QueueItem): receipt is VerifiedReceipt {
  if (!feedbackRecord(receipt, ['schemaVersion', 'repository', 'feedbackId', 'marker', 'hash', 'issueNumber', 'issueUrl', 'state'])) return false
  const id = item.payload.feedbackId
  return ['PROCESSING', 'UNKNOWN_REMOTE'].includes(item.state) && item.approval !== null &&
    receipt.schemaVersion === 1 && receipt.repository === feedbackRepo && receipt.feedbackId === id &&
    receipt.hash === item.approval.hash && receipt.marker === feedbackMarker(id) &&
    typeof receipt.issueNumber === 'number' && Number.isSafeInteger(receipt.issueNumber) && receipt.issueNumber > 0 &&
    receipt.issueUrl === `https://github.com/${feedbackRepo}/issues/${receipt.issueNumber}` &&
    (receipt.state === 'REGISTERED' || receipt.state === 'DUPLICATE_LINKED')
}
