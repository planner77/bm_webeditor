# Issue #5 실패·차단·미실행 원장

[Work Packet](exec-plans/active/ISSUE_5.md) · [회귀 인덱스](REGRESSION_INDEX.md). 원문은 비공개 저장소의 opaque run ID로 연결한다. 각 초기 기록 뒤에 수정 및 재검사를 덧붙인다.

### I5-F01 npm 설정 경로 충돌

- I5-V06/V10. 기준 `e9d5514`의 작업 트리, Linux/WSL2, Node 24.22.3/npm 11.19.1. run `20261201054914-b8d5e63e3671`. FULL `--no-reuse` exit 2, `install.strict` 차단, downstream 미실행. npm이 같은 설정 파일을 user/global용으로 이중 로딩했다.
- 설정 경로를 분리했다. run `20261201054938-8c27a4c99b29`의 연결·격리 설치가 모두 exit 0이었다. 별도 지문 실패는 I5-F02에 남긴다.

### I5-F02 Vite 생성 디렉터리의 설치 지문 오검출

- I5-V04/V10. 기준 `e9d5514`의 작업 트리, Node/npm/Chromium 및 loopback 네임스페이스. run `20261201054938-8c27a4c99b29`에서 25개 검사 명령이 통과했고 최종 증거는 DRIFT로 차단됐다. 프로세스 종료 코드 2. Vite가 workspace에 생성한 `.vite`/ `.vite-temp`만 담긴 node_modules 디렉터리가 설치 지문에 새로 포함됐다.
- 생성물만 담은 컨테이너를 정규화했다. 실제 패키지 바이트 변조와 생성 디렉터리를 구별하는 회귀를 추가했다.

### I5-F03 독립 검토에서 발견한 증거 및 스냅샷 검산 누락

- I5-V04/V05/V08. 초기 구현에서 독립 read-only 검토가 실제 임시 스냅샷과 영수증으로 재현했다. 스냅샷에 새 파일을 만든 뒤 검산이 true였고, 원본 없는 완료 영수증을 캐시 후보로 수용했으며, 1-byte 발췌가 26 bytes를 출력했다. warm 영수증의 원본 연결 강제와 명시적 잘못된 resume 거부도 필요했다.
- 스냅샷 전체 파일 집합과 실행 중 소스 변경을 확인한다. 필수 원본·원본 연결·sealed digest를 검증하고, 잘못된 명시적 resume을 차단한다. 발췌 byte 상한을 적용한다. timeout/cancel과 브라우저 자손 정리에는 별도 PID 네임스페이스를 사용한다.

### I5-F04 실제 제품과 Owner 수용 미실측

- I5-V03/V12. #26 보안 FAIL/엔진 실행 BLOCKED, #27/#28 엔진 실행 BLOCKED. Windows Excel·OS IME·후보 채점·성능 NOT TESTED. 후속 실환경 검증은 [수동 절차](../tests/manual/windows-excel.md) 및 각 후보 Issue에 따른다.
- 작업자 토큰/active effort 원천 계수는 확인되지 않아 UNKNOWN으로 기록한다. 실제 검사 시도 및 바이트는 [Work Packet](exec-plans/active/ISSUE_5.md)에 연결한다.


### I5-F05 Vitest 변환 캐시의 설치 지문 변경

- I5-V04/V10. 검증 source `3e494a7bcc09c15dce1f60988009756c142d97ba`, run `20261201055408-e37641e3ceee`. 25개 의무 검사와 Vitest 64/64, Chromium preview/dev 각 6/6 통과. 최종 `offline.install` 지문 변경으로 exit 2, 증거 차단. Vitest가 `node_modules/.vitest-cache`에 변환 모듈을 기록했다.
- Runner의 Vitest 수집·실행 및 집중 검사 subprocess에서 디스크 변환 캐시를 비활성화했다. 기존 테스트의 전체 수집, 실행 및 기대 목록을 유지했다.


### I5-F06 강제 종료 후 결과 대기 정체

