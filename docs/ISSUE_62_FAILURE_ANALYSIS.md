# Issue #62 — 실패·차단·미실행 원장

Append-only. 기준 b6d388399f895ca1eaf087b4bc04bda6a70e4f40, 2026-12-22. [Work Packet](exec-plans/active/ISSUE_62.md). 신규 검사/구현은 NOT TESTED.

| ID | 상태 | 보고/기대 및 관측 | 후속 |
|---|---|---|---|
| I62-N01 | NOT TESTED | 새 rich 기본 생성 및 기존 Markdown 회귀 미실행. | Work Packet I62-V01~05 실제 재현·검증 및 환경·원인·수정/재검사 기록 |

아직 실제 명령/exit/fixture/env, 원인, 수정 SHA/재검증 없음. 최초 실패가 발견되면 별도 F/B ID로 추가하고 이 계획 기록을 덮지 않는다. 실환경의 미실행과 합성 PASS 구분. #24 및 #26~28의 기존 미검증/차단 보존.

## 2026-12-22 · I62-N01 후속

- I62-F01 · 0.4.0 합성 저장 후 과거 rev로 새 공유를 발급하려던 추가 검사 exit 1, 기대 200/실제 409. 현재 rev 발급으로 고치고 고정 링크와 모든 이전 rev를 별도 검증했다. V02 추가 복원 검사에서 닫힌 서식 대화상자까지 세어 exit 1. dialog[open]으로 실제 모달 닫힘과 원본을 대조해 exit 0.

[공통 검증의 환경·지문 및 통합 결과](exec-plans/active/ISSUE_61.md) · [직접 검증](exec-plans/active/ISSUE_62.md) · 수정·재검증 소스 `b46f479533eb0a94cd60f562c188cee4f4ca7f67`. Windows 한글 IME·실제 Excel은 #24에 유지.
