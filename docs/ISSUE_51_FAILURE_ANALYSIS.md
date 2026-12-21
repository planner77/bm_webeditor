# #51 실패와 재검사

- I51-F01 · 0bc7b49 기반 #51 작업본, 합성 AI01-04, Chromium 153. python3 tests/ai/browser.py exit 1 (7813 ms). 중첩 label에 option 텍스트까지 포함되어 정확한 label 탐색이 실패했다. 접근성 트리의 combobox 이름으로 검사한다.
- I51-F02 · 같은 작업본, AI01-01, Docker Compose 5.5.1. python3 check-docker.py --run exit 1 (41493 ms). config JSON은 달러 기호를 이중 이스케이프해 forced-off의 표시명 비교가 실패했다. 출력 표현을 복원하고 실제 재생성 후에는 API의 원래 표시명과도 대조한다.
- I51-F01/F02 재검사 · #51 첫 구현 커밋, tests/ai/browser.py 4337 ms, check-docker.py --run --image 동일 6fd2e6cf… 99975 ms 모두 exit 0. 26개 설정 대조와 실기동·CA·재생성·복귀 통과. 실제 사내 환경은 별도다.
- I51-F03 · #54 통합 중 독립 QA AI01-02/03 정적 검토. 정상 200 JSON 또는 SSE에 모델이 인증값·주소를 그대로 반사하거나 error와 choices를 함께 보내면 화면에 노출될 수 있었다. 결합한 답변에 키·서버 주소가 있거나 오류를 동반하면 폐기한다. 무버전 기한 초과의 기존 502도 유지한다.
- I51-F03 · profiles.test.mjs 4/4 exit 0 (1691 ms). 합성 키·접속 주소의 200 반사와 혼합 오류 응답을 JSON·SSE에서 거절했다.
