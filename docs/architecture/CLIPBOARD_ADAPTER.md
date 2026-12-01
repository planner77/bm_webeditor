# Issue #12 — Excel Clipboard / 중립 표 Adapter 상세 설계 v1

기준 main: ba8b6ddcf40aa2336d7f42009dbe0485be51dfc0 (2026-12-01). #3/#4/#5 CLOSED; #5 [Owner FINAL](https://github.com/planner77/bm_webeditor/issues/5#issuecomment-7303310411). #26 FortuneSheet 보안 FAIL/실행 BLOCKED, #27 Univer 및 #28 CKEditor GPL BLOCKED/OPEN. 실제 편입 전 설치/import/bundle/mount/실평가/제공 금지. [AGENTS](../../AGENTS.md), [DESIGN](../../DESIGN.md), [Runner 계약](VERIFICATION_RUNNER.md), [Runner 실측](VERIFICATION_RUNNER_VALIDATION.md), [Foundation](FOUNDATION_VERIFICATION.md), [기준](../benchmark/CRITERIA.md), [fixture](../benchmark/FIXTURES.md), [회귀](../REGRESSION_INDEX.md). #4 v1-rev1 51그룹/220단위/100점·anchor·고정 분모 및 기존 gate 변경 없음. 본 문서는 상세 설계안/PLAN·REUSE_REVIEW이며 구현·실행·Owner FINAL 아님. 착수 시 최신 main/Issue/환경 재조회.

## 1. 목적 및 경계

