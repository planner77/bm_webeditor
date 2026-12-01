# Issue #6 — 공통 피드백 UX 및 로컬 영속 Queue 상세 설계 v1

기준 main: ba8b6ddcf40aa2336d7f42009dbe0485be51dfc0 (2026-12-01). #3/#4/#5 CLOSED; #5 [Owner FINAL](https://github.com/planner77/bm_webeditor/issues/5#issuecomment-7303310411). #26 FortuneSheet 보안 FAIL/실행 BLOCKED, #27 Univer 및 #28 CKEditor GPL BLOCKED/OPEN. 실제 편입 전 설치/import/bundle/mount/실평가/제공 금지. [AGENTS](../../AGENTS.md), [DESIGN](../../DESIGN.md), [Runner 계약](VERIFICATION_RUNNER.md), [Runner 실측](VERIFICATION_RUNNER_VALIDATION.md), [Foundation](FOUNDATION_VERIFICATION.md), [기준](../benchmark/CRITERIA.md), [fixture](../benchmark/FIXTURES.md), [회귀](../REGRESSION_INDEX.md). #4 v1-rev1 51그룹/220단위/100점·anchor·고정 분모 및 기존 gate 변경 없음. 본 문서는 상세 설계안/PLAN·REUSE_REVIEW이며 구현·실행·Owner FINAL 아님. 착수 시 최신 main/Issue/환경 재조회.

## 1. 목표와 범위

