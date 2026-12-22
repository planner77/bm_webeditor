# BM Solo [#68](https://github.com/planner77/bm_webeditor/issues/68) · 0.7.0

## 계획

2026-12-22 · PLAN / OPEN · HIGH · 기준 main `c458244fc4ba516a4314d3945ce600372ba51653`; #66 이후 구현, [공통 계약](../../architecture/SOLO_66_68_070.md) · [Codex 실행](SOLO_070_CODEX_PROMPT.md). AC1 위/아래 첨자, AC2 노트, AC3 버전·변환·소비자 회귀 유지. Owner 승인(2026-12-22): 페이지 구분 없는 웹 구조에서 문서 끝 미주를 우선 지원하고, 페이지 하단 각주 및 인쇄 조판은 별도 후속 검토한다. AC2의 최소 하나 조건을 충족하며 각주 동시 구현은 이번 범위에서 제외한다.

- LOCAL_ONLY, SINGLE 우선. solo/document, editor, content/schema/store, 관련 API/host/AI/테스트 담당. HIGH 모델·영속/공유 보안 독립 read-only QA 1명 최종 검토. 역할/모델/effort, 실행 수, 시간, 요약량, token 기록(미수집 UNKNOWN). 비교 영역과 후보 Gate 변경 없음.
- REUSE_DECISION: [격자·문서 validator](../../../solo/document/model/index.mjs), [structure](../../../solo/document/model/structure.mjs), [v1 schema](../../../solo/document/schema/bm-v1.schema.json), [codec](../../../solo/document/markdown/index.mjs), [adapter](../../../solo/editor/adapter.mjs), [views](../../../solo/document/views/index.mjs)와 existing history/restore/search/share/AI/host 사용. 별도 DB나 편집기, paid extension, Markdown HTML 실행 금지.
- TEST_LIFECYCLE_REVIEW: #38/39/40/41/42/44/45/47/48/50~58/62/63/64/67 기존 fixture·실패 및 schema/codec/persistence/AI/호스트 검사 유지. [회귀 인덱스](../../REGRESSION_INDEX.md) · [실패 원장](../../ISSUE_68_FAILURE_ANALYSIS.md). 기존 FOOTNOTE/HTML 원문 보존 회귀는 삭제/완화하지 않는다.

## 모델 및 영속 호환성

