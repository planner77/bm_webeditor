import { createRoot } from 'react-dom/client'
import { candidatePairs } from '@bm/contracts'
import { StatusLine } from '@bm/ui'
import { ComponentFeedbackButton, FeedbackWorkspace } from '@bm/ui/feedback'
import type { FeedbackPage, FeedbackTarget } from '@bm/contracts/feedback'
import '@bm/ui/styles.css'
import { admissionById, names } from '@bm/ui/admission'
import { candidateUrl, candidatesByTab, defaultFixture, launchUrl, navigation, readRoute, scenarios } from './routes'

const page = (pageKey: FeedbackPage): FeedbackTarget => ({ pageKey, componentKey: null, candidateId: null, caseId: null })

function Hub() {
  const route = readRoute(location.pathname, location.search)
  const nav = <nav className="nav" aria-label="비교 화면">
    {navigation.map(({ path, label }) => <a key={path} href={path} aria-current={route?.tab === path ? 'page' : undefined}>{label}</a>)}
  </nav>
  if (!route) return <FeedbackWorkspace navigation={nav} target={page('invalid-route')}>
    <h1>비교 화면을 열 수 없습니다</h1>
    <div data-feedback-target="status-panel"><StatusLine error>주소 또는 선택한 후보, 모드, 시나리오를 확인하세요.</StatusLine></div>
    <p className="actions"><a className="control" href="/">문서 비교로 돌아가기</a></p>
  </FeedbackWorkspace>

  if (route.tab === '/results') return <FeedbackWorkspace navigation={nav} target={page('results')}>
    <h1>결과</h1>
    <section className="panel" data-feedback-target="result-panel" aria-label="평가 결과">
      <ComponentFeedbackButton component="result-panel" />
      <StatusLine>아직 측정한 평가 결과가 없습니다.</StatusLine>
    </section>
  </FeedbackWorkspace>
  if (route.tab === '/integration') return <FeedbackWorkspace navigation={nav} target={page('integration-compare')}>
    <h1>통합 비교</h1>
    <section className="panel" data-feedback-target="combination-list" aria-labelledby="combinations">
      <h2 id="combinations">문서와 시트 조합</h2>
      <ComponentFeedbackButton component="combination-list" />
      <ul className="combinations">
        {candidatePairs.map(({ document, spreadsheet }) =>
          <li key={document + spreadsheet}>{names[document]} + {names[spreadsheet]} <span className="state">실행 대기</span></li>)}
      </ul>
      <StatusLine>시트 후보가 편입되면 통합 검증을 진행할 수 있습니다.</StatusLine>
    </section>
  </FeedbackWorkspace>

  const { tab, candidate, fixture, mode } = route
  const entry = admissionById[candidate]
  const extended = launchUrl(candidate, 'EXTENDED', fixture.caseId) !== null
  const launch = launchUrl(candidate, mode, fixture.caseId)
  return <FeedbackWorkspace navigation={nav} target={{ ...page(tab === '/document' ? 'document-compare' : 'sheet-compare'),
    candidateId: candidate, caseId: fixture.caseId, ...(mode === 'EXTENDED' && { mode, route: location.pathname + location.search }) }}>
    <h1>{tab === '/document' ? '문서 비교' : '시트 비교'}</h1>
    <div className="toolbar" data-feedback-target="toolbar">
      <label>시나리오
        <select value={fixture.caseId} onChange={event => location.assign(candidateUrl(tab, candidate, event.target.value, launchUrl(candidate, mode, event.target.value) ? mode : 'NATIVE'))}>
          {scenarios(tab).map(item => <option key={item.caseId} value={item.caseId}>
            {item.caseId === defaultFixture ? '합성 기본 문단' : item.title}
          </option>)}
        </select>
      </label>
      <div className="mode" role="group" aria-label="실행 모드">
        <button type="button" aria-pressed={mode === 'NATIVE'} onClick={() => mode !== 'NATIVE' &&
          location.assign(candidateUrl(tab, candidate, fixture.caseId))}>NATIVE</button>
        <button type="button" aria-pressed={mode === 'EXTENDED'} disabled={!extended}
          onClick={() => mode !== 'EXTENDED' && location.assign(candidateUrl(tab, candidate, fixture.caseId, 'EXTENDED'))}>EXTENDED</button>
      </div>
    </div>
    <section className="workbench" aria-labelledby="candidate-title">
      <nav className="candidates" data-feedback-target="candidate-navigation" aria-label="후보">
        {candidatesByTab[tab].map(id => <a href={candidateUrl(tab, id, fixture.caseId)} key={id}
          aria-current={candidate === id ? 'true' : undefined}>
          {names[id]} <span className="state">{admissionById[id].eligibility === 'ALLOWED' ? '실행 가능' : '편입 대기'}</span>
        </a>)}
      </nav>
      <div className="detail" data-feedback-target="candidate-shell">
        <div className="feedback-section-head"><h2 id="candidate-title">{names[candidate]}</h2>
          <ComponentFeedbackButton component="candidate-shell" /></div>
        <p className="lede">{entry.reason}</p>
        {entry.eligibility === 'BLOCKED' ?
          <>
            <a className="control" href={`https://github.com/planner77/bm_webeditor/issues/${entry.gateIssue}`}>편입 조건 보기</a>
            <StatusLine>실행 및 평가 대기</StatusLine>
          </> : <>
            {launch ? <a className="control primary" href={launch}>편집기 열기</a> :
              <StatusLine>이 실행에서는 합성 기본 문단을 사용할 수 있습니다.</StatusLine>}
          </>}
        {entry.eligibility === 'BLOCKED' && <p className="status" id="extended">확장 모드는 후보별 구현 후 사용할 수 있습니다.</p>}
      </div>
    </section>
  </FeedbackWorkspace>
}
createRoot(document.getElementById('root')!).render(<Hub />)
