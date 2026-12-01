import { canonicalJson, checked, failure, reject, success, validateSnapshot, validateTable, validateTableTarget } from '@bm/contracts'
import type { ExchangePreview, Json, NativeSnapshot, NeutralTable, Range, Result, SnapshotScope, TableTarget } from '@bm/contracts'
import { bool, hash, id, list, num, oneOf, record, str, v1 } from '../../../contracts/src/schema'
import { readRange } from '../../../contracts/src/table'
import { contains, dimensions, immutable, intersects, overlay, projectTable, readInventory, readSelection } from './convert'
import type { CopyProjection, FeatureInventory } from './convert'

export interface Entity {
  namespace: string
  entityId: string
  kind: NativeSnapshot['kind']
}
export interface RevisionSelection {
  entity: Entity
  revision: string
  modelId: string
  range: Range
}
export interface PinnedReference {
  schemaVersion: 1
  namespace: string
  target: Extract<TableTarget, { kind: 'reference' }>
  displayMode: 'SNAPSHOT' | 'REFERENCE_VIEW'
  digest: string
  scope: SnapshotScope
}
interface Placement { modelId: string; range: Range; reference: PinnedReference }
interface Model { id: string; table: NeutralTable; features: FeatureInventory }
export interface RevisionRecord {
  schemaVersion: 1
  entity: Entity
  native: NativeSnapshot
  models: readonly Model[]
  references: readonly Placement[]
}
export interface Head { revision: string; epoch: number; digest: string; operation: string | null }
export interface RevisionExchangePreview extends ExchangePreview {
  readonly schemaVersion: 1
  readonly table: NeutralTable
  readonly binding: string
  readonly expiresAt: number
  readonly before: Head
  readonly sourceDigest: string
  readonly sourceEpoch: number | null
  readonly reference: PinnedReference | null
}

// Transactions must serialize writers and roll back a thrown error, including commit failures.
export interface RevisionStorage {
  read(key: string): string | undefined
  insert(key: string, bytes: string): void
  replace(key: string, bytes: string): void
  remove(key: string): void
  planCount(now: number): number
  insertPlan(key: string, bytes: string, expiresAt: number): void
  transaction<T>(work: () => T): T
  digest(bytes: string): string
  newId(): string
}

const ttl = 30 * 60 * 1000
const bytes = (value: unknown) => canonicalJson(value as Json)
function requireValue<T>(result: Result<T>): T {
  if (!result.ok) reject(result.error.code, result.error.path)
  return result.value
}
function readEntity(input: Json | undefined, path: string[]): Entity {
  const fields = record(input, path, ['namespace', 'entityId', 'kind'])
  return {
    namespace: str(fields.namespace, [...path, 'namespace'], id),
    entityId: str(fields.entityId, [...path, 'entityId'], id),
    kind: oneOf(fields.kind, ['document', 'workbook'], [...path, 'kind']),
  }
}
function readRevisionSelection(input: Json | undefined, path: string[]): RevisionSelection {
  const fields = record(input, path, ['entity', 'revision', 'modelId', 'range'])
  return {
    entity: readEntity(fields.entity, [...path, 'entity']),
    revision: str(fields.revision, [...path, 'revision'], id),
    ...readSelection({ modelId: fields.modelId!, range: fields.range! }, path),
  }
}
function readReference(input: Json | undefined): PinnedReference {
  const fields = record(input, ['reference'], ['schemaVersion', 'namespace', 'target', 'displayMode', 'digest', 'scope'])
  v1(fields.schemaVersion)
  const target = requireValue(validateTableTarget(fields.target))
  if (target.kind !== 'reference') reject('INVALID', ['reference', 'target'])
  const scope = record(fields.scope, ['scope'], ['engineId', 'engineVersion', 'mode', 'fixture'])
  const native = requireValue(validateSnapshot({ ...scope, schemaVersion: 1, revision: target.revision, kind: 'workbook', content: null }))
  return {
    schemaVersion: 1, target, scope: snapshotScope(native),
    namespace: str(fields.namespace, ['namespace'], id), digest: str(fields.digest, ['digest'], hash),
    displayMode: oneOf(fields.displayMode, ['SNAPSHOT', 'REFERENCE_VIEW'], ['displayMode']),
  }
}
const snapshotScope = ({ engineId, engineVersion, mode, fixture }: NativeSnapshot): SnapshotScope =>
  ({ engineId, engineVersion, mode, fixture })
