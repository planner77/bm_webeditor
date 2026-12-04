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
