# Issue #6 Work Packet — Feedback UX / Local Queue

- 상태: OWNER_FINAL 수용 완료 (2026-12-01), LOCAL_IMPLEMENTED / LOCAL_VERIFIED / DOCUMENTATION_SYNC / MAIN_PUSHED 완료 보고. 기존 AC 6개 유지. 최종 수동 종료 및 문서 커밋의 정확 원격 영수증은 [Issue #6](https://github.com/planner77/bm_webeditor/issues/6) 원본을 따른다.
- 최초 계획 이력: 상태: PLAN / REUSE_REVIEW 설계안, DRAFT_NOT_VERIFIED(구현 및 검사 미실행). Issue [#6](https://github.com/planner77/bm_webeditor/issues/6); 기준 main ba8b6ddcf40aa2336d7f42009dbe0485be51dfc0. 최신 checkout, Issue 및 gate 재확인 후 착수.
- 설계 원본: [FEEDBACK_QUEUE.md](../../architecture/FEEDBACK_QUEUE.md), [AGENTS](../../../AGENTS.md), [DESIGN](../../../DESIGN.md), [#5 Runner](../../architecture/VERIFICATION_RUNNER.md), [실측](../../architecture/VERIFICATION_RUNNER_VALIDATION.md), [기준](../../benchmark/CRITERIA.md), [회귀](../../REGRESSION_INDEX.md).
- HIGH(공통 계약/보안/영속성 또는 Clipboard). UI_POLICY_RESULT=REQUIRED: 전후 목업 설계 §6, 실제 browser/keyboard/viewport/OS 구분 증거 필수. #6 writer: packages/contracts/src/feedback*, packages/ui/src/feedback*, Hub/DOC-A 제한 integration, scripts/local-feedback, tests/unit/feedback*, tests/e2e/feedback*. #7과 schema/receipt 계약 협의, 실제 등록은 #7 전용. #12와 공통 registry 외 독립. 로컬 SQLite/동일 origin 방안 및 제한값은 설계 제안이며 착수 검증 대상.
- workflow_mode=LOCAL_ONLY (ChatGPT의 문서 설계만 원격 기록, 구현은 Codex). execution_mode=SINGLE 기본; 보안/증거 독립 검토는 최소 read-only QA 1명(필요 전문 검토, 미확보 시 BLOCKED). 계획 위임 0; 실제 모델/effort/token/elapsed/검사 횟수는 실행자가 기록, 현재 UNKNOWN/실행 0. 테스트 프로세스 병렬은 agent 위임 아님.
- #3/#4/#5 CLOSED, #26~#28 OPEN 및 blocked engine scope 유지. #4 고정 51그룹/220단위/100점, fixture/hash/anchor/분모 고정. 현재 Node 24.22.3/npm 11.19.1 기준 실제 WSL2/Linux·Chromium dev/preview 및 Windows 실환경의 정확 환경/권한을 재수집. 이전 source의 PASS를 승계하지 않음.

## 최초 AC ↔ evidence 계획 이력 (당시 NOT TESTED; 현재 판정은 아래 최종 수용 기록)
| AC | 예정 증거 |
| --- | --- |
| 1 공통/후보 shell 및 정확 대상 | I6-V01/V05/V06 |
| 2 승인/수정/취소/복원/상태 | I6-V02/V03/V05/V09 |
| 3 공개/보안/입력 경계 | I6-V01/V02/V04/V08 |
| 4 목업·실 UX·정직한 상태 | I6-V05~V09 |
| 5 lifecycle/Owner | I6-V10 |
| 6 Work Packet/실패/비용 | I6-V10 |

## Runner 및 공통 작성자 계약

현재 scripts/verify/registry.mjs의 issueCoverage는 #5 외 UNREGISTERED_ISSUE. #6/#12 issue-specific required sets 및 case IDs/selectors(기존 tests/unit/verify/runner.test.mjs 검증), scripts/verify/cases.json, docs.mjs의 원장 매핑, 신규 파일/워크스페이스 영향 및 실제 수동/제품 분리 항목을 확장한다. 공유 registry/cases/docs policy/lock 변경은 Issue 간 단일 writer, 순차 통합·rebase 후 각 exact source 재검증. 기존 #5 필수 25 검사 및 unit 66/browser 6+6 baseline 유지, 새 테스트는 actual expected/discovered/executed 집합으로 등록. QUICK은 SCOPED(공통 변경시 자동 FULL 확대 허용); 개발 중 직접 실패 케이스→최종 FULL no-reuse(공통/HIGH), 동일 exact 증거만 재사용, fresh audit/connected-offline/NetLog 유지. 명령은 현행 CLI help/README 확인 후 예: npm run verify -- --mode QUICK --issue 6 --base <base-sha>, npm run verify -- --mode FULL --issue 6 --base <base-sha> --no-reuse. 실제 옵션/검사/exit/count는 실행자 확인. no skip/only/누락/임의 scope 축소, mock/fixture를 제품 PASS로 변환 금지. #5 raw private/2KiB summary/40줄·8KiB 발췌·signature grouping, 같은 exact source/fixture/lock/env 무결성만 재사용, LLM 실행 0 원칙.

## 기록 및 종료

REUSE_DECISION/TEST_LIFECYCLE_REVIEW는 설계의 기존 실제 코드·fixture·테스트 map 참조; 착수 때 변경 여부 재검토. 예상 검사 ID는 설계 원본. 신규 실패/차단/미실행 원장 docs/ISSUE_6_FAILURE_ANALYSIS.md와 Regression Index를 실제 실행 시 append-only로 생성/연결; 현재 계획만으로 실패/회귀 통과 기록을 만들지 않는다. 명령·actual exit/count/elapsed·source/lock/fixture/env 지문·증거 링크·독립 검토·실제 토큰/effort/요약량을 기록(미수집 UNKNOWN). DOCUMENTATION_SYNC/MAIN_PUSHED는 검증된 exact source 및 원격 설정/권한/일반 fast-forward 확인 후. 기존 AC 체크 유지, 필수 FAIL/BLOCKED/NOT TESTED/UNKNOWN/drift 시 OPEN. Owner FINAL 이후 수동 종료; GHCR/배포/PR/CI/제품 선정 없음. 본 계획 기록은 코드 반영/실행/종료 승인이 아니다.

## 통합 실행 기록 — Primary #6 / 관련 #12

- 착수 base `2cfb4508123bd107452284455ae68c8d18592e51`. 기존 문서 폴더와 다른 checkout의 변경을 보존하기 위해 별도 worktree에서 구현했다. #3~#5 CLOSED와 #26~#28 OPEN을 재조회했다. Primary #6은 두 Issue 공통 Runner/lock/원장 통합을 담당한다. [#12 Work Packet](ISSUE_12.md).
- REUSE_DECISION. Workspace/StatusLine, 후보 admission/routes, DOC-A 편집 저장소, 계약/fixture validator를 유지했다. additive versioned feedback 계약과 SQLite 서버 저장소를 추가했다. 브라우저 URL, 클립보드, DOM 데이터, 선택 및 문서 내용은 피드백 입력으로 전달하지 않는다.
- TEST_LIFECYCLE_REVIEW. 기존 66 unit, 6+6 browser, 25 Runner task를 유지했다. 신규 케이스의 실제 discovery와 결과가 [cases](../../../scripts/verify/cases.json)에 일치해야 한다. [새 원장](../../ISSUE_6_FAILURE_ANALYSIS.md) 및 [회귀](../../REGRESSION_INDEX.md).
- 실제 workflow_mode=LOCAL_ONLY. SINGLE 기반에서 계약/구현/공통 파일은 한 writer가 담당했다. 보안·품질 독립 검사가 필요한 HIGH 범위에서 read-only Agent 1명으로만 MULTI를 사용했다. 빌드 출처, receipt 링크, Clipboard 경계와 작업량 결과를 반영했다. Manager Codex GPT-6 기반, 작업자 정확 model/effort/Token 계측 UNKNOWN. Runner LLM 호출 0.
- UI_POLICY_RESULT=REQUIRED. [설계 목업](../../architecture/FEEDBACK_QUEUE.md#6-ui-목업-및-이벤트-설계-예정), 제품 UI 전후 경계는 Hub 공통 진입점/구성 요소 메뉴와 편집기 주변 진입점 추가다. 동일 Hub 화면의 변경 전 1440px Chromium 스크린샷 SHA-256 `bda3bc559bd90bbb9ff515fc68defa70ee8a73388cb5440552cab8f2e8e95dbf`. 변경 후는 격리 preview/dev Runner의 합성 화면 5개 viewport 및 공개 미리보기 증거로 보관한다.
- 적용 환경 Node 24.22.3 / npm 11.19.1 / Chromium r1255 / Linux WSL2. Node 내장 SQLite 3.54.1. 실제 tmpfs ENOSPC, SIGKILL 복원, 동시 writer, backup과 Origin·payload·receipt 음성 검사를 합성 DB로 수행했다. 최초 실패와 후속 실환경의 미실행은 원장에 둔다.
- 종료점은 FULL no-reuse 검산, 일반 fast-forward와 Owner FINAL 요청이다. PR/Actions/게시/배포는 실행 범위 밖이며 GHCR 및 운영 배포 N/A(승인 없음). 제품 평가와 Windows 실환경은 후속 Issue에 둔다. 정책 변경이 없어 AGENTS 갱신 N/A.

### 개발 검사

`npm run verify -- --mode QUICK --issue 6 --base 2cfb4508123bd107452284455ae68c8d18592e51` 재검사 `20261201082450-7a16a4013112`, exit 0, SCOPED/FULL 확대. 25/25 task, 86/86 unit, Chromium preview/dev 12/12 각각, NetLog 두 범위 외부 앱 요청 0. 45.967초, 명령 24, 실행 25, 재사용 0, 요약 769B. source `0794ae555a592409d82e48d3356f2bb66d4bd36f76020f359b730612c0cd8370`, lock `1f1bda757c2e930eaa733b929488820afc9855b983c72b710d4619e97ce52b50`, fixture `f64cd1bef1dcaa4ea5b084d601f4206f3ca0672d6bff75eb3b80a7795cc700a9`, env `70bb36487e273380f56ea3b273b4a8d93929dbe7703d46b830698d2a83be785b`. 직접 I6-V06 재검사에서 DOC-A 복사/붙여넣기 1/1 PASS. 최종 exact FULL은 Issue의 MAIN_PUSHED/Owner FINAL 요청 기록에서 해당 source 및 sealed run ID로 추적한다.

## 최종 로컬 증거 및 OWNER_FINAL (2026-12-01)

수용 범위: 허용 Hub/네 논리 shell 및 DOC-A 합성 기본 문단의 공통 피드백·공개 승인·SQLite 영속 Queue/복원·로컬 보안 계약. [Codex MAIN_PUSHED 보고](https://github.com/planner77/bm_webeditor/issues/6#issuecomment-7305402375), [검증·구현 커밋](https://github.com/planner77/bm_webeditor/commit/a580d389bd305614ff77e155a5d6da4fe43ca44c). `npm run verify -- --mode FULL --issue 6 --base 2cfb4508123bd107452284455ae68c8d18592e51 --no-reuse`, run `20261201082713-e5826380dd88`, EXACT/ELIGIBLE, exit 0, 25/25 task, Vitest 86/86, Chromium preview/dev 각각 12/12, reuse 0, audit 전체/production 권고 0, 양 환경 NetLog 외부 앱 요청 0, elapsed 47.368초. 봉인 SHA-256 `ba06934b077ea850e6e18ae368bf82c0e0da905f4d037a9da94f07d23310eb58`.

| AC | 기존 등록 증거 범위 | 최종 판정 |
| --- | --- | --- |
| 1 | I6-V01/V05/V06 — semantic 대상·공통/4 shell·DOC-A; 합성 IME | 충족 (기존 exact FULL 범위 수용) |
| 2 | I6-V02/V03/V05/V09 — 공개 hash/revision, 영속/복원/취소/합성 receipt | 충족 (기존 exact FULL 범위 수용) |
| 3 | I6-V01/V02/V04/V08 — 입력/Origin/CSRF·민감정보 경계 | 충족 (기존 exact FULL 범위 수용) |
| 4 | I6-V05~V09 — 목업·실 Chromium viewport/focus/오류, 합성 receipt와 실제 원격 구분 | 충족 (기존 exact FULL 범위 수용) |
| 5 | I6-V10 — exact FULL, main 확인 및 Owner 수용 | 충족 (OWNER_FINAL/문서 정합화) |
| 6 | I6-V10 — Work Packet·원장·회귀·비용/UNKNOWN 정합화 | 충족 (OWNER_FINAL/문서 정합화) |

[고유 registry](../../../scripts/verify/registry.mjs), [실제 case 목록](../../../scripts/verify/cases.json), [실패 원장](../../ISSUE_6_FAILURE_ANALYSIS.md), [Regression Index](../../REGRESSION_INDEX.md). I6-F03: Windows OS IME 및 #7 실제 GitHub 등록 NOT TESTED; #8~#11의 후보별 실엔진 동작은 후속 검증, #26~#28 미편입 엔진 실행 BLOCKED. 기존 QUICK 기록 및 당시 실패/차단/DRIFT/미실행 기록은 보존한다.

Owner는 2026-12-01 #6/#12 공통 기반 기능 구현·검증의 최종 수용과 문서/AC/원장 정합화 및 수동 종료를 명시 요청했다. 기존 AC 문구와 승인된 scope는 변경하지 않는다. 현재 종료 검토는 원격 기록 및 고유 registry/case 매핑과 main exact SHA를 대조한 것이며 private raw 영수증·screenshot·실행 환경을 독립 열람하거나 재실행하지 않았다. 기존 검증 증거를 수용하며 새 문서-only SHA의 새 exact PASS를 주장하지 않는다. 실제 #3/#4/#5 CLOSED/completed, #26~#28 OPEN 재확인. #26 FortuneSheet 보안 FAIL/실행 BLOCKED, #27 Univer 라이선스 및 #28 CKEditor GPL 편입·실행 BLOCKED/OPEN 유지. #4 v1-rev1 51그룹/220단위/100점·anchor·분모 및 F01~F12 canonical fixture, NATIVE 기준 유지. 실제 Windows Excel·OS IME·후보별 제품 점수/성능 NOT TESTED; 미편입 shell은 실엔진 PASS 아님. GHCR/운영 배포/제품 선정 미승인(N/A).

종료 검토: actor planner77, repo push=true, main protected=false, active rulesets=[], tree workflow 파일 0, Actions run 0; classic protection 상세는 403, Actions 관리자 설정은 연결 제한으로 직접 재조회 불가. 기존 Owner 설정 확인(#2/#5 기록) 및 직전 Codex의 비활성/보호/권한 확인과 현 관측에 근거한다. 구현 main `a580d389bd305614ff77e155a5d6da4fe43ca44c`에 일치. 종료 변경은 Markdown만, SINGLE/위임 0; 종료 세션 실제 token/effort/elapsed 미수집 UNKNOWN. 실제 구현의 read-only QA 1명 및 Runner LLM 0 기록 유지. #6/#12의 기존 실측 token/모델 세부 UNKNOWN 유지. 원격 문서 커밋 및 수동 CLOSED 상태의 정확 영수증은 각 Issue 원본을 따른다.
