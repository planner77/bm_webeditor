import type { Admission, CandidateId } from '@bm/contracts'

export const admissionById: Readonly<Record<CandidateId, Admission>> = {
  'DOC-A': {
    candidateId: 'DOC-A', eligibility: 'ALLOWED', gateState: 'VALIDATION_REQUIRED',
    evidenceScope: 'FOUNDATION', reason: '합성 문단으로 독립 편집기를 실행할 수 있습니다.',
  },
  'DOC-B': {
    candidateId: 'DOC-B', eligibility: 'BLOCKED', gateState: 'BLOCKED',
    evidenceScope: 'ADMISSION', gateIssue: 28, reason: '독립 GPL 앱의 제공 범위를 확인 중입니다.',
  },
  'SHEET-A': {
    candidateId: 'SHEET-A', eligibility: 'BLOCKED', gateState: 'BLOCKED',
    evidenceScope: 'ADMISSION', gateIssue: 27, reason: '전이 의존성의 라이선스와 고지를 확인 중입니다.',
  },
  'SHEET-B': {
    candidateId: 'SHEET-B', eligibility: 'BLOCKED', gateState: 'FAIL',
    evidenceScope: 'ADMISSION', gateIssue: 26, reason: '전이 의존성의 보안 검사에서 해결되지 않은 권고가 있습니다.',
  },
}

export const names = {
  'DOC-A': 'Tiptap', 'DOC-B': 'CKEditor 5', 'SHEET-A': 'Univer Sheets', 'SHEET-B': 'FortuneSheet',
} as const satisfies Record<CandidateId, string>
