# Issue #12 실패 및 미실행 원장

개발 초기 source는 `2cfb4508123bd107452284455ae68c8d18592e51` 기반 dirty 상태로 개별 지문 미수집(UNKNOWN). 합성 F01~F05/F11 및 별도 음성 입력, Node 24.22.3 / npm 11.19.1 / Linux WSL2, Playwright 1.65.1 Chromium r1255. 후속 증거는 [Work Packet](exec-plans/active/ISSUE_12.md)을 따른다.

### I12-F01 병합 경계 및 CR 엔티티

- I12-V03/V08, `npm run test:unit -- tests/unit/feedback tests/unit/clipboard`, exit 1. row group을 넘는 병합이 통과했고, HTML 규격 파서가 serializer의 CR 숫자 entity를 복구 가능한 오류로 분류하여 왕복이 거부됐다. 독립 검토에서도 row group 및 두 MIME 간 보호 표식 확인 필요를 지적했다.
- row group 경계를 검사하고 정확한 CR reference만 예외 처리한다. 보호 표식이 있는 anchor만 TSV prefix 차이를 인정한다. [회귀 검사](../tests/unit/clipboard/adapter.test.ts).

### I12-F02 Chromium harness와 안전 복사 경계

- I12-V09, preview Chromium exit 1. Vite lib 출력이 배열로 반환되는 경로를 누락했고, 다음 시도에서 test HTML/JS 응답에 UTF-8 charset이 없어 entity 테이블을 브라우저가 잘못 해독했다. 기존 pass/fail 원본을 보존한다.
- read-only 검토에서 브라우저 쓰기 진입점이 임의 payload를 허용하고 CSS 해석 작업량에 빈틈이 있음을 확인했다. 쓰기 진입점에서 중립 표를 안전 직렬화하고, CSS는 선형 블록 검사·selector index·누적 범위를 적용한다. 실제 시트 엔진 연결은 별도다. [Chromium harness](../tests/e2e/clipboard.spec.ts).

### I12-F03 신규 생산 의존성 NOTICE 차이

- I12-V11, `node scripts/inspect-foundation-licenses.mjs .local/license-issue-12`, exit 1. 기존 공지에는 새 parse5 및 entities exact release의 조항이 없어 생성 공지 비교가 실패했다. 정확 tarball과 전체 inventory 증거를 보존하며 [NOTICE](../THIRD_PARTY_NOTICES.txt)에 MIT/BSD-2-Clause 원문을 반영했다. 의존성 수정/편입 gate 우회 없이 Runner에서 재검사한다.

### I12-F04 실제 Excel 및 제품 검증 미실행

- I12-V09/V11/V12. Windows Excel 왕복, 실제 OS IME, 후보 점수와 성능 NOT TESTED. #26~#28 실제 엔진 실행은 BLOCKED. 합성 ClipboardEvent, Linux Chromium, 독립 Oracle 결과와 구분한다. #13~#16 후보별 baseline/연결과 #24 실환경 절차가 후속 범위다. [Windows 절차](../tests/manual/windows-excel.md).

## 최종 재검증 연결 및 Owner 수용 event (2026-12-01; append-only)

[Codex MAIN_PUSHED 보고](https://github.com/planner77/bm_webeditor/issues/12#issuecomment-7305402243), [검증·구현 커밋](https://github.com/planner77/bm_webeditor/commit/a580d389bd305614ff77e155a5d6da4fe43ca44c). `npm run verify -- --mode FULL --issue 12 --base 2cfb4508123bd107452284455ae68c8d18592e51 --no-reuse`, run `20261201082801-b5828e90cc31`, EXACT/ELIGIBLE, exit 0, 25/25 task, Vitest 86/86, Chromium preview/dev 각각 12/12, reuse 0, audit 전체/production 권고 0, 양 환경 NetLog 외부 앱 요청 0, elapsed 46.900초. 봉인 SHA-256 `f199f6e2a3aa7df96d1f5ed1793fe9706718832cc36e46aad474cc1bbb8c3e97`.

I12-F01/F02/F03: 병합/CR, harness/쓰기/CSS, NOTICE 문제의 수정 후 최종 전체 등록 검사 성공 보고 연결. 공통 manifest/lock·Git drift·queue fallback에 대한 실패/차단은 [I6-F04](ISSUE_6_FAILURE_ANALYSIS.md#i6-f04-최초-두-quick-preflight-차단)에 유지; 이전 exit 1/2, BLOCKED 및 DRIFT 보존.

I12-F04: 실제 Windows Excel 왕복/OS IME/제품 점수·성능 NOT TESTED; #13~#16 실제 엔진 연결은 각각 NATIVE 기준선 및 편입 Gate 이후, #17 교환/참조 및 #24 실환경은 별도. #26 FortuneSheet 보안 FAIL/실행 BLOCKED, #27 Univer 라이선스 및 #28 CKEditor GPL 편입·실행 BLOCKED/OPEN 유지. #4 v1-rev1 51그룹/220단위/100점·anchor·분모 및 F01~F12 canonical fixture, NATIVE 기준 유지. 실제 Windows Excel·OS IME·후보별 제품 점수/성능 NOT TESTED; 미편입 shell은 실엔진 PASS 아님. GHCR/운영 배포/제품 선정 미승인(N/A). Owner의 공통 범위 수용이며 새 테스트 실행·private raw 확인·후속 제품 검증의 PASS 전환이 아니다. 실제 종료 receipt는 [Issue #12](https://github.com/planner77/bm_webeditor/issues/12) 참조.
