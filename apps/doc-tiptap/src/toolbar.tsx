import type { Json } from '@bm/contracts'
import type { TiptapDocument } from './native'

const headings = Array.from({ length: 6 }, (_, index) => index + 1)
const tableActions = [
  ['insertTable', '표 삽입'], ['addRowBefore', '위에 행 추가'], ['addRowAfter', '아래에 행 추가'],
  ['deleteRow', '행 삭제'], ['addColumnBefore', '왼쪽에 열 추가'], ['addColumnAfter', '오른쪽에 열 추가'],
  ['deleteColumn', '열 삭제'], ['mergeCells', '셀 병합'], ['splitCell', '셀 분할'],
  ['toggleHeaderRow', '머리글 행 전환'], ['toggleHeaderColumn', '머리글 열 전환'], ['deleteTable', '표 삭제'],
] as const

type Choice = { label: string; command: string; value?: Json }
type ToolbarProps = {
  native: TiptapDocument | null
  editable: boolean
  onRun: (command: string, value?: Json) => void
  onReadOnly: () => void
}

export function Toolbar({ native, editable, onRun, onReadOnly }: ToolbarProps) {
  const active = (name: string) => native?.editor?.isActive(name) ?? false
  const choice = (label: string, options: Choice[]) => (
    <select aria-label={label} value="" disabled={!editable} onChange={event => {
      if (event.target.value === '') return
      const selected = options[Number(event.target.value)]
      onRun(selected.command, selected.value)
    }}>
      <option value="" disabled>{label}</option>
      {options.map((item, index) => <option key={index} value={index}
        disabled={!native?.can(item.command, item.value)}>{item.label}</option>)}
    </select>
  )
  const button = (command: string, label: string, mark?: string, text = label) => (
    <button type="button" aria-label={label} title={label} aria-pressed={mark ? active(mark) : undefined}
      disabled={!native?.can(command)} onMouseDown={event => event.preventDefault()} onClick={() => onRun(command)}>{text}</button>
  )
  return <div className="native-toolbar" role="group" aria-label="문서 서식 및 표 편집">
    {choice('문단 유형', [
      { label: '일반 문단', command: 'setParagraph' },
      ...headings.map(level => ({ label: '제목 ' + level, command: 'toggleHeading', value: level })),
      { label: '번호 목록', command: 'toggleOrderedList' }, { label: '글머리 목록', command: 'toggleBulletList' },
      { label: '인용', command: 'toggleBlockquote' },
    ])}
    {button('toggleBold', '굵게', 'bold', 'B')}
    {button('toggleItalic', '기울임', 'italic', 'I')}
    {button('toggleUnderline', '밑줄', 'underline', 'U')}
    {button('toggleStrike', '취소선', 'strike', 'S')}
    {button('toggleHighlight', '강조', 'highlight')}
    {choice('글꼴', ['sans-serif', 'serif', 'monospace'].map((value, index) => ({
      value, label: ['고딕', '명조', '고정폭'][index], command: 'setFontFamily',
    })))}
    {choice('크기', ['10pt', '12pt', '14pt', '18pt'].map(value => ({ value, label: value, command: 'setFontSize' })))}
    {choice('글자색', ['#172938', '#a52a30', '#175b81'].map((value, index) => ({
      value, label: ['짙은 회색', '빨강', '파랑'][index], command: 'setColor',
    })))}
    {choice('정렬', ['left', 'center', 'right', 'justify'].map((value, index) => ({
      value, label: ['왼쪽', '가운데', '오른쪽', '양쪽'][index], command: 'setTextAlign',
    })))}
    {choice('표', tableActions.map(([command, label]) => ({ command, label })))}
    <button type="button" disabled={!editable} onMouseDown={event => event.preventDefault()} onClick={() => {
      const href = window.prompt('문서 내 이동 주소를 입력하세요. 예시 #overview')
      if (href !== null) onRun(href ? 'setLink' : 'unsetLink', href || null)
    }}>링크</button>
    {button('undo', '실행 취소')}
    {button('redo', '다시 실행')}
    <button type="button" disabled={!native?.editor || native.restoreBlocked} aria-pressed={!editable}
      onClick={onReadOnly}>읽기 모드</button>
  </div>
}
