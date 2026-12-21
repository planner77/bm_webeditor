# #66 실패 및 재검사 이력

I66-N01 · 2026-12-22 기준 25d2c01, 신규 범위 NOT TESTED. [Work Packet](exec-plans/active/ISSUE_66.md). 기존 회귀와 미실측 #24 유지.

## 2026-12-22 · I66-N01 후속

초기 25d2c01의 제목은 최대 34px에 상하 여백 각 16px이고 세부 도구는 본문을 아래로 밀었다. 개발판에서 제목 높이 38px 이하, 메뉴 전후 편집면 y 좌표 동일, Esc 닫힘, 기존 분할·병합과 상세 서식 대화상자를 검사했다. `python3 tests/integration/organize.py`와 `python3 tests/editor/browser.py` 직접 실행 exit 0. [공통 증거](exec-plans/active/ISSUE_64.md).
