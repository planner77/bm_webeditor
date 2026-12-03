import { useRef } from 'react'
import type { SnapshotScope } from '@bm/contracts'
import { StatusLine } from '@bm/ui'
import { FormatControls } from '../export/format-controls'
import { OutputControls } from '../output/output-controls'
import { markdownFormat } from './markdown'
import { EditorView } from '../editor-view'
import type { Events, TiptapDocument } from '../native'
import { ExtendedDocument } from './document'
import './extended.css'

const create = (scope: SnapshotScope, events: Events) => new ExtendedDocument(scope, events)
const lossLabels: Record<string, string> = {
  FORMULA_CACHED: '수식의 캐시 표시값을 사용했습니다.',
  TEXT_PROTECTED: '스프레드시트에서 실행되지 않도록 텍스트에 보호 문자를 붙였습니다.',
  MERGE_LOSS: '일반 텍스트에서는 병합 정보가 빠집니다.',
  TYPE_LOSS: '일반 텍스트에서는 셀 유형 정보가 빠집니다.',
  STYLE_LOSS: '일반 텍스트에서는 서식이 빠집니다.',
  HEADER_NOT_EXPORTED: '복사한 표에서는 머리글 셀이 일반 셀로 전달됩니다.',
  FEATURE_UNKNOWN: '원본의 필터와 유효성 검사 여부를 확인할 수 없습니다.',
  STYLE_UNKNOWN: '확인 가능한 셀 서식만 적용했습니다.',
  RELATIVE_RANGE: '원본 위치를 알 수 없어 붙여넣은 표를 기준으로 좌표를 매겼습니다.',
}

function LocalAssetPicker({ doc, disabled, mime, label }: {
  doc: ExtendedDocument | null
  disabled: boolean
  mime: 'image/png' | 'text/plain'
  label: string
}) {
  const input = useRef<HTMLInputElement>(null)
  return <>
    <button type="button" disabled={disabled} onClick={() => input.current?.click()}>{label}</button>
    <input ref={input} type="file" hidden aria-label={label + ' 파일'} accept={mime}
      onChange={event => {
        const file = event.currentTarget.files?.[0]
        event.currentTarget.value = ''
        if (file && !disabled) void doc?.insertAsset(file, mime)
      }} />
  </>
}

function actions(adapter: TiptapDocument | null, editable: boolean, composing: boolean) {
  const doc = adapter instanceof ExtendedDocument ? adapter : null
  const { message, losses, error } = doc?.notice ?? { message: '', losses: [] }
  const busy = doc?.editor?.view.composing
  const counts = new Map<string, { label: string; count: number }>()
  for (const loss of losses) {
    const entry = counts.get(loss.code)
    if (entry) entry.count++
    else counts.set(loss.code, { label: lossLabels[loss.code] ?? loss.action, count: 1 })
  }
  return <>
  <FormatControls doc={doc} editable={editable} composing={composing}
    markdown={doc?.editor ? () => markdownFormat(doc.editor!) : undefined}>
    <LocalAssetPicker doc={doc} disabled={!editable || composing || !!busy} mime="image/png" label="이미지 삽입" />
    <LocalAssetPicker doc={doc} disabled={!editable || composing || !!busy} mime="text/plain" label="첨부 삽입" />
    {doc?.assetNotice.message && <StatusLine error={doc.assetNotice.error}>{doc.assetNotice.message}</StatusLine>}
  </FormatControls>
  <OutputControls doc={doc} composing={composing} />
  <div className="native-toolbar extended-tools" role="group" aria-label="Excel 표 교환">
    <button type="button" disabled={!editable || busy || doc?.hasTable} onClick={event => doc?.pasteExcel(event.nativeEvent)}>Excel 표 붙여넣기</button>
    <button type="button" disabled={!editable || busy || !doc?.hasCells} onClick={event => doc?.pasteExcel(event.nativeEvent, true)}>Excel 표로 선택 셀 바꾸기</button>
    <button type="button" disabled={!doc?.hasTable || busy} onClick={event => doc?.copyExcel(event.nativeEvent)}>선택 표 복사</button>
    <button type="button" disabled={!editable || busy || !doc?.hasCells}
      onClick={event => doc?.copyExcel(event.nativeEvent, true)}>선택 표 잘라내기</button>
    <select aria-label="셀 채우기" disabled={!editable || busy || !doc?.hasTable} value=""
      onChange={event => doc?.updateCells('fill', event.target.value)}>
      <option value="" disabled>셀 채우기</option><option value="#EDF3F7">연한 파랑</option>
      <option value="#F6EACF">연한 노랑</option><option value="clear">채우기 지우기</option>
    </select>
    <select aria-label="셀 테두리" disabled={!editable || busy || !doc?.hasTable} value=""
      onChange={event => doc?.updateCells('borders', event.target.value)}>
      <option value="" disabled>셀 테두리</option><option value="solid">실선</option>
      <option value="dashed">파선</option><option value="clear">테두리 지우기</option>
    </select>
    <select aria-label="셀 세로 정렬" disabled={!editable || busy || !doc?.hasTable} value=""
      onChange={event => doc?.updateCells('verticalAlign', event.target.value)}>
      <option value="" disabled>셀 세로 정렬</option><option value="top">위</option>
      <option value="middle">가운데</option><option value="bottom">아래</option>
    </select>
    <select aria-label="행 높이" disabled={!editable || busy || !doc?.hasTable} value=""
      onChange={event => doc?.setRowHeight(event.target.value === 'clear' ? null : Number(event.target.value))}>
      <option value="" disabled>행 높이</option><option value="20">20px</option>
      <option value="28">28px</option><option value="40">40px</option><option value="clear">자동</option>
    </select>
    <select aria-label="제목 정리" disabled={!editable || busy || !doc?.activeHeading} value="" onChange={event => {
      const action = event.target.value
      if (action === 'up' || action === 'down' || action === 'remove-empty') doc?.editHeading(action)
    }}>
      <option value="" disabled>제목 정리</option><option value="up">제목만 위로 이동</option>
      <option value="down">제목만 아래로 이동</option>
      <option value="remove-empty" disabled={!!doc?.activeHeading?.node.content.size}>빈 제목 정리</option>
    </select>
    {message && <StatusLine error={error}>{message}</StatusLine>}
    {counts.size > 0 && <details><summary>손실 및 주의 ({losses.length}건)</summary>
      <ul>{[...counts].map(([code, { label, count }]) => <li key={code}>{label} ({count})</li>)}</ul>
    </details>}
  </div></>
}

export function DocumentEditor({ scope }: { scope: SnapshotScope }) {
  return <div className="extended-document"><EditorView scope={scope} create={create} actions={actions} /></div>
}
