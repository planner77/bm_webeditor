# DOC-A EXTENDED 비교 계획 — #13 (실행 전)

[Work Packet 및 I13-V01~V17](../../exec-plans/active/ISSUE_13.md) · [NATIVE 원본 결과](../doc-tiptap-native/RESULTS.md) · [CRITERIA](../CRITERIA.md) · [FIXTURES](../FIXTURES.md) · [#8 실패](../../ISSUE_8_FAILURE_ANALYSIS.md) · [#13 원장](../../ISSUE_13_FAILURE_ANALYSIS.md).

2026-12-04 PLAN; 결과/점수/순위 없음. 기준 #8 Owner 승인 commit 3bf0af46b3a6d2f0b90989e763027fa8e85e8e45, 실제 상세 관측 run 20261202154933-d7d3d49dd12f. #13 착수 조사 source 322d99c6d086112040dc24eae9bf134eb87017c2. v1-rev1 고정 51그룹/220단위/6 anchor/9 gates 및 분모 문서 54.5/조합 100. 동결 파일 그대로. NATIVE historical을 덮어쓰지 않고 최신 #13 정확 source에서 동일 장비/브라우저/프로필/fixture·criteria/lock 상태의 mode별 독립 run을 수집한다. 기존 관측과 다르면 원인·source/env 차이 기록. 동일 브라우저 fresh context·초안·clipboard 초기화(원본 백업), 실행 순서 기록/동일 warm-up, 동일 원본 및 범위. 교차 모드 snapshot 재사용 금지. 변경된 storage/성능 경계는 명시. 합성 엔진 증거와 실제 Windows Excel 별도.

| Fixture/항목 | #8 관측 (합성) | EXTENDED 목표 | 판정 단위 |
| --- | --- | --- | --- |
| F01 | 24/25 값, D2 공백 소실 | 25/25 | 모든 표시값·anchor/span/위치, blank/type 별도 |
| F02 | 25 positions/18 anchors 정상 | 동일 정상, 범위/undo/저장 | 구조 100%, 부가 기능 분리 |
| F03 | font/RGB/marks/paragraph align/112·84px 등 부분 보존 | 기존 속성별 90% 목표 | 고정 attribute/방향 전체, 실제 DOM/Excel; missing not N/A |
| F04 | 안전 subset 보존, 전체 formula-like literal 입력 거부 | 안전 literal 및 표시값 exact, metadata provenance, 위험식 거부 | 원본/cached/표시/타입·날짜 시스템 분리 |
| F05 | 3 control cell 변화, TSV 문단 | controls exact/표 구조 | 8 positions/quotes/Unicode, 원본·재복사 |
| F06 | H1~H6/TOC 대부분 정상, cut 후 빈 제목, 첨부 제한 | 구조 이동·개요/일반 서식 회귀 | 고정 headings/parents/targets/formats, 후속 #20 |
| F10 50×20 preview | 30/30 저장, load/paste/edit p95 29.70/137.49/24.38ms | 기존 성능 목표 및 정상 저장 | 30회 + warmup 3; median/p95 |
| F10 500×20 preview | 0/5 새 저장, load/paste max 208.40/1062.24ms | 5/5 저장·복원, 기존 5s 목표 | ≥5회 + warmup 3; median/max; 저장 완료 및 실제 복원 |
| F11 | 위험 HTML/수식/과대 입력 거부, egress 0 | 안전 유지, literal safe export | 독립 위험 사례/원본 불변/실제 egress 0 |
| Windows Excel/OS IME | NOT TESTED | 실제 두 mode 측정 | I13-V15/V16, #24 실환경 |

F10 성능 값은 #8 기록의 특정 환경(WSL2 Ubuntu/Chromium), 현재 #13 재실행 결과 아님. 비교 구간은 event→DOM+data 정합, 저장 성공 receipt→실제 reload 검증. 기존 native sessionStorage sync API와 EXTENDED async IDB 완료를 동일 의미로 비교하되 별도 API 시간 표시. 동등하지 않은 지연/장비/환경은 개선율 산출하지 않는다. 성능 허용 목표 일반 2s load/paste, 100ms edit p95, 대형 5s load/paste/save/restore. 실패 표본 포함하고 삭제 금지. 후보 미지원/안전 거부/원본 보존/실제 변환 손실을 구분.

## 관측 및 결과 기록 (예정)

validateBenchmarkResult/createResultLedger/scoreRubric 기존 계약 사용. SYNTHETIC_ENGINE 실제 editor+fixture only, CONTRACT_TEST productEvaluation=false, WINDOWS_EXCEL actual observer/procedure only. #8의 합성 기록은 productEvaluation=false였으며 실제 최종 채점 전 증거 요건 충족 여부를 먼저 확인. #13 합성/실환경은 독립 record/ledger, original source/fixture/criteria/env/engine/mode/direction/unitId/actual/expected/metrics/losses/failureId/evidence/command/exit/observer/procedure/artifact hash. 미관측은 schema대로 actual/metrics/loss 없는 사유; FAIL/UNSUPPORTED=관측 0, BLOCKED/NOT TESTED/UNKNOWN=U. 고정 rubric 문서 54.5와 조합 100의 S, [S,S+U], coverage를 실제 근거 확보 후 산출; 최종 점수·순위·선정 금지(필수 미검증 상태). 90% style 목표/감점과 100% 값/구조/핵심 값 무변조, 편집/복원/heading/TOC/IME·보안·안정성 hard gates를 구분.

| Run ID / mode / case / direction | Source+lock+fixture+env | oracle/단위 | 실제 | status/loss/failure | 증거 |
| --- | --- | --- | --- | --- | --- | --- |
| 실행 전 | 미수집 | 동결 기준 | 미측정 | NOT TESTED | 없음 |

## 8h active effort 기록 (예정)

| 시점/actor/model | packet/활동/산출물 | 후보 특화 분 | 공통 분·근거 | 누적/잔여 | LOC/dep/test delta | runner elapsed/token |
| --- | --- | ---: | --- | --- | --- | --- |
| 실행 전 | PLAN 배분은 Work Packet 참조 | UNKNOWN | UNKNOWN | 착수시 확인 | UNKNOWN | UNKNOWN |

480분 상한, 360분 경고, 추가 구현 별도 Owner 승인. 공통 작업/runner 실행·대기/user/elapsed 분리. 테스트 작성 및 버그 수정 후보 비용 포함, 필수 검증 축소 금지. 기존 W07 effort 식 유지. 원시 evidence/clipboard/업무 자료/credential 비공개. 실제 결과는 이 디렉터리 RESULTS.md 및 schema-valid 정제 결과로 추가; 이 계획을 실측으로 변경하지 않는다.

### 실제 실행 기록

[모드별 정제 결과](RESULTS.md) 및 [검증된 결과 레코드](RESULTS.json)에 실제 FULL 합성 관측을 보관한다. 이 계획의 동결 기준, fixture, anchor 및 분모를 적용했다.
