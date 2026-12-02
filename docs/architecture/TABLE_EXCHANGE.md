# Issue #17 — Neutral Table Exchange / Snapshot / Reference Revision 상세 설계

> 최신 상태: OWNER_FINAL 수용(2026-12-02). 구현된 계약은 §6, 최종 수용 범위는 §7 및 [Issue #17](https://github.com/planner77/bm_webeditor/issues/17) 참조. 최초 설계는 역사 기록.


상태: PLAN / REUSE_REVIEW 예정 (2026-12-01). 기준 main `88b8cf363d3644198e1ca6850510d301c26655e2`. [#17](https://github.com/planner77/bm_webeditor/issues/17), 선행 [#4](https://github.com/planner77/bm_webeditor/issues/4), [#5](https://github.com/planner77/bm_webeditor/issues/5), [#12](https://github.com/planner77/bm_webeditor/issues/12) CLOSED/Owner FINAL. R07/R10, F11/F12, [DESIGN](../../DESIGN.md) §4. HIGH. 이 계획은 공통 계약 구현이며 실제 조합 검증/선정/배포 승인이 아니다.

## 1. 기존 계약 / 소유 경계

- [table.ts](../../packages/contracts/src/table.ts): NeutralTable, AnchorCell, CellValue, TableTarget(copy/reference), Range, validateTable/validateTableTarget, readLoss, tolerance. 기존 최대 10,000 rows/256 cols/300,000 positions 및 0-based inclusive range 유지. [schema.ts](../../packages/contracts/src/schema.ts): NativeSnapshot v1, validateSnapshot/immutableJson, scope(engineId/version/mode/fixture), Result/ErrorCode/LossReport. [adapter.ts](../../packages/contracts/src/adapter.ts): DocumentAdapter/SpreadsheetAdapter, TableExchangeAdapter.preview/apply/cancel 및 ExchangePreview. 기존 port를 깨지 않는 additive versioned extension(undo/resolve/revision binding, feature metadata)으로 보강. 새 parallel neutral model 금지.
- [#12 exchange](../../packages/exchange/src/adapter.ts)는 ClipboardAdapter(EXTENDED only) 및 parse5/entities, browser boundary. clipboard serializer/parser를 억지로 엔진 모델 변환에 사용하지 않는다. 중립 table validator/표시·안전 규칙·loss helper와 F11 검증 재사용. 기존 package @bm/exchange에 명시적 subpath `./table` 제안; default clipboard export/NATIVE 경로 불변. Node-only local persistence는 별도 scripts/local-exchange/ 또는 검증된 server-only subpath, browser 번들/engine import 금지. 기존 node:sqlite transaction/private path 패턴만 재사용하고 #6 queue DB와 별도 파일/스키마.
- [F12 input](../../packages/fixtures/data/v1/F12/input.json), [F12 expected](../../packages/fixtures/data/v1/F12/expected.json), [F11 expected](../../packages/fixtures/data/v1/F11/expected.json). canonical F01~F12/manifest/criteria v1-rev1 그대로, 51그룹/220단위/100점·anchor·분모 불변. fixture 추가가 필요하면 별도 non-scoring synthetic test data, 독립 expected hand-authored. #18/#19 실제 NodeView/widget/iframe/live integration은 소유 아님. 네 논리 소비자와 네 조합 synthetic contract harness만.
- #7과 기능 독립; 공통 contracts export/test config/registry/cases/docs single writer. 후보 편입 #26 FortuneSheet FAIL 및 실행 BLOCKED; #27 Univer, #28 CKEditor GPL BLOCKED/OPEN. 승인 전 install/import/bundle/mount/실평가 금지. NATIVE baseline은 기존 경로 유지.

## 2. 구조와 공통 데이터

```text
Document/Spreadsheet Adapter (synthetic port in #17)
     │ immutable native snapshot + explicit selection + feature metadata
     ▼
Table Exchange planner (pure validation/selection/transform/loss)
     │ immutable plan with source/target expected revisions & digests
     ▼ explicit confirm only                 cancel → plan invalidation
Atomic revision store / target commit (CAS)
     │ new revision; native source retained, reference exact revision
     ├─ COPY: independent neutral table/calculated values
     ├─ REFERENCE: workbookId/sheetId/range/pinned revision/display mode
     └─ undo: CAS to previous revision; new operation epoch
```

Proposed additive contracts: SnapshotKey{namespace/entityId/kind/revision} + NativeSnapshot; ReferenceRecord{schemaVersion, workbookId, sheetId, range, revision, displayMode, snapshotDigest} with separate identity metadata (preserve TableTarget v1; validator/new envelope instead of silently adding fields to strict v1). displayMode initial SNAPSHOT / REFERENCE_VIEW semantics, not embedded actual editor; exact naming validated at implementation. Store immutable original engine JSON separately from neutral projection, engineId/version/mode/fixture scope and digest. TableSelection source/target explicit entity/sheet/table ID + range + revision; no DOM inference. Source feature inventory known/unknown (formula, validation, filter, unsupported feature flags); UNKNOWN never reported as supported or inferred from display.

ExchangePlan v1 proposed: planId, direction DOC_TO_SHEET or SHEET_TO_DOC, source identity/revision/hash/range/snapshot scope, target identity/base revision/epoch/hash/range, preview table, deterministic LossReport, binding digest, version and lifecycle. Use existing TableExchangeAdapter as compatible boundary or adapter over new typed port; public signatures and exported v1 compatibility tests. Pure transform returns Result with existing error codes and lossReport; immutable value semantics, no implicit store access in mapper. No dynamic function evaluation, no source mutation. Plan one-use and private, reject forged/expired/consumed plan or changed source/target/approval digest. Initial bounded plan count 100 and TTL 30 min proposal, no silent expiry extension. Unknown schema/migration unsupported → VERSION and original preserved.

## 3. Conversion rules (both directions)

| 요소 | 문서 → 시트 | 시트 → 문서 |
| --- | --- | --- |
| Range / span | relative→target offsets, preserve anchor/coverage, validate target bounds and overlaps | explicit selection only; partial merge cut rejects TOPOLOGY instead of truncation |
| Value | blank/empty/space/number/boolean/date/error/text with explicit type and display; leading zero preserved; no guessing | same; formula cached Scalar becomes static copy, preserve displayText if provided; missing/invalid cache rejects or explicit critical loss requiring new plan |
| Formula | text beginning =,+,-,@ stays literal with safe target contract; no auto execution | expression omitted from copied document, record per-cell copy-cached-value loss, native source formula remains |
| Style | preserve specified cell/font/fill/borders/alignment/wrap/size/number format where representable | same; unsupported style property deterministic loss with field/range, never silently discard |
| Validation/filter/other | only explicit supported feature; unknown metadata warn/critical by contract | validation/filter omitted with warning, no synthetic filter state; source native snapshot unchanged |
| Source/target | target conflict/version/capability or unsupported representation fail before commit | copy never depends on live workbook; reference retains pinned revision |

Use 0-based inclusive coordinates, validate selection extent and effective merged cell anchor coverage before translating. Refuse selections cutting through merged regions, malformed overlap/hole/out-of-bounds/overflow, invalid types/versions or target overwritten without explicit confirmation. Preserve relative rowHeights/colWidths, all four border sides, #4 numeric/font/dimension tolerances. For existing target area, preview overwrite region and current target revision; no silent destructive overwrite/source delete; reject overlap with unrelated merged region. Formula cache is engine-supplied result only, not calculated by #17; formula expressions/external URLs/DDE/HTML/unsafe content are untrusted. Existing validator allows limited formula subset; unsafe/invalid rejected before projection. Text and opaque native snapshot never interpreted as markup/script. No macro execution, remote fetch or unsafe URL. Loss list deterministic order (field/range/code), distinct warnings vs critical; critical unsafe/invariant violations cannot be overridden; representational loss explicitly displayed and bound to confirm. Unknown provenance/types keep unknown and report. Use independent F12/F11 oracle, never self roundtrip only.

## 4. Revision and persistence

- Local implementation proposal: node:sqlite built-in in server-only harness, private ignored DB separate from #6, transactions/CAS, immutable snapshot table keyed by entity namespace/kind/id/revision plus scope/hash/canonical envelope; head pointer with monotonic epoch; references/operation log/plans. Foreign key or explicit integrity checks for exact refs. Backup/restore validated, unknown versions reject (no destructive migration). Private permissions/symlink/traversal, limited bytes/depth/rows/positions; snapshot max 32 MiB UTF-8 initial proposal aligned with existing contract limits (review actual schema caps and use stricter), DB size/plan lifecycle bounded. No server service/paid/new npm dependency expected; if unavailable, documented explicit-file alternative after compatibility/atomicity evidence, no silent localStorage substitute.
- Store original immutable NativeSnapshot content in full independent of neutral copy/reference. Validate kind, engine/version, mode, fixture case/version/hash, revision and digest before restore; namespace identity prevents collision across workbook/doc or candidates. Same key + same content is idempotent; same key + differing hash is conflict (STALE/INVALID), never overwrite. Unknown version explicitly VERSION; corrupted bytes/digest mismatch IO/INVALID and no mutation. Raw content opaque, no render/eval; if import bytes available retain original bytes or document canonical semantic fidelity. Store only synthetic/approved local contents, never publish native raw. No automatic deletion/garbage collection or original replacement.
- Reference exact (workbookId, sheetId, range, revision, digest/display mode). r1 pin never silently reads current r2. F12: copy r1=[2,4], current live r2=[3,6] only through explicit live query/update; restore r1=[2,4], missing r1=STALE and visibly unresolved. Native original formula preserved, copied cached value independent. Scope/revision mismatch, missing sheet/reference, cross-engine restore fail closed. Explicit refresh creates new reference revision rather than mutating historical document. No implicit latest fallback.
- Preview validates both snapshots and target capabilities, captures immutable projection/loss report + source/target revision/digest/epoch. Preview/cancel changes no source/target data or heads. Confirm validates same plan identity and exact source revision (if pinned historical, still exact stored version and explicit), target revision and epoch, loss digest and explicit confirmation. One transaction stores new target snapshot, references, head CAS and operation event; no external real engine transaction in #17. If target apply/persistence fails, rollback all target changes or reject before commit. Under concurrency only one successful competing plan, no partial write. No source mutation or cross-candidate native JSON transplant.
- Undo contract: only most recent compatible committed operation with matching current head/epoch; restore previous target revision (F12 d1) via transactional pointer CAS, advance epoch to prevent ABA/stale plan replay; preserve immutable new revision and audit. Out-of-order, stale, failed or cancelled plan undo rejects. Restart resolves exact snapshots/heads/references; interrupted transaction either old or new complete. Real engine undo/redo integration (#18/#19) and Windows/IME/Excel(#24) separate; unsupported adapter atomicity must explicitly fail, not emulate success.

## 5. 검증 매트릭스 / 구현 순서

UI_POLICY_RESULT=N/A: #17 has no product screen change. Test-only harness API/contract previews/atomic operations and actual existing browser regression; production selection/focus/preview widget evidence belongs to #18/#19. If product UI becomes necessary stop/replan with DESIGN mockups.

| ID | 필수 검사 / 합격 기준 | AC |
| --- | --- | --- |
| I17-V01 | existing v1 table/snapshot/port API and strict validators unchanged; invalid version/kind/engine/mode/fixture/revision, source immutability | 1,2 |
| I17-V02 | independent F12 DOC→SHEET: exact offsets/2×2/A2:B2 merge plus F02 compound spans; type/leading zero/blank/style/row/col/borders with #4 tolerances | 1 |
| I17-V03 | F12 SHEET→DOC r1 values [2,4], formula cached value + validation warning, explicit filter/style/type loss; original formula and r2 [3,6] independent | 1,2 |
| I17-V04 | F11 malformed span/overlap/hole/partial merge/invalid range/overflow/cap/unsafe HTML & formula/DDE/URL/unknown version; expected ErrorCode and no original/target mutation or egress | 1,2,3 |
| I17-V05 | copy vs pinned reference r1/r2/restore/missing=STALE; missing workbook/sheet/range/collision and scope/hash mismatch; native content unchanged | 1,2 |
| I17-V06 | preview/cancel unchanged, confirm one atomic revision, stale target/source/plan/loss hash/expiry/replay/concurrent CAS, target collision; no source auto delete/replace | 2 |
| I17-V07 | actual temp DB migration or VERSION rejection, process restart/kill/disk-write fault/restore/corruption/unsafe path; transaction atomicity and previous head intact on failure | 2,3 |
| I17-V08 | undo restores d1 and increases operation epoch; out-of-order/concurrent/replayed/stale undo reject; native original and immutable revisions retained | 2 |
| I17-V09 | four logical adapter consumers and four pair harness independent expected; real products blocked where applicable, no engine import, NATIVE diff/fixture/criteria/denominator invariant, no paid/server/runtime dependency | 3 |
| I17-V10 | resource limits/seeded property/fuzz checks for merge/range/cell count/hash/roundtrip invariants, exact error paths/loss order, deterministic output and shared cost observed | 1,3 |
| I17-V11 | #5 exact issue registry/cases + FULL --no-reuse, actual browser dev/preview regressions, fresh audit/offline/NetLog; docs/failure/regression/commit/Owner FINAL | 4 |

P1 current validators/ports+fixtures inventory and additive contract; P2 pure selection/mapper/loss + F12 independent oracle; P3 snapshot/revision store + persistence/fault tests; P4 preview/confirm/cancel/undo/4 consumer harness; P5 registry/coverage and FULL, documentation/main/Owner FINAL. F11/F12 fixture hashes fixed. No UI/native engine connection or actual Excel claimed. Work Packet [#17](../exec-plans/active/ISSUE_17.md). #18/#19 proceed only for admitted combination after #17 plus relevant NATIVE/EXTENDED gates; #19 GPL boundary verification separate. All feature/contract choices above are plan proposals pending code review and actual validation, not implementation acceptance.

## 6. 구현 경계

`@bm/exchange/table`은 순수 projection과 기존 ExchangePreview를 확장한 버전 계약을 제공한다. Node 호스트의 [SQLite store](../../scripts/local-exchange/store.mjs)는 별도 `.local/exchange`에 보관한다. 새 native revision은 승인된 plan의 불변 모델을 받아 순수 변환하는 소비자 codec에서 만든다. 호환 codec이 없으면 명시적으로 거부한다. 저장은 canonical JSON 의미를 보존하고 원래 파일의 공백·키 순서나 실행 엔진 상태를 저장했다는 의미는 아니다. DB 개별 레코드 32 MiB, SQLite 512 MiB, 활성 plan 100개와 유효 기간 30분을 적용한다. 확인과 undo에는 새 epoch를 할당한다. 기존 native/clipboard API와 평가 fixture의 경계는 그대로 사용한다. 실행 근거는 [Work Packet](../exec-plans/active/ISSUE_17.md)에서 추적한다.

2026-12-02 #7 반영 후 I17-V01~V11의 기존 중립 계약과 합성 소비자 범위에서 FULL 회귀가 통과했다. 당시 Owner 최종 수용 대기 상태였다. 최신 최종 수용 기록은 아래와 같다. 실제 엔진 조합은 #18/#19의 편입 및 NATIVE/EXTENDED gate에 따른다. [최종 회귀 검증](../exec-plans/active/ISSUE_17.md#최종-회귀-검증-2026-12-02).

<!-- bm-final:EXCHANGE:2026-12-02 -->
## 7. OWNER_FINAL 수용 (2026-12-02)

[Issue #17](https://github.com/planner77/bm_webeditor/issues/17)의 중립 Table Exchange·Snapshot·Revision 구현 경계(§6), F02/F11/F12 독립 oracle, 네 논리 소비자 및 네 합성 조합, I17-V01~V11과 최신 exact FULL 증거를 최종 수용한다. [검증된 main](https://github.com/planner77/bm_webeditor/commit/3125f3dae6c9762ee1181dd0e9e252045771e23a) · [Codex 결과](https://github.com/planner77/bm_webeditor/issues/17#issuecomment-7339886454) · [Work Packet](../exec-plans/active/ISSUE_17.md). 원래 native Snapshot은 보존하며 정확 revision 및 명시적 STALE, CAS/epoch/preview/confirm/cancel/undo, 손실 보고와 SQLite 원자적 저장의 기존 계약은 변경하지 않는다. 실제 제품 UI/엔진 연결은 승인 범위 밖이다. #26 FortuneSheet 보안 FAIL/실행 BLOCKED, #27 Univer 라이선스 및 #28 CKEditor GPL 편입·실행 BLOCKED/OPEN 유지. 실제 엔진 조합 #18/#19는 NOT TESTED(해당 후보 편입·NATIVE/EXTENDED·법적 gate 유지). Windows Excel/OS IME #24 및 후보 제품 성능·채점 NOT TESTED. F01~F12 canonical fixture, v1-rev1 51그룹/220단위/100점, anchor·분모 및 NATIVE 기준 불변. GHCR/운영 배포/제품 선정 N/A(미승인). `AUTH_POLICY=EXISTING_ONLY` 유지, 새 자격 증명·GitHub LIVE 등록·자동화 없음.
