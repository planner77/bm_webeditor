import type { EditorView } from '@tiptap/pm/view'
import { CellSelection } from '@tiptap/pm/tables'
import { clipboardMimeTypes } from '@bm/contracts'
import type { Loss, NeutralTable, Result } from '@bm/contracts'
import { createClipboardAdapter } from '@bm/exchange'
import { readPaste, writeCopy } from '@bm/exchange/browser'
import { clipboardBoundary } from '../clipboard-boundary'

export type ClipboardNotice = { message: string; losses: readonly Loss[]; error?: boolean }
type TablePort = {
  paste: (table: NeutralTable, losses: readonly Loss[], replace: boolean) => void
  copy: () => Result<{ table: NeutralTable; losses: Loss[] }>
}

const isTable = (data: DataTransfer | null) => data !== null &&
  (data.types.includes('text/tab-separated-values') ||
    /<\s*(?:table|thead|tbody|tfoot|tr|td|th)\b/i.test(data.getData('text/html')))

function dangerousText(text: string) {
  if (text.length > 2 * 1024 * 1024) return true
  return text.split(/[\t\r\n]/).some(part => {
    const normalized = part.normalize('NFKC').replace(/^[\p{White_Space}\p{Cf}\p{Cc}]+/u, '')
    return /^[=+@-]/.test(normalized) &&
      !/^[+-](?:\d+(?:[.,]\d+)*|[.,]\d+)(?:e[+-]?\d+)?%?$/i.test(normalized.trimEnd())
  })
}

export function guardedDocumentCopy(view: EditorView, report: (message: string) => void) {
  const owner = view.dom.ownerDocument
  const guard = (event: Event) => {
    if (view.state.selection instanceof CellSelection && event.target instanceof Node &&
        view.dom.contains(event.target)) return
    const selected = owner.getSelection()
    if (!selected?.rangeCount || !selected.getRangeAt(0).intersectsNode(view.dom)) return
    if (event.type === 'cut' && !view.editable || dangerousText(selected.toString())) {
      event.preventDefault()
      event.stopPropagation()
      report('선택 영역을 안전하게 복사하려면 표 복사 명령을 사용하세요.')
    }
  }
  owner.addEventListener('copy', guard, true)
  owner.addEventListener('cut', guard, true)
  return () => {
    owner.removeEventListener('copy', guard, true)
    owner.removeEventListener('cut', guard, true)
  }
}

export class ExcelClipboard {
  #target?: { view: EditorView; replace: boolean; focus: HTMLElement | null; permission?: PermissionStatus }
  #writePermission?: PermissionStatus

  constructor(private readonly port: TablePort, private readonly report: (notice: ClipboardNotice) => void) {}

