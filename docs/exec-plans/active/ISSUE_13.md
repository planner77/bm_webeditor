# ISSUE_13 Work Packet — DOC-A Tiptap EXTENDED

**현재 상태** Owner FINAL 수용. 로컬 합성 검증·손실 기록 범위의 main 반영 및 수동 종료를 승인했다. V15/V16은 NOT TESTED다. [반영·종료 영수증](https://github.com/planner77/bm_webeditor/issues/13)

**PLAN / REUSE_REVIEW 설계 단계**, 2026-12-04. [Issue #13](https://github.com/planner77/bm_webeditor/issues/13) OPEN, 원래 AC 5개 유지 및 미체크. 조사 main `322d99c6d086112040dc24eae9bf134eb87017c2`. #8/#12 CLOSED(직접 선행), #17 CLOSED(계약 참조). #8 Owner FINAL 수용 commit `3bf0af46b3a6d2f0b90989e763027fa8e85e8e45`; #23 후속 허용 로컬 컨테이너는 게시 기록이 있으나 #23 전체 OPEN, 신규 게시 승인 아님. 착수 시 최신 main/Issue/Owner/권한/편입/변경 영향 재확인. 구현·테스트·실환경·시간 실측 전.

## 1. 목적 및 변경 불가 경계

- Epic #1, R01~R04/R07~R09/R12/R16, F01~F06/F10/F11. NATIVE 손실에 대한 EXTENDED 개선량과 추가 노력 확보. [AGENTS](../../../AGENTS.md), [DESIGN](../../../DESIGN.md), [ADR-0001](../../architecture/ADR-0001-technology-and-oss.md), [CRITERIA](../../benchmark/CRITERIA.md), [FIXTURES](../../benchmark/FIXTURES.md), [#8 결과](../../benchmark/doc-tiptap-native/RESULTS.md), [#8 원장](../../ISSUE_8_FAILURE_ANALYSIS.md), [#12](../../architecture/CLIPBOARD_ADAPTER.md), [#17](../../architecture/TABLE_EXCHANGE.md), [Runner](../../architecture/VERIFICATION_RUNNER.md).
- D1~D10, v1-rev1 51그룹/220단위/6 anchor/9 mandatory gates, 문서 54.5·시트 37.5·통합 8=100점 불변. criteria SHA-256 `fe4f838fe83736857d8a90ec1b0e8d57a7d24e7930873526b87aad8d2d92b6b9`, #8 fixture tree `f64cd1bef1dcaa4ea5b084d601f4206f3ca0672d6bff75eb3b80a7795cc700a9`, #8 lock `3fbb32614218ae963026b4b81966d657035a6c952b54374cc37eab5cd01ab019`. 실제 byte/hash 재검산. 동결 기준/fixture 수정, 사후 배점/분모 제외, unsupported를 N/A로 변경 금지.
- DOC-A 3.35.1 유지. 기존 공개 API·OSS extensions와 #12 우선. 신규 third-party package 0 목표; @bm/exchange workspace 의존성 추가(이미 승인된 parse5 8.1.1/entities 9.0.0). exact lock/peer/security/license/NOTICE 재검증. 버전 변경·공통 계약 파괴·paid/Pro/trial/cloud/fork/private API 금지. #26 SHEET-B security FAIL/runtime BLOCKED, #27 SHEET-A·#28 DOC-B BLOCKED/OPEN. 다른 후보 install/import/mount/bundle/정상 실행/평가 금지. 4 후보/2×2 논리 구조 유지.
- #13은 실제 문서↔clipboard 및 중립 표 adapter 경계. #17 validated projection/snapshot/revision/range/loss 의미 사용. 실제 sheet engine/live reference/SQLite exchange 연결(F12 통합 #18/#19), Markdown 전체 왕복·첨부/Object Storage(#20), XLSX(#21), 출력/발표(#22), 운영 SDK/배포 범위 외. #23 NATIVE GHCR latest를 덮어쓰지 않는다. 게시·운영 제공 별도 승인. AUTH_POLICY=EXISTING_ONLY; #29 재등록/신규 live GitHub feedback/credential/PR/Actions/자동 종료 금지.
- #8의 수동검사 이관 승인과 #13 AC 구별. #13 Windows Excel 양방향과 실제 OS IME 필수. 실행 불가 시 NOT TESTED, 원래 AC/releaseGate 유지 및 #24 실행 경로. 미실행 상태에서 main/종료 범위 조정은 #13에 대한 별도 Owner 명시 승인 전 금지. 최종 선정 gate 유지. 안전/원본 무결성 FAIL은 범위 승인으로 제품 PASS가 되지 않는다.

## 2. 실제 NATIVE 손실과 우선순위

기준: #8 합성 엔진 관측(Excel 실측 아님), I8-F06/F08 및 I8-F01. 최종 승인 run `20261202221855-566189888705` 25/25, unit 104/104, dev/preview 각 24/24, reuse 0; 앞선 관측 run `20261202154933-d7d3d49dd12f`의 손실/성능 보존. 자동 검출 성공과 제품 gate 분리.

| 우선 | NATIVE 관측 | #13 목표 |
| --- | --- | --- |
| P0 | F01 24/25, D2 공백 소실, blank/empty/type 구분 제한 | 25/25 표시값, anchor/coverage 100%; 정보 미제공 UNKNOWN/provenance; 공백·빈 문자열 정확 |
| P0 | F04 전체 입력에 수식형 리터럴 포함 시 안전 거부, 안전 subset의 선행0·20자리 ID 등 보존 | 안전 리터럴 구분/보존, 위험식 차단, 검증된 cached display 및 loss, 날짜 시스템 추정 금지 |
| P0 | F05 CRLF/LF/Tab 3칸 변화, TSV 단독 문단 | exact 문자/controls/quotes/마지막 빈 필드, TSV 표로 변환, MIME 충돌은 reject |
| P0 | F02 25 위치/18 anchors 정상 | import/copy/selection 포함 topology 유지, partial merge reject, undo/redo 및 원본 불변 |
| P0 | F10 500×20 새 초안 저장 0/5, last-good 소형 복원 | EXTENDED 별도 bounded persistence, 5/5 새 초안 저장 및 실제 복원 목표; native 1MiB 불변 |
| P0 | F11 보안 및 수식형 복사 거부 | 리터럴 허용이 보안 약화로 이어지지 않도록, 안전 export, egress 0 |
| P1 | F03 font/color/marks/정렬/일부 width만 보존 | fill/4면 border/verticalAlign/wrap/rowHeight/numberFormat 및 기존 고정 속성, 90% 목표/감점 |
| P1 | F02 행 높이·고정 헤더 미지원 | 공개 API/제한된 EXTENDED 속성과 UI, topology/viewport 충돌 없을 때; 미완성 기록 |
| P1 | F06 TOC 정상, cut 후 빈 제목, shorthand/첨부 제한 | 제목 이동/삭제·동명 anchor 정합성 및 일반 서식 회귀, 첨부 #20 |
| P2 | R12 전체 문서 변환/첨부·출력 | #20/#22 후속 기존 단위 유지, 사후 분모 제외 금지 |

## 3. 8시간 후보 특화 개발 노력 관리

D5 8 active engineering hours=480분은 후보 특화 EXTENDED **누적 상한**이며 작업시간 예측/필수 검증 시간 한도 아님. 제안 배분(내부 재배분 허용, 총한도 불변), 착수 시 이전 누적 작업 확인/차감.

| 패킷 | 계획 최대 분 | 산출물 |
| --- | ---: | --- |
| E1 모드 분리·admission·feedback | 45 | 독립 native entry/graph, EXTENDED route/정확 metadata/lock 경계 |
| E2 clipboard import·typed table mapper | 135 | F01/F02/F04/F05, #12 extract/#17 static copy, atomic preflight/transaction |
| E3 selection/export/copy & cut | 90 | CellSelection/범위 추출, #12 serialize, 양 MIME, protected literal/undo |
| E4 셀 서식·편집 | 75 | F03 attr/render/export/rowHeights/colWidths, F02 회귀 및 가능 시 sticky |
| E5 저장·복원 | 90 | EXTENDED bounded IndexedDB, F10 500×20, quota/stale/last-good |
| E6 TOC·UX 및 정리 | 45 | 구조·입력·메뉴/상태, 잔여 loss·결과 wiring |
| 합계 | 480 | 8h, P0 우선 |

E2/E3와 E4의 attr 설계는 함께 최소 정의. 후보 특화 조사/설계/코드/디버깅/테스트 작성·수정 등 active engineering 실제 누적(병렬이면 합) 기록. 결정적 runner 대기·실행 시간, 사용자 작업, 공통 개발, elapsed는 별도; 테스트 작성·수정/버그 수정은 후보 비용 누락 금지. 공통 수정은 실제 여러 소비자 근거/별도 owner·Issue·예산 확인; 후보 전용 작업을 공통으로 위장 금지. 360분에서 P0/위험/남은 예산 재평가, 480분에서 신규 후보 특화 변경 중단하고 현 source를 필수 검증, 미완성·미측정·FAIL/UNSUPPORTED 및 후속 계획 보고. 추가 개발은 Owner 승인 필요. 안전 결함이면 release/선정 차단. 한도를 이유로 분석·보안·필수 시험·기록·독립 검토를 축소하지 않는다. 기존 effort 식 max(0,1-actual/budget) 유지, 미계측을 0 또는 만점으로 기재 금지.

기록: 작업 시작/종료/active 분/actor·model·effort/packet/산출물·추가·삭제 LOC(생성물/fixture 구분)/candidate vs shared/cumulative/remaining, 실제 dependencies/test delta, runner elapsed·task sum·raw/summary/excerpt bytes, 실제 token 또는 UNKNOWN(reason). [비교 계획 및 기록 양식](../../benchmark/doc-tiptap-extended/PLAN.md).

## 4. REUSE_DECISION / 파일 소유권

| 실제 경로 | 재사용/변경 경계 |
| --- | --- |
| apps/doc-tiptap/src/native.ts, draft.ts, clipboard-boundary.ts, fixture-input.ts, native.css, toolbar.tsx, editor.tsx | #8 native extension/Editor/history/TOC/guard/1MiB cap·key·fixture·UI·실제 관측 보존. EXTENDED 편의를 위한 native validator/guard 완화 금지. 공통 순수 UI·fixture helpers만 영향 검증 하에 재사용. |
| apps/doc-tiptap/src/main.tsx, route.ts; apps/benchmark/src/routes.ts, main.tsx | 현재 NATIVE만 허용. 명시 mode router/선택/launch 및 별도 EXTENDED lazy entry. default / → NATIVE; 기존 origin·ports 4173/4174, 5173/5174 유지. |
| apps/doc-tiptap/src/extended/ (예정) | extensions, mapper, clipboard, document, draft, editor/view wiring 최소 모듈. native controller를 상속해 guard를 은밀히 무력화하지 않음. 실제 파일 명/수는 Codex 검토 후 확정. |
| packages/exchange/src/{adapter,browser,html,tsv,serialize}.ts | createClipboardAdapter(source).extract(payload,'EXTENDED'), serialize(table,'EXTENDED'), readPaste/readTransfer/writeCopy 실제 계약 재사용. 신규 parser/serializer 작성 금지. |
| packages/exchange/src/table/{convert,index,revision}.ts; packages/contracts/src/{adapter,table,schema,results}.ts | validateTable/validateCellValue/validateSnapshot/Result/LossReport, projectTable·snapshot scope/revision/CAS 원칙. projectTable은 DOC_TO_SHEET/SHEET_TO_DOC 명시 방향; 실제 시트 없는 doc→doc을 속여 호출하지 않는다. F12 reference/SQLite materializer는 #18/#19. |
| scripts/admission-boundary.mjs, scripts/check-foundation.mjs, vite.foundation.mjs | 현재 doc-a exchange/parse5/entities import 및 ./editor 외 dynamic import 금지, aggregate bundle 검사도 차단. EXTENDED source/entry별 graph allowlist만 좁게 추가. NATIVE/HUB/blocked route 기존 금지 유지. |
| packages/contracts/src/feedback.mts; packages/ui/src/feedback; scripts/local-feedback/context.mjs, queue.mjs, http.mjs; #7 등록 | 현재 FeedbackContext.mode 'NATIVE'|'N/A', server resolver NATIVE 고정. DOC-A 허용 EXTENDED의 검증된 mode만 additive 허용, 기존 payload/receipt/hash/idempotency 및 보안/Origin 유지. |
| tests/e2e/doc-tiptap-native.spec.ts, foundation.spec.ts, clipboard.spec.ts, feedback.spec.ts; tests/unit/clipboard, exchange, verify, contracts; scripts/verify/registry.mjs, cases.json, docs.mjs | 기존 case/실패 검출 유지. 새 tests/e2e/doc-tiptap-extended.spec.ts, 필요 시 tests/unit/doc-tiptap/ (mapping 등록). native-fixtures 독립 test encoder 재사용. docs checker ledger 대상에 #13 추가 및 실제 신규 regressions 등록. |
| docs/benchmark/doc-tiptap-extended/ | 계획 및 실제 RESULTS.md/정제 JSON/CSV, #8 결과 불변. |

실제 착수 시 REUSE_DECISION·TEST_LIFECYCLE_REVIEW 기록 확정. 기존 NATIVE/contract/fixture/feedback/registry/egress 테스트 삭제·skip 금지. #8의 "DOC-A EXTENDED route 거부" assertion 등 의도된 admission 변경만 대체: 허용된 DOC-A EXTENDED positive + 다른 후보/모드/알 수 없는 case/위조 route/metadata negatives; 기존 fail-closed intent 유지. source/index drift I8-F09 대응: 실행 중 git status 등 index refresh/작업 변경 금지. shared lock/route/feedback/registry/NOTICE/contract/docs writer 직렬. #12 공통 변경 필요 시 소유자 협의 및 다른 소비자 회귀, 동결 계약 수정 시 Owner 승인.

## 5. 상세 아키텍처와 데이터 흐름

```text
Hub ── candidate/case/mode gate ── DOC-A router (mode 명시)
                                      ├─ NATIVE lazy entry → #8 unchanged
                                      └─ EXTENDED lazy entry → DocumentAdapter
User paste/copy / explicit Excel table action  │
  #12 browser port + provenance/permission    │
  #12 extract/serialize ↔ validated NeutralTable / LossReport
                          │
  EXTENDED mapper: safe node attrs, CellValue, CellStyle, span
                          │
  ProseMirror state / single validated transaction / CellSelection
                          │
  scoped NativeSnapshot → EXTENDED draft store (IDB, bounded)
                          │
  separate observer → same independent oracle → mode-specific ledger
                          │
  shared FeedbackWorkspace → validated local queue (#6/#7)
```

### 5.1 모드·번들·실행 경계

- 기존 route shape candidate/mode/case, 동일 manifest case allowlist F01~F06/F10/F11. 미지/중복 query, F12 실연계 및 미편입 후보는 import/mount 전 거부. EXTENDED 명시 선택 및 별도 mode label; native default unchanged. mode 전환 시 dirty 확인, 각 모드 독립 draft/history/selection, 상대 모드 복사/변환은 자동 수행 금지. 기존 native key와 동일 의미, mode로 분리; cross-mode restore VERSION/INVALID/STALE. mode switch 후 이전 화면의 저장 결과를 다른 mode에 적용 금지.
- 정적 source 허용은 doc-tiptap/src/extended/** 및 실제 명시 import wiring에 최소 한정. @bm/exchange public exports '.', '/browser', 필요 시 '/table'만. 임의 dynamic URL/require/eval/worker/network 금지. 정확한 literal lazy entry 두 개. Hub는 여전히 Tiptap/exchange 미포함; NATIVE static reachable chunk 및 실제 runtime request set에 extended mapper/parser/serializer/parse5/entities 없음. aggregate module graph는 두 모드 혼합 가능하므로 entry별 closure manifest/chunk import graph와 mode별 network log를 함께 검증, 기존 전체 그래프 검사 대신 전역 예외 금지. shared chunk에 의도치 않은 converter hoist 금지, 차단 후보/Pro/server-only/node:sqlite/feedback credentials는 두 모드 전체 graph 금지. dev/preview 양쪽 검증. 기존 GHCR 이미지/태그 변경 없음.
- NATIVE의 #8 성능/손실 기록을 immutable historical reference로 유지, 같은 최신 검증 source에서 NATIVE 재실행(기존 1MiB/원래 guard/값 손실 관측 유지 여부). 실제 drift는 공개, 원래 결과를 새 값으로 덮어쓰지 않음. #13 테스트는 fixture와 source/env가 동일한 paired run으로 비교한다.

### 5.2 Clipboard 입력 분류와 안전 경계

- 명시 "Excel 표 붙여넣기" 또는 사용자 확인한 Excel 교환 context에서 사용자 선언 출처를 사용. ClipboardSource.kind='EXCEL', evidence='USER_DECLARED'는 선언일 뿐 실측 아님; 실제 시험 observer만 OBSERVED, 합성 harness만 SYNTHETIC. 내부 후보 출처는 확인된 engineId/mode/provenance만 허용, 임의 HTML의 marker만 보고 출처/Excel type을 신뢰하지 않음. source 미확인 시 명시 선택 안내 또는 UNSUPPORTED. 일반 문단/서식 붙여넣기는 native 안전 경로(EXTENDED의 실제 schema와 안전 검증 적용) 유지. plain 한 줄/다중 문단을 무조건 표로 만들지 말고 명시 table action/검증된 rectangular data 사용. 실패한 표 paste를 일반 native paste로 조용히 fallback하지 않음.
- trusted gesture, secure context/permission/activation을 실제 확인. #12 readPaste 엄격 gate가 실제 Chrome/Edge keyboard/contextmenu paste와 호환되는지 확인; 실제 허용된 이벤트 기반 읽기/쓰기와 Clipboard API 권한 상태를 구분. 테스트에서 event.isTrusted 위조/permission 상수화로 실환경 PASS 생성 금지. synthetic readTransfer/isolated harness와 실제 Editor transaction의 관측은 SYNTHETIC_ENGINE으로 분리. 호환 문제는 BLOCKED/안전 설계 협의, unsafe permission 우회 금지. 필요한 공통 helper 변경은 #12 소유자 협의·기존 음성 테스트 유지.
- #12 validatePayload/extract 전 실제 UTF-8 bytes·MIME set·files·permission·source 검증. 현 16MiB import/32MiB output, cell text 32767, tableLimits 10000×256/300000 positions 등 공통 경계 유지. HTML + TSV 충돌/invalid quoting/partial/nested/multiple table/oversize/overlap은 전체 reject, 원본/selection/revision 유지. Office markup에 지원하지 않는 conditional comments/attrs가 실제 관측되면 #12의 엄격 거부 사유로 기록; 몰래 제거/별도 parser 금지. untrusted HTML을 live DOM/innerHTML에 삽입하지 않고 parse5 중립 결과만 render. 일반 HTML도 기존 안전 경계보다 약화 금지.
- 위험식은 #12의 validated CellValue/explicit formula grammar/metadata 구분을 사용. 정상 텍스트 '=kept', '+kept', '-kept', '@kept' 등은 doc에서 inert string 그대로 보존하고 명시 provenance; 명시 formula는 validated cached scalar/display만 문서에 materialize(#17의 SHEET_TO_DOC static copy 의미), expression을 doc 실행식/편집 command로 저장하지 않음; loss FORMULA_CACHED/FORMULA_NOT_EXPORTED 실제 해당 시 기록. 위험 metadata/외부 workbook/DDE/WEBSERVICE/HYPERLINK/active URL/macro reject. 출처 불명 수식처럼 보이는 위험 텍스트는 실행/공격으로 취급 가능성을 확인하고 안전한 inert handling·export 보호 근거 없으면 reject; F11 원래 음성 oracle 유지. 실제 formula를 텍스트로 몰래 재분류하여 필수 안전 게이트 통과 금지. #12 serializer의 TEXT_PROTECTED 및 plain 손실은 정확히 사용자에게 표시, 보호 접두사가 실제 Excel에서 유지되는지는 V13 전 미확정.

### 5.3 중립 표 ↔ EXTENDED ProseMirror mapper

- 공통 NeutralTable v1을 그대로 입력/출력; anchor only, inclusive zero-based Range, rows/cols/cells/rowHeights/colWidths/source. validateTable/validateCellValue/validateSnapshot/Result 재사용. 별도 neutral schema 금지. #17 projectTable은 실제 명시된 SHEET_TO_DOC/DOC_TO_SHEET 상황에서만 활용하거나 동일 검증된 cached-copy 원칙을 좁은 mapper에 적용; 실제 시트 연계 완료 주장 금지. selectedTable/exportTable은 실제 doc의 selected table와 range를 조회, importTable은 실제 validated neutral을 명시 적용. import/export에 따라 원본 source 및 대상 mode provenance를 분리.
- 공식 TableKit/TableCell/TableHeader/TableRow의 공개 extend/addAttributes/parseHTML/renderHTML, 실제 schema를 재확인. EXTENDED에만 typed value metadata와 allowlisted CellStyle, row dimension 속성 추가. 기존 marks와 block alignment를 우선, fill/borders/verticalAlign/wrap/numberFormat·rowHeights를 검증된 attrs로 표현. raw CSS/HTML 저장/삽입 금지, 색 RGB/제한 font·size·border·정렬 등 contract validation 및 제한 render, 수치 px 범위와 finite 확인. header 의미는 출처/공식 fixture에서 확인된 경우만; 중립 schema에 없으면 손실 기록, 추정 금지. colwidth native 배열과 neutral colWidths 병합 위치별 대응. sticky header는 명시 선택, CSS와 scroll container/merged heading/accessibility regression 조건; 미지원이면 근거 기록.
- 셀 실제 표시 텍스트와 typed metadata 일치 invariant. 빈 셀, 빈 문자열, 공백, CRLF/LF/Tab은 구별. 텍스트/control chars를 원형 보존하는 text node 및 white-space CSS 검토; browser DOM normalization/marks/split/merge/undo/JSON roundtrip 실제 비교. 실제 텍스트 입력/삭제/merge/split/undo/redo 시 metadata를 transaction에서 재검증. 변경된 셀의 이전 value/type/style metadata를 맹목적으로 복사하거나 stale 값 export 금지; 직접 편집된 경우 현재 actual text로 UNKNOWN/provenance 및 loss, 타입 강제 추론 금지. 변경되지 않은 다른 셀 metadata 불변. row/col 이동/병합/분할에서 topology·attrs invalidation/보존을 명시하고 공식 TableMap으로 재검산. F05 보존이 DOM에서 불가능한 문자는 실제 손실 기록, hidden sidecar 원본만으로 화면 PASS 금지.
- 적용: parse/validate/mapper → detached node tree 검사 → selection/range/revision 다시 확인 → 하나의 closeHistory 경계 transaction. 실패/취소/readonly/composition/stale/overlap는 no mutation, no history entry, no dirty revision. 기본 paste는 본문 caret 위치에 새 표 삽입; 기존 표 내부/CellSelection에서는 명시 replace selection만 허용(치수·완전 포함 anchor·외부 span 보호, overwrite 안내/확인). 지원 못할 복잡한 in-cell overwrite는 reject/UNSUPPORTED, 자동 expand/repair/원본 삭제 금지. preview 필요한 경우 이벤트 payload private memory에 bounded 보존, expected revision/selection/digest 일치 후 apply; cancel·다른 mode/route·stale 시 폐기. #17의 preview/apply/cancel 의미 유지, server revision service를 여기서 재구현하지 않는다.
- 공식 CellSelection/TableMap/findTable 및 공개 positions로 전체/부분 range 추출, relative anchors 및 dimensions slice. 부분 merge 절단·모호한 selection·다중 표 reject, whole table만 가능한 경우 명시 제한. 선택 외의 셀/다른 문서 복사 금지. 실제 document state/marks/attrs 읽어 mapper가 반환한 table을 validateTable 후 #12 serialize. #12 writeCopy는 성공할 때 preventDefault; 실패/IO/rollback 불확실/permission deny에서 위험한 native fallback이 실행되지 않도록 EXTENDED handler가 표 copy/cut을 fail-closed 처리. HTML+plain 두 MIME를 안전하게 발행, write 성공 이후만 cut 삭제 (readonly/IME 차단; 지원 못하면 cut 명시 차단). 일반 텍스트 copy/read-only selection까지 기존 #8 guard의 안전 의도 유지. Excel 리터럴 보호·TSV merge/type/style loss, 캐시값 export 및 보이는 상태 기록. 원본 clipboard/selection/undo를 실패 시 보존할 수 없는 브라우저 제약은 사실대로 기록하고 실패를 성공 처리하지 않는다.
- 실제 스타일/값/geometry/HTML native display를 독립 oracle로 비교, metadata 저장이나 자기 parser→serializer roundtrip만으로 제품 PASS 금지. F03 numeric format은 명시 서식 보존/전달을 목표로 하되 실제 Excel에서 적용 여부 별도; 문서에 계산 기능 추가 금지. loss 필드/좌표/방향/action/severity/provenance를 aggregate UI 및 정제 결과로 표시, critical은 적용 거부.

### 5.4 EXTENDED Snapshot 및 대용량 저장

- #8 sessionStorage 1MiB/native key 불변. EXTENDED만 기존 NativeSnapshot envelope schemaVersion=1, engineId/version/mode/fixture hash/revision/kind/content, 검증된 EXTENDED node attrs 및 canonical JSON 일치. unknown node/attr/scope/hash/schema, unsafe URL/style/type, stale revision, broken topology reject, previous raw intact. 이전 NATIVE snapshot을 자동 변환/덮어쓰기 금지. #17의 immutable snapshot·revision collision/CAS 원칙을 사용하되 document tab draft용 브라우저 persistence로 한정; #17 server-only SQLite/실제 exchange reference 도입 금지.
- 설계 제안: IndexedDB transaction 기반 EXTENDED draft store(신규 package 0), 명시 tab-instance namespace(기존 탭 단위 UX 유지, duplicate tab/session identity 충돌 검증), scope key 및 last-good revision. 32MiB UTF-8 per snapshot의 초기 상한 제안(기존 공통 JSON 128MiB보다 엄격, 실제 브라우저 quota/제품 검증 필요). 1MiB native와 독립; 비교 공정성 위해 cap/저장 기술 차이와 추가 노력 기록. storage 제한을 승인 없이 자동 증가하지 않음. write는 validate→serialize→bounded byte check→transaction CAS→commit complete→saved. monotonic revision, async writes 직렬 또는 최신 revision coalesce(성공 receipt 전 saved 금지), stale write/late success/reset/mode switch/BFCache token fence. UI pending/dirty/error/retry, reset 확인 후 해당 namespace/key만 삭제, invalid restore readonly/원본 보존. transaction abort/quota/blocked upgrade/concurrent writes/재개 실패에서도 last-good bytes/hash 유지. tab 재개 및 새/복제 탭 격리, orphan/용량은 문서화한 bounded retention·명시 정리만; 자동 삭제로 손실 은폐 금지. 32MiB 제한/브라우저 quota가 현실적이지 않거나 90분 패킷 부족 시 fail/unsupported 기록 후 Owner 결정, NATIVE cap 우회/조용한 truncation 금지.
- F10 50×20 30/30 및 500×20 5/5 실제 새 draft 저장·새로 열기·값/marks/span exact 복원 목표. 저장 지연은 IDB 완료까지, restore는 UI 실제 표시/정합성까지; #8의 sync API 타이밍과 다르므로 측정 경계 분리, 공통 end-to-end 구간만 동등 비교. 복원하지 못하면 last-good 보존 여부와 새 저장 FAIL/복원 NOT TESTED 별도. history reload 유지 주장은 하지 않고 same instance undo/redo 필수.

### 5.5 UX/TOC/Feedback

DESIGN UX-01~09 및 기존 #8 UI 유지, 기능을 사용하기 위해 다른 레이아웃으로 편향된 비교 금지. 아래는 설계 목업(실제 브라우저 증거 아님).

```text
변경 전: [Tiptap] [NATIVE] [시나리오] [평가 원본 열기] [초기화]
          [일반 서식/표/Undo] | [개요] [문서] | [저장 상태/피드백]

변경 후: [Tiptap] [NATIVE | EXTENDED] [시나리오 ▾] [평가 원본 열기] [초기화]
         [제목 ▾] [B I U] [표 ▾] [Excel 표 붙여넣기] [선택 표 복사]
         [셀 채움 ▾] [테두리 ▾] [정렬 ▾] [↶][↷] [읽기]
         ┌ 문서 개요 [접기] ┬──────── 문서 편집 영역 ───────────┐
         │ 제목 계층        │       실제 표와 선택 영역         │
         └─────────────────┴───────────────────────────────────┘
         [저장 상태] [손실/주의 n건 ▾] [피드백] [진단 상세]
         명시 덮어쓰기 필요 시: [범위/값/손실 요약] [취소] [적용]
```

- mode 기본 NATIVE, EXTENDED 명시 선택. Excel 출처 사용자 선언, table paste/copy 권한·명령 시점 상태와 이유 표시; 일반 붙여넣기/우클릭/단축키 유지. 미지원 disabled/설명; 선택 변경이 doc mutation 아님. 화면에 원시 payload/UUID/sha/credential 기본 비노출. 일반 36px/toolbar 28~32px/coarse 44px, 기존 outline·viewport 390/768/1024/1440/1920·표 내부 scroll. modal/popover Escape·focus 복원, keyboard, composing 동안 변경 명령 가로채지 않음, 읽기 모드 copy만 지원 범위 확인. 실제 한국어 IME 별도. 기존 TOC 공식 outline 우선, 빈 제목 정리/명시 제목 이동은 EXTENDED의 사용자 명령으로만, 일반 cut 동작이나 빈 제목 입력을 무조건 삭제하지 않는다. 동명 anchor/level/reorder/undo 및 semantic H1~6 유지.
- feedback의 현재 FeedbackTarget/Context/server resolveTarget는 mode 미수신/NATIVE 고정. additive mode field는 DOC-A admitted document-editor 또는 document-compare 및 허용 case/route에서만 NATIVE/EXTENDED 허용; 누락 legacy NATIVE 호환, 다른 도메인 N/A 및 blocked candidate 정책 유지. server가 후보/앱/route/fixture/mode/engine/build를 검증한 안전 메타데이터 결합; client 값만 신뢰하지 않는다. 실제 URL/서버 검증 경계의 구현 가능성을 조사하고 불명확하면 feedback metadata를 false NATIVE로 등록하지 말고 해당 접수 BLOCKED/Owner 협의. 기존 SQLite queue/approved payload/hash/receipt/duplicate/auth policy와 legacy records를 무손실 유지; 새 mode가 승인된 원래 payload를 조용히 바꾸지 않음. 기존 #6/#7 회귀와 위조 mode/후보/경로/권한 negative, synthetic receipt. 실 GitHub 등록 없음.

## 6. 검증 매트릭스 (예정, 전체 NOT TESTED)

AC1 동일 fixture·기준선·개선량·effort; AC2 필수 값/구조/loss; AC3 실제 Windows/IME/안전·UX·feedback; AC4 검출과 제품 gate 분리; AC5 lifecycle/증거. I13-V01~V17을 실제 test case/discovery/registry/AC와 연결한다.

| ID | AC | 시험과 독립 판정 |
| --- | --- | --- |
| I13-V01 | 1,4,5 | exact lock/OSS/NOTICE/strict install/SBOM/audit/offline/blocked candidates; entry별 source·chunk closure 및 dev/preview runtime 증명. NATIVE/HUB에 converter 로드 0, 모든 후보 외부 앱 요청 0. |
| I13-V02 | 1,3 | Hub/route mode/case/legacy/잘못된 query·F12·다른 후보 차단, draft/selection/history/feedback scope 분리, NATIVE fixture 원래 결과 및 기존 tests 전부 실행. |
| I13-V03 | 1,2 | F01 동일 5×5 HTML/TSV/실제 editor 입력과 copy, 25값 전체·공백/blank/empty/display/type provenance, native D2 실패 비교. |
| I13-V04 | 1,2,3 | F02 25 positions/18 anchors, 전체/부분 완전 merge range, partial cut reject, row/col/merge/split/width/header/undo/redo/copy/reload; topology 100%, selection 외 불변. |
| I13-V05 | 1,2 | F03 고정 속성별 actual DOM/JSON/neutral/export 확인, 두 방향·개별 loss. RGB/굵기/정렬/border/줄바꿈 exact, size ±0.5pt, dimensions max(2px,5%), 90% 목표. |
| I13-V06 | 1,2,3 | F04 1900/1904/unknown, serial60, 선행0·20digit/percent/error/negative·blank·literal, 명시 formula cache static/loss, 실제 위험 formula metadata reject. |
| I13-V07 | 1,2 | F05 CRLF/LF/tab/quotes/Unicode/빈 마지막 필드, HTML/TSV 단독 및 동시, 불일치 reject. 원문·현재 화면·복사·재붙여넣기 독립 비교. |
| I13-V08 | 2,3 | paste/copy/cut 실제 gesture/permission·source/UI 분류, 명시 table action/일반 문단 fallback, multi/nested/malformed/oversize/IO/clipboard partial failure·unsafe fallback 차단, 원본·selection·revision·history 불변. |
| I13-V09 | 2,3 | mapper/metadata coherence: 직접 편집, merge/split/row-col, marks, undo/redo, stale value/type/style 제거 및 provenance/loss; #17 partial-merge/cached-copy/scope 계약, no actual sheet claim. |
| I13-V10 | 1,2,3 | F06 semantic H1~6·동명/level/reorder/delete/undo/anchor, 공식 TOC, 일반 서식/이미지/read-only; 빈 제목 이동 문제 관측, 첨부 #20 분리. |
| I13-V11 | 1,2,3 | EXTENDED snapshot/IDB scope/strict JSON/byte bounds/CAS/quota/abort/stale/late completion/reset/BFCache/duplicate tab/readonly; last-good intact, NATIVE 1MiB 및 historical key untouched. |
| I13-V12 | 3 | 5 viewport, keyboard/IME synthetic, toolbar/scroll/focus/outline/menu/loss preview/취소, FeedbackContext mode·legacy·forgery·queue/receipt/registration regression; 실제 screenshot/trace 정제. |
| I13-V13 | 2,3,4 | F11 및 #12 음성: XSS/active HTML/remote style/URL/formula/DDE/macro/metadata spoof/prototype/depth/size/protected prefix·BOM/control/fullwidth, 실제 실행 및 egress 0, unsafe paste/copy/fallback reject. |
| I13-V14 | 1,2,4 | F10 canonical 50×20/500×20, 동일 환경 paired NATIVE/EXTENDED, warm-up 3, 일반 n30 median/p95, 대형 n≥5 median/max. load/paste/edit/undo/save completion/restore, heap/bundle/limits, 500×20 5/5 목표; #8 0/5 비교. |
| I13-V15 | 1,3,4 | 실제 Windows Excel NATIVE/EXTENDED, F01~F05 각 양방향(Excel→Web→Excel, Web→Excel→Web), F04 1900/1904; exact metadata·oracle·permission·보호 접두사 actual. 기존 수동 절차 + 모드별 확장. 환경 없으면 NOT TESTED, 별도 Owner 승인 전 release/close 차단. |
| I13-V16 | 3,4 | 실제 한국어 OS IME 조합/확정/취소·Enter/Space/Tab/undo·읽기/feedback/async 저장, 한/영/베트남어. synthetic CDP 대체 불가. |
| I13-V17 | 1,4,5 | independent oracle/evidenceKind/ledger/canonical hash·모드/환경/fixture mismatch·duplicate rejection, 기준/분모 유지, effort ledger/8h 검산, exact registry+all required case+docs/실패 원장/회귀, actual result vs harness status. |

V01~14,V17 자동/관측(실제 제품 실패를 검출한 harness 성공과 구분), V15/V16 필수 manual. #8 기존 자동 검증 25 tasks,104 unit,24+24 E2E는 역사, 새 expected count는 실제 discovery 등록으로 결정. F10 성능 목표 기존 2s/5s load/paste, p95 edit 100ms, 대형 save/restore 5s; 성능 감점과 data loss/hang/crash gate 실패 구별. 각 V의 상세 비교 기준은 [비교 계획](../../benchmark/doc-tiptap-extended/PLAN.md). 수동 상세는 [기존 Windows 절차](../../../tests/manual/windows-excel.md)에서 mode별 실행 절차 확장(계획 반영).

## 7. Runner/실행 및 종료 조건

- HIGH(clipboard/security/lock/persistence/feedback/common route), workflow_mode=LOCAL_ONLY, execution_mode=SINGLE 기본, 초기 High 권장·실제 model/effort 기록; 독립 보안/데이터 보존 검토가 필요할 때만 read-only 최소 MULTI, 실제 active effort 합. #8/12/17/23 기존 regression/test 유지, 현재 source 확인. #13 등록 없음. 구현 시 issueVerification[13].coverage=ISSUE_13_TIPTAP_EXTENDED, AC1~5→V01~17→task IDs, manualRequired=['manual.windows-excel','manual.os-ime']와 실제 증거 계약; #8의 승인된 manualRequired=[]를 복사하지 않는다. product.performance는 #13 synthetic paired 측정과 #24 최종 실측 분리. cases.json actual test discovery, new paths 영향 매핑, scripts/verify/docs.mjs의 ledger issue 목록에 13, I13-F01~ 실제 failureId 및 regressions/manualChecks 연결. existing docs.integrity/registry exact plan negative(누락 case/범위 drift/skip/manual evidence) 검증. 자동 releaseGate를 미실측과 섞지 않는다.
- 착수 시 git fetch/status/실제 base, #8 원래 기능·손실 및 #12/#17 API, exact version/approval, #26~#28, 기존 #23 게시 범위 확인. QUICK --plan scope 확인(계획/exit 0 자체 PASS 아님). 모드·경계→P0 mapper/import/copy→저장→서식/UX 순서, 매 단계 targeted QUICK 및 실제 실패 원장 append. shared 변경 시 FULL 확대.
```bash
npm run verify -- --mode QUICK --issue 13 --base <actual-base> --plan
npm run verify -- --mode QUICK --issue 13 --base <actual-base>
npm run verify -- --mode FULL --issue 13 --base <actual-base> --no-reuse
```
- 동일 checkout/port/DB/clipboard 병렬 조작 금지. 최종 검증 중 source/index 수정 금지. exact task/actual discovered/executed counts/exit/seal, source/lock/fixture/criteria/env, install graph/NOTICE/egress/Chromium/dev·preview/independent oracle, paired performance/effort/UI evidence 수집. 이후 source drift는 영향 재검증. raw evidence private .local/output ignored, repo에는 합성 정제/opaque ID/hash만. docs-only plan 변경은 제품 PASS 아님.
- [실패·미검증 원장](../../ISSUE_13_FAILURE_ANALYSIS.md) append-only; [Regression Index](../../REGRESSION_INDEX.md). #8 I8-F01~F09, #12 I12-F01~F04, #17 I17-F01/F02, #6/#7, #3/#4/#5, #23 관련 regressions 유지. source/fixture/env/command/exit/expected/actual/cause/fix/retest/remaining risk 기록. README/DESIGN/AGENTS/NOTICE 관련 변경 또는 N/A 이유. 실제 결과/effort/토큰 UNKNOWN(계획만), 위임 0. 제품 점수·선정/배포 없음.
- **종료점:** 구현/실제 검증/문서 정합성 → 필수 gate 충족 또는 #13 별도 명시 승인 범위 → 일반 fast-forward main/원격 SHA 확인 → Owner FINAL 요청. 미완료 AC 임의 체크 금지, #8 승인으로 #13 manual gate 해제 금지. actual product FAIL/UNSUPPORTED와 성공한 검출 검사 분리. #18/#19/#20/#24/#25, #26~#28 조건 유지. GHCR/운영/PR/Actions/자동 close 금지.

## 8. Codex 인계

최신 main 및 Issue #13에서 본 문서, [비교 계획](../../benchmark/doc-tiptap-extended/PLAN.md), #8 원본 결과/실패, #12/#17 실제 공개 API, AGENTS/DESIGN/CRITERIA/FIXTURES/Runner를 확인. 이전 작업 누적 active effort부터 시작, 480분 한도 추적 및 360분 점검. P0 우선, NATIVE 무변형, 공유 lock/feedback/route/admission/runner writer 직렬. 확정된 요구 반복 질문 금지. 계약/라이선스/보안 변경·8h 초과·실환경 미실행 release 승인 필요 시 차단 기록 및 Owner 판단 요청. 구현/검증 실제 source·효과·제약 보고 및 Owner FINAL 요청, 자동 종료하지 않는다.

## 9. 로컬 구현 및 검증 기록 — 2026-12-04

- 출발 원격 main `d237c3fc96ff7bd910121bc5801f8c308aae3b44`. Issue #13 OPEN 및 추가 댓글 없음, #8/#12/#17 CLOSED. 원본 폴더는 초기 문서만 있던 상태로 별도 `bm_webeditor-issue-13` Git 체크아웃을 사용했다. GitHub 조회에서 actor ADMIN, Actions 비활성, main branch rules 0, classic protection 없음. V15/V16 및 Owner 승인 전 원격 반영 gate는 BLOCKED다.
- HIGH, `LOCAL_ONLY`, `SINGLE`. 로컬 Codex GPT-6, 가용 모델 세부 variant/effort 및 실제 토큰 수 UNKNOWN(이 세션에서 계량값 미제공). 위임 0. 후보 코드·공통 연결·검사 등록 writer를 한 명으로 유지했다.
- REUSE_DECISION. #8 편집·TOC·공통 편집 화면, NATIVE clipboard 경계/1MiB 초안 및 동결 fixture 재사용. #12 공개 extract/serialize 및 브라우저 이벤트 포트 연결. #17 NeutralTable/Range 및 NativeSnapshot 검증, Excel formula `SHEET_TO_DOC`의 캐시 projection, IndexedDB strict transaction과 원본 raw/revision CAS를 채택. 실제 시트·참조·SQLite 통합은 후속 범위다. 신규 third-party 0. lock은 기존 `@bm/exchange@1.0.0` workspace edge만 추가했다.
- TEST_LIFECYCLE_REVIEW. 기존 test 및 실패 원장·점수·fixture 보존. Foundation의 구 EXTENDED 거부 assertion은 DOC-A와 명시된 허용 case의 positive, 다른 후보·F12·중복/위조 query 차단으로 갱신. V01~V17 → AC/Registry/실제 case 및 수동 절차 연결. 비교 전후는 [합성 관측](../../benchmark/doc-tiptap-extended/RESULTS.md), 이력은 [실패 원장](../../ISSUE_13_FAILURE_ANALYSIS.md)과 [회귀 인덱스](../../REGRESSION_INDEX.md).
- UI_POLICY_RESULT. 기존 작업면에서 모드 선택·전환, 독립 초안, 명시 Excel 붙여넣기 및 선택 영역 복사/실제 clip 쓰기 성공 후 잘라내기, 교체 확인, 셀 서식·행 높이·개요 명령 및 상태를 연결했다. 손실은 표준 LossReport에서 합산하며 Escape로 대기 중 붙여넣기를 취소한다. ID는 진단 상세에만 표시한다. 브라우저·키보드 및 합성 Chromium IME는 실제 브라우저 증거로, OS IME는 별도 수동 항목으로 기록한다.
- DESIGN는 모드 경계 구현 및 R16 검증 연결만 갱신한다. AGENTS 변경 N/A(운영 규칙 적용), NOTICE 내용 변경 N/A(이미 등재된 동일 정확 제3자 패키지), GHCR/운영 배포 N/A(별도 승인 없음). V15/V16 및 원래 AC가 미충족인 상태에서 #13 Owner FINAL 및 범위 결정이 필요하다.

## 10. FULL 검증, 개발 노력 및 Owner 결정

### 검증 영수증

| 단계 | 명령 및 결과 |
| --- | --- |
| 최초 QUICK | `20261203153758-ff2c0886593a`, exit 130, staged 공백 지적 이후 자동으로 시작한 실행을 취소했다. |
| 개발 QUICK | `npm run verify -- --mode QUICK --issue 13 --base d237c3fc96ff7bd910121bc5801f8c308aae3b44`. `20261203153827-1e4eb76dd2c1`, exit 1, PASS 20/FAIL 3/BLOCKED 2. 권한 준비 및 라이선스 도구 경로를 수정했다. |
| 개발 QUICK 재실행 | 동일 명령 및 보정된 정확 Node/npm 경로. `20261203154607-d10812c263fe`, exit 1, PASS 23/FAIL 1/BLOCKED 1. F10 두 환경 paired 측정이 통과했다. Preview의 합성 조합 후 저장 상태 경합은 별도 수정했다. |
| 대상 재검사 | `npm run test:e2e -- tests/e2e/doc-tiptap-extended.spec.ts --grep 'I13-V04\|I13-V11\|I13-V12'` 및 `BM_E2E_DEV=1` 동일 명령. Preview 3/3, dev 3/3, exit 0. |
| 최종 자동 검증 | `npm run verify -- --mode FULL --issue 13 --base d237c3fc96ff7bd910121bc5801f8c308aae3b44 --no-reuse`, `20261203155733-fd49338cbc59`. EXACT, 자동 ELIGIBLE 및 25/25, exit 0, reuse 0. Vitest 106/106, preview 36/36, dev 36/36. |
| 로컬 컨테이너 | 코드 `8f3ef0921f76cda5ab87fe183e09f243d998bba0`에서 Linux/amd64 `sha256:f4a26a4518fc6083e63c207c2ed40bd4bd320adba90288b992385248908209c9` 빌드 및 `--network none` smoke exit 0. 두 모드 URL/closure asset, CSP, non-root queue·Origin/세션 검증. |

코드 `8f3ef0921f76cda5ab87fe183e09f243d998bba0` · source/lock/fixture/criteria/environment 및 봉인은 [결과](../../benchmark/doc-tiptap-extended/RESULTS.md)에 있다. FULL 총 elapsed 595.18초, task 합 588.95초, 명령 24개. raw 산출물 626,803,396B, stdout/stderr 528,876B, summary 797B, excerpt 0B. 러너 LLM 호출 0, 작업 세션의 실제 토큰 UNKNOWN. 결과 문서 커밋에서는 위 코드와 자동 테스트, lock 및 동결 기준이 동일함을 회귀 검사했다.

| AC | 검증 범위 및 현재 판정 |
| --- | --- |
| AC1 | V01~V07, V10·V11·V14·V17의 실제 자동 case와 [쌍대 관측](../../benchmark/doc-tiptap-extended/RESULTS.md) 확보. V15 Windows 전후 비교 NOT TESTED. |
| AC2 | V03~V11, V13·V14의 값·구조·손실 및 저장 회귀 검출 PASS. Windows에서의 동등 손실·서식 결과는 수동 판정 대기. |
| AC3 | V02·V04·V06·V08~V13 Chromium clipboard/보안/피드백/합성 IME PASS. V15/V16 NOT TESTED. |
| AC4 | V01·V13·V14·V17 자동 검출 PASS, NATIVE F01/F05 및 F10 손실 보존. 제품 release gate BLOCKED. |
| AC5 | V01·V17의 Runner/fixture/문서 정합성 및 effort 기록. Owner FINAL 대기. |

V01~V14 및 V17의 자동 검출 상태가 PASS다. V15의 #24 Windows Excel 두 방향과 V16 실제 OS IME는 `manualRequired`, 모두 NOT TESTED. 앱 사용자 흐름에서 수식 캐시·부분 병합·stale/abort·권한 차단을 확인했으며, 브라우저 quota와 BFCache lifecycle은 합성 절차로 검증했다. 제품 채택이나 Windows 호환 판정에는 실제 환경 및 보존 증거가 필요하다.

### 실제 개발 시간 기록

KST에서 도구에 기록된 시작·소스 고정 시각을 기준으로, 조사·설계·코드·디버깅·테스트 작성이 있었던 짧은 작업 구간을 분 단위 올림해 전부 후보 예산에 산입했다. 짧은 대기와 공유 연결 시간까지 포함한 보수적 상계다. 세부 패킷별 초 단위 active 시간은 따로 계측하지 않았다. 이 작업 이전의 PLAN에는 실제 경과 시간이나 후보 특화 노력의 계량값이 없으므로 이전 PLAN 노력은 UNKNOWN이다.

| KST 작업 구간 | 산입 | 실제 범위 |
| --- | ---: | --- |
| 00:13~00:38:27 | 26분 | E1~E6 및 신규 브라우저/회귀 작성, 최초 코드 고정 |
| 00:41:45~00:46:07 | 5분 | E2/E3 권한 경합 수정, E1 정확 Node/npm 경로 복구 및 재고정 |
| 00:47~00:56:58 | 10분 | E5/E6 복원·IME 상태 및 공통 viewer 수정, E4 범위 회귀 작성, 대상 재실행과 소스 고정 |
| 총 산입 상계 | 41분 | 후보 전용 실행 소스 +964 LOC, 새 브라우저 테스트 +689 LOC. 신규 직접 third-party 0, 기존 workspace edge +1. |

이번 실행에서 480분 기준 41분을 산입했으며 360분 재평가 시점에는 도달하지 않았다. 이전 PLAN 시간을 추가 산입할 근거는 Owner가 확인한다. 대기 및 별도 Docker/FULL 측정은 위 러너 실행 지표로 기록한다. 결과 문서 정리와 현황 보고는 후보 구현 시간에서 구분한다. W07 계산식과 동결 51그룹/220단위, 6 anchor, 9 mandatory gates와 분모를 유지한다. 이 비교에서 제품 점수는 산정하지 않았다.

### 게이트 및 인계

#26 FortuneSheet 보안 FAIL/runtime BLOCKED, #27/#28 BLOCKED/OPEN을 유지한다. V15/V16 미실행으로 main/release/close는 BLOCKED다. 원격 main과 #23 게시 태그의 로컬 작업에 의한 변경은 없다. Owner가 실환경 실행 후 수용 여부를 판단하거나, #13에 한해 로컬 합성 검증·손실 기록의 반영/종료 범위를 별도로 승인해야 한다. 실제 조합·첨부·선정은 #18/#19/#20/#24/#25에서 기존 조건을 따른다.

## 11. Owner FINAL 승인 — 2026-12-04

Owner가 로컬 합성 검증과 관측 손실 기록을 #13의 main 반영 및 수동 종료 범위로 수용했다. 승인 근거는 로컬 구현·검증 보고의 범위 선택 요청에 대한 Owner의 “승인합니다.” 답변이다.

| 항목 | 승인 범위와 판정 |
| --- | --- |
| #13 수용 범위 | DOC-A EXTENDED 구현, NATIVE 기준선과 분리된 로컬 F01~F06/F10/F11 결과, I13-V01~V14/V17 자동 검증 및 관측 손실 기록 |
| 수동 V15/V16 | 실제 Windows Excel 양방향 및 OS IME는 각각 NOT TESTED. [#24 실환경 비교](https://github.com/planner77/bm_webeditor/issues/24)에서 [수동 절차](../../../tests/manual/windows-excel.md)와 기존 증거 요구를 적용한다. |
| 제품 release 및 선정 | Runner `releaseGate=BLOCKED`. 동결 criteria/fixture, #26~#28 편입, #18/#19 제품 조합과 #24/#25 조건을 유지한다. |
| GitHub | clean 소스의 일반 fast-forward와 [#13 수동 종료](https://github.com/planner77/bm_webeditor/issues/13) 승인. GHCR/운영 배포는 별도 승인 대상이다. |

자동 검증 소스 `8f3ef0921f76cda5ab87fe183e09f243d998bba0`의 FULL `20261203155733-fd49338cbc59` 봉인을 재확인했다. 후속 커밋 범위는 정제된 관측 결과와 Owner 결정 문서다. 코드, 자동 테스트, lock 및 fixture가 자동 검증 소스와 같은지 Git으로 대조했다. 문서 링크·형식·회귀 원장 연결은 별도로 재검사했다. 이 승인 단계는 LOCAL_ONLY/SINGLE, UI_POLICY_RESULT=N/A(문서 및 운영 기록)로 진행했다. 원격 SHA와 수동 종료 영수증은 Issue에 기록한다.
