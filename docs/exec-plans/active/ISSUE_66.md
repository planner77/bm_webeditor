# BM Solo [#66](https://github.com/planner77/bm_webeditor/issues/66) · 0.6.0

[0.6.0 반영분과 남은 작업 · OPEN](#060-후속)

초기 계획 · 2026-12-22 · OPEN · HIGH · 기준 main 25d2c01713bcff1ea6bbf368fc8421ccee701163. 주관 [#64](ISSUE_64.md), 연계 [#66](ISSUE_66.md), [#67](ISSUE_67.md). Owner가 설명 가능한 폴더형 문서와 로컬 볼륨의 별도 이미지 파일 및 백업을 선택했다. 로컬 구현과 검증까지 진행한다. 원격·릴리스·운영·Issue 종료는 제외한다.

## AC와 범위

작성 제목을 낮추고 글자·셀을 본문 위에 띄운다. 기존 명령·키보드·호스트를 재사용한다. 전체 우클릭 메뉴와 미지원 표 명령은 별도다.

REUSE_DECISION · #62~65 서식 생성·표·패널, 기존 adapter와 저장·백업 경로를 확장한다. DB 스키마, 공통 후보, 라이선스 변경 없음. TEST_LIFECYCLE_REVIEW · #37·40·48·61~65 회귀와 AI·호스트 검사 유지. 기존 slider 역할 검사를 실제 경계선 역할로 옮겨 같은 폭과 키보드 증감을 검증한다. UI_POLICY_RESULT · UX-01~09, [배치 계획](ISSUE_64.md#화면-계획), 다섯 폭·키보드·브라우저·파일 실패 경계 대조.

LOCAL_ONLY · SINGLE 담당이 solo/와 작업 문서 소유. 저장·이미지 보안 경계는 최종 독립 read-only QA. 합성 v1, Chromium, Node 24, Docker 격리, verify.mjs 사용. 원본 로그 비공개. Windows IME와 실제 Excel은 #24에서 추적한다. [회귀](../../REGRESSION_INDEX.md) · [실패](../../ISSUE_66_FAILURE_ANALYSIS.md).

## 로컬 결과

[검증과 source](ISSUE_64.md#통합-검증) · 서식 및 Markdown 작성 제목을 18~22px, 상하 여백 각 5px로 줄였다. 글자·셀은 화면 안에 고정되는 팝오버로 열어 본문 좌표를 유지한다. Esc와 바깥 클릭으로 닫는다. 상세 서식 대화상자와 분할·병합 명령 및 호스트의 집중 보기 종료 순서를 기존 브라우저 검사로 확인했다. 등록된 통합 검사와 Windows 헤드리스 두 브라우저에서 높이·경계·Esc 확인. 보류 중인 나머지 표 명령과 메뉴는 이 기록의 수용 범위 밖이다.

## 0.6.0 릴리스 승인

2026-12-22 · 기존 구현 1b40f53, main 25d2c01. Owner가 현재 구현으로 정식 0.6.0과 latest 게시, 기존 운영 데이터와 설정을 보존한 전환, 관련 문서와 불필요한 워크트리 정리를 승인했다. [#64](ISSUE_64.md)가 통합 기록을 맡는다. #64와 #67은 개별 AC 충족과 운영 확인 뒤 수동 종료한다. #66은 표 명령과 컨텍스트 메뉴 잔여 범위로 OPEN 유지. 라이선스·SBOM·브라우저·Docker·복원과 독립 검토를 최종 버전 소스에서 확인한다. 기존 결과는 설계와 검사 재사용 근거로만 활용한다.

## 0.6.0 후속

[통합 검증](ISSUE_64.md#060-검증과-운영-전환) · 제목과 서식 팝오버만 이번 릴리스에 반영했다. Owner가 OPEN 유지를 결정했다. 표 행·열과 선택 명령, 컨텍스트 메뉴, 클립보드 권한 및 키보드·Tab 동작과 제약 매트릭스는 별도 인수 대상으로 남는다.


## 0.7.0 상세 설계 및 실행 계획 · 2026-12-22

상태 PLAN / OPEN · 기준 main `c458244fc4ba516a4314d3945ce600372ba51653`, 제품 0.6.0 `6c7f7fe6a76db2e8cbcdc0bb8fa4dad07b29f288`. Owner는 잔여 #66, #68을 순차 구현·통합하고 0.7.0 릴리스까지 진행할 계획 수립을 승인했다. 주관 #66, 연계 [#68](ISSUE_68.md). [공통 계약](../../architecture/SOLO_66_68_070.md) · [Codex 실행](SOLO_070_CODEX_PROMPT.md). 기존 AC1~3 모두 유지하며 0.6.0 부분 PASS를 최종 PASS로 재사용하지 않는다. 이번 문서 및 이슈 갱신만 [Owner 한정 예외 승인](../../architecture/SOLO_66_68_070.md#원격-반영owner-승인)을 적용한다.

### 구조·재사용 및 구현 순서

- HIGH, LOCAL_ONLY, SINGLE 우선. 첫 단계에서 실제 최신 main/dirty 상태 및 기존 코드·테스트를 확인하고 단일 담당자가 solo/editor와 solo/tests를 수정한다. 최종 고위험 검토는 독립 read-only QA 1명, 전환 근거·실제 모델/effort/호출·시간 기록. 미수집 토큰 UNKNOWN. 비교 후보/공통 lock/평가 변경 금지.
- REUSE_DECISION: [table.mjs](../../../solo/editor/table.mjs)의 grid/resize/clipboardTable/tsv 및 모델 reserve/HOLE/OVERLAP 검사를 유지. [adapter.mjs](../../../solo/editor/adapter.mjs) activeTable/command/ProseMirror history, [surface.jsx](../../../solo/editor/surface.jsx) Tools/기존 popup, host adapter 재사용. ProseMirror 공개 API만 사용; 별도 표 엔진·상용 확장 불필요. #63의 마지막 표 탈출 및 undo 보존.
- 1. 좌표 기반 격자 계산(셀 anchor, 점유 좌표)과 순수 변환을 분리한다. 행/열 삽입은 경계를 가로지르는 span 확장, 이후 anchor 이동, 빈 cell만 생성. 삭제는 해당 span 축소 및 살아남는 anchor를 다음 살아 있는 행/열로 이동(내용·ID 유지); 완전 삭제 셀은 명시적 사용자 명령으로만 삭제. 마지막 행/열 삭제 명령은 비활성, 표 전체 삭제 별도. 표 삭제 후 빈 문서나 인접 표에도 적법한 문단과 caret을 보장한다. 각 명령은 복제본 검증 후 원자적 한 history step, 실패 시 트랜잭션·선택·원본 불변. 행 height, 열 width, 머리글과 기존 서식 보존. 256열/50000셀/500000자/3.2MB 등 기존 한도 유지.
- 2. 선택 모델(현재 셀/행/열/표 및 사각형; 병합 경계를 가로지르면 전체 span으로 확장하거나 불가능 명령 비활성). 셀 ID와 실제 현재 doc/selection으로 계산, stale 메뉴/async clipboard 결과는 취소. 다중 셀 병합은 닫힌 직사각형만 허용, 블록은 행 우선 순서로 모두 보존; split은 기존 규칙. 읽기 전용/IME/표 밖/한도 및 undo 가능 여부를 공통 command state에서 판단. 전체 표/행/열 선택은 DOM 색상만이 아닌 실제 작업 범위; 선택 강제 삭제 대신 명확한 명령.
- 3. command registry를 공통화(명령 ID, label, shortcut, enabled/checked, selection scope, execute). 상단 표 메뉴, 기존 글자·셀 팝오버, 본문 우클릭 메뉴에서 같은 명령 호출. 선택 안 우클릭은 선택 유지, 선택 밖은 클릭한 caret을 기준으로 한다. Shift+F10 및 ContextMenu 키, 메뉴 방향키/Home/End/Enter/Esc, 포커스 복원·바깥 클릭·스크롤/resize·문서 전환 해제. Shadow DOM 및 React 호스트 범위에서 이벤트·ARIA ID 격리, viewport 안 위치 보정. native 메뉴를 전역 차단 금지. 메뉴 열기/선택만으로 dirty/저장/undo 생성 금지.
- 4. 복사/잘라내기/붙여넣기는 사용자 gesture 및 기존 inert HTML/TSV/plain/image 검사 사용. navigator.clipboard 기능·permission 거절/비보안 origin/미지원이면 native Ctrl+C/X/V 안내; 허용된 copy가 완료되기 전 cut 금지, 권한 실패 시 편집·선택 유지. formula egress 기존 방어, HTML allowlist, 중첩 표/외부 URL·임의 파일/대용량 금지. 브라우저 기본 단축키 충돌을 피하고 Tab/Shift+Tab은 표의 anchor 셀 순서로 이동(병합 중복 방문 금지); 첫/마지막 경계에서 탈출 가능, 마지막 Tab 자동 행 추가는 이번 범위 제외. 기존 Ctrl+Z/Y/B/I 및 OS 단축키 유지. Markdown 작성에서는 native 메뉴와 안전한 텍스트 명령만; 읽기/공유에는 쓰기 명령 없음.
- 5. 지원·제약 매트릭스를 사용자 안내에 확정한다. 표 삽입/삭제, 행·열 전후 삽입/삭제, 선택, 병합/분할, 정렬·테두리·음영·너비/높이·머리글, 표 위/아래 문단, 복사/잘라내기/붙여넣기/undo/redo/기본서식; 명령별 scope, 진입점, 단축키, 제한, 실제 확인을 명시. Word의 기능을 참고하되 UI 복제·오피스 파일/스프레드시트 계산은 제외.

### AC별 로컬 검증 (계획 ID, 아직 NOT TESTED)

| ID | AC | 입력/기대 결과 | 검사 경로 |
|---|---|---|---|
| I66-V01 | 1 | 1×1, 3×4, span 내부/경계 삽입·삭제, 마지막 행/열, 한도·잘못된 명령: 유효 격자, 내용/ID/스타일 유지, 실패 원본 불변 | 기존 [contracts](../../../solo/tests/editor/contracts.test.mjs) 확장 |
| I66-V02 | 1,3 | 사각 선택/병합/분할/크기·스타일/표 삭제, 선택 복귀·undo/redo 단위 및 #63 마지막 표·검색 projection | 같은 계약 및 [editor browser](../../../solo/tests/editor/browser.py) |
| I66-V03 | 1,2 | 메뉴·상단 동등 상태, 선택 안/밖 우클릭, Shift+F10/메뉴 키, Esc/Tab/방향키, focus, 5폭/전체 화면/스크롤/고대비, 메뉴에서 문서 변경 없음 | [organize](../../../solo/tests/integration/organize.py) 재사용 및 browser 신규 케이스 |
| I66-V04 | 2,3 | clipboard 허용/거부/미지원, cut 실패·stale selection, 악성 HTML/TSV formula 방어, 합성 Excel HTML/TSV·image, 읽기 전용 | browser와 계약 |
| I66-V05 | 3 | Tab/Shift+Tab 병합 anchor 1회 및 경계 탈출, IME composition, 기존 키/undo/selection, Chrome/Edge 5폭 | browser, [Windows](../../../solo/tests/integration/windows.py) |
| I66-V06 | 3 | React/Web Component 각각 명령·팝오버/키·Shadow DOM 격리 및 기존 #47/AI 선택·호스트 회귀 | [host](../../../solo/tests/editor/host.py), [AI host](../../../solo/tests/ai/host-browser.py) |

UI_POLICY_RESULT 계획 UX-01~09: 아래 공통 설계의 화면 배치·실제 UI 비교, 390/768/1024/1440/1920px, pointer/keyboard/한·영·베트남어, 28~32px compact/44px touch, 문서 폭/스크롤 유지. TEST_LIFECYCLE_REVIEW: I66-N01/F01 및 #63/#46/#47 전체 회귀; I66-F01 port 격리, BM_IME 별도. 기존 테스트 삭제·skip 금지. #24 실제 Excel/Windows IME 및 사내 CA/LLM은 미검증 유지. #26~28 변경 금지.

QUICK: 관련 Node contract, browser/host 직접 검사(실제 명령은 기존 파일 기준). FULL은 [공통 계획](../../architecture/SOLO_66_68_070.md) 적용. 실제 실행/증거·최종 acceptance·실패는 본문과 [실패 원장](../../ISSUE_66_FAILURE_ANALYSIS.md)에 추가한다. 신규 구현·검증 NOT TESTED, 0.7.0 NOT PUBLISHED/NOT DEPLOYED.

### 0.7.0 착수

2026-12-22 · origin/main 1be7affab44b3fe2f4df1dc81d62552b3f139407, 기존 clean main c458244에서 FF. #60 CLOSED와 #66 댓글, #68 본문, 기존 실패 이력 대조. LOCAL_ONLY, HIGH, SINGLE 구현 후 공유·영속·원자 변경 위험 때문에 MULTI 독립 QA 1명(read-only). Manager 단독 writer. Owner가 일반 FF, 정식 0.7.0과 latest를 요청했다. 운영 승인·편집 중지와 FINAL은 각각 확인한다. 기존 예외 미사용. Node 24.22.3 Linux x64, Playwright, 기존 표·history·host·검사 재사용. 비교 영역 제외.

직접 검사 · I66-V01~06. npm run build, node --test tests/editor/contracts.test.mjs (9/9), python3 tests/editor/browser.py 및 host.py exit 0. Chromium 다섯 폭 메뉴 좌표·Esc, 병합 선택/Tab·undo/redo, 권한 거부와 지연 취소, 합성 HTML/TSV, React와 Web Component 각 5개 동시·100회 정리. [명령 범위](../../../solo/README.md#070-서식-편집-명령). Windows·실제 IBus 및 정확 릴리스 게이트는 통합 단계에서 재검증한다.

## 0.7.0 통합 결과

2026-12-22 · 1be7aff 승인 계획에서 #66 49df9ed → #68 053e68a → 875f65d → 2ba923e → 18af7eb → 제품 `7ab7ad6bde74a6fafd09c59988f1a80a37c75be3`. DB generation 1, 기존 v1 schema와 DDL 원본 불변. [사용 안내](../../../solo/README.md#첨자와-미주) · [호스트](../../../solo/hosts/README.md) · [운영 절차](../../../solo/OPERATIONS.md#070-전환과-복구). 상단의 계획·0.6.0 결과와 분리한다.

| AC · 검사 | 결과 | 근거 |
|---|---|---|
| #66 AC1 · V01~03 | PASS | 1×1·3×4, 잘리는 병합 거부, span 삽입·삭제, 사각 선택, 병합·분할·표 삭제와 undo/redo, 표 도구 및 우클릭, 명령 표 |
| #66 AC2 · V03~04 | PASS | Shift+F10·메뉴 키, Esc·포커스, 권한 거부·미지원·지연과 성공, 일반 텍스트 cut, HTML/TSV·수식과 이미지 방어 |
| #66 AC3 · V02·05·06 | PASS | 병합 Tab/Shift+Tab 및 탈출, 강제 색상, 전체 화면, Linux IBus, React/Web Component 각 5개 동시·100회 정리와 Shadow DOM 메뉴 이탈 |
| #68 AC1~3 · V01~06 | PASS | [버전·미주 근거](ISSUE_68.md#070-통합-결과) · 호스트 v2 명시 지원, v1 전용 거부, 미지원 버전 읽기 전용 |
| I070-V01~02 | PASS | 직접 검사 후 혼재 본문과 부모 관계, 기존 이미지·캡션, 표·첨자·미주, 초안 복구, 고정 링크·회수, AI 평문 및 제안 거부 |
| I070-V03~05 | PASS | 전체 registry 및 아래 별도 검사. 0.6.0과 중간 후보의 검사 결과로 대체하지 않았다 |
| I070-V06 | 합성 PASS | [격리 복원](../../../solo/tests/integration/upgrade.py) · 0.6.0 사본에서 0.7.0 읽기·쓰기, v2 재복원, 이미지 해시와 9개 테이블 및 회수, v2 쓰기 전 사본만 이전 이미지로 읽기 |
| I070-V06 운영본·V07 | 별도 기록 | 실제 운영 승인과 동결·복원, 원격 반영 및 digest는 아래 후속 기록으로 판정한다 |

### 실행 근거

- Linux x64 Node 24.22.3, npm 11.19.1, Python 3.12.11, Playwright 1.66.1, Chrome for Testing 153.0.8010.12, Docker 29.8.0 linux/amd64. 로컬 이미지 `sha256:a44f0b1fd8aa8491ce6b1935f26f7b56dde059bc8fe8bff206aa9a0d6b971429`. OCI version 0.7.0과 revision, 패키지와 lock 일치.
- `cd solo && BM_VERIFY_IMAGE=bm-solo:i070-7ab7ad6bde74a6fafd09c59988f1a80a37c75be3 node verify.mjs --check-schema --v12 --windows` · 30단계, Node 185 통과, Python unittest 7+12+1, 실패·skip 0. 추가 Windows Chrome 159.0.8154.108과 Edge 159.0.4402.72 헤드리스에서 [notes.py](../../../solo/tests/integration/notes.py) 390/768/1024/1440/1920px. 전용 포트에서 BM_IME=1 Xvfb/IBus로 browser.py와 host.py를 순차 실행했다.
- UI_POLICY_RESULT · 목업과 같이 작업면 위에 도구와 화면 내 메뉴를 두고 글자·셀과 미주 동작은 분리했다. 다섯 폭에서 키보드·버튼·가로 넘침을 확인했다. 비교 앱 UX-09는 보류 범위다. 실제 Excel, Windows 한글 IME, 사내 LLM·CA, 운영 장애 주입과 사용자 UAT는 NOT TESTED. #24 및 #26~28 미검증 유지. #60 최종 수용 재사용. AGENTS 변경 N/A(정책 유지).
- `npm ci --offline --ignore-scripts`, npm ls, build, MIT·ISC lock과 라이선스 파일, npm audit 전체/운영 각각 0건, npm SBOM 124개, Syft 이미지 5개, Grype DB 2026-12-20 매치 0건. 외부 라이선스 의존성 추가 없음. docker save → SHA256 → load → 동일 ID·OCI 확인 및 신규 격리 Compose 설치. 네트워크 차단, ENOSPC, 격리 재생성·복귀 및 저장·재열기 확인.
- MULTI · Manager 1명 단일 writer, 독립 QA 1명 정적 읽기 전용 최초 1회와 수정 확인 2회. GPT-6 계열 Codex, 실제 배포 식별자·effort·개별 토큰과 검토 시간 UNKNOWN. HIGH 2건과 MEDIUM 1건을 확인해 I68-F04/I66-F03 및 추가 I66-F04 보완. 검토자가 실행을 중복하지 않았다. 종료 시점은 Owner FINAL과 별도다.
- runner 지문 `2affaad193a7c3fb49a04f6dd28e42c6ee7e8421ab262f61cb95540bf89da86e`, lock SHA256 `8fef34383ffa745c452a31bda3dba7e07d6e09a8e2e7b02a1282df8825b179cc`, tests 하위 json·py·mjs 55개 경로와 개별 SHA256 목록 해시 `e9ab7c579d0bfa88c9b3bb3119fae23f04cfecbdf48eb34ae1180f92aa45a8f6`. 전체 로그 51604 bytes → 정제 집계 347 bytes. 원문 SHA256 `5ef95165cc5410cd36d035740a0f50b3df0fa983accd45b8b57642e084bb92de`. 비공개 증거는 git 밖에 보관했다.

~~~text
검사 exit 시간 원문량
build-d 0 4604 ms 4221 bytes
verify-d 0 516054 ms 51604 bytes
win-d 0 31122 ms 283 bytes
ime-d 0 16420 ms 2687 bytes
supply-d 0 7571 ms 161 bytes
offline-d 0 24863 ms 398 bytes
extra-final 0 2449 ms 675 bytes
dry-d 0 18052 ms 129 bytes
snapshot-d 0 27876 ms 148 bytes
gate-d 0 8284 ms 280 bytes
~~~

win은 다섯 폭, ime는 실입력, extra는 강제 색상·포커스·조합 종료·첨자 입력, dry는 운영용 합성 smoke 격리 리허설, snapshot은 합성 DB·이미지 암호화 및 양쪽 버전 복원, gate는 원격 읽기 검사다. 6그룹 각 3회 예열과 30회 측정. 아래는 중앙값·p95·최대값이며 시간은 ms, retained_bytes는 byte다.

~~~text
PERF v0-M1 display 173.25 192.2 195.3
PERF v0-M1 input 23.05 25 32.5
PERF v0-M1 save 94.45 111.1 127.3
PERF v1-M1 display 165.3 181.3 183.6
PERF v1-M1 input 19.25 21.4 21.5
PERF v1-M1 save 93.3 95.3 104.5
PERF v0-S1 display 208.8 232.5 232.7
PERF v0-S1 input 18.45 31.2 31.4
PERF v0-S1 save 125.0 143 143.5
PERF v1-S1 display 187.85 207 208.2
PERF v1-S1 input 17.25 19 26.6
PERF v1-S1 save 104.05 111.9 112.5
PERF rich display 158.7 180.7 183.1
PERF rich convert 75.95 90.6 91.4
PERF rich input 26.9 27.5 27.6
PERF rich paste 43.55 45.5 45.8
PERF rich save 113.2 114.6 130.1
PERF R1-100 retained_bytes 3048.0 25692 50380
~~~

정제 결과 재계산 · 198표본, 18지표, 6개 공통 변화와 입력 조사선 초과 0. 의존성은 직전 lock과 일치(MIT 123, ISC 1), 고지 SHA256 `98cd7cf51ded02cf7b2f87f98360cd389fd14c2d7fd6b369bca0d5788e20043b`, Syft SBOM `8c09b3296ad23cf5b07ced0c72e7a6282e5bc89dfff7cc888e2ea5b3659d90b3`, npm SBOM `30e5d2c1b6b37e528013044ee9e85cd25b38e5d0c5f86f3dccfcc34630b7f603`. 추가 Windows 검사 진입점 SHA256 `48200f6c287aa4688acbd187f70b1a3aed76fd4c61e66c1b765169d248685f55`. 실제 게시·운영·종료는 별도 단계다.

### 원격 반영과 정식 게시

[정식 0.7.0](https://github.com/planner77/bm_webeditor/releases/tag/v0.7.0) · [비공개 GHCR](https://github.com/users/planner77/packages/container/bm_webeditor-solo/1817282970) · linux/amd64 · `sha-7ab7ad6bde74a6fafd09c59988f1a80a37c75be3` · `ghcr.io/planner77/bm_webeditor-solo@sha256:551764618e1f6de5a82529c0e39c6b6153b806a289812859bc4264e279b4ae31`

- 2026-12-22 · actor의 admin·push, main 보호 없음, 상속 포함 ruleset과 branch rule 없음, Actions 비활성 및 run 0건 확인. 예외 없이 `git push origin main:main`으로 1be7aff → 7ab7ad6bde74a6fafd09c59988f1a80a37c75be3 일반 FF 후 exact 재조회. 태그와 정식 버전이 비어 있음을 확인했다.
- I070-V07 게시 PASS · 로컬 검증 이미지 그대로 SHA 태그 push → linux/amd64 digest pull → 격리 컨테이너 준비·인증·버전 UI·표·저장·재열기(7,515ms) → 0.7.0 및 latest 순서로 push·pull. 모두 exit 0, 세 태그의 registry digest, 이미지 ID, OCI revision과 version 일치. 이전 immutable 태그와 0.6.0 digest 보존.
- annotated `v0.7.0` 태그 객체 `7d6360b0e0c50f801f452f5db2e074aaaabbd1f1`이 제품 SHA를 가리킨다. GitHub latest Release 정식 공개 상태(draft·prerelease false), Actions run 0건 재조회. 이후 문서 커밋은 제품 소스와 별도다.

### 0.7.0 운영 전환

2026-12-22 · DEPLOYED_VERIFIED · 제품 `7ab7ad6`, 게시 기록 `b1a91b3`. Owner의 로컬 운영 배포 승인과 저장·편집 중단 확인 후 직접 진행했다. 0.6.0의 고정 digest, 단일 쓰기 주체, 기존 프로젝트·포트·볼륨·권한·인증·LLM 설정을 대조했다. 운영 제어 파일에서는 이미지 참조만 교체했다.

| 단계 | 결과 | 확인 근거 |
|---|---|---|
| I070-V06 운영본 | PASS | 온라인 및 동결 DB, 이미지 디렉터리 상태와 전체 파일, 설정·제어 파일을 두 위치에 암호화해 복호화 대조. 격리 사본에서 0.6.0과 0.7.0으로 각각 복원하고 정상·링크 회수 경로와 9개 테이블을 확인했다. 운영본에 저장된 이미지 파일은 없어 실제 PNG 왕복은 합성 자료로 검증했다. |
| I070-V07 운영 전환 | PASS | 게시 digest 재수신과 이미지 ID 대조 후 기존 Compose로 재생성. readyz, 로그인, 기존 문서별 전체 버전 조회, 합성 표·첨자·미주 저장 및 재열기 성공. 두 번째 재생성 후 정상 상태·재시작 횟수 0·설정 일치. |
| 전수 대조와 복구 | PASS | 무결성·외래 키 검사, 기존 9개 테이블의 모든 행과 해시, 이미지 보관본·설정 일치. 합성 문서 1건과 버전 2개, 해당 본문·영수증·정리된 초안만 추가됐다. 전환 후 사본을 0.7.0으로만 격리 복원했다. |
| 명령 및 시간 | exit 0 | 로컬 전용 절차 `live check` 11,131ms, `live apply` 51,433ms, 복호화 후 행·자산 해시 재검사 5,843ms. `docker pull --platform linux/amd64` 492ms. `up -d --pull never --no-build --no-deps --force-recreate --wait` 2회. |

v2가 저장돼 최신 DB에 0.6.0을 직접 연결할 수 없다. 실제 운영 롤백과 장비 외부 복구는 수행하지 않았다. 두 암호화 사본은 동일 장비에 있다. 원본과 복구 위치는 비공개로 유지한다. [복구 절차](../../../solo/OPERATIONS.md#070-전환과-복구)를 따른다.

정리 · Owner 지시에 따라 main 포함 여부, 로컬 변경·사용 여부 및 별도 압축본과의 일치를 확인한 임시 작업 사본 4개를 제거했다. 기존 #27은 main 미포함 커밋 2개가 있어 브랜치·워크트리를 보존했다. 비교 과제와 #24, #26~28의 상태는 유지했다.
