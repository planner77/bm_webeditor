# 비교 평가 계약 v1 — Owner 승인 기준

- 상태: D4/D5/D6 승인; D10 후보별 편입 보충 개정 rev1(2026-12-01), 평가 v1 점수/분모/필수 gate 변경 없음. 수치·가중치·hard gate는 초기 비교 기준으로 채택, 실측 아님. #4에서 세부 case/독립 oracle/checklist/정성 anchor를 최초 후보 실측 전에 고정·검증했고 [Owner FINAL](https://github.com/planner77/bm_webeditor/issues/4#issuecomment-7298570696)로 수용했다.
- 근거: [Issue #2](https://github.com/planner77/bm_webeditor/issues/2), [제안](https://github.com/planner77/bm_webeditor/issues/2#issuecomment-7282212407), [Owner 승인](https://github.com/planner77/bm_webeditor/issues/2#issuecomment-7282401533), [DESIGN.md](../../DESIGN.md) §6.
- 변경은 Owner 결정·버전·영향 후보/fixture·재검증 범위를 기록한다. 결과 확인 후 사후 분모/목표 조정 금지.

## 1. 조합 평가 100점

| ID | 항목 | 배점 |
| --- | --- | ---: |
| W01 | Excel → 에디터 | 15 |
| W02 | 에디터 → Excel | 15 |
| W03 | 문서 표 편집/병합·분할 | 15 |
| W04 | 제목 구조/TOC | 10 |
| W05 | 스프레드시트/통합 | 20 |
| W06 | 일반 문서 서식 | 5 |
| W07 | 개발·UI 확장성/성능 | 10 |
| W08 | 커뮤니티/성숙도 | 5 |
| W09 | 라이선스/폐쇄망 | 3 |
| W10 | PDF/SVG/페이지 발표 | 2 |
| 합계 | | 100 |

### 1.1 배점 분해
- W01/W02 각각 15 = 문서 표 7.5 + 실제 시트 7.5. 각 7.5 안에서 값 30%(2.25점), 행열/병합 구조 30%(2.25), 표현 가능한 유형 15%(1.125), 주요 서식 25%(1.875). F01~F05 고정 기대값/속성·범위. 문서 표는 표시값/텍스트 의미 보존, 수식 계산은 시트 평가. F07/F08 수식·참조도 시트에서 별도 확인.
- W03 = 병합/분할 7.5 + 행열 삽입/삭제/너비·고정 header 3.75 + undo/redo·저장 3.75.
- W04 = semantic H1~H6 5 + TOC 계층/갱신/이동 5.
- W05 = 수식/재계산·참조·다중 시트 10 + 정렬/필터/고정/채우기/데이터 검증/조건부 서식 5 + 조합별 표↔시트/참조·revision·손실 5.
- W06 = R09/F06 고정 일반 글 서식 항목 통과율(5).
- W07 = 추가 노력 4 + 공개 API/유지보수 3 + UX/성능 3. 추가 노력 normalizedScore = max(0, 1 - 실제 후보 특화 active effort / 승인 budget). 공통 개발/결정적 테스트 시간은 분리. 조합 점수 내 문서·시트·통합 노력 배분, UX/성능 내부 체크리스트와 정성 anchor는 #4에서 사전 고정하며 이 기준을 변경하지 않는다.
- W08 = 최근 release 1 + 최근 12개월 활성 기여 1 + 이슈 대응 1.5 + 보안 정책/수정·유지보수 1.5. 동일 기간/조회일/표본 및 observable anchor #4 확정. Star 단독 판정 금지.
- W09 = license/NOTICE 1.5 + offline 1.5.
- W10 = PDF 0.75 + SVG 0.75 + 수동 페이지/발표 0.5. R13 XLSX feasibility는 별도 기능/비용 표, 추가 배점 없음. R16/R17 공통 비교 환경 품질은 후보 점수 제외.

## 2. 필수 합격 gate (D4)
| 검사 | 기준 |
| --- | --- |
| 값/행열/병합 anchor·span/범위 | 필수 100%, 여분/누락 0 |
| 텍스트/핵심 값 | 선행 0·긴 ID·사용자 값 의도치 않은 변조 0 |
| 편집·복원 | 병합/분할, undo/redo, 저장/복원 필수 시나리오 100%, 데이터 손실 0 |
| 구조적 문서 | 의미론적 H1~H6, TOC 계층/갱신/이동 필수 100% |
| 시트 | 필수 수식/참조/자동 재계산/다중 시트 및 안전한 오류 처리 100% |
| 입력 | 실제 한글 IME 필수 시나리오 100% |
| Windows Excel | 실제 양방향 검증 필수, synthetic 대체 불가 |
| 보안/라이선스/오프라인 | 필수 안전 검사 및 OSS 의무 충족; runtime 외부 네트워크 요청 0 |
| 안정성 | 데이터 손실/멈춤/crash는 gate 실패 |

**주요 서식 보존율 90%는 방향별·후보별 목표/감점 기준이지 별도 hard gate가 아니다.** 단 셀 값/구조 등 필수 gate 손실은 다른 점수로 상쇄할 수 없다. 색 RGB·굵기·정렬·테두리 종류·줄바꿈은 정확 일치, font size 차이 0.5pt 이내, 폭/높이는 max(2 CSS px, 5%) 이내. 표시/날짜/텍스트는 정확 일치, 실제 수치 계산은 abs <=1e-9 또는 rel <=1e-9. 날짜 시스템/표현 가능한 유형이 불명확하면 UNKNOWN과 근거, 원문 보존. 정보가 clipboard에서 제공되지 않으면 UNSUPPORTED 근거와 손실 표시; 후보에 유리한 사후 분모 제외 금지.

필수 수식/동작: 사칙연산, SUM, AVERAGE, MIN, MAX, COUNT, IF, ROUND, 상대/절대/혼합 참조, 동일 workbook 다른 sheet 참조, fill/recalc, 0 나눗셈/잘못된 참조/순환 참조의 안전한 오류. COUNTIF/SUMIF/VLOOKUP/XLOOKUP 등은 추가 비교; 외부 링크/macro/volatile 및 network 함수의 완전 호환은 범위 외. formula injection의 안전성은 정상 내부 수식과 구분.

## 3. 점수·coverage·판정
정해진 case/attribute 단위 통과율, 정성 지표는 0~5의 사전 고정 observable anchor를 0~1로 정규화. #4에서 모든 적용 단위, expected, 분모, 후보 공통 N/A 조건 및 배점의 문서/시트/통합 배분을 명시하고 변경 이력을 유지한다. 후보 별로 결과가 불리하다는 이유로 N/A 처리하지 않는다.
- 관측된 FAIL/UNSUPPORTED 해당 단위 0; BLOCKED/NOT TESTED/UNKNOWN은 미측정. N/A는 사전 정의·근거 있는 비적용만. 부분 측정은 단위별 배점으로 분리.
- 확보 점수 S = sum(관측 단위 배점 × normalizedScore); 미측정 배점 U. 조합 가능 점수 범위 [S, S+U], coverage=100-U (100점 기준). 영역별 독립 후보는 적용 영역 분모·coverage 별도 보고. 미측정은 0/PASS로 대체하지 않는다.
- 각 후보와 2×2 조합에 NATIVE/EXTENDED 결과 독립 보존. 미측정/필수 gate 미충족 시 최종 선정 보류. 비교 도구 테스트 PASS와 후보의 기능 실패를 구별. 미확인 법적 경계/권한은 우회 금지.

## 4. 성능 측정 목표 (D5)
| 항목 | F10 일반 규모 | F10 대용량 |
| --- | --- | --- |
| 문서 표 | 50×20 | 500×20 |
| 시트 | 1,000×30 | 10,000×30 |
| load | 2s 이내 | 5s 이내 |
| copy/paste | 2s 이내 | 5s 이내 |
| 일반 편집 p95 | 100ms 이내 | 실측 비교 |
| 저장/복원 | 실측 비교 | 5s 이내 |

성능 목표 미달은 감점/경고·상대 비교. 데이터 손실/멈춤/crash는 필수 gate 실패. 동일 장비/환경·fixture/버전에서 warm-up 3회, 일반 30회 median/p95와 n, 대용량/수동 고비용 최소 5회 median/max와 n(p95 참고 또는 미보고). cold/warm 구별, browser startup 포함 여부, CPU/RAM/heap/번들/메모리 기준과 오류를 기록. 성능 측정 단위·체크리스트는 #4에서 사전에 고정, 최종 실측 #24.

## 5. 동일 개발 노력 예산 (D5)
| 범위 | active engineering hours |
| --- | ---: |
| Tiptap EXTENDED | 8 |
| CKEditor EXTENDED | 8 |
| Univer EXTENDED | 8 |
| FortuneSheet EXTENDED | 8 |
| 공통 Clipboard Adapter | 16 |
| 통합 2×2 조합 각각 | 4 |
| #21 XLSX feasibility | 4 |
| #22 PDF/SVG/발표 feasibility | 4 |

개발 예산은 후보별 동등한 비교 및 추가 구현 범위 한도이며 소요 시간 예측이 아님. 공유 개발은 특정 후보에 귀속하지 않는다. Agent active effort, 사용자 작업, 결정적 runner 시간, elapsed, 실제 토큰 측정 범위를 분리 기록. 시간/토큰 부족을 이유로 필수 분석·보안·검증 축소 금지. 한도 초과 추가 개발은 Owner 승인 필요; 미완성/미측정·잔여 위험 기록. 통합 조합별 비용도 분리. 필수 검증은 한도와 별개 유지.

## 6. 실환경 (D6)
Owner는 Windows 11 + 실제 사내 desktop Excel + Edge/Chrome 장비 제공 가능함을 확인했다. exact OS/build/x64 여부, CPU/RAM/Excel 제품·build·bitness·locale(ko-KR 및 필요한 다른 locale), browser 정확 build, font/DPI/zoom(100% 기본) 등은 실제 장비에서 수집(미수집 UNKNOWN). 실제 Excel 양방향 clipboard와 Excel cell 원본/결과 비교를 Windows에서 수행하고 동일 Excel/브라우저/프로필/clipboard 동시 조작 금지. WSL2 Ubuntu/Chromium의 자동 회귀는 별도이며 Windows 실측 대체 불가. 실제 장비 자료·원시 클립보드·업무 파일 공개 금지. #4 합성 fixture 준비, #8~#16 기준선/확장, #24 동일 환경 최종 실측.

## 7. 결과 기록과 보존
[DESIGN](../../DESIGN.md) §6.5의 resultId/caseId/requirementIds/candidateId/mode/source/fixture/env/expected/actual/status/metrics/lossReport/evidence/failureId/시간 계약을 재사용. benchmark 방법·고정 fixture·criteria version/hash·공개 가능 Markdown/JSON/CSV 결과·개발 비용/제약/ADR을 docs/benchmark/ 이하에 버전 관리한다. 원시 로그/사내 Excel/스크린샷·민감정보는 비공개 local artifact, GitHub에는 정제 요약/hash/opaque ID만. Issue 본문/댓글에 결정·AC·실제 결과·미실행/실패·문서/commit 링크를 남긴다. 실제 결과가 없는 현재는 점수/순위/합격을 생성하지 않는다.

## 후보별 편입 보충 계약 rev1 (D10)

[D8~D10 Owner 결정](https://github.com/planner77/bm_webeditor/issues/2#issuecomment-7293538266). [#26](https://github.com/planner77/bm_webeditor/issues/26) FortuneSheet 보안, [#27](https://github.com/planner77/bm_webeditor/issues/27) Univer 라이선스, [#28](https://github.com/planner77/bm_webeditor/issues/28) CKEditor GPL 실제 제공 경계. 평가 후보 ID/2×2 조합/100점 및 모든 필수 gate 유지. 공통 도구와 Tiptap부터 진행할 수 있으나 미편입 후보는 실제 실행/평가 금지, 해당 제품 gate FAIL/BLOCKED 보존. #4 결과 schema는 admission 상태/사유/관련 Issue와 실제 scenario status를 별도 기록한다. 보안에서 관측된 FAIL은 기존 단위에 그대로 기록하고 미실행 기능은 BLOCKED/NOT TESTED로 미측정 weight U에 반영한다. 안내 shell 또는 모의 계약 검증을 후보 기능 PASS로 표시하지 않는다. 사후 분모 제외, 후보 탈락/대체, 미해결 gate 선정은 추가 Owner 승인 없이 금지. 최종 순위는 원래 기준의 전체 증거와 Owner 수용 또는 명시적으로 재승인된 비교 범위가 확보될 때만 부여한다.


## #4 세부 평가 단위

[Fixture manifest](../../packages/fixtures/data/v1/manifest.json)와 [평가 단위·정성 anchor](../../packages/fixtures/data/v1/criteria.json)를 최초 제품 실측 전에 검증했으며 [#4 Owner FINAL](https://github.com/planner77/bm_webeditor/issues/4#issuecomment-7298570696)에서 수용했다. 문서 54.5점, 시트 37.5점, 통합 8점의 고정 분모이고 조합 합계는 100점이다. 각 그룹은 선언된 단위 수로 millipoint 배점을 균등 분할한다. 실제 제품 집계는 검증된 결과와 필수 gate 근거를 먼저 확인한다. 산술 검산은 모의 관측치로 수행한다. [Fixture 및 검증 방법](FIXTURES.md).

## Owner FINAL — v1-rev1 평가 기준 동결 (2026-12-01)

[#3 Owner FINAL](https://github.com/planner77/bm_webeditor/issues/3#issuecomment-7298570062), [#4 Owner FINAL](https://github.com/planner77/bm_webeditor/issues/4#issuecomment-7298570696). [criteria.json](../../packages/fixtures/data/v1/criteria.json) v1-rev1의 51그룹, 중복 없는 220개 평가 단위, W01~W10 기존 가중치 총 100점, domain 분모 문서 54.5/시트 37.5/통합 8점, 6종 anchor 및 9개 mandatory gate를 수용한다. 검증 source `8ca7e2486ce6dca30d576ddec8e85faeb00fba23`, 기준 JSON SHA-256 `fe4f838fe83736857d8a90ec1b0e8d57a7d24e7930873526b87aad8d2d92b6b9`(Codex 검증 기록), Git blob `42f8d7994ae5f83b0a5abb931eea06f60e0aa63b`. [검증 결과](../architecture/FOUNDATION_VERIFICATION.md). 이후 평가 기준 파일·분모·fixture 변경은 별도 Owner 승인/버전/영향 재검증. #26~#28 편입 gate 및 미측정/필수 gate 판정 유지. 실제 후보 측정과 결과는 아직 없으며 이번은 기준 승인이다.
