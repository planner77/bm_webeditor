# Issue #22 — PDF/SVG/수동 페이지/발표 feasibility
2026-12-04 | PLAN / REUSE_REVIEW / DRAFT_NOT_VERIFIED | [Issue #22](https://github.com/planner77/bm_webeditor/issues/22)
base 1fc9718d79e36df54efc281d3ee23309afad7c45; #13/#17/#20 CLOSED, #14/#28 OPEN. DOC-A 부분 착수, DOC-B BLOCKED/NOT TESTED; 원래 AC 4개 미체크. #20의 별도 Owner 수용을 #22 종료/범위 승인으로 승계하지 않는다. #26/#27/#28, #24/#25 gate, #23 기존 게시 이미지 유지. AUTH_POLICY=EXISTING_ONLY.
## Scope / design
R14/P2, F06/F12 및 F02 병합·F11 보안 회귀. W10=PDF .75/SVG .75/수동 구분·발표 .5 (2/100), 동결 v1-rev1 51그룹/220단위, 기존 분모/anchor/gates 불변. NATIVE: 설치된 엔진/브라우저 기본 인쇄 실측, custom output 기능을 NATIVE로 계상하지 않는다. EXTENDED: 현재 immutable revision을 #20 blockHtml + checkedHtml로 안전한 파생 HTML에 projection, 최상위 블록 경계 plan, sandbox iframe read-only, A4 14mm 기본 인쇄 CSS, 사용자 명시 print. 경계는 현재 미리보기 session에만 적용; 파일/초안/source/selection/undo에 쓰지 않음; stale/composing/restoreBlocked 거부. 범위·크기 기본 cap 1000 blocks/100 manual sections/2MiB UTF-8 (제안, 검증 필요). 긴 표 자동 물리 페이지 분할과 수동 section 수는 구분. colspan/rowspan·heading/quote/list·font·wide/tall tables·Korean/Vietnamese 실제 검증. 이미지/로컬 첨부는 이번 초안 placeholder/손실 표시; 링크 비활성화. 후속 검증에서 #20 exact verified local PNG를 안전한 embedded data로 제공할지 비용/보안 비교; 외부 URL fetch 금지. F12 cached copy 값만; live sheet, 자동 pagination, Word/PPT 호환, paid/cloud API, 외부 SVG/폰트/전송, 운영 제공 제외.
SVG: 1) SVG text/path/table vector prototype vs 2) foreignObject HTML (renderer-dependent, 별도 표기) vs 3) raster image wrapper (vector로 판정 금지). 소규모 F06/F02/F12 synthetic fixture로 selectable text, geometry/merge, font portability, offline rendering, raster fallback 여부 검증. unsupported는 근거 확보 후 기록; 현재 NOT TESTED. 비용 대비 구현 중단 가능, 점수 임의 변경 금지.
## REUSE_DECISION / TEST_LIFECYCLE_REVIEW
#20 document-formats.ts, html.ts checkedHtml/blockHtml, local-asset.ts, FormatControls, #13 extended/entry.tsx & existing styles/UX, #17 cached copy and pinned revisions, fixture and independent oracle from #4, existing document-export.spec.ts, doc-tiptap-native/extended.spec.ts, feedback/clipboard/runner regression reuse. No dependency change, no common schema/fixture or NATIVE runtime edits. New page-plan and preview isolation tests needed (not duplicate existing HTML import tests). #8/#13/#17/#20 failures retained. App-specific files under apps/doc-tiptap/src/output; shared registry/cases/docs single writer. MEDIUM initially; output isolation/security and unmapped paths require FULL.
## UI_POLICY_RESULT (design only)
UX-01~09; target compact dialog, existing 36px desktop controls/44px touch tokens, no IDs, no permanent panel. Target mockup:
```text
+ 문서 출력 및 발표 ------------------------------------- [닫기]
| 페이지 경계 선택/제거 | 전체 출력 / 발표 보기
| 1 시스템 개요        |  [이전]  1 / 3  [다음]
| 2 설비 현황          |   제목 / 문단 / 병합 표
| 3 분석 결과          |   읽기 전용 페이지
| [경계 초기화]        | [인쇄 / PDF 저장]   SVG(미지원 검증 전)
+--------------------------------------------------------
```
Draft implements compact controls above preview, not exact split-pane target. SVG control omitted pending proof. Dialog focus/escape restore, IME/selection/undo, narrow widths and Korean/English/Vietnamese, feedback existing context menu non-regression, no new feedback target until contract reviewed; actual browser evidence required.
## Validation plan (AC numbers are existing AC order)
| ID | AC | Required evidence |
|---|---|---|
| I22-V01 | 1,2,4 | DOC-A NATIVE browser print baseline, EXTENDED import boundary, same OSS lock/version, DOC-B admission check and no engine in root closure |
| I22-V02 | 1,2 | pure plan coverage/order/no duplicate/invalid index/limit/UTF-8 and selected section isolation; unit actual discovery |
| I22-V03 | 1,2 | F06/F02/F12 checked projection, original/selection/undo/draft unchanged, stale/IME/reset, heading structure/merged cells/cache and link/asset explicit losses |
| I22-V04 | 1,2 | Chromium PDF via standalone vetted output surface and Playwright page.pdf, actual PDF page count/extraction A4/heading/value/merged geometry/font/clipping/screenshots; separate manual print-dialog outcome |
| I22-V05 | 1,2 | SVG vector/text/foreignObject/raster probes, offline renderer and explicit failure/loss/cost |
| I22-V06 | 1,2 | read-only presentation, add/remove/reset manual boundary, navigation, keyboard/Escape/focus, responsive widths, long/wide/tall tables and no unintended mutation |
| I22-V07 | 2,4 | F11 hostile HTML/CSS/link/src/oversize, sandbox no script/form/navigation/network, exact revision, no raw private data, no outside app requests in dev/preview/offline, existing #20/feedback/clipboard regression |
| I22-V08 | 3,4 | registry/cases/docs/regression mapping, candidate NATIVE/EXTENDED distinct from detector PASS, comparable fixture/env, effort ledger/runner evidence, #24 manual OS IME/Windows browser PDF NOT TESTED until observed |
## Budget / workflow
D5 480min cumulative candidate-specific EXTENDED effort; prior #13 41min + #20 local conservative 19min = known 60min, prior plan/handoff UNKNOWN and this effort UNKNOWN. Remaining at most 420min minus unknown (actual remaining UNKNOWN); CRITERIA #22 planned 4h is not a new allocation. 360min checkpoint, 480min stop additional development, no shortening required verification; Owner approval before overrun. Common vs candidate work, elapsed/runner separate, W07 unchanged. SINGLE (no delegates), GPT-6.2, measured model effort/token/elapsed UNKNOWN. CHATGPT_HANDOFF draft only. Local Codex reconcile cumulative time, exact branch and latest main clean checkout, then complete safe projection/print and browser/actual fixture tests, SVG feasibility. Do not treat browser HTML text as PDF result.
## Actual status / handoff
Base main 1fc9718d79e36df54efc281d3ee23309afad7c45, public repo, push/admin true, main protected=false, rulesets=[], workflow path absent, Actions runs=0; direct Actions permissions API unsupported by connector. Earlier #23 Owner confirmation and #20 exact receipt confirm Actions disabled. No settings changes. Local git ls-remote DNS failure exit 128; Node v22.16.0/npm 10.9.2 vs pinned 24.22.3/11.19.1; gh unavailable. Isolated Node --experimental-strip-types page-plan.ts 17/17 assertions using synthetic local HTML, blob SHA 33ebee56028f9dc1d99539519c6a60f151a651d5, SHA256 1d020b89e11d5ed21b00c815b0f5d19a102f822bce0d1dbc17421e3e178ab7b2. No candidate fixture or app test. Chromium 144.0.7559.96 local print-to-pdf timed out (container timeout 20s; alternate disable-gpu/no-zygote/single-process timeout exit 124); no PDF file, no page/font/visual/egress evidence. UI component and EXTENDED entry wiring draft only, no actual TypeScript/Vitest/build/browser tests. No SVG implementation. No new dependency.
Codex register issueVerification[22], cases.json exact V02/V03~V07 test titles, docs.mjs issue ledger, impact mapping, regression and manual procedure; inspect real runner (do not assume task names); QUICK then FULL --no-reuse exact actual source/lock/fixture/env/seal/exit/discovery, maintain release blockers. Commands npm run verify -- --mode QUICK --issue 22 --base <actual-base>, npm run verify -- --mode FULL --issue 22 --base <actual-base> --no-reuse. Capture sanitized PDF/page images and font inventory locally, compare with independent canonical expected values; use private raw artifacts only. NATIVE regression and actual app closure verify; no new PR/Actions/credentials/live feedback/production/GHCR. #14/#28 remain OPEN; no main push or closure before all mandatory gates or explicit scope-specific Owner acceptance. [Failure ledger](../../ISSUE_22_FAILURE_ANALYSIS.md) · [Comparison plan](../../benchmark/output/PLAN.md).

