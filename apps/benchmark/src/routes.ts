import { candidateIds } from '@bm/contracts'
import type { CandidateId, Mode } from '@bm/contracts'
import { fixtureCases, getCase, foundationDocument, getDocANativeCase } from '@bm/fixtures'
import { admissionById } from '@bm/ui/admission'

export const navigation = [
  { path: '/document', label: '문서 비교' },
  { path: '/sheet', label: '시트 비교' },
  { path: '/integration', label: '통합 비교' },
  { path: '/results', label: '결과' },
] as const
export type Tab = typeof navigation[number]['path']
export const candidatesByTab = {
  '/document': ['DOC-A', 'DOC-B'],
  '/sheet': ['SHEET-A', 'SHEET-B'],
} as const satisfies Partial<Record<Tab, readonly CandidateId[]>>
export const defaultFixture = foundationDocument.fixture.caseId

export function scenarios(tab: Tab) {
  return fixtureCases.filter(entry => tab === '/sheet' ? entry.domains.includes('sheet') : entry.domains.includes('document'))
}
type HubRoute =
  | { tab: '/integration' }
  | { tab: '/results' }
  | { tab: '/sheet' | '/document'; candidate: CandidateId; fixture: NonNullable<ReturnType<typeof getCase>>; mode: Mode }
export function readRoute(path: string, search: string): HubRoute | null {
  const tab = path === '/' ? '/document' : navigation.find(item => item.path === path)?.path
  const params = new URLSearchParams(search)
  if (!tab || (tab === '/integration' || tab === '/results') && params.size) return null
  if (tab === '/integration' || tab === '/results') return { tab }
  const available: readonly CandidateId[] = candidatesByTab[tab]
  const parsed = params.get('candidate')
  const candidate = parsed === null ? available[0] : candidateIds.find(id => id === parsed)
  const fixture = getCase(params.get('case') ?? (tab === '/document' ? defaultFixture : 'F01-C01'))
  let invalid = !candidate || !available.includes(candidate) || !fixture || !scenarios(tab).includes(fixture)
  for (const [key] of params) {
    if (!['candidate', 'case', 'mode'].includes(key) || params.getAll(key).length !== 1) invalid = true
  }
  const mode = params.get('mode') ?? 'NATIVE'
  if (mode !== 'NATIVE' && !(mode === 'EXTENDED' && tab === '/document' &&
      candidate === 'DOC-A' && admissionById[candidate].eligibility === 'ALLOWED' &&
      params.has('candidate') && getDocANativeCase(params.get('case')))) invalid = true
  if (invalid || !candidate || !fixture) return null
  return { tab, candidate, fixture, mode: mode === 'EXTENDED' ? 'EXTENDED' : 'NATIVE' }
}
export function candidateUrl(tab: Tab, candidate: CandidateId, caseId: string, mode: Mode = 'NATIVE') {
  return tab + '?' + new URLSearchParams({ candidate, case: caseId, mode })
}
export function launchUrl(candidate: CandidateId, mode: string, caseId: string) {
  const admission = admissionById[candidate]
  if (admission?.eligibility !== 'ALLOWED' || candidate !== 'DOC-A' || !['NATIVE', 'EXTENDED'].includes(mode) || !getDocANativeCase(caseId)) return null
  const port = import.meta.env.DEV ? 5174 : 4174
  return `http://127.0.0.1:${port}/?` + new URLSearchParams({ candidate, mode, case: caseId })
}
