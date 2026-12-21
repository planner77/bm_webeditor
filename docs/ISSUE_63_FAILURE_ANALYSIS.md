# Issue #63 — 실패·차단·미실행 원장

Append-only. 기준 b6d388399f895ca1eaf087b4bc04bda6a70e4f40, 2026-12-22. [Work Packet](exec-plans/active/ISSUE_63.md). 신규 검사/구현은 NOT TESTED.

| ID | 상태 | 보고/기대 및 관측 | 후속 |
|---|---|---|---|
| I63-N01 | NOT TESTED | Owner의 표 하단 커서 이동 불가 보고. 원인/환경/재현 아직 미확인. | Work Packet I63-V01~05 실제 재현·검증 및 환경·원인·수정/재검사 기록 |

아직 실제 명령/exit/fixture/env, 원인, 수정 SHA/재검증 없음. 최초 실패가 발견되면 별도 F/B ID로 추가하고 이 계획 기록을 덮지 않는다. 실환경의 미실행과 합성 PASS 구분. #24 및 #26~28의 기존 미검증/차단 보존.

## 2026-12-22 · I63-N01 후속

- I63-F01 · 기준 0.4.0 및 #60, Chromium 159, 일반 2×2·병합 HTML. 빈 문서/끝 삽입 뒤 후행 textblock이 없어 마지막 셀에서 ↓가 표 안에 남았다. 중간 표 뒤 기존 단락은 정상. c80d0e9에서 삽입 transaction과 명시적 이동을 구현했다. 공유 display를 ID 포함 원본과 비교한 첫 P0 검사 exit 1. 의도한 공개 ID 제거와 원본 동일성을 분리 검사해 exit 0. 추가 병합 fixture의 빈 두 번째 행 접근 오류(exit 1)는 실제 첫 행의 rowspan 셀로 수정했다.
- I63-F02 · 독립 QA, d4b0123. 표 전용 문서에서 ↓ 후 즉시 입력·undo 시 문단까지 사라짐(기대 단락 1, 실제 0). 최상단 표 앞 입력 경로와 50만 자 검색 projection 보호도 부족했다. b46f479에서 history 분리, 표 위 문단 명령, 길이 초과 시 상태 적용 전 거부. 첫 undo 후 1, 다음 undo 후 0, 한도 원본 유지 및 두 호스트 재검사 exit 0.

[공통 검증의 환경·지문 및 통합 결과](exec-plans/active/ISSUE_61.md) · [직접 검증](exec-plans/active/ISSUE_63.md) · 수정·재검증 소스 `b46f479533eb0a94cd60f562c188cee4f4ca7f67`. Windows 한글 IME·실제 Excel은 #24에 유지.
