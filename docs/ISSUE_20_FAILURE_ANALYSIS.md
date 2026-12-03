# Issue #20 — append-only failure / untested ledger (DOC-A)
2026-12-04. Base 838087be0f806589886d362e9b3d01e98bdbd9d2; F06/F12/F11 frozen, exact local project environment not available. [Work Packet](exec-plans/active/ISSUE_20.md).
| ID | case/AC | status | expected / actual / cause / impact / next |
| --- | --- | --- | --- |
| I20-F01 | V01-V12 / AC1-4 DOC-A | BLOCKED | git ls-remote https://github.com/planner77/bm_webeditor.git refs/heads/main exit 128: Could not resolve host github.com. Node 22.16.0/npm 10.9.2 instead of pinned Node 24.22.3/npm 11.19.1. No exact checkout/install/runner/browser. Local Codex checkout and rerun all gates. |
| I20-F02 | V01-V12 / AC1-4 DOC-A | NOT TESTED | Product code not integrated; source-only preliminary asset probe standalone 21/21 assertions (different runtime, not actual Vitest or image decode). Exact source, fixture, environment, command/exit, actual test counts, safety/loss/UX observations and failure retests pending. |
| I20-F03 | DOC-B / AC1-4 | BLOCKED | #14/#28 OPEN; no CKEditor installation/mount/bundle/runtime/benchmark. Admission/Owner and legal gate before work. Whole Issue remains OPEN. |
| I20-F04 | V10/V12 / AC4 | NOT TESTED | Real browser/pointer/OS IME and #24 Windows Excel actual evidence pending; #8/#13 scope-specific approval does not waive this gate. |
| I20-F05 | V11 / AC3-4 | UNKNOWN | Previous #13 PLAN effort and this work's active minutes/token count unmeasured. Known #13 41 minutes; no reset to 480 or estimated PASS. Reconcile cumulative ledger prior to further coding. |
No fix/retest or product acceptance recorded. Maintain original #8/#13 losses, #26-28 gates, actual #18/#19 pair and #24/#25 conditions. Actual code changes must append events, link to regression index and register actual tests; don't overwrite this record.

### I20-F06 — source drift (initial candidate publication stopped)
Initial base 838087be0f806589886d362e9b3d01e98bdbd9d2, current d1942b9668677d37b62b2090333aea79ef052e1e. First branch creation stopped before writing a ref. Comparison: README.md, docker-compose.yml, ISSUE_23.md only; no shared path overlap. Reconciled candidate against current main; no project tests rerun/claimed. Further drift requires local Codex re-check; exact FULL still NOT TESTED.

### I20-F07 — 초기 로컬 검사 오류

- DOC-A NATIVE/EXTENDED, V02~08/V12. base `d1942b9`, handoff `a3619c1` 위 개발 tree, frozen F02/F06/F12, WSL2 / Node 24.22.3 / npm 11.19.1 / Playwright Chromium. `npm run typecheck` exit 1에서 Markdown serializer의 Node/JSONContent 타입과 테스트의 Node API 타입·F02 oracle 필드가 불일치했다. 첫 `BM_E2E_DEV=1 npm run test:e2e -- tests/e2e/document-export.spec.ts --reporter=line` exit 1, 6/7: F02 oracle에서 실제 필드 `topology` 대신 존재하지 않는 `merges`를 사용했다. serializer에 JSON을 전달하고 테스트 지원 코드를 Node 전용 모듈에 두었으며, 동결 oracle의 25개 위치/18개 anchor/머리글을 검사한다.
- V01, `node scripts/inspect-foundation-licenses.mjs .local/issue20-licenses`에서 새 production 패키지가 NOTICE에 빠져 기존 NOTICE와 불일치(exit 1). 검사기가 확보한 exact upstream 라이선스가 반영된 NOTICE로 갱신했다. FULL에서 inventory와 NOTICE를 다시 검산한다.

### I20-F08 — 이미지 뒤 첨부 테스트의 선택 위치

- DOC-A EXTENDED, V06~08, I20-F07과 같은 런타임과 F06. 두 번째 focused Chromium 검사는 exit 1, 6/7. 이미지 삽입 뒤 Control+Home으로 이동할 때 브라우저 선택이 이미지 노드에 남는 경우 첨부를 거부했다. 제품은 빈 커서 위치에만 삽입한다. 테스트에서 실제 문단을 클릭해 위치를 지정하고, 거부 메시지를 문서 파일 영역에서 확인하도록 수정했다. 재검사 결과는 Work Packet에 연결한다.
- 후속 개발 실행은 8/8이었으나 v1 마이그레이션/중단 주입에서 이미 중단된 transaction을 다시 중단시키는 페이지 오류가 관측됐다. 테스트가 `abort()` 직후 강제 예외를 추가로 던졌던 원인이다. 실제 `add` request 생성 뒤 transaction을 중단하는 절차로 수정하고 페이지 오류 0건을 회귀 단언으로 추가했다.

