# #41 실패·차단·미검증 기록

[Work Packet](exec-plans/active/ISSUE_41.md) · [이전 계약](architecture/SOLO_41_MIGRATION_TOOL.md) · [회귀 인덱스](REGRESSION_INDEX.md)

2026-12-20 · 문서 설계 기준 main `96375380b034bbcef24adff912d9786dbb76d379`. 구현/fixture/운영 데이터 실행 없음. 아래는 실제 고장 관측이 아닌 미실행/차단 기록이다.

- I41-N01 · AC1~4 V04-01~07/V05-01~07 · NOT TESTED. 실제 CLI, 독립 oracle, crash/space/lock/data mutation, v0/v1 복귀, 브라우저/Docker, 공급망 및 독립 QA는 로컬 구현 후 실행한다. source/fixture/env/명령/exit/elapsed는 실행 전 미수집. 기존 #38~40 증거를 V04/V05 성공으로 전용하지 않는다. v0 태그 정리 후 초과 등 비호환은 실제 fixture로 재현할 예정이며 운영 데이터에서 발생했다고 주장하지 않는다.
- I41-B01 · #36 역할 호출 / V05-07 · 선행 실호출 미검증. [#36 기록](exec-plans/active/ISSUE_36.md)에서 TOML/config/read PASS, prompt-input bwrap 제한 BLOCKED, 실제 role invocation NOT TESTED. 로컬 Codex에서 실제 지원 모델·설정 및 read-only QA 역할을 확인한다. 미확보시 독립 검토와 완료 gate BLOCKED. 이 문서 작업은 SINGLE(0 위임).
- I41-B02 · 원격 설정 · Actions permissions 및 적용 rules API는 연결 도구 제한으로 직접 조회 불가(HTTP 400). main protected=false, rulesets 0, admin/push true, runs 0 및 #40 최신 로컬 disabled 확인 기록을 대조했다. Owner가 이번 문서만 기존 #40 기록 사용 및 일반 FF를 승인했다. 실제 구현 후 원격 gate는 새로 직접 확인해야 한다.
- I41-N02 · 운영 전환 NOT TESTED/미승인. 0.1.0 고정 digest 유지, 0.2.0/latest v0 연결 금지, 운영 DB/볼륨/.env/이미지 미변경; #40 종료 보류, #48 및 별도 Owner 전환/쓰기 Gate 유지. #24 실제 Windows 및 #26~28 gate 유지.

실제 실패/취소/차단은 신규 ID에 AC/case, source/fixture/env, 명령/exit, 기대/실제/원인, 영향, 수정, 재검사/잔여 위험을 append-only 기록한다. 원장에 실제 데이터·key/hash·raw logs 금지.
