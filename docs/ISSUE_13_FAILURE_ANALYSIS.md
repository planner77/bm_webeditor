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

## 개발 검사 이력 — 2026-12-04

출발 main `d237c3fc96ff7bd910121bc5801f8c308aae3b44`, 동결 F01~F06/F10/F11, WSL2/Linux Chromium dev, Node 24.22.3/npm 11.19.1. 아래 개발 검사 소스는 최종 봉인 전 변경 중이었으며 최종 영수증과 구분한다.

| Failure ID | 최초 절차 및 실제 결과 | 수정·재검증 및 잔여 위험 |
| --- | --- | --- |
| I13-F04 | 기본 셸 Node 22.14.0/npm 11.10.0에서 `npm ci --ignore-scripts --strict-peer-deps`, exit 1(EBADENGINE). | 기존 로컬 24.22.3/11.19.1 도구 사용, 동일 저장소 strict 도구 버전으로 설치 성공. |
| I13-F04 | `npm run lint`, exit 1. 신규 lazy entry의 source 검사 정규식에 잘못된 역참조가 들어가 정상 두 경로도 거부했다. | literal 두 entry로 다시 제한하고 적법·금지 예시 검산. source 및 production closure 검사 exit 0. |
| I13-F04 | Chromium 개발 검사 6개 중 V01/V02 timeout. EXTENDED 로컬 접수는 저장됐으나 공개 미리보기의 저장 대상 재검증은 legacy NATIVE만 재구성해 PUBLIC_REVIEW를 반환했다. | 저장된 mode를 동일 server resolver로 검증하고 route는 출력에서 제외. 이후 Chromium 미리보기 및 합성 승인 회귀 실행. 실제 GitHub 등록은 별도 미실행. |
| I13-F01 | 같은 개발 검사 V05의 글꼴 계산을 외부 span에서 읽어 굵기/기울임을 잘못 판정했다. 다음 검사에서 출력 CSS 따옴표 및 동결 border 폭을 테스트가 잘못 기대했다. | 실제 텍스트 노드의 computed style과 동결 속성/브라우저 CSS를 대조. targeted V05 통과. 실제 Excel 서식 적용은 V15에서 확인. |
| I13-F05 | 초기 V10 검사에서 `f06.headings`의 레벨을 heading ID로 해석해 고정 oracle 대조가 실패했다. | 고정 레벨·본문 및 `parents`의 실제 anchor ID를 각각 대조. V10 이동/빈 제목 정리/undo targeted 통과. |
| I13-F04 | Vitest 최초 전체 105/106, exit 1. `validateAdmission`이 #13의 기존 `@bm/exchange` workspace edge까지 lock 변경으로 차단했다. | #8 정확 지문을 유지하고 기존 workspace edge 한 줄만 추가된 #13 정확 지문을 검증 범위에 포함. 기존 pin 변조 입력과 #26~#28 상태는 같은 규칙으로 차단하며, unit에서 한 줄 제거 후 #8 SHA를 검산한다. |
| I13-F02 | V14 최초 paired 개발 실행에서 50×20 및 500×20 각 warm-up 3, n=30/5. NATIVE 500×20 새 저장 0/5, EXTENDED 새 저장/복원 5/5. | #8 한도와 과거 0/5 증거 보존. 수치 확정은 FULL의 모드별 합성 영수증을 사용한다. |
| I13-F03 | V15/V16 실행 없음. 신뢰 가능한 Windows Excel 양방향 관측·OS IME 관측 영수증 없음. | 원본 수동 절차와 #24 연결 유지. Owner의 #13 범위 결정 전 main/release/close BLOCKED. |
| I13-F01 | #17 캐시 projection 연결 직후 Chromium V06, exit 1. 편집기에서 F04 안전 캐시 입력을 INVALID로 거부했다. | revision-port의 model-scoped 선택과 public `projectTable`의 Range 인자를 구분해 수정했다. #17 공개 인터페이스와 원래 위험 수식 차단을 보존한다. |
| I13-F04 | 첫 QUICK 시도 exit 130. staged whitespace 검사에 걸려 커밋이 생성되지 않았지만 다음 셸 줄의 Runner가 시작돼 해당 프로세스에 SIGINT로 취소했다. | EOF 공백을 제거하고 커밋 이후에만 명령을 계속하는 셸에서 동일 QUICK을 재실행한다. 중단된 영수증은 완료 증거로 사용하지 않는다. |
| I13-F01 | QUICK `20261203153827-1e4eb76dd2c1`, V14 dev/preview에서 grant 적용 전 Ctrl+V가 브라우저 permission gate에 먼저 도달했다. 두 브라우저 검사 각각 35/36, 붙여넣기 BLOCKED, 기존 원본 불변. | 권한을 실제 조회하고 승인된 상태에서만 준비 안내를 표시한다. Chromium 사용자 동작으로 권한 요청을 처리하며 실제 붙여넣기 이벤트가 도착하기 전 표를 적용하지 않는다. QUICK 재검증. |
| I13-F04 | 같은 QUICK license.inventory exit 1. 외부에서 재사용한 Node 바이너리 경로 옆에 npm 라이선스 도구의 pacote/tar가 없었다. egress 두 검사는 브라우저 선행 실패로 BLOCKED. | 정확 Node/npm을 표준 bin/lib 경로에 로컬로 배치하고 resolver를 검산했다. 기존 감사·inventory·격리 검사에 환경 교체 후 재실행을 적용한다. |
| I13-F05 | QUICK `20261203154607-d10812c263fe`, I13-V12. Preview에서 DOM 조합 문자열을 확인했지만 이전 저장 안내가 남아 즉시 reload 후 마지막 저장 문단만 복원됐다. dev 36/36, preview 35/36, 전체 23 PASS/1 FAIL/1 BLOCKED, exit 1. | 조합 중 상태 및 이동 보호를 분리하고 종료 후 확정 문자열의 실제 초안 commit을 검증한다. synthetic Chromium 증거와 V16 실제 OS IME는 별도다. |
| I13-F01 | V04 보충 preview 검사에서 병합 셀의 상자 중앙을 클릭해 이웃 편집 위치가 선택됐고, 기대 21개 대신 C1 분할 결과 20개 anchor가 감지됐다. | 기준선과 같은 실제 셀 문단을 클릭해 선택을 고정하고 A1 분할 및 행 추가/undo를 재검증한다. |

