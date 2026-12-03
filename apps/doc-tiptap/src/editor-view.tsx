import { useEffect, useRef, useState } from 'react'
import type { MouseEvent, ReactNode } from 'react'
import type { Json, SnapshotScope } from '@bm/contracts'
import { docANativeScenarios, getDocANativeCase } from '@bm/fixtures'
import { StatusLine } from '@bm/ui'
import { ComponentFeedbackButton, FeedbackWorkspace } from '@bm/ui/feedback'
import type { TableOfContentData } from '@tiptap/extension-table-of-contents'
import { blocked } from './draft'
import { editorUrl, hubUrl } from './route'
import { documentSizes } from './fixture-input'
import type { Events, TiptapDocument } from './native'
import { FormatControls } from './export/format-controls'
import { Toolbar } from './toolbar'
import './native.css'

export function EditorView({ scope, create, actions }: {
  scope: SnapshotScope
  create: (scope: SnapshotScope, events: Events) => TiptapDocument
  actions?: (document: TiptapDocument | null, editable: boolean, composing: boolean) => ReactNode
}) {
  const host = useRef<HTMLDivElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const native = useRef<TiptapDocument | null>(null)
  const reset = useRef<HTMLButtonElement>(null)
  const pending = useRef(false)
  const composing = useRef(false)
  const [compositionActive, setCompositionActive] = useState(false)
  const leaving = useRef(false)
  const saving = useRef(0)
  const resetting = useRef(false)
  const [generation, setGeneration] = useState(0)
  const [, refresh] = useState(0)
  const [message, setMessage] = useState('편집기를 여는 중입니다.')
  const [problem, setProblem] = useState(false)
  const [resetBusy, setResetBusy] = useState(false)
  const [canEdit, setCanEdit] = useState(false)
  const [mountFailed, setMountFailed] = useState(false)
  const [outline, setOutline] = useState<TableOfContentData>([])
  const [size, setSize] = useState(0)
  const [outlineOpen, setOutlineOpen] = useState(() => matchMedia('(min-width: 900px)').matches)
  const scenario = getDocANativeCase(scope.fixture.caseId)!
  const title = scenario.caseId === 'F06-C01' ? '합성 기본 문단' : scenario.title

  function save(doc: TiptapDocument) {
    if (!doc.editor) return
    const attempt = ++saving.current
    const finished = () => {
      if (native.current !== doc || attempt !== saving.current) return
      pending.current = false
      setProblem(false)
      setMessage('이 탭에 초안을 저장했습니다.')
    }
    const failed = () => {
      if (native.current !== doc || attempt !== saving.current) return
      pending.current = true
      setProblem(true)
      setMessage('초안을 저장할 수 없습니다. 이전 초안은 그대로 있으며, 현재 편집을 저장하려면 다시 시도하세요.')
    }
    try {
      const saved = doc.saveDraft()
      if (saved instanceof Promise) {
        pending.current = true
        setMessage('초안을 저장하는 중입니다.')
        void saved.then(finished, failed)
      } else finished()
    } catch { failed() }
  }

  useEffect(() => {
    const element = host.current
    if (!element) return
    let disposed = false
    const doc = create(scope, {
      refresh: () => {
        if (!disposed) refresh(value => value + 1)
      },
      update: () => { if (!disposed) save(doc) },
      outline: items => { if (!disposed) setOutline(items) },
      composition: active => {
        if (disposed) return
        if (scope.mode === 'EXTENDED') composing.current = active
        setCompositionActive(active)
      },
      blocked: reason => {
        setProblem(true)
        setMessage(reason)
      },
    })

    const dispose = () => {
      if (disposed) return
      disposed = true
      const mounted = Boolean(doc.editor)
      native.current = null
      doc.dispose()
      if (mounted) element.dispatchEvent(new CustomEvent('bm:editor-disposed', { bubbles: true }))
    }

    setOutline([])
    void doc.mount({ host: element, fixture: scope.fixture, mode: scope.mode, readOnly: false }).then(result => {
      if (disposed) return
      native.current = result.ok ? doc : null
      setMountFailed(!result.ok)
      setCanEdit(result.ok && !doc.restoreBlocked)
      setProblem(!result.ok || doc.restoreBlocked)
      setMessage(!result.ok ? '편집기를 열지 못했습니다. 다시 시도하거나 비교 화면으로 돌아가세요.' :
        doc.restoreBlocked ? blocked().message : doc.restored ? '이 탭의 초안을 복원했습니다.' : '편집할 수 있습니다.')
      refresh(value => value + 1)
    })

    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted && disposed) {
        pending.current = false
        composing.current = false
        setCompositionActive(false)
        leaving.current = false
        resetting.current = false
        setResetBusy(false)
        dialog.current?.close()
        setGeneration(value => value + 1)
      }
    }
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if ((!pending.current && !composing.current) || leaving.current) return
      event.preventDefault()
      event.returnValue = true
    }
    window.addEventListener('pagehide', dispose)
    window.addEventListener('pageshow', onPageShow)
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => {
      window.removeEventListener('pagehide', dispose)
      window.removeEventListener('pageshow', onPageShow)
      window.removeEventListener('beforeunload', onBeforeUnload)
      dispose()
    }
  }, [create, generation, scope])

  function allowLeave() {
    return (!pending.current && !composing.current) || window.confirm('저장되지 않은 편집이 있습니다. 이 화면을 벗어날까요?')
  }
  function goBack(event: MouseEvent<HTMLAnchorElement>) {
    if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    if (!allowLeave()) event.preventDefault()
    else leaving.current = true
  }

  async function confirmReset() {
    const doc = native.current
    if (!doc || resetting.current || composing.current || doc.editor?.view.composing) return
    resetting.current = true
    setResetBusy(true)
    const wasEditable = canEdit
    if (wasEditable) doc.setReadOnly(true)
    setCanEdit(false)
    ++saving.current
    try {
      await doc.resetDraft()
      if (native.current !== doc) return
      pending.current = false
      setGeneration(value => value + 1)
    } catch {
      if (native.current !== doc) return
      if (wasEditable) doc.setReadOnly(false)
      setCanEdit(wasEditable)
      setProblem(true)
      setMessage('초안을 초기화할 수 없습니다. 저장된 원본을 보존했습니다.')
    } finally {
      resetting.current = false
      if (native.current === doc) {
        setResetBusy(false)
        dialog.current?.close()
      }
    }
  }

  function run(command: string, value: Json = null) {
    if (command === 'deleteTable' && !window.confirm('현재 표를 삭제할까요?')) return
    const result = native.current?.command(command, value)
    if (result && !result.ok && result.error.code !== 'INVALID') {
      setProblem(true)
      setMessage('현재 선택에 이 명령을 적용할 수 없습니다.')
    }
  }

  return <FeedbackWorkspace target={{ pageKey: 'document-editor', componentKey: null,
    candidateId: scope.engineId, caseId: scope.fixture.caseId,
    ...(scope.mode === 'EXTENDED' && { mode: scope.mode, route: location.pathname + location.search }) }} navigation={<a className="control" href={hubUrl(scenario.caseId, scope.mode)} onClick={goBack}>Hub로 돌아가기</a>}>
    <div className="doc-page native-page">
      <h1>Tiptap <span className="native-mode">{scope.mode}</span></h1>
      <section className="panel editor-panel" data-feedback-target="editor-surface" aria-labelledby="editor-title">
        <div className="editor-head">
          <h2 id="editor-title">{title}</h2>
          <div className="native-controls">
            <a className="control" href={editorUrl(scenario.caseId, scope.mode === 'NATIVE' ? 'EXTENDED' : 'NATIVE')}
              onClick={goBack}>{scope.mode === 'NATIVE' ? 'EXTENDED 열기' : 'NATIVE 열기'}</a>
            <select aria-label="시나리오" value={scenario.caseId} onChange={event => {
              if (!allowLeave()) return
              leaving.current = true
              location.assign(editorUrl(event.target.value, scope.mode))
            }}>
              {docANativeScenarios.map(item => <option key={item.caseId} value={item.caseId}>{item.title}</option>)}
            </select>
            {scenario.caseId === 'F10-C01' && <select aria-label="표 크기" value={size}
              onChange={event => setSize(Number(event.target.value))}>
              {documentSizes.map(([rows, cols], index) => <option key={rows} value={index}>{rows} × {cols}</option>)}
            </select>}
            <button type="button" disabled={!canEdit} onClick={() => {
              const doc = native.current
              if (doc && (doc.restored || doc.revision > 1) && !window.confirm('현재 초안을 평가 원본으로 바꿀까요?')) return
              doc?.loadFixture(size)
            }}>평가 원본 열기</button>
            <ComponentFeedbackButton component="editor-surface" />
            <button ref={reset} type="button" disabled={mountFailed} onClick={() => dialog.current?.showModal()}>초기화</button>
          </div>
        </div>
        <Toolbar native={native.current} editable={canEdit} onRun={run} onReadOnly={() => {
          const result = native.current?.setReadOnly(canEdit)
          if (result?.ok) {
            setCanEdit(!result.value.readOnly)
            if (!pending.current && !problem) setMessage(result.value.readOnly ? '읽기 모드입니다.' : '편집할 수 있습니다.')
          }
        }} />
        {actions ? actions(native.current, canEdit, compositionActive) :
          <FormatControls doc={native.current} editable={canEdit} composing={compositionActive} />}
        <div className="native-layout" data-outline={outlineOpen}>
          <aside className="native-outline">
            <button type="button" aria-controls="native-outline-items" aria-expanded={outlineOpen}
              onClick={() => setOutlineOpen(open => !open)}>문서 개요</button>
            <nav id="native-outline-items" aria-label="문서 개요" hidden={!outlineOpen}>
              {outline.length ? <ol>{outline.map(item => <li key={item.id} data-depth={item.level}>
                <button type="button" aria-current={item.isActive ? 'location' : undefined}
                  onClick={() => native.current?.goToHeading(item.id)}>{item.textContent}</button>
              </li>)}</ol> : <p>제목이 없습니다.</p>}
            </nav>
          </aside>
          <div className="editor-content" ref={host} />
        </div>
      </section>
      <div data-feedback-target="status-panel"><StatusLine error={problem}>{scope.mode === 'EXTENDED' && compositionActive ? '입력 조합 중입니다.' : message}</StatusLine></div>
      {mountFailed && <button type="button" onClick={() => setGeneration(value => value + 1)}>편집기 다시 열기</button>}
      {pending.current && <button type="button" onClick={() => native.current && save(native.current)}>저장 다시 시도</button>}
      <details>
        <summary>진단 상세</summary>
        <p>{scope.engineId} / {scope.engineVersion} / {scenario.caseId} ({scope.fixture.fixtureVersion})</p>
        <p>페이지를 다시 열면 선택 영역과 실행 취소 기록이 초기화됩니다.</p>
        <p>{scope.mode === 'NATIVE' ? '행 높이, 고정 머리글, 첨부 관리와 셀 데이터 유형은 이 편집기에서 지원하지 않습니다.' :
          '고정 머리글은 지원하지 않습니다. 여러 줄이 있는 셀은 지정한 행 높이보다 커질 수 있습니다.'}</p>
      </details>
      <dialog ref={dialog} aria-labelledby="reset-title" onCancel={event => { if (resetBusy) event.preventDefault() }} onClose={() => reset.current?.focus()}>
        <h2 id="reset-title">현재 초안을 초기화할까요?</h2>
        <p>현재 탭의 이 시나리오 초안이 삭제됩니다.</p>
        <div className="actions">
          <button type="button" autoFocus disabled={resetBusy} onClick={() => dialog.current?.close()}>취소</button>
          <button type="button" className="primary" disabled={resetBusy} onClick={() => { void confirmReset() }}>초안 초기화</button>
        </div>
      </dialog>
    </div>
  </FeedbackWorkspace>
}
