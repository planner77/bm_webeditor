import { Editor, getSchema } from '@tiptap/core'
import type { Extensions, JSONContent } from '@tiptap/core'
import type { Node, Schema } from '@tiptap/pm/model'
import type { EditorProps, EditorView } from '@tiptap/pm/view'
import StarterKit from '@tiptap/starter-kit'
import { TableKit } from '@tiptap/extension-table'
import { TableOfContents } from '@tiptap/extension-table-of-contents'
import type { TableOfContentData } from '@tiptap/extension-table-of-contents'
import { TextStyleKit } from '@tiptap/extension-text-style'
import { TextAlign } from '@tiptap/extension-text-align'
import { Highlight } from '@tiptap/extension-highlight'
import { Image } from '@tiptap/extension-image'
import { closeHistory } from '@tiptap/pm/history'
import { findTable, TableMap } from '@tiptap/pm/tables'
import { getDocANativeCase } from '@bm/fixtures'
import { canonicalJson, failure, success, validateTable } from '@bm/contracts'
import type { AnchorCell, DocumentAdapter, Json, LossReport, MountRequest, NativeSnapshot, NeutralTable, Range, SnapshotScope } from '@bm/contracts'
import { clipboardBoundary, preventUnsafeNativeCopy, safeLink } from './clipboard-boundary'
import type { Draft } from './draft'
import { blocked, decodeDraft, draftKey, readDraft, snapshotOf, startContent, storeDraft } from './draft'
import { fixtureContent } from './fixture-input'
import { docANativeEngine } from './route'

const levels = [1, 2, 3, 4, 5, 6] as const

function nativeExtensions(outline: (items: TableOfContentData) => void): Extensions {
  return [
    StarterKit.configure({
      heading: { levels: [...levels] },
      link: {
        autolink: false, linkOnPaste: false, openOnClick: false, enableClickSelection: false,
        isAllowedUri: safeLink, HTMLAttributes: { target: null, rel: null, class: null },
      },
      trailingNode: false,
    }),
    TableKit.configure({ table: { resizable: true, renderWrapper: true } }),
    TableOfContents.configure({ onUpdate: outline }),
    TextStyleKit.configure({ backgroundColor: false, lineHeight: false }),
    TextAlign.configure({ types: ['heading', 'paragraph'] }),
    Highlight.configure({ multicolor: true }),
    Image.configure({ allowBase64: false }),
  ]
}

type Commands = ReturnType<Editor['chain']>
const simpleCommands = [
  'toggleBold', 'toggleItalic', 'toggleUnderline', 'toggleStrike', 'toggleBulletList', 'toggleOrderedList',
  'toggleBlockquote', 'toggleHighlight', 'setParagraph', 'unsetLink', 'addRowBefore', 'addRowAfter',
  'deleteRow', 'addColumnBefore', 'addColumnAfter', 'deleteColumn', 'mergeCells', 'splitCell',
  'toggleHeaderRow', 'toggleHeaderColumn', 'deleteTable', 'undo', 'redo',
] as const

