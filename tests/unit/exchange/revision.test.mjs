import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { afterEach, expect, it } from 'vitest'
import { candidatePairs, validateInertTableMarkup, validateSnapshot, validateTableTarget } from '@bm/contracts'
import { createRevisionExchange, projectTable, validateRevision } from '@bm/exchange/table'
import { openExchangeStore } from '../../../scripts/local-exchange/store.mjs'

const fixture = (id, file) => JSON.parse(readFileSync(new URL(`../../../packages/fixtures/data/v1/${id}/${file}.json`, import.meta.url)))
const inputs = fixture('F12', 'input')
const expected = fixture('F12', 'expected')
const invalid = fixture('F11', 'expected')
const fixtureRef = { caseId: 'F12-C01', fixtureVersion: 'v1', hash: 'a'.repeat(64) }
const range = (startRow, startCol, endRow, endCol) => ({ startRow, startCol, endRow, endCol })
const area = range(0, 0, 1, 1)
const known = { completeness: 'KNOWN', entries: [] }
const roots = []
function root() {
  const path = realpathSync(mkdtempSync(join(tmpdir(), 'bm-exchange-')))
  roots.push(path)
  return path
}
const stores = []
function open(path, name) {
  const store = openExchangeStore(path, name)
  stores.push(store)
  return store
}
afterEach(() => {
  while (stores.length) stores.pop().close()
  while (roots.length) rmSync(roots.pop(), { recursive: true, force: true })
})
function ok(result) {
  expect(result.ok, JSON.stringify(result.error)).toBe(true)
  return result.value
}
function code(result, expected) {
  expect(result).toMatchObject({ ok: false, error: { code: expected, unchangedSource: true } })
}
function cell(row, col, value = { kind: 'blank' }, colSpan = 1) {
  return { row, col, rowSpan: 1, colSpan, value }
}
const literal = { kind: 'text', value: '=001' }
const style = { fontSizePt: 11, fill: '#F0F0F0', borders: Object.fromEntries(['top', 'left', 'bottom', 'right'].map(
  side => [side, { style: 'solid', color: '#FFFFFF', widthPx: 1 }])) }
function model(engineId, id, cells, extent = area, features = known) {
  return { id, features, table: { schemaVersion: 1, rows: extent.endRow - extent.startRow + 1,
    cols: extent.endCol - extent.startCol + 1, cells,
    source: { kind: 'EXTENDED', mode: 'EXTENDED', engineId, provenance: 'synthetic', version: 'synthetic-v1', range: extent } } }
}
function records(document = 'DOC-A', spreadsheet = 'SHEET-A') {
  const doc = { namespace: document, kind: 'document', entityId: inputs.document.id }
  const book = { namespace: spreadsheet, kind: 'workbook', entityId: inputs.workbook.id }
  const native = (engineId, kind, revision, content) =>
    ({ schemaVersion: 1, engineId, engineVersion: 'synthetic-v1', kind, revision, mode: 'EXTENDED', fixture: fixtureRef, content })
  const d1 = { schemaVersion: 1, entity: doc, native: native(document, 'document', 'd1', { original: 'synthetic document' }),
    models: [model(document, 'table', [{ ...cell(0, 0, literal), style }, cell(0, 1), cell(1, 0, { kind: 'text', value: 'row 2' }, 2)])], references: [] }
  const sheet = revision => {
    const original = inputs.revisions[revision]
    const values = [cell(0, 0, { kind: 'number', value: original.A1 }),
      cell(0, 1, { kind: 'formula', expression: original.B1.formula, cached: { kind: 'number', value: original.B1.cached }, displayText: String(original.B1.cached) }),
      cell(1, 0, { kind: 'text', value: 'row 2' }, 2)]
    return { schemaVersion: 1, entity: book, native: native(spreadsheet, 'workbook', revision, original), references: [],
      models: [model(spreadsheet, 'source', values, area, {
        completeness: 'KNOWN', entries: [{ field: 'validation', range: area }],
      }), model(spreadsheet, 'summary', Array.from({ length: 16 }, (_, i) => cell(Math.floor(i / 4), i % 4)), range(0, 0, 3, 3))] }
  }
  return { d1, doc, book, r1: sheet('r1'), r2: sheet('r2') }
}
const select = (record, modelId, extent = area) => ({ entity: record.entity, revision: record.native.revision, modelId, range: extent })
const plan = (source, target, targetEpoch = 0, placement = 'COPY', sourceBinding = 'HEAD') =>
  ({ schemaVersion: 1, source, target, sourceBinding, targetEpoch, placement })
