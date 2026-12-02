# Issue #8 실패·미검증 원장 (append-only)

2026-12-03 PLAN. [Work Packet](exec-plans/active/ISSUE_8.md), [Issue #8](https://github.com/planner77/bm_webeditor/issues/8), 조사 base `eaebdb18359c989d16e8f683ba906193bdbccdbf`. 실제 테스트 실행 전이며 신규 실측 FAIL은 아직 관측되지 않았다. 아래는 기존 상태에서 이어지는 미검증 기록(실패 확정 아님). 실행 후 actual command/exit/fixture/env/expected/actual 및 cause/fix/retest/잔여 위험을 append한다. 최초 기록 삭제 금지.

| ID | 범위/관련 검증 | 현재 상태/사유 | 후속 |
| --- | --- | --- | --- |
| I8-F01 | I8-V13/V14, AC2/3/4, I3-F06/I4-F02/I6-F03/I12-F04/I17-F01 | NOT TESTED — 실제 Windows Excel 및 OS IME 이번 계획 단계 미실행; fixture/환경/명령/exit는 실행 전 미수집 | 실제 Windows 절차 및 exact 증거, 없으면 Owner 종료 판단; #24 gate 유지 |
| I8-F02 | I8-V01~V12/V15, AC1/2/4/5 | NOT TESTED — #8 실제 엔진 기능/패키지 확장/성능/손실/runner 신규 scope 미실행; 공식 문서는 exact install 증거 아님 | 실제 설치·case 등록 및 FULL, 독립 oracle, 결과 기록; #13 NATIVE 재실행 기준선 |
| I8-F03 | I8-V01/V11/V15, AC4/5 | #26 security FAIL / runtime BLOCKED, #27/#28 BLOCKED(기존 편입 상태); 실제 다른 후보 미실행 | 관련 gate 유지, DOC-A만 평가; 원래 실패 보존 |

공개 저장소에는 합성/정제 정보만, raw clipboard/업무자료/credential/로그 금지. 위 ID는 초기 미실행/기존 편입 추적용이며 실제 새로운 발견 실패는 별도 ID/event로 추가한다.