[#12](https://github.com/planner77/bm_webeditor/issues/12), R01/R02/R05/R08/R10, F01~F05/F11. 엔진 독립 EXTENDED import/export를 제공하며 native snapshot/selection/undo/엔진별 hook 및 제품 평가에는 개입하지 않는다. #8~#11 native baseline과 독립 개발 가능, EXTENDED 기능 활성화는 baseline 고정 및 후보별 gate 후 #13~#16. #17 표 교환/참조 revision의 소비자, #24 Windows Excel 제품 실측. F10 성능 비교의 기준/분모 변경 금지. #6 feedback과 별도 writer, shared UI 미변경. 상용 API·DRM 우회·외부 runtime·수식 실행·매크로 복원·XLSX 파서·새 UI·자동 paste listener 범위 외.

## 2. REUSE_DECISION 및 모듈

[table.ts](../../packages/contracts/src/table.ts)의 NeutralTable/AnchorCell/CellValue/CellStyle/Range/tableLimits/validateTable/validateCellValue 및 숫자/폰트/크기 허용 편차; [adapter.ts](../../packages/contracts/src/adapter.ts)의 ClipboardAdapter, ClipboardPayload, validateClipboardMetadata, MIME allowlist, Result/LossReport, 기존 inert markup validator. 기존 inert checker는 단순 합성 subset gate이고 실제 Office markup parser가 아니다. 동일 계약을 재정의하거나 formula grammar/기존 validator 완화 금지. [독립 oracle](../../tests/unit/fixtures/oracles.test.ts), F01~F05/F11 및 기존 contract tests 재사용. 현재 lock에는 HTML parser parse5/htmlparser2 없음(postcss는 전이 의존성); 직접 검토 없이 전이 package import 금지.

D12-P1 제안: packages/exchange (새 private workspace @bm/exchange, src/clipboard/validate.ts, html.ts, tsv.ts, topology.ts, style.ts, value.ts, safety.ts, serialize.ts, adapter.ts, browser.ts) 또는 동일 독립 export 경계의 실제 경로 확정. @bm/contracts 의존, UI/engine/DOM/renderer 비의존 core. Native bundle에 converter import 금지. 새 workspace를 Foundation policy에 좁게 등록(현재 정확 5 workspace 검사); lock/peer/NOTICE/admission/tsconfig/build 검증. HTML은 실행하지 않는 순수 tokenizer/tree parser parse5를 우선 검토(정확 version/license/SRI/transitive/audit/NOTICE/오프라인 검증 후 채택; 버전 지금 미확정). 안전성/예산/라이선스 불충족 시 대안 inert parser 비교 후 Owner 협의. DOMParser/innerHTML/iframe로 untrusted markup을 browser DOM에 넣지 않음. CSS declaration은 bounded parser/검증된 tokenization, allowlist만 구조로 추출; 임의 CSS 실행/외부 fetch 없음. 정규식만으로 HTML 전체 파싱 금지. 신규 의존성은 현재 실제 graph/라이선스 검토 전 확정하지 않는다.

## 3. 데이터 파이프라인과 API

    사용자 동작/합성 fixture → ClipboardPayload (text/html, text/plain, text/tab-separated-values)
        → validatePayload (실제 UTF-8 size/MIME/permission) → EXTENDED guard
        → inert HTML token/tree / TSV 상태 기계 → topology + explicit type/style
        → validateTable + immutable NeutralTable + LossReport → 후보별 adapter (후속)
    NeutralTable → validateTable → safe HTML serializer + quoted TSV serializer
        → ClipboardPayload (실제 MIME bytes) + LossReport → 브라우저 사용자 동작 (후속)

ClipboardAdapter.validatePayload/extract/serialize 기존 시그니처 사용. mode !== EXTENDED 이면 UNSUPPORTED/ORDER 및 unchangedSource, NATIVE 기본 event/engine 방해 없음. payload metadata.content의 MIME set/bytes 정확 일치, unknown/duplicate MIME/empty invalid, JS accessor/prototype/cycle/unknown keys/NaN 거부; UTF-8 실제 byte 계산; source EXCEL 또는 명시 input source와 mode/provenance 확인(사용자 clipboard만으로 Excel origin 추정 금지). 기존 InputSource에는 UNKNOWN이 없다. EXCEL은 호출자가 Excel 교환 시나리오/출처를 명시한 경우에만 사용하며 합성/사용자 진술/실측의 provenance를 구별한다; engine 출처는 호출자가 검증된 provenance를 제공할 때만. 출처가 불명확하면 검증 가능한 출처 입력을 요청하거나 명시적 UNSUPPORTED를 반환하며, UNKNOWN을 EXCEL로 위장하거나 기존 schema를 완화하지 않는다. source.range 원본 절대 좌표가 없으면 0 기반 상대 범위(기록), range 존재 시 크기 일치. Result failure unchangedSource=true. 성공 결과 깊은 복사/동결 또는 외부 변경 격리; 원본 bytes/table/selection untouched. LossReport code/field/range/severity/action 및 안전한 expected/actual; raw input/업무 데이터 공개 금지. 변환에 필요한 정보 불명확하면 UNKNOWN text/provenance 또는 loss, 데이터 생성·실패 은폐 금지.

제안 resource budget(운영 안전 초기값; 기존 schema 상한/평가 배점 변경 아님): 합계 clipboard 16 MiB 실제 UTF-8, output 32 MiB, 10,000행/256열/300,000 positions 기존 tableLimits, depth 32, HTML nodes 600,000 이하, cell text 32,767 UTF-16 code units, max span/attributes/stylesheet declarations 및 parse 시간·메모리 제한은 실측 후 고정. 사전 byte/row/column/node 제한, tokenization 중 조기 종료; 초과시 LIMIT/원본 불변/무부분 결과, truncate 금지. 기존 JSON 128MiB 상한/64 depth는 그대로. 공격형 nesting/span/TSV 폭과 큰 합성 입력으로 bounded 처리 입증; 이 상한 때문에 제외되는 정상 fixture가 있으면 손실/비교 영향 기록 및 Owner 판단, 기준을 조용히 낮추지 않음.

## 4. HTML topology와 서식

1. raw HTML을 inert parser로 읽고 단일 명확한 table 추출. Excel wrapper/fragment comments/thead/tbody/tfoot/colgroup/col/tr/td/th 및 제한 text formatting(b,strong,i,em,u,s,span,br)을 구조적으로 처리. 중첩/복수 table, ambiguous table, 외부 resource/active/malformed은 안전 실패 또는 명시적 loss(임의 첫 table 선택 금지); Office의 합법 implicit tbody/종료 tag는 parser의 복원 규칙을 검사하여 unambiguous일 때만. parser error/duplicate attrs/구조 correction을 검사하고 위험/모호 topology는 reject. 허용되지 않은 text-bearing 요소는 내용 손실을 숨기지 않는다.
2. source row 순서, 각 row 첫 미점유 위치에 anchor 배치; strict positive decimal rowspan/colspan(0, 음수, 소수, overflow 거부). occupancy bounded array로 anchor/span 중복 및 span 밖/겹침/불완전 행 검출; 차지된 영역에 covered cell 중복 생성 금지, gap/ragged는 자동 blank 채움 없이 reject(명시된 빈 td만 blank). 명확한 전체 rows/cols 및 완전 coverage를 validateTable로 재검산. span 우측/하단 초과 거부, bounded O(nodes+positions). HTML+TSV 둘 다 제공된 경우 HTML topology/style 우선, TSV는 동일 dimensions/anchor display를 비교하고 covered 자리는 비어야 함. 모호하거나 불일치 시 명시적 conflict/거부, HTML 위험/손상시 조용한 TSV fallback 금지. 사용자 명시적 plain-only 재시도는 별도 입력.
3. allowlist mapping: font-family/size(96px=72pt), weight/italic/underline/strike, RGB HEX color/fill, border 4변 style/width/color, horizontal/vertical alignment, wrap, numberFormat, row/column size(CSS px), Excel의 검토된 mso-number-format/white-space/mso-* 의미만. class 기반 Office CSS는 제한된 단일 class/셀 selector+명시 cascade(inline 우선, 동일 specificity source order), 안전 declaration만 적용; unsupported selector/inheritance/conditional formatting/theme/style 확장·부분 스타일·충돌은 loss/UNKNOWN. font/format/style에는 외부 url(), expression(), @import/@font-face, CSS escapes를 통한 우회, var(), behavior 등 실행/외부 참조 금지; 모호한 shorthand는 loss. 값과 단위 검증 후 canonical style 생성, arbitrary CSS 복사 금지. F03 4변 border/dimensions 정확 허용 편차는 기존 numericMatch/fontSizeMatches/dimensionMatches를 사용.
4. 보안: script, iframe, object, embed, svg/math active, event attrs, javascript/data/file/외부 URL, remote CSS/img, hidden payload, formula injection/외부 workbook/DDE/macro를 사전 구조적으로 탐지. 위험 요소/attribute는 critical UNSAFE 또는 문서화된 안전 정제+loss; 실행 가능한 것은 결과에 남지 않아야 함. HTML parse 중·출력 이후 실제 egress 0. HTML 출력은 안전 serializer로만, DOM 삽입은 #13~#16의 명시 경계에서 별도 검증.

## 5. TSV, 값 및 수식 정책

- TSV 상태기계: delimiter tab, record CRLF/LF/CR, quoted field 내부 tab/newline/escaped double quote, trailing empty cell/row 및 마지막 line terminator 구별, malformed quote/overflow/ragged reject. unquoted 빈 필드는 명시 blank, quoted empty는 텍스트 빈 문자열로 해석할 수 있는 명시 문법에서만 구별; 외부 Excel이 구분을 주지 않으면 UNKNOWN/loss. trim/Unicode normalization/숫자·날짜 자동 파싱 금지. text/plain이 TSV인지 명확한 표 문법/단일 cell이면 처리; text/tab-separated-values 우선, 둘 다 있으면 값 일치 확인. HTML text nodes의 HTML parser newline normalization에 주의: F05 raw CRLF와 LF·tab·entity 정확 보존. HTML+TSV는 구조/정규화된 display가 일치하는 경우 TSV의 원문 newline 사용; HTML-only는 source location 기반 안전 text decoding으로 원래 CRLF/CR 보존 확인(원본 offset, entity decode, raw markup 미실행). 불가능한 경우 명시적 loss/FAIL, fixture expected 변경 금지.
- typed value는 명시적이고 검증된 Excel x:num/x:str 등 또는 안전한 중립 serializer metadata에만 근거. 서로 다른 explicit typed metadata/표시의 모순 거부/손실. 000123/20자리 문자열, 공백/빈 문자열, 0/negative/percent, boolean/error/displayText를 정확 구분. HTML/TSV에서 raw type 불명은 text(value 원문,typeConfidence UNKNOWN,provenance) + loss; 관측 가능한 display는 유지. blank vs empty string 구별할 증거가 없으면 구별했다고 주장하지 않는다. 숫자 overflow/precision 손실은 문자열+loss 또는 reject. 날짜 1900/1904를 원시 metadata 또는 명시 verified source에서만 취함; serial60 fake leap day, UNKNOWN originalText 유지, timezone/locale/serial 날짜 임의 계산 금지. 표시값과 typed value 독립.
- 수식: import plain의 =,+,-,@ 및 유사 위험 prefix는 텍스트 그대로, trim/BOM/control 우회 포함 검토. x:fmla 등 명시 expression은 기존 validateCellValue의 제한 문법·cached scalar·출처 확인 뒤 inert data로만 보존 가능; 외부 workbook/DDE/WEBSERVICE/HYPERLINK 등 위험식은 critical loss 또는 UNSAFE, 원문 실행/평가 금지. cached 값 없는 식의 계산 결과 생성 금지. 기본 export는 cached display/snapshot만, FORMULA_NOT_EXPORTED loss(엔진 수식 복원/recalc는 #15/#16 등). 문서 표에는 실행식 미삽입.
- HTML serializer: deterministic anchor order, fixed table/tr/td, escaped text/entities, colspan/rowspan, allowlisted style 생성(원본 CSS/attributes 재사용 금지). row/col px, 검증된 number format/type marker로 표현 가능한 정보만; 문자열의 Excel text type 명시, dangerous prefix는 안전 text protection을 추가하고 차이를 loss로 보고. 명시 Excel export의 raw text compatibility는 실제 Excel 확인 전 가정. TSV serializer: rectangular, anchor만 display, covered position empty + MERGE_LOSS, CRLF row separator, quote/escape tab/newline/quotes, explicit text prefix protection(=+-@, whitespace/control/BOM 우회 및 전각 위험 prefix 등)으로 formula execution 유발 가능성을 낮추고 변형을 loss로 기록. 명시적 숫자 -3은 안전한 number로 출력, 수식처럼 보이는 text와 구분. apostrophe 등 보호를 Excel이 무조건 유지한다고 주장하지 않으며 안전 보장 불가한 형식은 차단/사용자 안내. 단순 quoting은 수식 주입 방어로 간주하지 않는다. HTML/plain 모두 실제 byte metadata와 roundtrip loss 포함; 모의 보존과 Excel 실측 분리.
- browser port: 사용자 gesture ClipboardEvent.dataTransfer 기반 읽기/쓰기, navigator.clipboard는 secure context·권한·지원 MIME을 실제 관측할 때만, permission deny/insecure/prompt 명시 Result, 원본 clipboard/선택/undo 불변. 권한 우회·global clipboard listener 금지. #12는 synthetic browser harness에서 transport만 검증, 앱 production에는 연결하지 않음.

## 6. 구현 순서·소비자·독립 기준

P1 기존 oracle/criteria/adapter strict review 및 pure package 경계/정확 parser 검증, payload limits/Result·loss 계약. P2 TSV + HTML topology + style/value typing, F01~F05 독립 expected 비교. P3 safe serializer + F11 음성 + browser transport harness. P4 fuzz/limits/immutability/determinism, 네 논리 adapter 소비자 stub(실 엔진 import 금지) 및 native unchanged 증명. P5 등록 Runner exact FULL no-reuse, docs/원장/독립 read-only 보안 검토. 새 합성 edge fixture는 별도 tests/unit/clipboard/fixtures; canonical F01~F12/hash/criteria 불변. F01~F04의 입력 encoder/기대 결과는 사람이 명시한 HTML/TSV 또는 별도 test-side encoder(제품 serializer와 공유 금지) 및 기존 expected.json에서 독립적으로 비교. serializer→parser 자기 roundtrip만으로 독립 oracle 합격 주장 금지.

| 소비자 | 경계 |
| --- | --- |
| #13 DOC-A | #8 native 기준선 이후 실제 표 paste/copy/undo |
| #14 DOC-B | #9, #28 편입 및 GPL 독립 경계 이후 |
| #15 SHEET-A | #10, #27 이후 실제 range/cell/typed formula/recalc |
| #16 SHEET-B | #11, #26 이후 실제 range/cell/typed formula/recalc |
| #17 / #24 | 표 복사·reference/revision 별도 / Windows Excel 제품 실측 |

## 7. 검증 계획 (합성·제품 분리)

| ID | 검사 및 필수 합격 기준 | AC |
| --- | --- | --- |
| I12-V01 | payload/MIME: 실제 UTF-8 bytes 일치, duplicate/unknown/invalid/oversize/denied/원본 불변, NATIVE 호출 거부 및 기본 경로 untouched | 1,2 |
| I12-V02 | F01 독립 oracle 전체 25 위치, blank/empty/space/zero/boolean/type; raw unknown은 loss, 모호한 형식에서 거짓 exact type 금지 | 1 |
| I12-V03 | F02 5×5 복합 span/anchor·전체 coverage, malformed/ragged/duplicate/overlap/0/overflow/복수·nested table reject, 원본 변경 0 | 1 |
| I12-V04 | F03 속성별 font/color/fill/border 4면/align/wrap/number format/dimensions, 기존 tolerance 및 unsupported/UNKNOWN loss, HTML stylesheet precedence | 1 |
| I12-V05 | F04 leading zero/20digit/0/negative/percent/date 1900·1904·UNKNOWN serial60/error/blank/formula-like text; 명시 타입만, display 원문/정확 loss | 1 |
| I12-V06 | F05 HTML/TSV 별도 및 동시 import: 2×4, CRLF/LF/tab/quotes/Unicode/entity·trailing fields, conflict/invalid quoting; 원본 bytes 유지 | 1 |
| I12-V07 | F11 및 추가 합성 공격: XSS/encoded URL/style external/DDE/external workbook/macro/formula prefix/oversize/prototype/depth; unsafe 실행/외부 요청 0, raw 미노출 | 1,3 |
| I12-V08 | 독립 HTML 및 plain serializer 기대 결과/escape/MIME bytes/anchor sort/merge+type+formula loss/typed negative vs text injection, repeat output byte identical, independent roundtrip 비교 | 1,2 |
| I12-V09 | 실제 Chromium 합성 ClipboardEvent 및 권한 denied/insecure/no gesture 케이스; synthetic vs OS clipboard 구분, fallback 미실행/원본 불변, dev/preview NetLog 0 egress | 2,3 |
| I12-V10 | 경계 직전/직후(행/열/position/bytes/depth/nodes), seeded fuzz·timeout/메모리, 원본 deep freeze, 처리시간/크기 관측(제품 F10 점수 아님) | 1,3 |
| I12-V11 | 4개 논리 소비자 contract 및 #26~#28 음성 import/build, DOC-A native snapshot/build/hook 무변경, fixture/criteria hash 동일; 신규 dependency 정확 graph/security/license/NOTICE 및 offline | 3,4 |
| I12-V12 | #5 registry/case actual exact FULL no-reuse, 기존 66 unit·6+6 browser + 신규 actual count, 비용·원장·회귀·문서·Owner FINAL; 실제 Excel/제품 NOT TESTED | 4,5 |

UI_POLICY_RESULT=N/A(제품 UI 변경 없음); test-only browser harness/실 transport 증거는 필수, 생산 화면 변경이 발견되면 UX-01~09 목업/실제 증거 및 영향 재계획. F01~F05/F11 모든 지정 관측 및 손실/미지원 사실을 남기고 필요한 보존 AC 실패는 OPEN. 실제 Windows Excel 왕복/OS IME/후보 제품 점수·performance는 [수동 절차](../../tests/manual/windows-excel.md) 및 후속 #13~#16/#24, 제품 평가 PASS 아님. 기존 #12 AC 5개와 필수 gate 변경 없음.

## 8. 구현된 변환 경계

- [@bm/exchange](../../packages/exchange/package.json)는 기존 ClipboardAdapter 및 NeutralTable을 소비한다. `createClipboardAdapter(source)`에 출처와 증거 종류를 명시한다. 알려지지 않은 출처에는 UNSUPPORTED, NATIVE 호출에는 ORDER를 반환한다. 가시 문자열과 raw 타입을 분리하며 변경 없이 유지할 수 없는 값과 스타일은 LossReport로 드러낸다.
- `parse5@8.1.1` (MIT)의 공개 tree adapter와 `entities@9.0.0` (BSD-2-Clause)의 공개 HTML entity decoder로 inert tree와 원본 줄바꿈을 대조한다. [exact NOTICE](../../THIRD_PARTY_NOTICES.txt)와 [lock](../../package-lock.json)에 두 패키지를 고정했다. 두 parser 의존성과 교환 workspace는 Hub/DOC-A 정상 앱 번들 검사를 통과할 수 없다.
- 기존 표 상한과 입력 16 MiB, 직렬화 결과 32 MiB, HTML 32 depth·600,000 노드·요소당 32 속성, 셀 표시 32,767 UTF-16 단위로 제한한다. CSS는 선언 문자열 8 KiB, style block 64 KiB, 총 매핑 규칙 1,024개, 매칭 64개/요소, class 16개/요소까지 지원한다. 구조·동시 MIME 충돌·출력 한도 초과는 실패한다.
- Excel 텍스트 표시를 위해 `x:str`을 출력하고, neutral 타입 왕복에는 고정된 구조 메타데이터를 사용한다. 수식은 캐시된 표시값만 내보내며 위험 문자열 보호와 병합/타입/서식 손실은 보고한다. 이 동작의 Windows Excel 보존율은 #24에서 검증한다. F05 원문은 이스케이프 문자열을 포함하므로 canonical fixture는 그대로 비교하고, 별도 합성 변형에서 실제 CRLF·LF·탭과 quoted TSV를 확인한다.
- [Chromium transport harness](../../tests/e2e/clipboard.spec.ts)는 합성 이벤트와 실제 Chromium secure context, denied copy, trusted gesture 경계를 검증한다. 사용자 동작에 붙이는 포트만 export한다. 후보별 설치·runtime 연결·undo 및 NATIVE baseline 승인 범위는 #13~#16이 소유한다.

## 9. 구현 범위 OWNER_FINAL 수용 (2026-12-01)

EXTENDED 전용 엔진 독립 HTML/TSV·중립 표 변환/안전 직렬화/LossReport 및 합성 fixture·Chromium transport 계약. [Codex MAIN_PUSHED 보고](https://github.com/planner77/bm_webeditor/issues/12#issuecomment-7305402243), [검증·구현 커밋](https://github.com/planner77/bm_webeditor/commit/a580d389bd305614ff77e155a5d6da4fe43ca44c). `npm run verify -- --mode FULL --issue 12 --base 2cfb4508123bd107452284455ae68c8d18592e51 --no-reuse`, run `20261201082801-b5828e90cc31`, EXACT/ELIGIBLE, exit 0, 25/25 task, Vitest 86/86, Chromium preview/dev 각각 12/12, reuse 0, audit 전체/production 권고 0, 양 환경 NetLog 외부 앱 요청 0, elapsed 46.900초. 봉인 SHA-256 `f199f6e2a3aa7df96d1f5ed1793fe9706718832cc36e46aad474cc1bbb8c3e97`. [Work Packet](../exec-plans/active/ISSUE_12.md) · [실패 원장](../ISSUE_12_FAILURE_ANALYSIS.md). 위 §1~7은 최초 설계/검증 계획 이력이며 실제 구현 계약은 §8 및 source, 현재 검증/종료 판정은 Work Packet 및 Issue 원본이다. I12-F04: 실제 Windows Excel 왕복/OS IME/제품 점수·성능 NOT TESTED; #13~#16 실제 엔진 연결은 각각 NATIVE 기준선 및 편입 Gate 이후, #17 교환/참조 및 #24 실환경은 별도. #26 FortuneSheet 보안 FAIL/실행 BLOCKED, #27 Univer 라이선스 및 #28 CKEditor GPL 편입·실행 BLOCKED/OPEN 유지. #4 v1-rev1 51그룹/220단위/100점·anchor·분모 및 F01~F12 canonical fixture, NATIVE 기준 유지. 실제 Windows Excel·OS IME·후보별 제품 점수/성능 NOT TESTED; 미편입 shell은 실엔진 PASS 아님. GHCR/운영 배포/제품 선정 미승인(N/A). 새 검증 실행 또는 후속 기능 수용을 주장하지 않는다.
