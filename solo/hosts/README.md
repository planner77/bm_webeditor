# BMEditor 로컬 호스트 실습

## 문서 버전 호환성

React와 Web Component의 host에 `documentVersions: [1, 2]`를 지정하면 첨자·문서 끝 미주를 편집할 수 있다. 저장소와 내보내기가 모두 v2를 보존할 수 있을 때만 선언한다. 기본값은 v1이다. v2 미지원 호스트에서 v2 로드는 DOCUMENT_VERSION 오류로 거부한다. 기존 AI 서비스 협상의 version 1은 문서 버전과 별개다. 명시적으로 승인한 AI 평문에는 번호와 설명이 포함될 수 있다. 원본의 noteId를 출력하거나 공유 키로 사용하지 않는다.

[설계와 한계](../../docs/architecture/SOLO_37_EDITOR.md) · [타입](index.d.ts) · [실행 가능한 두 예](../tests/editor/host.py). SDK 게시와 다중 사용자 권한 서비스는 범위 밖이다.

| 계약 | 검증 조합 |
|---|---|
| 실험 API 0.1 | Node 24 Linux x64의 esbuild, Chromium, React 및 react-dom 19.3.0 |
| React 모듈 | react.mjs는 호스트의 react, react/jsx-runtime, react-dom을 해석하는 번들러에서 사용 |
| 일반 HTML | plain.js는 런타임을 자체 포함하고 bm-editor를 처음 한 번 등록 |
| 모델 | Markdown 또는 bm.document schemaVersion 1. 미지원 모델은 LOAD 오류로 중단 |

저장소의 solo 디렉터리에서 승인된 캐시를 사용한다. 결과는 임시 폴더에 쓴다. 이 두 빌드를 같은 앱에 동시에 초기화하지 않는다. 재배포 전에는 별도 승인과 원본 라이선스 고지 검토가 필요하다.

~~~bash
npm ci --offline --ignore-scripts --no-fund --no-audit
OUT=$(mktemp -d)
node hosts/build.mjs "$OUT"
python3 tests/editor/host.py
~~~

React 앱에서는 다음처럼 메모리 서비스와 ref를 주입한다. 예제의 mock 저장은 프로세스 종료 시 사라진다. 실제 저장 서비스는 반드시 서버에서 소유권·버전·원본·참조·요청 ID를 확인한다.

~~~jsx
import {createRef} from 'react'
import {createRoot} from 'react-dom/client'
import {BMEditor} from './react.mjs'
const ref = createRef()
let rev = 1
let content = {kind:'markdown', source:'# 실습'}
const host = {
  async load(key) { return {key, rev, content, readOnly:false} },
  async save(change) {
    if (change.baseRev !== rev) throw {status:409}
    content = change.content
    return {rev:++rev}
  }
}
createRoot(document.getElementById('app')).render(
  <BMEditor ref={ref} host={host} documentKey="sample"
    onEvent={(type,detail)=>console.log(type, detail)} />
)
~~~

일반 HTML은 plain.js와 아래 HTML을 같은 폴더에 두고 사용한다. 복잡한 값은 JS property로 전달한다.

~~~html
<bm-editor readonly></bm-editor>
<script src="./plain.js"></script>
<script>
  const el = document.querySelector('bm-editor')
  el.addEventListener('bm-ready', () => el.focus())
  el.host = {async load(key) {
    return {key, rev:1, readOnly:true, content:{kind:'markdown', source:'# 예시'}}
  }}
  el.documentKey = 'sample'
</script>
~~~

- React ref와 요소의 load, focus, getSnapshot, requestSave, destroy를 사용한다. ready 이후에 명령한다. 변경 중 외부 load는 DIRTY로 거부한다. 저장이 끝나거나 명시적으로 폐기한 뒤 교체한다. host 객체는 세션 동안 동일하게 유지한다. 언마운트 시 연결을 정리한다.
- 이벤트는 bm-ready, bm-change(seq, dirty), bm-saved(rev), bm-conflict, bm-error(code)다. 본문·인증값은 전달하지 않는다. Shadow DOM은 스타일 분리 수단이다. 같은 페이지에는 신뢰된 호스트만 둔다.
- save, assist, resolveAsset 서비스가 없으면 해당 동작이 비활성화된다. AI는 버튼을 눌렀을 때 현재 텍스트만 전달한다. 첨부 확인은 첫 번째 참조에 대해 호스트가 허용한 Blob의 유형·길이·SHA-256을 대조한다. 자동 다운로드나 실행은 없다. fullscreen을 true로 허용한 경우에만 브라우저 전체 화면을 요청할 수 있다. 호스트 내부 집중 보기와 개요는 별도다.