## 최종 자동 재검증 — 2026-12-04

- I13-F01/F02/F04/F05의 재검사. 대상 Preview/dev 각각 3/3 및 코드 `8f3ef0921f76cda5ab87fe183e09f243d998bba0` FULL `20261203155733-fd49338cbc59`, exit 0, 25/25, reuse 0. F01~F06/F10/F11 fixture 및 Chromium/Node/lock/명령/봉인은 [비교 결과](benchmark/doc-tiptap-extended/RESULTS.md)에 있다. F10 대형 저장은 두 환경에서 NATIVE 0/5와 EXTENDED 5/5가 각각 관측됐으며, NATIVE의 이전 손실 이력을 유지한다.
- I13-F03 V15/V16은 NOT TESTED다. DOM·합성 CDP·권한 확인으로 Windows Excel 및 실제 OS IME 경험을 판정할 수 없으므로 release/main/close는 BLOCKED다. [수동 절차](../tests/manual/windows-excel.md)와 [Owner 결정](exec-plans/active/ISSUE_13.md#게이트-및-인계)을 따른다.

- I13-F05 정제 레코드 작성 중 최초 로컬 검사 exit 1. 추출 도구에서 동일 run의 F01 NATIVE attachment 본문을 제외해 비교 레코드 작성을 차단했다. F01 NATIVE 관측을 원래 첨부에서 포함하도록 수정했고, 재검사에서 12개 모드별 레코드 및 중복·모드·환경 불일치 판정이 통과했다. FULL 영수증과 제품 source는 동일하다.

## Owner FINAL 범위 승인 — 2026-12-04

I13-F03의 V15/V16은 각각 NOT TESTED다. Owner는 [#13 로컬 합성 검증과 손실 기록의 반영·수동 종료 범위](exec-plans/active/ISSUE_13.md#11-owner-final-승인--2026-12-04)를 승인했다. [#24](https://github.com/planner77/bm_webeditor/issues/24)에서 같은 수동 절차와 제품 gate를 적용한다. 자동 검출 PASS와 #8의 NATIVE 손실 이력은 [비교 결과](benchmark/doc-tiptap-extended/RESULTS.md)에 연결한다.
