import { createRoot } from 'react-dom/client'
import { Workspace, StatusLine } from '@bm/ui'
import '@bm/ui/styles.css'
import { FeedbackWorkspace } from '@bm/ui/feedback'
import { hubUrl, readLocation } from './route'

const root = createRoot(document.getElementById('root')!)
function Unavailable({ loadError = false }: { loadError?: boolean }) {
  return <FeedbackWorkspace target={{ pageKey: 'invalid-route', componentKey: null, candidateId: null, caseId: null }}>
    <h1>편집기를 열 수 없습니다</h1>
    <StatusLine error>{loadError ? '편집기를 불러오지 못했습니다.' : '주소 또는 선택한 후보, 모드, 시나리오를 확인하세요.'}</StatusLine>
    <div className="actions">
      {loadError && <button type="button" onClick={() => location.reload()}>다시 시도</button>}
      <a className="control" href={hubUrl()}>Hub로 돌아가기</a>
    </div>
  </FeedbackWorkspace>
}
const scope = readLocation(location.pathname, location.search)
if (scope) {
  root.render(<Workspace><StatusLine>편집기를 여는 중입니다.</StatusLine></Workspace>)
  const open = scope.mode === 'EXTENDED' ? import('./extended/entry') : import('./editor')
  void open.then(({ DocumentEditor }) => root.render(<DocumentEditor scope={scope} />),
    () => root.render(<Unavailable loadError />))
} else {
  root.render(<Unavailable />)
}
