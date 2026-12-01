# Issue #6 Work Packet — Feedback UX / Local Queue

- 상태: PLAN / REUSE_REVIEW 설계안, DRAFT_NOT_VERIFIED(구현 및 검사 미실행). Issue [#6](https://github.com/planner77/bm_webeditor/issues/6); 기준 main ba8b6ddcf40aa2336d7f42009dbe0485be51dfc0. 최신 checkout, Issue 및 gate 재확인 후 착수.
- 설계 원본: [FEEDBACK_QUEUE.md](../../architecture/FEEDBACK_QUEUE.md), [AGENTS](../../../AGENTS.md), [DESIGN](../../../DESIGN.md), [#5 Runner](../../architecture/VERIFICATION_RUNNER.md), [실측](../../architecture/VERIFICATION_RUNNER_VALIDATION.md), [기준](../../benchmark/CRITERIA.md), [회귀](../../REGRESSION_INDEX.md).
- HIGH(공통 계약/보안/영속성 또는 Clipboard). UI_POLICY_RESULT=REQUIRED: 전후 목업 설계 §6, 실제 browser/keyboard/viewport/OS 구분 증거 필수. #6 writer: packages/contracts/src/feedback*, packages/ui/src/feedback*, Hub/DOC-A 제한 integration, scripts/local-feedback, tests/unit/feedback*, tests/e2e/feedback*. #7과 schema/receipt 계약 협의, 실제 등록은 #7 전용. #12와 공통 registry 외 독립. 로컬 SQLite/동일 origin 방안 및 제한값은 설계 제안이며 착수 검증 대상.
- workflow_mode=LOCAL_ONLY (ChatGPT의 문서 설계만 원격 기록, 구현은 Codex). execution_mode=SINGLE 기본; 보안/증거 독립 검토는 최소 read-only QA 1명(필요 전문 검토, 미확보 시 BLOCKED). 계획 위임 0; 실제 모델/effort/token/elapsed/검사 횟수는 실행자가 기록, 현재 UNKNOWN/실행 0. 테스트 프로세스 병렬은 agent 위임 아님.
- #3/#4/#5 CLOSED, #26~#28 OPEN 및 blocked engine scope 유지. #4 고정 51그룹/220단위/100점, fixture/hash/anchor/분모 고정. 현재 Node 24.22.3/npm 11.19.1 기준 실제 WSL2/Linux·Chromium dev/preview 및 Windows 실환경의 정확 환경/권한을 재수집. 이전 source의 PASS를 승계하지 않음.

## AC ↔ evidence 계획 (모두 NOT TESTED)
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
