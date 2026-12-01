# Issue #3 Work Packet — Benchmark Hub / 허용 후보 실행 기반

- 계획 기준 main: `86b3bd85706e1b6ad151602c0a819380fc2978d2` (#2 CLOSED/completed 및 [Owner FINAL](https://github.com/planner77/bm_webeditor/issues/2#issuecomment-7293952152), [종료 receipt](https://github.com/planner77/bm_webeditor/issues/2#issuecomment-7293999421)). 실제 Codex 착수 시 최신 main/Issue/설계/원장과 source fingerprint 재확인.
- 계획 당시 상태: PLAN / REUSE_REVIEW 초안 반영, 실제 구현·실행 검사 미수행. 아래는 계획이며 PASS/제품 선정/배포/종료 승인이 아니다.
- 기준: [AGENTS](../../../AGENTS.md), [DESIGN](../../../DESIGN.md), [ADR-0001](../../architecture/ADR-0001-technology-and-oss.md), [CRITERIA v1/rev1](../../benchmark/CRITERIA.md), [#2 기술 검증](../../architecture/ISSUE_2_DEPENDENCY_VALIDATION.md), [#2 실패 원장](../../ISSUE_2_FAILURE_ANALYSIS.md), [Regression Index](../../REGRESSION_INDEX.md), [전체 실행 계획](PLAN.md).
- workflow_mode: LOCAL_ONLY; execution_mode: SINGLE 기본, 하위 agent 0(이번 설계). HIGH 위험; 독립 검토 필요 시 read-only reviewer를 최소 추가. 구현/검증/공통 경계 단일 writer, PR/CI/자동 종료 금지. 실제 token/elapsed/effort UNKNOWN(계측원 미노출).
- REUSE_DECISION/TEST_LIFECYCLE_REVIEW: 기준 tree에는 문서 및 LICENSE만 있고 제품 source/lockfile/runner/fixture/test 없음. D1~D10, 기존 UX/R/F/W 계약, #2 I2-P01~P05와 exact probe 근거 활용; 제품 lock/검사 PASS로 승계 금지. 실제 기존 코드/테스트/회귀가 추가됐는지 착수 시 재조회.
- #26 FortuneSheet FAIL, #27 Univer BLOCKED, #28 CKEditor GPL BLOCKED 및 OPEN 유지. 기본 설치/lock/import/bundle/실제 mount/평가/제공 금지. 후보별 편입/선정/배점/필수 gate 변경 없음.
- #3/#4 병행 가능. #4 wire/type/fixture/result 계약 먼저 합의, #3 root toolchain bootstrap. #3 root package/lock/config 단일 writer; #4 자신의 package manifest/contract/fixture만 writer, root workspace 등록/lock 재생성 요청은 #3에. 교차 의존 시 통합 exact source에서 양쪽 AC별 검증 후 정상 fast-forward; 미검증 source main 금지. #5 정식 runner, #6/#7 피드백, #8~#16 기능, #12 clipboard, #17 exchange, #21 XLSX 제품 기능 선점 금지.
- Issue 및 상세 설계/목업/검증 원본: [#3 본문](https://github.com/planner77/bm_webeditor/issues/3)의 Codex 구현 상세 설계 및 검증 계획 v1(3-P1~P6). 별도 설계 원본을 복제하지 않는다.
- 요구/AC: R07/R16/R17, DESIGN §3/5, 기존 AC 5개 유지. UI_POLICY_RESULT=적용(신규 Hub/DOC-A); 이전 UI 없음, Issue 논리 목업과 구현 후 실제 browser evidence 필요.

## 1. 범위와 파일 소유

- root toolchain/exact lock/config/scripts, apps/benchmark, apps/doc-tiptap, packages/ui, 해당 unit/e2e, README 실제 명령/로컬 경계/third-party notice·SBOM. #4 소유 packages/contracts·fixtures 변경 금지(협의).
- Hub 문서/시트/통합/결과 탐색, 4개 후보 registry·gate 사유/링크 및 접근 거부; DOC-A 실제 OSS 최소 mount/edit/dispose, 후보/모드/fixture별 초안, reset/restore/오류. 나머지 3후보는 엔진 없는 안내 shell, 모든 시트 통합 실행 금지. full editing/TOC/Excel/EXTENDED/실평가/Queue/DB/운영 배포는 후속 범위.
- 제안 포트·sessionStorage/동일 탭 로컬 이동·scope 제한 및 예정 스크립트는 Issue 본문 3-P2~P4. 실제 구현 시 검증/확정(기존 Owner 결정 범위 내), 바뀌면 근거와 영향 기록.

## 2. 검증 매핑 / 현재 미실행

| AC | 예정 증거 | 상태 |
| --- | --- | --- |
| 1 허용 lock/독립 실행/차단 후보 | I3-V01~V06, V08 | NOT TESTED |
| 2 Hub UI/keyboard/viewport·초안 분리 | I3-V05~V07 | NOT TESTED |
| 3 설치/실행/오프라인/보안 문서 | I3-V03/V04/V08/V09 | NOT TESTED |
| 4 lifecycle | I3-V09, actual main/Owner FINAL | PLAN |
| 5 Work Packet/원장/회귀/근거/비용 | I3-V09 및 각 실제 결과 | PLAN |

QUICK 변경 영향 / VERIFY·FULL I3-V01~09 및 관련 #4 영향. exact source/lock/fixture/env, 명령/exit/count/elapsed, PASS/FAIL/BLOCKED/NOT TESTED, UI 5 viewport 증거, raw logs ignored/private, 정제 artifact/hash 연결. 최초 실패/미실행을 실제 Codex 수행 시 docs/ISSUE_3_FAILURE_ANALYSIS.md에 append하고 Regression Index 연결. 기존 I2-P01/P02/P05를 재확인한다. 신규 제품 lock·npm/browser·실제 Excel 검사 없음; 실환경 제품 평가는 후속. GHCR/운영 배포 N/A(미승인). 현재 목표는 구현·로컬 검증 및 승인된 일반 main 반영 준비이며 Owner FINAL 별도. 계획 단계는 이슈를 닫지 않는다.

## 3. 통합 실행 기록

- 착수 기준 main은 `27d566175c199b8e7eb5522d7caefee056682deb`다. #2 CLOSED/completed 및 #26~#28 OPEN을 확인했다.
- workflow_mode=LOCAL_ONLY, execution_mode=SINGLE, HIGH. 공통 root 설정/lock 단일 writer. #4가 핵심 계약을 먼저 정의하고 #3에서 소비했다. agent 위임 0. 실제 token/active effort는 UNKNOWN.
- REUSE_DECISION과 TEST_LIFECYCLE_REVIEW는 D1~D10, UX/R/F/W 및 #2 검증의 원장·타르볼 검사 방식을 재사용했다. 기존 테스트 파일은 없었다. 합성 fixture, 계약 회귀 및 실제 브라우저를 초기 구현에 추가했다.
- 통합 [검증 결과](../../architecture/FOUNDATION_VERIFICATION.md), [#3 원장](../../ISSUE_3_FAILURE_ANALYSIS.md) 및 [회귀 Index](../../REGRESSION_INDEX.md).
- DOCUMENTATION_SYNC에서는 README 실행·폐쇄망, DESIGN 실제 경로, PLAN, CRITERIA 고정 단위를 갱신했다. AGENTS는 실행 정책 변경 사항이 없어 현행 규칙을 적용했다.
- 승인 종료점은 로컬 전체 검사 뒤 일반 fast-forward main 반영과 Owner FINAL 요청이다. PR/Actions/GHCR/운영 배포는 적용 범위 밖이며 수동 종료에는 Owner 수용이 필요하다.

### 로컬 검증 및 수용

- **LOCAL_IMPLEMENTED / LOCAL_VERIFIED / DOCUMENTATION_SYNC**. I3-V01~09의 Foundation/Linux 적용 범위는 [최종 증거](../../architecture/FOUNDATION_VERIFICATION.md)를 따른다. 실제 chromium dev/production 각 6/6, layer별 전체 unit 42/42, strict/offline 설치와 build 2개, audit 2개 exit 0, 차단 모듈 음성 10/10.
- AC1~3의 root exact lock, 최소 실제 mount/dispose, blocked 안내, UI/keyboard/storage와 README 실행 경계를 검사했다. AC4의 Owner 수용과 종료는 대기 중이다. AC5의 Work Packet/원장/회귀를 통합 source 및 evidence에 연결했다.
- UI_POLICY_RESULT 적용. [목업 구현·UX-01~09·실제 증거](../../architecture/FOUNDATION_VERIFICATION.md#ui와-적용-범위). synthetic Chromium 조합 및 cache lifecycle을 실제 Windows 장비 검증과 별개로 기록한다.
- #26~#28 편입 조건은 기존 상태 유지. 실제 Windows/Excel와 제품 평가·성능은 NOT TESTED. Owner FINAL 대기.

## 4. OWNER_FINAL — 최종 수용 및 수동 종료 승인 (2026-12-01)

- 최신 상태: **OWNER_FINAL 수용 / 수동 completed 종료 승인**. [Issue #3](https://github.com/planner77/bm_webeditor/issues/3)의 실제 상태가 원본이다. 위 PLAN/대기 기록은 이전 이력이다.
- [Owner 수용 기록](https://github.com/planner77/bm_webeditor/issues/3#issuecomment-7298570062) 및 [#3 Owner FINAL](https://github.com/planner77/bm_webeditor/issues/3#issuecomment-7298570062), [#4 Owner FINAL](https://github.com/planner77/bm_webeditor/issues/4#issuecomment-7298570696). 원격 main `b6013549caf10447353dc61975e0d9eebedd729d`와 실행 source `8ca7e2486ce6dca30d576ddec8e85faeb00fba23` 비교 ahead 1/behind 0, 차이는 Markdown 6개만. 기존 lock/제품 source/fixture/criteria 변경 없음. 보호 false, rulesets 0, Actions Run 0, push 권한 true. #2 CLOSED, #3/#4 및 #26~#28 OPEN인 상태에서 승인 확인.
- I3-V01~09 Foundation/Linux 9/9 PASS; 개발/production Chromium 각 6/6, clean offline 설치, 실제 DOC-A 최소 mount/dispose, audit 0, 차단 후보 제외/UX/egress 증거. [검증 보고서](../../architecture/FOUNDATION_VERIFICATION.md)와 각 실패 원장/회귀 Index의 기존 증거를 보존한다. AC1~3/5의 실제 근거 및 AC4의 Owner FINAL 충족. 문서 상태 동기화와 main exact SHA 확인 후 수동 종료한다.
- 이번 작업은 SCOPED 문서/원격 정합성 재검산 및 종료다. 로컬 npm/browser/실제 Excel을 새로 실행하지 않으며 기존 실행 결과와 이번 확인을 구분한다. SINGLE, 위임 0, token/elapsed/effort UNKNOWN. 관리자 Actions 설정 직접 조회 제한은 기존 Owner 확인과 현재 관측에 근거. GHCR/운영 배포 N/A(미승인).
- #26 security FAIL·실행 BLOCKED, #27/#28 BLOCKED 및 OPEN/편입 필수 AC 유지. Windows Excel/OS IME/후보 제품 기능·성능 NOT TESTED(후속 범위). 제품 점수·순위·최종 선정 및 배포를 승인한 것이 아니다. #5는 두 이슈의 실제 CLOSED 확인 후 진행. 최종 원격 commit/close receipt는 해당 Issue에 기록한다.
