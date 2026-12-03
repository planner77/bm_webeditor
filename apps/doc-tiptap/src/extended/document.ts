import type { CellStyle, Json, Loss, NeutralTable, Range, SnapshotScope } from '@bm/contracts'
import { failure, success } from '@bm/contracts'
import { closeHistory } from '@tiptap/pm/history'
import type { Node } from '@tiptap/pm/model'
import { TextSelection } from '@tiptap/pm/state'
import { CellSelection, findTable, selectionCell, TableMap } from '@tiptap/pm/tables'
import { assetReferences, localAssetExtension, prepareAsset } from '../export/local-asset'
import { fixtureContent, fixtureNeutralTable } from '../fixture-input'
import type { Events } from '../native'
import { TiptapDocument } from '../native'
import { docAExtendedEngine } from '../route'
import type { ClipboardNotice } from './clipboard'
import { ExcelClipboard, guardedDocumentCopy } from './clipboard'
import { decodeExtendedDraft, ExtendedDraft } from './draft'
import { cellRange, materialize, observeTable, TableMetadata } from './table'

export class ExtendedDocument extends TiptapDocument {
  #assetNotice: ClipboardNotice = { message: '', losses: [] }
  #notice: ClipboardNotice = { message: '', losses: [] }
  #draft: ExtendedDraft
  #clipboard: ExcelClipboard