function runCommand(chain: Commands, name: string, value: Json) {
  const simple = simpleCommands.find(command => command === name)
  if (simple && value === null) return chain[simple]().run()
  if (name === 'insertTable' && value === null) return chain.insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()
  if (name === 'toggleHeading') {
    const level = levels.find(level => level === value)
    return level !== undefined && chain.toggleHeading({ level }).run()
  }
  if (typeof value !== 'string') return false
  if (name === 'setLink' && safeLink(value)) return chain.setLink({ href: value }).run()
  if (name === 'setTextAlign' && ['left', 'center', 'right', 'justify'].includes(value)) return chain.setTextAlign(value).run()
  if (name === 'setFontFamily' && ['sans-serif', 'serif', 'monospace'].includes(value)) return chain.setFontFamily(value).run()
  if (name === 'setFontSize' && ['10pt', '12pt', '14pt', '18pt'].includes(value)) return chain.setFontSize(value).run()
  if (name === 'setColor' && /^#[\da-f]{6}$/i.test(value)) return chain.setColor(value).run()
  return false
}

export type Events = {
  update: (editor: Editor, revision: number) => void
  refresh: () => void
  outline: (items: TableOfContentData) => void
  blocked: (message: string) => void
  composition?: (active: boolean) => void
}

export interface DocumentPolicy {
  engine: Pick<SnapshotScope, 'engineId' | 'engineVersion' | 'mode'>
  extensions?: Extensions
  readDraft: (scope: SnapshotScope, schema: Schema) => Draft | Promise<Draft>
  decodeDraft: typeof decodeDraft
  referencesReady?: (content: Node) => boolean
  clipboard: (report: Events['blocked']) => NonNullable<EditorProps['handleDOMEvents']>
  copyGuard: (view: EditorView, report: Events['blocked']) => () => void
  fixtureContent: (caseId: string, size: number, schema: Schema) => string | JSONContent
}

const nativePolicy: DocumentPolicy = {
  engine: docANativeEngine,
  readDraft: (scope, schema) => readDraft(window.sessionStorage, scope, schema),
  decodeDraft,
  clipboard: clipboardBoundary,
  copyGuard: preventUnsafeNativeCopy,
  fixtureContent,
}

export abstract class TiptapDocument implements DocumentAdapter<HTMLElement> {
  editor: Editor | null = null
  revision = 1
  restoreBlocked = false
  restored = false
  #mounting = false
  #disposed = false
  #outline: TableOfContentData = []
  #restoring: number | undefined
  #removeCopyGuard: (() => void) | undefined

  constructor(readonly scope: SnapshotScope, readonly events: Events, private readonly policy: DocumentPolicy) {}

  abstract saveDraft(): void | Promise<void>
  abstract resetDraft(): void | Promise<void>

  async mount({ host, mode, fixture, readOnly }: MountRequest<HTMLElement>) {
    const expected = getDocANativeCase(this.scope.fixture.caseId)
    const engine = this.policy.engine
    if (this.editor || this.#mounting || this.#disposed || !expected || mode !== engine.mode || this.scope.mode !== mode ||
        this.scope.engineId !== engine.engineId || this.scope.engineVersion !== engine.engineVersion ||
        [this.scope.fixture, fixture].some(ref => ref.caseId !== expected.caseId || ref.hash !== expected.hash ||
          ref.fixtureVersion !== expected.fixtureVersion)) return failure('BLOCKED')
    this.#mounting = true
    try {
      let compositionPending = false
      const extensions = nativeExtensions(items => {
        this.#outline = items
        this.events.outline(items)
      })
      extensions.push(...(this.policy.extensions ?? []))
      let draft
      try {
        const read = this.policy.readDraft(this.scope, getSchema(extensions))
        draft = read instanceof Promise ? await read : read
      } catch { draft = blocked() }
      if (this.#disposed) return failure('BLOCKED')
      this.restoreBlocked = draft.kind === 'blocked'
      this.restored = draft.kind === 'restored'
      this.revision = draft.kind === 'restored' ? draft.revision : 1
      const editable = !readOnly && !this.restoreBlocked
      this.editor = new Editor({
        element: host, extensions, editable,
        content: draft.kind === 'restored' ? draft.content.toJSON() : startContent(expected),
        injectCSS: false,
        enableInputRules: ['bulletList', 'orderedList', 'blockquote', 'heading', 'bold', 'italic', 'strike', 'code', 'codeBlock', 'highlight'],
        editorProps: {
          attributes: { role: 'textbox', 'aria-label': '문단 편집', 'aria-multiline': 'true', 'aria-readonly': String(!editable) },
          handleDOMEvents: {
            ...this.policy.clipboard(this.events.blocked),
            compositionstart: () => {
              this.events.composition?.(true)
              return false
            },
            compositionend: () => {
              requestAnimationFrame(() => {
                const editor = this.editor
                if (!editor || editor.isDestroyed) return
                this.events.refresh()
                if (editor.view.composing) return
                if (compositionPending && editor.isEditable) {
                  compositionPending = false
                  this.events.update(editor, this.revision)
                }
                this.events.composition?.(false)
              })
              return false
            },
          },
        },
        onTransaction: this.events.refresh,
        onUpdate: ({ editor, transaction }) => {
          if (this.editor !== editor || !editor.isEditable || !transaction.docChanged) return
          this.revision = this.#restoring ?? this.revision + 1
          compositionPending = editor.view.composing
          if (!compositionPending) this.events.update(editor, this.revision)
        },
      })
      this.#removeCopyGuard = this.policy.copyGuard(this.editor.view, this.events.blocked)
      return success({ state: 'mounted' as const })
    } catch {
      this.dispose()
      host.replaceChildren()
      return failure('INVALID')
    } finally { this.#mounting = false }
  }

  dispose() {
    this.#disposed = true
    const editor = this.editor
    this.editor = null
    this.#outline = []
    this.#removeCopyGuard?.()
    this.#removeCopyGuard = undefined
    editor?.destroy()
    return success({ state: 'disposed' as const })
  }

  getCapabilities(): ReturnType<DocumentAdapter['getCapabilities']> {
    return {
      headings: 'NATIVE', outline: 'NATIVE', table: 'NATIVE', clipboard: 'NATIVE', snapshot: 'NATIVE',
      richText: 'NATIVE', neutralImport: 'UNSUPPORTED', typedCells: 'UNSUPPORTED', stickyHeader: 'UNSUPPORTED',
      rowHeight: 'UNSUPPORTED', attachment: 'UNSUPPORTED',
    } as const satisfies ReturnType<DocumentAdapter['getCapabilities']>
  }

  getNativeSnapshot() {
    return this.editor && !this.restoreBlocked
      ? success(snapshotOf(this.scope, this.editor.state.doc, this.revision)) : failure('BLOCKED')
  }

  decodeSnapshot(snapshot: unknown) {
    return this.editor ? this.policy.decodeDraft(snapshot, this.scope, this.editor.schema) : failure('BLOCKED')
  }

  async checkSnapshotReferences(_content: Node) {}

  applyImportedSnapshot(snapshot: NativeSnapshot, expectedRevision: number) {
    const editor = this.editor
    if (!editor?.isEditable || editor.view.composing) return failure('BLOCKED')
    if (this.revision !== expectedRevision) return failure('STALE')
    return this.replaceSnapshot({ ...snapshot, revision: 'r' + (expectedRevision + 1) }, true)
  }

  setNativeSnapshot(snapshot: NativeSnapshot) {
    return this.replaceSnapshot(snapshot, false)
  }

  private replaceSnapshot(snapshot: NativeSnapshot, isolateHistory: boolean) {
    const editor = this.editor
    if (!editor?.isEditable) return failure('BLOCKED')
    const draft = this.policy.decodeDraft(snapshot, this.scope, editor.schema)
    if (!draft.ok) return draft
    if (this.policy.referencesReady?.(draft.value.content) === false) return failure('INVALID')
    if (draft.value.revision <= this.revision) return failure('STALE')
    if (editor.state.doc.eq(draft.value.content)) return failure('INVALID')
    this.#restoring = draft.value.revision
    try {
      const command = editor.chain()
      if (isolateHistory) command.command(({ tr }) => { closeHistory(tr); return true })
      if (!command.setContent(draft.value.content, { errorOnInvalidContent: true }).run()) return failure('INVALID')
      if (isolateHistory) editor.view.dispatch(closeHistory(editor.state.tr))
      return success({ revision: 'r' + this.revision })
    } finally { this.#restoring = undefined }
  }

  can(command: string, value: Json = null) {
    const editor = this.editor
    return Boolean(editor?.isEditable && !editor.view.composing && runCommand(editor.can().chain(), command, value))
  }

  command(command: string, value: Json) {
    const editor = this.editor
    if (!editor?.isEditable || editor.view.composing) return failure('BLOCKED')
    const before = editor.state
    const chain = editor.chain().focus()
    if (command !== 'undo' && command !== 'redo') chain.command(({ tr }) => { closeHistory(tr); return true })
    if (!runCommand(chain, command, value)) return failure('UNSUPPORTED')
    const after = editor.state
    const marks = (state: typeof before) => canonicalJson((state.storedMarks?.map(mark => mark.toJSON()) ?? []) as Json)
    return !before.doc.eq(after.doc) || marks(before) !== marks(after)
      ? success({ changed: true as const }) : failure('INVALID')
  }

  loadFixture(size: number) {
    const editor = this.editor
    if (!editor?.isEditable || editor.view.composing) return false
    const content = this.policy.fixtureContent(this.scope.fixture.caseId, size, editor.schema)
    const loaded = editor.chain().focus().command(({ tr }) => { closeHistory(tr); return true }).setContent(content).run()
    if (loaded) editor.commands.command(({ tr }) => { closeHistory(tr); return true })
    return loaded
  }

  headingOutline() {
    if (!this.editor) return failure('BLOCKED')
    return success(this.#outline.flatMap(item => {
      const level = levels.find(level => level === item.originalLevel)
      return level === undefined ? [] : [{ level, label: item.textContent, anchor: item.id }]
    }))
  }

  goToHeading(anchor: string) {
    const editor = this.editor
    const target = this.#outline.find(item => item.id === anchor)
    if (!editor || !target || editor.view.composing) return
    editor.commands.setTextSelection(target.pos + 1)
    editor.view.focus()
    target.dom.scrollIntoView({ block: 'nearest' })
  }

  selectedTable() {
    return this.observeTable()
  }

  importTable(_table: NeutralTable): ReturnType<DocumentAdapter['importTable']> { return failure('UNSUPPORTED') }

  protected applied(losses: LossReport) {
    return success({ revision: 'r' + this.revision, losses })
  }

  exportTable(range: Range) {
    return this.observeTable(range)
  }

  private observeTable(range?: Range) {
    if (!this.editor) return failure('BLOCKED')
    const table = findTable(this.editor.state.selection.$from)?.node
    if (!table) return failure('INVALID')
    const map = TableMap.get(table)
    if (map.problems?.length) return failure('TOPOLOGY')
    const actualRange = { startRow: 0, startCol: 0, endRow: map.height - 1, endCol: map.width - 1 }
    if (range && Object.entries(actualRange).some(([key, value]) => range[key as keyof Range] !== value)) {
      return failure('UNSUPPORTED')
    }
    const cells: AnchorCell[] = []
    for (const offset of new Set(map.map)) {
      const cell = table.nodeAt(offset)
      if (!cell) return failure('TOPOLOGY')
      const { top, left, bottom, right } = map.findCell(offset)
      cells.push({
        row: top, col: left, rowSpan: bottom - top, colSpan: right - left,
        value: { kind: 'text', value: cell.textBetween(0, cell.content.size, '\n', '\n'),
          typeConfidence: 'UNKNOWN', provenance: 'native-document-text' },
      })
    }
    return validateTable({ schemaVersion: 1, rows: map.height, cols: map.width, cells,
      source: { kind: 'NATIVE', engineId: 'DOC-A', mode: 'NATIVE', provenance: 'native-observation',
        version: this.scope.engineVersion, range: actualRange },
    })
  }

  setReadOnly(readOnly: boolean) {
    const editor = this.editor
    if (!editor || editor.view.composing || !readOnly && this.restoreBlocked) return failure('BLOCKED')
    editor.setEditable(!readOnly, false)
    editor.view.dom.setAttribute('aria-readonly', String(readOnly))
    return success({ readOnly })
  }

  undo() { return this.history('undo') }
  redo() { return this.history('redo') }

  private history(command: 'undo' | 'redo') {
    const result = this.command(command, null)
    return result.ok ? success({ revision: 'r' + this.revision }) : result
  }
}

export class NativeDocument extends TiptapDocument {
  constructor(scope: SnapshotScope, events: Events) { super(scope, events, nativePolicy) }
  saveDraft() { if (this.editor) storeDraft(window.sessionStorage, this.scope, this.editor.state.doc, this.revision) }
  resetDraft() { window.sessionStorage.removeItem(draftKey(this.scope)) }
}
