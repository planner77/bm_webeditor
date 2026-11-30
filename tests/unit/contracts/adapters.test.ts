import { expect, it } from 'vitest'
import {
  candidateIds, candidatePairs, failure, immutableJson, modes, success,
  validateAdmission, validateBenchmarkResult, validateClipboardMetadata, validateFeedbackMetadata,
  validateSnapshot, validateTableTarget,
} from '@bm/contracts'
import type {
  BenchmarkAdapter, CandidateId, ClipboardAdapter, DocumentAdapter, ExchangePreview, FeedbackAdapter,
  Json, MountRequest, NativeSnapshot, ScenarioRequest, SnapshotScope, SpreadsheetAdapter, TableExchangeAdapter,
} from '@bm/contracts'
import { foundationDocument } from '@bm/fixtures'
import { admissionById } from '../../../packages/ui/src/admission'
import f12 from '../../../packages/fixtures/data/v1/F12/input.json'

const noFeature = () => failure('UNSUPPORTED')
function syntheticEngine(engineId: CandidateId) {
  let snapshot: Readonly<NativeSnapshot> | undefined
  let scope: SnapshotScope | undefined
  const kind = engineId.startsWith('DOC') ? 'document' : 'workbook'
  return {
    async mount(request: MountRequest) {
      if (scope !== undefined) return scope.mode === request.mode && scope.fixture.caseId === request.fixture.caseId
        ? success({ state: 'mounted' as const }) : failure('ORDER')
      scope = { engineId, engineVersion: 'synthetic', fixture: request.fixture, mode: request.mode }
      snapshot = Object.freeze({ ...scope, kind, schemaVersion: 1, revision: 'r1', content: immutableJson({ sample: 'synthetic' }) })
      return success({ state: 'mounted' as const })
    },
    dispose() {
      scope = undefined
      snapshot = undefined
      return success({ state: 'disposed' as const })
    },
    getCapabilities: () => ({ snapshot: 'NATIVE' as const, editing: 'UNSUPPORTED' as const }),
    read: () => snapshot ? success(snapshot) : failure('ORDER'),
    write(input: NativeSnapshot) {
      if (!scope) return failure('ORDER')
      const parsed = validateSnapshot(input, scope)
      if (!parsed.ok) return parsed
      if (input.revision === snapshot?.revision) return failure('STALE', ['revision'])
      snapshot = parsed.value
      return success({ revision: parsed.value.revision })
    },
  }
}
function document(id: 'DOC-A' | 'DOC-B'): DocumentAdapter {
  const engine = syntheticEngine(id)
  return {
    mount: engine.mount, dispose: engine.dispose, getCapabilities: engine.getCapabilities,
    getNativeSnapshot: engine.read, setNativeSnapshot: engine.write, command: noFeature,
    headingOutline: noFeature, selectedTable: noFeature, importTable: noFeature, exportTable: noFeature,
    setReadOnly: noFeature, undo: noFeature, redo: noFeature,
  }
}
function sheet(id: 'SHEET-A' | 'SHEET-B'): SpreadsheetAdapter {
  const engine = syntheticEngine(id)
  return {
    mount: engine.mount, dispose: engine.dispose, getCapabilities: engine.getCapabilities,
    getWorkbookSnapshot: engine.read, setWorkbookSnapshot: engine.write, activeSheet: noFeature,
    selectedRange: noFeature, readCell: noFeature, writeCell: noFeature, merge: noFeature,
    unmerge: noFeature, importRange: noFeature, exportRange: noFeature, recalculate: noFeature,
  }
}