const confirm = (preview, revision = 'd2') => ({ schemaVersion: 1, planId: preview.planId, binding: preview.binding, confirmed: true, revision })
const materialize = ({ before, revision, models, references }) => ({
  ok: true, value: { ...before, revision, content: { models, references } },
})
const exchangeFor = (store, now) => createRevisionExchange(store, { materialize, now })
const values = table => table.cells.slice(0, 2).map(cell => cell.value.value)
const independentShape = table => ({
  rows: table.rows, cols: table.cols, merged: table.cells.some(cell => cell.row === 1 && cell.col === 0 && cell.colSpan === 2) ? 'A2:B2' : null,
})

it('I17-V01 preserves v1 contracts and enforces native and neutral scope', () => {
  const { d1, r1 } = records()
  expect(validateSnapshot(d1.native).ok).toBe(true)
  expect(validateTableTarget(inputs.reference).ok).toBe(true)
  const valid = ok(validateRevision(r1))
  expect(valid.native.content).toEqual(inputs.revisions.r1)
  expect(Object.isFrozen(valid.native.content)).toBe(true)
  expect(Object.isFrozen(valid.models[0].table.cells)).toBe(true)
  code(validateRevision({ ...r1, schemaVersion: 8 }), invalid.unknownVersion)
  code(validateRevision({ ...r1, native: { ...r1.native, mode: 'NATIVE' } }), 'STALE')
  code(validateRevision({ ...r1, entity: { ...r1.entity, namespace: '../other' } }), invalid.invalid)
  code(validateRevision({ ...r1, native: d1.native }), invalid.invalid)
})

it('I17-V02 transfers independent F12 spans, literal type, style and F02 topology with offsets', () => {
  const { d1, r1, book } = records()
  const exchange = exchangeFor(open(root()))
  ok(exchange.save(d1, null))
  ok(exchange.save(r1, null))
  const extent = range(1, 2, 2, 3)
  const preview = ok(exchange.preview(plan(select(d1, 'table'), select(r1, 'summary', extent))))
  expect(independentShape(preview.table)).toEqual(expected.structure)
  expect(preview.table.source.range).toEqual(extent)
  expect(preview.table.cells[0]).toMatchObject({ value: literal, style })
  const head = ok(exchange.confirm(confirm(preview, 'r3'))).head
  const sheet = ok(exchange.restore({ entity: book, revision: head.revision, digest: head.digest }))
  expect(sheet.models[1].table.cells.find(item => item.row === 2 && item.col === 2)).toMatchObject({ colSpan: 2 })
  expect(sheet.models[0]).toEqual(r1.models[0])
  const source = fixture('F02', 'input')
  const oracle = fixture('F02', 'expected')
  const copy = ok(projectTable({ schemaVersion: 1, direction: 'DOC_TO_SHEET', table: source,
    selection: source.source.range, destination: range(7, 9, 11, 13), features: known }))
  expect(copy.table.cells).toHaveLength(oracle.anchors)
  const positions = Array.from({ length: 5 }, () => Array(5))
  for (const cell of copy.table.cells) for (let row = cell.row; row < cell.row + cell.rowSpan; row++) {
    for (let col = cell.col; col < cell.col + cell.colSpan; col++) positions[row][col] = String.fromCharCode(65 + cell.col) + (cell.row + 1)
  }
  expect(positions.map(row => row.join(' '))).toEqual(oracle.topology)
})

it('I17-V03 copies cached F12 scalars with explicit loss and retains the native expression', () => {
  const { r1, r2 } = records()
  const project = entry => ok(projectTable({ schemaVersion: 1, direction: 'SHEET_TO_DOC', table: entry.models[0].table,
    selection: area, destination: area, features: entry.models[0].features }))
  const copy = project(r1)
  expect(values(copy.table)).toEqual(expected.copyR1)
  expect(copy.losses.map(({ field, action }) => ({ field, action }))).toEqual(expected.losses)
  expect(values(project(r2).table)).toEqual(expected.liveR2)
  expect(copy.table.cells[1].value).toEqual({ kind: 'number', value: 4, displayText: '4' })
  expect(r1.native.content.B1.formula).toBe(inputs.revisions.r1.B1.formula)
  expect(r1.models[0].table.cells[1].value.kind).toBe('formula')
})