## Base drift reconciliation
Initial draft based on 1fc9718d79e36df54efc281d3ee23309afad7c45. Before ref creation detected latest main 6164e67a3a38f3f6d089f89f3f28c4cab545af99, one fast-forward #23 DOC-A GHCR publication receipt and pinned local Compose; changed README.md, docker-compose.yml, docs/ISSUE_23_FAILURE_ANALYSIS.md, docs/exec-plans/active/ISSUE_20.md and ISSUE_23.md only, no overlap with ten #22 draft files. Recreated draft tree on latest base preserving #23 receipt/digest and prior #20 scope. No main/GHCR/Compose change by #22. Actual checked source remains only isolated page-plan blob; exact project tests still pending. Codex must reconfirm latest main and candidate ancestry; if drift, integrate and reverify. I22-F07 drift event, not PASS.

## 로컬 인수 및 구현

원격 main `6164e67a3a38f3f6d089f89f3f28c4cab545af99`와 handoff `2f294819b9614d5414c1e6acad5c6c9a6a0cdf21` exact 일치, handoff가 main에서 1 커밋 앞섬을 확인했다. 독립 worktree에서 `LOCAL_ONLY/SINGLE`, 위임 0으로 진행. #20 출력 검증과 기존 NATIVE/EXTENDED 도구를 재사용했다. 시스템 Poppler는 브라우저 자동 검사에만 사용하며 앱 npm 의존성·lock 및 동결 fixture/scope를 그대로 둔다.