- bm.document schemaVersion 2를 신규 기능에만 사용한다. v1 schema/검증/정규화/text-1 projection을 그대로 보존하고 v1 일반 편집(신규 rich 포함)은 v1 유지, 최초 첨자/노트 적용 시 작업 원본을 v2로 승격한다. undo는 실제 문서/선택과 승격 상태를 복원하거나 v2 유지 정책을 명시하고, 열기/보기만으로 승격·저장하지 않는다. v2 문서의 버전 저장/복원에서 임의 downgrade 금지. 여기서 schemaVersion은 DB generation과 별개: DB user_version=1, 기존 version_content.schema_version과 projection_version 활용, 기존 9개 테이블 구조 유지. 기존 DDL 변경 필요 시 Owner 별도 승인.
- v2 closed schema에서 text mark에 superscript/subscript 추가(상호 배타, 하나의 text run에서 동시 존재 거부; toolbar toggle 상대 제거, 다른 mark 보존). 수식/HTML 입력과 혼동 금지. 코드블록은 기존 제한 유지. PM mark renderHTML은 sup/sub allowlist와 semantic HTML, mixed selection 상태 제공. selection/caret stored marks, toggle/undo/redo 및 다른 mark와 조합 검사.
- Note 모델: 문서 내 inline atom noteRef {type:'noteRef', noteId}는 단일 참조, 대응 정의는 top-level 노트 섹션(블록 리스트 안의 전용 notes block, 마지막 1개)에 stable ID와 noteId가 있는 정의 목록. 정의는 단순 rich paragraph/text marks만 허용, nested note/table/image/attachment/외부 참조 금지. 정의 ID와 일반 block ID 충돌 검증. 모든 ref는 정확히 1개 정의, 중복 ref/정의/고아/깨진 참조 거부(이동·삭제 중간 상태를 persist하지 않음), 문서 읽기 순서로 번호 매번 파생(저장 번호 없음), ID 새로 붙이기 없이 재정렬. 한도 기존 3.2MB/500000자/100000nodes/depth32와 합산, 노트 수 추가 상한 1000으로 시작. 빈 정의·하나의 참조는 허용하여 편집 시작 가능. 마지막 섹션은 본문 개요 제외, 내용 끝 이동 가능, section 전체를 일반 편집/표 삽입 대상으로 사용하지 않음.
- Insert는 선택 위치에 atom+정의를 한 transaction으로 추가하고 정의로 이동. 참조에서 정의/정의에서 참조 왕복, 삭제 명령은 두 객체를 하나의 step으로 삭제(일반 backspace/delete 및 multi-selection도 검증), undo/redo에서 재번호/내용 보존. 복사·붙여넣기는 plain text/안전한 숫자 표현 우선, 내부 노트 복제 미지원 시 명시하고 깨진 ID를 만들지 않는다. 시각적 번호는 UI에서만 계산, 내부 ID 숨김. 실제 참조의 사용자 문맥 공유 버튼은 문서 밖 URL을 만들지 않는다.
- 구조 validator는 schema version에 따라 독립 정의 resolver/정규화 사용(현 oneOf가 type/kind만 분기하는 점 검토), JSON Schema 파일과 Python 독립 schema 검증을 v1/v2별 적용. bm.file fileVersion 1 wrapper가 v2 payload를 담을 수 있도록 버전별 파일 계약을 분기하고 외부 클라이언트가 오인할 위험이면 명시 fileVersion 2 선택, v1 canonical bytes 절대 변경 금지. 구현 착수 시 wrapper 최종 계약 및 기존 importer의 VERSION/read-only 동작 기록. 변경된 API/SDK host type/협상·capability 명시, v2 지원되지 않는 호스트는 원본 다운로드/읽기 전용/거부, 자동 v1 변환 금지.
- content.mjs supported/encode/snapshot, schema.mjs verify, app/hosts, draft checksum, image manifest/backup/restore/migration oracle 및 export/import를 추적한다. schema_version 실제 값 저장, v2 projection은 text-2로 분리하고 v1 기존 검증 hash 유지. v2 plain/search는 참조 위치와 노트 본문을 정확히 1회 읽기 순서로 포함, Markdown escape 및 길이 제한 유지. v2 저장·복원에서 과거 payload/hash/body/metadata/asset manifest/grant/receipt 무변경을 확인. unknown 버전은 기존 원본 read-only fallback 유지.
- 공유 display는 raw noteId/id/내부 자산 경로를 그대로 보내지 않고 순서 기반 임시 로컬 앵커·번호/본문만 표시(사용자 제공 내부 ID 및 링크 키 노출 금지). fixed revision 번호/내용 고정, revoked share는 기존 차단. AI context/tools/proposal은 평문·번호/정의 내용을 필요한 승인 범위만 반영. 참조 원자 경계를 넘어서는 proposal은 미적용·명시적 거부(원본 구조를 text로 덮지 않음). 기존 AI egress consent/preview 제한 유지. Markdown에서 footnote 문서 원본 bytes·BOM·CRLF와 기존 FOOTNOTE 제한 유지. 명시 rich 전환 확대는 이번 제외; v2 rich → Markdown 사본은 첨자 손실/노트 지원 제한 명시, 현재 codec reparse가 보장되지 않으면 복사 미제공(보존 .bmdoc.json 제공). 원본 저장 포맷과 Markdown 사본 혼동 금지.

## UI

상단 글자 팝오버에 위 첨자/아래 첨자(aria-pressed/mixed) 및 본문 참조 메뉴. 미주는 마지막 문단 하단에서 번호/본문/원참조 돌아가기, 글자 크기만으로 의미 전달 금지. #66 command registry 및 공통 keyboard/IME/undo, focus/viewport 규칙 재사용. 편집 화면과 읽기/공유에서 같은 번호·문서 순서. page-break/인쇄 조판·DOCX/수식 기능 제외. UI_POLICY_RESULT: UX-01~09 계획, 5개 폭·호스트·접근성/IME의 실제 증거와 화면 비교는 구현 후.

## 검증 계획 (신규 검사 NOT TESTED)

