import { candidateIds, readFixture, checked, list, num, oneOf, record, reject, str, id, modes } from './schema'
import type { Admission, CandidateId, Capability, FixtureRef, InputSource, Json, LossReport, Mode, NativeSnapshot, Range, Result } from './schema'
import type { CellValue, NeutralTable, TableTarget } from './table'
import type { BenchmarkResult } from './results'

export interface MountRequest<Host = unknown> { host: Host; mode: Mode; fixture: FixtureRef; readOnly: boolean }
export interface EngineAdapter<Host = unknown> {
  mount(request: MountRequest<Host>): Promise<Result<{ state: 'mounted' }>>
  dispose(): Result<{ state: 'disposed' }>
  getCapabilities(): Readonly<Record<string, Capability>>
}
export interface DocumentAdapter<Host = unknown> extends EngineAdapter<Host> {
  getNativeSnapshot(): Result<Readonly<NativeSnapshot>>
  setNativeSnapshot(snapshot: NativeSnapshot): Result<{ revision: string }>
  command(command: string, arguments_: Json): Result<{ changed: true }>
  headingOutline(): Result<readonly { level: 1 | 2 | 3 | 4 | 5 | 6; label: string; anchor: string }[]>
  selectedTable(): Result<NeutralTable>
  importTable(table: NeutralTable): Result<{ revision: string; losses: LossReport }>
  exportTable(range: Range): Result<NeutralTable>
  setReadOnly(readOnly: boolean): Result<{ readOnly: boolean }>
  undo(): Result<{ revision: string }>
  redo(): Result<{ revision: string }>
}
export interface SpreadsheetAdapter<Host = unknown> extends EngineAdapter<Host> {
  getWorkbookSnapshot(): Result<Readonly<NativeSnapshot>>
  setWorkbookSnapshot(snapshot: NativeSnapshot): Result<{ revision: string }>
  activeSheet(): Result<{ sheetId: string }>
  selectedRange(): Result<Range>
  readCell(sheetId: string, row: number, col: number): Result<CellValue>
  writeCell(sheetId: string, row: number, col: number, value: CellValue): Result<{ revision: string }>
  merge(sheetId: string, range: Range): Result<{ revision: string }>
  unmerge(sheetId: string, range: Range): Result<{ revision: string }>
  importRange(sheetId: string, table: NeutralTable): Result<{ revision: string; losses: LossReport }>
  exportRange(sheetId: string, range: Range): Result<NeutralTable>
  recalculate(): Result<{ revision: string }>
}

export const clipboardMimeTypes = ['text/plain', 'text/html', 'text/tab-separated-values'] as const
export interface ClipboardMetadata {
  source: InputSource
  formats: readonly { mime: typeof clipboardMimeTypes[number]; bytes: number }[]
  permission: 'granted' | 'denied' | 'prompt' | 'unknown'
}
export const validateClipboardMetadata = (input: unknown) => checked(input, value => {
  const data = record(value, [], ['source', 'formats', 'permission'])
  const source = oneOf(data.source, ['EXCEL', ...modes], ['source'])
  const permission = oneOf(data.permission, ['granted', 'denied', 'prompt', 'unknown'], ['permission'])
  const entries = list(data.formats, ['formats'])
  if (entries.length === 0 || entries.length > clipboardMimeTypes.length) reject('INVALID', ['formats'])
  const seen = new Set<string>()
  let total = 0
  const formats = entries.map((item, index) => {
    const path = ['formats', index]
    const format = record(item, path, ['mime', 'bytes'])
    const mime = oneOf(format.mime, clipboardMimeTypes, [...path, 'mime'])
    if (seen.has(mime)) reject('INVALID', [...path, 'mime'])
    seen.add(mime)
    const bytes = num(format.bytes, [...path, 'bytes'], 0, 128 * 1024 * 1024, true)
    total += bytes
    return { mime, bytes }
  })
  if (total > 128 * 1024 * 1024) reject('LIMIT', ['formats'])
  return { source, permission, formats } satisfies ClipboardMetadata
})

