import { useEffect, useRef, useState } from 'react'
import type { MouseEvent } from 'react'
import { Editor } from '@tiptap/core'
import StarterKit from '@tiptap/starter-kit'
import { StatusLine } from '@bm/ui'
import { ComponentFeedbackButton, FeedbackWorkspace } from '@bm/ui/feedback'
import { blocked, hubUrl, readDraft, scope, startContent, storageKey, storeDraft } from './draft'

const extensions = [StarterKit.configure({
  blockquote: false, bold: false, bulletList: false, code: false, codeBlock: false, dropcursor: false,
  gapcursor: false, hardBreak: false, heading: false, horizontalRule: false, italic: false,
  link: false, listItem: false, listKeymap: false, orderedList: false, strike: false,
  underline: false, trailingNode: false,
})]

export function DocumentEditor() {
  const host = useRef<HTMLDivElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const editor = useRef<Editor | null>(null)
  const reset = useRef<HTMLButtonElement>(null)
  const pending = useRef(false)
  const revision = useRef(0)
  const leaving = useRef(false)
  const [generation, setGeneration] = useState(0)
  const [message, setMessage] = useState('편집기를 여는 중입니다.')
  const [problem, setProblem] = useState(false)
  const [canEdit, setCanEdit] = useState(false)
  const [mountFailed, setMountFailed] = useState(false)

  useEffect(() => {
    const element = host.current
    if (!element) return
    let disposed = false
    let instance: Editor | undefined
    const dispose = () => {
      if (disposed) return
      disposed = true
      const current = instance
      editor.current = null
      if (current && !current.isDestroyed) {
        current.destroy()
        element.dispatchEvent(new CustomEvent('bm:editor-disposed', { bubbles: true }))
      }
    }
    try {
      let draft
      try { draft = readDraft(window.sessionStorage) } catch { draft = blocked() }
      revision.current = draft.kind === 'restored' ? draft.revision : 0
      const editable = draft.kind !== 'blocked'
      instance = new Editor({
        element,
        extensions,
        editable,
        content: draft.kind === 'restored' ? draft.content : startContent(),
        injectCSS: false,
        editorProps: { attributes: { role: 'textbox', 'aria-label': '문단 편집', 'aria-multiline': 'true', 'aria-readonly': String(!editable) } },
        onUpdate: ({ editor: current }) => {
          if (disposed || editor.current !== current || !editable) return
          save(current)
        },
      })
      editor.current = instance
      setMountFailed(false)
      setCanEdit(editable)
      setProblem(!editable)
      setMessage(draft.kind === 'blocked' ? draft.message : draft.kind === 'restored' ? '이 탭의 초안을 복원했습니다.' : '편집할 수 있습니다.')
    } catch {
      element.replaceChildren()
      setMountFailed(true)
      setCanEdit(false)
      setProblem(true)
      setMessage('편집기를 열지 못했습니다. 다시 시도하거나 비교 화면으로 돌아가세요.')
    }

    const onPageHide = () => dispose()
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted && disposed) {
        pending.current = false
        leaving.current = false
        setGeneration(value => value + 1)
      }
    }
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!pending.current || leaving.current) return
      event.preventDefault()
      event.returnValue = true
    }
    window.addEventListener('pagehide', onPageHide)
    window.addEventListener('pageshow', onPageShow)
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => {
      window.removeEventListener('pagehide', onPageHide)
      window.removeEventListener('pageshow', onPageShow)
      window.removeEventListener('beforeunload', onBeforeUnload)
      dispose()
    }
  }, [generation])

  function save(current: Editor) {
    try {
      const next = revision.current + 1
      storeDraft(window.sessionStorage, current.getJSON(), next)
      revision.current = next
      pending.current = false
      setProblem(false)
      setMessage('이 탭에 초안을 저장했습니다.')
    } catch {
      pending.current = true
      setProblem(true)
      setMessage('초안을 저장할 수 없습니다. 이전 초안은 그대로 있으며, 현재 편집을 저장하려면 다시 시도하세요.')
    }
  }

  function goBack(event: MouseEvent<HTMLAnchorElement>) {
    if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    if (pending.current && !window.confirm('저장되지 않은 편집이 있습니다. 비교 화면으로 돌아갈까요?')) {
      event.preventDefault()
      return
    }
    leaving.current = true
  }

  function confirmReset() {
    dialog.current?.close()
    try {
      window.sessionStorage.removeItem(storageKey)
    } catch {
      setProblem(true)
      setMessage('초안을 초기화할 수 없습니다. 저장된 원본을 보존했습니다.')
      return
    }
    pending.current = false
    setGeneration(value => value + 1)
  }

  return <FeedbackWorkspace target={{ pageKey: 'document-editor', componentKey: null,
    candidateId: scope.engineId, caseId: scope.fixture.caseId }} navigation={<a className="control" href={hubUrl()} onClick={goBack}>Hub로 돌아가기</a>}>
    <div className="doc-page">
      <h1>Tiptap</h1>
      <p className="lede">NATIVE 모드에서 합성 기본 문단을 편집할 수 있습니다. 초안은 현재 탭에 저장됩니다.</p>
      <section className="panel editor-panel" data-feedback-target="editor-surface" aria-labelledby="editor-title">
        <div className="editor-head">
          <h2 id="editor-title">합성 기본 문단</h2>
          <div className="feedback-actions">
            <ComponentFeedbackButton component="editor-surface" />
            <button ref={reset} type="button" disabled={mountFailed} onClick={() => dialog.current?.showModal()}>초기화</button>
          </div>
        </div>
        <div className="editor-content" ref={host} />
      </section>
      <div data-feedback-target="status-panel"><StatusLine error={problem}>{message}</StatusLine></div>
      {mountFailed && <button type="button" onClick={() => setGeneration(value => value + 1)}>편집기 다시 열기</button>}
      {problem && canEdit && <button type="button" onClick={() => editor.current && save(editor.current)}>저장 다시 시도</button>}
      <details>
        <summary>진단 상세</summary>
        <p>{scope.engineId} / {scope.engineVersion} / {scope.fixture.caseId} ({scope.fixture.fixtureVersion})</p>
        <p>페이지를 다시 열면 선택 영역과 실행 취소 기록이 초기화됩니다.</p>
      </details>
      <dialog ref={dialog} aria-labelledby="reset-title" onClose={() => reset.current?.focus()}>
        <h2 id="reset-title">현재 초안을 초기화할까요?</h2>
        <p>현재 탭의 합성 기본 문단을 처음 상태로 되돌립니다.</p>
        <div className="actions">
          <button type="button" autoFocus onClick={() => dialog.current?.close()}>취소</button>
          <button type="button" className="primary" onClick={confirmReset}>초안 초기화</button>
        </div>
      </dialog>
    </div>
  </FeedbackWorkspace>
}
