# BM Solo 공통 문서 모델과 WYSIWYG 설계

2026-12-20 · [상위 #37](https://github.com/planner77/bm_webeditor/issues/37) · [구현 순서](../exec-plans/active/ISSUE_37.md) · [무손실 이전](SOLO_37_MIGRATION.md) · [검증 계획](SOLO_37_VALIDATION.md)

설계 기준은 [main b935feb](https://github.com/planner77/bm_webeditor/commit/b935feb171c3830940c2df2e7e2db62c6c43310a)이다. #38의 공통 모델·검증기와 [#39 Markdown 변환기](SOLO_39_MARKDOWN.md)는 독립 모듈로 구현했다. 개발 서버의 저장 API에 연결했고 [검증판 편집기](SOLO_37_EDITOR.md)는 로컬에서 사용하며 현재 배포된 0.1.0의 동작은 바뀌지 않는다. 첫 제공 대상은 1인용 사이트다. 사내 포털에서 쓰는 컴포넌트는 같은 코드로 로컬 호환성을 입증한 뒤 별도 승인한다.

[#40 저장 API 상세 설계](SOLO_40_PERSISTENCE.md)는 버전별 원본, 요청 영수증, 세대·권한·트랜잭션 경계를 구체화한다. 새 v1 DB에 구현했고 #41 이전 및 #45 소비자 구현과 분리한다.

## 1. 무엇을 원본으로 삼는가

한 버전에 원본은 하나다. 0.1.0에서 저장한 모든 버전과 새 Markdown 작성본은 `versions.body`가 원본이다. 새 서식 작성본만 `bm.document` JSON을 원본으로 저장한다. HTML은 화면에 그릴 때만 생성한다. 이전 버전의 형식은 바꾸지 않는다.

| 사례 | 읽기와 저장 | 내보내기 |
|---|---|---|
| v1 Markdown을 열고 닫음 | 읽기만 수행. 변환, trim, 새 버전 생성 없음 | DB에 저장된 본문 바이트 그대로 |
| v1을 서식 편집으로 전환 | 변환 차이를 확인하고 사용자가 저장할 때 v2 JSON 생성. 취소 시 v1과 초안 유지 | v1의 원문과 v2의 JSON을 각각 선택 |
| v2에 병합 표 추가 | v3 JSON 원본에 병합과 셀 서식 유지. 파생 Markdown의 손실 표시 | JSON은 구조 보존, Markdown은 경고 후 다운로드 |
| v1을 복원 | 현재 부모를 유지하고 v4 Markdown 생성. v2·v3 및 v2에 발급한 링크는 그대로 유지 | v4 본문은 v1과 바이트 일치 |
| 지원하지 않는 구문·미래 형식 | 원본 보존. Markdown은 기존 편집기에서 계속 사용, 알 수 없는 JSON은 읽기 제한 및 소유자 원본 다운로드만 허용 | 자동 변환 저장 금지 |

[기존 내보내기 결과](../benchmark/export/RESULTS.md)에서 HTML 재입력은 일부 셀 원형과 치수를 잃었고 Markdown 보완에는 HTML이 쓰였다. [현재 화면](../../solo/app.jsx)은 skipHtml을 사용한다. 따라서 두 표현을 왕복시켜 원본을 재구성하지 않는다. 엔진 고유 JSON 역시 다른 엔진·플러그인에서 해석이 달라질 수 있어 어댑터 안에서만 사용한다.

## 2. 모듈과 책임

```mermaid
flowchart TD
  A["Solo 문서함"] --> B["React 편집 화면"]
  H["사내 포털"] --> W["Custom Element"]
  W --> B
  B --> C["편집 세션"]
  C --> E["엔진 어댑터"]
  C --> M["공통 모델과 변환기"]
  C --> P["호스트 제공 서비스"]
  P --> S["문서 API"]
  S --> M
  S --> D["저장소 어댑터"]
```

| 예정 경계 | 소유 책임 | 금지할 결합 |
|---|---|---|
| `solo/document` | 모델 검증, 의미 비교, 변환 손실, 표시·검색·AI용 파생본 | React, DOM, 엔진, DB에 의존하지 않음 |
| `solo/editor/adapter` | 엔진의 노드·마크·선택·명령과 공통 구조의 매핑 | DB 저장·네트워크·업무 권한 결정 |
| 편집 세션 | baseRev, 변경 순번, 선택, 조합 입력, 복구·충돌·저장 상태 | 공유 키 및 모델 비밀 보관 |
| React UI와 외부 래퍼 | 도구·목차·오류·포커스, 이벤트 변환과 수명 관리 | 상위 앱의 CSS·라우터·전역 상태에 의존 |
| Solo 호스트 | 인증, 트리, 태그, 버전, 저장·공유·자산·AI 서비스 구현 | 편집 엔진 데이터 직접 영속화 |
| 서버 | 권한 재검사, 모델 검증과 파생본 생성, 원자적 변경 | 클라이언트가 보낸 파생 HTML·검색값 신뢰 |

[DOC-A의 합성 결과](../benchmark/doc-tiptap-extended/RESULTS.md)를 이용해 Tiptap 어댑터를 첫 격리 검증 대상으로 삼는다. 제품 도입 전 정확한 버전·전이 라이선스·고지·취약점·오프라인 빌드와 지원 범위를 확인한다. Solo와 비교 앱의 lock을 분리한다. #24·#25의 실측·선정과 #26~#28의 후보 편입 조건은 바뀌지 않는다.

## 3. 공통 모델 v1

`schemaVersion`은 문법 세대, `rev`는 서버가 발급한 저장 이력, `seq`는 편집 세션의 초안 순서다. 제목·태그·부모·소유자·공유·권한·시간은 서비스 메타데이터이며 본문 JSON에 중복하지 않는다. 다음은 [#38의 독립 예제](../../solo/tests/model/adr.json)다. [실행 계약과 오류 코드](SOLO_38_MODEL.md)에서 한도 단위와 기본값, 호스트의 참조 검증 책임을 확인한다.

```json
{
  "format": "bm.document",
  "schemaVersion": 1,
  "blocks": [
    {"id":"b1","type":"heading","level":2,"content":[{"type":"text","text":"인수 점검"}]},
    {"id":"b2","type":"paragraph","content":[{"type":"text","text":"완료","marks":[{"type":"bold"}]}]},
    {"id":"b3","type":"table","columns":[120,160],"rows":[
      {"id":"r1","cells":[{"id":"c1","col":0,"rowspan":1,"colspan":2,"header":true,
        "blocks":[{"id":"b4","type":"paragraph","content":[{"type":"text","text":"공통 조건"}]}]}]},
      {"id":"r2","cells":[
        {"id":"c2","col":0,"rowspan":1,"colspan":1,"blocks":[{"id":"b5","type":"paragraph","content":[]}]},
        {"id":"c3","col":1,"rowspan":1,"colspan":1,"blocks":[{"id":"b6","type":"paragraph","content":[]}]}
      ]}
    ]}
  ]
}
```

| 단위 | 계약 |
|---|---|
| 문서·ID | blocks는 순서 배열. 빈 문서는 빈 문단 1개다. 블록·항목·행·셀 ID는 문서 내 유일한 불투명 문자열. 편집·이동 시 유지, 복제와 붙여넣기는 재발급. 과거 버전의 ID에는 쓰지 않는다. |
| 텍스트 | paragraph, heading(level 1~6)의 content는 text 또는 hardBreak 배열. text는 공백·탭·유니코드 정규형을 보존한다. bold, italic, underline, strike, inlineCode, link, textStyle을 중복 없이 지정한다. |
| 서식 | 블록 align은 start/center/end/justify, 들여쓰기는 0~8단계, 줄 간격은 허용 토큰이다. textStyle은 로컬 폰트 토큰, 글자 크기·전경·배경을 허용한다. CSS 문자열·임의 속성·핸들러는 받지 않는다. 링크는 검증한 HTTP(S)만 명시 클릭으로 연다. |
| 문단 구조 | quote는 blocks, codeBlock은 language와 원문 text, list는 kind(bullet/ordered/task)와 items를 갖는다. 항목은 id, blocks와 task 전용 checked를 갖는다. ordered 시작값은 양의 정수다. 구분선은 rule이다. |
| 표 | columns는 열 너비(px 또는 null) 배열, rows는 행 순서, 선택 height와 cells를 갖는다. 0부터 시작하는 col과 행 위치가 병합의 좌상단이다. 양수 span이 덮은 좌표에는 추가 셀을 두지 않는다. 중첩 표·격자 빈칸·겹침·경계 초과를 거부한다. header, 가로·세로 정렬, 채움, 테두리, 너비·높이를 검증한다. 셀의 blocks와 표시 문자열을 유지하고 수식을 실행하지 않는다. |
| 자산·외부 표 | image/attachment에 assetId, alt, caption, 치수만 둔다. 실제 바이트와 접근권은 별도 서비스에서 확인한다. 자산 준비 전 새 참조 삽입은 비활성화한다. [#17](TABLE_EXCHANGE.md)의 표 참조는 snapshotId와 고정 revision을 명시하며 문서 rev와 구분한다. |
| 예외 | 미지원 Markdown은 문서 전체 원문 유지가 기본이다. 알 수 없는 JSON 노드·마크·속성·미래 버전은 자동 삭제하지 않는다. 신규 쓰기는 422, 기존 원본은 격리하여 보존한다. |

검증 순서는 요청 바이트 한도 → 형식과 버전 → 닫힌 스키마 → 깊이·노드 수·표 면적 → ID·격자·참조 권한 → 정규화다. 큰 span의 곱을 검사하기 전에 격자를 할당하지 않는다. 제안 초기 상한은 깊이 32, 노드 10만, 총 셀 점유 5만이다. [#38 경계 검사](../exec-plans/active/ISSUE_38.md)에서 이 값을 유지했다. 깊이와 노드 수는 순회 중에도 제한한다. 기존 원문에는 신규 변환 한도를 소급하지 않는다.

JSON 정규화는 객체 키와 마크 순서만 고정하고 배열·문자열·셀·블록 순서를 유지한다. 생략 가능한 기본값의 표현을 하나로 정한다. 바이트 해시는 보존 검사용이며 의미 검사는 독립 기대 트리로 판정한다. 변환기 버전은 별도 기록한다. schemaVersion 변경 시 한 세대씩 순수 변환하고 새 버전에 기록한다. 읽기 중 자동 승격하지 않는다.

## 4. 편집 동작과 화면

| 위치 | 데스크톱 | 좁은 화면 |
|---|---|---|
| 상단 | 경로, 상태, 기록·공유·저장·더보기 | 상태와 저장을 유지하고 나머지는 메뉴 |
| 왼쪽 | 문서 트리와 문서 내 목차 전환·접기 | 요청 시 서랍 |
| 중앙 | 제목·태그, 서식/Markdown/미리보기, 문단·글자·삽입 도구, 편집면 | 단일 화면과 도구 더보기 |
| 오른쪽 | 선택한 표 속성 또는 AI 제안 | 닫을 수 있는 패널 |

DESIGN UX-01~08을 적용한다. 도구 28~32px, 일반 36px, 터치 44px 이상. H1~H6는 의미 태그로 변환하고 목차는 블록 ID로 이동한다. 폰트·색·정렬·목록·인용·코드·링크와 표는 지원 능력에 따라 표시한다. 셀 병합·분할은 유효한 직사각형에만 허용한다. 표는 자체 스크롤한다. 선택과 undo는 엔진이 관리하고 React는 선택한 도구 상태만 구독한다. 매 키 입력마다 문서 전체 직렬화·미리보기를 수행하지 않는다.

- Markdown 원문은 저장된 바이트에서 읽는다. textarea에 표시된 개행으로 무편집 원문을 재생성하지 않는다. 제목·태그·위치만 바꿀 때도 원래 본문을 그대로 복사한다.
- 전환 화면에 원문, 서식 결과, 손실 목록(블록 경로·이유·대안)을 표시한다. 비교 가능한 지원 범위에서만 새 버전으로 전환한다. 누락 위험이 있으면 원문 유지 또는 별도 사본 작성만 허용한다. 단순 보기·취소·미리보기는 저장하지 않는다.
- 서식 문서의 Markdown은 읽기 전용 파생본이다. 파생본을 직접 수정하려면 별도 Markdown 문서로 복제한다. JSON 원본에 역으로 덮어쓰지 않는다. 표준 JSON 재입력도 검증 후 새 문서 생성이 기본이다.
- 같은 편집 세션의 미리보기 왕복은 선택·스크롤·undo를 보존한다. 형식 확정과 문서 교체는 undo 경계를 미리 알린다. 조합 입력 중 Ctrl+S·단축키·자동 저장·재마운트를 유예하고 compositionend 후 최종 내용을 한 번 반영한다. 저장 실패 시 포커스와 초안을 유지한다.
- 저장 상태는 저장됨 → 변경됨 → 초안 보존 중/보존됨 → 버전 저장 중 → 저장됨이다. 실패·충돌은 별도 상태로 표시한다. 마지막 입력 2초 후 초안을 제안하고 연속 편집 시 최대 30초 간격으로 시도한다. 서버 확인 전 보존 완료로 표시하지 않는다. 브라우저 메모리만 있는 편집분의 유실 가능성을 안내한다. 공유 PC에 원문을 자동 영구 캐시하지 않는다.

## 5. 재사용 경계와 인터페이스

아래는 설계 인터페이스다. [검증용 공개 타입](../../solo/hosts/index.d.ts)과 [호스트 예](../../solo/hosts/README.md)를 함께 본다.

```ts
type Content = {kind:'markdown', source:string} | {kind:'rich', document:BmDocumentV1}
type Loaded = {key:string, rev:number, content:Content, readOnly:boolean}
type Save = {key:string, baseRev:number, requestId:string, content:Content}
interface Host {
  load(key:string, signal:AbortSignal):Promise<Loaded>
  save(change:Save, signal:AbortSignal):Promise<{rev:number}>
  resolveAsset?(ref:string, signal:AbortSignal):Promise<Blob>
  assist?(input:ApprovedInput, signal:AbortSignal):Promise<string>
}
interface EditorAdapter {
  load(content:Content):void
  snapshot():Content
  command(action:EditorCommand):boolean
  subscribe(listener:(change:EditorChange)=>void):()=>void
  setReadOnly(value:boolean):void
  destroy():void
}
```

- React가 소유한 앱에서는 BMEditor에 host, documentKey, readOnly와 콜백을 전달한다. 일반 HTML은 `<bm-editor>`를 한 번 등록한다. 복잡한 값과 host는 JS property로만 전달한다. 문자열 속성은 lang, theme, readonly 등 표시 옵션으로 제한한다. 서비스 미제공 시 저장·AI·자산 기능을 비활성화한다.
- 인스턴스별 공개 명령은 load, focus, getSnapshot, requestSave, destroy다. 변경 이벤트는 bm-ready, bm-change(seq,dirty), bm-saved(rev), bm-conflict, bm-error(code)로 한정한다. React 콜백과 DOM 이벤트는 한 전이당 한 번만 발생한다. 외부 이벤트에 본문·경로·토큰·예외 원문을 싣지 않는다.
- 읽기 전용은 호스트와 서버가 모두 적용한다. dirty 상태의 외부 load는 명시적인 저장·폐기 결정 전 거부한다. 로드 세대가 바뀌면 이전 비동기 응답을 버린다. destroy는 반복 안전하며 리스너·타이머·요청·팝업·엔진·React root를 정리한다.
- Shadow DOM 안에 스타일과 팝업 컨테이너를 함께 둔다. 색·폰트·간격 토큰만 공개한다. Shadow DOM은 권한 경계가 아니므로 신뢰된 호스트만 사용한다. iframe, 쿠키 공유, 전역 라우터 및 외부 CDN에 의존하지 않는다.
- React 패키지는 호스트 React를 재사용하고 단독 번들은 런타임을 포함한다. 동일 페이지에 두 빌드를 중복 초기화하지 않는다. 공개 API는 SemVer, 문서 형식은 schemaVersion으로 독립 관리한다. 지원 버전 밖에서는 오류와 읽기 제한을 명시한다. 사내 포털은 자체 저장·권한 어댑터를 주입한다. 다중 사용자는 별도 작업이다.

## 6. Markdown 외 서식과 전용 교환 형식

Markdown은 상호 교환과 원문 편집에 사용한다. 글꼴·크기·색·줄 간격·정렬·병합 셀·열 너비·이미지 크기처럼 GFM 밖의 요구는 JSON 스키마에서 먼저 정의한다. 향후 수식·도형처럼 v1에서 표현할 수 없는 기능은 새 형식 버전과 변환 검사를 먼저 추가한다. HTML 주석이나 숨긴 스크립트에 원본을 넣지 않는다.

| 파일 | 사용자에게 보이는 선택 | 저장 내용과 재입력 |
|---|---|---|
| `.md` | 원문 받기 / Markdown으로 변환 | 기존 원문은 그대로 다운로드. 서식 문서는 차이 목록을 먼저 표시하고 사용자가 동의한 사본만 출력 |
| `.bmdoc.json` | 서식 보존 문서 | 현재 선택한 저장 버전 1개의 구조와 제목·태그를 이식한다. 초안이면 먼저 저장하도록 안내한다. |
| HTML | 보기·인쇄 | 검증된 모델에서 일시 생성한다. 영구 원본이나 복원 수단으로 사용하지 않는다. |

전용 파일은 UTF-8 JSON, `application/json`이다. 최상위 필드는 `format="bm.file"`, `fileVersion=1`, `title`, `tags`(문자열 배열), `content`, `assets`(참조 목록)로 닫는다. content는 `{kind:"rich",document}` 또는 `{kind:"markdown",source}` 중 하나다. 문서 본문 예시는 3절의 bm.document 객체다. 원본 Markdown의 개행도 JSON 문자열 이스케이프 해제 후 일치해야 한다. 자산 항목은 파일 내부 식별자·미디어 형식·길이·무결성 지문만 허용한다. DB 키·서버 주소·원시 경로·과거 버전·공유·인증·초안은 내보내지 않는다.

가져오기는 확장자 외에 형식·크기·스키마·참조 목록을 검사하고 새 문서·새 rev 1로 만든다. 자산은 호스트가 별도로 접근권과 바이트 일치를 확인해야 연결한다. 미해결 항목은 목록과 대체 문구를 보이고 참조를 지우지 않는다. 파일 하나로 바이너리까지 복원된다고 표시하지 않는다. 전체 이력·첨부의 보존은 별도 백업 범위다. 폰트가 없는 PC에서는 지정 토큰은 유지하고 대체 글꼴 사용을 알린다.

## 7. 편집·보기 전체 화면과 문서 개요

전체 화면은 편집 권한과 독립인 표시 상태다. 편집·미리보기·공유 읽기 각각에서 진입 버튼을 제공한다. 진입으로 읽기 문서에 편집 권한이 생기지 않는다.

| 표시 상태 | 상단 | 본문과 패널 |
|---|---|---|
| 편집 전체 화면 | 제목·저장 상태·저장·보기·전체 화면 해제 | 문서함과 AI를 접고 도구와 본문을 확대. 개요를 다시 열 수 있다. |
| 읽기 전체 화면 | 제목·개요·전체 화면 해제 | 읽기 폭과 넓은 표 영역을 구분한다. 공유 뷰에는 내부 경로나 편집·저장·AI를 노출하지 않는다. |
| 기존 화면으로 복귀 | 진입한 버튼 또는 대응 버튼에 포커스 | 패널 열림·너비·스크롤 기준 블록과 상대 위치, 편집 선택을 복원한다. |

기본은 앱 영역을 채우는 집중 보기다. 사용자 동작과 호스트 허가가 있는 경우에만 브라우저 전체 화면을 요청한다. API 미지원·거절 시 집중 보기를 유지하고 해제 방법을 알려준다. fullscreenchange로 실제 상태를 동기화하고 시스템 Esc 해제도 반영한다. 앱 내부 Esc는 최상단 대화상자·팝업을 먼저 닫는다. 브라우저 기본 동작과 조합 입력을 가로채지 않는다. 모드·크기 전환은 같은 인스턴스의 레이아웃만 변경한다. 편집→미리보기는 전체 화면을 유지하며 링크 공유에는 표시 상태를 저장하지 않는다.

**문서 개요**는 현재 문서 안의 제목 트리다. 왼쪽에서 문서함 트리와 탭으로 전환한다. 공유 페이지에서는 개요만 제공한다.

1. Markdown은 현재 렌더러와 같은 구문 트리의 제목 노드, 서식 문서는 heading 블록을 문서 순서로 읽는다. 문서 자체 제목은 루트로 한 번만 표시한다. 코드 펜스·원시 HTML·주석·서식만 굵은 본문은 제외한다.
2. 현재 제목 레벨 이상인 스택 항목을 제거하고 남은 가장 가까운 상위 제목 아래에 연결한다. H2→H4에 가짜 H3를 넣지 않는다. H1부터 H6까지 접고 펼치며 제목이 없을 때는 빈 상태를 표시한다.
3. 동일한 제목도 블록 ID로 구분한다. Markdown은 구문 위치와 세션 키로 참조하고 저장 원문에 앵커를 삽입하지 않는다. 여러 인스턴스의 DOM ID는 인스턴스별로 구분한다. 공유 뷰에서 내부 키를 URL에 싣지 않는다.
4. 클릭·Enter는 고정 툴바 높이를 보정해 이동한다. 편집에서는 대응 위치로 커서를 옮긴다. 읽기에서는 제목에 포커스를 둔다. 스크롤 시 현재 항목을 강조하고 키보드·스크린리더에서도 식별한다. 접힌 항목의 상위 경로를 표시한다.
5. 제목 수정·레벨 변경·이동·삭제·undo·버전 보기 후 갱신한다. 조합 확정 전에는 기존 개요를 유지한다. 삭제된 위치는 가장 가까운 남은 이전 제목 또는 문서 시작으로 복구한다. 공유 버전의 개요는 그 버전의 공개 렌더링 결과만 사용한다.


## 8. #41 세대 이전 상세화
[이전 도구 계약](SOLO_41_MIGRATION_TOOL.md)에서 동결 v0 백업과 독립 staging, 전수 typed-row 비교, 배치 checkpoint, verified/격리 active 분리와 복귀 조건을 구체화한다. [구현 및 복귀 증거](../exec-plans/active/ISSUE_41.md)에 따라 Python SQLite 작업과 Node 독립 전수 대조를 분리하고 검증된 출력 묶음만 격리 실습에 사용한다. 기존 Markdown은 모든 rev에서 원본 보존만 수행하고 자동 JSON 변환하지 않는다. v0 비호환 행은 차단·별도 결정(절단이나 기존 validator 우회 금지). #40 0.2.0 게시와 기존 0.1.0 운영은 별개이며 운영 변경은 #48 및 별도 Owner 승인을 요구한다.

## 9. #48 읽기 점검과 호환 기준

[격리 전환 절차](SOLO_37_MIGRATION.md#7-48-점검-경계)에서 읽기 점검은 별도 API 기동 모드로 제한한다. 사용자에게 편집 가능한 화면을 열지 않는다. 호스트가 단일 파일을 마운트하기 전과 앱이 SQLite에 접속하기 전에 각각 정지된 단일 파일 조건을 검사한다. 운영 복귀 가능성은 패키지 버전 문자열이나 user_version만으로 판단하지 않는다. 초안·자산·공유 승인을 포함한 9개 테이블과 요청 영수증을 그대로 읽을 수 있는 빌드가 필요하다. [V12 격리 검증](../exec-plans/active/ISSUE_48.md)은 합성 데이터에 한정한다. 승인된 [운영 전환 증거](../exec-plans/active/ISSUE_48.md#030-운영-전환)는 별도로 관리한다.
