# BMEditor 로컬 호스트 실습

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