  #problem(message: string, event?: Event) {
    event?.preventDefault()
    this.report({ message, losses: [], error: true })
    return true
  }

  checkCopyPermission() {
    void navigator.permissions?.query({ name: 'clipboard-write' as PermissionName }).then(
      permission => { this.#writePermission = permission }, () => {})
  }

  arm(view: EditorView, replace: boolean, event: MouseEvent) {
    if (!view.editable || view.composing) return
    if (!event.isTrusted || !isSecureContext || !navigator.permissions) {
      this.#problem('브라우저에서 클립보드 읽기 권한을 확인할 수 없습니다.')
      return
    }
    const target = { view, replace, focus: document.activeElement instanceof HTMLElement ? document.activeElement : null,
      permission: undefined as PermissionStatus | undefined }
    this.#target = target
    view.focus()
    this.report({ message: '클립보드 읽기 권한을 확인하는 중입니다.', losses: [] })
    const query = () => navigator.permissions.query({ name: 'clipboard-read' as PermissionName })
    const denied = () => {
      if (this.#target !== target) return
      this.#target = undefined
      this.#problem('브라우저에서 사이트의 클립보드 읽기를 허용한 뒤 다시 시도하세요.')
    }
    const prepare = async () => {
      let permission = await query()
      if (this.#target !== target) return
      if (permission.state === 'prompt' && navigator.userActivation.isActive && navigator.clipboard?.read) {
        this.report({ message: '브라우저의 클립보드 읽기 요청을 확인하세요.', losses: [] })
        // This explicit user action requests permission. Only the next paste event supplies data to the editor.
        await navigator.clipboard.read()
        permission = await query()
      }
      if (this.#target !== target) return
      if (permission.state !== 'granted') { denied(); return }
      target.permission = permission
      view.focus()
      this.report({ message: 'Ctrl+V 또는 브라우저 메뉴로 Excel 표를 붙여넣으세요. Esc로 취소합니다.', losses: [] })
    }
    void prepare().catch(denied)
  }

  cancel() {
    const target = this.#target
    if (!target) return false
    this.#target = undefined
    if (target.focus?.isConnected) target.focus.focus()
    this.report({ message: 'Excel 표 붙여넣기를 취소했습니다.', losses: [] })
    return true
  }

  handlers(reportNative: (message: string) => void) {
    const native = clipboardBoundary(reportNative)
    return {
      paste: (view: EditorView, event: ClipboardEvent) => {
        if (view.composing) return this.#problem('입력 조합을 마친 뒤 붙여넣으세요.', event)
        const target = this.#target
        this.#target = undefined
        if (!target) {
          if (isTable(event.clipboardData)) return this.#problem('Excel 표 붙여넣기를 먼저 선택하세요.', event)
          if (dangerousText(event.clipboardData?.getData('text/plain') ?? '')) return this.#problem('수식으로 해석될 수 있는 입력을 차단했습니다.', event)
          return native.paste(view, event)
        }
        event.preventDefault()
        if (target.view !== view || !view.editable || !event.cancelable ||
            event.clipboardData?.types.some(type => !(clipboardMimeTypes as readonly string[]).includes(type))) {
          return this.#problem('현재 표 붙여넣기 요청을 적용할 수 없습니다.')
        }
        const payload = readPaste(event, 'EXCEL', target.permission?.state ?? 'unknown')
        if (!payload.ok) return this.#problem('브라우저에서 이 붙여넣기를 허용하지 않았습니다. (' + payload.error.code + ')')
        const parsed = createClipboardAdapter({ kind: 'EXCEL', evidence: 'USER_DECLARED' }).extract(payload.value, 'EXTENDED')
        if (!parsed.ok) return this.#problem('Excel 표를 가져오지 못했습니다. (' + parsed.error.code + ')')
        this.port.paste(parsed.value.table, parsed.value.losses, target.replace)
        return true
      },
      copy: (view: EditorView, event: ClipboardEvent) => {
        if (!(view.state.selection instanceof CellSelection)) return native.copy(view, event)
        if (view.composing) return this.#problem('입력 조합 중에는 표를 복사할 수 없습니다.', event)
        const result = this.port.copy()
        if (!result.ok) return this.#problem('선택 표를 복사할 수 없습니다. (' + result.error.code + ')', event)
        const written = writeCopy(event, result.value.table, 'EXTENDED', this.#writePermission?.state ?? 'unknown')
        if (!written.ok) return this.#problem('표 복사 버튼을 사용하거나 브라우저 권한을 확인하세요. (' + written.error.code + ')', event)
        this.report({ message: '선택 표를 복사했습니다.', losses: [...result.value.losses, ...written.value.losses] })
        return true
      },
      cut: (view: EditorView, event: ClipboardEvent) => view.state.selection instanceof CellSelection
        ? this.#problem('표 셀을 잘라내려면 선택 표 잘라내기 버튼을 사용하세요.', event)
        : native.cut(view, event),
      drop: (view: EditorView, event: DragEvent) => isTable(event.dataTransfer) ||
        event.dataTransfer && dangerousText(event.dataTransfer.getData('text/plain'))
        ? this.#problem('표를 붙여넣으려면 Excel 표 붙여넣기를 사용하세요.', event)
        : native.drop(view, event),
      keydown: (view: EditorView, event: KeyboardEvent) => {
        if (view.composing || event.isComposing || event.key !== 'Escape' || !this.cancel()) return false
        event.preventDefault()
        return true
      },
    }
  }

  async write(event: MouseEvent, clear?: () => boolean) {
    if (!event.isTrusted || !isSecureContext || !navigator.userActivation.isActive || !navigator.clipboard?.write) {
      this.#problem('현재 브라우저에서 표 복사 요청을 허용하지 않았습니다.')
      return
    }
    const result = this.port.copy()
    const serialized = result.ok ? createClipboardAdapter().serialize(result.value.table, 'EXTENDED') : result
    if (!result.ok || !serialized.ok) {
      this.#problem('선택한 표를 안전하게 복사할 수 없습니다.')
      return
    }
    const { payload, losses } = serialized.value
    try {
      await navigator.clipboard.write([new ClipboardItem({
        'text/html': new Blob([payload.content['text/html']!], { type: 'text/html' }),
        'text/plain': new Blob([payload.content['text/plain']!], { type: 'text/plain' }),
      })])
    } catch {
      this.#problem('클립보드 쓰기를 완료하지 못했습니다. 브라우저 권한을 확인하세요.')
      return
    }
    this.report({
      message: clear ? clear() ? '선택 표를 잘라냈습니다.' : '표를 복사했습니다. 편집 상태가 변경되어 셀은 그대로입니다.' :
        '선택 표를 복사했습니다.',
      losses: [...result.value.losses, ...losses],
    })
  }
}
