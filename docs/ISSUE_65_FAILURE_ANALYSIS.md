# Issue #65 — 실패·차단·미실행 원장

Append-only. 기준 b6d388399f895ca1eaf087b4bc04bda6a70e4f40, 2026-12-22. [Work Packet](exec-plans/active/ISSUE_65.md). 신규 검사/구현은 NOT TESTED.

| ID | 상태 | 보고/기대 및 관측 | 후속 |
|---|---|---|---|
| I65-N01 | NOT TESTED | Owner의 전체 화면 흑백 반전 보고 및 폭 개선 요청. 실제 브라우저/OS 재현 미확인. | Work Packet I65-V01~04 실제 재현·검증 및 환경·원인·수정/재검사 기록 |

아직 실제 명령/exit/fixture/env, 원인, 수정 SHA/재검증 없음. 최초 실패가 발견되면 별도 F/B ID로 추가하고 이 계획 기록을 덮지 않는다. 실환경의 미실행과 합성 PASS 구분. #24 및 #26~28의 기존 미검증/차단 보존.

## 2026-12-22 · I65-N01 후속

- I65-F01 · 0.4.0 및 #60의 shell 배경 투명, 작성/집중 폭 상한 860/1320px. Windows Chrome·Edge의 0.4.0 전체 화면 배경 검정으로 재현. d7bc1d4에서 배경과 기본 글자를 명시하고 읽기와 작성 폭을 분리했다. 최종 5폭·테마·고정 색상 및 픽셀 검사 exit 0. 수동 Windows IME·Excel은 #24 NOT TESTED 유지.

[공통 검증의 환경·지문 및 통합 결과](exec-plans/active/ISSUE_61.md) · [직접 검증](exec-plans/active/ISSUE_65.md) · 수정·재검증 소스 `b46f479533eb0a94cd60f562c188cee4f4ca7f67`. Windows 한글 IME·실제 Excel은 #24에 유지.
