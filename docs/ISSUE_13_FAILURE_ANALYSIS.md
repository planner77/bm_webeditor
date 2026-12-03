# Issue #13 실패·미검증 원장 (append-only)

2026-12-04 PLAN. [Issue #13](https://github.com/planner77/bm_webeditor/issues/13) · [Work Packet](exec-plans/active/ISSUE_13.md) · [비교 계획](benchmark/doc-tiptap-extended/PLAN.md). 조사 base 322d99c6d086112040dc24eae9bf134eb87017c2. 이번 계획 단계 신규 실행/FAIL 없음. 아래는 미측정 및 선행 실제 손실의 연결이지 #13에서 새로 발견된 실패나 해소 주장 아님.

| ID | 관련 시험 및 선행 이력 | 현재 상태 및 후속 |
| --- | --- | --- |
| I13-F01 | V03~09,V13; I8-F06; I12-F01/F02 | NOT TESTED — EXTENDED 실제 값/서식/control/clipboard 개선 미측정. #8 NATIVE 실제 손실/안전 거부는 유지. |
| I13-F02 | V11,V14; I8-F08 | NOT TESTED — EXTENDED 대형 저장/복원 미측정. #8 500×20 0/5와 1MiB cap 유지. |
| I13-F03 | V15,V16; I8-F01,I12-F04,I17-F01 | NOT TESTED — 실제 Windows Excel/OS IME 및 비교 전후 미실행. #13 별도 Owner 승인 없이 manual release/close gate 해제 금지. |
| I13-F04 | V01,V02,V12,V13,V17; I8-F03/F09,I12-F03,I7-F03 | NOT TESTED — 신규 mode graph·feedback·보안·runner 등록/실행 미수행. #26 security FAIL/runtime BLOCKED, #27/#28 BLOCKED/OPEN은 기존 상태 보존. |
| I13-F05 | V10,V17; I8-F06 | NOT TESTED — TOC/일반 서식·실제 비용/예산·paired 결과 미측정. #8 제약 및 #20/#22/#24/#25 조건 유지. |

실행 후 source/fixture/env/command/exit/case/expected/actual/cause/impact/fix/retest/remaining risk를 append. 실패를 지우거나 원래 값을 덮어쓰지 않는다. actual candidate FAIL과 검출 성공 구분. 신규 ID와 registry/docs checker/Regression Index 연결. raw 업무 자료/clipboard/credentials/로그 공개 금지.
