# Issue #22 — append-only failure / not-run ledger
2026-12-04 | DRAFT_NOT_VERIFIED | base 1fc9718d79e36df54efc281d3ee23309afad7c45
| ID | Case / AC | Status | Evidence, impact and next action |
|---|---|---|---|
| I22-F01 | V08 / AC4 | BLOCKED | local git ls-remote exit 128 DNS; Node 22.16.0/npm 10.9.2 vs pinned 24.22.3/11.19.1; gh absent. No app install/typecheck/Vitest/build/FULL. Local Codex exact checkout and runner. |
| I22-F02 | V04/V06/V07 / AC1,2 | BLOCKED | Chromium 144.0.7559.96 isolated HTML print-to-pdf timeout 20s, alternate --disable-gpu --disable-dev-shm-usage --no-zygote --single-process timeout exit 124; no PDF output, GPU/DBus errors seen, precise root cause UNKNOWN. Actual PDF/page/font/merge/clipping/render/no-egress NOT TESTED; retry in pinned environment, no PASS. |
| I22-F03 | V05 / AC1,2 | NOT TESTED | SVG vector/text/foreignObject/raster not implemented or measured; do not label unsupported until evidence. |
| I22-F04 | V01 / AC1,2 | BLOCKED | DOC-B #14/#28 OPEN; no actual engine install/mount, output or scoring. |
| I22-F05 | V03/V06/V07/V08 / AC2,4 | NOT TESTED | Draft preview/wiring and proposed Vitest tests unexecuted, sandbox/CSP/runtime/IME/feedback/actual Windows browser tests pending; no PDF UI success claim. |
| I22-F06 | V08 / AC3,4 | UNKNOWN | active effort/token/elapsed uncollected; prior known #13 41 + #20 19 = 60min plus unknown; enforce cumulative 480, no new budget. |
Candidate-specific losses not yet measured. The isolated page-plan 17/17 assertions are not a project runner or PDF result. Source, fixture and environment for subsequent actual observations must be captured; preserve each first failure and correction event.

I22-F07 / V08: main drift 1fc9718d79e36df54efc281d3ee23309afad7c45 → 6164e67a3a38f3f6d089f89f3f28c4cab545af99; #23 release receipt and Compose-only changes, no overlap; recreated draft on new base. Project validation remains NOT TESTED; no main/GHCR writes by #22.

### I22-F08 — 프로덕션 정책 아래의 인쇄 CSS

인계 소스의 `srcdoc`에 인라인 인쇄 CSS가 있었다. 프로덕션 편집기에서 상속되는 `style-src 'self'`는 해당 style 요소를 허용하지 않는다. 실제 인쇄 CSS를 같은 origin의 Vite 자산으로 분리하고 미리보기에서 stylesheet 로드를 확인한다. 대상 재검사는 V03/V04/V06/V07 dev·preview에 연결한다. [CSP의 srcdoc 정책 상속](https://www.w3.org/TR/CSP/#security-inherit).

I22-F08 후속 개발 검증. 고정 Node 24.22.3/npm 11.19.1, Playwright Chromium 1255에서 첫 focused dev 실행은 exit 1(2/5). Vite dev가 CSS URL 뒤에 `?no-inline`을 붙여 경로 검사에서 거절됐다. 고정 asset URL의 개발 suffix를 제거해 CSS를 로드했고 두 번째 실행에서 PDF 증거를 만들었다. 두 번째 실행은 exit 1(4/5). 발표 진입 버튼이 비활성화되며 focus가 바깥으로 이동해 ArrowRight가 동작하지 않았다. 항상 focus 가능한 페이지 조작 요소로 이동한 뒤 세 번째 focused dev 실행 exit 0(5/5). 최종 QUICK/FULL에서 두 배포 모드와 전체 회귀를 별도 실행한다.

### 로컬 재검사 결과

- I22-F01/F02/F05/F07/F08: source `8c289548238bb2d568569f81138c26485fe01c02`, base `6164e67`, 동결 F06/F02/F12/F11/F10, WSL2 및 고정 Node/npm/Chromium에서 최종 FULL `20261204044018-9ce8d7af87f3` exit 0. dev/preview 각 50/50 및 실제 PDF 바이트·글꼴·페이지 증거로 초기 Chromium timeout과 CSS/focus 문제를 재검증했다. 실제 Windows 인쇄 앱의 PDF 저장과 OS 한국어 IME는 NOT TESTED로 남긴다.
- I22-F03: 합성 SVG 벡터 텍스트와 래스터를 Chromium/librsvg에서 렌더링했다. `foreignObject`는 Chromium에서 표시됐고 librsvg에서 0픽셀이었다. 임의 문서용 SVG 출력은 미제공이며 범용 호환 및 제품 점수는 미확정이다.
- I22-F04/F06: DOC-B #14/#28 편입 대기와 이전 effort 미계측 상태를 유지한다. 480분 누적 한도와 #26~#28 Gate에는 변경이 없다. 로컬 이번 구간의 계상 및 [최종 증명](exec-plans/active/ISSUE_22.md#실제-quick-및-최종-full)을 연결했다.

I22-F07 후속 통합. #23 환경변수·Compose 문서 반영으로 main이 `6164e67`에서 `1b761f9`로 이동했다. Regression Index의 두 이력을 보존하고 I23-F06의 수동 대기 및 문서 연결을 등록했다. 새 base에서 검증한 결과를 별도 기록한다. I22-F04는 #31로, I22-F02/F05의 실제 Windows PDF·IME 미실행은 #24로 이어진다.

I22-F07 통합 재검사. 새 base `1b761f9`에서 FULL `20261206212141-cadaebb158c8`이 Chromium preview 단계 중 SIGTERM(exit 143)으로 종료됐다. 봉인 및 완주 결과가 없어 CANCELLED로 기록한다. 종료 신호의 발생 원인은 UNKNOWN이다. 동일 source `5f799fc`를 재사용 없이 다시 검사한 FULL `20261206212346-89ce56600ca4`는 exit 0, EXACT 25/25였다. [재검사 명령·지문·봉인](exec-plans/active/ISSUE_22.md#최신-main-기준-full-및-통합-판정). DOC-A 자동 결과만 확인했으며 I22-F02/F05의 [실제 Windows PDF·IME](https://github.com/planner77/bm_webeditor/issues/24#issuecomment-7465176396)와 I22-F04의 [DOC-B](https://github.com/planner77/bm_webeditor/issues/31)는 이관 상태를 유지한다.
