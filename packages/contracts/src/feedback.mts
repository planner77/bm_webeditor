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
  mode?: 'NATIVE' | 'EXTENDED' | 'N/A'
  route?: string
}
export interface FeedbackContext extends Omit<FeedbackTarget, 'mode' | 'route'> {
  targetScope: 'PAGE' | 'COMPONENT'
  mode: 'NATIVE' | 'EXTENDED' | 'N/A'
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
  reason?: FeedbackReason
  publicationLocked?: boolean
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
export interface QueuePreview { payload: FeedbackPayload; bytes: string; hash: string; revision: number; publication: FeedbackPublication; publicationHash: string }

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

export const feedbackReasons = [
  'REAPPROVAL', 'PUBLIC_REVIEW', 'REMOTE_ACCESS', 'REMOTE_UNVERIFIED', 'REMOTE_CONFLICT', 'TRANSFER_PENDING',
] as const
export type FeedbackReason = typeof feedbackReasons[number]
export interface FeedbackPublication { title: string; body: string }

export const feedbackLabels = {
  'document-compare': '문서 비교', 'sheet-compare': '시트 비교', 'integration-compare': '통합 비교',
  results: '결과', 'invalid-route': '주소 오류', 'document-editor': '문서 편집기',
  toolbar: '시나리오와 모드', 'candidate-navigation': '후보 목록', 'candidate-shell': '후보 영역',
  'combination-list': '조합 목록', 'result-panel': '평가 결과', 'status-panel': '상태', 'editor-surface': '문단 편집 영역',
}

export const feedbackApprovalMarker = (hash: string) => `<!-- bm-feedback-sha256: ${hash} -->`

export function publicFeedbackIssue(payload: FeedbackPayload, hash: string): FeedbackPublication | null {
  const { target, feedbackId, kind, title, description, reproduction, expected } = payload
  if (!feedbackUuid.test(feedbackId) || !/^[a-f0-9]{64}$/.test(hash)) return null
  if (sensitiveFeedback(payload) || /[\r\n\t]/.test(title)) return null
  const fields = [title, description, reproduction, expected]
  if (fields.some(value => /<!--|-->|\p{Cf}|(?:\b(?:https?|ftp|mailto|file):|\bwww\.)|(?:^|[^\w])(?:@[\w-]+|#[0-9]+)|(?:\b(?:ignore|disregard|override)\b.{0,60}\b(?:instructions|prompt)\b)|(?:\b(?:system|developer)\s+(?:prompt|message)\s*:)/iu.test(value))) return null
  const pageLabel = feedbackLabels[target.pageKey]
  const component = target.componentKey as keyof typeof feedbackLabels | null
  const componentLabel = component && feedbackLabels[component]
  if (!pageLabel || (component && !componentLabel)) return null
  const targetLabel = [pageLabel, componentLabel, target.candidateId].filter(Boolean).join(' / ')
  const kindLabel = { IMPROVEMENT: '개선', QUESTION: '문의', BUG: '오류' }[kind]
  const metadata = [
    ['유형', kindLabel], ['대상', targetLabel], ['모드', target.mode], ['엔진 버전', target.engineVersion],
    ['합성 fixture', target.fixture ? `${target.fixture.caseId} / ${target.fixture.fixtureVersion} / ${target.fixture.hash}` : 'N/A'],
    ['빌드', target.build],
  ]
  const literal = (label: string, value: string) => {
    const lines = value.replace(/\r\n?/g, '\n').split('\n')
    const fence = '~'.repeat(Math.max(2, ...lines.flatMap(line => (line.match(/~+/g) ?? []).map(run => run.length))) + 1)
    return `### ${label}\n\n${fence}\n${lines.join('\n')}\n${fence}`
  }
  const sections = [
    '평가 피드백 접수', ...metadata.map(([label, value]) => `${label}: ${value}`),
    literal('내용', description),
    ...(reproduction ? [literal('재현 방법', reproduction)] : kind === 'BUG' ? ['재현 방법 미입력'] : []),
    ...(expected ? [literal('기대 동작', expected)] : []),
    feedbackMarker(feedbackId), feedbackApprovalMarker(hash),
  ]
  return { title: `[${kindLabel}] ${targetLabel}: ${title.trim()}`, body: sections.join('\n\n') }
}
