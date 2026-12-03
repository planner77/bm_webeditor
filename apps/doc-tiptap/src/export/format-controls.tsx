import { useRef, useState } from 'react'
import { StatusLine } from '@bm/ui'
import type { TiptapDocument } from '../native'
import { downloadFile, fileTypes, labels, outputDocument, prepareDocument } from './document-formats'
import type { ConversionLoss, Format, MarkdownFormat } from './document-formats'

type Preview = Awaited<ReturnType<typeof prepareDocument>>
const lossLabels: Record<ConversionLoss['code'], string> = {
  DERIVED_CHANGE: '다시 열면 일부 문서 구조나 서식이 달라질 수 있습니다.',
  HTML_FALLBACK: '표, 제목 링크 또는 서식을 보존하기 위해 일부 블록은 HTML로 저장했습니다.',
  ORPHAN_LINK: '문서 안에서 연결할 제목을 찾을 수 없는 링크가 있습니다.',
  LOCAL_ASSET: '파일 바이트는 포함되지 않습니다. 로컬 첨부를 열려면 처음 저장한 탭과 시나리오가 필요합니다.',
}
function lossMessages(losses: ConversionLoss[]) {
  return [...new Set(losses.map(loss => loss.code))].map(code => lossLabels[code]).join(' ')
}

export function FormatControls({ doc, editable, composing, markdown, children }: {
  doc: TiptapDocument | null
  editable: boolean
  composing: boolean
  markdown?: () => MarkdownFormat
  children?: React.ReactNode
}) {
  const [format, setFormat] = useState<Format>('json')
  const [message, setMessage] = useState('')
  const [error, setError] = useState(false)
  const [busy, setBusy] = useState(false)
  const [preview, setPreview] = useState<Preview>()
  const dialog = useRef<HTMLDialogElement>(null)
  const fileInput = useRef<HTMLInputElement>(null)
  const opener = useRef<HTMLButtonElement>(null)
  const ready = Boolean(doc?.editor && !doc.restoreBlocked && !composing && !doc.editor.view.composing)
  function report(text: string, problem = false) {
    setMessage(text)
    setError(problem)
  }
  async function save() {
    if (!doc || !ready || busy) return
    setBusy(true)
    try {
      const result = await outputDocument(doc, format, format === 'md' ? markdown?.() : undefined)
      downloadFile(new Blob([result.raw], { type: fileTypes[format] + ';charset=utf-8' }), 'document.' + format)
      report(labels[format] + ' 파일을 내보냈습니다. ' + lossMessages(result.losses))
    } catch { report('내보낼 수 없습니다. 문서 상태와 파일 형식을 확인하세요.', true) }
    finally { setBusy(false) }
  }
  async function open(file: File) {
    if (!doc || !ready || !editable || busy) return
    setBusy(true)
    report('가져올 문서를 확인하고 있습니다.')
    try {
      const next = await prepareDocument(doc, format, file, format === 'md' ? markdown?.() : undefined)
      setPreview(next)
      report('')
      dialog.current?.showModal()
    } catch { report('문서를 불러올 수 없습니다. 파일 형식, 크기 또는 로컬 파일 참조를 확인하세요.', true) }
    finally { setBusy(false) }
  }
  function apply() {
    if (!doc || !preview || !ready || !editable) return
    const result = doc.applyImportedSnapshot(preview.snapshot, preview.revision)
    report(result.ok ? '문서를 불러왔습니다. 실행 취소로 이전 문서를 복구할 수 있습니다.' :
      '현재 문서에 적용할 수 없습니다. 문서가 바뀌었거나 내용이 같습니다.', !result.ok)
    dialog.current?.close()
  }
  return <div className="native-toolbar document-file-tools" role="group" aria-label="문서 파일">
    <select aria-label="문서 파일 형식" value={format} disabled={busy}
      onChange={event => setFormat(event.currentTarget.value as Format)}>
      <option value="json">JSON</option>
      <option value="html">HTML</option>
      <option value="md" disabled={!markdown}>Markdown</option>
    </select>
    <button type="button" disabled={!ready || busy} onClick={() => { void save() }}>문서 내보내기</button>
    <button ref={opener} type="button" disabled={!ready || !editable || busy} onClick={() => fileInput.current?.click()}>문서 불러오기</button>
    <input type="file" aria-label="가져올 문서 파일" ref={fileInput} hidden accept={'.' + format}
      onChange={event => {
        const file = event.currentTarget.files?.[0]
        event.currentTarget.value = ''
        if (file) void open(file)
      }} />
    {children}
    {message && <StatusLine error={error}>{message}</StatusLine>}
    <dialog ref={dialog} aria-labelledby="import-title" onClose={() => { setPreview(undefined); opener.current?.focus() }}>
      <h2 id="import-title">문서 불러오기</h2>
      {preview && <>
        <p>{labels[format]} · {preview.content.childCount}개 블록</p>
        <p className="document-file-preview">{preview.content.textBetween(0, preview.content.content.size, ' ', ' ').slice(0, 160)}</p>
        {preview.losses.length > 0 && <p>{lossMessages(preview.losses)}</p>}
        <p>불러오기를 적용하면 현재 문서 내용이 바뀝니다.</p>
      </>}
      <div className="actions">
        <button type="button" autoFocus onClick={() => dialog.current?.close()}>취소</button>
        <button type="button" className="primary" disabled={!ready || !editable || !preview} onClick={apply}>불러오기 적용</button>
      </div>
    </dialog>
  </div>
}
