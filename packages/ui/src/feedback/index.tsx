import { createContext, useContext, useEffect, useRef, useState } from 'react'
import type { KeyboardEvent, MouseEvent, ReactNode } from 'react'
import { editableFeedback, feedbackRepo, feedbackKinds, feedbackLabels as labels, feedbackPages, validateFeedbackText } from '@bm/contracts/feedback'
import type { FeedbackKind, FeedbackPage, FeedbackTarget, FeedbackText, QueueItem, QueuePreview } from '@bm/contracts/feedback'
import { StatusLine, Workspace } from '..'
import { names } from '../admission'
import { feedbackRequest, FeedbackRequestError } from './client'

const kinds = { IMPROVEMENT: '개선점', QUESTION: '문의', BUG: '오류' }
const states = {
  DRAFT: '초안', QUEUED: '로컬 등록 대기', CANCELLED: '취소됨', PROCESSING: '처리 중',
  UNKNOWN_REMOTE: '등록 확인 필요', REGISTERED: '등록됨', DUPLICATE_LINKED: '기존 Issue 연결됨',
  FAILED: '처리 실패', BLOCKED: '처리 차단', REVIEW_REQUIRED: '재검토 필요',
}
const reasons = {
  REAPPROVAL: '공개 미리보기에서 다시 승인해 주세요.',
  PUBLIC_REVIEW: '공개 내용을 확인해 주세요.',
  REMOTE_ACCESS: 'GitHub 연결 또는 권한을 확인해 주세요.',
  REMOTE_UNVERIFIED: '원격 응답 확인이 필요합니다.',
  REMOTE_CONFLICT: '원격 Issue 내용 또는 동일 접수 표시를 확인해 주세요.',
  TRANSFER_PENDING: '연결 PC에서 처리 중입니다.',
}
const emptyText: FeedbackText = { kind: 'IMPROVEMENT', title: '', description: '', reproduction: '', expected: '' }
const fields = [['title', '제목', 160], ['description', '내용', 8000],
  ['reproduction', '재현 방법 (선택)', 4000], ['expected', '기대 동작 (선택)', 4000]] as const
const protectedSurface = 'input,textarea,select,[contenteditable]:not([contenteditable="false"]),[role="textbox"]'
const pageKeys = Object.keys(feedbackPages) as FeedbackPage[]

function targetLabel(target: FeedbackTarget) {
  const component = target.componentKey && labels[target.componentKey as keyof typeof labels]
  return [labels[target.pageKey], component, target.candidateId && names[target.candidateId]].filter(Boolean).join(' / ')
}
function itemText({ kind, title, description, reproduction, expected }: FeedbackText) {
  return { kind, title, description, reproduction, expected }
}
function errorMessage(error: unknown) {
  const code = error instanceof FeedbackRequestError ? error.message : ''
  switch (code) {
    case 'PUBLIC_REVIEW': return '공개 제한 항목을 확인해 주세요. 링크, 멘션, 이슈 참조 또는 제어 표시를 제거하세요.'
    case 'SENSITIVE': return '비밀정보 또는 내부 주소로 보이는 내용을 제거하고 다시 시도하세요.'
    case 'STALE': case 'STATE': case 'REVIEW_REQUIRED': return '내역이 변경되었습니다. 다시 열어 현재 내용과 공개 범위를 확인하세요.'
    case 'LIMIT': case 'INVALID': return '입력 길이와 필수 항목을 확인하세요.'
    case 'RATE': return '요청이 많습니다. 잠시 후 다시 시도하세요.'
    default: return '로컬 피드백 저장소에 연결할 수 없습니다. 입력을 유지했습니다.'
  }
}

const ComponentMenu = createContext<(button: HTMLButtonElement, key: string) => void>(() => {})

