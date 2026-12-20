# #40 실패 및 미검증 기록

[Work Packet](exec-plans/active/ISSUE_40.md) · [상세 설계](architecture/SOLO_40_PERSISTENCE.md) · [회귀 인덱스](REGRESSION_INDEX.md)

2026-12-20 · 기준 main `6032fce93a536441547521fa723a840fddeadd95` · 문서 계획만. #40 제품 코드·fixture·DB·이미지의 실제 실행 실패는 아직 관측하지 않았다.

- I40-N01 · AC1~4 / V03-01~13 · NOT TESTED. 이번 작업에서 소스와 기존 보고를 대조했으나 새 API/DDL/트랜잭션·독립 검토·브라우저/Docker 및 로컬 실행은 Codex 구현 후 필수다. source/fixture/env/명령/exit/시간은 실행 전 미수집. [V03 세부](exec-plans/active/ISSUE_40.md) 참조. #38/#39 PASS는 이전 증거로 유지하고 #40 PASS로 전용하지 않는다.
- I40-B01 · 원격 설정 확인 · Actions permissions API 연결 도구의 허용 경로 제한(HTTP 400); 실제 활성화 설정 직접 재조회 불가. main 보호 없음, rulesets 0, admin/push, runs 0 및 #39 최신 로컬 비활성 기록 확인. Owner가 이번 문서만 해당 기록 사용 및 일반 FF를 명시 승인함. 후속 구현의 원격 설정 재확인 의무와 미승인 게시/종료 금지는 유지한다.

구현 중 실패/취소/차단은 새 ID와 source·환경·명령/exit·기대/실제·원인·수정·재검사를 append-only로 기록한다. #33/#34/#38/#39 원장과 #24~#28 미검증 조건은 변경하지 않는다.