## AI 서비스 인터페이스 v1

React와 일반 HTML은 같은 `host.services` 속성을 사용한다. 편집 가능한 문서를 열면 에디터가 `negotiate({versions:[1],capabilities:['assist']}, signal)`를 호출한다. 이 시점에는 본문이나 문서 식별자를 전달하지 않는다. 호스트는 v1과 `assist`를 지원할 때 `{version:1,capabilities:['assist']}`를 반환한다. 사용자가 기존 AI 버튼을 누르면 `assist({key,rev,body}, signal)`에 현재 문서 키, 마지막 저장 버전, 편집 중인 텍스트가 전달된다. 호스트 서버가 이 값과 실제 세션을 검증하고 추가 조회 범위 및 동의를 결정한다. 반환한 문자열은 상태 영역에 표시한다. 취소 버튼은 요청을 중단하고 AI 버튼에 포커스를 돌려준다. 문서·호스트 교체, 읽기 전용 전환, 연결 해제 시 진행 중인 작업을 취소한다.

`services`가 없는 기존 호스트는 `assist({body}, signal)`를 계속 사용할 수 있다. 서비스 없음이나 기능 미협상 시 버튼이 비활성화된다. 호환되지 않는 버전은 `SERVICE_VERSION`, 서비스 실패는 `SERVICE`로 알린다. 두 코드는 기존 `bm-error` 이벤트로 전달한다.

## 서버 내부 MCP 어댑터

서버 호스트는 `mcp.mjs`의 `createMcpAdapter`를 명시적으로 활성화하고 승인된 호스트 목록을 넘긴다. `open({host,user,session}, {context,retrieval}, {signal})`에 서버가 인증한 호출자와 서버가 확정한 문서·버전·검색 동의를 전달한다. `authorize(binding,selection)`는 현재 호스트·사용자·세션과 모든 선택 항목에 대한 조회 승인을 동기적으로 확인해 `true`를 반환한다. `read(documents,includeBody,binding)`는 해당 호스트의 서버 저장소에서 이를 다시 확인한 후 기존 `aiRead`와 같은 형태로 읽는다. 이 두 함수와 접속 설정은 서버에 둔다. 관련 문서 검색에는 서버의 검색 허용과 `extended`, `search`, `related` 동의가 모두 필요하며, 그림 설명은 `images` 동의까지 확인한다.

호스트 전송 계층은 메시지를 16 KiB로 제한하고 현재 인증 결과에서 얻은 식별자를 `dispatch(raw,binding,{signal})`로 매번 넘긴다. `raw`는 JSON-RPC UTF-8 메시지 하나다. `null` 반환은 전송할 응답이 없음을 뜻한다. 현재 연결은 `initialize`, `notifications/initialized`, `ping`, `tools/list`, `tools/call`, `notifications/cancelled`를 지원한다. 호환되지 않는 클라이언트는 서버가 제시한 MCP 버전을 확인한 뒤 연결을 종료한다. `tools/list` 결과의 `_meta['bm-webeditor/documents']`에서 현재 승인된 제목·버전·요청 내 참조를 읽는다. 참조를 다른 요청에 재사용할 수 없다. [MCP 수명 주기](https://modelcontextprotocol.io/specification/2025-11-25/basic/lifecycle) · [MCP 도구](https://modelcontextprotocol.io/specification/2025-11-25/server/tools)

기본 유효 기간은 60초이며 승인 16개 및 승인당 도구 실행 5회로 제한한다. 같은 승인에서는 도구를 직렬 실행한다. 로그아웃·범위 변경·전송 종료 시 승인 신호를 중단하거나 `revoke()`를 호출한다. 취소는 대기 중인 실행과 결과 전송을 막는다. 이미 시작한 동기식 저장소 읽기는 반환 직후 승인과 취소 상태를 다시 확인한다. 선택 감사 콜백은 고정 작업명과 결과 상태만 받는다. 어댑터는 두 브라우저 번들과 독립 실행 앱의 진입점에서 제외되며 네트워크 전송 계층은 호스트가 제공한다.
