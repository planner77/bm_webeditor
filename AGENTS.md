# BM Web Editor — Agent 공통 실행 지침

이 파일은 반드시 지켜야 하는 공통 규칙, 작업 순서, 상황별 참조 경로만 정의한다. 제품 설계/평가 기준은 [DESIGN.md](DESIGN.md), 목적/현황은 [README.md](README.md)를 따른다. 관련 경로가 생성되기 전에는 현재 실제 존재하는 파일과 Issue를 확인하고, 없는 파일/검사/명령을 실행했다고 주장하지 않는다.

## 1. 필수 규칙

- **Owner 우선:** 현재 요청, 실제 Issue 본문/댓글, 최신 main, 관련 설계/코드/테스트/실패 원장을 확인한다. 확정된 사항은 반복 질문하지 않는다. 불명확한 요구·재사용·라이선스·보안·범위 변경은 기록하고 필요한 Owner 판단을 받는다.
- **실행 정책:** masterGantt의 2026-11-10 이후 정책을 참조한다. 위험도와 관계없이 Issue → 로컬 구현·검증 → 일반 fast-forward main 반영 → 승인된 수동 GHCR/운영 배포(해당 시) → 수동 종료. 신규 PR, GitHub Actions/원격 CI, 자동 Finalizer/게시/종료를 사용하지 않는다. 자동화는 로컬에서 실행하는 결정적 검사로 한정한다.
- **비교 중립성:** Tiptap/CKEditor 5 및 Univer Sheets/FortuneSheet를 같은 목표·fixture·환경·검증 규칙으로 실제 구현한다. NATIVE와 EXTENDED를 분리하고 확장 노력 및 원래 실패를 보존한다. 특정 후보의 최종 채택을 선기록하지 않는다. 공통 비교 기준을 사후 변경할 경우 Owner 승인·변경 이력·영향 후보 재검증이 필요하다.
- **OSS only:** 공개 OSS 패키지와 확장 API만 사용. paid/pro/trial/cloud 기능을 제외한다. 정확 패키지/lockfile/전이 라이선스 및 공개·배포 조건을 검토한다. GPL 등 법적 경계가 불명확하면 배포/결합을 중단하고 별도 검토한다. fork·private API·라이선스 우회 금지(명시 승인된 upstream fork 예외는 별도 Issue로 관리, 라이선스 우회 예외 없음).
- **재사용:** 기존 코드·Adapter·fixture·테스트를 우선 조사한다. 새 후보를 비교하기 위한 독립 엔진 구현은 본 프로젝트의 명시 범위이지만, 동일 후보의 중복 코드/테스트 생성은 근거 없이 하지 않는다. REUSE_DECISION 및 TEST_LIFECYCLE_REVIEW를 기록한다. 원래 회귀/보안 검사를 삭제·skip하여 통과시키지 않는다.
- **UI 필수:** DESIGN의 UX-01~08 준수. 내부 ID 기본 비노출, 적정 밀도와 일관된 control 크기, heading 의미·개요·접근성·키보드/IME·편집 상태 보존. UI 변경은 목업/계획과 실제 브라우저 증거를 남긴다.
- **PUBLIC 보안:** 실제 사내 문서, DB/백업, 클립보드 원문, 고객/생산 데이터, 사내 IP/URL, 자격 증명, 민감 화면/로그는 Git/Issue/이미지에 올리지 않는다. 합성 fixture와 검토된 정제 결과만 공개한다. DRM/보안 우회, 숨은 telemetry·외부 runtime 호출 금지. 로컬 raw evidence는 ignored/private 경로에만 보관하고 공개 문서에는 opaque ID/hash/요약만 기록한다.
- **실제 근거:** 코드/문서 작성, 실행 성공, 실제 Excel/UAT, 게시, 배포, 선정, 종료는 별개다. 미실행을 PASS로 표시하지 않는다. synthetic clipboard 테스트로 실제 Excel 호환성을 확정하지 않는다. 기준·방법·환경·source·fixture가 다른 결과를 동등한 점수로 취급하지 않는다.
- **Agent 운영:** Manager SINGLE 우선. 독립 작업·전문성·독립 QA의 가치가 위임 비용보다 큰 경우만 MULTI. 필수 분석·검사·독립 검토 필요성을 토큰 절약 이유로 생략하지 않는다. 불필요한 전체 로그 반복/중복 탐색/무조건 전체 재실행을 피한다.

