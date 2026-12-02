import { immutableJson, validateFixtureManifest } from '@bm/contracts'
import type { FixtureCase, FixtureRef, Json, Rubric } from '@bm/contracts'
import manifest from '../data/v1/manifest.json' with { type: 'json' }
import criteria from '../data/v1/criteria.json' with { type: 'json' }
import docANativeCases from './doc-a-native-cases.json' with { type: 'json' }
import docInput from '../data/v1/F06/input.json' with { type: 'json' }

const decoded = validateFixtureManifest(manifest)
if (!decoded.ok) throw new Error('Fixture manifest invalid: ' + decoded.error.path.join('.'))
const catalog = immutableJson(decoded.value as unknown as Json) as unknown as typeof decoded.value

export const fixtureCases = catalog.cases
export const getCase = (caseId: unknown) => fixtureCases.find(entry => entry.caseId === caseId)

export const docANativeScenarios = Object.freeze(docANativeCases.map(caseId => {
  const entry = getCase(caseId)
  if (!entry?.domains.includes('document')) throw new Error('Invalid DOC-A NATIVE case')
  return entry
}))
export const getDocANativeCase = (caseId: unknown) => docANativeScenarios.find(entry => entry.caseId === caseId)

export function fixtureRef(entry: FixtureCase): FixtureRef {
  return Object.freeze({ fixtureVersion: entry.fixtureVersion, caseId: entry.caseId, hash: entry.hash })
}
const documentCase = getCase('F06-C01')
if (!documentCase) throw new Error('Missing Foundation document case')

export const foundationDocument = Object.freeze({
  fixture: fixtureRef(documentCase),
  paragraph: docInput.paragraph,
})
export const rubric = immutableJson(criteria as unknown as Json) as unknown as Rubric
export const criteriaHash = catalog.files['criteria.json']
export const fixtureManifestHash = catalog.canonicalHash