[#6](https://github.com/planner77/bm_webeditor/issues/6), R16/UX-09/DESIGN §5.3. 실제 Hub 공통 페이지(document, sheet, integration, results, invalid route), 4개 논리 후보 shell 및 허용 DOC-A 기본 문단에서 페이지/구성 요소 피드백, 초안/공개 동의/로컬 큐/조회·복구를 제공한다. 미편입 3개는 안내 shell만, DOC-A는 현재 허용 합성 기본 문단까지만. 후보별 실제 표/시트 native hook은 #8~#11/#13~#16에서 검증한다. #7은 별도 인증 Codex CLI, 실제 GitHub 생성/marker 재조회/receipt 및 중복 조정의 유일한 writer. #6에는 네트워크 외부 전송, gh 호출, credential, 상주 Agent, 자동 구현/종료, 제품 점수 변경 없음. #12 converter와 독립.

## 2. REUSE_DECISION / 설계 선택

| 실제 기존 경로 | 적용 |
| --- | --- |
| [Workspace/StatusLine](../../packages/ui/src/index.tsx), [CSS](../../packages/ui/src/styles.css) | 기존 레이아웃·버튼 token, status/alert/접근성, 공유 피드백 컴포넌트 |
| [Hub](../../apps/benchmark/src/main.tsx), [routes](../../apps/benchmark/src/routes.ts), [admission](../../packages/ui/src/admission.ts) | 파싱 완료 route/fixture/candidate와 검증된 page key; 안내 shell 상태 보존 |
| [DOC-A editor](../../apps/doc-tiptap/src/editor.tsx), [draft](../../apps/doc-tiptap/src/draft.ts) | 기존 편집 저장/초안/selection/dispose/undo 분리; 문서 sessionStorage는 피드백 영속 큐가 아님 |
| [FeedbackMetadata/FeedbackAdapter](../../packages/contracts/src/adapter.ts), [schema](../../packages/contracts/src/schema.ts) | 기존 Result/검증 재사용. 새 versioned 접수·상태 schema 별도 additive; 과거 validator/build SHA/fixture 제약 약화 금지 |
| [Vite](../../vite.foundation.mjs), [admission 검사](../../scripts/admission-boundary.mjs), [Playwright](../../playwright.config.mjs) | 기존 independent origin/port/CSP/build 정책 및 브라우저 회귀 유지 |

D6-P1 제안: 별도 외부 DB 없이 Node 24.22.3 내장 node:sqlite와 로컬 파일 DB, dev/preview 각 동일 origin middleware를 통해 공유 queue 접근. 두 origin 사이 직접 CORS/브라우저 storage 공유 금지. 실제 node:sqlite 지원·잠금·durability 확인 후 확정; 실패 시 조용히 localStorage로 대체하지 말고 명시적 파일 export/import 방식의 변경안 및 검증 범위를 Owner와 협의. DB가 없거나 손상되어도 자동 초기화·데이터 삭제 금지. 대안 IndexedDB 단독은 로컬 CLI 및 독립 origin 공유에 불리, 파일 JSON만은 동시성/원자성 복잡, 외부 DB/IPC 상주 서비스는 POC 대비 과도. 새 외부 의존성 기본 없음.

## 3. 컴포넌트·데이터 흐름

- packages/contracts/src/feedback.ts (또는 feedback/ 하위): schema/version/enum/semantic registry/canonical payload, consent, revision, transition, receipt 계약과 순수 validator. 기존 adapter.ts의 metadata/status는 legacy compatibility; 손실 없는 명시적 mapping만. 기존 검증/내보내기 유지.
- packages/ui/src/feedback/: FeedbackProvider, FeedbackTarget, accessible menu, FeedbackDialog, ApprovalPreview, history/filter/status. Workspace는 최소 injection; 앱에서 검증된 semantic registry만 공급. apps/benchmark/src/feedback 및 routes/main, apps/doc-tiptap/src의 작은 mount point. 피드백 UI는 독립 상태, editor 거래에 접근하지 않는다.
- scripts/local-feedback/: server-only HTTP middleware, canonical SHA-256, SQLite repository, schema/migration/transaction/recovery. Vite dev/preview의 /api/feedback/v1/*로만 mount. browser bundle에 Node API/DB path/credential 미포함. #7은 동일 versioned queue service port/repository를 CLI로 소비하고 처리/receipt transition 구현. #6의 receipt 테스트는 합성으로만.
- 기존 source guard는 모든 fetch 및 node: import 금지하고 있음. 허용은 지정된 feedback client 한 파일의 고정 상대 경로 same-origin fetch와 지정된 server-only module에 한정하여 AST/정적 음성·bundle·NetLog로 검증. 임의 URL/호스트/다른 runtime 네트워크·worker·동적 resolver 허용으로 확대 금지. Node 서버 코드는 앱 번들 밖; CSP connect-src self 유지. 정확한 build SHA 주입은 verified git 정보만, dirty/불명확이면 UNKNOWN, 내부 경로/환경 변수 노출 금지. 허용 외부 링크는 검증된 GitHub Issue URL만 사용자 직접 열기.

    사용자 → 의미 대상 등록부 → Menu / Dialog → 공개 미리보기
      → 명시 동의 + 승인 지문 + revision → same-origin local API
      → 로컬 SQLite transaction → DRAFT / QUEUED / CANCELLED / 내역
      → (#7 별도 실행) 검토/lease → 원격 검산 receipt → 상태 반영

## 4. 고정 예정 계약 (#7 인계 우선)

schemaVersion=1, 불변 feedbackId UUID, 정수 revision/CAS, targetScope PAGE/COMPONENT, kind IMPROVEMENT/QUESTION/BUG. pageKey/componentKey 사전 열거: document-compare, sheet-compare, integration-compare, results, invalid-route, document-editor; 해당 page의 toolbar, scenario-selector, candidate-navigation, candidate-shell, editor-surface, status-panel, combination-list, result-panel 등 실제 등록되는 키만. 페이지 대상 componentKey=null; unknown 또는 엔진 내부 식별 불가 시 PAGE로 명시 downgrade; 조작된 조합은 거부. CandidateId는 등록 route/shell과 일치, 통합은 검증된 pair 또는 공통 N/A; mode NATIVE/EXTENDED/N/A(차단 shell은 NATIVE 안내 상태만), fixture는 기존 FixtureRef/manifest, build SHA/engineVersion/fixture 없음 UNKNOWN/N/A 명시; 차단 후보의 실행/버전 증거를 만들어내지 않는다. 기존 validateFeedbackMetadata의 strict 40hex build는 유지하고 새로운 접수 모델에서 discriminated UNKNOWN 지원. DOM selector, URL, cell address/value, selection, 문서/clipboard/스크린샷 자동 수집 금지.

| 필드 | 제안 초기 제한/규칙 |
| --- | --- |
| title / description | trim으로 빈 내용만 검출; 제목 1~160, 내용 1~8000 Unicode code points |
| reproduction / expected | 각 0~4000 code points, BUG 미입력 안내, 사용자 입력만 |
| payload / consent | 공개 repo 고정 planner77/bm_webeditor, schema·ID·대상·종류·텍스트·빌드/fixture를 정확히 포함; 승인 시각·hash·revision 별도 |
| revision / timestamps | 서버 UTC, CAS revision 증가, createdAt 불변 |
| attempts / lastError | append-only event; #6은 로컬 상태만, #7 처리 시도/lease/receipt; 오류 code 및 정제 요약만 |
| issueNumber / issueUrl / duplicateOf | 확인 전 null, #7 원격 검증 후 고정 repo/숫자/marker·hash와 일치하는 receipt만; 임의 URL 거부 |

Canonical public payload: 명시 schema의 키 정렬, 배열 순서/Unicode/개행 유지, UTF-8 JSON, SHA-256 (version/repo/feedbackId 포함). 표시되는 미리보기는 동일 canonical payload와 1:1 대응. 브라우저 해시는 보조; server 재계산 후 exact hash/revision/명시적 consent=true 검증, preview와 다르면 STALE/REVIEW_REQUIRED. 승인 이후 내용 변경 시 승인 무효화→DRAFT→새 승인; 이미 PROCESSING/UNKNOWN_REMOTE/REGISTERED/DUPLICATE_LINKED는 직접 편집/취소/재등록 금지(#7의 별도 조정). 사용자 임의 입력은 평문 React text로 렌더, HTML/Markdown 실행 금지. 의심 비밀/내부 주소/토큰/실데이터는 보수적 REVIEW_REQUIRED/BLOCKED, 정제 후 새 미리보기; 자동 탐지의 완전성 보장 없음. 승인 전후 서버는 전체 payload를 로그에 쓰지 않는다.

상태 전이: new→DRAFT; DRAFT→DRAFT/QUEUED/CANCELLED; QUEUED→DRAFT(승인 무효)/CANCELLED 또는 #7 PROCESSING; FAILED/BLOCKED/REVIEW_REQUIRED는 안전 확인 후 명시적 DRAFT/재승인; #7 PROCESSING→REGISTERED/DUPLICATE_LINKED/FAILED/BLOCKED/REVIEW_REQUIRED/UNKNOWN_REMOTE. stale lease는 UNKNOWN_REMOTE 또는 원격 호출 전임이 입증된 경우만 안전 재처리. terminal CANCELLED/REGISTERED/DUPLICATE_LINKED는 동일 건 재생성/수정 금지. 상태 변경, 이벤트, approved bytes/hash를 같은 transaction으로 commit. 같은 요청 재전송은 requestId/revision 확인으로 중복 억제. #7 실제 전송 정책은 #7 원본, #6 테스트는 synthetic receipt이고 제품 REGISTERED 증거로 공개하지 않는다.

## 5. Persistence/API 및 보안

- DB는 app 전용 ignored .local/feedback/queue.sqlite(+wal/shm), dir 0700/file 0600(WSL Linux, Windows ACL는 별도 확인), symlink/실제 경로·owner·permission 점검, 임시/backup도 private. 두 앱 동일 canonical local db, SQL prepared parameter only, SQLite schema_version, foreign keys, WAL+FULL synchronous 및 bounded busy timeout; write transaction BEGIN IMMEDIATE+CAS, unique id/requestId, events append-only, integrity/migration rollback. 데이터 유실/권한/ENOSPC/lock 오류는 사용자 표시+기존 원본 보존, 재시작 복구, 백업/복원 리허설(합성 DB). 정상 종료·강제 kill·동시 프로세스 실제 검사; 저장 성공 응답은 commit 이후만. 문서 draft와 완전 분리.
- API (예정): GET /api/feedback/v1/session (same-origin session nonce), GET /items?bounded-filter, GET /items/:uuid; POST /drafts, PATCH /items/:uuid/draft (expectedRevision), POST /items/:uuid/approve (revision+preview hash+consent), POST /items/:uuid/cancel. session nonce 메모리/수명 제한, response no-store, JSON only; request size 64 KiB UTF-8, bounded page size 50(최대 100), field/enum/unknown keys/UUID strict, rate/DB busy 제한. 상태·필드 allowlist; renderer는 raw error/SQL stack 미표시. 브라우저에서 lease/receipt 작성 API 제공 금지.
- 127.0.0.1의 정확 host/port(5173/5174 및 4173/4174), same-origin Origin/Host 및 Fetch Metadata, CSRF nonce 검증; mutation Origin 누락/null/다른 포트·DNS rebinding/forwarded host/cross-site/preflight reject. GET은 Origin 부재가 가능한 경우에도 exact Host+same-origin fetch context/nonce(bootstrap은 Sec-Fetch-Site same-origin 등 별도 확인), CORS 미허용, frame embedding 차단, redirect/SSRF/임의 경로 금지. 헤더만으로 인증을 과장하지 않고 OS local trusted-user 경계를 명시. Vite static/FS에서 queue/backup/secret 접근 차단; production artifacts 및 Git 제외.
- 공개 내용 preview에 repo/대상/종류/원문 입력/정제된 메타데이터 표시. Checkbox 기본 false, 승인 버튼 disabled 전환, 내용 바뀌면 즉시 해제. 의심 내용 탐지 결과/상태/재검토 UX; UI에 토큰/GitHub API/자동 원격 요청 없음. queue/내역은 사용자가 만든 피드백만 보관하고 문서/셀/클립보드 접근 API 없음.

## 6. UI 목업 및 이벤트 설계 (예정)

변경 전: Hub 후보 shell/기본 문단 + 기존 메뉴/초안 상태. 공통 피드백 진입점·큐 상태 없음.

    BM Web Editor | 문서 비교  시트 비교  통합 비교  결과 | 피드백 내역
    시나리오 [합성 기본 문단] | NATIVE | EXTENDED(disabled)
    후보 목록     Tiptap / 허용 기본 문단      [피드백 ▾]
                 [편집기 열기]
    우클릭(공통 비편집 영역) → 이 구성 요소 피드백 / 이 페이지 피드백
    ┌ 피드백 작성 ───────────────────────┐
    │ 대상: 문서 비교 / 후보 영역 · Tiptap  │
    │ 유형 [개선점] [문의] [오류]            │
    │ 제목 [                              ] │
    │ 내용 [                              ] │
    │ 재현 방법 / 기대 동작(선택)             │
    │ 공개 미리보기  → 대상 repo/정확 내용    │
    │ □ 공개 등록 요청에 동의                 │
    │ [취소] [초안 저장] [등록 요청]           │
    └───────────────────────────────────┘
    피드백 내역 | 종류/대상/상태 필터 | 초안 / 등록 대기 / 오류 / 취소
    행: 제목 · 대상 · 상태 · 마지막 변경 | [수정/취소/재검토]

UX-01~09: 평문·업무명 우선 ID 숨김, desktop 36px/toolbar 28~32px, touch 44px, 390/768/1024/1440/1920px, 가로 overflow 없음, loading/empty/error/read-only/dirty draft/queued/cancelled 상태. contextmenu는 등록된 비편집 표면만 preventDefault; editable/input/contenteditable/selection/IME/native 처리 중에는 건드리지 않는다. native public hook이 없는 경우 주변 버튼/Shift+F10을 등록 영역에서 제공; 브라우저/엔진 기본 menu 유지. 키보드 roving focus/Enter/Escape, 외부 클릭 닫기, focus 원복; editor DOM/selection/undo/scroll을 수정하지 말고 실제 관측으로 확인. 메뉴가 중첩되면 nearest registered target 선택, page fallback 명시. dialog focus trap/aria-labelledby, submit/error aria-live, scroll 복원. 취소: 미저장 입력은 확인 후 discard, 저장 초안 유지 선택; queue 취소와 dialog 닫기 구별. queue 저장 오류는 입력 보존/재시도, 등록 대기는 GitHub 등록 완료 아님.

## 7. 구현 Work Packages / 검증

P1 schema/semantic registry/canonical hash/상태/정제/limits + #7 계약 snapshot; P2 SQLite transaction/recovery/local API + 실 process/Origin 음성; P3 shared UI/history + Hub/DOC-A 최소 integration 및 전후 목업; P4 registry/cases/manual coverage 확장, 독립 read-only 보안/UX 검토와 수정; P5 FULL no-reuse 및 문서/원장/Owner FINAL. 동일 업무 영역 단일 writer. #7 schema 검토 병행 가능하나 #6 완료 전 end-to-end 등록 금지.

| 검증 ID | 검사 및 합격 기준 | AC |
| --- | --- | --- |
| I6-V01 | schema/semantic scope: 모든 공통 page·4 shell·허용 DOC-A, PAGE fallback; unknown/위조 ID, candidate/mode/fixture/version/URL, 과대·비JSON 거부 | 1,3 |
| I6-V02 | canonical preview/동의: UTF-8·키 순서·개행/Unicode 결정성; consent 누락/변경/hash/revision/repo 위조 거부, edit 재승인, BUG 안내 | 2,3 |
| I6-V03 | 실 DB: 초안→승인→큐→편집/취소, 동일 요청/revision 충돌; 새로고침/앱/프로세스 재시작, 2 writer 경쟁, kill/ENOSPC/lock/corruption/migration/backup restore 원본 유지 | 2 |
| I6-V04 | API 보안: 타 Origin/null/Host/CSRF/DNS rebinding/preflight·unauthorized receipt·path/symlink/oversize/SQL·XSS/secret 차단; private DB 접근 거부, Git/bundle/로그 미수집 | 2,3 |
| I6-V05 | 실제 dev/preview Chromium: 모든 Hub page/4 shell, DOC-A 실제 기본 문단, context/keyboard/touch, 대상/metadata, 내역 필터/빈/오류/복구; 차단 엔진 미실행 | 1,2,4 |
| I6-V06 | selection/undo/scroll/focus: editor에 타이핑→선택→피드백→취소/등록→복귀, undo/redo 및 native context/copy/paste 비교, keyboard focus trap/Escape/IME synthetic vs OS manual 구분 | 1,4 |
| I6-V07 | 390/768/1024/1440/1920px, coarse/fine pointer, KO/EN/VN 긴 입력, control token, mockup 및 실제 screenshot/trace; 가짜 REGISTERED 금지(합성 receipt 별도) | 4 |
| I6-V08 | privacy/offline: clipboard/document/DOM/URL/화면에 synthetic secret marker 주입 후 payload/DB/log/network에 자동 유입 0, 의심 입력 review, loopback-only NetLog 외부 앱 요청 0, #7 gh/API 호출 0 | 3,4 |
| I6-V09 | #7 port/queue/receipt contract: 실제 원격 생성 없음, unauthorized/forged marker/hash/repo/status 거부, stale lease/unknown 상태 blind retry 금지; fixture receipt는 제품 결과 아님 | 2,4 |
| I6-V10 | #5 registry/case exact mapping, FULL no-reuse, 기존 66 unit·6+6 browser 회귀 유지 및 신규 실제 count, 문서/실패 원장/회귀·effort·Owner FINAL | 5,6 |

I6-V01~04/09 unit+실 temp DB/process integration(기존 Vitest, 실제 process 실행 구분), I6-V05~08 browser dev/preview 및 manual OS IME 절차. 실제 Windows OS IME·후보 엔진 고유 menu/실 GitHub 등록은 적용 범위 및 후속 owner gate 명시, 미실행 PASS 금지. UI_POLICY_RESULT=REQUIRED, 계획 목업만(실 evidence 없음). 원래 AC 6개 유지. 필수 검사 미확인 시 OPEN.

## 8. 구현된 로컬 접수 계약

- [버전 계약](../../packages/contracts/src/feedback.mts), [공통 화면](../../packages/ui/src/feedback/index.tsx), [loopback HTTP](../../scripts/local-feedback/http.mjs), [SQLite 저장소](../../scripts/local-feedback/queue.mjs). 공통 shell의 시나리오·후보와 실제 DOC-A 편집기의 허용 범위에서 등록된 의미 대상을 제공한다. 페이지 버튼과 구성 요소 메뉴, 모달 초안/미리보기/명시 동의, 내역·분류·취소가 두 앱의 로컬 큐를 사용한다.
- Vite dev 5173/5174 및 preview 4173/4174에서만 접근한다. 브라우저에서 nonce와 Origin/Host/Fetch Metadata를 확인한다. 같은 머신의 로컬 프로세스는 신뢰 경계 안에 있고 헤더는 OS 사용자 인증을 제공하지 않는다. 디스크의 큐/백업은 owner 전용 경로와 퍼미션을 확인한다. dev/HMR 출처는 UNKNOWN, preview는 빌드 시 기록한 Git 출처와 실제 HTML/asset 바이트를 대조한다. git 없는 격리 Runner 또는 dirty build의 UI 메타데이터는 UNKNOWN이다.
- SQLite에는 수정 가능한 초안, CAS revision, append-only 상태 이벤트, 승인된 canonical payload SHA-256과 UTC 시각을 둔다. 저장소 계층은 SQL parameter binding, WAL, FULL 및 bounded busy timeout을 사용한다. 손상·버전 불일치를 발견하면 기존 DB를 보존한다. 합성 backup을 별도 private 파일로 열어 복구를 확인한다.
- #7 receipt 계약은 `schemaVersion=1`, `<!-- bm-feedback-id: UUID -->`, payload hash, 정확한 repository/issueNumber/URL을 사용한다. #7 CLI가 독립적으로 확인한 원격 receipt만 처리할 수 있으며 현재 브라우저 API는 receipt route를 제공하지 않는다. DRAFT, QUEUED, CANCELLED만 로컬 앱에서 생성한다. 처리 실패·유실·재확인 상태와 receipt 조정은 #7에 남아 있다.
- 실제 Windows OS IME 검증은 후보 이슈 담당자가 DOC-A BYOD 또는 Windows 실기에서 수행한다. 한글 composition을 시작한 뒤 메뉴 키와 우클릭을 시도하고, IME 확정 전후의 선택/undo/redo/붙여넣기를 비교한 뒤 포커스 복귀를 확인한다. 합성 자료만 사용하고 결과와 OS/브라우저 버전을 기록한다.

## 9. 구현 범위 OWNER_FINAL 수용 (2026-12-01)

허용 Hub/네 논리 shell 및 DOC-A 합성 기본 문단의 공통 피드백·공개 승인·SQLite 영속 Queue/복원·로컬 보안 계약. [Codex MAIN_PUSHED 보고](https://github.com/planner77/bm_webeditor/issues/6#issuecomment-7305402375), [검증·구현 커밋](https://github.com/planner77/bm_webeditor/commit/a580d389bd305614ff77e155a5d6da4fe43ca44c). `npm run verify -- --mode FULL --issue 6 --base 2cfb4508123bd107452284455ae68c8d18592e51 --no-reuse`, run `20261201082713-e5826380dd88`, EXACT/ELIGIBLE, exit 0, 25/25 task, Vitest 86/86, Chromium preview/dev 각각 12/12, reuse 0, audit 전체/production 권고 0, 양 환경 NetLog 외부 앱 요청 0, elapsed 47.368초. 봉인 SHA-256 `ba06934b077ea850e6e18ae368bf82c0e0da905f4d037a9da94f07d23310eb58`. [Work Packet](../exec-plans/active/ISSUE_6.md) · [실패 원장](../ISSUE_6_FAILURE_ANALYSIS.md). 위 §1~7은 최초 설계/검증 계획 이력이며 실제 구현 계약은 §8 및 source, 현재 검증/종료 판정은 Work Packet 및 Issue 원본이다. I6-F03: Windows OS IME 및 #7 실제 GitHub 등록 NOT TESTED; #8~#11의 후보별 실엔진 동작은 후속 검증, #26~#28 미편입 엔진 실행 BLOCKED. #26 FortuneSheet 보안 FAIL/실행 BLOCKED, #27 Univer 라이선스 및 #28 CKEditor GPL 편입·실행 BLOCKED/OPEN 유지. #4 v1-rev1 51그룹/220단위/100점·anchor·분모 및 F01~F12 canonical fixture, NATIVE 기준 유지. 실제 Windows Excel·OS IME·후보별 제품 점수/성능 NOT TESTED; 미편입 shell은 실엔진 PASS 아님. GHCR/운영 배포/제품 선정 미승인(N/A). 새 검증 실행 또는 후속 기능 수용을 주장하지 않는다.
