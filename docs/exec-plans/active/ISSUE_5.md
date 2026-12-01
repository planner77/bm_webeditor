# Issue #5 Work Packet — Deterministic Verification Runner

- 상태: OWNER_FINAL 수용 완료 (2026-12-01); 기존 LOCAL_VERIFIED / DOCUMENTATION_SYNC / MAIN_PUSHED 완료. [Owner FINAL](https://github.com/planner77/bm_webeditor/issues/5#issuecomment-7303310411). 수동 종료 및 문서 반영의 정확 원격 SHA는 [Issue #5](https://github.com/planner77/bm_webeditor/issues/5)의 원본 영수증을 따른다.
- Issue: [#5](https://github.com/planner77/bm_webeditor/issues/5); 기준 main `e83fb738e780418751a0bb6bdc87a4622e35edf2`. #3/#4 CLOSED/completed ([#3 종료](https://github.com/planner77/bm_webeditor/issues/3#issuecomment-7298603554), [#4 종료](https://github.com/planner77/bm_webeditor/issues/4#issuecomment-7298605160)), #26~#28 OPEN. Codex 착수 시 최신 main/Issue/원장/실제 checkout 및 지문 재확인.
- 설계 원본: [VERIFICATION_RUNNER.md](../../architecture/VERIFICATION_RUNNER.md), [AGENTS](../../../AGENTS.md), [DESIGN](../../../DESIGN.md), [README](../../../README.md), [Foundation 검증](../../architecture/FOUNDATION_VERIFICATION.md), [#3 원장](../../ISSUE_3_FAILURE_ANALYSIS.md), [#4 원장](../../ISSUE_4_FAILURE_ANALYSIS.md), [Regression Index](../../REGRESSION_INDEX.md), [CRITERIA](../../benchmark/CRITERIA.md).
- 목표/AC: R17, AGENTS §2~5/DESIGN §7.1, 기존 AC 6개 유지. HIGH(공통 검증 정책/보안/입장 Gate/증거 신뢰). UI_POLICY_RESULT=N/A(로컬 CLI·테스트·문서).
- 최초 계획: workflow_mode=LOCAL_ONLY, execution_mode=SINGLE 기본, 계획 위임 0, 당시 token/elapsed/effort UNKNOWN. 실제 구현은 증거 무결성 독립 검토를 위해 read-only QA 1명만 추가(MULTI); 모델/effort·실측은 아래 구현 기록 및 최종 로컬 증거 참조. 결정적 test 프로세스 병렬은 Agent 위임 아님. 종료 문서 정합화는 SINGLE/위임 0; 해당 세션 실제 토큰 및 elapsed는 미수집 UNKNOWN.
- REUSE_DECISION/TEST_LIFECYCLE_REVIEW: 기존 root npm commands, Vitest 42(31 계약/11 fixture), Playwright 6씩 dev/preview, admission/NetLog/fixture/license scripts와 기존 실패 이력 재사용. 실제 discovery/정확한 필수 집합을 검산하고 #5 Runner 자체 test 추가. 현재 별도 integration script 없음; 합성 contract/E2E와 실제 제품 통합 구별. 과거 accepted 결과는 참고 baseline, 신규 source PASS/cache로 승계 금지. 상세 map은 설계 §2/8.2.

## 1. 범위·소유권·인계

- scripts/verify, tests/unit/verify*, 필요한 격리 process fixtures, root script/config의 최소 변경, docs/exec-plans/templates* 및 관련 README/설계/원장/Regression Index. #5 단일 writer. 기존 의존성/lock/테스트 기준/원본을 유지하고 변경 필요 시 근거/영향/승인 절차. 새 runtime 의존성 기본 금지.
- CLI/registry/impact/discovery, exact working tree/phase/env/lock/fixture/criteria/installed graph fingerprint, DAG/process/timeout/cancel/connected-offline, structured report+coverage, private evidence/cache, 로그/실패 grouping/회귀 검산 및 기록 proposal. #4 product BenchmarkResult/평가 기준 v1-rev1(51그룹/220단위/100점)은 그대로. 실제 차단 후보 실행/설치/import/번들/평가/제공 금지. #6 이후 기능/실제 Excel 제품 평가/배포/자동 종료 범위 외.
- 초기 운영값(2KiB summary, 8KiB 발췌·40줄부터, concurrency 1→격리 확인 시 2, retry 0) 및 CLI/scope/timeout/phase 구현 기본안은 설계에 명시. 변경 시 근거/효과/필수 gate 유지 기록. #5에서 실제 command/exit/환경/결과를 검증해 README에 확정.
- 후보·mode·fixture/env: 네 논리 후보/4 pair/NATIVE·EXTENDED, 허용 공통/DOC-A 실제 Linux Foundation, blocked 후보는 안내·음성 계약 검사만. F01~F12/criteria/hash·동결 oracle, 현재 Node 24.22.3/npm 11.19.1, WSL2/Ubuntu+Chromium 실제 환경을 재수집. Windows Excel/IME 및 제품 평가 NOT TESTED는 후속. connected/offline phase를 명확히 분리.

## 2. 최초 검증 계획 이력 (당시 예정·미실행; 현재 판정은 최종 로컬 증거 및 Owner FINAL 참조)

| AC | 계획 evidence | 상태 |
| --- | --- | --- |
| 1 실제 runner/검사 명령·exit/count/elapsed | I5-V01/V02/V06/V07/V10 | NOT TESTED |
| 2 실패/차단/미실행/취소/timeout/drift/cache/누락 | I5-V01~V08/V10 | NOT TESTED |
| 3 영향·same-exact·로그·측정 | I5-V02~V05/V07~V11 | NOT TESTED |
| 4 README/AGENTS/원장/테스트 절차 | I5-V09~V12 | PLAN |
| 5 lifecycle/Owner FINAL | I5-V12 및 실제 main·수용 | PLAN |
| 6 Work Packet/원장/회귀/근거/비용 | I5-V09/V11/V12 | PLAN |

#5 자체는 HIGH/FULL: 기존 actual Foundation 검사와 Runner 자체 양성/음성, clean exact+connected security/license 및 실제 loopback-only offline install/build/dev+preview Chromium/NetLog 포함. 적어도 한 번 --no-reuse FULL 실행, 같은 scope·source·phase/env의 반복 재사용/무효화 검사 및 효율 비교. 계획/SCOPED/partial/모의 PASS는 최종 제품 증거 대체 아님. #26 FAIL·실행 BLOCKED, #27/#28 BLOCKED 유지. 실제 명령/exit/case list/count/elapsed/source/fixture/lock/env/hash/원본 private artifact 및 정제 요약 기록. 미확정/누락/실패는 OPEN.
- 검증 명령은 구현 전 미존재인 CLI를 현재 실행한 것으로 표시하지 않는다. [설계 §9](../../architecture/VERIFICATION_RUNNER.md#9-구현-순서-및-검증-계획)에서 I5-V01~12 상세 합격 기준을 따른다. 실제 수행 시 docs/ISSUE_5_FAILURE_ANALYSIS.md를 만들고 신규 실패/차단/미실행을 append, Regression Index의 실제 경로/테스트 ID와 연결. 기존 I2-P01~P05/I3-F01~F10/I4-F01~F04 이력 삭제 금지.
- 승인 종료점: 구현·로컬 최종 gate·문서·일반 fast-forward main 반영 후 Owner FINAL 요청. PR/Actions/자동 게시/종료/GHCR/운영 배포 없음. 실제 token/active effort 미수집은 UNKNOWN. 이 계획 반영만으로 AC 체크/이슈 종료/제품 PASS가 아니다.


## 구현 기록

- 실제 시작 main `e9d551426f0dcdccf068f11c629e4b2169915842`. #3/#4 CLOSED/completed와 #26~#28 OPEN을 REST로 확인했다. 대상 프로젝트에서 GitHub Actions 비활성, main 보호 없음, 활성 ruleset 없음 및 push 권한을 확인했다.
- `workflow_mode=LOCAL_ONLY`. 구현·실행·문서 담당은 단일 writer로 유지했다. HIGH gate의 증거 무결성 검토에만 read-only QA 1명을 사용해 `execution_mode=MULTI`로 전환했다. Manager와 QA 모두 세션 계측 기준 gpt-6.2-sol high를 사용했다. 코드 작성·검사 실행은 Manager가 담당했다.
- 기존 42개 단위와 Chromium 6개를 보존했다. Vitest의 실제 수집 방식을 사용해 parameterized case를 포함하고 계약·oracle·Runner 단위 테스트를 한 명령에서 실행한다. 독립 제품 Integration suite는 등록돼 있지 않다. 기존 브라우저 통합 경로를 실행한다.
- [회귀 인덱스](../../REGRESSION_INDEX.md) · [#5 초기 실패와 수정](../../ISSUE_5_FAILURE_ANALYSIS.md) · [실제 CLI 및 계약](../../architecture/VERIFICATION_RUNNER.md). #4 평가 파일 및 #26~#28용 제품 설치/실행 범위를 변경하지 않았다.


## 최종 로컬 증거

[상세 실행 결과](../../architecture/VERIFICATION_RUNNER_VALIDATION.md)의 I5-V01~12 표가 실제 검증 원본이다. 검증 소스 `789e30daf8e64ea625dece0522d6ae955ff89293`. FULL cold, direct baseline 및 warm의 required 25/25, Vitest 66/66, Chromium dev 및 preview 각각 6/6. 별도 VERIFY에서 고정 host 포트를 점유한 상태로 동일 격리 브라우저 검사 및 FULL 범위를 통과했다.

| AC | 근거 | 판정 |
| --- | --- | --- |
| 1 | I5-V01/V06/V07/V10 실행 및 구조화 보고서 | PASS |
| 2 | I5-V01~V08 차단·취소·회귀 음성, 정합성 및 phase | PASS |
| 3 | I5-V02~V08/V10/V11 네 후보 영향, 증거 무결성 및 실측 | PASS |
| 4 | I5-V09/V10/V12 README·AGENTS·원장·검증 계약 | PASS |
| 5 | I5-V12 구현·로컬 검증·문서 및 원격 확인, Owner 수용 | 충족 (OWNER_FINAL) |
| 6 | I5-V09/V11/V12 Work Packet, 원장, 회귀, 계측 | PASS |

같은 검사 범위에서 외부 명령은 24회에서 12회, wall은 49.56초에서 40.24초로 감소했다. 실행별 Runner LLM 호출 0회였다. 누적 작업자 계측과 실행별 비공개 run ID는 상세 실행 결과를 따른다. #4 평가 기준은 v1-rev1의 51그룹/220단위/100점 계약을 적용했다. #26 보안 FAIL, #27/#28 편입 BLOCKED 및 실제 Windows Excel/OS IME/제품 성능 NOT TESTED를 유지한다.

## OWNER_FINAL 및 종료 문서 정합화 (2026-12-01)

[Owner FINAL](https://github.com/planner77/bm_webeditor/issues/5#issuecomment-7303310411) 수용. I5-V01~11 PASS, I5-V12의 실제 증거/원격 확인과 Owner 수용 충족, 기존 AC 6개 내용 변경 없이 충족. 검증 소스 `789e30daf8e64ea625dece0522d6ae955ff89293`, Codex MAIN_PUSHED `4c576f687cb127cc0b65cd296e2b8c359dcba00c`. 두 커밋 사이 검증 결과 Markdown 3개만 변경(ahead 1/behind 0). 현재 작업은 종료 문서만 정합화하며 새 Runner/제품 테스트 또는 새 exact PASS를 생성하지 않는다. 원격 최종 문서 커밋 및 수동 종료 상태는 Issue receipt 원본을 따른다.

- 검증 기록: [실제 결과](../../architecture/VERIFICATION_RUNNER_VALIDATION.md) · [실패 원장](../../ISSUE_5_FAILURE_ANALYSIS.md) · [회귀 인덱스](../../REGRESSION_INDEX.md). FULL --no-reuse/VERIFY 25/25, Vitest 66/66, Chromium preview/dev 6/6 각각, audit 전체/prod 권고 0, NetLog 외부 앱 요청 0. 최초 실패/취소 및 재검사 이력 유지.
- 작업자 실측(로컬 Codex 세션 스냅샷 2026-12-01T06:07:27.092Z): Manager 11,598,819, 독립 QA 1,500,702 tokens(합계 13,099,521, 대부분 캐시 입력). suite별 Agent 토큰 및 active effort 시간은 UNKNOWN. Runner LLM 호출 실행당 0. 동일 범위 단회 관측 direct 53.75s, cold 49.56s, warm 40.24s; subprocess 24→12, 13개 검사 재사용, warm 요약 765B. 바이트 절감을 토큰 절감률로 환산하지 않는다.
- main protected=false, rulesets=[], push 권한 true, Actions run 0 및 현 tree에 workflow 파일 없음 재확인. 관리자 Actions 설정 직접 조회는 도구 제한으로 불가; 이전 Codex 비활성 확인과 현재 관측을 근거로 함. 비공개 raw/실행 환경은 종료 검토에서 직접 열람/재실행하지 않았다. 문서-only 변경 검산과 일반 fast-forward, 원격 SHA 확인 후 수동 종료. GHCR_DIGEST_VERIFIED/DEPLOYED_VERIFIED N/A(미승인·범위 외).
- 허용 Linux/WSL2 Runner Foundation만 수용. #26 FortuneSheet 보안 FAIL/실행 BLOCKED, #27 Univer 및 #28 CKEditor GPL 편입·실행 BLOCKED/OPEN 유지. 실제 Windows Excel·OS IME·후보 제품 채점·성능 NOT TESTED. #4 v1-rev1 51그룹/220단위/100점 및 anchor·분모 유지. GHCR/운영 배포·제품 선정 미승인. 독립 제품 Integration suite 미등록, 별도 offline 목록 조회 NOT TESTED; 기존 통합 계약/Chromium 및 실제 격리 검사는 수행. 이후 Issue 고유 AC는 registry에 별도 등록하여 exact gate 적용.