- I22-V01/V02: 기존 브라우저 기본 인쇄에서 NATIVE PDF를 출력했다. 출력 전용 도구는 EXTENDED bundle closure에 한정하고, 수동 section/크기·UTF-8 검사를 등록했다.
- I22-V03~V07: #20 안전한 HTML projection, 링크 이동·이미지·첨부 손실 표시, iframe sandbox 및 같은 origin CSS로 CSP를 적용했다. 폭 고정 컬럼은 미리보기와 A4에 맞게 재배치한다. 기존 dialog에 수동 경계/페이지 조작을 두고 ArrowLeft/Right와 focus를 추가했다. [실측 결과](../../benchmark/output/RESULTS.md) 및 [브라우저 검사](../../../tests/e2e/document-output.spec.ts). SVG는 독립 합성 probe에 한정했다.
- UI_POLICY_RESULT: 기존 모달·control token, 흰 읽기 전용 프리뷰, 페이지별 탐색, 선택·초안·undo의 편집기 경계를 유지한다. 390/768/1024/1440/1920px, Escape·focus 및 조합 중 차단의 자동 브라우저 증거는 [V06/V07](../../../tests/e2e/document-output.spec.ts)에 등록. 실제 Windows PDF 저장·한국어 IME는 [수동 목록](../../../tests/manual/document-output.md).
- I22-V08: Registry 및 독립 discovery, source/lock/fixture/font/Poppler/브라우저 지문, 실패 원장과 private PDF·이미지 영수증을 연결한다. 원래 AC와 W10 및 기존 #26~#28, #24/#25 Gate 유지. AGENTS 변경 N/A, GHCR/Compose/배포 승인 N/A, DOC-B #14/#28 BLOCKED. 설치·제품 코드·browser 검증 실패의 이전 이력은 유지한다.

QUICK 소스 `540b273`의 `20261204043231-49516e8a69f6`는 exit 0, SCOPED 25/25, 재사용 0, Vitest 116/116 및 Chromium dev/preview 각 50/50이다. QUICK 후 조합 상태로 iframe이 제거됐다가 복귀할 때 인쇄 준비 상태를 실제 새 iframe의 로드와 결합했다. 해당 focused 재검사 및 새 exact FULL을 별도 증거로 사용한다.

추가 NATIVE Chromium PDF F02/F12 각 1장 및 기대 표시값 누락 0, 격리 GdkPixbuf/librsvg 벡터·래스터 표시/foreignObject 0픽셀 관측을 [결과](../../benchmark/output/RESULTS.md)에 기록한다. 원시 PDF·SVG·스크린샷은 ignored/private 증거에 두었다. Windows 언어 설정에서 한국어 입력기 미등록을 확인했다. 실제 Windows 브라우저 PDF 저장과 OS IME는 NOT TESTED다.

