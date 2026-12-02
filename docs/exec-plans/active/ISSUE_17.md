# ISSUE_17 Work Packet — Table Exchange / Native Snapshot / Revision

> 최신 상태: OWNER_FINAL 수용(2026-12-02). 기존 계획·실행·실패 기록은 역사로 보존한다. 최종 AC와 범위는 이 문서 말미의 최종 수용 기록, 실제 종료 영수증은 [Issue #17](https://github.com/planner77/bm_webeditor/issues/17) 참조.


- PLAN / REUSE_REVIEW 예정, 2026-12-01. [Issue #17](https://github.com/planner77/bm_webeditor/issues/17), base `88b8cf363d3644198e1ca6850510d301c26655e2`. #4/#5/#12 CLOSED/Owner FINAL 확인. 실제 착수 직전 최신 main/Issue/댓글/Owner/환경/admission 재확인 및 drift 검토.
- 상세 원본: [설계 및 AC/검증 매트릭스](../../architecture/TABLE_EXCHANGE.md); 기존 Issue AC 유지, 미체크. HIGH, UI_POLICY_RESULT=N/A (제품 UI 미변경). 실제 조합 연결은 #18/#19; 합성 harness 4 소비자/4 pair만. 신규 additive contract 및 독립 로컬 SQLite persistence는 구현 전 검증할 제안.
- workflow_mode=LOCAL_ONLY (기본), execution_mode=SINGLE/high 제안, 실제 모델/effort는 런타임 가용 목록. 독립 보안/동시성/데이터 무결성 read-only QA가 필요할 경우 최소 MULTI; 역할/근거/파일 소유권 기록. 공유 registry/cases/contracts exports/docs 단일 writer. #7과 #17 기능 파일 분리; main 직렬 push/재검증.
- REUSE_DECISION(설계 단계): contracts table/schema/adapter.ts, existing exchange package, F11/F12 independent oracle, node:sqlite pattern 및 Runner. 실제 Codex 조사 후 정확 재사용/비재사용 이유 확정. TEST_LIFECYCLE_REVIEW: 기존 regression 삭제/skip 금지, I17-V01~11 실제 AC→required set/fixture/case ID와 discovered/executed set 매핑. #5 runner 현재 #17 issue coverage 미등록이므로 구현 전 등록 및 매핑 누락 음성 검사; 새 경로 영향 registry 정합성 확인.
- 후보/mode: 허용 DOC-A와 공통 계약/합성 shell/harness; DOC-B/#28, SHEET-A/#27 BLOCKED, SHEET-B/#26 security FAIL/runtime BLOCKED. NATIVE 원본/평가 기준/51그룹/220단위/100점/anchor/분모 및 F01~F12 canonical 불변. 실제 Windows Excel/OS IME/차단 후보와 제품 성능 NOT TESTED.
- QUICK 개발 검사 `npm run verify -- --mode QUICK --issue 17 --base <actual-base>` (실제 CLI 옵션 확인). 최종 HIGH `npm run verify -- --mode FULL --issue 17 --base <actual-base> --no-reuse`, exact evidence; VERIFY 및 영향 확대는 runner 정책. 동일 checkout fixed ports/DB/output 공유 실행 금지. 기존 #6/#12 검증 source a580d38의 25/25 task, 86/86 unit, Chromium dev/preview 12/12 각각은 역사적 baseline, 새 source PASS 아님. 정확 actual counts/discovery 확인, fresh audit/connected-offline/NetLog, case raw는 ignored/private, seal/hash/exit/source/lock/fixture/env/cost를 기록.
- lifecycle PLAN → REUSE_REVIEW → LOCAL_IMPLEMENTED → LOCAL_VERIFIED → DOCUMENTATION_SYNC → MAIN_PUSHED → Owner FINAL 및 수동 종료. 구현 전 실패 원장 `docs/ISSUE_17_FAILURE_ANALYSIS.md` 생성, 실제 최초 실패/차단/미실행만 append; [Regression Index](../../REGRESSION_INDEX.md) 기존 ID 유지 및 신규 매핑. README/DESIGN/AGENTS/관련 문서 실제 변경 또는 N/A 이유. 현재 문서 계획만, 코드/테스트 실행/실환경/Owner FINAL 미수행, token/elapsed/effort/execution metrics UNKNOWN. GHCR/운영 배포/PR/Actions/자동 종료 미승인/N/A. 필수 FAIL/BLOCKED/NOT TESTED/UNKNOWN 또는 drift/승인 누락 시 종료 금지.

## 착수 및 REUSE_REVIEW

최신 원격 base `ab3c548c00cbdd1b5482cb8d74d390e4c8d40d99`. #4/#5/#12 CLOSED 및 Owner FINAL, #26/#27/#28 OPEN 확인. 독립 clone, LOCAL_ONLY/SINGLE, 위임 0. #17 기능은 `packages/exchange/src/table*`, `scripts/local-exchange/`, 관련 회귀가 소유한다. #7과 공유하는 registry/cases/docs 지문은 같은 writer가 직렬로 갱신한다.

REUSE_DECISION: NeutralTable/NativeSnapshot/Range/Result/LossReport 및 strict validators, F02/F11/F12 고정 oracle, SQLite와 기존 Runner를 재사용한다. Clipboard 파서는 별도 transport이므로 교환에서 사용하지 않는다. TEST_LIFECYCLE_REVIEW: 기존 계약/Clipboard/fixture/편입/브라우저 회귀는 유지한다. 독립 완료 조건과 실패 재현에 필요한 새 검사를 등록한다.

LOCAL_IMPLEMENTED. [I17-V01~10](../../../tests/unit/exchange/revision.test.mjs) 및 [I17-V11 exact/discovery](../../../scripts/verify/registry.mjs) 연결. 새 패키지 의존성 0개, 엔진별 연결 비용은 #18/#19에서 측정. AGENTS 정책 변경 N/A. GHCR/운영 배포 N/A(미승인). 최종 source와 exact 실행 봉인은 [#17 검증 기록](https://github.com/planner77/bm_webeditor/issues/17)에 연결한다.

### QUICK 개발 근거

`npm --silent run verify -- --mode QUICK --issue 17 --base ab3c548c00cbdd1b5482cb8d74d390e4c8d40d99`. Run `20261201094907-6080785dd05f`, SCOPED/FULL, exit 0, 25/25 tasks, Vitest 96/96, Chromium dev/preview 각각 12/12, 재사용 0, 73.644초, 요약 769B. 두 audit 권고 0 및 dev/preview NetLog 외부 앱 요청 0. Node 24.22.3/npm 11.19.1, Linux x64 WSL2. source `24fa132d5a6eab7202c1b79a33258544954d684cf71898a585939447bad46c42`, lock `1f1bda757c2e930eaa733b929488820afc9855b983c72b710d4619e97ce52b50`, fixture `f64cd1bef1dcaa4ea5b084d601f4206f3ca0672d6bff75eb3b80a7795cc700a9`, criteria `fe4f838fe83736857d8a90ec1b0e8d57a7d24e7930873526b87aad8d2d92b6b9`, environment `63ac7ef374016a7aa56be30dfc3afc783e22e3496baddddb64052401a40184c4`, 봉인 `82019ae2dfec23575f92143d6ab4b8bc80ef8d3a5acd6ae228896459a1625117`. 첫 QUICK은 [I17-F02](../../ISSUE_17_FAILURE_ANALYSIS.md)에 보존한다. SINGLE, 위임 0, 실제 모델 세부형·effort·토큰 UNKNOWN(미계측), Runner LLM 0. 로컬 raw는 ignored/private.

### 원격 main 재검증 (2026-12-01)

원격 구현 SHA `a0a89388c79158bea53f22b3e3e6980aa2510f5a`를 Git과 GitHub API에서 대조했다. #4/#5/#12 CLOSED 및 Owner FINAL, #26~#28 OPEN과 편입 차단을 재확인했다. LOCAL_ONLY/SINGLE, Agent 위임 0, 세부 effort 및 Agent 토큰 UNKNOWN(미계측). 재사용 검토 결과 기존 `@bm/exchange/table`, SQLite store, F02/F11/F12 oracle과 Runner의 I17-V01~11 등록이 현재 구현 및 AC와 일치했다. #7 구현 후보는 별도 로컬 브랜치에 있다. 이번 #17 갱신은 검증 기록만 포함하므로 README/DESIGN/AGENTS 기능·정책 변경은 N/A다.

| 명령 (`npm --silent run verify --` 뒤) | Run | 결과 |
| --- | --- | --- |
| `--mode QUICK --issue 17 --base ab3c548c00cbdd1b5482cb8d74d390e4c8d40d99` | `20261201111103-71f9b9210578` | SCOPED/FULL, exit 0, 47.917초 |
| `--mode FULL --issue 17 --base ab3c548c00cbdd1b5482cb8d74d390e4c8d40d99 --no-reuse` | `20261201111152-7851608e47ed` | EXACT/ELIGIBLE, exit 0, 46.448초 |

두 실행 모두 25/25 작업, Vitest 96/96, Chromium dev 및 preview 각각 12/12, 결과 재사용 0, npm 전체/운영 권고 0, Chromium NetLog 외부 앱 요청 0, 요약 각각 769B, Runner LLM 0. Node 24.22.3/npm 11.19.1, Linux x64 WSL2, Playwright Chromium. source `d8ef77ce42147198d17717f48ac90eedb1fcb927d2d1ac76141915ccb3e48f`, environment `293c204b8baae125c99f2b655e1c405b7b709649961a002c267a5bbd664596ef`, FULL 봉인 `fc1e856204dd2245b61a587cfa06520118801a307454682649629214f3276c22`. lock·fixture·criteria 지문은 위 기록과 같다.

AC 1~3의 중립 변환·리비전·저장 복구·네 논리 소비자와 네 합성 조합을 재검증했다. AC 4의 main 반영 근거는 [기존 검증과 반영 댓글](https://github.com/planner77/bm_webeditor/issues/17#issuecomment-7307389034), 검증 문서 커밋의 별도 exact 영수증은 [Issue #17](https://github.com/planner77/bm_webeditor/issues/17)을 참조한다. 기존 [실패 원장](../../ISSUE_17_FAILURE_ANALYSIS.md)과 [회귀 매핑](../../REGRESSION_INDEX.md)을 유지한다. 실제 조합은 #18/#19, Windows Excel/OS IME 및 제품 성능은 후속 실측 범위다. Owner FINAL 대기, Issue OPEN. GHCR 및 운영 배포 N/A.

## 최종 회귀 검증 (2026-12-02)

기존 #17 재검증 기록 `f6cf6d3881230ac2281beaaf3b7fef16264f7e19` 이후 [#7 Owner FINAL](https://github.com/planner77/bm_webeditor/issues/7#issuecomment-7338297098)까지 반영된 원격 main `af15711e16d9c29fb725638188f0c0a7e8afaa0a`를 base/검증 대상으로 고정했다. #4/#5/#12 CLOSED(completed) 및 기존 Owner FINAL 기록, #17 OPEN, #26~#28 OPEN을 확인했다. HIGH(공통 계약·Runner 회귀), `workflow_mode=LOCAL_ONLY`, `execution_mode=SINGLE`, 위임 0. 단일 작업자가 격리 worktree에서 #17 검증 문서만 작성했다. `UI_POLICY_RESULT=N/A`(제품 UI 변경 없음). AGENTS 정책과 DESIGN 제품 계약은 변경 대상이 아니다.

- **REUSE_DECISION** — 기존 중립 Table Exchange, 원본 Snapshot, revision/SQLite 저장소, F02/F11/F12 oracle 및 I17-V01~V11을 그대로 사용했다. 이전 증거는 비교 기준으로 사용했고 이번 실행에서 재사용한 작업은 0개다.
- **TEST_LIFECYCLE_REVIEW** — #7은 [registry](../../../scripts/verify/registry.mjs)의 Issue별 수동 항목 및 exact plan 판정, [원장 링크 검사](../../../scripts/verify/docs.mjs)를 확장했다. [cases](../../../scripts/verify/cases.json)에 등록 단위 7건과 receipt 브라우저 1건을 추가하고 I17-V11 공유 검사를 I7-V10과 함께 등록했다. #17의 AC 4개, 검사 ID 11개, 기존 필수 작업 및 후보/실환경 경계는 유지됐다. #7의 수동 GitHub 등록은 #17 계획에 포함되지 않는다. #17 기능·검사 코드, lockfile, canonical fixture, NATIVE 기준 및 v1-rev1 51그룹/220단위/100점·anchor·분모의 변경은 없었다.

`npm --silent run verify -- --mode FULL --issue 17 --base af15711e16d9c29fb725638188f0c0a7e8afaa0a --no-reuse` → run `20261202084036-56d53a603fef`, `ISSUE_17_TABLE_EXCHANGE`, EXACT/ELIGIBLE, exit 0. 25/25 작업 실행, 24개 명령, 재사용 0, 55.941초, 요약 771B. 발견 목록과 실행 목록을 registry와 대조했고 누락·skip·TODO는 0건이다.

| 검사 | 실제 발견 | 실행 PASS |
| --- | ---: | ---: |
| Vitest 전체 | 103/103 | 103/103 |
| 그중 I17-V01~V10 및 공통 I17-V11 | 11/11 | 11/11 |
| Playwright Chromium dev | 13/13 | 13/13 |
| Playwright Chromium preview | 13/13 | 13/13 |

Strict 설치, typecheck/lint, fixture 검사, 양 앱 빌드, 편입 Gate·번들, 라이선스·SBOM과 loopback 격리 설치를 통과했다. 전체 및 운영 npm audit 권고 각각 0건, 두 Chromium NetLog 외부 앱 요청 각각 0건. 문서 검사는 상대 링크 541개와 회귀 매핑 33개를 확인했다. Ubuntu 24.04.4 LTS/Linux x64 WSL2, Node 24.22.3, npm 11.19.1, Playwright Chromium revision 1255 (159.0.8154.6).

| SHA-256 | 검증한 원격 main의 지문 |
| --- | --- |
| source | `f19f6e81c2122a7f0dda3534a5918bae0e7e3879c2a3352e6608ba454e18d70c` |
| lock | `1f1bda757c2e930eaa733b929488820afc9855b983c72b710d4619e97ce52b50` |
| fixture | `f64cd1bef1dcaa4ea5b084d601f4206f3ca0672d6bff75eb3b80a7795cc700a9` |
| criteria | `fe4f838fe83736857d8a90ec1b0e8d57a7d24e7930873526b87aad8d2d92b6b9` |
| registry | `cf16b0b53a94b8026edccc717b499ad34ac35e6958252d5ce471ca8af74d83f8` |
| environment | `7fab22f2c7f96733e50056f12e054c02f91f457b6e88cbd838725568b0ceaded` |
| seal | `0071dd809ce5a1c6daf136e45bbf6119a35470653a28d405767ca43b7e3930f1` |

`npm --silent run verify -- --summary 20261202084036-56d53a603fef` exit 0으로 봉인·artifact·발견/실행 증거를 다시 확인했다. 원본 269개는 로컬 ignored/private에 보관한다. Runner LLM 호출 0, Agent 세부 모델·effort·토큰 UNKNOWN(런타임 실측 미제공).

AC 1은 I17-V01~V05/V10의 독립 oracle·손실·범위/버전 거부, AC 2는 I17-V01/V03~V08의 정확 revision·불변 원본·preview/confirm/cancel/undo와 SQLite 복구, AC 3은 I17-V04/V07/V09/V10의 의존성 경계 및 네 논리 소비자·네 합성 조합, AC 4는 I17-V11과 작업·문서·원격 증거로 추적한다. 이 문서가 포함된 커밋의 별도 exact FULL 영수증과 원격 반영 결과는 [Issue #17](https://github.com/planner77/bm_webeditor/issues/17)에 연결한다. 승인 종료점은 `MAIN_PUSHED / OWNER_FINAL_PENDING`, Issue OPEN이다.

#26 FortuneSheet 보안 FAIL/실행 BLOCKED, #27 Univer 및 #28 CKEditor GPL 편입·실행 BLOCKED/OPEN. 실제 엔진 조합은 #18/#19의 해당 NATIVE/EXTENDED·편입·법적 gate 이후 검증하며 Windows Excel/OS IME는 #24, 제품 성능·채점은 NOT TESTED다. GHCR/운영 배포 N/A(문서 커밋 및 미승인).

<!-- bm-final:EXCHANGE:2026-12-02 -->
## 최종 OWNER_FINAL 수용 및 종료 근거 (2026-12-02)

Owner는 #17 중립 Table Exchange·Snapshot·Revision 계약 구현, #7 반영 이후 최종 FULL 회귀 및 원격 반영을 명시적으로 최종 수용하고 #17 종료를 위임했다. 기존 AC 4개와 공통 기능 범위를 변경하지 않는다. [Codex MAIN_PUSHED 검증 결과](https://github.com/planner77/bm_webeditor/issues/17#issuecomment-7339886454) · [검증된 main](https://github.com/planner77/bm_webeditor/commit/3125f3dae6c9762ee1181dd0e9e252045771e23a).

`npm --silent run verify -- --mode FULL --issue 17 --base af15711e16d9c29fb725638188f0c0a7e8afaa0a --no-reuse`. 원격 base `af15711` run `20261202084036-56d53a603fef` 55.941초, 최종 검증 main `3125f3d` run `20261202084331-ab244437c5fd` 52.152초; 양쪽 EXACT/ELIGIBLE, exit 0, 작업 25/25, Vitest 103/103, Chromium dev/preview 각 13/13, I17-V01~V11 발견·실행 11/11, 누락·skip·재사용 0, 전체/운영 audit 권고 0, 양 환경 NetLog 외부 앱 요청 0. 최종 검증 문서 링크 549개·회귀 매핑 33개, 각 실행 `--summary` exit 0, 봉인 및 artifact 각 269개 검산 보고.

검증 환경 Ubuntu 24.04.4 LTS / Linux x64 WSL2, Node 24.22.3/npm 11.19.1, Playwright Chromium 1255. 최종 검증 커밋의 실행 지문:
| SHA-256 | 값 |
| --- | --- |
| source | `4601159e5956cdac050ed581dc9a0fccb0bbe171c5195ace8880fa6c1772f130` |
| lock | `1f1bda757c2e930eaa733b929488820afc9855b983c72b710d4619e97ce52b50` |
| fixture | `f64cd1bef1dcaa4ea5b084d601f4206f3ca0672d6bff75eb3b80a7795cc700a9` |
| criteria | `fe4f838fe83736857d8a90ec1b0e8d57a7d24e7930873526b87aad8d2d92b6b9` |
| registry | `cf16b0b53a94b8026edccc717b499ad34ac35e6958252d5ce471ca8af74d83f8` |
| environment | `7fab22f2c7f96733e50056f12e054c02f91f457b6e88cbd838725568b0ceaded` |
| seal | `400432f498d39dcab0e0497292b2d07a1663d87758cf1dfbf1c6535e82788edd` |

| AC | 수용한 실제 검증 증거 | 최종 판정 |
| --- | --- | --- |
| 1 | I17-V01~V05/V10, F02/F11/F12 독립 oracle, 양방향 구조·값·서식·손실·입력 거부·원본 불변 | 충족 |
| 2 | I17-V01/V03~V08, COPY와 정확 revision·STALE, preview/confirm/cancel/undo, SQLite 원자 저장·복구 | 충족 |
| 3 | I17-V04/V07/V09/V10, 네 논리 소비자·네 합성 조합, paid/서버 의존 없음, 신규 npm 의존성 0 및 공통 실행 비용 기록 | 충족(실제 엔진 조합 및 엔진별 통합 비용은 후속) |
| 4 | I17-V11, exact FULL 2회 및 main 반영, registry/cases·실패/회귀·증거와 비용/UNKNOWN, 문서 정합화 및 Owner 수용 | 충족 |

종료 직전 재조회: actor planner77, repo ID 1477912337, admin/push=true, main HEAD `3125f3dae6c9762ee1181dd0e9e252045771e23a`, protected=false, rulesets=[], workflow 파일 0, Actions Run 0. #4/#5/#7/#12 CLOSED(completed), #26~#28 OPEN. #7 종료 main `af15711`→`3125f3d` 차이는 Markdown 5개만이며 #17 기능/테스트/lock/fixture/registry/cases는 변경되지 않았다. [고유 registry](../../../scripts/verify/registry.mjs) · [실제 case 목록](../../../scripts/verify/cases.json) · [실패 원장](../../ISSUE_17_FAILURE_ANALYSIS.md) · [Regression Index](../../REGRESSION_INDEX.md). classic protection 상세 조회 403, branch rules/Actions 관리자 설정 직접 조회는 연결 제한으로 불가; 직전 Codex가 동일 구현 SHA에서 확인한 설정과 현재 보호/Ruleset/workflow/Run 관측을 대조했다. 기존 설정 변경 없음.

I17-F02 최초 QUICK exit 2/DRIFT/egress.dev 미실행 및 이후 재검사 이력은 보존한다. I17-F01 실제 제품 조합 미실행은 해소 또는 PASS로 전환하지 않는다. #26 FortuneSheet 보안 FAIL/실행 BLOCKED, #27 Univer 라이선스 및 #28 CKEditor GPL 편입·실행 BLOCKED/OPEN 유지. 실제 엔진 조합 #18/#19는 NOT TESTED(해당 후보 편입·NATIVE/EXTENDED·법적 gate 유지). Windows Excel/OS IME #24 및 후보 제품 성능·채점 NOT TESTED. F01~F12 canonical fixture, v1-rev1 51그룹/220단위/100점, anchor·분모 및 NATIVE 기준 불변. GHCR/운영 배포/제품 선정 N/A(미승인). `AUTH_POLICY=EXISTING_ONLY` 유지, 새 자격 증명·GitHub LIVE 등록·자동화 없음.

종료 작업은 기존 exact 검증 증거와 원격 상태를 대조하고 Owner 수용을 Markdown 문서 및 Issue에 정합화한다. 제품 코드/평가 계약/lock/fixture/registry/cases와 인증 정책은 변경하지 않는다. 원래의 private raw artifact·DB·실행 환경을 직접 열람하거나 테스트를 재실행하지 않았으며 새 문서-only 커밋의 exact FULL PASS를 주장하지 않는다. 추가 문서의 내용/범위/링크 경로 정합성 검사와 일반 non-force fast-forward 원격 반영·exact SHA/수동 종료 영수증은 [Issue #17](https://github.com/planner77/bm_webeditor/issues/17) 원본을 따른다. 기존 실행 LOCAL_ONLY/SINGLE, 위임 0, Runner LLM 0, Agent 모델 세부·effort·토큰 UNKNOWN 유지. 종료 세션 SINGLE/위임 0, 실제 시간/토큰/effort UNKNOWN(미계측). 제품 UI 변경 없음(UI_POLICY_RESULT=N/A).
