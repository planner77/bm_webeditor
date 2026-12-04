import { useMemo, useRef, useState } from 'react'
import type { TiptapDocument } from '../native'
import { blockHtml, checkedHtml } from '../export/html'
import { maxOutputBlocks, maxOutputBytes, maxOutputPages, planOutputPages, renderOutputHtml } from './page-plan'
import printAsset from './print.css?url&no-inline'
import './output.css'

const stylesheet = printAsset.replace(/\?no-inline$/, '')

type Preview = {
  doc: TiptapDocument
  revision: number
  original: NonNullable<TiptapDocument['editor']>['state']['doc']
  blocks: string[]
  labels: string[]
  omitted: number
}

// Only the validated detached fragment crosses the read-only output boundary.
// No live editor DOM, arbitrary file URL, link navigation or attachment byte is copied.
function prepare(doc: TiptapDocument): Preview {
  const editor = doc.editor
  if (!editor || doc.restoreBlocked || editor.view.composing || !doc.getNativeSnapshot().ok) throw new Error('BLOCKED')
  const original = editor.state.doc
  if (original.childCount < 1 || original.childCount > maxOutputBlocks) throw new Error('LIMIT')
  const result: Preview = { doc, revision: doc.revision, original, blocks: [], labels: [], omitted: 0 }
  let bytes = 0
  original.forEach((node, _, index) => {
    const raw = blockHtml(node)
    bytes += new TextEncoder().encode(raw).byteLength
    if (bytes > maxOutputBytes) throw new Error('LIMIT')
    const fragment = checkedHtml(raw)
    fragment.querySelectorAll('img').forEach(image => {
      const label = document.createElement('span')
      label.textContent = '[이미지 미포함: ' + (image.getAttribute('alt') || '이미지') + ']'
      image.replaceWith(label)
      result.omitted++
    })
    fragment.querySelectorAll('a[href]').forEach(link => {
      link.removeAttribute('href')
    })
    fragment.querySelectorAll('[id], [data-toc-id]').forEach(element => {
      element.removeAttribute('id')
      element.removeAttribute('data-toc-id')
    })
    if (node.type.name === 'localAsset') result.omitted++
    node.descendants(child => { if (child.type.name === 'localAsset') result.omitted++ })
    const container = document.createElement('div')
    container.append(fragment)
    result.blocks.push(container.innerHTML)
    result.labels.push((index + 1) + '. ' + (node.textContent.trim().slice(0, 50) || '문서 블록'))
  })
  // Recheck the rendered UTF-8 budget, and keep the immutable revision.
  renderOutputHtml(result.blocks, [], stylesheet)
  return result
}