## 실제 QUICK 및 최종 FULL

- QUICK `20261204043231-49516e8a69f6` exit 0, SCOPED 25/25, Vitest 116/116, Chromium dev/preview 각 50/50, 재사용 0, 420.25초. `npm run verify -- --mode QUICK --issue 22 --base 6164e67a3a38f3f6d089f89f3f28c4cab545af99`.
- 최종 `20261204044018-9ce8d7af87f3` exit 0, EXACT 자동 25/25, Vitest 116/116, Chromium dev/preview 각 50/50, 명령 24회, 재사용 0, 412.60초. `npm run verify -- --mode FULL --issue 22 --base 6164e67a3a38f3f6d089f89f3f28c4cab545af99 --no-reuse`. QUICK 이후 변경의 focused dev 2/2를 먼저 실행했다. FULL 영수증 `--summary` 봉인 재검산 exit 0.
- 정확 실행 SHA `8c289548238bb2d568569f81138c26485fe01c02`, base `6164e67a3a38f3f6d089f89f3f28c4cab545af99`, source 지문 `796b955f8f018088d638cf5ebbc81f004812eb4d4c3393d49f62359b33fca917`, lock `79f7153d463cfea64cc8905f5e59227d84c90382cfb7f8aa7bd544be1368e079`, fixture `f64cd1bef1dcaa4ea5b084d601f4206f3ca0672d6bff75eb3b80a7795cc700a9`, criteria `fe4f838fe83736857d8a90ec1b0e8d57a7d24e7930873526b87aad8d2d92b6b9`, registry `f45bda0ed345c8aea4d2ff9ce90b9076aa59047fc0adf4774f5730ad7c22847c`.
- WSL2 Linux x64, Node 24.22.3/npm 11.19.1, Playwright 1.65.1/Chromium 159.0.8154.6 revision 1255, Poppler 24.02.0. 환경 `895a7bb8f7d2bd06e1feca7e326e94c9eccbc26f2b9cec3351fc046ed7fb3aa7`, 봉인 `250bde180f589e8feb6f075dcd5906f95e5d90dc0374509589d6b2a02c178d6e`. 격리 dev/preview 외부 앱 요청 각각 0. stdout/stderr 896,988B, 전체 증거 677,792,913B, 요약 931B, runner LLM 0회. Agent 대화 토큰과 모델 effort는 계측 근거가 없어 UNKNOWN.
- I22-V01~V08 자동 검사 PASS. 최종 preview와 dev PDF에서 50×20 각 위치의 표시값 및 빈 셀을 재검산했다. 수동 경계, 발표 ArrowLeft/Right·Escape·focus, 조합 시작/끝 및 새 iframe, 원본 snapshot·undo/redo, 5개 viewport 증거는 동일 run에 있다. 실제 Windows 인쇄 대화상자, 한국어 OS IME는 NOT TESTED. DOC-B는 #14/#28 BLOCKED/NOT TESTED. `releaseGate=BLOCKED`. 전체 AC 4개는 미체크이며 main 반영과 #22 수동 종료는 Owner 결정 대기다.
- 누적 노력은 #13 41분 + #20 19분의 기존 계상에 #22 작업 tree 생성부터 최종 source 고정까지 계측한 경과의 보수적 상계 16분을 더했다(알려진 계상 76분). 구간 내부 대기가 포함되어 실제 후보 특화 active와 이전 미계측분은 UNKNOWN. 잔여 확정값 UNKNOWN. D5 360분 점검 및 480분 한도, W10 배점·fixture·평가 기준에는 변경이 없다.

## Owner 승인 범위 및 최신 main 통합 (2026-12-07)

Owner가 위 DOC-A 자동 검증 범위의 main 반영과 #22 수동 종료에 남은 검증을 후속 이관하도록 승인했다. 실제 Windows PDF 저장과 한국어 OS IME는 [#24](https://github.com/planner77/bm_webeditor/issues/24)에서 [수동 절차](../../../tests/manual/document-output.md)를 적용하며 NOT TESTED다. CKEditor 출력·발표 실증은 [#31](https://github.com/planner77/bm_webeditor/issues/31)에서 #14/#28 편입 수용 이후 착수한다. 원래 양 후보 기준 및 #26~#28 편입, #24/#25 최종 선정, W10/D5와 동결 fixture는 그대로 적용한다. #22의 수용 기준은 I22-V01~V08에서 이미 정의한 DOC-A 자동 검증 및 관측 손실 기록이다. 생산 수용 releaseGate는 수동 미검증 상태를 유지한다.

