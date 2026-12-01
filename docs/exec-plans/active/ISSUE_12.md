# Issue #12 Work Packet — Excel Clipboard / Neutral Table

- 상태: OWNER_FINAL 수용 완료 (2026-12-01), LOCAL_IMPLEMENTED / LOCAL_VERIFIED / DOCUMENTATION_SYNC / MAIN_PUSHED 완료 보고. 기존 AC 5개 유지. 최종 수동 종료 및 문서 커밋의 정확 원격 영수증은 [Issue #12](https://github.com/planner77/bm_webeditor/issues/12) 원본을 따른다.
- 최초 계획 이력: 상태: PLAN / REUSE_REVIEW 설계안, DRAFT_NOT_VERIFIED(구현 및 검사 미실행). Issue [#12](https://github.com/planner77/bm_webeditor/issues/12); 기준 main ba8b6ddcf40aa2336d7f42009dbe0485be51dfc0. 최신 checkout, Issue 및 gate 재확인 후 착수.
- 설계 원본: [CLIPBOARD_ADAPTER.md](../../architecture/CLIPBOARD_ADAPTER.md), [AGENTS](../../../AGENTS.md), [DESIGN](../../../DESIGN.md), [#5 Runner](../../architecture/VERIFICATION_RUNNER.md), [실측](../../architecture/VERIFICATION_RUNNER_VALIDATION.md), [기준](../../benchmark/CRITERIA.md), [회귀](../../REGRESSION_INDEX.md).
- HIGH(공통 계약/보안/영속성 또는 Clipboard). UI_POLICY_RESULT=N/A(제품 UI/hook 미변경; test harness 실제 browser 증거). #12 writer: packages/exchange/src/clipboard, tests/unit/clipboard*, test-only browser transport; 신규 workspace/parse5 후보의 정확 graph/security/license/NOTICE 확인 전 확정 아님. #13~#16 실제 hook·#17 참조 및 #24 Windows 실측 별도. #6의 UI/queue는 변경하지 않음.
- workflow_mode=LOCAL_ONLY (ChatGPT의 문서 설계만 원격 기록, 구현은 Codex). execution_mode=SINGLE 기본; 보안/증거 독립 검토는 최소 read-only QA 1명(필요 전문 검토, 미확보 시 BLOCKED). 계획 위임 0; 실제 모델/effort/token/elapsed/검사 횟수는 실행자가 기록, 현재 UNKNOWN/실행 0. 테스트 프로세스 병렬은 agent 위임 아님.
- #3/#4/#5 CLOSED, #26~#28 OPEN 및 blocked engine scope 유지. #4 고정 51그룹/220단위/100점, fixture/hash/anchor/분모 고정. 현재 Node 24.22.3/npm 11.19.1 기준 실제 WSL2/Linux·Chromium dev/preview 및 Windows 실환경의 정확 환경/권한을 재수집. 이전 source의 PASS를 승계하지 않음.

## 최초 AC ↔ evidence 계획 이력 (당시 NOT TESTED; 현재 판정은 아래 최종 수용 기록)
| AC | 예정 증거 |
| --- | --- |
| 1 F01~F05/F11·정규화·손실/안전/불변 | I12-V01~V08/V10 |
| 2 serializer/adapter/권한·합성/실환경 구분 | I12-V01/V08/V09 |
| 3 비용/4 소비자·OSS·외부 호출 없음 | I12-V07/V09~V12 |
| 4 검출 vs 제품 상태·필수 gate | I12-V11/V12 |
| 5 lifecycle·Work Packet·실패/비용 | I12-V12 |

## Runner 및 공통 작성자 계약

현재 scripts/verify/registry.mjs의 issueCoverage는 #5 외 UNREGISTERED_ISSUE. #6/#12 issue-specific required sets 및 case IDs/selectors(기존 tests/unit/verify/runner.test.mjs 검증), scripts/verify/cases.json, docs.mjs의 원장 매핑, 신규 파일/워크스페이스 영향 및 실제 수동/제품 분리 항목을 확장한다. 공유 registry/cases/docs policy/lock 변경은 Issue 간 단일 writer, 순차 통합·rebase 후 각 exact source 재검증. 기존 #5 필수 25 검사 및 unit 66/browser 6+6 baseline 유지, 새 테스트는 actual expected/discovered/executed 집합으로 등록. QUICK은 SCOPED(공통 변경시 자동 FULL 확대 허용); 개발 중 직접 실패 케이스→최종 FULL no-reuse(공통/HIGH), 동일 exact 증거만 재사용, fresh audit/connected-offline/NetLog 유지. 명령은 현행 CLI help/README 확인 후 예: npm run verify -- --mode QUICK --issue 12 --base <base-sha>, npm run verify -- --mode FULL --issue 12 --base <base-sha> --no-reuse. 실제 옵션/검사/exit/count는 실행자 확인. no skip/only/누락/임의 scope 축소, mock/fixture를 제품 PASS로 변환 금지. #5 raw private/2KiB summary/40줄·8KiB 발췌·signature grouping, 같은 exact source/fixture/lock/env 무결성만 재사용, LLM 실행 0 원칙.

## 기록 및 종료

REUSE_DECISION/TEST_LIFECYCLE_REVIEW는 설계의 기존 실제 코드·fixture·테스트 map 참조; 착수 때 변경 여부 재검토. 예상 검사 ID는 설계 원본. 신규 실패/차단/미실행 원장 docs/ISSUE_12_FAILURE_ANALYSIS.md와 Regression Index를 실제 실행 시 append-only로 생성/연결; 현재 계획만으로 실패/회귀 통과 기록을 만들지 않는다. 명령·actual exit/count/elapsed·source/lock/fixture/env 지문·증거 링크·독립 검토·실제 토큰/effort/요약량을 기록(미수집 UNKNOWN). DOCUMENTATION_SYNC/MAIN_PUSHED는 검증된 exact source 및 원격 설정/권한/일반 fast-forward 확인 후. 기존 AC 체크 유지, 필수 FAIL/BLOCKED/NOT TESTED/UNKNOWN/drift 시 OPEN. Owner FINAL 이후 수동 종료; GHCR/배포/PR/CI/제품 선정 없음. 본 계획 기록은 코드 반영/실행/종료 승인이 아니다.

## 통합 실행 기록 — #12 / Primary #6

- 착수 base `2cfb4508123bd107452284455ae68c8d18592e51`. [공통 실행·소유권 및 환경](ISSUE_6.md), [실제 원장](../../ISSUE_12_FAILURE_ANALYSIS.md). #4 F01~F12 및 기준/anchor/분모는 원본 고정, #26~#28 편입 유지.
- REUSE_DECISION. NeutralTable, ClipboardAdapter, 기존 Result/검증 및 F01~F05/F11 expected/Oracle을 사용했다. 정상 제품 앱에서 설치된 후보 엔진의 native hook을 변경하지 않았다. @bm/exchange는 독립 경계에서만 import한다. 정확한 parser graph는 parse5@8.1.1 MIT → entities@9.0.0 BSD-2-Clause이며 entities는 원문 CR 대조에도 직접 쓰인다. [NOTICE](../../../THIRD_PARTY_NOTICES.txt).
- TEST_LIFECYCLE_REVIEW. 기존 case, fixture, Oracle의 기준은 유지했다. 합성 Clipboard 소비자와 실제 Chromium harness를 추가했다. Windows Excel/OS IME 및 제품 점수/성능 NOT TESTED. fixture와 dependency 검사는 [고유 registry](../../../scripts/verify/registry.mjs)와 Runner 양쪽 증거에 연결한다.
- 공유 구현 비용은 neutral 계약/payload·inert parser·serializer·browser transport·Oracle 검증으로 집계한다. #13 DOC-A, #14 DOC-B, #15 SHEET-A, #16 SHEET-B의 실제 엔진 연결 비용/검사는 현재 계측 대상에서 분리한다. #17 및 #24 후속 소비자 범위는 [상세 설계](../../architecture/CLIPBOARD_ADAPTER.md)를 따른다. UI_POLICY_RESULT=N/A(제품 UI 변화 없음). 테스트 harness의 브라우저 증거는 필수.
- 실제 workflow_mode=LOCAL_ONLY 및 SINGLE writer. HIGH 안전 경계는 #6과 동일 read-only 검토 Agent 1명으로 확인했다. 구현 시간과 작업자 모델/effort/token 세부 계측 UNKNOWN. 기준/정책 변화가 없어 AGENTS 갱신 N/A. 게시 및 실제 배포 N/A(승인 없음). 일반 main 반영 후 Owner FINAL을 요청한다.

### 개발 검사 및 비용

`npm run verify -- --mode QUICK --issue 12 --base 2cfb4508123bd107452284455ae68c8d18592e51` 재검사 `20261201082536-706f9bf2eb10`, exit 0, SCOPED/FULL 확대. 25/25 task, 86/86 unit, Chromium preview/dev 각 12/12, NetLog 두 범위 외부 앱 요청 0, 두 audit 권고 0. 46.084초, 명령 24, 실행 25, 재사용 0, 요약 769B. source/lock/fixture/env는 [공통 QUICK 증거](ISSUE_6.md#개발-검사)와 동일. 이후 노드 상한 재검사와 함께 Clipboard 단위 10/10 PASS. 공유 변환 코드 885줄(7 파일), parser 의존성 2개. 후보별 엔진 연결 비용 및 실제 Excel 성능은 UNKNOWN/NOT TESTED. 최종 exact FULL은 Issue의 MAIN_PUSHED/Owner FINAL 요청 기록에서 해당 source 및 sealed run ID로 추적한다.

## 최종 로컬 증거 및 OWNER_FINAL (2026-12-01)

수용 범위: EXTENDED 전용 엔진 독립 HTML/TSV·중립 표 변환/안전 직렬화/LossReport 및 합성 fixture·Chromium transport 계약. [Codex MAIN_PUSHED 보고](https://github.com/planner77/bm_webeditor/issues/12#issuecomment-7305402243), [검증·구현 커밋](https://github.com/planner77/bm_webeditor/commit/a580d389bd305614ff77e155a5d6da4fe43ca44c). `npm run verify -- --mode FULL --issue 12 --base 2cfb4508123bd107452284455ae68c8d18592e51 --no-reuse`, run `20261201082801-b5828e90cc31`, EXACT/ELIGIBLE, exit 0, 25/25 task, Vitest 86/86, Chromium preview/dev 각각 12/12, reuse 0, audit 전체/production 권고 0, 양 환경 NetLog 외부 앱 요청 0, elapsed 46.900초. 봉인 SHA-256 `f199f6e2a3aa7df96d1f5ed1793fe9706718832cc36e46aad474cc1bbb8c3e97`.

| AC | 기존 등록 증거 범위 | 최종 판정 |
| --- | --- | --- |
| 1 | I12-V01~V08/V10 — 고정 fixture·독립 Oracle·정규화/직렬화/손실/음성 | 충족 (기존 exact FULL 범위 수용) |
| 2 | I12-V01/V08/V09 — neutral adapter, MIME·권한·Chromium harness; 실제 Excel 분리 | 충족 (기존 exact FULL 범위 수용) |
| 3 | I12-V07/V09~V12 — 공유 코드 885줄/7파일 및 2 OSS 의존성, 4 논리 소비자·안전/오프라인 | 충족 (기존 exact FULL 범위 수용) |
| 4 | I12-V11/V12 — NATIVE/편입 Gate 불변 및 후보 제품 판정 분리 | 충족 (기존 exact FULL 범위 수용) |
| 5 | I12-V12 — exact FULL, main/Owner 수용, 문서/실패·비용/UNKNOWN | 충족 (OWNER_FINAL/문서 정합화) |

[고유 registry](../../../scripts/verify/registry.mjs), [실제 case 목록](../../../scripts/verify/cases.json), [실패 원장](../../ISSUE_12_FAILURE_ANALYSIS.md), [Regression Index](../../REGRESSION_INDEX.md). I12-F04: 실제 Windows Excel 왕복/OS IME/제품 점수·성능 NOT TESTED; #13~#16 실제 엔진 연결은 각각 NATIVE 기준선 및 편입 Gate 이후, #17 교환/참조 및 #24 실환경은 별도. 기존 QUICK 기록 및 당시 실패/차단/DRIFT/미실행 기록은 보존한다.

Owner는 2026-12-01 #6/#12 공통 기반 기능 구현·검증의 최종 수용과 문서/AC/원장 정합화 및 수동 종료를 명시 요청했다. 기존 AC 문구와 승인된 scope는 변경하지 않는다. 현재 종료 검토는 원격 기록 및 고유 registry/case 매핑과 main exact SHA를 대조한 것이며 private raw 영수증·screenshot·실행 환경을 독립 열람하거나 재실행하지 않았다. 기존 검증 증거를 수용하며 새 문서-only SHA의 새 exact PASS를 주장하지 않는다. 실제 #3/#4/#5 CLOSED/completed, #26~#28 OPEN 재확인. #26 FortuneSheet 보안 FAIL/실행 BLOCKED, #27 Univer 라이선스 및 #28 CKEditor GPL 편입·실행 BLOCKED/OPEN 유지. #4 v1-rev1 51그룹/220단위/100점·anchor·분모 및 F01~F12 canonical fixture, NATIVE 기준 유지. 실제 Windows Excel·OS IME·후보별 제품 점수/성능 NOT TESTED; 미편입 shell은 실엔진 PASS 아님. GHCR/운영 배포/제품 선정 미승인(N/A).

종료 검토: actor planner77, repo push=true, main protected=false, active rulesets=[], tree workflow 파일 0, Actions run 0; classic protection 상세는 403, Actions 관리자 설정은 연결 제한으로 직접 재조회 불가. 기존 Owner 설정 확인(#2/#5 기록) 및 직전 Codex의 비활성/보호/권한 확인과 현 관측에 근거한다. 구현 main `a580d389bd305614ff77e155a5d6da4fe43ca44c`에 일치. 종료 변경은 Markdown만, SINGLE/위임 0; 종료 세션 실제 token/effort/elapsed 미수집 UNKNOWN. 실제 구현의 read-only QA 1명 및 Runner LLM 0 기록 유지. #6/#12의 기존 실측 token/모델 세부 UNKNOWN 유지. 원격 문서 커밋 및 수동 CLOSED 상태의 정확 영수증은 각 Issue 원본을 따른다.
