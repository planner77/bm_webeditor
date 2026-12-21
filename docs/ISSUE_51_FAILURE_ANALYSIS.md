# #51 실패와 재검사

- I51-F01 · 0bc7b49 기반 #51 작업본, 합성 AI01-04, Chromium 153. python3 tests/ai/browser.py exit 1 (7813 ms). 중첩 label에 option 텍스트까지 포함되어 정확한 label 탐색이 실패했다. 접근성 트리의 combobox 이름으로 검사한다.
- I51-F02 · 같은 작업본, AI01-01, Docker Compose 5.5.1. python3 check-docker.py --run exit 1 (41493 ms). config JSON은 달러 기호를 이중 이스케이프해 forced-off의 표시명 비교가 실패했다. 출력 표현을 복원하고 실제 재생성 후에는 API의 원래 표시명과도 대조한다.
- I51-F01/F02 재검사 · #51 첫 구현 커밋, tests/ai/browser.py 4337 ms, check-docker.py --run --image 동일 6fd2e6cf… 99975 ms 모두 exit 0. 26개 설정 대조와 실기동·CA·재생성·복귀 통과. 실제 사내 환경은 별도다.
