# Issue #61 — 실패·차단·미실행 원장

Append-only. 기준 b6d388399f895ca1eaf087b4bc04bda6a70e4f40, 2026-12-22. [Work Packet](exec-plans/active/ISSUE_61.md). 신규 검사/구현은 NOT TESTED.

| ID | 상태 | 보고/기대 및 관측 | 후속 |
|---|---|---|---|
| I61-N01 | NOT TESTED | 신규 설치 환경의 Compose 기동/복원 및 충돌 재현 미실행. | Work Packet I61-V01~05 실제 재현·검증 및 환경·원인·수정/재검사 기록 |

아직 실제 명령/exit/fixture/env, 원인, 수정 SHA/재검증 없음. 최초 실패가 발견되면 별도 F/B ID로 추가하고 이 계획 기록을 덮지 않는다. 실환경의 미실행과 합성 PASS 구분. #24 및 #26~28의 기존 미검증/차단 보존.

## 2026-12-22 · I61-N01 후속

- I61-F01 · 통합 d4b0123 첫 verify는 I63-F02 검토로 126,486ms에 의도적으로 중지(exit 143). 마이그레이션 하위 검사는 종료까지 확인했다. 해당 실행은 수용 근거에서 제외했다.
- I61-F02 · GitHub CLI 2.45의 --slurp 미지원으로 최초 권한·태그 조회 exit 1. 같은 모든 페이지를 --paginate --jq로 파싱해 재검사 exit 0. Actions 예외 사용 없음.

[공통 검증의 환경·지문 및 통합 결과](exec-plans/active/ISSUE_61.md) · [직접 검증](exec-plans/active/ISSUE_61.md) · 수정·재검증 소스 `b46f479533eb0a94cd60f562c188cee4f4ca7f67`. Windows 한글 IME·실제 Excel은 #24에 유지.

I61-F02 재확인 · 권한·Actions·main 및 태그 충돌 재조회 8,025ms exit 0. 운영 전환 전 최신 digest 사전 점검 exit 0. 운영 이전 단일 버전 문서는 보존하고 별도 합성 문서의 두 버전 저장으로 이력 검사를 수행했다.