const fixture = foundationDocument.fixture
it('I4-V05 covers four IDs, four combinations and six adapter ports without any candidate engine', async () => {
  expect(candidateIds).toEqual(['DOC-A', 'DOC-B', 'SHEET-A', 'SHEET-B'])
  expect(candidatePairs).toHaveLength(4)
  for (const id of candidateIds) expect(validateAdmission(admissionById[id]).ok).toBe(true)
  for (const { document: docId, spreadsheet: sheetId } of candidatePairs) {
    const doc = document(docId)
    const book = sheet(sheetId)
    for (const mode of modes) {
      const request = { host: null, mode, fixture, readOnly: false }
      expect(doc.getNativeSnapshot()).toMatchObject({ error: { code: 'ORDER' } })
      expect(await doc.mount(request)).toEqual({ ok: true, value: { state: 'mounted' } })
      expect(await doc.mount(request)).toMatchObject({ ok: true })
      expect(await doc.mount({ ...request, mode: mode === 'NATIVE' ? 'EXTENDED' : 'NATIVE' })).toMatchObject({ error: { code: 'ORDER' } })
      expect(await book.mount(request)).toMatchObject({ ok: true })
      const stored = doc.getNativeSnapshot()
      if (!stored.ok) throw new Error(stored.error.code)
      expect(book.setWorkbookSnapshot(stored.value)).toMatchObject({ error: { code: 'STALE' } })
      expect(doc.setNativeSnapshot(stored.value)).toMatchObject({ error: { code: 'STALE' } })
      expect(doc.setNativeSnapshot({ ...stored.value, revision: 'r2' }).ok).toBe(true)
      expect(doc.command('UNIMPLEMENTED', null)).toMatchObject({ error: { code: 'UNSUPPORTED' } })
      expect(book.recalculate()).toMatchObject({ error: { code: 'UNSUPPORTED' } })
      expect(doc.dispose()).toMatchObject({ ok: true })
      expect(doc.dispose()).toMatchObject({ ok: true })
      expect(book.dispose()).toMatchObject({ ok: true })
      expect(book.getWorkbookSnapshot()).toMatchObject({ error: { code: 'ORDER' } })
    }
  }

  const clipboard: ClipboardAdapter = {
    validatePayload: validateClipboardMetadata,
    extract: noFeature, serialize: noFeature,
  }
  const metadata = { source: 'EXCEL', permission: 'granted', formats: [{ mime: 'text/plain', bytes: 1 }] } as const
  expect(clipboard.validatePayload(metadata).ok).toBe(true)
  expect(clipboard.extract({ metadata, content: { 'text/plain': 'x' } }, 'NATIVE')).toMatchObject({ error: { code: 'UNSUPPORTED' } })

  const ref = validateTableTarget(f12.reference, 'r1')
  if (!ref.ok) throw new Error(ref.error.code)
  let preview: ExchangePreview | undefined
  const exchange: TableExchangeAdapter = {
    preview(source, target, targetRevision) {
      if (preview) return failure('ORDER')
      preview = immutableJson({ planId: 'synthetic-preview', source, target, targetRevision, losses: [] } as unknown as Json) as unknown as ExchangePreview
      return success(preview)
    },
    apply(planId, expectedRevision) {
      if (preview?.planId !== planId || preview.targetRevision !== expectedRevision) return failure('STALE')
      return noFeature()
    },
    cancel(planId) {
      if (preview?.planId !== planId) return failure('STALE')
      preview = undefined
      return success({ cancelled: true })
    },
  }
  expect(exchange.preview(ref.value, ref.value, 'r1').ok).toBe(true)
  expect(Object.isFrozen(preview?.source)).toBe(true)
  expect(exchange.apply('synthetic-preview', 'r2')).toMatchObject({ error: { code: 'STALE' } })
  expect(exchange.cancel('synthetic-preview').ok).toBe(true)
  expect(exchange.apply('synthetic-preview', 'r1')).toMatchObject({ error: { code: 'STALE' } })
  expect(ref.value).toEqual(f12.reference)

  const benchmark: BenchmarkAdapter = {
    async executeScenario(request: Readonly<ScenarioRequest>) {
      return request.evidenceKind !== 'CONTRACT_TEST' && request.admission.some(a => a.eligibility === 'BLOCKED')
        ? failure('BLOCKED') : noFeature()
    },
    validateResult: validateBenchmarkResult,
  }
  expect(await benchmark.executeScenario({ fixture, mode: 'NATIVE', admission: [admissionById['SHEET-B']], evidenceKind: 'SYNTHETIC_ENGINE' }))
    .toMatchObject({ error: { code: 'BLOCKED' } })
  expect(benchmark.validateResult(null).ok).toBe(false)

  let queued = false
  const feedback: FeedbackAdapter = {
    async enqueue(metadata) {
      const validated = validateFeedbackMetadata(metadata)
      if (!validated.ok) return validated
      queued = true
      return success({ receipt: 'synthetic-receipt', status: 'queued' })
    },
    status(receipt) {
      return queued && receipt === 'synthetic-receipt' ? success({ status: 'queued' }) : failure('ORDER')
    },
  }
  expect(feedback.status('synthetic-receipt').ok).toBe(false)
  expect(await feedback.enqueue({ page: 'doc', component: 'editor', build: 'a'.repeat(40), fixture })).toMatchObject({ ok: true })
  expect(feedback.status('synthetic-receipt')).toMatchObject({ ok: true, value: { status: 'queued' } })
})