- I5-V06. `728f9b59c92ef4270fbccc0d8bebb50c8b6e5dff`, WSL2, 실제 PID 네임스페이스. 분리된 자식 프로세스를 가진 합성 작업에 timeout을 발생시켰다. grace 타이머가 먼저 만료된 실행에서 종료 이벤트 뒤에도 Promise가 남아 Node가 exit 13과 unsettled top-level await를 반환했다.
- 강제 종료 타이머를 소진 상태로 전환한 뒤 종료 이벤트를 처리한다. SIGTERM을 무시하는 subprocess의 SIGKILL 경로와 실제 PID 네임스페이스의 분리 자식 정리를 회귀로 고정했다.


### I5-F07 자체 선언한 EXACT 범위를 영수증이 수용

- I5-V01/V05/V08. 독립 재검토에서 `3f700430ab751c05f60428b94b864c6d460362ee`의 영수증 검산이 자체 선언한 task와 case 목록을 받아들였다. 문서 한 건을 담은 축소 계획을 #5 EXACT로 표시할 수 있었다.
- 영향 분석으로 필수 계획을 다시 계산하고 등록된 case와 명령·phase·의존 증거를 검산한다. 축소 FULL 거부와 정상 QUICK 영수증, warm 원본 유실 거부를 한 회귀에서 확인한다.
- 수정을 위해 해당 source의 비교 중 실행 `20261201060216-188cb8c6c127`을 SIGTERM으로 취소했다. 실제 `CANCELLED`, exit 130, 검사 8건 통과 후 나머지 차단. 부분 원문과 초기 사건을 보존한다.


## 최종 재검사 및 원인 정정

- I5-F02에서 확인한 Vite 생성 디렉터리는 지문 정규화의 대상이다. 첫 DRIFT의 상세 파일 차이는 보존되지 않았다. I5-F05에서 설치 지문을 변경한 별도 Vitest 디스크 캐시를 재현하고 실행에서 비활성화했다.
- 최종 소스 `789e30daf8e64ea625dece0522d6ae955ff89293`의 FULL cold `20261201060430-e49ab1ad069e`는 exit 0, 필수 25/25, Vitest 66/66 및 Chromium 6+6이었다. 같은 source의 VERIFY·baseline·warm과 세부 재검사 및 잔여 범위는 [실행 결과](architecture/VERIFICATION_RUNNER_VALIDATION.md)를 따른다.

## I5-F04 계측 정정 및 OWNER_FINAL 연결 (2026-12-01)

최초 I5-F04의 UNKNOWN 및 제품 미실측 원문을 유지한다. [실제 검증 §동일 범위 효율 비교](architecture/VERIFICATION_RUNNER_VALIDATION.md)의 Codex 세션 스냅샷(2026-12-01T06:07:27.092Z)으로 작업자 누적 토큰이 추가 확인되었다: Manager 입력 11,516,573(캐시 입력 11,327,104 포함), 출력 82,246, 총 11,598,819; Independent QA 입력 1,495,265(캐시 입력 1,446,016 포함), 출력 5,437, 총 1,500,702; 합계 13,099,521. suite별 Agent 토큰·active effort 시간은 여전히 UNKNOWN이며 실행별 Runner LLM 호출은 0이다. 각 조건 단회 비교, cold 49.56초/warm 40.24초, subprocess 24→12; raw와 요약 바이트 차이를 토큰 절감률로 해석하지 않는다.

[Owner FINAL](https://github.com/planner77/bm_webeditor/issues/5#issuecomment-7303310411)로 I5-F04 중 Owner 수용 절차를 충족했다. 허용 Linux/WSL2 Runner Foundation만 수용. #26 FortuneSheet 보안 FAIL/실행 BLOCKED, #27 Univer 및 #28 CKEditor GPL 편입·실행 BLOCKED/OPEN 유지. 실제 Windows Excel·OS IME·후보 제품 채점·성능 NOT TESTED. #4 v1-rev1 51그룹/220단위/100점 및 anchor·분모 유지. GHCR/운영 배포·제품 선정 미승인. 실환경 후속 [수동 절차](../tests/manual/windows-excel.md) 및 개별 Issue에 따른다. 초기 실패/취소/미실행은 삭제하거나 제품 PASS로 바꾸지 않는다. 종료 검토에서 새 로컬 테스트 실행 없음; 검증 소스와 문서-only 원격 변경을 대조했다.
