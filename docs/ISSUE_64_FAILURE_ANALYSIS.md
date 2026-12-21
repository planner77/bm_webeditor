# #64 실패 및 재검사 이력

I64-N01 · 2026-12-22 기준 25d2c01, 신규 범위 NOT TESTED. [Work Packet](exec-plans/active/ISSUE_64.md). 기존 회귀와 미실측 #24 유지.

## 2026-12-22 · 로컬 개발판

- I64-F01 · 기준 25d2c01 위 첫 구현, 합성 트리, Linux Chromium 159. `python3 tests/integration/organize.py` exit 1, 7100ms. 이동 위치를 이름으로 선택해야 하는데 select의 정확한 label 탐색이 5초 후 실패했다. 폴더 위치와 이동 위치를 각각 명시적인 접근성 이름으로 구분했다. 같은 검사 exit 0, 7973ms. 위치 선택, 순환 차단, 실제 포인터 이동을 재검사했다.
- I64-F02 · 독립 코드 검토에서 패널 최대 폭이 40vw로 제한되는 화면에서도 보조기술에 420px로 표시되는 문제를 확인했다. viewport 변경 시 실제 허용 폭과 현재값을 다시 계산했다. 5폭·키보드·드래그 재검사와 함께 [최종 증거](exec-plans/active/ISSUE_64.md)를 확인한다.