최신 main `1b761f9074a69a67ee5c5ffa88d6135eac6d7dac`의 #23 Compose 환경 설정 분리와 Regression Index를 유지했다. 기존 #22 검증 작업을 일반 fast-forward 가능한 별도 통합 브랜치에 적용했고, 기존 I23-F06을 문서 검사와 수동 검증 대기에 연결했다. #23 Compose 실행·재시작의 증거는 별도 상태다. 이 구간은 LOCAL_ONLY/SINGLE, 위임 0, AGENTS 및 UI 변경 N/A, GHCR 게시·로컬 배포는 별도 범위다.

## 최신 main 기준 FULL 및 통합 판정

- `npm run verify -- --mode FULL --issue 22 --base 1b761f9074a69a67ee5c5ffa88d6135eac6d7dac --no-reuse` 결과 `20261206212346-89ce56600ca4`, exit 0, EXACT 25/25, 재사용 0, 482.85초. Vitest 116/116, Chromium preview/dev 각각 50/50, 외부 앱 요청 각각 0. `npm run verify -- --summary 20261206212346-89ce56600ca4`에서 봉인을 재검산했다. I22-V01~V08의 DOC-A 자동 검사가 통과했다. 최초 통합 실행 중단은 [실패 원장](../../ISSUE_22_FAILURE_ANALYSIS.md)에 보존했다.
- 검증 커밋 `5f799fcdeafc7d0d7900b20e60442596592b4aa6`, source `a35c0fcee327c9d67c533a49d6b4ec8fac6c58bdec35edaac733a0308595b7d0`, lock `79f7153d463cfea64cc8905f5e59227d84c90382cfb7f8aa7bd544be1368e079`, fixture `f64cd1bef1dcaa4ea5b084d601f4206f3ca0672d6bff75eb3b80a7795cc700a9`, criteria `fe4f838fe83736857d8a90ec1b0e8d57a7d24e7930873526b87aad8d2d92b6b9`, registry `c35ddc52d7ae267579695b3fb360fd025b890376ac9898d2b0476e5b294918fe`, env `1c93e46c679f4fdea54342c10fbeb3ff914155a6dc83b223d30986dda95355a2`, seal `6863975f687fb11a4754accbd719e612991728aaf5ca1318bd16bef205b1f9b4`. 후속 기록 커밋은 Markdown만 포함하며 문서 무결성을 별도 확인한다.
- 새 증거의 F10 PDF는 preview/dev 각각 5장, 위치 1,000개 일치다. F06의 NATIVE와 EXTENDED는 각각 2장, F02 복합 병합과 F12 캐시 값은 각 1장이다. 발표 및 경계·선택·undo, 외부 요청 0을 재확인했다. [실측 및 산출물](../../benchmark/output/RESULTS.md#최신-main-재검증).
- Owner 수용 범위는 DOC-A 자동 검증과 관측 손실 기록이다. [#24 Windows PDF·IME](https://github.com/planner77/bm_webeditor/issues/24#issuecomment-7465176396)는 NOT TESTED이며 [#31 DOC-B](https://github.com/planner77/bm_webeditor/issues/31)는 #14/#28 편입 전 BLOCKED/NOT TESTED다. 범용 SVG 출력은 미제공이다. W10, 480분 누적 기록, 동결 기준과 #26~#28 편입 Gate 및 #24/#25 최종 Gate를 적용한다. 제품 `releaseGate=BLOCKED`. GHCR 게시·운영 배포는 이번 승인 범위 N/A다. 실제 main SHA와 수동 종료는 [#22](https://github.com/planner77/bm_webeditor/issues/22)에서 기록한다.

## 승인 후 게시 및 로컬 실행

Owner가 후속 승인한 비공개 GHCR `latest` 갱신 및 로컬 Compose 반영은 [#23 게시·운영 영수증](ISSUE_23.md#22-doc-a-게시-및-로컬-운영-반영)에 기록했다. 출력·발표의 수동 실환경 검증은 #24, DOC-B 실증은 #31에서 추적한다.
