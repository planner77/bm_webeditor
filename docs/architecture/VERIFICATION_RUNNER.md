# Issue #5 — 로컬 검증 Runner 상세 설계 v1

[Issue #5](https://github.com/planner77/bm_webeditor/issues/5) · [Work Packet](../exec-plans/active/ISSUE_5.md) · [실행 명령](../../README.md#43-issue-기반-검증-runner) · [실패 원장](../ISSUE_5_FAILURE_ANALYSIS.md). #3/#4 CLOSED/completed와 #26~#28의 OPEN 및 편입 Gate를 적용한다.

## 구현된 CLI 및 증거 계약

- [등록 명령 및 회귀 매핑](../../scripts/verify/registry.mjs)과 [필수 case 목록](../../scripts/verify/cases.json)을 실제 Vitest runtime discovery, Playwright list 및 JSON 실행 결과와 비교한다. 다른 Issue의 acceptance 근거는 별도 obligation을 등록해야 exact gate를 만족한다.
- 연결·격리는 Runner가 함께 구성한다. `--phase`는 계획 열람에 적용한다. 격리 task는 독립된 user/network/PID 네임스페이스와 별도 `/proc`에서 실행하며 IPv4/IPv6 loopback 및 default route 부재를 실행별로 확인한다. 고정 Chromium 포트와 검사 순서, 기존 dev/preview 환경 및 NetLog 검사기를 유지한다.
- 캐시는 source·계획·환경·설치본·명령·선행 증거가 일치하는 완료 영수증으로 제한한다. warm 영수증 조회 시 원본 증거도 검증한다. 편입 확인, 양쪽 설치, audit, 라이선스 inventory, 빌드, Chromium, NetLog는 새로 실행한다. `--resume`에서 원본이 유실됐거나 조건이 맞지 않으면 차단한다.
- 동일 checkout 실행은 OS 파일 잠금으로 직렬화한다. 체크아웃의 기존 node_modules와 output은 사용하지 않는다. 연결 phase에만 정책상 허용된 레지스트리·GitHub 접근을 수행한다. 제품 subprocess에는 별도 HOME을 주고 사용자 npm 자격 증명과 환경 설정을 제외한다.
- `--baseline`은 같은 명령·검증 정책으로 캐시 없이 실행하고 각 명령의 실제 출력과 종료 상태를 비공개 transcript에 모은다. 기본 출력은 구조화 요약이다. `--summary`는 증거를 검증한 뒤 요약을 읽고, `--failure`는 서명과 byte offset으로 정제된 실패 발췌를 읽는다. 원문은 `.local/verify`에 보관한다.

#5 Runner Foundation은 [실제 검증](VERIFICATION_RUNNER_VALIDATION.md) 및 [Owner FINAL](https://github.com/planner77/bm_webeditor/issues/5#issuecomment-7303310411)로 수용했다(2026-12-01). 후속 Issue의 고유 AC 등록·exact 증거, 편입 Gate와 실제 실환경 검증은 유지한다. 아래 §1~10은 [e9d5514의 설계](https://github.com/planner77/bm_webeditor/blob/e9d551426f0dcdccf068f11c629e4b2169915842/docs/architecture/VERIFICATION_RUNNER.md)를 보존한다. 적용 CLI와 실제 증거는 위 계약 및 Work Packet을 따른다.

## 1. 결정 / 범위 및 성공 기준

Runner를 로컬 개발 도구로 구축한다. 테스트 프로세스와 결과 파싱/집계/지문 계산/로그 저장/회귀 조회/문서 검산에는 LLM을 호출하지 않는다. 기존 테스트가 제품 품질의 원본이고 Runner는 실행·증거·정책 계층이다. LLM은 영향/위험 판단의 예외, 실패 원인 분석, 구현과 최종 검토만 담당한다. 독립 검토가 필요하면 AGENTS의 read-only 검토를 확보한다.

| 대안 | 판단 |
| --- | --- |
| Node ESM CLI + 기존 npm/Vitest/Playwright + Git + 필요 시 Python/격리 도구 | 채택 기본안. 현재 Node 24.22.3/npm 11.19.1, JS/TS stack 재사용, 설치 부담 최소 |
| 새 task orchestrator/DB/웹 Dashboard/LLM 기반 테스트 분류 | 초기 범위 제외. 추가 의존성/라이선스/운영 비용, 판단 재현성 저하 위험 |
| 단순 shell 명령 묶음 | 기존 명령 재사용은 하되 단독 채택하지 않음. 누락/구조화 결과/지문/재사용/자원 격리 검증 부족 |

제품 UI, 편집 엔진 기능, 실제 Excel/OS IME 자동화, 공통 scoring 변경, #6/#7 feedback Queue/등록, 원격 CI·GHCR/운영 배포·자동 Issue 종료는 범위 외. UI_POLICY_RESULT=N/A. #5가 #3/#4 검증을 소비해 재현하며 테스트 기준을 삭제/완화하지 않는다. Foundation PASS와 제품 PASS, 실제 Gate 판정을 분리한다.

성공 기준은 필수 검사 집합의 누락/skip/오판 0, 원문 무결성 확인, 동일 정확 증거의 선택적 재사용 및 무효화 재현, 네 후보 영향의 논리 확장, 실제 검증 source에서 기존 테스트 및 신규 Runner 검증 통과, 동일 범위 비교에서 실제 실행/재사용/시간/원문 대비 요약량 기록이다. 토큰 사용량은 측정 가능할 때만 기록하고 절감률을 보장하지 않는다.

## 2. 현재 코드·테스트 재사용 지도 (REUSE_REVIEW)

기준 tree: [package.json](../../package.json), [Vitest config](../../vitest.config.ts), [Playwright config](../../playwright.config.mjs), [ignore](../../.gitignore). #3/#4 통합 실제 검증 source `8ca7e2486ce6dca30d576ddec8e85faeb00fba23`에서 unit 42(계약 31 + fixture 11), Chromium 6(개발/production 각각 6), 보안 권고 0, 135개 exact tarball/라이선스를 확인했다. 현재 test discovery의 비교 기준으로 사용하되 신규 테스트 추가 후 실제 목록을 다시 검산한다. 과거 PASS를 #5의 새 source/cache PASS로 생성하지 않는다.

| 논리 suite ID | 기존 실제 명령/경로 | 재사용/필수 경계 |
| --- | --- | --- |
| install.strict, deps.graph | npm ci --strict-peer-deps --engine-strict; npm ls --all | clean exact 환경 및 lock 불변, lifecycle/선택 OS 항목 확인 |
| static.lint, static.types | npm run lint; npm run typecheck | 실제 source/manifest/installed graph 검사와 strict TS. [검사기](../../scripts/check-foundation.mjs) 재사용 |
| unit.contracts | npm run test:contracts; [adapters](../../tests/unit/contracts/adapters.test.ts), [data](../../tests/unit/contracts/data.test.ts), [results](../../tests/unit/contracts/results.test.ts) | 계약·topology·schema·scoring·admission, 31개 기준 |
| unit.fixtures | npm run test:fixtures; [oracles](../../tests/unit/fixtures/oracles.test.ts) | 독립 oracle, 11개 기준 |
| unit.verify | #5 신규 Runner 테스트(예정) | 기존 Vitest 포함 규칙 tests/unit/**/*.test.ts를 우선 활용 |
| fixtures.integrity | npm run fixtures:validate; [fixtures](../../scripts/fixtures.mjs), [XLSX 검사](../../scripts/fixture-workbook.py) | F01~F12, byte hash/생성기/PNG CRC/합성 XLSX; --write 금지, 결과/기준 원본 불변 |
| build.hub, build.doc-a | npm run build:hub; npm run build:doc-a | 실제 독립 build, module-graph/NOTICE와 artifact hash |
| admission.source, admission.bundle | lint의 source graph; npm run verify:admission | source/full check 관계를 명시, 동일 실행이 두 obligation을 충족하면 근거를 연결. [admission 경계](../../scripts/admission-boundary.mjs) 및 [UI registry](../../packages/ui/src/admission.ts) 보존; bundle 검사 전 build |
| security.audit.all, security.audit.prod | npm audit --json --audit-level=low; npm audit --omit=dev --json --audit-level=low | 승인된 연결 단계에서 두 범위 실제 확인, advisory/통신 오류 구분, 새 감사 시점 기록 |
| license.sbom.all, license.sbom.prod, license.inventory | npm sbom --sbom-format cyclonedx; npm sbom --omit=dev --sbom-format cyclonedx; node scripts/inspect-foundation-licenses.mjs <private-output-dir> | [라이선스 검사기](../../scripts/inspect-foundation-licenses.mjs) 및 [NOTICE](../../THIRD_PARTY_NOTICES.txt) 비교, SRI/전체 정확 tarball/선택 OS·출처/미확정 판정. 기존 npm 내 pacote/tar 사용 경계 검증 |
| offline.install, offline.build | 승인 cache/브라우저로 실제 loopback 전용 Linux namespace, npm ci --offline --strict-peer-deps --engine-strict --no-audit; 두 build | connected 설치/감사와 별도 phase; IPv4/IPv6 route·interface 증거, 단순 --offline/intercept 대체 금지 |
| e2e.preview, e2e.dev | npm run test:e2e; BM_E2E_DEV=1 npm run test:e2e | [foundation.spec.ts](../../tests/e2e/foundation.spec.ts) 실제 Chromium, 현재 6개씩; production은 build 이후, dev 별도 모드, 같은 환경/ports 격리 |
| egress.preview, egress.dev | node scripts/check-runtime-netlog.mjs output/playwright/net-preview.json 4173; node scripts/check-runtime-netlog.mjs output/playwright/net-dev.json 5173 | [NetLog 검사](../../scripts/check-runtime-netlog.mjs), 같은 실행의 raw NetLog·실제 격리 필요. 기존 no-route/payload 0인 정확한 Chromium probe 예외만 인정 |
| docs.integrity, evidence.ignore, regression.mapping | 기존 Markdown/경로/원장, git diff --check 및 git check-ignore | #5 정식 검사로 구현, 기존 정제 결과/원장 보존. CRLF fixture 및 경로별 ignore 검증 |
| manual.windows-excel, manual.os-ime, product.performance, candidate gate | [수동 절차](../../tests/manual/windows-excel.md), 관련 Issue/AC | 현재 실제 미측정·차단. 적용 Issue에서 필수면 실제 증거 없이 종료 금지. 자동 test PASS 생성 금지 |

단위 전체 명령 npm run test:unit은 현재 두 하위 suite를 포함한다. 최종 단계에서 전체 1회 실행의 구조화된 case 집합을 unit.contracts/fixtures/verify로 분류하거나 상호 배타 필터로 각 1회 실행한다. 둘 모두를 반복 실행해 숫자를 부풀리지 않는다. 현재 별도 tests/integration 또는 npm run test:integration은 없다. 계약 harness와 실제 E2E의 통합 검증을 layer별로 표시하고 이를 별도 제품 Integration PASS로 위조하지 않는다. 실제 Integration suite가 추가되면 discovery/registry에 등록하여 해당 AC 필수 집합으로 실행한다. lint의 admission source 확인과 bundle 확인은 각각의 출력/obligation 근거를 보존한다.

## 3. 구조 / 파일 소유권

```mermaid
flowchart TD
  A["CLI / Issue AC + 기준 ref"] --> B["Source·환경·admission 사전검사"]
  B --> C["Discovery / 영향 그래프 / 필수 계획"]
  C --> D["QUICK · VERIFY · FULL / scope 결정"]
  D --> E["Evidence Store 동일성 검증"]
  E --> F["DAG Scheduler / 연결·격리·수동 phase"]
  F --> G["기존 npm · Vitest · Playwright · 검사기"]
  G --> H["Reporter / exit·count·case 정합성"]
  H --> I["raw 로그 / hash / append-only event"]
  I --> J["Coverage 및 gate 판정"]
  J --> K["작은 summary / 실패 발췌"]
  J --> L["Work Packet / 원장·회귀 링크 제안"]
```

| 예정 모듈 | 책임 |
| --- | --- |
| scripts/verify/cli.mjs | CLI/인자·profile/schema 검증, plan/run/summary/receipt, exit 계약 |
| scripts/verify/registry.mjs 또는 JSON + validator | 고정 suite ID/command argv/cwd/env allowlist/phase/dependencies/expected cases/AC·failureId/timeout/resource/candidate/mode 적용 규칙 |
| scripts/verify/discover.mjs, impact.mjs | 실제 test list 및 mapping/diff/rename/unknown, dependency/소비자 확장, 필수 집합 |
| scripts/verify/fingerprint.mjs | 정확 working tree/lock/fixture/criteria/install/env/command/run plan 지문, drift |
| scripts/verify/scheduler.mjs, reporters.mjs | DAG, spawn, timeout/cancel/port/profile/phase 분리, machine 결과 검증 |
| scripts/verify/evidence.mjs, summary.mjs | private 저장·hash/atomic publication/reuse, 구조화 요약·raw offset·redaction |
| scripts/verify/regression.mjs | append-only event, regression registry/Markdown/Work Packet 제안 검산 |
| tests/unit/verify* 및 필요한 격리 process fixture | 새 Runner 자체 test. 실제 엔진/제품 기능 검사와 구분 |
| docs/exec-plans/templates* (필요 시) | Work Packet·정제 원장/회귀/수동 증거 template |

Node 내장 child_process/fs/path/crypto/os/perf_hooks/assert 등과 기존 의존성만 사용하는 기본안. root package.json의 새 script 별칭과 필요한 설정은 #5 단일 writer, 승인 의존성/lock 변경을 불필요하게 만들지 않는다. Runner는 앱/runtime dependency 아님. 기존 scripts 및 tests 수정은 재사용·정확한 reporter/격리·필수 결함 개선이 필요한 범위만, 검증 전후 coverage/evidence를 남긴다. source/fixture/criteria/후보 admission registry 의미 변경은 기본 범위 외. #6 UI/feedback 구현·실제 후보 기능을 선점하지 않는다.

## 4. CLI와 판정 계약 (예정)

root의 기존 스크립트는 유지한다. 새 별칭 예시 npm run verify -- --mode QUICK --issue 5 --base <sha>; VERIFY/FULL도 같은 entry를 사용한다. 구현 시 실제 명령과 --help를 README에 기재한다.

- --mode QUICK|VERIFY|FULL, --issue N, --base exact sha(착수 기준/merge-base 검증), --profile foundation-linux, --phase connected|offline|local|manual의 고정 enum 또는 동등 명시 계약. --plan/--list는 실행 계획/필수 집합만 표시하며 PASS 아님. --no-reuse는 cache 재사용 비활성, 새 실행 강제. --resume <runId>는 정확 phase/evidence 검증 후 누락 검사만; 서로 다른 run을 무조건 합치지 않는다. --summary <runId>, --failure <signature 또는 caseId> 및 --offset/--limit은 안전한 요약/발췌 조회. 실패 대상 재현은 QUICK의 등록된 suite/case만, VERIFY/FULL에서는 필수 집합 축소 필터 금지. argv를 셸 문자열로 합성하거나 외부 입력으로 임의 명령/경로를 실행하지 않는다.
- mode는 검증 범위, NATIVE/EXTENDED는 제품 모드, execution_mode=SINGLE/MULTI는 Agent 위임 구조로 별도. QUICK 결과 SCOPED이며 main/close gate 증거 단독 충족 불가. VERIFY/FULL의 현재 scope/phase와 required set이 모두 충족될 때만 EXACT evidence eligible. 실제 적용 Issue의 필요한 수동·연결/격리/제품 검사가 없으면 최종 gate BLOCKED. 계획의 scope가 바뀌면 원인·새 계획·승인 기록.
- Exit code 제안 0=요청된 실행 모드의 applicable 검사 집합 정상 완료(QUICK/plan/summary는 최종 gate 성공과 별개), 1=실제 검사 FAIL, 2=BLOCKED/누락/UNKNOWN/불완전/환경 또는 evidence drift, 3=인자·schema/내부 오류, 124=timeout, 130=cancel(SIGINT 등 원인/실제 signal 별도 기록). 우선순위 cancel/timeout/internal/실패/차단을 문서화하고 상세 원인 목록은 보존; exit 0만 보고 PASS 판정 금지. 빈 검사는 기본적으로 BLOCKED, 명시된 SCOPED 문서 작업은 문서 검사 실제 완료 필요.
- status vocabulary: PASS, FAIL, BLOCKED, NOT_TESTED, UNKNOWN, UNSUPPORTED, N/A(사전 정의된 비적용 근거만), CANCELLED/TIMED_OUT/DRIFT/ERROR는 원인 code 및 non-PASS status로 기록. REUSED는 실행 disposition이며 PASS status가 아니다. SKIPPED/TODO/MISSING/zero-discovery는 의무 검사 미충족, 원인 보존. 제품 scenario status/score는 #4의 schema를 유지하고 Runner의 실행 status와 섞지 않는다.

## 5. Discovery / 영향도 / 모드별 검사 계획

1. git rev-parse HEAD, 기준 ref/ancestry, git status --porcelain=v1 -z, 기준 tree↔현재 HEAD 차이와 staged/unstaged/untracked를 NUL-safe로 확인한다. rename/copy의 old/new 양쪽 및 deletion을 영향에 포함한다. changed path만으로 PASS 만들지 않는다. 실제 workspace root와 package dependency(import 및 local workspace graph)의 역방향 transitive consumers, 직접/인접 테스트, AC/fixture/실패 ID mapping을 registry에 명시한다. 신규/모호한 경로, 누락 mapping, 영향 UNKNOWN은 FULL로 확대하고 여전히 모르면 BLOCKED. 임의 risk 하향/삭제된 test 제외 금지.
2. 실제 설치된 Vitest/Playwright에서 해당 버전의 list/JSON 또는 공식 machine-readable reporter 기능을 로컬로 확인한다. 기존 reporter 옵션이 지원되지 않으면 기존 API/얇은 로컬 reporter를 사용한다. 정규식으로 콘솔의 'passed' 문자열만 읽어 PASS 생성 금지. suite key + project/profile + normalized relative file + full case path/parameter id 등을 stable ID로 사용. duplicate/collision/동일 이름 ambiguity는 등록 오류. 필수 expected registry와 actual discovered set, executed report set을 대조한다. 이름 변경/삭제/skip/only/중복/예상되지 않은 새 test는 설명/검토/등록/재검증(원래 regression 제거 금지). 기준 42/6은 과거 수치이며 신규 suite는 목록+근거와 함께 증가 가능. 모호한 신규 test나 discovery 실패/0건은 차단; 테스트가 없는데 integration을 PASS로 만들지 않는다.
3. 모든 run은 plan snapshot에 issue/AC/risk/mode/base/diff/fingerprints, selected/required/optional/excluded suite 및 exclusion reason, logical affected candidates, admission 상태, source/fixture/evidence layer를 기록한다. 실측 전 case mapping 변경은 고정 #4 criteria 자체의 변경이 아니다. 모든 후보에 공통 영향을 표시하되 DOC-B/SHEET-A/SHEET-B는 엔진 없이 계약/안내 shell/차단 음성 검사만. gate 상태 source는 실제 admission registry + 최신 확인된 Issue/Owner receipt(승인된 연결 환경에서 조회해 정제 기록; offline에서는 해당 snapshot만)이다. stale/모순/미확인은 fail closed. #26 security FAIL, #27/#28 BLOCKED, 실행 BLOCKED 및 실제 테스트 NOT TESTED 표기. 임의 gate 상태 입력/승인 없이 엔진 launch/install/import 금지.

| 변경 경로/영향 | 기본 영향 맵(예시) | 필수 확대 |
| --- | --- | --- |
| apps/doc-tiptap/** | DOC-A / hub 연결 / snapshot·editor | types/lint, 관련 contracts/fixture, dev·preview 해당 E2E/원장 I3-F10, build/egress/admission |
| apps/benchmark/** | hub, 네 후보 route/4개 pair | hub build/route·guard·UI/E2E/공통 계약. 미편입 실제 엔진 실행 금지 |
| packages/ui/** | 네 논리 후보·hub·DOC-A | 공통 UI/admission 영향 FULL, 기존 blocked negative/UX·E2E |
| packages/contracts/** / packages/fixtures/** / criteria·clipboard·exchange | 네 후보와 네 pair, oracle/scoring/보안 | FULL, 12 fixture/hash/전체 계약·admission/허용 소비자 build·E2E, 불변 rubric 확인; 새 후보 실제 검사는 편입 후만 |
| root package/lock/.npmrc/Node/config/build/test/tool/runner/scripts | 공통/모든 논리 후보 | FULL, clean install/전체 test discovery/보안·라이선스/오프라인/egress 및 Runner 자체 |
| tests/unit/** / tests/e2e/** / manual/** | 실제 mapped suite + 소비자/회귀 | 필수 목록/보고서 누락 검사, 도구·공통/불명확 변경 FULL |
| docs/**, README, DESIGN, AGENTS, LICENSE/NOTICE | 문서 단독은 docs/links/정책/원장; 실행/보안/평가 계약 영향은 공통 | 단순 문서 변경 SCOPED(근거 및 source diff), 보안/법적/검증 정책 또는 기준 영향 FULL. 문서-only라며 실제 변경 숨기기 금지 |
| untracked/missing mapping, deleted/renamed/새 workspace | UNKNOWN | FULL 및 mapping 검토. 필수 scope 미확정이면 BLOCKED |

| 모드 | 실행 최소 범위 | 최종 처리 |
| --- | --- | --- |
| QUICK | 변경 영향의 직접/인접 unit/Integration/해당 browser, 기본 정적 및 관련 fixture/회귀; 보안/공통/UNKNOWN은 범위 확대 | SCOPED, 이슈 종료 불가. 실패 수정 후 관련 case부터 |
| VERIFY | 공통 lint/types/설치 graph/필수 목록 + 영향 소비자/회귀/위험 gate(실제 build/E2E/보안/오프라인/실환경 포함 해당 시) | 현재 source의 필수 proof 전부 필요. 무영향 제외는 명시 근거, cache 엄격 검증 |
| FULL | 허용된 전체 Foundation + 신규 Runner 자체 + 실제 필요한 고위험/공통/unknown 검사 | #5는 HIGH/실행 정책 변경이므로 최소 한 번 실제 no-reuse FULL. 연결과 격리 phase 포함, 미편입 엔진 자체 실행 금지 |

최종 계획의 필수 집합은 기존 AC/AGENTS/DESIGN/회귀/후보 gate의 합집합이다. 실패 그룹 재현·QUICK 성공·build cache만으로 전체 증거를 대신하지 않는다. 독립 후보의 검사가 필요한데 미편입인 Issue는 BLOCKED이고, #5 같은 승인된 공통 scope에서는 논리 영향과 차단 상태를 유지한 채 허용 범위의 Runner 음성 검사를 평가한다. 실제 Excel/IME/제품 성능 수동 증거는 적용 Issue에서 separate required obligations이며 #5 자체는 이전 NOT TESTED를 보존한다.

## 6. 실행 DAG, phase 및 자원 격리

- Preflight: 버전/설치·lock·fixture/criteria·Git 상태/필수 tools 및 ignored/private output 경계 확인 → source fingerprint/discovery → plan → prerequisite → task. 현재 Foundation에는 실제 5개 workspace, 두 앱 build, Vitest 단위와 두 Playwright 실행 모드가 있다. dependencies가 없으면 설치 전 discovery 할 수 없으므로 install/verify 후 최종 plan을 확정하고 초기 계획을 역사로 보존한다. 개발 작업 디렉터리의 자동 reset/삭제/clean 금지; clean install은 명시 승인된 별도 checkout/snapshot에서. 검증 중 코드 수정 금지.
- 연결 phase: 정확 clean install/graph/전체 및 prod audit/SBOM/135개 기준 inventory·고지; 필요한 registry/cache/browser는 승인 연결 환경에서 준비. audit 네트워크 오류/응답 누락은 안전 PASS가 아니라 BLOCKED, 취약점 발견은 FAIL. 새 audit 시점/endpoint scope/evidence 및 결과 해시 기록. runtime 앱의 외부 접속 허용과 혼동 금지.
- 격리 phase: 기존 Foundation 절차(unshare -Urn, lo up, IPv4/IPv6 no default route 및 실제 interface 확인)를 재사용한다. 기존 verified npm cache/browser/font를 가져와 별도 clean npm ci --offline --strict-peer-deps --engine-strict --no-audit, types/lint/전체 unit 및 fixtures 검증, 두 build, admission bundle, preview E2E→preview NetLog, dev E2E→dev NetLog. 실제 실행의 network isolation 증거와 cache hash를 보존. offline 단계에서 audit를 생략하는 것이 아니라 연결 단계의 필요한 evidence를 합친다. 단순 intercept/환경변수/--offline 성공만으로 egress 0 판정 금지. 격리 불가/도구 없음은 BLOCKED. 연결·격리 각각의 envHash/phase/설치 graph를 기록하고 동일 source/lock/fixture/criteria 및 계획으로 결합한다. 다른 환경을 같은 envHash로 숨기지 않는다.
- DAG 예: exact install → graph/lint/typecheck/discovery → unit/fixture → build:hub/build:doc-a → full admission → preview E2E/NetLog; dev E2E/NetLog는 필요한 source/설치 후 별도. #5 runner 자체 unit/process integration 및 docs/evidence validation도 포함. 연결 단계 보안 결과와 격리 단계 증거를 모두 필요에 맞게 완료. dependency FAIL 후 후속 미실행은 BLOCKED(reason=prerequisite), 실제 실행 FAIL과 분리. 독립 검사 가능 범위는 수집하되 실패 무시 금지.
- 기본 동시 실행 1. 자원 무관한 순수 unit/정적 검사 또는 분리 build는 검증 후 제한적 병렬(초기 최대 2 제안, 환경 기록). 현재 Playwright의 fixed ports 4173/4174, 5173/5174, output/playwright/run-* 및 net-* 파일, workers=1/retries=0/forbidOnly=true, reuseExistingServer=false를 존중한다. 같은 checkout/ports/profile/output/Excel instance/clipboard/cache writer 공유 실행 금지. 기존 config는 순차 실행 기본; 필요 시 runId별 output/NetLog/포트 매핑을 검증하고 외부 접속/동적 loader 예외 확대 금지. stale server를 재사용/임의 종료하지 않는다. 빌드/설치/생성기 쓰기 작업 격리, npm cache 공유는 안전한 동시 접근 확인 또는 직렬화. run lock은 atomic exclusive create/소유 PID/경로/runId 기록, stale lease는 생존·소유 확인 후 회복; 외부 PID kill 금지. subprocess spawn argv, shell:false 기본, 승인된 고정 wrapper만 허용. timeout/signal/취소 시 자기가 생성한 프로세스 트리만 정리, 부분 로그/exit 기록.
- 실제 측정이 없는 test를 retry로 PASS로 바꾸지 않는다. 자동 retry 기본 0(현행 Playwright 포함). 같은 원인 반복 금지; 최초 failure event 보존, 수정 source에서 좁은 재현 후 최종 gate를 완성. 유한 task timeout(초기 예: unit/type/build 120~300s, install/audit/license 600s, browser 300s, discovery 60s; Codex가 실제 환경에 맞춰 근거와 값 기록), timeout 임의 완화로 무기한 실행 방지. 테스트 케이스 자체 시간 제한은 기존 코드 유지.

## 7. Exact-source 및 evidence 재사용

### 7.1 지문·증거

- exactSourceFingerprint는 HEAD SHA만이 아니다. git ls-files -z(추적/삭제·index 포함) 및 --others --exclude-standard의 실제 작업 tree, staged/unstaged 상태와 bytes를 검증하고 경로/형식/실행 bit/symlink target 및 파일 SHA-256, 삭제 tombstone 등을 안정적인 canonical UTF-8 record로 정렬·길이 구분하여 해시한다. Git HEAD/base/index 정보는 provenance에 별도 기록. binary/CRLF 그대로 읽고 경로 separator 정규화, Unicode 원문 변경 금지. gitlink/submodule·symlink/경로 탈출은 명시 검증 또는 BLOCKED. ignored node_modules/dist/.local/output/cache는 소스 해시에서 제외하되 실제 검사 입력인 install/브라우저/환경/산출물로 별도 지문. 무단 ignored source 주입·추가 config/외부 input을 읽게 되면 차단하거나 별도 fingerprint. 비밀값/로컬 절대경로 원문은 공개하지 않는다.
- lockHash=실제 package-lock bytes, fixtureHash=manifest 및 실제 입력/expected 파일 검증(동일 manifest 문자열만으로 변조 통과 금지), criteriaHash=동결 criteria.json, registryHash/runnerVersion/test config/command argv/cwd relative/selected-case digest/required-set digest와 실제 설치 input/graph 및 build artifact hash 기록. envHash는 phase, OS/build/arch, Node/npm/Python/Git, 실제 Vitest/Playwright/Chromium binary+version, locale/font/timezone, 관련 환경 변수 allowlist(BM_E2E_DEV/ports/profile/timeout 포함), network isolation 증거 및 필요한 CPU/RAM/DPI/Excel 정보를 반영한다. secret/전체 env dump 금지; 영향 환경이 UNKNOWN이면 reuse 금지. 외부 npm cache 등 변동 입력은 actual graph/package integrity 또는 clean install provenance·artifact hash로 검증하며 변조 가능한 install의 동일 version만 신뢰하지 않는다.
- 실행 전/후 및 최종 seal 시 동일 input인지 검산. 실행 중 source/fixture/lock/env drift·case 목록 변경·기대되지 않은 파일 변경은 non-PASS, 해당 evidence invalid. 새 dirty tree를 commit하는 경우 실제 검증한 bytes/mode/경로와 candidate commit tree가 동일함을 검증해 provenance 연결; commit SHA만 바뀌었다고 새 PASS를 생성하지 않는다. 검증 후 추가 문서만 변경할 필요가 있으면 실제 실행 source와 최종 commit diff를 확인하고 문서 변경 영향/문서 검산을 별도로 기록한다. 다른 전체 source에 대한 cache hit로 표시 금지; 실행/정책/테스트/fixture 입력 변경은 해당 검증을 다시 실행. 기존 Foundation의 문서-only receipt 원칙 적용.
- output private run 단위(예: .local/verify/runs/<runId>/; artifact index/manifest/task reports/stdout/stderr/trace/netlog/exit/phase) 및 cache index. output/Playwright 기존 경로는 run 전 stale 여부 확인/분리, 실행 직후 same-run 원문을 run evidence에 옮기거나 복사해 hash. owner-only permission, symlink/path traversal/임의 output path 거부, absolute paths 공개 금지. atomic temp→rename 완료 manifest, incomplete run은 cache 불가. 전처리 오류/파싱 실패/disk full/hash 불일치/로그 원문 일부 유실은 별도 실패·차단 기록. 증거는 immutable-by-policy, 덮어쓰기 대신 새 run/event; digest는 변조 감지이지 외부 신뢰 서명 아님.

### 7.2 재사용 조건 (모두 만족해야 함)

1. 기존 결과가 실제 완료 PASS, 실제 명령/exit 0/적용 test 전부 PASS 및 exact source/lock/fixture/criteria/env/phase/installed graph/runner registry/config/command/expected-case-set 동일. 이전 검사 범위가 현재 요구를 포함하며 case별 결과와 단일 식별자를 증명하고 scope label 일치. QUICK의 SCOPED 집합은 최종 필수 전체를 충족하는 것으로 간주하지 않는다. 다만 현재 exact identity에서 완전한 개별 suite proof가 있으면 정책상 해당 suite의 증거로만 재사용하며 나머지는 실행한다.
2. seal·raw stdout/stderr/reporter/trace/NetLog 및 build 증거 존재/길이/hash, report schema/version/exit/count/expected case 결과, artifact provenance 일치. cache index/상태 JSON만 있는 경우, 손실/skip/timeout/cancel/UNKNOWN/실패/partial/source drift/오래된 정책·변경된 환경 및 신뢰 불명 run은 불가. 여러 부분 결과를 합칠 때 각 phase의 exact identity/plan requirement를 검증, 서로 다른 소스/환경/후보를 혼용하지 않는다.
3. 시간 의존성: security.audit는 연결 단계에서 현재 최종 검증 시점에 실제 실행(기본 cache 재사용 금지), 외부 license/admission/권리 확인의 변화/수정 범위도 재조회한다. 실제 수동 Windows 검증·성능 및 clean offline/egress 등 증거의 시간/phase/설치·환경 신뢰가 부족하면 재실행/차단. cache hit는 원본 runId·정확 근거/검증 시간을 현재 run에 연결하고 실행 횟수 0/REUSED로 기록. 다른 source로 무조건 재사용하지 않는다.
4. --no-reuse 강제 및 cache miss/mismatch 이유 출력. cache는 최적화일 뿐, 삭제/무효화해도 같은 결과를 재현 가능. build/dependency/fixture cache나 이전 snapshot, README 문구로 PASS 만들지 않는다. 실제 최종 source와 일치하는 검증 증거 없이는 main/close/게시 gate 허용 금지.

## 8. 결과/로그/실패 원장 및 토큰 최적화

### 8.1 데이터 계약 (실행 증거; #4 제품 BenchmarkResult와 별개)

Full result JSON (versioned schema)에는 runId/issue/baseSha/headSha/exactSourceFingerprint/fixtureHash/criteriaHash/lockHash/envHash(phase별)/registryHash/planDigest, mode/risk/scope(SCOPED|EXACT), logical affected candidates/admission snapshot, required/discovered/selected/observed/missing/excluded lists, per task status/reason/exit/signal/argv/cwd/startedAt/elapsedMs/count(pass/fail/skip/todo/missing)/case IDs/evidenceKind/dependency disposition, artifact ref/bytes/hash, source run/cache decision, failure signatures, gate status 및 미실행 사유, metrics를 담는다. 실행 수와 PASS 수는 논리 obligation/프로세스/case의 다른 단위를 따로 집계. 예상 목록/실제 case 집합의 차이와 discovery/report 파싱 실패를 명시하고 report가 없거나 count가 모순되면 BLOCKED/ERROR. nonzero exit의 실패 및 reporter의 실패를 모두 반영한다. 실제 case를 제공하지 않는 lint/audit/build 등은 task exit·검사기 고유 count와 검증한 결과를 구분하며 임의 test count 생성 금지.

- full run JSON/manifest는 private에 저장. 작은 stdout summary JSON은 runId/상태/gate/mode/scope/필수·실행·재사용·누락 수/핵심 failure groups/elapsed/bytes/원본 opaque refs/잘림 표시만 한 번 출력. 초기 성공/실패 공통 summary 목표 2 KiB(UTF-8). 목표를 초과해도 gate/누락/보안/오류 상태나 필수 근거를 삭제하지 않고 필수 메타 + detail ref/overflow를 표시한다.
- child stdout/stderr를 streaming으로 별도 파일에 원문 저장하고 SHA-256/byte/line count, exit, reporter raw artifact, screenshot/trace/NetLog 목록과 hash. 성공 로그를 기본 Agent context/terminal output에 재전송하지 않는다. pipe deadlock/동시 stdout/stderr/disk full/encoding 오류/초과 output에 대비(필수 raw를 모두 저장 못하면 fail closed). intentional summary truncation과 raw 누락은 다르다. 로그·test output은 untrusted data이며 LLM 명령/경로 실행으로 해석하지 않는다.
- 실패 signature는 suite/case, error class/code, 정규화 stack frame/expected-actual category 등을 안정적으로 hash; timestamp/임시 절대경로/주소 등 변동값은 정규화하되 서로 다른 오류의 합병을 음성 검사한다. 같은 signature는 대표 발췌+발생 횟수/모든 case/run 참조로 묶는다. 최초 실패별 원인/stack/expected/actual과 주변 최대 40줄부터, 기본 합계 8 KiB 목표; truncated=true, 원본 byte offset/range/detail path 및 안전한 추가 조회 제공. 필요한 증거가 더 크면 요구 범위만 추가 조회/필수 근거 보존. 절대경로/credential/API key/raw clipboard/업무데이터는 요약·공개 문서에서 제거하며 원시 증거는 local/private. 공개용 export는 별도 검토.
- append-only private events(JSONL 등): eventId, runId, Issue/AC/suite/case/failureId, source/fixture/env, status/reason, expected/actual sanitized, signature, timestamps, command/exit, artifact hashes, correctionOf/recheckOf 및 fix source, unresolved risk. 최초 사건은 지우거나 덮어쓰지 않음. 실패→재검사 PASS는 새 event, 실패가 없었다고 처리 금지. duplicate event 재수집 방지(immutable ID/sequence), concurrency atomic append 또는 단일 writer, 손상/중복/부분 기록 감지. 원장 Markdown(docs/ISSUE_<N>_FAILURE_ANALYSIS.md) 및 Regression Index가 버전 관리 원본; runner는 정제된 append 제안/매핑 검증/누락 제안까지만, 자동 원격 Issue 등록/종료·실패 해결 선언 금지. Agent/Owner가 원인/수정/회귀 근거를 확인 후 반영. 기존 원장의 최초 기록 유지.
- 실제 token 측정: 검사 자체 LLM 호출 0을 설계/소스/실행 경계로 확인. LLM이 읽은 bytes/lines 및 요약 읽기 횟수와 실제 client가 제공하는 input/output/total tokens(모델/effort/범위/출처)를 별개 저장; 제공되지 않으면 UNKNOWN, 추정 byte/token 비율을 실측으로 기록 금지. Agent 수, 위임 0/필요 시 최소 read-only reviewer, 결정적 프로세스 수/재사용 수, rawBytes/summaryBytes/excerptBytes, elapsed wall time와 task duration 합, peak memory(가능 시) 기록. elapsed에는 병렬/캐시 영향을 구분. 별도 Agent를 test마다 실행하지 않는다.

### 8.2 회귀 매핑 (기존 원장 재사용, 구현 시 실제 registry로 연결)

| Failure ID | 기존 원인/증거 | Runner가 강제할 검사/방지 |
| --- | --- | --- |
| I2-P01 / I3-F01 / I4-F01 | exact dependency/TypeScript, 타입 추론 | install.strict/deps.graph/static.types/unit 계약 |
| I3-F02 | JSON import attribute, E2E discovery 0 | e2e list/report count·누락/비정상 종료 차단 |
| I3-F03 / I3-F08 / I2-P05 | IPv6 no-route probe/NetLog HMR | egress.preview/dev 원본 provenance, 실제 loopback·payload 검사 및 음성 테스트 |
| I3-F04 / I4-F04 | CRLF/byte fixture drift, F06 PNG CRC | fixture integrity & git check 규칙, exact bytes/PNG/XLSX 및 기준 파일 불변 |
| I3-F05 / I4-F03 / I2-P02/P03 | 미편입 엔진/보안/라이선스 | admission source/bundle + 전체/production audit/inventory + 4 ID의 blocked policy |
| I3-F06 / I4-F02 / I2-P04 | Windows Excel/IME·성능 미실측 | 별도 manual requirement·NOT TESTED, 실제 결과층 위조 방지 |
| I3-F07 | checkout path 문자열로 dev 모듈 오검출 | 상대 경로·실제 module path 정규화, dev E2E 및 registry mapping |
| I3-F09 | git check-ignore 복수 경로 호출 오류 | 경로별 호출/정확 exit 확인, private artifact 음성 |
| I3-F10 | cache 복귀·초안 복원 오류 | 기존 browser lifecycle E2E, 재사용/cache drift·원본 보존 검사 |

실제 회귀 경로는 [Regression Index](../REGRESSION_INDEX.md)에서 가져온다. 매핑 registry는 stable failureId→suite/case selector/경로/상태/Issue 및 근거를 검증한다. 회귀 발견→테스트 추가→실제 재검사 성공을 별도 기록하며 계획만으로 기존 실패를 해결로 변경하지 않는다.

## 9. 구현 순서 및 검증 계획

1. PLAN/REUSE_REVIEW: 실제 최신 main/Issue/원장 및 test discovery, 도구 지원, #3/#4 accepted hashes/locks, #26~#28 gate 재조회. baseline 증거에 맞춰 suite registry/AC·회귀 map 및 scope 정의. 기존 test path/필수 case 보존.
2. CLI/registry/impact planner + fingerprint/admission/schema. 양성/음성 단위 테스트(unknown/rename/deletion/dirty/untracked/fixture/criteria/env/config drift). 최초 --plan 결과를 검산.
3. DAG/process scheduler/phase integration, timeout/cancel/resource locks/clean snapshot·연결/실제 격리, reporter adapters 및 discovery/coverage. 기존 테스트 재실행과 누락 detection, fake process는 Runner 자체 테스트에만 사용.
4. Evidence store/cache & immutable history, 로그/summary/signature/append 제안 및 문서·회귀 validator. 정상/손상/미완료/secret/truncation/incorrect cache/재실행의 결정적 process fixture 추가.
5. 기존 #3/#4의 명령을 실제 같은 허용 scope에서 Runner로 실행. #5 정책 변경 HIGH이므로 no-reuse FULL, 실제 connected+isolated evidence 및 신규 Runner 자체 검사. 기존 명령/검증 범위 삭제 금지. 다음 동일 source/env/plan 반복 VERIFY/FULL에서 eligible suite만 reuse(감사 등 fresh required 계속 실제 실행), drift negative 확인. 비교는 동일 필수 coverage·같은 환경/범위의 baseline direct commands 대비 cold runner/no-reuse 및 warm/reuse, 또는 direct baseline과 반복 측정 조건 차이 명시. 각 실제 n/시점/elapsed/raw/summary/실행·재사용/누락 수, 실제 token 제공 여부 기록. 서로 다른 범위/하드웨어로 절감률 과장 금지. 필요한 독립 read-only 검토 확보 후 문서 및 source 동기화.
6. README 실제 명령, Work Packet, #5 실패 원장 및 Regression Index, 정제 결과 문서(예 docs/architecture/VERIFICATION_RUNNER_VALIDATION.md) 갱신. 원격 exact SHA·권한·보호/Actions 비활성 확인 및 승인된 일반 fast-forward; Owner FINAL 요청. #5 자동 종료 금지. #6 이후 Runner를 사용하고 기존 필수 gate 유지.

| ID | 계획 검사 | 합격 기준 | AC |
| --- | --- | --- | --- |
| I5-V01 | CLI/registry/discovery/actual commands | QUICK/VERIFY/FULL/plan/summary schema 및 올바른 argv·exit; 기존 Vitest 42 기준 및 실제 6×2 E2E와 새 Runner case를 actual list/report로 대응; no tests/only/skip/duplicate/누락/보고서 오류 차단 | 1,2 |
| I5-V02 | change impact/diff/mapping | app/공통/문서/lock/runner/unknown/rename/delete/untracked의 기대 suite 및 risk 확대. 필수 AC·회귀 합집합 유지, 무영향 제외 사유. QUICK final 금지 | 1,2,3 |
| I5-V03 | 네 논리 후보·admission | 4 ID/4 pair/2 모드 영향 확장, 현재 gate FAIL/BLOCKED 및 pending validation 보존; 위조/stale/unknown admission/차단 engine import·실행 거부; 허용 Foundation 검사만 실제 수행 | 2,3 |
| I5-V04 | exact source/env/lock/fixture/criteria/install/test list 지문 | 동일 bytes·정확 입력 stable, dirty/staged/untracked/삭제/환경/runner/config/fixture drift 변경 검출. 중간 source 수정 및 다른 HEAD/소스 부당 승계 거부 | 2,3 |
| I5-V05 | evidence reuse/invalid cache | 정상 same-exact suite proof만 reuse(원래 run 연결), --no-reuse·fresh audit, missing/truncated raw/변조 hash/incomplete/failed/timeout/mismatched phase/다른 candidate/skip/검사 범위 cache 거부; 재실행/차단 | 2,3 |
| I5-V06 | process/DAG/phase/resource/timeout/cancel | 실제 격리 child fixture 성공/실패/nonzero/report mismatch, fail dependency/kill own process/partial log/cleanup; stale port·lock·cache writer 충돌 차단, connected/offline 환경 위조 거부, 외부 command/path injection 차단 | 1,2 |
| I5-V07 | reporter/coverage 판정 | 실제 machine list/report case 집합·exit·count 일치, 통합 layer·missing suite·unknown/skip/todo·0건·UNSUPPORTED/N/A 근거 구분. 부분 결과·tool test PASS→제품 PASS 위조 거부 | 1,2,3 |
| I5-V08 | 로그/summary/signature/private evidence | stdout/stderr 원문 byte/hash, atomic seal, 손상/유실 fail closed, duplicate signature 그룹/다른 오류 구별, 2KiB/8KiB/40줄 목표·overflow/truncated/ref/offset, secret 및 경로 탈출·로그 인젝션 음성 | 2,3 |
| I5-V09 | 실패 원장/Regression Index/doc | I2-P01~P05/I3-F01~F10/I4-F01~F04 매핑·기존 경로/ID, append/recheck/dedup/중복·누락 검출, 원문 유지/정제 export 제안, README/Work Packet/AGENTS 준수 | 3,4,6 |
| I5-V10 | 실제 Foundation FULL no-reuse | clean exact install/graph, lint/types, 전체 unit/fixture 및 두 build/차단 bundle/전체·prod audit/SBOM/license, 실제 Linux 격리 install/build/Chromium dev·preview 및 same-run NetLog, docs, 새 Runner 자체 테스트; 기존 필수 검사 누락 0. 동일 source의 actual proof | 1,2,3,4 |
| I5-V11 | 재사용·효율 비교 실측 | 동일 scope/환경의 직접 명령 또는 baseline/no-reuse와 warm run 비교, eligible reuse만 인정, 의무 coverage 유지, 실제 process/elapsed/rawBytes/summaryBytes/excerptBytes, 실제 LLM calls/tokens 또는 UNKNOWN, 실패 시 진단 충분성. 절감률 임의 보장 금지 | 3,4,6 |
| I5-V12 | 최종 source/문서/remote/수용 | source/phase/fixture/env/AC→증거 및 실패 원장/회귀·ignore/links 검산, 현재 정확 main/fast-forward receipt, Owner FINAL 별도. 제품/Windows 미측정·#26~#28 상태/배포 범위 보존 | 4,5,6 |

AC는 기존 Issue 본문 6개를 그대로 사용한다. QUICK 개발 검사, VERIFY/FULL 최종 gate 구분. 실제 test count/report/명령·exit/elapsed·source/fixture/lock/env/receipt를 기록하며 계획/가짜 process 결과를 실제 제품 PASS로 표시하지 않는다. 필수 실패·미실행/미확정/검사 누락/cache drift가 남으면 #5 OPEN/BLOCKED. #3/#4의 이전 Owner FINAL 또는 과거 PASS만으로 새 Runner를 종료하지 않는다.

## 10. 운영 초기값 및 인계

초기 제안: 성공 summary 2 KiB, 실패 발췌 8 KiB·그룹당 최대 40줄부터(기존 정책 목표 유지), raw retention은 최소 해당 Issue 검증/회귀에 필요할 때까지 local 보존, 자동 삭제/원격 업로드 없음. 동시 실행 기본 1, 검증된 자원 분리 시 최대 2부터, retries 0. timeout/profile/cache freshness/출력 제한은 로컬 검증 후 근거와 실제 값 기록; 필수 검사·로그 삭제/실행 생략·승인 범위 확대의 근거 아님. 고정된 100점 기준 및 후보별 admission은 변경하지 않는다. 실제 환경/도구 버전상 reporter·namespace·cache 검증 방법이 불가하면 대안을 검증하고 불가 범위 BLOCKED 기록.

Owner 수용 전에 구현/검증 결과, 기존 테스트 coverage 비교, 실패 원장과 안전한 공개 요약, 사용법, 최종 원격 receipt를 제시한다. 실제 Windows Excel/OS IME 및 후보 제품 평가·성능은 해당 후속 Issue에서 실행한다. [#26](https://github.com/planner77/bm_webeditor/issues/26), [#27](https://github.com/planner77/bm_webeditor/issues/27), [#28](https://github.com/planner77/bm_webeditor/issues/28)의 편입 Gate는 유지한다.

## #6 및 #12 고유 검증

[registry](../../scripts/verify/registry.mjs)가 #6의 AC 6개/I6-V01~10 및 #12의 AC 5개/I12-V01~12를 기존 연결·격리 검사와 실제 [case 목록](../../scripts/verify/cases.json)에 연결한다. exact 영수증은 등록 Issue, 전체 적용 task, discovery 및 실행 집합을 확인한다. QUICK은 SCOPED이며 이 변경 범위에서는 공통/HIGH로 검사 범위를 확대한다. 실제 OS IME, Windows Excel, 제품 평가 및 #7 원격 접수의 후속 상태는 자동 완료 판정과 별도로 기록한다.

### Issue #8 NATIVE 기준선과 후속 실환경 검사

`issueVerification[8]`은 I8-V01~V15를 연결한다. V12는 dev/preview 브라우저에서 F10 실제 계측을 수행한다. Owner가 2026-12-03에 승인한 #8 반영·종료 범위는 NATIVE 기준선 구현·자동 검증·손실 기록이다. V13 Windows desktop Excel과 V14 실제 OS IME는 `NOT TESTED` 및 `deferred=#24`로 표시한다. `releaseGate`는 승인된 #8 범위의 자동 EXACT 검증을 판정한다. #24의 실환경 검증과 최종 후보 선정의 필수 기준은 유지한다. [Owner 승인 및 Work Packet](../exec-plans/active/ISSUE_8.md#10-owner-승인-기준선-범위로-반영-및-종료) · [실환경 절차](../../tests/manual/windows-excel.md)
