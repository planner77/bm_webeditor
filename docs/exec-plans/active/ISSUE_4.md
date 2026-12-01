# Issue #4 Work Packet — Neutral Contracts / Fixture / Oracle / Results

- 계획 기준 main: `86b3bd85706e1b6ad151602c0a819380fc2978d2` (#2 CLOSED/completed 및 [Owner FINAL](https://github.com/planner77/bm_webeditor/issues/2#issuecomment-7293952152), [종료 receipt](https://github.com/planner77/bm_webeditor/issues/2#issuecomment-7293999421)). 실제 Codex 착수 시 최신 main/Issue/설계/원장과 source fingerprint 재확인.
- 계획 당시 상태: PLAN / REUSE_REVIEW 초안 반영, 실제 구현·실행 검사 미수행. 아래는 계획이며 PASS/제품 선정/배포/종료 승인이 아니다.
- 기준: [AGENTS](../../../AGENTS.md), [DESIGN](../../../DESIGN.md), [ADR-0001](../../architecture/ADR-0001-technology-and-oss.md), [CRITERIA v1/rev1](../../benchmark/CRITERIA.md), [#2 기술 검증](../../architecture/ISSUE_2_DEPENDENCY_VALIDATION.md), [#2 실패 원장](../../ISSUE_2_FAILURE_ANALYSIS.md), [Regression Index](../../REGRESSION_INDEX.md), [전체 실행 계획](PLAN.md).
- workflow_mode: LOCAL_ONLY; execution_mode: SINGLE 기본, 하위 agent 0(이번 설계). HIGH 위험; 독립 검토 필요 시 read-only reviewer를 최소 추가. 구현/검증/공통 경계 단일 writer, PR/CI/자동 종료 금지. 실제 token/elapsed/effort UNKNOWN(계측원 미노출).
- REUSE_DECISION/TEST_LIFECYCLE_REVIEW: 기준 tree에는 문서 및 LICENSE만 있고 제품 source/lockfile/runner/fixture/test 없음. D1~D10, 기존 UX/R/F/W 계약, #2 I2-P01~P05와 exact probe 근거 활용; 제품 lock/검사 PASS로 승계 금지. 실제 기존 코드/테스트/회귀가 추가됐는지 착수 시 재조회.
- #26 FortuneSheet FAIL, #27 Univer BLOCKED, #28 CKEditor GPL BLOCKED 및 OPEN 유지. 기본 설치/lock/import/bundle/실제 mount/평가/제공 금지. 후보별 편입/선정/배점/필수 gate 변경 없음.
- #3/#4 병행 가능. #4 wire/type/fixture/result 계약 먼저 합의, #3 root toolchain bootstrap. #3 root package/lock/config 단일 writer; #4 자신의 package manifest/contract/fixture만 writer, root workspace 등록/lock 재생성 요청은 #3에. 교차 의존 시 통합 exact source에서 양쪽 AC별 검증 후 정상 fast-forward; 미검증 source main 금지. #5 정식 runner, #6/#7 피드백, #8~#16 기능, #12 clipboard, #17 exchange, #21 XLSX 제품 기능 선점 금지.
- Issue 및 상세 설계/검증 원본: [#4 본문](https://github.com/planner77/bm_webeditor/issues/4)의 Codex 구현 상세 설계 및 검증 계획 v1(4-P1~P7). 별도 원본 중복 금지.
- 요구/AC: R01~R12/R15/R17, F01~F12, W01~W10 및 기존 AC 5개 유지. UI_POLICY_RESULT=N/A(공통 데이터·테스트·문서; 화면 미변경).

## 1. 범위와 파일 소유

- packages/contracts, packages/fixtures, tests/unit/contracts*·fixtures*, tests/manual Windows Excel 절차, docs/benchmark/fixtures* 및 사전 동결 case/rubric manifest. root config/lock은 #3, 엔진/UI/실행/실제 clipboard/변환·runner·Queue·제품 XLSX 범위 후속.
- 6 Adapter/neutral TS/runtime validators, typed CellValue/Style/span topology, native envelope/revision, reference vs copy/LossReport, candidate/admission/mode/capability/status/evidence 분리. 4개 논리 후보·2×2 유지. 합성 harness만, 후보 엔진/DOM/외부 runtime 의존성 없음.
- F01~F12 버전·결정적 generator/hash·독립 expected·요구→case→unit mapping, 안전한 합성 XLSX/HTML/TSV, Windows 실제 검증 템플릿. CRITERIA 100점/고정 gate·공정성 유지. 세부 W07~W09 배분/anchor/size limit 등 제안값은 결과 보기 전 검증·동결 및 Owner 수용; 기존 D4~D6 변경 승인 아님.
- 평가 결과 S/U/coverage/range 및 필수 gate 분리; 차단 후보 기능 미실행은 미측정, 실제 보안 FAIL 유지, contract PASS를 제품 결과로 집계 금지. #3 registry와 최소 wire contract 일치.

## 2. 검증 매핑 / 현재 미실행

| AC | 예정 증거 | 상태 |
| --- | --- | --- |
| 1 F01~F12 버전/hash/oracle/추적 | I4-V02~V04/V06/V07 | NOT TESTED |
| 2 구조·타입·위험 입력 양성/음성 | I4-V01~V04 | NOT TESTED |
| 3 4개 후보 계약 소비·스키마·버전 | I4-V01/V05~V08 | NOT TESTED |
| 4 lifecycle | I4-V08, actual main/Owner FINAL | PLAN |
| 5 Work Packet/원장/회귀/근거/비용 | I4-V07/V08 및 실제 결과 | PLAN |

QUICK 변경 영향 / VERIFY·FULL I4-V01~08 및 #3 소비자 영향. 합성 oracle 독립 검산/고정 배점·분모·anchor·threshold, exact source/fixture/env/hash, 양성/음성/비교 기대/실제 결과·명령/exit/count/elapsed. 실제 수행 시 docs/ISSUE_4_FAILURE_ANALYSIS.md append, Regression Index 연결(I2-P04/P05 참고). 실환경 Windows Excel/IME/엔진 기능/성능 실측은 후속 NOT TESTED; GHCR/운영 배포 N/A. #4 결과·fixture·criteria manifest를 최초 후보 실측 전에 고정하고 Owner FINAL을 요청. 현재는 상세 계획만, 이슈 OPEN 유지.

## 3. 통합 실행 기록

- 착수 기준 main은 `27d566175c199b8e7eb5522d7caefee056682deb`다. #2 CLOSED/completed 및 #26~#28 OPEN을 확인했다.
- workflow_mode=LOCAL_ONLY, execution_mode=SINGLE, HIGH. 공통 root 설정/lock 단일 writer. #4가 핵심 계약을 먼저 정의하고 #3에서 소비했다. agent 위임 0. 실제 token/active effort는 UNKNOWN.
- REUSE_DECISION과 TEST_LIFECYCLE_REVIEW는 D1~D10, UX/R/F/W 및 #2 검증의 원장·타르볼 검사 방식을 재사용했다. 기존 테스트 파일은 없었다. 합성 fixture, 계약 회귀 및 실제 브라우저를 초기 구현에 추가했다.
- 통합 [검증 결과](../../architecture/FOUNDATION_VERIFICATION.md), [#4 원장](../../ISSUE_4_FAILURE_ANALYSIS.md) 및 [회귀 Index](../../REGRESSION_INDEX.md).
- DOCUMENTATION_SYNC에서는 README 실행·폐쇄망, DESIGN 실제 경로, PLAN, CRITERIA 고정 단위를 갱신했다. AGENTS는 실행 정책 변경 사항이 없어 현행 규칙을 적용했다.
- 승인 종료점은 로컬 전체 검사 뒤 일반 fast-forward main 반영과 Owner FINAL 요청이다. PR/Actions/GHCR/운영 배포는 적용 범위 밖이며 수동 종료에는 Owner 수용이 필요하다.

### 로컬 검증 및 수용

- **LOCAL_IMPLEMENTED / LOCAL_VERIFIED / DOCUMENTATION_SYNC**. [I4-V01~08 최종 증거](../../architecture/FOUNDATION_VERIFICATION.md). 계약 31개·fixture 11개 exit 0. 12개 case·독립 expected 및 포맷, 6 Adapter, 네 후보·네 조합·두 모드, 51개 그룹·220 평가 단위와 100점 분모를 검증했다.
- AC1~3의 계약·fixture/hash/추적·합성 harness를 확인했다. AC4의 Owner 수용과 종료는 대기 중이다. AC5의 Work Packet/원장/회귀를 통합 source 및 evidence에 연결했다.
- [Fixture 및 API 인계](../../benchmark/FIXTURES.md). 실제 Excel/Windows IME/엔진 성능과 점수는 NOT TESTED. 법률 및 보안 gate의 실제 후보 편입은 #26~#28에서 진행한다. UI_POLICY_RESULT=N/A, #3 Hub 소비자 영향은 통합 검사에 포함했다.
- Owner FINAL에서 최초 실측 전의 세부 단위·anchor·고정 분모와 #3/#4 Foundation 범위 수용을 확인한다.

## 4. OWNER_FINAL — 최종 수용 및 수동 종료 승인 (2026-12-01)

- 최신 상태: **OWNER_FINAL 수용 / 수동 completed 종료 승인**. [Issue #4](https://github.com/planner77/bm_webeditor/issues/4)의 실제 상태가 원본이다. 위 PLAN/대기 기록은 이전 이력이다.
- [Owner 수용 기록](https://github.com/planner77/bm_webeditor/issues/4#issuecomment-7298570696) 및 [#3 Owner FINAL](https://github.com/planner77/bm_webeditor/issues/3#issuecomment-7298570062), [#4 Owner FINAL](https://github.com/planner77/bm_webeditor/issues/4#issuecomment-7298570696). 원격 main `b6013549caf10447353dc61975e0d9eebedd729d`와 실행 source `8ca7e2486ce6dca30d576ddec8e85faeb00fba23` 비교 ahead 1/behind 0, 차이는 Markdown 6개만. 기존 lock/제품 source/fixture/criteria 변경 없음. 보호 false, rulesets 0, Actions Run 0, push 권한 true. #2 CLOSED, #3/#4 및 #26~#28 OPEN인 상태에서 승인 확인.
- I4-V01~08 8/8 PASS; contract 31/31, fixture 11/11, F01~F12, 6 Adapter/4 후보/4 조합/2 모드, 51그룹·220단위·정성 anchor·고정 분모(54.5/37.5/8, 총 100점) 및 최초 실측 전 동결 수용. [검증 보고서](../../architecture/FOUNDATION_VERIFICATION.md)와 각 실패 원장/회귀 Index의 기존 증거를 보존한다. AC1~3/5의 실제 근거 및 AC4의 Owner FINAL 충족. 문서 상태 동기화와 main exact SHA 확인 후 수동 종료한다.
- 이번 작업은 SCOPED 문서/원격 정합성 재검산 및 종료다. 로컬 npm/browser/실제 Excel을 새로 실행하지 않으며 기존 실행 결과와 이번 확인을 구분한다. SINGLE, 위임 0, token/elapsed/effort UNKNOWN. 관리자 Actions 설정 직접 조회 제한은 기존 Owner 확인과 현재 관측에 근거. GHCR/운영 배포 N/A(미승인).
- #26 security FAIL·실행 BLOCKED, #27/#28 BLOCKED 및 OPEN/편입 필수 AC 유지. Windows Excel/OS IME/후보 제품 기능·성능 NOT TESTED(후속 범위). 제품 점수·순위·최종 선정 및 배포를 승인한 것이 아니다. #5는 두 이슈의 실제 CLOSED 확인 후 진행. 최종 원격 commit/close receipt는 해당 Issue에 기록한다.