it('I17-V04 rejects F11 unsafe formulas, invalid geometry, partial merges and version drift', () => {
  const { r1 } = records()
  const table = r1.models[0].table
  const request = { schemaVersion: 1, direction: 'SHEET_TO_DOC', table, selection: area, destination: area, features: known }
  const before = JSON.stringify(request)
  const unsafe = structuredClone(table)
  unsafe.cells[1].value.expression = '=WEBSERVICE("https://fixture.invalid")'
  code(projectTable({ ...request, table: unsafe }), invalid.formula)
  code(projectTable({ ...request, selection: range(1, 0, 1, 0), destination: range(1, 0, 1, 0) }), invalid.span)
  code(projectTable({ ...request, table: { ...table, cells: [table.cells[2]] } }), invalid.span)
  code(projectTable({ ...request, table: { ...table, cols: 257 } }), invalid.cap)
  code(projectTable({ ...request, schemaVersion: 2 }), invalid.unknownVersion)
  code(projectTable({ ...request, destination: range(1, 1, 0, 0) }), invalid.invalid)
  expect(validateInertTableMarkup('<table><script></script></table>').ok).toBe(false)
  expect(JSON.stringify(request) === before).toBe(invalid.unchanged)
})

it('I17-V05 resolves an exact pinned F12 revision across head changes and rejects missing or mismatched identity', () => {
  const { d1, r1, r2, book, doc } = records()
  const exchange = exchangeFor(open(root()))
  ok(exchange.save(d1, null))
  const first = ok(exchange.save(r1, null))
  const selection = select(r1, 'source')
  const pinned = ok(exchange.preview(plan(selection, select(d1, 'table'), 0, 'REFERENCE_VIEW', 'PINNED')))
  ok(exchange.save(r2, 0))
  expect(values(ok(exchange.resolve(pinned.reference)).table)).toEqual(expected.restoreR1)
  const live = ok(exchange.preview(plan(select(r2, 'source'), select(d1, 'table'))))
  expect(values(live.table)).toEqual(expected.liveR2)
  const head = ok(exchange.confirm(confirm(pinned))).head
  const saved = ok(exchange.restore({ entity: doc, revision: head.revision, digest: head.digest }))
  expect(saved.references[0].reference.target).toEqual(inputs.reference)
  expect(ok(exchange.restore({ entity: book, revision: 'r1', digest: first.digest })).native).toEqual(r1.native)
  for (const target of [{ ...inputs.reference, revision: 'missing' }, { ...inputs.reference, sheetId: 'missing' }]) {
    code(exchange.resolve({ ...pinned.reference, target }), expected.missingRevision)
  }
  code(exchange.resolve({ ...pinned.reference, digest: 'c'.repeat(64) }), 'STALE')
  code(exchange.resolve({ ...pinned.reference, scope: { ...pinned.reference.scope, engineId: 'SHEET-B' } }), 'STALE')
})

it('I17-V06 requires one exact, unexpired confirmation and rolls back an interrupted write', () => {
  const { d1, r1, r2, doc } = records()
  let time = 100
  const path = root()
  const store = open(path)
  const exchange = exchangeFor(store, () => time)
  const contender = exchangeFor(open(path), () => time)
  const initial = ok(exchange.save(d1, null))
  ok(exchange.save(r1, null))
  const request = plan(select(r1, 'source'), select(d1, 'table'))
  const cancelled = ok(exchange.preview(request))
  expect(ok(exchange.head(doc)).revision === initial.revision).toBe(expected.previewUnchanged)
  ok(exchange.cancel(cancelled.planId))
  expect(ok(exchange.head(doc)).revision === initial.revision).toBe(expected.cancelUnchanged)
  code(exchange.confirm(confirm(cancelled)), 'STALE')
  const expired = ok(exchange.preview(request))
  time = expired.expiresAt
  code(exchange.confirm(confirm(expired)), 'STALE')
  const stale = ok(exchange.preview(request))
  ok(exchange.save(r2, 0))
  code(exchange.confirm(confirm(stale)), 'STALE')
  const current = plan(select(r2, 'source'), select(d1, 'table'))
  const first = ok(exchange.preview(current))
  const second = ok(contender.preview(current))
  const proposed = confirm(first)
  code(exchange.confirm({ ...proposed, binding: 'b'.repeat(64) }), 'STALE')
  code(exchange.confirm({ ...proposed, confirmed: false }), 'INVALID')
  const insert = store.insert
  store.insert = (key, bytes) => {
    if (key.startsWith('operation/')) throw new Error('synthetic disk write failure')
    insert(key, bytes)
  }
  code(exchange.confirm(proposed), 'IO')
  expect(ok(exchange.head(doc))).toEqual(initial)
  store.insert = insert
  expect(ok(exchange.confirm(proposed)).head.revision).toBe('d2')
  code(contender.confirm(confirm(second, 'd3')), 'STALE')
  code(exchange.confirm(proposed), 'STALE')
})