export interface ClipboardPayload {
  metadata: ClipboardMetadata
  content: Readonly<Partial<Record<typeof clipboardMimeTypes[number], string>>>
}
export interface ClipboardAdapter {
  validatePayload(payload: unknown): Result<ClipboardMetadata>
  extract(payload: ClipboardPayload, mode: Mode): Result<{ table: NeutralTable; losses: LossReport }>
  serialize(table: NeutralTable, mode: Mode): Result<{ payload: ClipboardPayload; losses: LossReport }>
}
export interface ExchangePreview {
  readonly planId: string
  readonly source: Readonly<TableTarget>
  readonly target: Readonly<TableTarget>
  readonly targetRevision: string
  readonly losses: LossReport
}
export interface TableExchangeAdapter {
  preview(source: Readonly<TableTarget>, target: Readonly<TableTarget>, targetRevision: string): Result<ExchangePreview>
  apply(planId: string, expectedRevision: string): Result<{ revision: string; losses: LossReport }>
  cancel(planId: string): Result<{ cancelled: true }>
}
export interface ScenarioRequest {
  fixture: FixtureRef
  mode: Mode
  admission: readonly Admission[]
  evidenceKind: BenchmarkResult['evidenceKind']
}
export interface BenchmarkAdapter {
  executeScenario(request: Readonly<ScenarioRequest>): Promise<Result<Readonly<BenchmarkResult>>>
  validateResult(record: unknown): Result<Readonly<BenchmarkResult>>
}
export interface FeedbackMetadata {
  page: string
  component: string
  build: string
  candidateId?: CandidateId
  mode?: Mode
  fixture?: FixtureRef
}
export interface FeedbackAdapter {
  enqueue(metadata: Readonly<FeedbackMetadata>): Promise<Result<{ receipt: string; status: 'queued' }>>
  status(receipt: string): Result<{ status: 'queued' | 'delivered' | 'failed' }>
}

// An inert gate for the simple, synthetic table subset. #12 owns parsing and sanitizing Office markup.
export function validateInertTableMarkup(input: unknown): Result<string> {
  return checked(input, value => {
    const markup = str(value, [])
    if (markup.length > 1024 * 1024) reject('LIMIT')
    const tag = /<(\/?)(table|thead|tbody|tfoot|tr|td|th)((?:\s+(?:colspan|rowspan)="[1-9]\d{0,3}")*)\s*>/iy
    const elements: string[] = []
    let index = markup.indexOf('<')
    while (index !== -1) {
      tag.lastIndex = index
      const match = tag.exec(markup)
      if (!match) reject('UNSAFE', [index])
      const [, closing, name, attributes] = match
      const element = name.toLowerCase()
      if (closing) {
        if (attributes || elements.pop() !== element) reject('INVALID', [index])
      } else {
        if (attributes && !['td', 'th'].includes(element)) reject('INVALID', [index])
        const names = [...attributes.matchAll(/(rowspan|colspan)=/gi)].map(match => match[1].toLowerCase())
        if (new Set(names).size !== names.length) reject('INVALID', [index])
        if (elements.length === 32) reject('LIMIT', [index])
        elements.push(element)
      }
      index = markup.indexOf('<', tag.lastIndex)
    }
    if (elements.length) reject('INVALID', [markup.length])
    return markup
  })
}

export function validateFeedbackMetadata(input: unknown): Result<Readonly<FeedbackMetadata>> {
  return checked(input, value => {
    const data = record(value, [], ['page', 'component', 'build'], ['candidateId', 'mode', 'fixture'])
    const page = str(data.page, ['page'], id)
    const component = str(data.component, ['component'], id)
    const build = str(data.build, ['build'], /^[a-f0-9]{40}$/)
    const candidateId = data.candidateId === undefined ? undefined : oneOf(data.candidateId, candidateIds, ['candidateId'])
    const mode = data.mode === undefined ? undefined : oneOf(data.mode, modes, ['mode'])
    const fixture = data.fixture === undefined ? undefined : readFixture(data.fixture, ['fixture'])
    return Object.freeze({ page, component, build,
      ...(candidateId === undefined ? {} : { candidateId }),
      ...(mode === undefined ? {} : { mode }),
      ...(fixture === undefined ? {} : { fixture: Object.freeze(fixture) }),
    })
  })
}
