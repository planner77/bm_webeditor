# #66 실패 및 재검사 이력

I66-N01 · 2026-12-22 기준 25d2c01, 신규 범위 NOT TESTED. [Work Packet](exec-plans/active/ISSUE_66.md). 기존 회귀와 미실측 #24 유지.

## 2026-12-22 · I66-N01 후속

초기 25d2c01의 제목은 최대 34px에 상하 여백 각 16px이고 세부 도구는 본문을 아래로 밀었다. 개발판에서 제목 높이 38px 이하, 메뉴 전후 편집면 y 좌표 동일, Esc 닫힘, 기존 분할·병합과 상세 서식 대화상자를 검사했다. `python3 tests/integration/organize.py`와 `python3 tests/editor/browser.py` 직접 실행 exit 0. [공통 증거](exec-plans/active/ISSUE_64.md).

## 0.6.0 · 2026-12-22

I66-F01 · Linux X11 격리 한글 입력기 검사에서 일반 브라우저 검사와 기본 테스트 포트가 겹쳐 EADDRINUSE 및 잘못된 세션 로그인 401로 중단됐다. BM_IME=1 tests/editor/browser.py exit 1, 3106ms. 빈 loopback 포트를 BM_EDITOR_TEST_PORT로 지정해 한글 입력기와 일반 편집기 검사를 순차 실행했다. 각각 exit 0, 9095ms와 18324ms. 제품과 테스트 코드 변경 없음. Windows 한글 IME와 실제 Excel 미검증 유지. [공통 근거](exec-plans/active/ISSUE_64.md#060-검증과-운영-전환).
