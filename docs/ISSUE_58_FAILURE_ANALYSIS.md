# #58 호스트·MCP 실패 기록

d5435e5 기반 합성 작업본, Chromium 153, Node 24.22.3. [실행 기록](architecture/SOLO_50_AI_VALIDATION.md#후속-구현-검증)

- I58-F01 · AI08. tests/ai/host-browser.py 초기 두 실행에서 Playwright가 설정 함수의 반환값을 재실행해 시험 인스턴스가 추가됐다. 설정 코드를 블록 안에서 실행한다.
- I58-F02 · 독립 QA에서 Web Component의 host 또는 documentKey를 제거할 때 이전 AI 호출과 UI가 남는 문제를 발견했다. 기존 핸들을 파기하고 화면을 비우도록 수정했다. 진행 중 제거와 늦은 응답을 두 속성 모두 대조했다.
- 재검사 · 4a48fa2, 2945d6a에서 MCP 6건과 React·일반 HTML 검사 exit 0. 수정 직후 호스트 브라우저 3043 ms. 공용 서버는 열지 않았다. 실제 외부 시스템의 인증·전송 계층은 NOT TESTED.