  constructor(scope: SnapshotScope, events: Events) {
    const draft = new ExtendedDraft()
    const clipboard = new ExcelClipboard({
      paste: (table, losses, replace) => this.#paste(table, losses, replace),
      copy: () => this.#observe(),
    }, notice => this.#report(notice))
    super(scope, events, {
      engine: docAExtendedEngine, extensions: [TableMetadata, localAssetExtension(ref => draft.getAsset(ref))],
      readDraft: (scope, schema) => draft.read(scope, schema),
      decodeDraft: decodeExtendedDraft,
      referencesReady: content => [...assetReferences(content).values()].every(ref => !!draft.getAsset(ref)),
      clipboard: report => {
        const handlers = clipboard.handlers(report)
        return {
          ...handlers,
          paste: (view, event) => {
            const files = event.clipboardData?.files
            if (!files?.length) return handlers.paste(view, event)
            event.preventDefault()
            if (files.length === 1 && view.editable && !view.composing) void this.insertAsset(files[0], 'image/png')
            else this.#reportAsset('PNG 이미지 한 장을 편집 모드에서 붙여넣으세요.', true)
            return true
          },
        }
      },
      copyGuard: guardedDocumentCopy,
      fixtureContent: (caseId, size, schema) => {
        const table = fixtureNeutralTable(caseId, size)
        if (!table) return fixtureContent(caseId, size)
        const prepared = materialize(schema, table, caseId === 'F02-C01' ? 2 : 0)
        if (!prepared.ok) throw new Error('Invalid evaluation table')
        this.#report({ message: '평가 표 원본을 열었습니다.', losses: prepared.value.losses })
        return { type: 'doc', content: [prepared.value.table.toJSON()] }
      },
    })
    this.#draft = draft
    this.#clipboard = clipboard
    clipboard.checkCopyPermission()
  }

  get notice() { return this.#notice }
  get assetNotice() { return this.#assetNotice }
  #reportAsset(message: string, error = false) {
    this.#assetNotice = { message, error, losses: [] }
    this.events.refresh()
  }
  #report(notice: ClipboardNotice) {
    this.#notice = notice
    this.events.refresh()
  }

  override getCapabilities() {
    return { ...super.getCapabilities(), headings: 'EXTENDED', table: 'EXTENDED', clipboard: 'EXTENDED', snapshot: 'EXTENDED',
      typedCells: 'EXTENDED', neutralImport: 'EXTENDED', rowHeight: 'EXTENDED', attachment: 'EXTENDED' } as const
  }

  override dispose() {
    this.#draft.close()
    return super.dispose()
  }

  saveDraft() {
    if (this.editor) return this.#draft.save(this.scope, this.editor.state.doc, this.revision)
  }

  resetDraft() { return this.#draft.reset() }

  override checkSnapshotReferences(content: Node) { return this.#draft.checkAssets(content) }

  async insertAsset(file: File, mime: 'image/png' | 'text/plain') {
    const editor = this.editor
    if (!editor?.isEditable || editor.view.composing || !editor.state.selection.empty) {
      this.#reportAsset('편집 모드에서 삽입 위치에 커서를 놓으세요.', true)
      return
    }
    const { doc, selection } = editor.state
    const revision = this.revision
    const current = () => this.editor === editor && editor.isEditable && !editor.view.composing &&
      editor.state.doc === doc && editor.state.selection.eq(selection) && this.revision === revision
    try {
      const asset = await prepareAsset(file, mime)
      if (!current()) throw new Error('STALE')
      const node = editor.schema.nodes.localAsset.create({ reference: asset.ref })
      const insert = () => closeHistory(editor.state.tr).replaceSelectionWith(node, false)
      const validate = (tr: ReturnType<typeof insert>) => {
        if (!tr.docChanged || !assetReferences(tr.doc).has(asset.ref.id)) throw new Error('ASSET_POSITION')
        tr.doc.check()
      }
      validate(insert())
      await this.#draft.stageAsset(asset)
      if (!current()) {
        await this.#draft.discardStagedAsset(asset.ref)
        throw new Error('STALE')
      }
      const transaction = insert()
      validate(transaction)
      editor.view.dispatch(transaction)
      editor.view.dispatch(closeHistory(editor.state.tr))
      this.#reportAsset('로컬 파일을 삽입했습니다.')
    } catch {
      if (this.editor === editor) this.#reportAsset(
        '로컬 파일을 삽입할 수 없습니다. 파일 형식, 크기, 저장 공간과 현재 편집 위치를 확인하세요.', true,
      )
    }
  }

  override loadFixture(size: number) {
    try { return super.loadFixture(size) }
    catch {
      this.#report({ message: '평가 원본을 열 수 없습니다.', losses: [], error: true })
      return false
    }
  }

  get hasTable() { return Boolean(this.#selectedTable()) }
  get hasCells() { return this.editor?.state.selection instanceof CellSelection }

  #selectedTable() {
    const selection = this.editor?.state.selection
    if (!selection) return
    const table = findTable(selection.$from)
    if (!table || !(selection instanceof CellSelection) &&
        (selection.from <= table.pos || selection.to >= table.pos + table.node.nodeSize)) return
    if (selection instanceof CellSelection && findTable(selection.$headCell)?.pos !== table.pos) return
    return { ...table, selection: selection instanceof CellSelection
      ? cellRange(table.node, selection.$anchorCell.pos - table.start, selection.$headCell.pos - table.start)
      : undefined }
  }
  #observe(range?: Range) {
    if (!this.editor || this.editor.view.composing) return failure('BLOCKED')
    const selected = this.#selectedTable()
    return selected ? observeTable(selected.node, this.scope.engineVersion, range ?? selected.selection) : failure('INVALID')
  }

  override selectedTable() { return this.exportTable() }
  override exportTable(range?: Range) {
    const result = this.#observe(range)
    return result.ok ? success(result.value.table) : result
  }

  override importTable(table: NeutralTable) {
    return this.#insert(table)
  }

  #insert(table: NeutralTable, replace = false) {
    const editor = this.editor
    if (!editor?.isEditable || editor.view.composing) return failure('BLOCKED')
    const { state } = editor
    const { selection } = state
    const selected = this.#selectedTable()
    if (!replace && (selected || !selection.empty)) return failure('ORDER', ['selection'])
    const prepared = materialize(editor.schema, table)
    if (!prepared.ok) return prepared
    const { losses } = prepared.value
    const transaction = closeHistory(state.tr)
    if (replace) {
      if (!selected?.selection || !this.hasCells) return failure('ORDER', ['selection'])
      const existing = observeTable(selected.node, this.scope.engineVersion, selected.selection)
      const map = TableMap.get(selected.node)
      const { table: incoming } = prepared.value
      if (!existing.ok) return existing
      const anchors = new Map(table.cells.map(cell => [cell.row * table.cols + cell.col, cell]))
      if (existing.value.table.rows !== table.rows || existing.value.table.cols !== table.cols ||
          existing.value.table.cells.some(cell => {
            const other = anchors.get(cell.row * table.cols + cell.col)
            return !other || other.rowSpan !== cell.rowSpan || other.colSpan !== cell.colSpan
          })) {
        return failure('TOPOLOGY', ['selection'])
      }
      if (!confirm('선택한 ' + table.rows + ' × ' + table.cols + ' 셀의 값과 서식을 바꿀까요?')) return failure('ORDER', ['cancelled'])
      if (editor.state !== state) return failure('STALE')
      if (table.rowHeights || table.colWidths) losses.push({
        code: 'DIMENSION_NOT_APPLIED', field: 'dimensions', severity: 'warning', action: 'keep-existing-table-dimensions',
      })
      const incomingMap = TableMap.get(incoming)
      const edits = existing.value.table.cells.map(cell => ({
        offset: map.map[(selected.selection!.startRow + cell.row) * map.width + selected.selection!.startCol + cell.col],
        node: incoming.nodeAt(incomingMap.map[cell.row * incomingMap.width + cell.col])!,
      })).sort((a, b) => b.offset - a.offset)
      for (const { offset, node } of edits) {
        const previous = selected.node.nodeAt(offset)!
        const position = selected.start + offset
        transaction.replaceWith(position, position + previous.nodeSize,
          previous.type.create({ ...node.attrs, colwidth: previous.attrs.colwidth }, node.content))
      }
    } else {
      try { transaction.replaceSelectionWith(prepared.value.table, false) }
      catch { return failure('INVALID', ['selection']) }
    }
    if (!transaction.docChanged || editor.state !== state) return failure('STALE')
    if (!replace) {
      // A schema fit may drop a node in an incompatible container. Apply only if the exact table survived.
      let added = false
      transaction.doc.descendants(node => { if (node === prepared.value.table) added = true })
      if (!added) return failure('UNSUPPORTED', ['selection'])
    }
    editor.view.dispatch(transaction)
    editor.view.dispatch(closeHistory(editor.state.tr))
    return this.applied(losses)
  }

  #paste(table: NeutralTable, losses: readonly Loss[], replace: boolean) {
    const result = this.#insert(table, replace)
    this.#report(result.ok ? { message: 'Excel 표를 적용했습니다.', losses: [...losses, ...result.value.losses] } :
      { message: result.error.path.includes('cancelled') ? '표 변경을 취소했습니다.' :
        '현재 위치에 표를 적용할 수 없습니다. (' + result.error.code + ')',
        error: !result.error.path.includes('cancelled'), losses: [] })
  }

  pasteExcel(event: MouseEvent, replace = false) {
    if (this.editor) this.#clipboard.arm(this.editor.view, replace, event)
  }

  copyExcel(event: MouseEvent, cut = false) {
    const editor = this.editor
    if (!editor || editor.view.composing) return
    if (!cut) { void this.#clipboard.write(event); return }
    const { state } = editor
    const selected = this.#selectedTable()
    if (!editor.isEditable || !selected?.selection) return
    const selection = state.selection as CellSelection
    const cells: { node: Node; pos: number }[] = []
    selection.forEachCell((node, pos) => cells.push({ node, pos }))
    void this.#clipboard.write(event, () => {
      if (this.editor !== editor || !editor.isEditable || editor.view.composing || editor.state.doc !== state.doc ||
          !editor.state.selection.eq(selection)) return false
      const transaction = closeHistory(editor.state.tr)
      for (const { node, pos } of cells.sort((a, b) => b.pos - a.pos)) {
        transaction.replaceWith(pos, pos + node.nodeSize,
          node.type.create({ ...node.attrs, origin: null }, editor.schema.nodes.paragraph.create()))
      }
      editor.view.dispatch(transaction)
      editor.view.dispatch(closeHistory(editor.state.tr))
      return true
    })
  }

  updateCells(field: 'fill' | 'borders' | 'verticalAlign', value: string) {
    const editor = this.editor
    if (!editor?.isEditable || editor.view.composing || !this.hasTable) return
    const next: CellStyle = {}
    if (field === 'fill' && /^#[\da-f]{6}$/i.test(value)) next.fill = value
    else if (field === 'verticalAlign' && ['top', 'middle', 'bottom'].includes(value)) next.verticalAlign = value as CellStyle['verticalAlign']
    else if (field === 'borders' && (value === 'solid' || value === 'dashed')) {
      const edge = { style: value, widthPx: 1, color: '#456270' } as const
      next.borders = { top: edge, right: edge, bottom: edge, left: edge }
    } else if (value !== 'clear') return
    const { state } = editor
    const transaction = closeHistory(state.tr)
    const update = (node: Node, pos: number) => {
      const presentation = { ...node.attrs.presentation }
      delete presentation[field]
      Object.assign(presentation, next)
      transaction.setNodeMarkup(pos, undefined, { ...node.attrs, presentation: Object.keys(presentation).length ? presentation : null })
    }
    if (state.selection instanceof CellSelection) state.selection.forEachCell(update)
    else {
      const cell = selectionCell(state)
      if (cell.nodeAfter) update(cell.nodeAfter, cell.pos)
    }
    if (transaction.docChanged) editor.view.dispatch(transaction)
    editor.view.focus()
  }

  setRowHeight(heightPx: number | null) {
    const editor = this.editor
    const selected = this.#selectedTable()
    if (!editor?.isEditable || editor.view.composing || !selected ||
        heightPx !== null && (!Number.isInteger(heightPx) || heightPx < 1 || heightPx > 4096)) return
    const { state } = editor
    const map = TableMap.get(selected.node)
    const { top, bottom } = selected.selection ? { top: selected.selection.startRow, bottom: selected.selection.endRow + 1 } :
      map.findCell(selectionCell(state).pos - selected.start)
    const transaction = closeHistory(state.tr)
    selected.node.forEach((row, offset, index) => {
      if (index >= top && index < bottom && row.attrs.heightPx !== heightPx) {
        transaction.setNodeMarkup(selected.start + offset, undefined, { ...row.attrs, heightPx })
      }
    })
    if (transaction.docChanged) editor.view.dispatch(transaction)
    editor.view.focus()
  }

  get activeHeading() {
    const { $from } = this.editor?.state.selection ?? {}
    if (!$from || $from.depth !== 1 || $from.parent.type.name !== 'heading') return undefined
    return { node: $from.parent, position: $from.before(), index: $from.index(0), offset: $from.parentOffset }
  }

  editHeading(action: 'up' | 'down' | 'remove-empty') {
    const editor = this.editor
    const heading = this.activeHeading
    if (!editor?.isEditable || editor.view.composing || !heading || !editor.state.selection.empty) return
    const { state } = editor
    const { node, position, index, offset } = heading
    const transaction = closeHistory(state.tr)
    if (action === 'remove-empty') {
      if (node.content.size) return
      transaction.replaceWith(position, position + node.nodeSize, editor.schema.nodes.paragraph.create())
    } else {
      const direction = action === 'up' ? -1 : 1
      let target = index + direction
      while (target >= 0 && target < state.doc.childCount && state.doc.child(target).type.name !== 'heading') target += direction
      if (target < 0 || target >= state.doc.childCount) return
      const sibling = state.doc.child(target)
      let anchor = 0
      for (let at = 0; at < target; at++) anchor += state.doc.child(at).nodeSize
      if (direction > 0) anchor += sibling.nodeSize
      transaction.delete(position, position + node.nodeSize)
      const mapped = transaction.mapping.map(anchor)
      transaction.insert(mapped, node)
      transaction.setSelection(TextSelection.create(transaction.doc, mapped + 1 + offset))
    }
    editor.view.dispatch(transaction)
    editor.view.dispatch(closeHistory(editor.state.tr))
    editor.view.focus()
  }

  override can(command: string, value: Json = null) {
    return command === 'insertTable' && this.hasTable ? false : super.can(command, value)
  }

  override command(command: string, value: Json) {
    if (command === 'insertTable' && this.hasTable) return failure('UNSUPPORTED')
    return super.command(command, value)
  }
}