it('I17-V07 restores private SQLite backup, rolls back a killed writer and denies unknown schema or path', async () => {
  const path = root()
  const { d1 } = records()
  const store = open(path)
  const head = ok(createRevisionExchange(store).save(d1, null))
  await store.backupTo('backup-test.sqlite')
  const backup = createRevisionExchange(open(path, 'backup-test.sqlite'))
  expect(ok(backup.head(d1.entity))).toEqual(head)
  const module = new URL('../../../scripts/local-exchange/store.mjs', import.meta.url).href
  const child = spawn(process.execPath, ['--input-type=module', '-e', `import {openExchangeStore} from ${JSON.stringify(module)};
    const store = openExchangeStore(process.argv[1]);
    store.transaction(() => { store.insert('probe', 'uncommitted'); console.log('opened'); Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0); });`,
  path], { stdio: ['ignore', 'pipe', 'pipe'] })
  const exit = once(child, 'exit')
  try {
    await Promise.race([once(child.stdout, 'data'), exit.then(() => { throw new Error('child exited early') })])
    expect(store.read('probe')).toBeUndefined()
  } finally {
    child.kill('SIGKILL')
    await exit
  }
  expect(open(path).read('probe')).toBeUndefined()
  const db = new DatabaseSync(join(path, '.local/exchange/backup-test.sqlite'))
  db.exec('PRAGMA user_version=99')
  db.close()
  expect(() => openExchangeStore(path, 'backup-test.sqlite')).toThrow('VERSION')
  symlinkSync('revision.sqlite', join(path, '.local/exchange/symlink.sqlite'))
  expect(() => openExchangeStore(path, 'symlink.sqlite')).toThrow('PRIVATE_PATH')
}, 15000)

it('I17-V08 undoes only the current operation and advances epoch across F12 ABA', () => {
  const { d1, r1, doc } = records()
  const exchange = exchangeFor(open(root()))
  const initial = ok(exchange.save(d1, null))
  ok(exchange.save(r1, null))
  const request = plan(select(r1, 'source'), select(d1, 'table'))
  const first = ok(exchange.preview(request))
  const old = ok(exchange.preview(request))
  const head = ok(exchange.confirm(confirm(first))).head
  const undo = { entity: doc, operation: first.planId, revision: head.revision, epoch: head.epoch }
  code(exchange.undo({ ...undo, operation: old.planId }), 'ORDER')
  const restored = ok(exchange.undo(undo))
  expect(restored).toMatchObject({ revision: expected.undoRevision, epoch: 2, digest: initial.digest })
  code(exchange.undo(undo), 'STALE')
  code(exchange.confirm(confirm(old, 'd3')), 'STALE')
  expect(ok(exchange.restore({ entity: doc, revision: head.revision, digest: head.digest })).native.revision).toBe('d2')
})

it('I17-V09 runs all four logical consumers and four synthetic candidate pairings with no engine imports', () => {
  for (const { document, spreadsheet } of candidatePairs) {
    const { d1, r1 } = records(document, spreadsheet)
    const exchange = exchangeFor(open(root()))
    ok(exchange.save(d1, null))
    ok(exchange.save(r1, null))
    const inbound = ok(exchange.preview(plan(select(r1, 'source'), select(d1, 'table'))))
    const outbound = ok(exchange.preview(plan(select(d1, 'table'), select(r1, 'summary'))))
    expect(values(inbound.table)).toEqual(expected.copyR1)
    expect(independentShape(outbound.table)).toEqual(expected.structure)
    expect(outbound.table.cells[0].value).toEqual(literal)
  }
})

it('I17-V10 bounds active plans, reports unknown feature inventory and projects deterministic selections', () => {
  const { d1, r1 } = records()
  let now = 0
  const exchange = exchangeFor(open(root()), () => now)
  ok(exchange.save(d1, null))
  ok(exchange.save(r1, null))
  const request = plan(select(r1, 'source'), select(d1, 'table'))
  for (let index = 0; index < 100; index++) ok(exchange.preview(request))
  code(exchange.preview(request), 'LIMIT')
  now = 1800000
  ok(exchange.preview(request))
  const table = fixture('F02', 'input')
  for (let seed = 0; seed < 25; seed++) {
    const slot = (seed * 7) % 25
    const row = Math.floor(slot / 5)
    const col = slot % 5
    const selection = range(row, col, row, col)
    const args = { schemaVersion: 1, direction: 'DOC_TO_SHEET', table, selection, destination: selection,
      features: { completeness: 'UNKNOWN', entries: [] } }
    const result = projectTable(args)
    expect(result).toEqual(projectTable(args))
    const anchor = table.cells.find(cell => cell.row === row && cell.col === col && cell.rowSpan === 1 && cell.colSpan === 1)
    if (anchor) {
      const copy = ok(result)
      expect(copy.table.cells[0].value).toEqual(anchor.value)
      expect(copy.losses[0].code).toBe('FEATURE_UNKNOWN')
    } else code(result, 'TOPOLOGY')
  }
})
