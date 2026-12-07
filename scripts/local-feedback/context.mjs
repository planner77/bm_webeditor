import { readFileSync } from 'node:fs'
import { feedbackPages, feedbackRecord } from '../../packages/contracts/src/feedback.mts'

const manifest = JSON.parse(readFileSync(new URL('../../packages/fixtures/data/v1/manifest.json', import.meta.url), 'utf8'))
const cases = new Map(manifest.cases.map(entry => [entry.caseId, entry]))
const docANativeCases = JSON.parse(readFileSync(new URL('../../packages/fixtures/src/doc-a-native-cases.json', import.meta.url), 'utf8'))
const editorVersion = JSON.parse(readFileSync(new URL('../../apps/doc-tiptap/package.json', import.meta.url), 'utf8')).dependencies['@tiptap/core']

export { artifactHash, previewBuild, verifiedBuild } from '../build-artifact.mjs'

export function resolveTarget(input, { app, build }) {
  const keys = ['pageKey', 'componentKey', 'candidateId', 'caseId']
  const extended = feedbackRecord(input, [...keys, 'mode', 'route'])
  if (!extended && !feedbackRecord(input, keys)) return null
  const { pageKey, componentKey, candidateId, caseId } = input
  if (typeof pageKey !== 'string' || !Object.hasOwn(feedbackPages, pageKey)) return null
  if (typeof build !== 'string' || !/^(?:UNKNOWN|[a-f0-9]{40})$/.test(build)) return null
  if (componentKey !== null && !feedbackPages[pageKey].includes(componentKey)) return null
  if ((app === 'doc-a') !== (pageKey === 'document-editor') && pageKey !== 'invalid-route') return null
  const domain = {
    'document-compare': 'document', 'sheet-compare': 'sheet', 'document-editor': 'document',
  }[pageKey]
  const entry = cases.get(caseId)
  if (domain) {
    const allowed = domain === 'document' ? ['DOC-A', 'DOC-B'] : ['SHEET-A', 'SHEET-B']
    if (!allowed.includes(candidateId) || !entry?.domains.includes(domain)) return null
    if (pageKey === 'document-editor' && (candidateId !== 'DOC-A' || !docANativeCases.includes(caseId))) return null
  } else if (candidateId !== null || caseId !== null) return null
  if (extended) {
    const path = app === 'doc-a' ? '/' : '/document'
    if (input.mode !== 'EXTENDED' || candidateId !== 'DOC-A' || !docANativeCases.includes(caseId) ||
        pageKey !== (app === 'doc-a' ? 'document-editor' : 'document-compare') ||
        typeof input.route !== 'string' || input.route.length > 150) return null
    const [pathname, search, extra] = input.route.split('?')
    const params = new URLSearchParams(search)
    if (pathname !== path || extra !== undefined || params.size !== 3 || params.get('candidate') !== candidateId ||
        params.get('case') !== caseId || params.get('mode') !== 'EXTENDED') return null
  }
  return {
    pageKey, componentKey, candidateId, caseId, build,
    targetScope: componentKey === null ? 'PAGE' : 'COMPONENT',
    mode: extended ? 'EXTENDED' : domain ? 'NATIVE' : 'N/A',
    engineVersion: pageKey === 'document-editor' ? editorVersion : domain ? 'UNKNOWN' : 'N/A',
    fixture: entry ? {
      caseId: entry.caseId, fixtureVersion: entry.fixtureVersion, hash: entry.hash,
    } : null,
  }
}