### I20-F09 — 첫 QUICK에서 source 이벤트 검출

- DOC-A 양쪽 모드, V12. WSL2/Node 24.22.3/npm 11.19.1, HEAD `a3619c1` 위 staged 구현, 동결 fixture. `npm run verify -- --mode QUICK --issue 20 --base d1942b9668677d37b62b2090333aea79ef052e1e`, run `20261203213454-1b7d96a4e8b0`, exit 2. 25개 필수 task 중 16 PASS, 나머지 실행 차단. Unit 111/111. 무결성 검사에서 실제 최종 해시 불일치 없이 source watch 이벤트가 감지됐다. 실행 중 별도 Git 상태 조회의 index 갱신 가능성이 있어 발생 원인은 추정이다. 이후 commit을 먼저 고정하고 runner 수행 중 작업 트리 및 index 조작을 중단했다. 이 run의 evidence를 최종 판정에 재사용하지 않는다.

### I20-F10 — QUICK의 E2E discovery 등록 형식 불일치

- V12, 양쪽 모드, source `863cfe8`, WSL2/Node 24.22.3/npm 11.19.1, 동결 fixture. QUICK run `20261203213601-cd8b1a5d03ac` exit 2, 19/25 PASS. dev/preview discovery 양쪽에서 새 9개 테스트를 발견했으나 등록 tuple에 Playwright project 필드 `""`가 빠져 서로 다른 ID로 비교됐다. 두 browser 실행과 두 egress 검사가 차단됐다. 등록에 실제 project 필드를 추가했으며 기존 검사 목록과 엄격한 집합 비교를 유지했다.

### 재검사 및 미검증 상태

- I20-F01/F02/F06/F07/F08/F09/F10: 고정 source `f83d26f4f2c5ca5f5e0823cb294702b45945300a`, 동결 fixture, WSL2/Node 24.22.3/npm 11.19.1/Chromium 159.0.8154.6에서 QUICK exit 0, EXACT FULL --no-reuse exit 0. 25/25, Vitest 111/111, browser dev/preview 각 45/45. 실제 명령·지문·봉인은 [Work Packet](exec-plans/active/ISSUE_20.md#최종-로컬-검증-및-반영-판정)에 기록했다.
- I20-F07 후속 도구 관측: 로컬 컨테이너 build와 기존 smoke는 성공했으나 추가 CSP assertion이 HTML의 `&#39;` 인코딩에 포함된 세미콜론을 정책 구분자로 처리해 첫 명령 exit 1. 같은 이미지의 실제 CSP를 인코딩된 속성으로 비교하도록 고쳐 DOC-A와 Hub 양쪽 재검사 exit 0.
- I20-F08 추가 브라우저 probe: 첫 CLI 실행은 기본 Chrome 바이너리 부재(exit 1). 설치된 Chromium 바이너리로 실행한 뒤 quota 검사의 초기 상태 대기 조건을 보정했다. 최종 합성 probe exit 0, ID 충돌·개수/byte 한도·digest 불일치·stale import 5/5. 실제 OS 디스크 quota 소진은 NOT TESTED.
- I20-F03/F04/F05: DOC-B는 #14/#28 미편입으로 BLOCKED, 실제 한국어 OS IME 및 Windows Excel은 NOT TESTED. 합성 검사는 제품 적합성·실환경 검사를 대체하지 않는다. 이전 PLAN/handoff effort 실측 부재, 확정 누적/잔여 UNKNOWN. Owner 검토 대기, main 반영 BLOCKED.

- I20-F04 후속 인계: Owner가 환경 제약과 최종 구현 후 피드백 계획을 확인했다. [#24 테스트 목록](../tests/manual/windows-excel.md#owner-실행-목록)을 보강했다. Excel NOT TESTED와 실제 OS IME NOT TESTED를 별도로 기록한다.

- I20-F03/I20-F04 후속 Owner 승인: DOC-A의 자동 검증 범위로 #20을 반영·종료한다. CKEditor는 [#30](https://github.com/planner77/bm_webeditor/issues/30)으로 이관하고 #14/#28 편입 전 BLOCKED/NOT TESTED를 유지한다. 실제 한국어 OS IME와 실제 Excel은 [#24](https://github.com/planner77/bm_webeditor/issues/24)의 별도 실환경 항목이며 각각 NOT TESTED다. 이번 결정으로 이전 실패 또는 미실행 상태를 PASS로 바꾸지 않는다.