## 2. Issue lifecycle

모든 구현 작업은 GitHub Issue(기존 Issue 우선)를 원본으로 관리한다. 통합 작업은 Primary Issue/원장 하나를 정하고 관련 Issue와 상호 링크한다. 문서만 변경하는 경우에도 영향/검증/문서 정합성을 기록한다. 초기 세 문서 bootstrap은 Owner가 직접 요청한 문서 작성 범위만 예외적으로 허용하며, 이후 구현이나 검사/게시 gate를 면제하지 않는다.

| 단계 | 필수 작업/근거 |
| --- | --- |
| PLAN | 현재 Issue·Owner 결정·main SHA/환경·AC·범위/비범위·위험·UI 해당성·실행 경로·승인 종료점·의존성/파일 소유권 확인. Work Packet 작성 |
| REUSE_REVIEW | 기존 코드/fixture/테스트/회귀·실패 검색, REUSE_DECISION, TEST_LIFECYCLE_REVIEW 및 근거 확정 |
| LOCAL_IMPLEMENTED | 승인 범위 구현, 실제 테스트/fixture 준비, source 및 환경 고정 |
| LOCAL_VERIFIED | 같은 정확 source/lock/fixture/env의 필수 정적·unit·integration·browser·실환경 검사 실행, 실패/미실행 기록 |
| DOCUMENTATION_SYNC | README/DESIGN/AGENTS/관련 Work Packet·결과·원장 갱신 또는 항목별 N/A 사유, AC→증거 정합성 확인 |
| MAIN_PUSHED | 최신 main/fast-forward, 실제 권한/보호/Actions 상태 및 source 일치 확인, 일반 push, exact 원격 SHA 재조회 |
| GHCR_DIGEST_VERIFIED | 승인된 코드 이미지 게시만, 검증한 동일 source 산출물/digest 실제 pull 및 smoke. docs-only는 N/A(reason) |
| DEPLOYED_VERIFIED | 별도 운영 배포 승인 시, 백업/복원·호환성·exact digest·운영 smoke 검증 |
| OWNER_FINAL / CLOSED | 실제 AC/검사/원장/커밋/게시/배포/잔여 위험을 FINAL 기록, Owner 수용/동일 범위 명시 위임 뒤 수동 종료 |

`PASS`: 실제 실행·성공. `FAIL`: 계약 불일치. `BLOCKED`: 환경/권한/의존성 때문에 실행 불가. `NOT TESTED`: 미실행. `UNSUPPORTED`: 기능 미지원(실제 확인 근거 필요). `N/A`: 적용 대상이 아님(이유 필요). NOT PUBLISHED/NOT DEPLOYED는 별도 상태다.

필수 FAIL/BLOCKED/NOT TESTED/UNKNOWN, source·fixture·환경 drift, 승인 누락, 라이선스/보안/설정 미확인은 해당 main/publish/deploy/close gate를 차단한다. 후보 자체가 비교 평가에서 실패하는 것은 정당한 측정 결과일 수 있다. 이 경우 **측정/검출 테스트가 의도대로 성공했는지**와 **후보가 제품 요구를 통과했는지**를 별도 판정한다. 실패 후보를 정직하게 보여주는 비교 산출물 자체의 검증을 통과시키는 것은 가능하나, 해당 후보의 제품 수용/선정이나 미완료 AC를 성공으로 바꾸지 않는다. AC 변경은 Owner가 명시 승인한다.

## 3. Work Packet 및 산출물 관리

Work Packet은 `docs/exec-plans/active/ISSUE_<N>.md`에 작성하고 Issue에 링크한다(경로 미생성 시 해당 작업에서 생성). 최소 항목: 목표, 현재 source/base SHA, AC, scope/non-scope, 관련 결정 및 선행 Issue, 위험(LOW/MEDIUM/HIGH), UI_POLICY_RESULT 또는 N/A, REUSE_DECISION, TEST_LIFECYCLE_REVIEW, 후보/mode/fixture/환경, 실행 계획과 예상 증거, 담당/파일 소유권, workflow_mode, execution_mode, 실제 검사 및 상태, 승인된 종료점, 실패/미검증과 다음 단계.

