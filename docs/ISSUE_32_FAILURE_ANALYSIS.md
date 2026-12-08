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

## 로컬 구현 중 최초 실패

| ID / case | expected → actual | 원인·영향·재검사 |
| --- | --- | --- |
| I32-F06 / V04–07,V09 | 로컬 #32 구현 중 `npm run typecheck` exit 1, 신규 E2E의 `process`에 TS2591 | 프로젝트 TS 구성의 Node 전역 범위 제한. 테스트가 Runner의 실제 baseURL 포트에서 dev/preview를 판별하도록 변경했다. 핀 Node 24.22.3/npm 11.19.1, 합성 기본 화면. 신규 의존성 및 TS 범위 변경 없음. 최종 재검사는 Work Packet에서 연결한다. |
| I32-F07 / V01,V09 | `npx vitest run tests/unit/build-info` exit 1, discovery 0 | 기존 Vitest의 MJS 경로에 handoff 테스트 디렉터리가 빠져 있었다. 기존 include에 build-info를 추가했고 동일 명령에서 9/9 exit 0을 확인했다. |
| I32-F08 / V03–06,V09 | Chromium dev focused 실행에서 Node JSON import 속성 누락으로 discovery 0, 수정 후 첫 실행 2/4 | JSON import 속성을 추가했다. 실패한 두 케이스는 loading Workspace에서 연 버전 팝오버가 실제 편집기 마운트 때 닫히는 전환을 기다리지 않았다. 실제 editor readiness와 의도적으로 지연/실패시킨 loading 검사를 구분한다. 초기 명령과 실패 요약은 비공개 보존한다. |
| I32-F09 / V05 | 독립 검토의 실제 390px Chromium 캡처에서 팝오버가 topbar를 가렸다. trigger 하단 129px, 패널 시작 6px. | 초기 CSS anchor의 암시적 대상과 inset fallback 불일치. 명시적 anchor, 분리한 top/right, 열릴 때 닫기 버튼 포커스와 실제 패널 경계 검사를 추가했다. |
| I32-F10 / V09,V11 | 소스 `0e6c7a19708eda1750ebaae91e4125f962fc58ac`, QUICK `20261207233911-bf52039901a9` exit 1, 1 FAIL·24 BLOCKED | docs checker가 I32-F05의 축약 표기를 인정하지 않았고, #27/#28 Issue의 후속 본문이 base에서 고정한 영수증과 달라 설치를 차단했다. 개별 연결을 추가했고 실제 두 Issue의 최신 OPEN 및 편입 차단 상태 확인 후 영수증 해시를 갱신했다. 기존 판정·평가·gate 조건을 유지한다. Node 24.22.3/npm 11.19.1. |
| I32-F11 / V09 | 소스 `5c201fe5151a78a968b03aae82eb74f302ee75b8`, FULL `20261207234008-43454bd00a80` exit 1, 219.518s. `license.inventory` exit 1, 단위 124/125, preview 54/54. 소스 감시 이벤트로 egress 및 dev 차단. | 초기 Node 도구 배치에서 라이선스 도구의 공식 npm 내부 경로를 찾지 못했다. Docker 빌더와 같은 공식 Node/npm 배치에서 `pacote`/`tar` 확인. 기존 I17-V10이 5초 제한을 초과해 환경을 고정한 개별 재검사로 1/1을 확인했다. 작업 중 Git 조회가 인덱스에 접근했고 Runner는 최종 파일 해시 차이 없이 `sourceEvents`를 차단했다. 이후 CPU 고정, tracked/인덱스 작업 없이 전체를 재검사한다. 첫 결과를 릴리스 근거로 사용하지 않는다. |

## 최종 재검사 이벤트

- I32-F01/F02/F06/F07/F08/F09/F10/F11 → 소스 `e5a428e191b3d1793cfdf023a7a19a4e03c986a6`, Node 24.22.3/npm 11.19.1, Chromium 159.0.8154.6, 기존 timeouts로 `20261207234521-43f72f266b5c` FULL EXACT exit 0, 25/25. 단위 125/125와 Chromium dev/preview 각 54/54, egress 외부 앱 요청 0. 첫 QUICK/FULL과 독립 검토 결과는 위 항목에 보존한다.
- I32-F03/F04/F05 → `sha256:71c669bb08f127f048aa6753f6e907e75ac682ec43adf0149422276c3e1c9418`를 SHA와 latest로 pull, 각 OCI/화면/SQLite smoke exit 0. 실행 전 실제 push 권한·보호·Actions 설정을 확인했다. 기본 Docker 컨텍스트에서 미편입 후보 합성 표식을 제외했고 제공 이미지 lock/파일에서 세 후보 제외를 확인했다. #28의 독립 라이선스·실제 제공 검증과 원래 V07 결과를 유지한다.
- 이번 릴리스의 실환경 Excel·OS IME는 #24에서 NOT TESTED다. 운영 배포는 승인 범위 외이며 미실행이다. 실패·실측 원문은 비공개 증거에 보존했다.

## 운영 단계 재검사

- 2026-12-09 KST. 승인 digest pull 및 실제 Compose cutover, 백업 바이트 대조와 Chromium 운영 smoke PASS. 운영 SQLite 파일은 0개로 실제 DB 무결성 검사는 N/A, 별도 합성 쓰기·재시작 복원 PASS. 기존 실패 및 #24 실제 Excel·OS IME 미실행은 그대로 추적한다. [운영 배포 영수증](exec-plans/active/ISSUE_32.md#7-로컬-운영-배포-및-owner-final)
