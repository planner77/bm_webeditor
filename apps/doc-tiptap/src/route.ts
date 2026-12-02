import type { SnapshotScope } from '@bm/contracts'
import { admissionById } from '@bm/ui/admission'
import { fixtureRef, foundationDocument, getDocANativeCase } from '@bm/fixtures'

export const docANativeEngine = { engineId: 'DOC-A', engineVersion: '3.35.1', mode: 'NATIVE' } as const

export function readLocation(path: string, search: string): SnapshotScope | null {
  if (path !== '/' || admissionById[docANativeEngine.engineId].eligibility !== 'ALLOWED') return null
  const input = new URLSearchParams(search)
  if (!input.size) return { ...docANativeEngine, fixture: foundationDocument.fixture }
  const entry = getDocANativeCase(input.get('case'))
  return input.size === 3 && entry && input.get('candidate') === docANativeEngine.engineId && input.get('mode') === docANativeEngine.mode
    ? { ...docANativeEngine, fixture: fixtureRef(entry) }
    : null
}

const parameters = (caseId: string) => new URLSearchParams({ candidate: docANativeEngine.engineId, mode: docANativeEngine.mode, case: caseId })
export const hubUrl = (caseId = foundationDocument.fixture.caseId) =>
  `http://127.0.0.1:${import.meta.env.DEV ? 5173 : 4173}/document?` + parameters(caseId)
export const editorUrl = (caseId: string) => '/?' + parameters(caseId)
