# Issue #20 — DOC-A 문서 Export 및 로컬 Asset
2026-12-04 | PLAN / REUSE_REVIEW / DRAFT_NOT_VERIFIED (DOC-A 부분 착수)
[Issue #20](https://github.com/planner77/bm_webeditor/issues/20). 조사 base 838087be0f806589886d362e9b3d01e98bdbd9d2, #8/#12/#13/#17 CLOSED, #13 Owner FINAL 및 최신 main 일치. #14/#28 OPEN으로 DOC-B BLOCKED/NOT TESTED. 기존 전체 AC 미체크, 부분 착수만 승인; #26 security FAIL/runtime BLOCKED, #27/#28 BLOCKED/OPEN, #18/#19 실제 엔진 조합 및 #24/#25 Gate 유지. #23 기존 게시 이미지 불변. AUTH_POLICY=EXISTING_ONLY.
## 목표·범위·근거
- R12/R07, F06/F12 동결 fixture 및 F11 보안. [AGENTS](../../../AGENTS.md), [DESIGN](../../../DESIGN.md), [CRITERIA](../../benchmark/CRITERIA.md), [FIXTURES](../../benchmark/FIXTURES.md), [#8 결과](../../benchmark/doc-tiptap-native/RESULTS.md), [#13 결과](../../benchmark/doc-tiptap-extended/RESULTS.md), [#12 계약](../../architecture/CLIPBOARD_ADAPTER.md), [#17 계약](../../architecture/TABLE_EXCHANGE.md), [Runner](../../architecture/VERIFICATION_RUNNER.md). #13 자동 FULL 25/25, 106/106 unit, dev/preview 각 36/36; F01 24/25→25/25, F05 제어문자, F10 0/5→5/5 저장. 실제 Excel/OS IME는 NOT TESTED(#24). #8/#13 기존 loss·NATIVE 기준선 불변.
- #13의 실제 추가 effort 보수적 계상 41분, 이전 PLAN effort UNKNOWN. D5 후보별 480분 누적 한도에 #20 후보 특화 EXTENDED 설계/코드/디버깅/테스트 작성 비용도 합산(새로운 8h 부여 금지). 알려진 잔여 상계 439분에서 이번 active 및 이전 미계측을 차감; 확정 잔여 UNKNOWN. 360분 점검, 480분 추가 개발 중단, 초과 Owner 승인. 공통 개발은 실제 복수 소비자 근거 및 별도 비용; runner/사용자/elapsed 분리. 실제 token UNKNOWN. 기준 v1-rev1 51그룹/220단위, 54.5/37.5/8 분모, 100점, 6 anchors/9 gates·W07 식 불변. #20 자체 새 배점/허용 손실 추가 금지.
- 범위 외: 운영 DB/Object Storage/인증, CKEditor 설치·공통 GPL 결합, 실제 시트 조합/실시간 참조(#18/#19), PDF/SVG/발표(#22), 신규 GitHub LIVE 피드백·PR/Actions·GHCR/운영 배포·자동 종료.
## REUSE_DECISION / TEST_LIFECYCLE_REVIEW
- 실제 소스: apps/doc-tiptap/src/native.ts TiptapDocument.getNativeSnapshot/setNativeSnapshot/editor, draft.ts snapshotOf/decodeDraft/validNativeNode/1MiB, extended/draft.ts 32MiB IndexedDB, extended/document.ts, editor-view.tsx actions·Toolbar, route.ts and fixture-input.ts. 기본 link는 safeLink(fragment only), 이미지 src는 fixtureImage만, 파일 paste/drop 차단. 이를 무조건 완화하지 않는다. NATIVE engine exact 3.35.1에는 Markdown package 미등록, native 기능 지원/미지원은 실제 설치/공식 OSS API 검토/실행으로 기록. NATIVE custom Markdown/asset adapter 금지. 공식 @tiptap/markdown 등 후보 패키지 필요 시 exact 3.35.1 가용성/OSS/peer/lock/NOTICE/SBOM/audit/offline 확인 전 추가 금지; 공개 API 재사용 우선, 신규 의존성 0 목표. #12 HTML/TSV parser는 표 전용; 전체 문서 parser로 오용 금지. #17 snapshot·revision·loss 및 cached value semantics만 재사용; 실제 sheet 연결 없이 F12 reference를 live로 표시하지 않는다.
- 소유: apps/doc-tiptap/src/export/**, tests/unit/document-export*, tests/e2e/document-export*, docs/benchmark/export/**; extended/** 및 editor-view.tsx 최소 wiring. 공동 route/fixtures/contracts/runner/lock/NOTICE/README writer 하나. #8/#13 actual E2E, #12/#17, #6/#7 feedback·#3/#4/#5 admission/runner·#23 egress 검사 유지; 신규 테스트는 coverage gap만.
## 설계
1. Source: read current getNativeSnapshot and editor state/revision; IME/restoreBlocked/async stale fence. NATIVE engine getHTML/getJSON baseline (기존 schema, mode 및 capability 유지). Snapshot exact scope/engine/version/fixture/revision/content canonical + hash, validateSnapshot and policy.decodeDraft; HTML/MD는 derived artifact이며 native original 덮어쓰기 금지. Export source/format/revision/digest/byte length/fixture/loss report. Download user explicit click, Blob URL 수명 관리. JSON import size/bounds/schema/strict attrs/unknown version reject. Existing setNativeSnapshot은 current보다 큰 revision 요구; import preview에서 원본 revision 보존, 적용은 새 target revision/epoch로 CAS; import source 파일의 revision을 변경해 원본인 것처럼 기록하지 않음. Confirm/cancel/undo, old draft/selection/history 및 failure rollback 검증; readonly에서 export 가능, import 금지; preview generation 중 IME 및 async route/dispose fence.
2. HTML export via exact engine getHTML or schema DOM serializer; validate allowed nodes and attrs on inert template, no active HTML/remote URL/events/iframe/SVG/MathML/script/style URL/CSS escapes/unknown tags. Build only sanitized markup; external fetch 0, no preview via untrusted innerHTML; explicit locally generated asset relative paths only inside validated package. Reject unsafe instead of stripping silently; explicit losses for unsupported semantic attrs and orphaned references. Native output and safe wrapper modifications separately account. Re-import on detached validated schema; compare actual normalized tree + independent DOM/semantic oracle. For security reuse existing safeLink/safeStyle where applicable, do not widen native allowlists; distinguish document literal text from spreadsheet formula transport (#12). No external image/link fetch.
3. Markdown EXTENDED: prefer supported OSS public serialization/parser and explicit dialect; H1-H6, nested/ordered lists, quotes, links, marks, plain tables. For complex rowspan/colspan/table headers/width/style/typed metadata, preserve safe generated HTML table block where supported and separately report markdown dialect/renderer limits, unsupported metadata/marks and exact loss per path. Avoid raw HTML arbitrary import, no external image paths or unsafe URLs. If parser cannot retain hybrid table, record FAIL/UNSUPPORTED rather than flatten or claim roundtrip. Heading anchors/TOC IDs compare stable semantic hierarchy and links; document JSON remains original. For F12 use independent frozen fixture F02/2x2 oracle and #17 cached reference scenario (r1 [2,4], r2 [3,6], missing STALE) as distinct harness, never claim live sheet integration. Do not coerce cached formula to executable formula. F06 image and attachment oracle from input/expected.
4. Local asset EXTENDED: explicit image paste/attachment picker only; native file paste remains blocked. File bytes preflight before allocation/decode; proposed PNG <=5 MiB and UTF-8 .txt <=1 MiB, 4096×4096 max, aggregate 16 MiB, count 32 per doc; review limits against quota/draft and record tested vs proposed. No SVG/HTML/executable/archive/remote URL; name display-only, opaque asset id, exact MIME/extension, real browser PNG decode after byte/header gate, malformed/decode bomb handling, text UTF-8 validation. Candidate probe is not actual image decode. Digest SHA-256 on copied bytes, immutable manifest {assetId,digest,mime,bytes,displayName}, no path from name; namespace mode/document/tab/fixture. Store bytes separate from doc JSON using IndexedDB with transaction/CAS; ref only committed after bytes available, no dangling ref; update/delete/undo/redo/restore/last-good/crash/quota/cross-scope/missing/hash mismatch explicit. Restore only exact digest from store, object URL generated from validated Blob and revoked on dispose, no URL serialized, no external fetch. Avoid opening attachment as executable document; download text only. Deletion/refcount/cleanup after durable transaction, preserve undo referenced bytes. Store interface put/get/delete by ref and preview/confirm; eventual Object Storage adapter separate approval, never store credentials in browser. Portable export bundle with original snapshot+manifest+local bytes only if validated; format/version proposal, unknown unsupported. Existing standalone HTML/MD without bundle must clearly show missing/unavailable asset references instead of silent loss; no automatically embedding user files/data URIs. Keep snapshot and referenced bytes both recoverable.
5. UI: shared toolbar export menu HTML/Markdown/JSON, import action with format/preview/loss/confirm/cancel, image/attachment in EXTENDED only, disabled reasons on unavailable format or composition, read-only export allowed; status feedback accessible, focus return, compact toolbar and existing outline. Internal IDs default hidden, general control 36px, compact 28-32px, coarse target 44px; 390/768/1024/1440/1920 browser checks and keyboard/IME. File names as React text, no raw HTML. Existing feedback context menu, selection, save/reset/history/route regression. User-facing semantic loss message, not score. Concept: top toolbar [내보내기 ▾] [불러오기] [이미지] [첨부], left outline, main doc, preview/loss dialog. Mockup is design only.
## Verification — I20-V01~V12 (original AC1-4, all product/runner NOT TESTED)
| ID | AC | Required check |
| --- | --- | --- |
| V01 | 1,3 | exact OSS/lock/NOTICE, NATIVE vs EXTENDED module closure, native capability and baseline unchanged, #26-28 excluded |
| V02 | 1,3 | F06 JSON exact scope/revision and semantic restore; import CAS, malformed/unknown/stale, original/history/cancel invariant |
| V03 | 1 | F06 HTML semantic H1~6/tree/TOC, nested list/quote/link/marks/color, exact observed roundtrip/loss |
| V04 | 1 | F06 Markdown basic and hybrid dialect, literal escaping, marks/anchors/unsupported explicit, independent oracle |
| V05 | 1,3 | F12/F02 complex table values/spans and #17 cached-copy/stale/loss semantics; HTML fallback and actual reparse, not live engine pair |
| V06 | 2 | F06 actual browser image paste/insert/restore + 16x16 fixture oracle, local URL lifecycle and no remote fetch |
| V07 | 2 | F06 attachment text and byte/MIME/name/dimension/quota/truncated/invalid/decode-bomb/unknown type negative checks; preliminary candidate probe only |
| V08 | 2,3 | asset store atomic ref/digest/namespace/last-good/undo/quota/abort/reset/restart/missing/collision and no raw URLs/bytes in metadata; explicit restore |
| V09 | 1,2 | F11 malicious HTML/Markdown/JSON/file/URL/CSS and source invariants, no egress, security review |
| V10 | 1,2,4 | UI widths, keyboard/focus/IME, read-only, modal cancel/undo, draft/feedback/browser regression |
| V11 | 3,4 | source+lock+fixture+env, effort ledger, existing gates, loss result schema and no scoring changes; compare same mode/env, candidate FAIL distinct from detector PASS |
| V12 | 4 | registry/cases/docs/actual discovery/QUICK/FULL --no-reuse exact, static unit dev/preview/admission/audit/offline/egress and failure ledger; #24 real OS/manual evidence not auto-waived |
- Register issueVerification[20] DOC-A partial scope with I20-V01~12 and actual task/case IDs, required manual procedures distinguished from #24 overall gate, path influence and docs checker, registry/cases negative coverage. Existing AC1~4 unchanged, do not declare exact full #20 complete for one candidate. Use actual checkout BASE; npm run verify -- --mode QUICK --issue 20 --base "$BASE", then npm run verify -- --mode FULL --issue 20 --base "$BASE" --no-reuse. Node 24.22.3/npm 11.19.1 + Chromium, strict install; source frozen before exact gate, command/exit/task/discovery/failure/seal/env and raw private artifacts. No test skip, no synthetic actual-Excel/actual-sheet claims. Independent read-only security review if needed; SINGLE default, no per-test LLM.
## Handoff and actual state
HIGH. ChatGPT draft candidate for local Codex handoff; no main implementation or verification claim. Base main, push permission, branch protection false, rulesets empty and only main ref observed; tree had no .github workflow paths, latest base workflow runs 0. Direct Actions permissions endpoint unavailable; do not change any settings. Local git ls-remote failed DNS (exit 128), host Node v22.16.0/npm 10.9.2 vs pinned project versions, gh absent. DRAFT_NOT_VERIFIED; local isolated TypeScript preliminary asset probe assertions 21/21 with Node v22.16.0 --experimental-strip-types; not Vitest, project build, browser, actual fixture/asset, runner, product or security PASS. Draft source SHA256 e381a632e271f4317535c6777a5ef67a0e007d526355452145707f3ab599b4e4; proposed Vitest test SHA256 5f3848dff8e331e0b7236806a98a0b3a2fbe8720fb675ce5cc805c5d7b916a28. Actual model GPT-6.2; effort/tokens/elapsed UNKNOWN; count this work in cumulative ledger once measured/Owner accounting, not 0. No delegate. Probe file and tests not wired into app; all remaining code, registry/docs integration and required checks remain. No new dependencies. Main and #23 publication unchanged; close forbidden until full AC or separate Owner scope decision. [Failure ledger](../../ISSUE_20_FAILURE_ANALYSIS.md).

## Base reconciliation (2026-12-04)
Initial base 838087be0f806589886d362e9b3d01e98bdbd9d2; before branch creation observed d1942b9668677d37b62b2090333aea79ef052e1e, one fast-forward commit only (README.md, docker-compose.yml, docs/exec-plans/active/ISSUE_23.md; Korean Docker Compose example), no overlap with six candidate files. Stopped first publication, inspected comparison and new #23 record, preserved unrelated changes by creating new candidate on d1942b9668677d37b62b2090333aea79ef052e1e. #23 document confirms earlier Owner Actions disabled and branch settings, current protection=false/rulesets empty/workflow paths absent and previous run 0; direct admin setting query unavailable. No main change, no published image change. CODE SHA256 above unchanged. Exact project validation still blocked. Local Codex must reconfirm clean main, branch ancestry, current permissions, current settings and single-writer ownership; re-evaluate if drift. Handoff candidate only, no automatic merge or close.

## 로컬 구현 및 확인 범위

`workflow_mode=LOCAL_ONLY`로 인수, `execution_mode=SINGLE`, 위임 0. 기준 main `d1942b9668677d37b62b2090333aea79ef052e1e`, handoff `a3619c128e4b8aebf5ec53b628c64b9468d02203`를 원격과 대조했다. 독립 clone에서 해당 후보의 여섯 파일을 인수했다. 기존 #13 41분과 미계측 PLAN/handoff effort를 유지한다. 이 로컬 구현 구간의 보수적 경과 상계와 검증 시간은 실제 결과에 기록한다. 측정하지 않은 active effort와 token은 UNKNOWN이다.

- V02·V03: 엔진 HTML과 원본 JSON을 별도 파일로 다룬다. JSON은 canonical snapshot을 strict decode한다. HTML은 inert template의 허용 요소·속성·CSS·URL 검증, detached Tiptap schema 파싱 및 검증을 통과해야 한다. 가져오기는 명시적 미리 보기 이후 현재 revision을 비교해 새 revision으로 적용한다. 이전 내용은 undo 가능하다.
- V04·V05: 공식 OSS Markdown Manager와 Marked의 GFM을 EXTENDED에만 연결한다. 각 Markdown 블록의 재파싱이 원본과 다르면 schema HTML로 내보내고 실제 전체 문서를 재파싱한 차이도 기록한다. #17의 실제 정의와 F12 cached-copy harness를 재사용한다. 공통 clipboard HTML parser는 전체 문서에 쓰지 않는다.
- V06~V09: PNG 5 MiB/4096×4096, TXT 1 MiB, 탭·fixture 단위 저장소 16 MiB·32개. signature/IHDR/chunk 경계 및 실제 browser bitmap decode 후 digest로 검증한다. TXT는 strict UTF-8이며 다운로드 전용이다. bytes를 추가 전용으로 별도 IDB store에 기록한 뒤 같은 revision과 선택일 때만 참조를 넣는다. 초안 쓰기는 같은 IDB 트랜잭션에서 값과 참조의 존재·메타데이터를 확인한다. 탭 재시작 시 참조 byte·digest·MIME을 검사하고 불일치 시 저장된 record를 보존한 채 읽기 전용으로 연다. 참조를 제거한 뒤에도 undo/redo용 byte가 남으며 명시적 초안 초기화 시 같은 트랜잭션에서 지운다. IDB v1 초안은 v2에서 그대로 읽는다. HTML/Markdown은 파일 필요 문단을 저장하고, JSON의 로컬 참조는 scoped 보관소 안에서만 해석한다. portable bundle 및 Object Storage는 후속 범위다.
- V10 UI_POLICY_RESULT: 기존 색상·control 크기·wrap·focus token 사용. [형식] [문서 내보내기] [문서 불러오기] [이미지 삽입] [첨부 삽입] 순서의 별도 행. 파일 버튼은 EXTENDED에서만 노출한다. 확인 대화상자의 텍스트 미리 보기·취소·적용, Escape·focus 복귀, read-only 내보내기 및 조합 중 작업 제한을 Chromium 회귀에 등록한다. 실제 OS IME는 required manual, Windows Excel 계측은 기존 #24.
- V01/V11/V12: `issueVerification[20]`에 원래 AC 4개와 V01~V12, actual discovery 및 원장 검산을 등록한다. Markdown exact lock은 이전 두 허용 lock을 보존하면서 별도 정확 해시로 검사한다. NOTICE/SBOM/audit과 dev/preview 모듈 및 외부 연결 검사를 포함한다. 후보 성능·점수 N/A(범위 외). #26~#28 및 #24/#25 Gate를 유지한다. AGENTS N/A(규칙 변경 없음), GHCR/운영 배포 N/A(승인 범위 밖). [비교 결과](../../benchmark/export/RESULTS.md).

## 최종 로컬 검증 및 반영 판정

자동 검사 소스 `f83d26f4f2c5ca5f5e0823cb294702b45945300a`, base `d1942b9668677d37b62b2090333aea79ef052e1e`. WSL2 Linux x64 6.6.87.2, Node 24.22.3, npm 11.19.1, Playwright 1.65.1 및 Chromium/Chrome for Testing 159.0.8154.6. 로컬 검증의 offline phase는 별도 loopback-only namespace에서 수행했다.

| 명령 | 영수증 | 결과 |
| --- | --- | --- |
| `npm run verify -- --mode QUICK --issue 20 --base d1942b9668677d37b62b2090333aea79ef052e1e` | `20261203213653-5a2cc6d8449b` | exit 0, SCOPED 25/25, 415.01초, 재사용 0. 앞선 두 실행은 [원장](../../ISSUE_20_FAILURE_ANALYSIS.md)의 I20-F09/F10. |
| `npm run verify -- --mode FULL --issue 20 --base d1942b9668677d37b62b2090333aea79ef052e1e --no-reuse` | `20261203214352-c16ac187bf07` | exit 0, EXACT 자동 25/25, Vitest 111/111, Chromium dev/preview 각 45/45. 명령 24회·재사용 0·실행 428.06초. `--summary` 봉인 재검산 exit 0. `releaseGate=BLOCKED`. |
| 보완 Chromium | `bash .local/issue20-run-probe.sh` | exit 0, stale 가져오기/CAS, 참조 ID 충돌, 32개/16 MiB 한도, 동일 길이 byte 변조 후 복원 차단과 원본 보존 5/5. 합성 IndexedDB seed 및 실제 Chromium 사용자 파일 진입점. OS 저장장치 소진 실측은 NOT TESTED. |
| 로컬 Docker | `docker build --platform linux/amd64 --build-arg BM_SOURCE_REVISION=<검증 SHA>` 및 `--network none`으로 기동 후 [container smoke](../../../scripts/container-smoke.mjs), DOC-A/Hub CSP 검산 | exit 0. 이미지 ID `sha256:c8a1ba47df876b3a4cf2cb6495a8ca7edee62bd1dcf8a72946eeb58d0c20a988`. 비루트·read-only·loopback 기동, Origin/세션, 합성 Queue 저장 및 DOC-A의 blob 이미지 CSP 확인. |

| 정확 지문 | SHA-256 |
| --- | --- |
| source tree 및 Git index | `a7064c0ad4d17ecafdc68d904c0e2d26a828feb6e2571a174f10c5989a7d01be` |
| lock | `79f7153d463cfea64cc8905f5e59227d84c90382cfb7f8aa7bd544be1368e079` |
| fixture | `f64cd1bef1dcaa4ea5b084d601f4206f3ca0672d6bff75eb3b80a7795cc700a9` |
| criteria | `fe4f838fe83736857d8a90ec1b0e8d57a7d24e7930873526b87aad8d2d92b6b9` |
| runner registry | `84a3436e365a2e383f2b62f447788857b9758273c0d24adbcb194a219dbe59b9` |
| 환경 | `78dd676abc7f9ec41353c10adfa6f3ca75ad6ad98ff741a110cd2d4913546437` |
| FULL 봉인 | `54f1fafea220452991747e9c8a8740e162f19307f8318f75955d8b9ce48a62a2` |
| Chromium preview UI screenshot | `a03d6762376999f9dd44cde6dbda4f5c553bb38dfc96e12c6b881f9483795704` |
| 보완 Chromium 절차 | `1aa43ca12f54d5f5ed26916473e353f3bec55084a8a63522c69f229d497a05ae` |

전체·prod audit의 발견 advisory 총 0, 라이선스 inventory 146개(프로덕션 56, 미해결 0), NOTICE 및 SBOM 검산 PASS. Markdown과 파일 adapter 모듈은 DOC-A EXTENDED closure에만 포함된다. dev/preview NetLog 각각 외부 앱 요청 0. FULL raw 661,362,258B, stdout/stderr 780,656B, 요약 889B, runner LLM 0회. 원문·스크린샷·합성 probe 스크립트는 ignored/private 증거에 보관한다.

V01~V09 및 V11~V12의 해당 자동 검사 PASS. V10은 5개 viewport, 미리 보기 Escape와 focus 복귀, read-only 출력, 합성 composition 검사 PASS. 실제 한국어 OS IME는 NOT TESTED이며 [V10 수동 절차](../../../tests/manual/windows-excel.md#20-v10-실제-한국어-ime와-문서-파일-작업)를 적용한다. Windows Excel 양방향 실측은 #24, 실제 후보 조합은 #18/#19 후속. 전체 AC 4개는 미체크. [형식별 비교 결과](../../benchmark/export/RESULTS.md).

#13 계상 41분에 #20 로컬 구간의 보수적 상계 19분(체크아웃부터 source 고정까지 14분, 보완 검사 작성·진단 5분)을 합산했다. 이전 PLAN/handoff 실제 effort는 UNKNOWN이라 확정 누적 및 잔여 시간도 UNKNOWN이다. D5 480분 누적 한도와 360분 점검을 유지하며 계상한 로컬 대기·runner 지표는 위에 별도 기록한다. 대화 토큰과 모델 effort의 실측은 UNKNOWN. 운영 SINGLE, GPT-6 계열 Codex, 위임 0.

원격 main 및 handoff exact SHA 재확인, actor write/admin true, Actions 비활성 및 run 0, main active rulesets 0과 classic protection 없음. 실환경 IME 필수 항목이 남아 MAIN_PUSHED는 BLOCKED. DOC-B #14/#28 BLOCKED 및 #26/#27 Gate 유지. #20 OPEN. 로컬 Docker smoke만 수행했으며 GHCR는 NOT PUBLISHED, 운영은 NOT DEPLOYED. Owner에게 자동 검증 결과와 실제 IME 확인 후 반영 판단을 요청한다.

## Owner의 Excel 실측 인계

Owner는 환경 제약에 따라 최종 구현 후 [Excel 테스트 목록](../../../tests/manual/windows-excel.md#owner-실행-목록)을 직접 실행하고 #24에 피드백하기로 했다. 향후 Agent의 실제 Excel 작업 범위는 목록 작성이다. 합성 회귀와 #24/#25 최종 선정 기준은 기존 계약에 따른다. #20의 실제 Excel 상태는 NOT TESTED이며, 별도 실제 OS IME와 DOC-B 편입의 처리 범위는 Owner의 결정에 따른다. [기존 검토 요청](https://github.com/planner77/bm_webeditor/issues/20#issuecomment-7393428539).

Excel 체크리스트와 Agent 실행 규칙은 문서 전용 [main 570a752](https://github.com/planner77/bm_webeditor/commit/570a752b46805139f513fc3641d01f79e7ea5515)에 별도 fast-forward했다. 링크/정책/문서 검산 exit 0, 상대 링크 749개·회귀 연결 52개. 제품 source, runner, lock 및 fixture 비교에서 문서 전용임을 확인했다. 이후 local integration은 이 SHA를 기준으로 한다. 기존 FULL 증거의 exact base와 SHA는 위 원본값을 유지한다.

Windows 설정 조회에서 한국어 입력 언어가 등록되어 있지 않았다. V10 실제 OS IME는 NOT TESTED다. #14/#28이 OPEN이므로 DOC-B는 BLOCKED다. DOC-A 코드의 반영 및 #20 종료 범위는 Owner 결정 대기다.

## Owner 승인 범위

Owner가 채팅에서 DOC-A의 자동 검증 범위로 main 반영 및 #20 수동 종료를 승인했다(2026-12-04). 실제 한국어 OS IME는 V10의 미검증 상태를 유지하여 [#24](https://github.com/planner77/bm_webeditor/issues/24)로 인계한다. CKEditor의 원래 범위는 [#30](https://github.com/planner77/bm_webeditor/issues/30)에서 BLOCKED/NOT TESTED로 추적하며 #14/#28 완료 및 편입 수용 이후 착수한다. 이전 이슈의 4개 AC는 두 후보의 원래 검증 기준으로 보존한다.

| 승인된 DOC-A 수용 범위 | 증거 |
| --- | --- |
| AC1 형식 및 구조 | V02~V05의 F06 JSON/HTML/Markdown 재입력 및 F02/F12 병합·값/손실 관측 |
| AC2 파일 저장 및 안전 | V06~V09의 Chromium 실제 PNG 디코딩, TXT 재시작 복원, 형식/용량/URL 거부, 중단·누락·digest 불일치와 원본 보존, 외부 앱 요청 0 |
| AC3 원본 보존 및 경계 | V01/V02/V05/V08/V11과 형식별 결과, exact OSS/NOTICE, JSON snapshot 및 파생 형식의 범위, 누적 비용 기록 |
| AC4 정합성 및 운영 기록 | V10~V12의 합성 브라우저 검증, registry/discovery, exact FULL 및 원장. 실제 OS IME는 #24 인계 |

Runner의 생산 수용 `releaseGate=BLOCKED`는 실제 OS IME 미측정을 그대로 반영한다. Owner 결정은 본 Issue의 문서화한 DOC-A 구현을 main에 반영하고 수동 종료하는 범위에 적용한다. 기존 480분, 동결 fixture/평가 기준 및 NATIVE 기준선, #24/#25와 #26~#28 Gate, GHCR/운영 승인은 각각 기존 계약을 적용한다. `LOCAL_ONLY/SINGLE`, 위임 0. AGENTS 추가 변경 N/A(이 반영·종료 결정은 #20에 한정). [이전 검토 및 인계 영수증](https://github.com/planner77/bm_webeditor/issues/20#issuecomment-7393760048).

## main 반영 전 최종 자동 검증

`npm run verify -- --mode FULL --issue 20 --base 570a752b46805139f513fc3641d01f79e7ea5515 --no-reuse` 실행 `20261203221005-475f7953e2f0`에서 exit 0, EXACT 25/25 PASS, Vitest 111/111 및 Chromium dev/preview 각각 45/45, 새 명령 24회, 재사용 0, elapsed 454.63초를 확인했다. 연결 감사 전체·prod 0건, 격리 dev/preview 외부 앱 요청 0건. `--summary`로 봉인 재검산 exit 0. 최종 결과 기록은 문서 변경이며, 실행 소스와 code/test/lock/fixture/runner의 일치를 Git으로 확인했다.

- 정확 실행 SHA `c4f81f24740c43200d23151db4455e0b8f8053ea`, source 지문 `9e2f59acc4b9617362d6071b84e6c5baa27aaf48450fe04a031679be483f71ce`
- lock `79f7153d463cfea64cc8905f5e59227d84c90382cfb7f8aa7bd544be1368e079`, fixture `f64cd1bef1dcaa4ea5b084d601f4206f3ca0672d6bff75eb3b80a7795cc700a9`, criteria `fe4f838fe83736857d8a90ec1b0e8d57a7d24e7930873526b87aad8d2d92b6b9`
- 환경 `4fbd13171bf13b4618ad1204b4fdf734739c3d3c813aeafc943d8251aae7a682`, 봉인 `5de41e0948f8aafdeb904d8f63fb37ceccadef295799ccda5169b21c20a69569`
- 실제 IME는 [#24 인계 기록](https://github.com/planner77/bm_webeditor/issues/24#issuecomment-7393868072), DOC-B는 [#30](https://github.com/planner77/bm_webeditor/issues/30). 기준 검증에서 `releaseGate=BLOCKED`를 유지한다. 이번 Owner 수용의 main 반영 및 수동 종료 영수증은 [Issue #20](https://github.com/planner77/bm_webeditor/issues/20)의 FINAL을 따른다.

#20 종료 이후 Owner가 정식 GHCR 게시와 로컬 실행을 별도로 승인했다. 후속 실제 태그·digest·로컬 Compose·정리와 복귀 근거는 [#23 DOC-A 게시 및 로컬 실행 영수증](ISSUE_23.md#doc-a-게시-및-로컬-실행-영수증)을 따른다.