export function OutputControls({ doc, composing }: { doc: TiptapDocument | null; composing: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const opener = useRef<HTMLButtonElement>(null)
  const frame = useRef<HTMLIFrameElement>(null)
  const navigation = useRef<HTMLDivElement>(null)
  const [preview, setPreview] = useState<Preview>()
  const [breaks, setBreaks] = useState<number[]>([])
  const [page, setPage] = useState<number | undefined>()
  const [loadedFrame, setLoadedFrame] = useState<HTMLIFrameElement>()
  const [message, setMessage] = useState('')
  const ready = Boolean(doc?.editor && !doc.restoreBlocked && !composing && !doc.editor.view.composing)
  const current = !!preview && !!doc && ready && preview.doc === doc && preview.revision === doc.revision && preview.original === doc.editor?.state.doc
  const loaded = loadedFrame !== undefined && loadedFrame === frame.current
  const count = breaks.length + 1
  const key = preview ? [preview.revision, breaks.join(','), page ?? 'all'].join(':') : ''
  const html = useMemo(() => current ? renderOutputHtml(preview.blocks, breaks, stylesheet, page) : '',
    [current, preview, breaks, page])
  function open() {
    if (!doc || !ready) return
    try {
      const next = prepare(doc)
      setPreview(next)
      setBreaks([])
      setPage(undefined)
      setLoadedFrame(undefined)
      setMessage('')
      dialog.current?.showModal()
    } catch {
      setMessage('문서 출력 미리보기를 열 수 없습니다. 크기 또는 안전한 HTML 범위를 확인하세요.')
    }
  }
  function changeBreaks(next: number[]) {
    if (!current || !preview) return
    try {
      planOutputPages(preview.blocks.length, next)
      setBreaks(next)
      setPage(undefined)
      setLoadedFrame(undefined)
    } catch { setMessage('페이지 경계 한도를 확인하세요.') }
  }
  function showPage(next: number | undefined) {
    // Paging can disable the currently focused button. Keep focus inside the dialog.
    navigation.current?.focus({ preventScroll: true })
    setLoadedFrame(undefined)
    setMessage('')
    setPage(next)
  }
  function frameLoaded(element: HTMLIFrameElement) {
    if (element !== frame.current) return
    if (!element.contentDocument?.styleSheets.length) {
      setMessage('출력 스타일을 불러올 수 없습니다. 미리보기를 다시 열어 주세요.')
      return
    }
    setLoadedFrame(element)
  }
  function print() {
    if (!current || page !== undefined || !loaded || !frame.current?.contentWindow) return
    try {
      frame.current.contentWindow.print()
      setMessage('브라우저 인쇄 요청을 실행했습니다. PDF 저장 여부는 브라우저에서 확인하세요.')
    } catch { setMessage('브라우저 인쇄를 실행할 수 없습니다.') }
  }
  return <div className="native-toolbar output-tools" role="group" aria-label="문서 출력 및 발표">
    <button ref={opener} type="button" disabled={!ready} onClick={open}>출력 · 발표</button>
    {message && !preview && <p role="status">{message}</p>}
    <dialog ref={dialog} className="output-dialog" aria-labelledby="output-title"
      onKeyDown={event => {
        if (page === undefined || !current || event.nativeEvent.isComposing ||
            event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
            event.target instanceof HTMLSelectElement) return
        const next = event.key === 'ArrowLeft' ? page - 1 : event.key === 'ArrowRight' ? page + 1 : undefined
        if (next === undefined || next < 0 || next >= count) return
        event.preventDefault()
        showPage(next)
      }} onClose={() => {
      setPreview(undefined); setLoadedFrame(undefined); setMessage(''); opener.current?.focus()
    }}>
      <h2 id="output-title">문서 출력 및 발표</h2>
      {!current && <p role="alert">문서가 변경되었거나 사용할 수 없습니다. 닫고 다시 열어 주세요.</p>}
      {current && preview && <>
        <p>수동 경계는 현재 미리보기에만 적용됩니다. 긴 표는 인쇄 시 여러 장이 될 수 있습니다.</p>
        <p>링크 이동과 첨부 바이트는 포함되지 않습니다. 이미지·로컬 파일 미포함 {preview.omitted}건.</p>
        <div className="output-actions" ref={navigation} tabIndex={-1} role="group" aria-label="출력 페이지 조작">
          <select aria-label="페이지 경계 추가" value="" disabled={count >= maxOutputPages}
            onChange={event => { if (event.currentTarget.value) changeBreaks([...breaks, Number(event.currentTarget.value)]) }}>
            <option value="">다음 블록 앞에 경계 추가</option>
            {preview.labels.map((label, index) => index > 0 && !breaks.includes(index) && <option key={index} value={index}>{label}</option>)}
          </select>
          <button type="button" disabled={!breaks.length} onClick={() => changeBreaks([])}>경계 초기화</button>
          {breaks.slice().sort((a, b) => a-b).map(index => <button key={index} type="button"
            onClick={() => changeBreaks(breaks.filter(value => value !== index))}>{preview.labels[index]} 경계 제거</button>)}
          <button type="button" disabled={page === undefined} onClick={() => showPage(undefined)}>전체 출력</button>
          <button type="button" disabled={page !== undefined} onClick={() => showPage(0)}>발표 보기</button>
          {page !== undefined && <>
            <button type="button" disabled={page === 0} onClick={() => showPage(page - 1)}>이전</button>
            <span role="status">{page + 1} / {count}</span>
            <button type="button" disabled={page + 1 >= count} onClick={() => showPage(page + 1)}>다음</button>
          </>}
          <button type="button" disabled={page !== undefined || !loaded} onClick={print}>인쇄 / PDF 저장</button>
        </div>
        <iframe key={key} ref={frame} title="읽기 전용 문서 출력 미리보기" sandbox="allow-same-origin allow-modals"
          srcDoc={html} onLoad={event => frameLoaded(event.currentTarget)} />
      </>}
      {message && <p role="status">{message}</p>}
      <div className="actions"><button type="button" autoFocus onClick={() => dialog.current?.close()}>닫기</button></div>
    </dialog>
  </div>
}
