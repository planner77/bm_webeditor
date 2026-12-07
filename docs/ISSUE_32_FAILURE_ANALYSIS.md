# Issue #32 실패·차단·미실행 원장

[Issue #32](https://github.com/planner77/bm_webeditor/issues/32) · [Work Packet](exec-plans/active/ISSUE_32.md) · [Regression Index](REGRESSION_INDEX.md)

2026-12-08, base 9b8cff705bdf1998c8ebfdd654f3f07eda6f7da0, ChatGPT handoff, SINGLE. 다음은 실제 관측과 미실행 기록이며 app/release PASS를 주장하지 않는다. append-only; Codex가 이후 실제 source/fixture/env/command/exit 및 재검사 증거를 추가한다.

| ID / case | expected → actual | 원인·영향·재검사 |
| --- | --- | --- |
| I32-F01 / V01,V09 | pinned Node 24.22.3/npm 11.19.1 및 실제 Vitest → Node 22.16.0/npm 10.9.2, 실제 Vitest NOT TESTED. git ls-remote exit 128 (DNS) | repo clone/의존성 설치 불가. 같은 테스트 본문의 import 한 줄만 node:test로 치환, 6/6 exit 0; 구문 검사 2/2 exit 0. 정확 Vitest/전체 runner 대체 불가. Codex pinned strict install 및 actual tests/FULL 필요. |
| I32-F02 / V02–07,V09 | 실제 UI·Vite·artifact·browser·security → NOT TESTED | 기존 repo 코드 정적 조사 및 순수 helper 작성만. 구현 연결/asset·marker negative/UX/egress/admission/feedback 검사 필요; 기존 실패와 #24 OS IME/Excel 조건 보존. |
| I32-F03 / V08,V10 | Docker build/smoke/GHCR latest 및 registry digest → NOT TESTED/NOT PUBLISHED | docker/gh CLI 없음, direct GitHub DNS 실패. 실제 exact source·image audit·SBOM·OCI/version/marker/UI·pull smoke 및 previous digest rollback 검증 필요. main 미변경. |
| I32-F04 / V10,V12 | 관리자 설정·cleanup 확인 → Actions permission API 미지원, classic protection 세부 403; main protected false, rulesets []/runs 0/actor push true | handoff는 기존 Owner Actions 비활성 확인 및 #23 영수증 근거. Codex 현재 관리자 설정 재확인; 권한/설정 불명확 시 main/publish 중단. Owner host의 worktree/volume 미접근; 삭제하지 않음. |
| I32-F05 / V08,V09 | #28 독립 경계/기본 Docker context 음성 검사 → #28 OPEN/BLOCKED, 기존 #28 V07 실패 별도 유지 | 기본 build context/actual supplied lock/image에서 미편입 후보 제외 확인, #28과 단일 writer 조정. #32만으로 #28 편입/법적 승인 불가. |

실제 실행 범위: 로컬 합성 metadata 검사만. fixture 제품 평가 해당 없음(동결 기준 유지); source code Git blob 기대는 Work Packet 참조. 모든 AC 미체크, #32 OPEN. GHCR/운영 배포/Owner FINAL 미수행.