| ID | AC | 케이스 / 기대 | 기존 검사 경로 |
|---|---|---|---|
| I68-V01 | 1,3 | v1 canonical/hash 고정, v2 schema valid/invalid, 동시 sup/sub 및 잘못된 필드·ID·참조 거부, 1000 노트/총 bytes/깊이 경계, 미지원 버전 read-only | [model](../../../solo/tests/model/v01.test.mjs), [schema](../../../solo/tests/model/check-schema.py) 확장 또는 별도 v2 suite |
| I68-V02 | 1 | mark toggle/해제/mixed/다른 mark/IME/undo, 저장·재열기·보기/공유/호스트 | [browser](../../../solo/tests/editor/browser.py), [host](../../../solo/tests/editor/host.py) |
| I68-V03 | 2,3 | 노트 추가·번호 변경·이동/왕복·수정·삭제/undo, pasted/cut/stale 구조, 표/목록 속 참조 경계, broken ref 거부 | [contracts](../../../solo/tests/editor/contracts.test.mjs), browser |
| I68-V04 | 3 | Markdown 각주 BOM/CRLF bytes 원본, 경고 및 사본 취소, rich 파일 왕복/unknown version, HTML XSS 방어 | [codec](../../../solo/tests/codec/v02.test.mjs), [downloads](../../../solo/tests/codec/downloads.py) |
| I68-V05 | 3 | v1/v2 혼재 저장·초안/동시 편집·복원·fixed share/revoke, version/hash 비교, 검색·AI context/evidence/selection·proposal 제한, 이미지 보존 | [persistence](../../../solo/tests/persistence/v03.test.mjs), [AI context](../../../solo/tests/ai/context.test.mjs), [AI proposal](../../../solo/tests/ai/proposal.test.mjs), [server](../../../solo/test.mjs) |
| I68-V06 | 3 | 0.6.0 백업 DB+images 격리 복제→0.7.0 읽기·저장→v2 생성→백업 복원, 이전 버전 read-only 호환 및 downgrade 방지, 이전 문서/버전/설정 대조 | [Docker](../../../solo/check-docker.py), [migration](../../../solo/tests/migration/v05.py), [images](../../../solo/tests/migration/images.py) |

직접 suite를 기존 [verify.mjs](../../../solo/verify.mjs) registry에 포함(경로/지문 수집도 갱신), FULL 및 통합 gate는 공통 설계에 따른다. #24 실제 Excel·Windows 한글 IME/사내 LLM·CA 실연결은 기존 NOT TESTED 유지; 합성/헤드리스와 구별. 0.7.0 NOT PUBLISHED/NOT DEPLOYED, Owner FINAL 없음.

### 착수 결정

#66 직접 검증 49df9ed 이후 LOCAL_ONLY. bm.file v2는 rich schemaVersion 2 전용으로 분리한다. 미지원 버전 검사값은 3으로 이동하고 v1 wrapper에 v2를 섞는 거부는 유지한다. 기존 v1과 Markdown은 무변경. 로드한 v2는 유지하고 v1 작업본의 신규 기능 승격은 undo로 복원한다. 호스트는 documentVersions로 명시 지원한 경우에만 v2를 편집한다. 모델·저장·표·호스트는 #66과 같은 단일 담당, 통합 시 독립 검토.

직접 검사 · I68-V01~06. Linux x64 Node 24.22.3 npm run build, node --test tests/{model/v01,codec/v02,editor/contracts,persistence/v03,ai/context,ai/proposal,ai/tools}.test.mjs 122/122 (13887ms), python3 tests/model/check-schema.py, tests/editor/host.py, tests/integration/notes.py 각각 exit 0. 미지원 버전 보존, 참조 경계 제안 거부, v2 host opt-in과 미지원 거부, 첨자 혼합·상호 해제·미주 재번호 및 표·왕복·공유를 확인했다. 통합 게이트 별도.

## 0.7.0 통합 결과

제품 `7ab7ad6bde74a6fafd09c59988f1a80a37c75be3` · [소스·환경·명령·통합 결과와 운영 상태](ISSUE_66.md#070-통합-결과). 신규 bm.file v2는 v2 rich 전용이다. 구형 호스트는 v2를 거부한다. 이전 원본은 열기만으로 변경하지 않는다.

| 검사 | 판정과 근거 |
|---|---|
| AC1 V01~02 | PASS · 두 독립 schema, 첨자 혼합·상호 배타·해제·저장·재열기와 공유. 기본 마크 병용, caret 및 undo |
| AC2 V03 | PASS · 미주만 구현. 앞 삽입·인접 왕복·재번호·수정, 참조 삭제·일반 Backspace와 undo, 표 셀과 범위 cut 거부 |
| AC3 V04~05 | PASS · BOM/CRLF와 FOOTNOTE 원문 보존, 전용 파일 왕복과 Markdown 사본 차단, 버전별 해시·초안·복원·고정 공유와 회수, 검색·AI 투영, 제안의 참조 경계 거부 |
| AC3 V06 | PASS · [Docker 업그레이드](../../../solo/tests/integration/upgrade.py)와 [복합 작성](../../../solo/tests/integration/organize.py). 실제 운영 전환과 별도 |

UI_POLICY_RESULT 및 독립 QA는 주관 #66에 통합했다. #60과 비교 영역 변경 없음. 각주·인쇄 조판은 승인된 제외 범위다.

[정식 게시](ISSUE_66.md#원격-반영과-정식-게시) 및 [0.7.0 운영 전환·보존 검증 완료](ISSUE_66.md#070-운영-전환) · 종료는 Owner FINAL 또는 명시 위임과 운영 검증 후 #68 → #66 순서로 진행한다.