function readRevision(input: Json): RevisionRecord {
  const fields = record(input, [], ['schemaVersion', 'entity', 'native', 'models', 'references'])
  v1(fields.schemaVersion)
  const entity = readEntity(fields.entity, ['entity'])
  const native = requireValue(validateSnapshot(fields.native))
  if (native.kind !== entity.kind) reject('INVALID', ['entity', 'kind'])
  const models = list(fields.models, ['models'])
  if (models.length > 100) reject('LIMIT', ['models'])
  const seen = new Set<string>()
  const decoded = models.map((entry, index) => {
    const path = ['models', index]
    const model = record(entry, path, ['id', 'table', 'features'])
    const key = str(model.id, [...path, 'id'], id)
    if (seen.has(key)) reject('INVALID', [...path, 'id'])
    seen.add(key)
    const table = requireValue(validateTable(model.table))
    if (table.source.engineId !== native.engineId || table.source.mode !== native.mode ||
        table.source.kind !== native.mode || table.source.version !== native.engineVersion) reject('STALE', [...path, 'table', 'source'])
    const features = readInventory(model.features)
    if (features.entries.some(feature => !contains(table.source.range, feature.range))) reject('TOPOLOGY', [...path, 'features'])
    return { id: key, table, features }
  })
  const references = list(fields.references, ['references'])
  if (references.length > 100) reject('LIMIT', ['references'])
  if (entity.kind !== 'document' && references.length) reject('INVALID', ['references'])
  const placed: Placement[] = []
  for (const entry of references) {
    const placement = record(entry, ['references'], ['modelId', 'range', 'reference'])
    const { modelId, range } = readSelection({ modelId: placement.modelId!, range: placement.range! }, ['references'])
    const model = decoded.find(item => item.id === modelId)
    const reference = readReference(placement.reference)
    if (!model || !contains(model.table.source.range, range) || bytes(dimensions(range)) !== bytes(dimensions(reference.target.range)) ||
        placed.some(current => current.modelId === modelId && intersects(current.range, range))) reject('TOPOLOGY', ['references'])
    placed.push({ modelId, range, reference })
  }
  return immutable({ schemaVersion: 1, entity, native, models: decoded, references: placed })
}
export const validateRevision = (input: unknown) => checked(input, readRevision)

function readPreviewRequest(input: Json) {
  const fields = record(input, [], ['schemaVersion', 'source', 'target', 'sourceBinding', 'targetEpoch', 'placement'])
  v1(fields.schemaVersion)
  return {
    source: readRevisionSelection(fields.source, ['source']),
    target: readRevisionSelection(fields.target, ['target']),
    sourceBinding: oneOf(fields.sourceBinding, ['HEAD', 'PINNED'], ['sourceBinding']),
    targetEpoch: num(fields.targetEpoch, ['targetEpoch'], 0, Number.MAX_SAFE_INTEGER, true),
    placement: oneOf(fields.placement, ['COPY', 'SNAPSHOT', 'REFERENCE_VIEW'], ['placement']),
  }
}

export interface Materialization {
  readonly before: Readonly<NativeSnapshot>
  readonly revision: string
  readonly models: readonly Model[]
  readonly references: readonly Placement[]
}
export interface ExchangeOptions {
  now?: () => number
  // A synchronous, side-effect-free codec supplied by the consumer. The store owns all writes.
  materialize?: (value: Materialization) => Result<NativeSnapshot>
}

