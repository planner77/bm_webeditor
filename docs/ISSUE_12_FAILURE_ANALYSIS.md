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