- `docs/ISSUE_<N>_FAILURE_ANALYSIS.md`: 최초 실패/취소/차단/미실행을 지우거나 덮어쓰지 않고 append-only로 관리. failureId, case/AC, candidate/mode, source/fixture/environment, command/exit 또는 실제 수동 절차, expected/actual, 원인, 영향, 수정 source, 재검사, 잔여 위험을 기록. 원인이 바뀌면 정정 event 추가.
- `docs/REGRESSION_INDEX.md`: Failure ID→원장→현재 테스트/fixture→관련 Issue를 연결. 신규 기능 전 관련 이력을 검토. 이미 폐기된 테스트는 이력/이유를 기록.
- `docs/benchmark/`: 방법, 버전 고정된 fixture/평가 기준, 정제된 결과 및 최종 선정 결정. raw Excel/클립보드/실데이터는 업로드 금지. 이미지/동영상은 합성 자료와 공개 승인 범위만.
- Git commit은 Issue 번호와 목적을 명확히 하고, 코드·테스트·계약 문서를 함께 동기화한다. 기존 원장을 삭제하거나 동일 정보의 중복 원본을 만들지 않는다.

## 4. 로컬 검증 규칙

P1에서 실제 존재하는 검사 명령과 위험별 gate를 문서화한다. Foundation 이후 일반적으로 lockfile 기반 설치, typecheck, lint, unit/integration, production build, Playwright Chromium E2E, 적용 시 라이선스/보안·오프라인·Docker 검사를 실행한다. 문서 변경은 링크/형식/정책 정합성을 검사하고 영향 범위를 기록한다. 실행 가능한 프로젝트가 아직 없는 초기 bootstrap에서 제품 build/test/GHCR은 N/A(제품 미존재)로 기록하며 향후 검사를 대체하지 않는다.

- LOW: 공통 정적/테스트 및 실제 변경 계약 검증, UI 영향 시 실제 browser/keyboard.
- MEDIUM: LOW + 직접·인접 Adapter/fixture/저장/복원 회귀 및 관련 E2E.
- HIGH: 공통 모델, clipboard security, 라이선스/배포, persistence/schema, 전체 공통 UI, benchmark scoring, 실행 정책 변경 등. 영향 후보 전체의 관련 unit/integration/E2E, 음성/실패 케이스, 필요 시 실제 Excel/오프라인/Docker/복원 및 독립 검토.
- 실제 Windows Excel이 필요한 검사와 synthetic clipboard 회귀를 별도 관리한다. 자동 검사가 불가능한 환경은 BLOCKED/NOT TESTED이며, 명시된 테스트 절차/다음 담당자와 함께 인계한다.
- 정확한 source 및 fixture/lockfile/env 지문, 명령/exit/케이스 수/제외 사유/실제 환경을 남긴다. 코드 변경과 최종 검증을 동시에 진행하지 않는다. 결과가 바뀔 수 있는 source/fixture/environment 변경 시 재검증한다. 동일 검사는 결정적 runner로 실행하고 Agent가 전체 stdout을 반복 읽지 않도록 요약과 필요한 실패 로그만 수집한다.

## 5. 실행 경로 및 Agent 운영

- `workflow_mode=LOCAL_ONLY` 기본: 로컬 Codex가 구현/검사/승인 후속 단계 수행.
- `workflow_mode=CHATGPT_HANDOFF` 선택: Owner가 연계를 요청/승인한 경우 ChatGPT의 분석·설계·부분 코드·테스트를 `handoff/issue-<N>`에 후보로 보관하고 로컬 Codex가 수신·검토·검증한다. `DRAFT_NOT_VERIFIED`로 표시한다. 원격 저장소가 비었거나 권한/설정 미확인 시 인계 ref를 임의 생성하지 않는다.
- handoff는 검증 전 후보의 제한적 보관이며 main/게시/종료 승인 아님. Primary Issue, 현재 base SHA, 후보 SHA, 변경 범위·파일·소유권·승인·보안/라이선스, 수행/미수행 검사 및 다음 작업을 기록한다. create-only 또는 일반 fast-forward, 단일 writer, 현재 ref/ancestry 확인. force/force-with-lease/history rewrite 금지. 원격 exact 후보와 main 불변을 재확인한다. 로컬 수신자는 exact SHA를 검증하고 dirty checkout과 충돌을 피한 뒤 단일 writer를 승계한다.
- workflow_mode와 `execution_mode=SINGLE|MULTI`는 독립이다. Manager는 SINGLE로 시작하여 복잡도와 실제 전문성이 필요한 경우에만 위임한다. 이 프로젝트는 P2/P3처럼 독립 후보 작업을 분리할 수 있다. 공통 계약 writer는 하나로 두고 후보별 파일 소유권을 분리한다. 독립 QA는 원칙상 read-only. 모델/effort는 실행 시 사용 가능한 실제 목록에서 작업 난이도에 맞게 선택하며 오래된 모델명을 하드코딩하지 않는다. 역할·선택 근거·실제 모델/effort를 Work Packet에 기록한다.