export function createRevisionExchange(store: RevisionStorage, { now = Date.now, materialize }: ExchangeOptions = {}) {
  const entityKey = ({ namespace, kind, entityId }: Entity) => `${namespace}/${kind}/${entityId}`
  const headKey = (entity: Entity) => 'head/' + entityKey(entity)
  const versionKey = (entity: Entity, revision: string) => 'revision/' + entityKey(entity) + '/' + revision
  const read = (key: string): Json | undefined => {
    const envelope = store.read(key)
    if (envelope === undefined) return
    const [digest, body] = envelope.split('\n', 2)
    if (!body || store.digest(body) !== digest) reject('IO', ['storage', 'digest'])
    try { return JSON.parse(body) as Json }
    catch { reject('IO', ['storage', 'record']) }
  }
  const seal = (value: unknown) => {
    const body = bytes(value)
    return store.digest(body) + '\n' + body
  }
  const guard = <T>(input: unknown, apply: (value: Json) => T): Result<T> => {
    try { return checked(input, apply) }
    catch (error) { return (error as { code?: string }).code === 'LIMIT' ? failure('LIMIT', ['storage']) : failure('IO', ['storage'], true) }
  }
  // Translate validation errors to Results after rollback, never inside the SQLite transaction.
  const getHead = (entity: Entity): Head | null => {
    const value = read(headKey(entity))
    return value === undefined ? null : value as unknown as Head
  }
  const restore = (entity: Entity, revision: string, digest?: string, scope?: SnapshotScope) => {
    const value = read(versionKey(entity, revision))
    if (value === undefined) reject('STALE', ['revision'])
    const entry = readRevision(value)
    const actual = store.digest(bytes(entry))
    if (bytes(entry.entity) !== bytes(entity) || entry.native.revision !== revision ||
        (digest !== undefined && actual !== digest)) reject('STALE', ['revision'])
    if (scope) requireValue(validateSnapshot(entry.native, scope))
    return { entry, digest: actual }
  }
  function matchingHead(entity: Entity, revision: string, epoch: number): Head {
    const head = getHead(entity)
    if (!head || head.revision !== revision || head.epoch !== epoch) reject('STALE', ['head'])
    return head
  }
  function modelOf(entry: RevisionRecord, modelId: string) {
    const model = entry.models.find(item => item.id === modelId)
    if (!model) reject('STALE', ['modelId'])
    return model
  }
  function save(entry: RevisionRecord, expectedEpoch: number | null, operation: string | null) {
    const previous = getHead(entry.entity)
    if ((previous?.epoch ?? null) !== expectedEpoch) reject('STALE', ['epoch'])
    if (previous) restore(entry.entity, previous.revision, previous.digest, snapshotScope(entry.native))
    const key = versionKey(entry.entity, entry.native.revision)
    const digest = store.digest(bytes(entry))
    const existing = read(key)
    if (existing !== undefined) {
      if (bytes(existing) === bytes(entry) && previous?.revision === entry.native.revision && operation === null) return immutable(previous)
      reject('STALE', ['revision', 'collision'])
    }
    for (const { reference } of entry.references) resolve(reference)
    store.insert(key, seal(entry))
    const head = immutable({ revision: entry.native.revision, epoch: (previous?.epoch ?? -1) + 1, digest, operation })
    if (previous) store.replace(headKey(entry.entity), seal(head))
    else store.insert(headKey(entry.entity), seal(head))
    return head
  }
  function resolve(reference: PinnedReference): CopyProjection {
    const { target } = reference
    const { entry } = restore({ namespace: reference.namespace, kind: 'workbook', entityId: target.workbookId },
      target.revision, reference.digest, reference.scope)
    const model = modelOf(entry, target.sheetId)
    return requireValue(projectTable({ schemaVersion: 1, direction: 'SHEET_TO_DOC', table: model.table,
      features: model.features, selection: target.range, destination: target.range }))
  }
  function build(request: ReturnType<typeof readPreviewRequest>, planId: string, expiresAt: number) {
    const { source, target } = request
    const before = matchingHead(target.entity, target.revision, request.targetEpoch)
    const sourceHead = request.sourceBinding === 'HEAD' ? getHead(source.entity) : null
    if (request.sourceBinding === 'HEAD' && sourceHead?.revision !== source.revision) reject('STALE', ['source', 'head'])
    const sourceVersion = restore(source.entity, source.revision, sourceHead?.digest)
    const targetVersion = restore(target.entity, target.revision, before.digest)
    if (source.entity.kind === target.entity.kind) reject('INVALID', ['direction'])
    if (sourceVersion.entry.native.mode !== 'EXTENDED' || targetVersion.entry.native.mode !== 'EXTENDED') reject('UNSUPPORTED', ['mode'])
    if (bytes(sourceVersion.entry.native.fixture) !== bytes(targetVersion.entry.native.fixture)) reject('STALE', ['fixture'])
    const direction = source.entity.kind === 'document' ? 'DOC_TO_SHEET' : 'SHEET_TO_DOC'
    if (request.placement !== 'COPY' && direction !== 'SHEET_TO_DOC') reject('UNSUPPORTED', ['placement'])
    const sourceModel = modelOf(sourceVersion.entry, source.modelId)
    const targetModel = modelOf(targetVersion.entry, target.modelId)
    const projection = requireValue(projectTable({ schemaVersion: 1, direction, table: sourceModel.table,
      features: sourceModel.features, selection: source.range, destination: target.range }))
    const outside = targetVersion.entry.references.filter(item => item.modelId !== target.modelId || !intersects(item.range, target.range))
    if (targetVersion.entry.references.some(item => item.modelId === target.modelId &&
        intersects(item.range, target.range) && !contains(target.range, item.range))) reject('TOPOLOGY', ['target', 'reference'])
    if (targetModel.features.completeness !== 'KNOWN' || targetModel.features.entries.some(item => intersects(item.range, target.range))) {
      reject('UNSUPPORTED', ['target', 'features'])
    }
    const table = requireValue(overlay(targetModel.table, projection.table))
    const losses = [...projection.losses]
    if (projection.table.rowHeights && !table.rowHeights) losses.push({
      code: 'DIMENSION_UNKNOWN', field: 'rowHeights', range: target.range, severity: 'warning', action: 'omit-with-warning',
    })
    if (projection.table.colWidths && !table.colWidths) losses.push({
      code: 'DIMENSION_UNKNOWN', field: 'colWidths', range: target.range, severity: 'warning', action: 'omit-with-warning',
    })
    const reference: PinnedReference | null = request.placement === 'COPY' ? null : {
      schemaVersion: 1, namespace: source.entity.namespace, digest: sourceVersion.digest, displayMode: request.placement,
      scope: snapshotScope(sourceVersion.entry.native),
      target: { kind: 'reference', workbookId: source.entity.entityId, sheetId: source.modelId, revision: source.revision, range: source.range },
    }
    const sourceProjection = reference?.target ?? { kind: 'copy', table: projection.table } as const
    const overwrite = requireValue(projectTable({ schemaVersion: 1, direction: 'SHEET_TO_DOC', table: targetModel.table,
      features: targetModel.features, selection: target.range, destination: target.range }))
    const bindingData = {
      schemaVersion: 1 as const, planId, expiresAt, before, sourceDigest: sourceVersion.digest, sourceEpoch: sourceHead?.epoch ?? null,
      source: sourceProjection, target: { kind: 'copy' as const, table: overwrite.table }, table: projection.table, targetRevision: before.revision,
      losses, reference,
    }
    const preview: RevisionExchangePreview = immutable({ ...bindingData, binding: store.digest(bytes({ request, ...bindingData })) })
    return { preview, current: targetVersion.entry, table, references: reference ? [...outside, { modelId: target.modelId, range: target.range, reference }] : outside }
  }
  return {
    save(input: unknown, expectedEpoch: number | null) {
      return guard(input, value => store.transaction(() => save(readRevision(value), expectedEpoch, null)))
    },
    head(entity: unknown) {
      return guard(entity, value => {
        const key = readEntity(value, ['entity'])
        const head = getHead(key)
        if (!head) reject('STALE', ['head'])
        restore(key, head.revision, head.digest)
        return immutable(head)
      })
    },
    restore(input: unknown) {
      return guard(input, value => {
        const fields = record(value, [], ['entity', 'revision', 'digest'])
        return restore(readEntity(fields.entity, ['entity']), str(fields.revision, ['revision'], id), str(fields.digest, ['digest'], hash)).entry
      })
    },
    resolve(input: unknown) { return guard(input, value => resolve(readReference(value))) },
    preview(input: unknown) {
      return guard(input, value => store.transaction(() => {
        const request = readPreviewRequest(value)
        const time = now()
        if (store.planCount(time) >= 100) reject('LIMIT', ['plans'])
        const planId = store.newId()
        const { preview } = build(request, planId, time + ttl)
        store.insertPlan('plan/' + planId, seal({ request, binding: preview.binding, expiresAt: preview.expiresAt }), preview.expiresAt)
        return preview
      }))
    },
    cancel(planId: string) {
      return guard(planId, value => store.transaction(() => {
        const key = 'plan/' + str(value, ['planId'], id)
        if (read(key) === undefined) reject('STALE', ['planId'])
        store.remove(key)
        return { cancelled: true as const }
      }))
    },
    confirm(input: unknown) {
      return guard(input, value => store.transaction(() => {
        const fields = record(value, [], ['schemaVersion', 'planId', 'binding', 'confirmed', 'revision'])
        v1(fields.schemaVersion)
        if (!bool(fields.confirmed, ['confirmed'])) reject('INVALID', ['confirmed'])
        const planId = str(fields.planId, ['planId'], id)
        const key = 'plan/' + planId
        const plan = read(key)
        if (!plan) reject('STALE', ['planId'])
        const stored = record(plan, [], ['request', 'binding', 'expiresAt'])
        const expiry = num(stored.expiresAt, ['expiresAt'], 0, Number.MAX_SAFE_INTEGER, true)
        if (expiry <= now() || stored.binding !== str(fields.binding, ['binding'], hash)) reject('STALE', ['binding'])
        const request = readPreviewRequest({ ...stored.request as Record<string, Json>, schemaVersion: 1 })
        const { preview, current, table, references } = build(request, planId, expiry)
        if (stored.binding !== preview.binding) reject('STALE', ['binding'])
        if (!materialize) reject('UNSUPPORTED', ['materialization'])
        const revision = str(fields.revision, ['revision'], id)
        if (read(versionKey(current.entity, revision)) !== undefined) reject('STALE', ['revision', 'collision'])
        const models = current.models.map(model => model.id === request.target.modelId ? { ...model, table } : model)
        const native = requireValue(validateSnapshot(
          requireValue(materialize(immutable({ before: current.native, revision, models, references }))), snapshotScope(current.native),
        ))
        if (native.revision !== revision || native.kind !== current.native.kind) reject('STALE', ['revision'])
        const head = save(readRevision({ ...current, native, models, references } as unknown as Json), preview.before.epoch, planId)
        store.insert('operation/' + planId, seal({ entity: current.entity, prior: preview.before, head }))
        store.remove(key)
        return immutable({ head, losses: preview.losses })
      }))
    },
    undo(input: unknown) {
      return guard(input, value => store.transaction(() => {
        const fields = record(value, [], ['entity', 'operation', 'revision', 'epoch'])
        const entity = readEntity(fields.entity, ['entity'])
        const operation = str(fields.operation, ['operation'], id)
        const head = matchingHead(entity, str(fields.revision, ['revision'], id), num(fields.epoch, ['epoch'], 1, Number.MAX_SAFE_INTEGER, true))
        if (head.operation !== operation) reject('ORDER', ['operation'])
        const commit = read('operation/' + operation) as unknown as { entity: Entity; prior: Head; head: Head } | undefined
        if (!commit || bytes(commit.entity) !== bytes(entity) || bytes(commit.head) !== bytes(head)) reject('STALE', ['operation'])
        restore(entity, commit.prior.revision, commit.prior.digest)
        const next = immutable({ revision: commit.prior.revision, digest: commit.prior.digest, epoch: head.epoch + 1, operation: null })
        store.insert('undo/' + operation, seal({ head, next }))
        store.replace(headKey(entity), seal(next))
        return next
      }))
    },
  }
}
