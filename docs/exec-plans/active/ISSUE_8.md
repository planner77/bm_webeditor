# ISSUE_8 Work Packet — DOC-A Tiptap OSS NATIVE / 상세 설계 및 검증 계획

상태: **PLAN / REUSE_REVIEW 설계 단계**, 2026-12-03. [Issue #8](https://github.com/planner77/bm_webeditor/issues/8) 원래 AC 5개를 유지한다. 구현/실측/Owner FINAL 전, 체크박스 미체크. 설계 조사 base `eaebdb18359c989d16e8f683ba906193bdbccdbf`. #3/#4/#5/#7 CLOSED 확인; #6/#12/#17 CLOSED 확인. 실제 로컬 착수 시 최신 main 및 Owner 결정, remote gate, source diff를 재확인하고 실제 base를 별도 기록한다. 선행 #3/#4/#5/#7의 수용은 #8 기능 PASS가 아니다.

## 1. 범위·결정·추적

- 목표: 기존 독립 DOC-A 앱을 공식 OSS 설정으로 실제 문서 편집 가능하게 하고 NATIVE 재실행 및 확장 전 관측 기준선을 확보한다. R01~R04/R07~R09/R12/R16, F01~F06/F10/F11. 후속 #13 EXTENDED, #20 HTML/Markdown/JSON·이미지/첨부 연계, #22 출력 feasibility, #24 최종 동등 실측, #25 선정. #17 중립 계약은 보존하되 실제 변환/import 연결은 #13/#18; NATIVE에서 #12의 EXTENDED clipboard 변환 및 #17의 교환 정규화를 사용하지 않는다.
- 확정 기준: [AGENTS](../../../AGENTS.md), [DESIGN](../../../DESIGN.md) §§3~7, [ADR-0001](../../architecture/ADR-0001-technology-and-oss.md), [CRITERIA](../../benchmark/CRITERIA.md), [FIXTURES](../../benchmark/FIXTURES.md), [Runner](../../architecture/VERIFICATION_RUNNER.md). #2 D1~D10·#4 v1-rev1 동결(51그룹, 220단위, document 54.5/sheet 37.5/integration 8, 총 100, 6 anchor/9 mandatory gates). criteria SHA-256 fe4f838fe83736857d8a90ec1b0e8d57a7d24e7930873526b87aad8d2d92b6b9; 실제 파일/manifest/입력/expected 지문을 재검산. 동결 파일 수정 금지; 불리한 단위 삭제/N/A 처리 금지.
- 편입: DOC-A ALLOWED(정확 설치/보안/라이선스/오프라인 재검증 필수). #26 FortuneSheet security FAIL/runtime BLOCKED; #27 Univer·#28 CKEditor BLOCKED/OPEN. Hub 엔진 없는 안내/차단·2×2 논리 후보 유지. 상용/Pro/trial/cloud, 외부 runtime, 사내 데이터, 원격 CI/PR, 운영 배포/GHCR, 실연계/실시간 협업, DB 도입은 범위 외. AUTH_POLICY=EXISTING_ONLY. 새 실 GitHub feedback 등록은 별도 Owner 승인 없이는 금지; #29 재등록 금지.
- 설계 결정(기존 승인 범위 내 제안): 기존 @tiptap/core/pm/starter-kit 3.35.1 유지 우선, 공식 OSS extension 최소 추가; 기존 React/TS/Vite·독립 loopback 유지. 엔진 버전/기준/범위 변경, 공통 계약 확대, 비공개 API/fork, 위험 처리로 기능 변경, 미실측 AC 종료는 별도 Owner 결정. Native table/focus/outline UI 바인딩 및 관측은 허용; 기능 구현을 대체하는 custom parser, style attributes, table algorithm, heading hierarchy generator, HTML/TSV serializer, transformPasted*/handlePaste를 통한 변환, synthetic clipboard를 실제 Excel로 가장하는 행위 금지. 기능 미지원은 근거와 loss로 기록하고 #13 backlog로 넘긴다.
- RISK=HIGH: lock·clipboard security·snapshot·공통 route/feedback/registry 영향; QUICK 개발, 최종 FULL --no-reuse. workflow_mode=LOCAL_ONLY, execution_mode=SINGLE 기본(high reasoning 권장, 실제 모델/effort 기록). MULTI는 독립 보안 검토 또는 데이터 보존/회귀의 읽기 전용 검토가 실질적으로 필요한 때만, 위임 이유/범위/모델/비용 기록. 한 writer가 공유 lock/registry/route/docs 직렬 갱신. 다른 후보 병행 시 gate 및 충돌 확인.

## 2. REUSE_DECISION / 파일 소유권 및 변경 제안

| 대상(현재 확인) | 재사용 및 변경 범위 |
| --- | --- |
| `apps/doc-tiptap/src/main.tsx` / `editor.tsx` / `draft.ts` | 독립 lazy mount, Editor instance, pagehide/BFCache disposal, tab-scoped sessionStorage/오류/초기화/feedback 유지. 기존 엔진 진입점을 중복 생성하지 않고 native config/adapter/toolbar/outline/fixture loader/snapshot validator를 작은 모듈로 분리. 실제 경로는 repo 검토 후 확정. |
| `apps/benchmark/src/routes.ts` / `main.tsx` | 현재 launchUrl은 F06-C01만 허용; DOC-A/NATIVE 및 명시 document case allowlist F01~F06/F10/F11로 확장(다른 case/후보/mode/중복·임의 query 차단). F12 실연계는 범위 외. 공통 route/selector는 최소 수정, 새 엔진 import 없음. |
| `packages/contracts/src/adapter.ts`, `schema.ts`, `results.ts` | DocumentAdapter, Result, Capability, NativeSnapshot, LossReport, validateSnapshot, validateBenchmarkResult, createResultLedger 재사용. 필요한 기능 미지원은 UNSUPPORTED error/capability. 기존 계약 이름·버전 변경 금지. 관측 adapter가 엔진을 바꾸거나 clipboard를 대체하지 않음. |
| `packages/fixtures/src/index.ts` / `data/v1` | fixtureRef/getCase/rubric 및 독립 oracle 재사용. 현재 foundationDocument는 F06 기본 문단만 노출. 승인된 입력을 읽는 순수 로더만 필요한 만큼 추가, expected는 테스트/관측 전용(엔진 출력 생성에 사용 금지). 동결 fixture/manifest/criteria 수정 금지. |
| `packages/ui/src/index.tsx`, styles.css, feedback | 공통 workspace/status/control tokens 및 #6/#7 FeedbackWorkspace 유지; document-editor의 editor-surface/status-panel 기존 의미 키로 접수. toolbar/outline/table component key 확대가 필요하면 공통 writer·validator/queue·회귀 영향 검토 후 별도 협의. 현재 계약 밖 키 위조 금지. |
| `packages/exchange`, `scripts/local-exchange` | #12/#17 공통 계약 참조/회귀만. 현재 source/bundle gate는 doc-a의 @bm/exchange 및 parse5/entities import를 금지. NATIVE에서 허용 목록 변경 금지. |
| `scripts/verify/registry.mjs`, `cases.json` | #8 coverage 미등록; AC1~5 및 I8-V01~V15 exact mapping, 실제 발견 case, fixture/실패 ID 등록. 신규 path 영향 매핑과 기존 runner 회귀 추가. |
| `tests/e2e/foundation.spec.ts`, feedback.spec.ts, clipboard.spec.ts, `tests/unit/**` | 기존 lifecycle/차단/feedback/clipboard 계약 테스트 유지. 신규 실제 엔진 검증은 tests/e2e/doc-tiptap-native.spec.ts 및 필요 시 기존 unit 구조 내 doc-tiptap suite. 신규 테스트 dir는 mapped/QUICK/coverage/보고서 등록 필요. 현재 F05 route 차단 등의 과거 assertion은 의도된 허용 범위 변경만 전/후 대체 검증(기존 fail-closed intent 유지, 삭제·skip 금지). |
| `apps/doc-tiptap/package.json`, root lock, THIRD_PARTY_NOTICES.txt | 기존 workspace 유지, exact 버전/전이 graph/NOTICE 검사. 후보 전용 코드만 import, 공통 lock writer 직렬. 보안/라이선스 실패 시 설치/정상 제공 중단, Owner 판단. |

TEST_LIFECYCLE_REVIEW: I3-F03/F05/F06/F07/F08/F10, I4-F01/F02/F03/F04, I5-F03/F04/F07, I6-F01~F04, I7-F01~F04, I12-F01~F04, I17-F01/F02 연결. 현재 #17 마지막 FULL 25/25, unit 103/103, dev/preview 각 13/13은 역사 참고이며 #8의 목표 count나 새 PASS가 아니다. 실제 추가 case/실행 집합 비교.

## 3. 기술 아키텍처 및 OSS 패키지 사전 점검

```text
Hub (route/case/admission) ── explicit loopback link ── DOC-A app
  FeedbackWorkspace / Status / toolbar / outline / table actions
                        │ public commands, onUpdate / selectionUpdate
          DOC-A native controller / DocumentAdapter
                        │
           Tiptap Editor / StarterKit / OSS extensions
            ├─ ProseMirror JSON + documented native history
            ├─ native browser paste/copy / CellSelection
            └─ TableOfContents official anchor data
                        │
       draft/sessionStorage (scope & JSON validation, native source)
       observation-only capture → independent fixture oracle → result ledger
       feedback → existing local Queue → separately authorized Codex (#7)
```

| 후보 extension / 공식 경로 | 설계 및 확인 사항 |
| --- | --- |
| @tiptap/starter-kit 3.35.1 | heading levels [1..6], paragraph, bold/italic/underline/strike, lists, quote, link, history/undoRedo, code 등 공식 기능만 활성화; 보안상 불필요한 기능은 문서화. 기존 disabled 설정에서 필요한 기능을 명시적으로 되살린다. |
| @tiptap/extension-table (TableKit 또는 개별 공식 extensions) | Table/TableRow/TableHeader/TableCell, resizable 공식 설정, insertTable/addRowBefore/After/addColumnBefore/After/deleteRow/Column/Table/mergeCells/splitCell/toggleHeader 등 공개 명령 및 실제 cell selection. TableKit.configure 지원 확인. sticky header는 공식 기능/문서화된 설정 여부 측정; 자체 CSS sticky/header algorithm으로 native 점수 보정 금지. |
| @tiptap/extension-table-of-contents | 공식 onUpdate/anchors, heading types, 실제 level/id/pos/scroll state. 기본 제공 depth/index 의미를 oracle과 비교. 공식 기능이 exact 설치에서 OSS/지원되지 않으면 UNSUPPORTED 근거/Owner gate, 커스텀 hierarchy는 #13. |
| @tiptap/extension-text-style, @tiptap/extension-text-align, 필요 시 @tiptap/extension-highlight | 공식 TextStyleKit 또는 공식 mark/functionality, font/font-size/color/paragraph align. text background와 cell fill은 별개. cell custom attribute(border/fill/format/wrap) 추가 금지; native roundtrip 결과에서 속성 손실 측정. |
| @tiptap/extension-image (F06 합성 로컬 자산에 한함) | 공식 image node의 OSS 및 offline/안전 경계 확인. 동일 origin 합성 fixture, 외부 URL/data URI/파일 upload 범위 확인 및 fail-closed; 임의 attachment/storage/Markdown 변환은 #20, 미측정 또는 확인된 미지원 기록. |

공식 근거(조회 시점 문서 기능, 설치 증거 아님): [Tables](https://tiptap.dev/docs/editor/extensions/tables), [TableKit](https://tiptap.dev/docs/editor/extensions/functionality/table-kit), [Table](https://tiptap.dev/docs/editor/extensions/nodes/table), [TOC](https://tiptap.dev/docs/editor/extensions/functionality/table-of-contents), [Document helpers](https://tiptap.dev/docs/editor/extensions/document-helpers), [Text styling](https://tiptap.dev/docs/editor/extensions/text-styling), [Text formatting](https://tiptap.dev/docs/editor/extensions/text-formatting). Codex 착수 시 npm view exact package@3.35.1 version/license/peerDependencies/engines/repository/dist.integrity 및 설치 tarball LICENSE/NOTICE/tag/export 확인; npm ci strict, npm ls, SBOM, all/prod audit, NOTICE, offline clean build/dev+preview netlog. 버전이 없거나 OSS/peer/security 조건 불충족이면 임의 latest/상용 대체 금지; owner 결정 요청. 공식 API 문서와 실제 exact package 차이는 실제 패키지 우선. package 설치 전 기능 PASS/지원 확정 금지.

## 4. 세부 설계

### 4.1 route/fixture/모드
- `/` 기존 기본 F06 문단 및 tab draft 호환 유지; case query(candidate=DOC-A&mode=NATIVE&case=Fxx-C01)는 allowlist + manifest domain + admission 확인. F01~F05, F10/F11 선택 시 승인 입력만 명시 로드, F06는 기존 초기 문단을 보존하고 전체 F06 fixture를 명시적 “평가 원본 열기”로 열 수 있게 한다(기존 초안 덮어쓰기 확인). F10 크기 2종은 같은 canonical case 내부 세부 시나리오이며 fixture hash 변경 없음. 입력/expected를 같은 변환 결과로 생성 금지.
- 초기 fixture data를 문서 seed JSON으로 작성하는 것은 테스트 준비/원본 생성에 한정, 실제 Excel 붙여넣기 또는 export 경로로 사용 금지. F01~F05 Web 원본은 공개 명령/native JSON으로 재현 가능하게 생성하고 seed 자체의 독립 oracle 차이도 기록; 실패한 원본 구축을 Excel 변환 실패로 은폐하지 않는다. 실제 F05 HTML/TSV를 native event로 넣는 자동 경로는 SYNTHETIC_ENGINE, Excel 관측은 WINDOWS_EXCEL. 잘못된 case/mode/unknown query/중복 query/차단 candidate는 엔진 import/mount 전 거부. EXTENDED route는 #13 승인까지 금지; NATIVE 재실행 entry/config/결과 분리 보존.
- DocumentAdapter mount/dispose/get/setNativeSnapshot/readOnly/command/undo/redo/headingOutline 연결. setNativeSnapshot은 계약+engine schema 검증 후 원본 변경 전 완전 검증, readOnly reject, 동일 scope/engine/mode/fixture/revision. selectedTable/exportTable은 공개 엔진 구조를 읽어 관측할 수 있는 값/span/size만 반환(지원 불가 필드는 loss 또는 명시 UNSUPPORTED; 오류 타입 계약 유지); importTable/중립 변환 등 NATIVE가 제공하지 않는 호출은 UNSUPPORTED. command 결과는 실제 transaction 변경 확인, no-op을 changed=true로 표기 금지.
- 라이프사이클: loading → editable/read-only/blocked → dirty/saved/error → dispose; editor 단일 instance, listener 해제, onUpdate revision 증가/실제 저장 확인, 선택만 변경 시 저장 revision 증가 방지. 명령은 schema/selection/permission에 따라 disabled(미지원 사유 tooltip); 실제 .can()/반환/transaction으로 확인. Tab/BFCache, 이전 선택/undo 범위(현재 instance에서 보존, 재개 시 초기화)를 명시.

### 4.2 표와 clipboard
- 엔진 기본 ProseMirror ClipboardEvent paste/copy, 공식 Table/CellSelection 기반 실제 user selection; HTML/TSV native 처리 그대로. 개발 측 관측은 clipboard MIME 종류·byte 길이·permission 등 metadata만, 원시 payload 로컬 제한 경로, 입력 수정·강제 처리·custom serialization·#12 createClipboardAdapter 호출 금지. 테스트 harness는 실제 user 경로와 synthetic injection 구분, 동일 content/input oracle로 검산.
- 내부 행/열 추가·삭제, 병합/분할, header toggle, width resize(공식 기능), table 삭제 확인, cell selection과 keyboard, undo→redo→저장→reload; 병합 anchor/covered positions 및 모든 값 누락·중복·순서/표 범위 검산. native colspan/rowspan/colwidth와 화면 DOM 비교, 사용자가 수정하지 않은 셀 보존. row height/고정 헤더/서식 미지원은 검증 전 UNKNOWN, 검증 후 명시 loss. text/leading zero/long ID/locale/date1900/1904 표시 보존; 타입 미제공 추정 금지. 표는 수식 계산기 아님.
- F11: 문서화된 공식 URL/스키마/옵션·브라우저 네트워크 제약으로 안전한 입력 경계; untrusted HTML 활성 태그/handler/위험 URL/style/network/formula injection/oversize를 실제 확인. 필요한 공통 안전 거부는 전체 입력의 fail-closed 차단이며 필터/repair/변환 금지; blocked candidate 동작과 보안 차단 구분, 원본·selection·revision 보존 검산. 외부 요청/실행/위험 Excel formula export가 관측되면 즉시 중단, 결과 FAIL·실패 원장, 재현 가능한 합성 자료만. 보안 가드로 가공해 native 점수 개선하지 않는다; 안전한 재현 방법이 없으면 BLOCKED/Owner 협의. CSP/NetLog/외부 URL test를 포함(실제 사내 주소 금지).

### 4.3 제목·TOC/서식
- H1~H6 의미 요소와 DESIGN UX-03 크기 1.50/1.35/1.25/1.15/1.075/1.00em, weight 650. 공식 TOC onUpdate 데이터를 그대로 렌더, 클릭 공식 anchor/pos로 scroll/focus(읽기 모드 편집 금지). 기본 엔진의 실제 level/depth/순서 관측; duplicate “범위”, heading move/rename/promote/demote/delete/undo/reload의 7개 목표 비교. fixture logical IDs ↔ 실제 고유 anchors는 독립 identity mapping으로 검증(텍스트 중복으로 매칭 금지); 자체 부모 계산으로 오답을 숨기지 않는다. 빈 outline 상태/접기/접근성/overflow.
- 일반 paragraph/list/quote/link/bold/italic/underline/strike/font/size/color, 추가 공식 align/highlight 등. F06 기준 image/attachment는 각각 실제 native 지원/미지원과 별도 #20 범위 구분. 링크는 안전 허용 범위, 외부 network 금지. HTML/JSON native API 출력 관측 가능하나 #20 Markdown roundtrip/첨부 storage 및 #22 PDF/SVG/발표 기능 완료 주장 금지. fixed rubric의 해당 단위는 분모에 보존.

### 4.4 Native snapshot / 복원
- 기존 NativeSnapshot schemaVersion=1 envelope(engineId DOC-A, engineVersion exact, NATIVE, fixtureRef, revision, kind=document, content=engine JSON). 현재 draft.ts의 validContent는 doc/paragraph/text만 허용하므로 엔진 공개 schema 검증 + 독립 allowlist(실제 extension node/mark attrs, 안전 URL, JSON finite/size/depth/prototype, required topology)로 확대. nodeFromJSON/check 등 exact public API 확인; parse 이후 silent drop/coercion/repair 금지. unknown node/mark/attr/version, wrong scope/hash, malformed table/overlap, stale revision, unsafe data는 원본 불변 및 읽기 전용 오류. 정확 accepted JSON roundtrip; 공식 generated heading attributes/ID 안정성 검증, 예측 불가 ID를 hardcode하지 않는다.
- 기존 key bm-draft:v1:DOC-A:NATIVE:<case>:<fixtureVersion>:<hash>, 1 MiB 한도 및 r1~r999999999 유지 우선. 기존 문단 초안은 새 schema의 유효 subset으로 무손실 복원; 필요한 migration은 원본 보존 + 명시 승인/버전, overwrite 금지. 새 scope 서로 격리; quota/limit/invalid restore/save 실패 시 last good raw 보존·dirty 상태/재시도/이탈 확인. 대형 F10 snapshot이 한도를 넘는 경우 실제 실패/limit 기록, 별도 승인 없이 cap 완화나 truncate/chunk로 baseline 보정 금지. Reset은 확인 후 해당 키만 삭제, 취소/실패 불변. 자동 저장은 composition 중 불필요한 transaction/DOM 재생성 금지; 실제 latency와 저장 실패 관측. history reload 보존을 주장하지 않되 same instance undo/redo 필수.

### 4.5 UI/UX 및 feedback (DESIGN UX-01~09)
변경 전 실제 Foundation 개략(현재 구현 조사):
```text
[Hub로 돌아가기]  Tiptap
[합성 기본 문단               피드백   초기화]
[기본 문단 편집 영역                         ]
[저장 상태] [진단 상세]
```
변경 후 설계 목업(실제 브라우저 캡처 아님):
```text
[Hub로 돌아가기] Tiptap | NATIVE | [시나리오 ▾] [평가 원본 열기] [초기화]
[제목 ▾] [B][I][U][S] [목록 ▾][인용] [글꼴/크기 ▾][색 ▾][정렬 ▾] [표 ▾] [↶][↷] [읽기]
┌ 문서 개요  [접기] ┬────────────── 문서 편집 영역 ────────────────┐
│ 개요              │ 제목 / 문단                                │
│  범위             │ ┌────┬────┬────────┐                      │
│   항목            │ │ 다단 헤더 (병합)  │ [표 선택 시 명령 ▾]  │
│    세부           │ ├────┼────┼────────┤                      │
│    ...            │ │ 값 │ 값 │ 값     │                      │
│                   │ └────┴────┴────────┘                      │
└───────────────────┴────────────────────────────────────────────┘
[저장 상태/읽기 전용/오류 및 재시도]  [피드백] [진단 상세 ▾] [측정 결과]
```
- 36px desktop, 28~32px compact toolbar, coarse 44px targets. 좌측 220~280px 제안, 접기 및 좁은 폭(390/768)에서 overlay/탭; 1024/1440/1920 main 편집 폭 우선, 표 내부 scroll, page horizontal overflow 금지. outline/toolbar collapse로 편집 선택/undo 유지, toolbar overflow keyboard 접근. 내부 IDs/sha는 진단 상세만. disabled unsupported tooltip/상태. 실제 CSS와 screenshot으로 검증, 수치는 제안 UI 값이며 평가 규칙 변경 아님.
- selection/focus: toolbar pointer 클릭은 현재 selection을 보존하고 실행 후 focus 적절히 복원; keyboard 접근과 Escape/Tab/ARIA/pressed 상태, modal cancel. Ctrl+B/I/U/Z/Y(실제 엔진 단축키 확인), Ctrl+C/V, Ctrl+Shift+Z, Tab/Shift+Tab 셀 이동, Enter/화살표와 IME composition 중 shortcut interception 금지.
- 편집 surface native contextmenu/복사/붙여넣기/selection을 보존; 공통 #6의 명시 피드백 action 및 편집 외 page/component context menu. 공통 label/target receipt(대상 case/ref/candidate/mode/build 실제 값), 큐 재열기/실패/중복/미등록 표시. 브라우저에서 GitHub credential 접근/자동 live POST 금지. 자체 표 메뉴는 공식 commands를 연결하되 native 메뉴 방해하지 않는 toolbar/popover 우선. 기존 #7 synthetic/live 분리와 AUTH_POLICY 유지. 실제 browser evidence는 합성 화면만.

## 5. 검증 매트릭스 (예정, 모두 NOT TESTED)

원래 AC 번호: AC1 실제 엔진 F01~F06/F10/F11 및 손실; AC2 편집/TOC/저장/IME/UX/feedback; AC3 실제 Windows Excel 양방향; AC4 후보 결과·검출/종료 분리; AC5 lifecycle/근거/회귀. 시험 ID는 등록 의무이며 기존 테스트 삭제 금지.

| ID | AC | 실행 및 독립 기대/판정 |
| --- | --- | --- |
| I8-V01 | 1,4,5 | exact OSS version/peer/engines/lock/SBOM/NOTICE/all+prod audit; package graph, blocked candidate/pro/외부 모듈 import/bundle 0; actual offline install/build 및 dev/preview egress 0. |
| I8-V02 | 1,2 | 실제 DOC-A route/mount F01~F06/F10/F11; F12/blocked candidates/EXTENDED/malformed/duplicate parameters reject before mount; F06 기존 기본 초안/이동/분리/명시 fixture load 확인. |
| I8-V03 | 1,4 | F01-C01 5×5 synthetic HTML/TSV native event→실엔진; 독립 expected 전체 값/blank/텍스트/범위/행열. native copy payload 관측 및 재붙여넣기; synthetic을 Windows 양방향 PASS로 표시 금지. |
| I8-V04 | 1,2,4 | F02-C01 다단 header/복합 rowspan+colspan, 독립 anchor/covered 셀/범위/누락·중복 0. 실제 selection과 insert/delete/merge/split/width/header/undo/redo, 저장/재열기, 지원되지 않는 항목을 분리. |
| I8-V05 | 1,4 | F03-C01 색/폰트/굵기/테두리/정렬/줄바꿈/폭높이/서식 항목 전체, 양방향 synthetic 관측 분리; RGB·굵기·정렬·border 종류·줄바꿈 exact, size ±0.5pt, dimensions max(2px,5%). 90% 목표/감점, 값·구조 gate 상쇄 불가. |
| I8-V06 | 1,4 | F04-C01 선행 0·긴 ID·날짜 serial/display(1900/1904)·locale/수식 display·빈 문자열/blank, F05-C01 다국어·CRLF/tab/quoted values. exact 문자/표시·provenance; 정보 미제공 UNKNOWN 또는 확인된 UNSUPPORTED/loss, 유형 추정 금지. |
| I8-V07 | 1,2 | F06-C01 H1~H6 semantic HTML/heading + 공식 TOC 데이터의 계층/순서/이동/클릭 focus/scroll, 동명 heading 및 고정 edits→updatedParents/targets; undo/redo, empty outline. |
| I8-V08 | 1,2,4 | F06 일반 서식/문단/ordered·unordered list/quote/link/bold/italic/underline/strike/font/size/color, 합성 이미지/attachment 지원 범위의 실제 관측. native JSON/HTML 관측; #20/#22 미완료 단위 보존. |
| I8-V09 | 1,2 | snapshot scope/revision/JSON/engine schema strict, old paragraph restore, table/marks/heading JSON exact roundtrip; wrong mode/version/case/hash/node/attrs/malformed topology/stale/quota/limit/reset cancel/failed save; original/raw unchanged, disposal/BFCache/ten lifecycle 기존 회귀 유지. |
| I8-V10 | 2 | UX-01~09 390/768/1024/1440/1920, pointer/keyboard, focus/selection/outline/scroll, editor contextmenu, feedback target/queue/receipt/권한/duplicate; Chromium composition synthetic (실제 OS IME 아님), dev/preview screenshots/trace 및 기존 #6/#7 테스트. |
| I8-V11 | 1,4 | F11 actual native input 경계: script/handler/javascript URL/remote style/iframe, formula/external link/DDE·literal, cyclic/prototype/oversize/depth/nonfinite/macro 입력, read-only/invalid. no execution/egress/data mutation/secret leak, unsafe copy 차단 관측; 시험 자체가 FAIL/UNSUPPORTED 검출하는지 별도. 위험 발견 시 제품 안전 gate FAIL. |
| I8-V12 | 1,4 | F10 50×20/500×20 canonical generator, hash 확인. load/paste/edit/undo/save/restore 측정; warm-up 3, 일반 n=30 median/p95, 대형 n>=5 median/max; 일반 load/paste <=2s/edit p95<=100ms, 대형 load/paste/save/restore <=5s, cold/warm/CPU/RAM/browser/build/heap/실패 n 기록. 성능 목표 미달 감점/경고, 데이터 손실/hang/crash gate FAIL. 실제 환경 결과와 #24 동일 장비 재측정 분리. |
| I8-V13 | 1,3,4 | 실제 Windows 11 desktop Excel Edge/Chrome F01~F05 양방향: 기존 [수동 절차](../../../tests/manual/windows-excel.md), native keyboard/menu. Excel→Web→Excel, Web→Excel→Web의 각 원본/중간/결과 값/span/style/type/표시/권한, 1900/1904, synthetic 원본 hash, 환경·manual observer/procedure 기록. source/lock/fixture/env 일치. 없으면 NOT TESTED 및 Owner 종료 승인 필요. |
| I8-V14 | 2,4 | 실제 OS 한국어 IME: 조합/확정/취소, Enter/Space/화살표/단축키, 일반 문단·표 셀·selection/undo/read-only/feedback 후 복원. 한/영/베트남어 긴 문자열. 실제 Excel/브라우저 권한·DRM 우회 금지. 부재 시 NOT TESTED. |
| I8-V15 | 4,5 | 결과 schema/ledger/coverage 산술, 독립 expected와 actual 불일치 의도 주입해 검출; unsafe artifact 및 stale source/fixture/mode/duplicate result reject; exact #8 registry/AC/case discovery and actual run, all regression, docs/links/effort/token/evidence review; no fabricated PASS/score/rank. |

I8-V01~V12/V15는 자동/관측 경로(수치·candidate actual status와 검사 harness status 분리); V13/V14 manual mandatory. F10 자동 실측을 수행하되 실환경 #24 최종 동등 비교 및 평가 미측정 단위는 보존. W08 community/maintenance와 W10 출력 feasibility는 #24/#25 및 #22 관련 단위 추적; 미실행을 N/A/0으로 만들지 않는다.

### 5.1 Runner 연계와 실행 순서
1. git fetch / git status / git rev-parse / Issue·Owner·gate 확인; exact base, lock/manifest/criteria 지문. 코드 범위 확정·기존 case/discovery/fixture 재사용 검토. `npm run verify -- --mode QUICK --issue 8 --base <actual-base> --plan`으로 등록/영향 누락 조사(계획 출력 자체는 PASS 아님).
2. 실제 registry에 issueVerification[8].coverage=ISSUE_8_TIPTAP_NATIVE, acs 1~5 → I8-V01~15, checks → task IDs, manual.windows-excel/manual.os-ime 필수 및 product.performance 실제 관측/증거 의무 매핑. 기존 runner가 manual status/eligibility를 분리하는 방식을 확인; 별도 검증된 수동 증거를 연결하고 자동 FULL 성공으로 manual을 PASS시키지 않는다. 미측정 manual을 단순 deferred로 바꿔 종료 gate를 우회하지 않는다. cases.json runtime discovery와 새 case 정확 일치, 기존 regressions 및 기존 suite 보존, 새 경로 mapped/UNKNOWN test 포함. F10 전용 task 필요 시 실제 실행/보고서/timeout/phase/needs 등록 및 runner 회귀; performance 숫자를 테스트 count로 변환 금지.
3. 단계별 QUICK: exact dependency preflight → route/config/fixture → table/clipboard/outline → snapshot/UX/feedback → evidence. 필요한 direct unit/e2e를 실행하고 실패 log signature만 읽는다. 같은 checkout/port/DB/clipboard 병렬 조작 금지. `npm run verify -- --mode QUICK --issue 8 --base <actual-base>` (SCOPED, 종료 불가).
4. 코드와 문서 고정 뒤 `npm run verify -- --mode FULL --issue 8 --base <actual-base> --no-reuse`. registry/cases actual discovery, strict npm ci/ls/SBOM/audit/license inventory, offline clean ci/build hub/doc-a, source/bundle admission, lint/typecheck, unit/fixtures, dev+preview Chromium/NetLog, docs. exact task/case set/digest/exit/seal/egress actual 확인. manual I8-V13/V14 절차 별도 exact source/env에서 수행. 누락/skip/zero discovery/drift/timeout은 BLOCKED/FAIL, 명령 존재/옵션은 실제 CLI 확인. 결과 바뀌는 변경은 재실행. 일반 fast-forward main 반영은 해당 gate와 현재 remote 정책 충족 후, 원격 SHA 일치 확인. 구현/검증 중 동시 문서 변경 금지.
5. 문서 동기화 README/DESIGN/AGENTS(변경 필요 없으면 이유), Work Packet, 결과 원장, regression, NOTICE 및 Issue AC. docs-only 계획 변경은 구현 PASS 아님. no new credential/PR/Actions/auto close. GHCR/DEPLOY N/A(승인 없음). Owner FINAL 별도 요청, 필수 미측정/후보 gate 실패는 선정 금지. 원래 AC의 미실행 또는 scope 축소는 명시 승인 전 close 금지. NATIVE 평가 결과에서 후보 기능이 FAIL/UNSUPPORTED여도 검출 harness가 성공할 수 있으며 안전 위반은 별도 gate 차단.

## 6. 결과/관측 계약 및 후속

- docs/benchmark/doc-tiptap-native/ 아래 검증된 정제 manifest, Markdown 결과와 JSON/CSV(필요 시) 제안. source SHA/dirty fingerprint/lockHash/fixtureRef/criteriaHash/envHash/engine exact version/admission evidence, caseId/unitId/direction/mode, expected/actual, status/reason/lossReport/failureId, evidenceKind/command/exit/manual evidence/artifact hash/elapsed. validateBenchmarkResult→createResultLedger→scoreRubric(실제 제품 관측만), observation source와 후보·mode별 scope 엄격 분리. 미관측 status는 schema대로 actual/metrics/loss 없이 사유 기록, 확인된 실패/미지원은 schema/정제 evidence에 따라 기록. SYNTHETIC_ENGINE은 실제 엔진 합성 동작만, WINDOWS_EXCEL은 실환경, CONTRACT_TEST는 productEvaluation=false. NATIVE 기준 run은 별도 versioned record로 고정; #13에서 같은 fixture/criteria/env로 재실행 후 차이/effort/잔여 loss, EXTENDED 기록을 별도 추가.
- CRITERIA의 문서 분모 54.5, 그룹 및 unit 고정. 관측 FAIL/UNSUPPORTED=해당 단위 0, BLOCKED/NOT TESTED/UNKNOWN=미측정 U, 확보 S 및 범위 [S,S+U], coverage=(54.5-U)/54.5 기준(문서), 조합은 별도 100점; 사후 정규화 변경 금지. 필수 gate 별도 확인. 실제 Windows Excel/OS IME/실제품 결과 없이 점수·순위·선정 또는 #13 전후 개선 실측 주장 금지.
- F03 90% style 목표/감점; 값·구조 100%, 핵심 문자열 변조 0, 편집/복원 및 H1~6/TOC 필수 100%, 안전/오프라인/runtime 외부 0, 안정성. 모든 필수 게이트 실패 또는 미측정은 해당 제품 선정 차단. #13의 8h 후보별 EXTENDED effort 한도는 #8 NATIVE 예산으로 재해석하지 않음; native 활성화 개발 시간, 공통 작업, 테스트 시간 분리. W07 effort 단위는 확정 기준과 실제 EXTENDED 기록 전 임의 만점 금지.
- [실패 원장](../../ISSUE_8_FAILURE_ANALYSIS.md) append-only, [Regression Index](../../REGRESSION_INDEX.md). 신규 실제 failureId/command/exit/expected/actual/cause/fix/retest/remaining risk; 이전 실패/NOT TESTED 보존. raw clipboard/screenshots/Windows metadata 업무정보/private trace는 ignored/local, repo에는 합성 및 정제 hash/opaque ID만. PUBLIC 보안 준수.
- execution_mode=SINGLE 계획, 위임 0(계획 단계), 실제 구현 모델·effort/agent tokens/elapsed/task count UNKNOWN(미실행·미계측); runner LLM 호출 없음 설계 유지. actual active engineering hours/user time/deterministic task duration sum/elapsed wall/reuse count/raw-summary-excerpt bytes/실측 토큰 혹은 UNKNOWN 이유를 기록. 필수 분석/검사 절약 금지.
- **종료점:** Codex 구현 및 검증 → 실제 결과 Owner 검토 요청. 현재 PLAN 완료만. 환경 미제공이면 V13/V14 NOT TESTED 및 구체 Windows 실행 경로/담당 인계, 기존 AC/Gate 유지; Owner 명시 승인 없이는 미완료 AC 체크/종료 금지. 기존 #26~#28 및 실환경·#24·#25 선정 gate 유지.

## 7. Codex 실행 지시

최신 main에서 #8과 이 Work Packet, AGENTS/DESIGN/CRITERIA/FIXTURES/Runner, #3/#4/#5/#6/#7/#12/#17의 관련 회귀를 읽고 위 순서로 PLAN 재확인→REUSE_REVIEW→구현→QUICK→FULL→실환경→증거/문서 동기화. 공유 lock/route/fixture loader/registry 변경은 영향과 단일 writer 기록; 실제 extension license/peer 확인 전 설치하지 않는다. 정확 버전 불가·기준 변경·보안 FAIL·공통 경계 확대·실환경 미실행 종료 승인 필요 시 중단하고 Owner 판단 요청. 실제 테스트/명령/exit/결과 없이 PASS 표기 금지. NATIVE 기준선과 EXTENDED 경계를 지키고 원래 5개 AC 및 실패/미측정 유지. 정식 결과/원격 SHA/승인 필요점 보고, 자동 close/publish 금지.

## 8. 로컬 구현 착수 및 재사용 확인

- 실제 원격 base `ff60168e5c17c088b14adba1a00fea79da3e4550`. Issue #8 OPEN, 댓글 없음, 기존 AC 5개. #3/#4/#5/#6/#7/#12/#17 CLOSED, #26~#28 OPEN 재조회. 별도 로컬 클론에서 기존 작업 디렉터리의 초기 문서와 로컬 설정을 보존했다. `LOCAL_ONLY / SINGLE`, 위임 0, 실제 세부 모델·effort·Agent 토큰 UNKNOWN(호스트 계측 미제공), Runner LLM 0.
- REUSE_DECISION: Foundation 독립 lazy entry·`FeedbackWorkspace`·tab draft key/수명 주기, 공통 fixture/Result/snapshot/feedback, 등록된 테스트 Runner·Oracle·기존 회귀 재사용. DOC-A NATIVE 전용 공식 엔진 설정·UI·저장 검증과 공통 경로의 허용 목록만 추가한다. 기존 #12 parser/serializer, #17 중립 교환 import, EXTENDED 진입점은 연결하지 않는다.
- TEST_LIFECYCLE_REVIEW: Foundation의 기존 F05 불허 예시는 실제 허용 F05와 여전히 연결을 거부하는 F12로 검증한다. 기존 실패 검사와 테스트 ID를 유지하고 #8 15개 ID를 Runner 작업/브라우저 case 및 수동 검증에 연결한다. F10 실측은 브라우저 케이스 V12의 증거이며 Runner 공통 `product.performance`는 동일 조건 #24 비교의 미실측 상태다.
- 정확 lock에 신규 MIT Tiptap 직접 확장 6개(Table, TOC, TextStyle, TextAlign, Highlight, Image) `3.35.1` 및 TOC의 MIT `uuid 14.0.3` 추가. 나머지 설치 버전 유지. npm manifest/integrity/peer, tarball `LICENSE.md`, 설치 목록 및 런타임 고지는 실제 검사한다. Hub/후보 admission, dev/preview NetLog, 고정 criteria와 fixture 검사는 기존 gate를 사용한다.
- UI_POLICY_RESULT: §4.5 목업 형태를 공통 workspace에 구현했다. 줄바꿈 가능한 툴바와 표 내부 스크롤, 열린 개요가 좁은 화면에서 편집기 위에 배치된다. 북마크와 본문 focus는 공식 TOC 위치를 사용한다. DOC-A에서만 공식 서식의 스타일 속성을 허용하며 외부 리소스 CSP와 안전 거부를 유지한다. 읽기 모드·초기화 확인·기존 피드백 메뉴를 연결한다. 검증 결과에서 실제 화면과 차이를 기록한다.
- GitHub 조회 결과 push 권한 보유, classic protection 비활성, active branch rules/rulesets 없음, Actions 비활성. I8-V13/V14 수동 증거가 없는 동안 release gate BLOCKED. GHCR/운영 N/A(승인 없음). Owner FINAL 별도 요청, AC 전체 미체크를 유지한다.

### QUICK 관측

`npm run verify -- --mode QUICK --issue 8 --base ff60168e5c17c088b14adba1a00fea79da3e4550`. Run `20261202153641-39acbe556c38`, SCOPED/FULL, exit 1, 21 PASS/2 FAIL/2 BLOCKED, 재사용 0, 166.000초, 요약 1246B. 발견·실행 Vitest 104건과 dev/preview 각 24건. Chromium preview 22/24, dev 21/24, unit 104/104. 실패/수정/재검사는 [I8-F07](../../ISSUE_8_FAILURE_ANALYSIS.md#quick-최초-회귀-및-대형-원본-저장-한도). [합성 관측](../../benchmark/doc-tiptap-native/RESULTS.md)에는 F10 1 MiB 제한 및 NATIVE 값·서식 손실을 기록했다. DESIGN 제품 계약과 AGENTS 운영 규칙은 동일하므로 해당 문서 변경은 N/A. README, Runner, Work Packet, 결과, 실패 원장 및 회귀 인덱스를 동기화했다.

### 최종 FULL 및 Owner 검토

`npm run verify -- --mode FULL --issue 8 --base ff60168e5c17c088b14adba1a00fea79da3e4550 --no-reuse`. Run `20261202154933-d7d3d49dd12f`, exit 0, EXACT/ELIGIBLE, 25/25 실행, Vitest 104/104, Chromium dev 24/24 및 preview 24/24, 누락·skip·재사용 0. 경과 147.679초, task 합계 145.591초, 요약 797B/로그 434168B, Runner LLM 0. 전체/운영 audit 권고 0, 양 브라우저 NetLog 외부 앱 요청 0. 정확히 이 source를 검증했으며 이 단락은 이후 문서 동기화 기록이다.

| 지문 | 값 |
| --- | --- |
| 검증 Git commit | `7de49732797e2541ee208119e2f83b3e88d6d105` |
| Source / 환경 | `267da27f4e7223fe3440bec6808fdab7ec8a17e68239c6bc4f331d9e9664959d` / `10ba5e2fa8852f3c530fdb359a43fcbe127a979db8dd2f2881cd2995a447f26b` |
| Lock / fixture tree | `3fbb32614218ae963026b4b81966d657035a6c952b54374cc37eab5cd01ab019` / `f64cd1bef1dcaa4ea5b084d601f4206f3ca0672d6bff75eb3b80a7795cc700a9` |
| Criteria / registry | `fe4f838fe83736857d8a90ec1b0e8d57a7d24e7930873526b87aad8d2d92b6b9` / `4c2fd2cd5e159a9d04d80442608ee1c577cc5de3ef31c99791b2166f7bb5cd26` |
| 봉인 | `00857f20ccb9563c265b180c357b4a9fa2fa2460ac3b1bba7999be065a594521` |

[검증 매트릭스·계측·캡처 지문](../../benchmark/doc-tiptap-native/RESULTS.md) · [원장](../../ISSUE_8_FAILURE_ANALYSIS.md) · [회귀 인덱스](../../REGRESSION_INDEX.md). 원래 필수 값·구조·저장 및 수동 AC에서 남은 손실과 미검증이 있다. V13 Windows Excel 및 V14 실제 OS IME는 각각 NOT TESTED. #26 보안 FAIL/runtime BLOCKED, #27·#28 BLOCKED/OPEN, #24·#25 후속 게이트와 고정 54.5/37.5/8 분모·100점·anchor를 보존한다.

Git과 GitHub API의 main `ff60168e5c17c088b14adba1a00fea79da3e4550`가 일치했다. 기존 인증 actor의 push 권한과 Actions 비활성, active rulesets 0, classic branch protection 비활성을 확인했다. 제품 수용 손실과 수동 필수 검증 때문에 release gate BLOCKED. 원격 main은 조회 SHA를 유지하며 Issue #8은 OPEN이다. GHCR/운영 배포 N/A. 이 로컬 기준선과 후속 실제 Windows/IME 확인 범위에 대해 Owner FINAL 검토를 요청한다.

### Owner 결정 — 로컬 NATIVE 기준선 수용 (2026-12-03)

> 관측된 손실을 포함해 #8 로컬 NATIVE 기준선을 수용합니다. 원격 반영과 종료는 보류합니다

수용 근거는 검증 커밋 `7de49732797e2541ee208119e2f83b3e88d6d105`의 FULL `20261202154933-d7d3d49dd12f`와 [최종 관측](../../benchmark/doc-tiptap-native/RESULTS.md#최종-full-관측)이다. 관측 손실 I8-F06/I8-F08과 실제 Windows Excel·OS IME의 `NOT TESTED`를 유지한다. `releaseGate=BLOCKED`, 원래 AC 미체크, 원격 main 반영 보류, Issue #8 OPEN이다. 후보 선정과 후속 편입은 기존 Gate를 따른다.

이번 반영은 로컬 결정 기록만 갱신한다. 제품 코드·검사·fixture·평가 기준·README·DESIGN·AGENTS에는 변경 사유가 없다. 기존 FULL 봉인 재조회와 문서 링크·회귀 매핑 검사를 적용한다.

### 원격 반영 준비 재확인 (2026-12-03)

Owner가 원격 반영에 필요한 작업의 진행을 요청했다. 기준은 이전에 수용된 DOC-A/NATIVE 범위와 기존 필수 AC다. 원격 Git과 GitHub API의 main은 `ff60168e5c17c088b14adba1a00fea79da3e4550`로 일치한다. 로컬 후보의 fast-forward ancestry, 기존 actor의 push 권한, Actions 비활성, classic protection 비활성 및 active 규칙 0개를 확인했다.

Windows 호스트의 데스크톱 Excel 등록과 한국어 IME 설정을 조회했다. 사용 가능한 Excel 실행 파일과 한국어 입력 프로필을 확인하지 못했다. I8-V13/V14 수행 환경은 BLOCKED이며 검사 결과는 각각 NOT TESTED다. [환경 확인 및 인계](../../ISSUE_8_FAILURE_ANALYSIS.md#i8-f01-실환경-전제조건-재확인-2026-12-03) · [실제 검증 절차](../../../tests/manual/windows-excel.md#doc-a-native--i8-v13-및-i8-v14)

검증 대상은 현재 로컬 기준선과 이 결정 기록이다. FULL --no-reuse 및 원격 조건을 재확인한다. 실제 실환경 결과가 확보되면 기준선 산출물과 제품 요구 판정을 확인한 뒤 main 반영 근거를 갱신한다. Issue는 OPEN이며 동결 fixture·기준·#26~#28 Gate를 유지한다.

#### 재검증 및 별도 Windows PC 인계

Owner가 데스크톱 Excel·한국어 IME가 준비된 별도 Windows PC를 검증 환경으로 선택했다. 소스 `4deb70b3767628925ca0c96179c92b3265418286`를 포함한 Git bundle을 실제 복원했고 합성 Excel 두 파일의 SHA-256을 고정 manifest와 대조했다. 로컬 인계 ZIP `issue-8-windows-verification.zip`의 SHA-256은 `5169a64bfd160d261b52314de541838e4511eded1f25262afae23e530c621420`다. PowerShell 실행 안내, `provenance.json`, 실환경 메타데이터 양식 `session.json`, 실행 결과 양식 `observations.csv`를 포함한다.

FULL `20261202211341-31dfec3c5d7e` EXACT, exit 0, 25/25, Unit 104/104, Chromium dev/preview 각 24/24, 재사용 0. Source `c95be28780f551aa161de3c9fedd32d0dffb6ba57c5ec980462440d29f13673f`, 환경 `10ba5e2fa8852f3c530fdb359a43fcbe127a979db8dd2f2881cd2995a447f26b`, 봉인 `ed801fa0d0bd0408ef93209fea609c807ce0a45b9352a73d99367ce48418d4c4`. 기존 lock·fixture·criteria의 지문은 위 최종 FULL과 동일하다. 이 단락은 검증 이후의 문서 동기화 기록이다.

현재 Windows에서 해당 소스의 strict 설치 및 두 앱 빌드를 실행한 뒤 Windows Node dev 포트 5173/5174의 페이지와 실제 진입 모듈에서 HTTP 200을 확인했다. 인계는 이 실행 경로를 사용한다. 현재 Windows에서 WSL localhost 경로 및 preview 포트 4173/4174는 사용이 차단됐고, admission 스크립트의 Windows npm 프로세스 실행은 실패했다. admission과 정식 자동 검증의 근거는 Linux FULL이다. [환경 확인 및 인계](../../ISSUE_8_FAILURE_ANALYSIS.md#i8-f01-실환경-전제조건-재확인-2026-12-03)

별도 PC 실제 관측값 수신 대기. V13/V14는 NOT TESTED이고 `releaseGate=BLOCKED`다. F01/F05 값과 F10 저장을 포함한 관측 손실은 기존 제품 요구 기준으로 판정한다. main 반영 및 Issue 종료는 수행하지 않았다.

### Owner 결정 — 구현 우선, 실환경 검증 추후 (2026-12-03)

> 구현을 우선하고 추후 검증을 하겠습니다.

기존 수용 범위의 로컬 NATIVE 구현 및 자동 FULL `20261202211341-31dfec3c5d7e`를 기준선으로 사용한다. 별도 Windows PC의 I8-V13 Excel 양방향 및 I8-V14 한국어 IME 실측은 추후 진행한다. 두 검사는 `NOT TESTED`이며 이전 인계 ZIP을 사용한다. 관측 손실, 원래 AC, 고정 fixture·평가 기준·편입 Gate를 유지한다. `releaseGate=BLOCKED`, 원격 반영·종료 보류, Issue #8 OPEN이다. 이번 변경은 일정 결정 기록이며 제품·검사 소스에는 변경 사유가 없다.

## 9. 구현 후 검증·원격 반영·종료 체크리스트

지금 확인된 범위는 Issue #8의 DOC-A/NATIVE다. 이 목록은 실행과 증거 수집을 추적한다. GitHub Issue의 기존 AC와 후보 판정은 각각 원본을 따른다.

### 구현 및 검증 준비

- [x] 공식 OSS Tiptap 3.35.1로 F01~F06/F10/F11의 NATIVE 경로를 구현하고 I8-V01~V15를 Runner에 연결했다. [자동 검사와 후보 관측](../../benchmark/doc-tiptap-native/RESULTS.md#최종-full-관측)
- [x] 로컬 검증 소스 `4deb70b3767628925ca0c96179c92b3265418286`에서 자동 FULL `20261202211341-31dfec3c5d7e` 25/25, unit 104/104, dev·preview 각 24/24, 재사용 0을 확인했다. [검증 지문과 별도 Windows PC 인계](#재검증-및-별도-windows-pc-인계)
- [x] 인계 ZIP의 SHA-256 및 압축 무결성을 확인했다. Git bundle과 fixture, 실행 안내, `session.json`과 `observations.csv`를 포함한다.
- [ ] 실측 시작 전에 Git SHA, lock·fixture·criteria 지문을 인계본과 대조한다. Edge/Chrome·Excel·Windows의 실제 버전, locale/DPI, IME, 관찰자 opaque ID와 시간을 기록한다. 제품 소스·lock·fixture·조건이 달라지면 영향을 받는 검사를 현재 기준으로 다시 실행한다. [수동 절차](../../../tests/manual/windows-excel.md)

### 구현 이후의 실환경 및 후보 판정

- [ ] **I8-V13 · NOT TESTED**. 실제 Windows Excel에서 F01~F05와 F04 1904 입력을 각각 Excel→Web→Excel 및 Web→Excel→Web으로 실행한다. 고정 expected를 사용해 값·공백·표시·유형·span·서식과 각 단계의 거부 여부를 대조한다. 두 원본 유형의 방향과 결과를 개별 행으로 기록한다.
- [ ] **I8-V14 · NOT TESTED**. 동일 Windows 브라우저에서 실제 한국어 IME의 문단·표 조합, 확정·취소, 셀 탐색, undo/redo, 읽기 전환·피드백 후 복귀 및 같은 탭 초안 복원을 확인한다. [수동 절차의 DOC-A 범위](../../../tests/manual/windows-excel.md#doc-a-native--i8-v13-및-i8-v14)
- [ ] 정제한 `session.json`과 `observations.csv`를 검산해 정확한 소스·fixture와 연결한다. 관측값/상태/사유 및 증거 hash를 결과, 실패 원장, Work Packet과 Issue AC에 연결한다. 현재 Runner의 수동 상태는 `NOT TESTED`로 등록되어 있다. 검증된 실측 결과에 근거해 해당 판정을 갱신하고 최종 증거와 Runner 보고가 일치하는지 확인한다.
- [ ] 관측 손실 I8-F06/I8-F08을 판정한다. 핵심 값·topology·제목·복원에는 고정 필수 기준을, F03 서식에는 기존 90% 목표와 감점을 적용한다. F10 500×20 저장 거부는 새 초안 저장 실패로 남긴다. 후보 기능의 실패와 검출 검사의 성공을 각각 기록한다. 필수 AC 미충족 범위를 조정하려면 Owner의 명시적인 범위·Gate 결정 및 영향 기록을 확보한다. [관측 원장](../../ISSUE_8_FAILURE_ANALYSIS.md) · [동결 기준](../../benchmark/CRITERIA.md)

### 원격 반영 및 수동 종료

- [x] 준비 시점 기준 원격 main `ff60168e5c17c088b14adba1a00fea79da3e4550`, Issue #8 OPEN, 기존 actor의 push 권한, Actions 비활성, classic protection 비활성 및 active rules 0개를 확인했다. 기존 인증 helper를 사용한 `git push --dry-run --porcelain origin HEAD:refs/heads/main`은 `ff60168..c066409` fast-forward로 성공했다. 직후 원격 main이 동일한 SHA임을 확인했다.
- [ ] 반영 직전 최신 main, actor 권한, Actions와 보호 설정을 재조회한다. 후보 트리 및 Git ancestry가 변경된 경우 영향을 검산하고 정확한 소스에서 필수 FULL 및 관련 재검증을 완료한다. 기존 검증 지문과 최종 후보의 차이를 문서에 남긴다.
- [ ] 필수 실환경 및 제품 요구의 수용 판정, `releaseGate` 및 승인 범위를 대조한다. 모든 해당 조건 충족 후 일반 fast-forward만 실행하고 원격 main exact SHA와 자동 Run 발생 여부를 조회한다. 현재 `releaseGate=BLOCKED`다. [Git 운영 규칙](../../../AGENTS.md#6-git--ghcr--배포)
- [ ] 최종 AC, 원격 SHA, 검증 지문, 후보 손실, 게시·배포 상태를 Issue 및 Work Packet에 기록한다. 이 범위의 GHCR/운영 배포는 승인되지 않았다.
- [ ] 종료 가능한 Gate와 Owner의 수동 종료 수용 또는 위임을 확인하고 Issue를 수동으로 종료한다. GitHub에서 CLOSED를 재조회한 뒤 관련 후속 선행 상태를 갱신한다. [계획의 선행 관계](PLAN.md#1-개발-issue-및-직접-선행-관계)

## 10. Owner 승인 기준선 범위로 반영 및 종료

2026-12-03 Owner가 **#8 범위 조정 승인 후 반영·종료**를 선택했다. #8의 완료 기준은 DOC-A NATIVE 기준선 구현, 자동 검증, capability·미지원·관측 손실 기록으로 확정한다. §5 및 §9의 V13/V14 필수 반영 조건은 이 결정 이전 계획이다.

| 항목 | 승인된 반영·종료 판정 |
| --- | --- |
| NATIVE 구현 및 synthetic 검출 | F01~F06/F10/F11, 동일 fixture와 OSS 버전, I8-V01~V12/V15의 exact 자동 검증·증거·원장 |
| I8-V13 Excel / I8-V14 OS IME | 각각 **NOT TESTED**. 실제 검증 책임은 [#24](https://github.com/planner77/bm_webeditor/issues/24)의 실환경 비교에 연결한다. 원래 절차와 증거 요구 유지 |
| 제품 후보 및 비교 | F01/F05 값, F03 서식, F10 500×20 저장을 포함한 실제 손실, 고정 benchmark·#26~#28·#25 최종 선정 판정 유지 |
| 운영 범위 | exact 검증이 끝난 로컬 후보의 일반 fast-forward와 [#8](https://github.com/planner77/bm_webeditor/issues/8) 수동 종료. GHCR·운영 배포 범위 외 |

Runner 기존 exact 계획, manual 상태, deferred 필드, regression fixture와 case 목록을 재사용한다. #8의 승인된 실환경 후속 주소와 미측정 표시만 계획에 반영하고 이를 회귀 검사한다. 제품 UI, 코드, lockfile, frozen oracle 및 AGENTS·DESIGN·README 계약에는 변경 사유가 없다. HIGH 범위의 승인 처리로 로컬 SINGLE, 위임 0, UI_POLICY_RESULT=N/A. 전체 FULL --no-reuse 결과와 원격 SHA·CLOSED 영수증은 실제 Issue에 기록한다. 기존 영수증의 원본과 봉인은 기존 Runner 기준에서 보존한다.

### 로컬 검증용 컨테이너 후속 게시

Owner의 별도 승인으로 Hub와 #8에서 수용한 DOC-A NATIVE의 Linux/amd64 이미지를 게시했다. GHCR SHA 태그와 `latest`의 공통 digest 및 pull·smoke 결과는 [#23 게시 영수증](ISSUE_23.md#게시-영수증)에 기록했다. 실제 Windows Excel 및 OS IME는 [#24](https://github.com/planner77/bm_webeditor/issues/24)에서 NOT TESTED 상태로 추적한다.