type Menu = { target: FeedbackTarget; x: number; y: number }
type View = 'compose' | 'history'
export function FeedbackWorkspace({ navigation, target, children }: {
  navigation?: ReactNode; target: FeedbackTarget; children: ReactNode
}) {
  const originFocus = useRef<HTMLElement | null>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const composing = useRef(false)
  const busyRef = useRef(false)
  const [menu, setMenu] = useState<Menu | null>(null)
  const [view, setView] = useState<View>('compose')
  const [selected, setSelected] = useState(target)
  const [item, setItem] = useState<QueueItem | null>(null)
  const [text, setText] = useState(emptyText)
  const [preview, setPreview] = useState<QueuePreview | null>(null)
  const [consent, setConsent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [items, setItems] = useState<QueueItem[]>([])
  const [filters, setFilters] = useState({ kind: '', state: '', page: '' })
  const [offset, setOffset] = useState(0)
  const requestIds = useRef(new Map<string, string>())
  const pageSize = 20
  const dirty = JSON.stringify(text) !== JSON.stringify(item ? itemText(item.payload) : emptyText)

  const restore = () => originFocus.current?.focus({ preventScroll: true })
  useEffect(() => {
    if (!menu) return
    menuRef.current?.querySelector('button')?.focus({ preventScroll: true })
    const dismiss = (event: PointerEvent) => {
      if (event.target instanceof Node && !menuRef.current?.contains(event.target)) setMenu(null)
    }
    document.addEventListener('pointerdown', dismiss, true)
    return () => document.removeEventListener('pointerdown', dismiss, true)
  }, [menu])

  function region(element: Element | null): FeedbackTarget {
    const key = element?.closest('[data-feedback-target]')?.getAttribute('data-feedback-target')
    return { ...target, componentKey: key && (feedbackPages[target.pageKey] as readonly string[]).includes(key) ? key : null }
  }
  function showMenu(event: MouseEvent | KeyboardEvent) {
    const element = event.target instanceof Element ? event.target : null
    if (event.defaultPrevented || composing.current || 'key' in event && event.nativeEvent.isComposing ||
        element?.closest(protectedSurface + ',a[href]') || !window.getSelection()?.isCollapsed) return
    event.preventDefault()
    originFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const bounds = element?.getBoundingClientRect()
    const x = 'clientX' in event ? event.clientX : bounds?.left ?? 8
    const y = 'clientY' in event ? event.clientY : bounds?.bottom ?? 8
    setMenu({ target: region(element), x: Math.max(8, Math.min(x, innerWidth - 248)), y: Math.max(8, Math.min(y, innerHeight - 120)) })
  }
  function open(next: View) {
    if (!dialog.current?.open) {
      if (!menu) originFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
      dialog.current?.showModal()
      dialog.current?.focus()
    }
    setMenu(null)
    setView(next)
    setError('')
  }
  function compose(nextTarget: FeedbackTarget, saved: QueueItem | null = null) {
    setSelected(nextTarget)
    setItem(saved)
    setText(saved ? itemText(saved.payload) : emptyText)
    setPreview(null)
    setConsent(false)
    setMessage('')
    open('compose')
  }
  function close() {
    if (busyRef.current || view === 'compose' && dirty && !window.confirm('저장하지 않은 입력을 버릴까요?')) return
    dialog.current?.close()
  }
  function closeMenu(event: KeyboardEvent) {
    const buttons = [...(menuRef.current?.querySelectorAll('button') ?? [])]
    if (event.key === 'Escape' || event.key === 'Tab') {
      event.preventDefault()
      setMenu(null)
      restore()
    } else if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
      event.preventDefault()
      const index = buttons.indexOf(document.activeElement as HTMLButtonElement)
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 :
        (index + buttons.length + (event.key === 'ArrowDown' ? 1 : -1)) % buttons.length
      buttons[next]?.focus()
    }
  }
  async function run(fn: () => Promise<void>) {
    if (busyRef.current) return
    busyRef.current = true
    setBusy(true)
    setError('')
    try { await fn() }
    catch (error) { setError(errorMessage(error)) }
    finally { busyRef.current = false; setBusy(false) }
  }
  async function mutate<T>(path: string, method: string, body: object) {
    const key = JSON.stringify([path, method, body])
    let requestId = requestIds.current.get(key)
    if (!requestId) {
      if (requestIds.current.size >= 32) requestIds.current.delete(requestIds.current.keys().next().value!)
      requestId = crypto.randomUUID()
      requestIds.current.set(key, requestId)
    }
    const result = await feedbackRequest<T>(path, method, { ...body, requestId })
    requestIds.current.delete(key)
    return result
  }
  function update(field: keyof FeedbackText, value: string) {
    setText(current => ({ ...current, [field]: value }))
    setPreview(null)
    setConsent(false)
    setMessage('')
  }
  function save(review: boolean) {
    void run(async () => {
      if (!validateFeedbackText(text)) throw new FeedbackRequestError('INVALID')
      let saved = item
      if (!saved) saved = await mutate<QueueItem>('drafts', 'POST', { target: selected, text })
      else if (dirty || saved.state !== 'DRAFT') {
        saved = await mutate<QueueItem>(`items/${saved.payload.feedbackId}/draft`, 'PATCH', { revision: saved.revision, text })
      }
      setItem(saved)
      setMessage('로컬 초안을 저장했습니다.')
      if (review) {
        setConsent(false)
        setPreview(await feedbackRequest<QueuePreview>(`items/${saved.payload.feedbackId}/preview`))
      }
    })
  }
  async function loadHistory(nextFilters = filters, nextOffset = 0) {
    const search = new URLSearchParams(Object.entries(nextFilters).filter(([, value]) => value))
    search.set('limit', String(pageSize + 1))
    search.set('offset', String(nextOffset))
    setItems(await feedbackRequest<QueueItem[]>('items?' + search))
    setFilters(nextFilters)
    setOffset(nextOffset)
  }
  function history() {
    setMessage('')
    open('history')
    void run(() => loadHistory())
  }
  function approve() {
    if (!item || !preview || !consent) return
    void run(async () => {
      await mutate(`items/${item.payload.feedbackId}/approve`, 'POST', { revision: preview.revision, hash: preview.hash, publicationHash: preview.publicationHash, consent })
      setPreview(null)
      setConsent(false)
      setMessage('로컬 대기열에 등록 요청을 저장했습니다.')
      setView('history')
      await loadHistory()
    })
  }
  function cancel(saved: QueueItem) {
    if (!window.confirm('이 피드백 요청을 취소할까요?')) return
    void run(async () => {
      await mutate(`items/${saved.payload.feedbackId}/cancel`, 'POST', { revision: saved.revision })
      await loadHistory(filters, offset)
      setMessage('피드백 요청을 취소했습니다.')
    })
  }
  return <Workspace navigation={navigation} actions={<div className="feedback-actions">
    <button type="button" onClick={() => compose(target)}>페이지 피드백</button>
    <button type="button" onClick={history}>피드백 내역</button>
  </div>}>
    <div className="feedback-region"
      onContextMenu={showMenu}
      onKeyDown={event => { if (event.key === 'ContextMenu' || event.shiftKey && event.key === 'F10') showMenu(event) }}
      onCompositionStart={() => { composing.current = true }}
      onCompositionEnd={() => { composing.current = false }}
      onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) composing.current = false }}>
      <ComponentMenu value={(button, key) => {
        if (composing.current) return
        originFocus.current = button
        const bounds = button.getBoundingClientRect()
        setMenu({ target: { ...target, componentKey: key }, x: Math.max(8, Math.min(bounds.left, innerWidth - 248)),
          y: Math.max(8, Math.min(bounds.bottom, innerHeight - 120)) })
      }}>{children}</ComponentMenu>
    </div>
    {menu && <div className="feedback-menu" ref={menuRef} role="menu" aria-label="피드백"
      style={{ left: menu.x, top: menu.y }} onKeyDown={closeMenu}>
      {menu.target.componentKey && <button role="menuitem" type="button" onClick={() => compose(menu.target)}>이 구성 요소 피드백</button>}
      <button role="menuitem" type="button" onClick={() => compose(target)}>이 페이지 피드백</button>
    </div>}
    <dialog ref={dialog} className="feedback-dialog" aria-labelledby="feedback-title"
      onCancel={event => { event.preventDefault(); close() }} onClose={restore}>
      <div className="feedback-dialog-head">
        <h2 id="feedback-title">{view === 'history' ? '피드백 내역' : '피드백 작성'}</h2>
        <button type="button" disabled={busy} onClick={close}>닫기</button>
      </div>
      {error && <StatusLine error>{error}</StatusLine>}
      {message && <StatusLine>{message}</StatusLine>}
      {busy && <StatusLine>로컬 저장소를 확인하는 중입니다.</StatusLine>}
      {view === 'compose' ? <>
        <p className="feedback-target">{targetLabel(selected)}</p>
        <fieldset disabled={busy} className="feedback-fields">
          <legend className="feedback-visually-hidden">공개 Issue에 포함할 내용</legend>
          <label>유형<select value={text.kind} onChange={event => update('kind', event.target.value as FeedbackKind)}>
            {feedbackKinds.map(kind => <option key={kind} value={kind}>{kinds[kind]}</option>)}
          </select></label>
          {fields.map(([key, title, limit]) => <label key={key}>{title}
            {key === 'title' ? <input value={text[key]} onChange={event => update(key, event.target.value)} maxLength={limit * 2} required /> :
              <textarea value={text[key]} onChange={event => update(key, event.target.value)} maxLength={limit * 2}
                rows={key === 'description' ? 4 : 2} required={key === 'description'} />}
          </label>)}
          {text.kind === 'BUG' && !text.reproduction.trim() && <p>오류를 재현할 수 있는 단계를 입력하면 확인에 도움이 됩니다.</p>}
          <div className="actions">
            <button type="button" onClick={() => save(false)}>초안 저장</button>
            <button type="button" onClick={() => save(true)}>공개 미리보기</button>
          </div>
          {preview && <section className="feedback-preview" aria-label="공개 미리보기">
            <h3>공개 미리보기</h3>
            <p>공개 저장소 <strong>{preview.payload.repository}</strong></p>
            <p>{targetLabel(preview.payload.target)} · {kinds[preview.payload.kind]}</p>
            <p className="feedback-verbatim">{preview.payload.title}</p>
            <p className="feedback-verbatim">{preview.payload.description}</p>
            {preview.payload.reproduction && <p className="feedback-verbatim">{preview.payload.reproduction}</p>}
            {preview.payload.expected && <p className="feedback-verbatim">{preview.payload.expected}</p>}
            {preview.publication && <details>
              <summary>GitHub에 표시될 제목 및 본문</summary>
              <p className="feedback-verbatim"><strong>{preview.publication.title}</strong></p>
              <pre>{preview.publication.body}</pre>
            </details>}
            <details><summary>전체 공개 데이터</summary><pre>{preview.bytes}</pre></details>
            <label className="feedback-consent"><input type="checkbox" checked={consent} onChange={event => setConsent(event.target.checked)} />
              미리보기 내용의 공개 등록 요청에 동의합니다.
            </label>
            <button type="button" className="primary" disabled={!consent} onClick={approve}>등록 요청</button>
          </section>}
        </fieldset>
      </> : <>
        <fieldset className="feedback-filters" disabled={busy}>
          <legend className="feedback-visually-hidden">피드백 필터</legend>
          {([['kind', '유형', kinds], ['state', '상태', states], ['page', '대상', Object.fromEntries(pageKeys.map(key => [key, labels[key]]))]] as const)
            .map(([key, label, options]) => <label key={key}>{label}
              <select value={filters[key]} onChange={event => { const next = { ...filters, [key]: event.target.value }; void run(() => loadHistory(next)) }}>
                <option value="">전체</option>
                {Object.entries(options).map(([value, caption]) => <option key={value} value={value}>{caption}</option>)}
              </select>
            </label>)}
        </fieldset>
        {!items.length && !busy && !error && <StatusLine>표시할 피드백이 없습니다.</StatusLine>}
        <ul className="feedback-history">
          {items.slice(0, pageSize).map(saved => <li key={saved.payload.feedbackId}>
            <strong>{saved.payload.title}</strong>
            <span>{targetLabel(saved.payload.target)} · {kinds[saved.payload.kind]} · {states[saved.state]}</span>
            <time dateTime={saved.updatedAt}>{new Date(saved.updatedAt).toLocaleString('ko-KR')}</time>
            {saved.reason && reasons[saved.reason] && <span>{reasons[saved.reason]}</span>}
            {editableFeedback(saved.state) && !saved.publicationLocked && <div className="actions">
              <button type="button" disabled={busy} onClick={() => compose(saved.payload.target, saved)}>수정</button>
              <button type="button" disabled={busy} onClick={() => cancel(saved)}>요청 취소</button>
            </div>}
            {saved.receipt && (saved.state === 'REGISTERED' || saved.state === 'DUPLICATE_LINKED') &&
              Number.isSafeInteger(saved.receipt.issueNumber) && saved.receipt.issueNumber > 0 &&
              saved.receipt.issueUrl === `https://github.com/${feedbackRepo}/issues/${saved.receipt.issueNumber}` &&
              <a className="control" href={saved.receipt.issueUrl}>GitHub Issue 열기</a>}
          </li>)}
        </ul>
        <div className="actions">
          {offset > 0 && <button type="button" disabled={busy} onClick={() => { void run(() => loadHistory(filters, offset - pageSize)) }}>이전</button>}
          {items.length > pageSize && <button type="button" disabled={busy} onClick={() => { void run(() => loadHistory(filters, offset + pageSize)) }}>다음</button>}
          {error && <button type="button" disabled={busy} onClick={() => { void run(() => loadHistory(filters, offset)) }}>다시 시도</button>}
        </div>
      </>}
    </dialog>
  </Workspace>
}

export function ComponentFeedbackButton({ component }: { component: string }) {
  const show = useContext(ComponentMenu)
  return <button type="button" data-feedback-target={component} aria-haspopup="menu"
    onClick={event => show(event.currentTarget, component)}>구성 요소 피드백</button>
}