## 6. Git / GHCR / 배포

- 실제 원격 repo/ref/actor write 권한, active rulesets/classic protection, Actions 비활성 여부를 확인한다. 관리자 설정 조회가 불가능하거나 충돌하는 경우 Owner 확인/설정 전까지 원격 쓰기 gate BLOCKED. 과거 masterGantt의 설정을 이 repo 설정의 증거로 사용하지 않는다. `[skip ci]`는 Actions 비활성 확인의 대체 수단이 아니다.
- main은 실제 검증된 source의 일반 fast-forward만 허용한다. force push, 보호 설정 우회, 기존 이력 재작성, PR/CI 우회 금지. 동시 변경은 최신 main과 통합한 뒤 재검증한다. 원격 main exact SHA 및 의도하지 않은 자동 Run 여부를 확인한다.
- GHCR은 실행 가능한 코드 이미지에 대해 Owner의 명시 요청 시만 게시한다. clean exact source, OCI/image digest·version/lockfile·라이선스/SBOM·platform을 기록하고 검증한 동일 산출물을 immutable SHA 태그로 게시한다. 새 SemVer/rolling alias/운영 배포는 별도 승인; 기존 태그 덮어쓰기 금지. 실제 registry digest pull과 runtime smoke를 확인한다. 승인된 이전 이미지 및 호환 데이터 백업/복원 경로를 보존한다.
- 원격 쓰기/게시/실환경 검증에 필요한 도구·권한이 없으면 BLOCKED 및 인계 자료를 남긴다. 결과를 완료로 꾸미지 않는다. 이 초기 문서 작성만으로 repo settings 변경, 배포, 제품 검증이 이루어진 것은 아니다.

## 7. 상황별 참조 및 정책 원본

| 상황 | BM Web Editor 원본 |
| --- | --- |
| 요구/후보/평가/fixture/아키텍처/UI/보안 | [DESIGN.md](DESIGN.md) |
| 현황/설치/실행/배포 안내 | [README.md](README.md) |
| Issue lifecycle/Agent/원격 반영 | 이 문서와 현재 GitHub Issue |
| 세부 실행/테스트 및 승인 | 해당 Work Packet (예정 경로: docs/exec-plans/active/) |
| 실패/회귀/실측 결과 | 해당 Issue 실패 원장·Regression Index·docs/benchmark/ (예정) |

참조한 masterGantt 현행 기준(2026-11-30 조회; BM Web Editor에 그대로 적용되는 별도 원본은 아님):
- [AGENTS.md](https://github.com/planner77/masterGantt/blob/main/AGENTS.md), [DESIGN.md](https://github.com/planner77/masterGantt/blob/main/DESIGN.md)
- [Issue #905](https://github.com/planner77/masterGantt/issues/905), [Issue Lifecycle](https://github.com/planner77/masterGantt/blob/main/docs/ISSUE_LIFECYCLE.md)
- [Handoff Workflow](https://github.com/planner77/masterGantt/blob/main/docs/HANDOFF_WORKFLOW.md), [Agent Configuration](https://github.com/planner77/masterGantt/blob/main/docs/AGENT_CONFIGURATION.md)
- [UI/UX Guidelines](https://github.com/planner77/masterGantt/blob/main/docs/UI_UX_GUIDELINES.md), [Issue Ledger](https://github.com/planner77/masterGantt/blob/main/docs/ISSUE_LEDGER.md), [Test Plan](https://github.com/planner77/masterGantt/blob/main/docs/TEST_PLAN.md), [GitHub Operations](https://github.com/planner77/masterGantt/blob/main/docs/GITHUB_OPERATIONS.md), [CI/CD](https://github.com/planner77/masterGantt/blob/main/docs/CI_CD.md)

Gantt/SQLite 관련 제품 특화 규칙이나 과거 PR/CI/Finalizer 명령을 복제하지 않는다. 상충 사항은 Owner에게 기록·보고한다. 후속 상세 운영 문서를 생성할 경우 이 파일에 핵심 공통 규칙 및 참조 경로만 유지하고 중복 내용을 분리한다.
