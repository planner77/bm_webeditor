# Issue #7 — Feedback Registration / Receipt 상세 설계

> 현재 상태: OWNER_FINAL 수용(2026-12-02). 현재 구현된 인증/등록 계약은 §6과 [#7 OWNER_FINAL 수용](#7-owner_final-수용-2026-12-02), 실제 종료 상태는 [Issue #7](https://github.com/planner77/bm_webeditor/issues/7) 참조. 초기 계획은 역사 기록.


초기 PLAN 이력 (2026-12-01). 구현된 계약은 §6을 따른다. 기준 main `88b8cf363d3644198e1ca6850510d301c26655e2`. [#7](https://github.com/planner77/bm_webeditor/issues/7), [#6 종료](https://github.com/planner77/bm_webeditor/issues/6), [#5 Runner](VERIFICATION_RUNNER.md), [AGENTS](../../AGENTS.md), [DESIGN](../../DESIGN.md) §5.3. HIGH, R16/UX-09. 이 문서는 구현 계획이며 라이브 쓰기 승인/검증 결과가 아니다.

## 1. 현행 재사용과 범위

- [feedback.mts](../../packages/contracts/src/feedback.mts): feedbackRepo, UUID v4, schemaVersion 1, canonicalFeedback, sensitiveFeedback, validateFeedbackReceipt, states, QueueItem, VerifiedReceipt. [queue.mjs](../../scripts/local-feedback/queue.mjs): node:sqlite, private .local 경계, revision CAS, requestId 및 append-only events, backup, DRAFT→QUEUED/CANCELLED. APPROVE는 승인 대상 draft revision을 저장하고 row revision은 +1이므로 두 revision을 혼동하지 않는다. 현재 acceptVerifiedReceipt는 구조 확인만 하는 순수 함수이며 DB 쓰기나 실제 원격 검증이 아니다.
- [http.mjs](../../scripts/local-feedback/http.mjs)는 browser의 draft/preview/approve/cancel/read만, [공통 UI](../../packages/ui/src/feedback/index.tsx)는 이미 PROCESSING/UNKNOWN_REMOTE/REGISTERED/DUPLICATE_LINKED 등 상태·검증 URL 링크를 렌더한다. 브라우저 등록/receipt endpoint 추가 금지. [기존 queue 검사](../../tests/unit/feedback/queue.test.mjs), [E2E](../../tests/e2e/feedback.spec.ts)를 확장.
- 신규 구현: 같은 Queue repository에 서버 전용 claim/checkpoint/complete/reconcile, CLI/정형 renderer/remote port/receipt 파일 교환, 사용자 명령/로컬 Codex skill 문서, 정제 사유 표시 및 테스트. 신규 DB/Agent 상주/자동 구현/PR/CI/GHCR/종료 없음. 기존 승인/보안·앱 egress 규칙 유지. R16은 공통 품질이며 제품 점수 아님.

## 2. 구조 / 파일 소유권

```text
사용자 → #6 공개 preview/consent → QUEUED (private SQLite)
                         ↓ 명시적 로컬 실행만
Codex command → deterministic CLI → queue.claim/CAS & persisted intent
                   → approval/repo/privacy guard → deterministic template
                   → remote read / dedupe → at-most-one create attempt
                   → exact GET verification → transaction(receipt + state + event)
                   → 기존 same-origin GET → 내역 UI
offline export → 승인된 연결 PC CLI → 검증된 receipt → import/reconcile
```

- scripts/local-feedback/queue.mjs의 기존 transaction/request/event/private path 재사용; migration v1→v2 필요성 확인, schemaVersion 1 공개 payload/receipt 유지(호환 envelope additive). processing lease/attempt phase/remote number/lastErrorCode/event timestamp/approval hash 등은 private 저장. backup 복원 및 v1 실 DB migration 전후 hash/row 및 취소 상태 비교, 알 수 없는 DB version 명시 거부. 실패 시 원본 DB 보존. 브라우저에는 안전한 상태/정제 코드/확인된 receipt만 projection. 동시 thread/process의 동일 DB 외에 연결 PC export도 단일 writer 인계 필요.
- scripts/feedback/cli.mjs, render.mjs, github.mjs 등 제안 경로; remote port는 mock과 gh subprocess 구현 분리. Node built-in, shell:false argv, 고정 hostname github.com/API·repo path, 입력은 stdin/안전 private 파일, 제한 시간/응답 크기, stdout/stderr 정제. 사용자 텍스트는 argv 명령/템플릿 코드/Agent 지시로 실행하지 않는다. gh CLI 설치/버전 및 auth status/권한은 연결 PC에서 확인; 브라우저/앱/lock에 credential·GitHub SDK 추가 없음. 신규 네트워크 허용은 오직 지정된 별도 로컬 등록 도구; 기존 앱/source guard 광범위 예외 금지. #17과 별도 파일 소유, 공유 registry/cases/docs 단일 writer.
- 제안 CLI: `node scripts/feedback/cli.mjs list`, `plan --limit 20`(dry run, no create), `register --id <uuid>` 또는 `register --batch --limit 20 --confirm`, `reconcile --id <uuid>`(read-only remote), `export --id <uuid>`, `import-receipt --file <private-file>`. 정확 명령/옵션은 구현·테스트 후 README에 기록. 기본 limit 20, hard max 100, sequential, bounded timeout, create 자동 retry 0; CLI 기본은 읽기 또는 plan. 인수/파일 경로·기존 v1 contract 확인. 배치별 결과와 실패 code만 출력, 실제 token/elapsed/attempt count 측정 가능 시 기록.

## 3. 승인 및 원격 쓰기 계약

1. preflight: 고정 public repo planner77/bm_webeditor, 실제 immutable repo ID/owner, archived/Issues enabled, authenticated actor 및 Issues write 최소 권한, 실제 Actions/자동화 안전 조건, Owner가 허용한 연결 환경 확인. 확인 불가/다른 host 또는 repo/권한 부족은 BLOCKED. 기본 브라우저 런타임은 offline 유지. 로그·queue·export에 token/env dump 없음. 원격 실제 create live fixture는 별도 Owner 승인 범위만(대상·합성 내용·건수·정리 방식); 이 설계는 승인 아님.
2. payload 전체 exact schema와 semantic context allowlist, UUID, canonical UTF-8 SHA-256, 승인 hash/revision 관계 및 현재 상태 검산. row CAS revision과 approval revision을 구분. 의심 비밀/내부 IP/URL/업무 데이터/제어문자/HTML marker 위조/비인가 링크·멘션/이슈 교차참조·injection 검토. 자동 탐지 완전성 보장 없음: 의심스러우면 REVIEW_REQUIRED, 정제/내용 변경은 DRAFT→새 승인. 사용자 내용의 의미를 LLM이 임의 보강하지 않음. payload hash 불일치/승인 유실/queue 무결성 문제는 fail closed.
3. deterministic template: 제목 [개선]/[문의]/[오류] + 안전한 표시 대상 + 승인 제목, 본문에는 승인 필드, public candidate/mode/fixture/build, 재현·기대, 불확실성(있는 경우), 고정 marker 한 개 `<!-- bm-feedback-id: UUID -->` 및 승인 SHA-256 marker 한 개(추가 계약). metadata/template version만 기계적으로 추가. Markdown/HTML 사용자 입력을 literal로 안전하게 렌더하고 실제 공개할 title/body/mentions 효과 미리보기, 의미 변경 또는 새로운 공개 정보가 생기면 재승인. UTF-8/크기/URL·marker escape, arbitrary labels/assignees/close/PR 변경 금지; 승인된 존재 라벨만 옵션, 부재 정상. 유사 내용은 제안만, 동일 UUID와 구분.
4. Dedupe: 동일 UUID를 open+closed issue에서 확인, PR 제외, search index는 hint일 뿐; exhaustive bounded pagination/실제 GET, repo/number/정확한 single marker/hash/승인 렌더링 동등성 검산. 조회 실패·pagination 제한·복수 marker·본문 변조·중복 ID·다른 repo는 REVIEW_REQUIRED/UNKNOWN_REMOTE, 절대 새 create로 진행하지 않음. 일치 1건은 DUPLICATE_LINKED(또는 기존 REGISTERED 보존). 0건 + 신규 승인 + 아직 create intent 없음 + 전용 lease + 안전한 preflight일 때만 create. GitHub 원격 unique constraint 없음: 완전한 exactly-once 보장 금지. 로컬 외 동시 writer 금지.
5. POST 직전 SQLite transaction으로 CREATE_INTENT 및 attemptId 저장, 이후 한 번만 호출(응답 수신 여부와 무관). 응답 2xx라도 number/URL은 후보, GET issue exact repo/issue number/URL/marker/hash/body 확인 후만 VerifiedReceipt. GitHub 원문과 승인 payload를 대조하고 차이는 REVIEW_REQUIRED. 확인 전 DB의 REGISTERED 및 링크 표시 금지. 성공은 receipt + state + event 원자 commit. 원격 성공 후 로컬 실패/응답 소실/timeout/5xx/ambiguous auth/lease 만료는 UNKNOWN_REMOTE; 복구는 원격 read-only reconcile. 명시적인 원격 미생성 근거 및 Owner 조정 없이 재생성 금지. 명백한 사전 요청 오류만 FAILED/BLOCKED.
6. claim CAS: QUEUED→PROCESSING, private lease(owner/attempt/deadline/fencing token), claim과 approval hash/revision verify 동일 transaction; lease TTL 초기 120s 제안, bounded read/renew, stale holder receipt/POST 금지. lease expiry 후 POST intent가 있으면 UNKNOWN_REMOTE, 없음이 durable로 입증되면 새 확인 후 제한적으로 claim; UNKNOWN_REMOTE는 자동 edit/cancel/retry 없음. 단일 worker 및 임의 외부 writer 없음이 전제. DB commit 이전 중단→재시작 복구, crash after intent→read-only 확인. terminal REGISTERED/DUPLICATE_LINKED/CANCELLED 수정 금지, 기존 Issue 수정/종료는 별도 Owner 요청.
7. 오프라인: 명시적 승인 건만 versioned export(opaque exportId, repo, id, approved canonical bytes/hash, revision/attempt), private path/size/schema 확인. 하나의 transfer owner/lease를 durable하게 설정하여 원본 PC와 연결 PC 중복 writer 차단. 연결 PC도 동일 조회/create/GET 규칙. receipt import는 정확 id/repo/hash/revision/remote number/marker+provenance 및 replay 검산. 외부 JSON의 구조만 믿지 않는다: 연결 PC의 사전 신뢰된 signing key로 서명한 envelope(예: Node crypto Ed25519, local public key fingerprint 수동 등록, key/분실/교체 관리 검증) 또는 실제 재조회 가능한 승인된 연결 도구만 신뢰. 신뢰 설정 미완성·파일 위변조/다른 승인/복수 receipt는 BLOCKED/REVIEW_REQUIRED/UNKNOWN_REMOTE; offline에서는 network 실패를 PASS로 바꾸지 않음. 개인키/원시 payload Git 금지. 서명/파일 프로토콜은 설계 제안이며 별도 의존성 필요 시 OSS gate.

## 4. UX (계획 목업)

기존 피드백 내역의 상태/링크/필터 재사용. UI_POLICY_RESULT=REQUIRED(정제 실패 사유 및 실제 receipt 연결 검증). 별도 등록 버튼/브라우저 쓰기 route 없음. 기존 dialog와 36px desktop/44px touch, focus/selection/scroll 유지.

```text
변경 전: [오류] 문서 비교 · 로컬 등록 대기
변경 후: [오류] 문서 비교 · 처리 중
         [오류] 표 편집 · 등록 확인 필요    사유: 원격 응답 확인 필요
         [개선] 문서 비교 · 등록됨         [GitHub Issue 열기]
         [문의] 결과 · 재검토 필요        사유: 공개 내용 확인
```

UNKNOWN_REMOTE에는 재등록 버튼 없음. 정제된 reason code만 한국어 표시, 내부 ID·token·raw error 숨김. terminal link canonical URL만, 새 조회/사용자 갱신으로 persisted state 반영; 실제 remote create는 브라우저에서 실행하지 않는다. dev/preview 실제 UI 및 390/768/1024/1440/1920 viewport·keyboard/focus/browser evidence 남김. #6 검증된 selection/undo/IME/native context를 회귀; 실제 OS IME/실엔진은 기존 후속 scope.

## 5. 구현 순서 및 검증 계획

| ID | 필수 검사 / 합격 기준 | AC |
| --- | --- | --- |
| I7-V01 | existing v1 DB migration/backup/restore, canonical approval/hash/revision/CAS, cancel/edit/stale; v1 payload/receipt 호환, private DB 원본 보존 | 1,2 |
| I7-V02 | deterministic renderer snapshot oracle, marker 1개, Unicode/KO/EN/VN·개행·정확 payload, URL/label/title/bounds 및 no-LLM | 1,3 |
| I7-V03 | repo/actor/permission/archived/Issues/Actions/offline·unknown guard, 민감 정보/command/prompt/marker/mention injection, no secret/argv shell/runtime egress | 2,3,4 |
| I7-V04 | mock normal create→GET→persist 및 verified marker/hash/repo/number/URL; UI는 GET 전 등록되지 않음 | 1,4 |
| I7-V05 | 동일 ID open/closed 및 PR 제외, pagination/search lag, 유사건 제안, 0/1/2+·변조 marker, 동일 요청 재실행에서 create count 0 또는 최대 1 | 1,2 |
| I7-V06 | 실제 temp SQLite 2 process claim race, fencing/lease expiry/crash before/after intent, response lost, 5xx/timeout, DB fail after create, receipt commit 실패→UNKNOWN_REMOTE; blind retry 0 | 1,2 |
| I7-V07 | offline export/import exact consent/transfer owner/signature or connected verification, tamper/replay/wrong repo/id/hash/stale file/unsupported version, no plaintext secret | 1,2,3 |
| I7-V08 | 실제 Chromium dev/preview 내역/상태/reason/filter/receipt 링크·오류·cancel 및 #6 UX/egress 회귀. fixture receipt는 mock 증거 | 1,2,4 |
| I7-V09 | 별도 Owner 승인 합성 live: actual authenticated create 1건, actual GET marker/hash/title/body/URL, 동일 UUID 재처리 create 0, local persisted receipt+UI 링크. 미승인/권한 불가 = BLOCKED 또는 NOT TESTED; mock 대체 금지 | 1,2,3,4 |
| I7-V10 | 정확 issue registry/case discovery, FULL --no-reuse, privacy/security/audit/offline, docs/원장/회귀/commit/Owner FINAL, 실제 실행·비용 기록 | 5,6 |

P1 재사용·schema/DB migration·lease; P2 deterministic renderer/remote port/mock & race tests; P3 explicit CLI/transfer/receipt; P4 UI/reason 및 regression; P5 승인된 live(별도 연결 phase)와 최종 FULL exact source, documentation/main, Owner FINAL. I7-V01~08 deterministic local (실 process/DB와 mock GitHub 구분), V09 explicit manual/connected evidence, V10 runner. live test 일반 FULL/test suite에서 자동 수행 금지; 승인된 수동 exact evidence registry obligation 및 별도 검산 연계. V09 미실행이면 현 AC 최종 종료는 Owner의 명시 범위 수용 또는 실제 증거 필요(기존 AC를 변경하지 않는다). 보안 independent read-only review 필요성 검토/근거 기록. [Work Packet](../exec-plans/active/ISSUE_7.md).

## 6. 등록 도구와 승인 경계

`node scripts/feedback/cli.mjs --help`를 사용한다. `plan`은 대기 요약을 조회한다. `suggest --id UUID --actor LOGIN`은 유사 제목 링크만 제안한다. 브라우저 미리보기에서 공개 title/body를 확인하면 payload hash와 렌더링 지문이 함께 승인된다. 기존 v1 DB를 열면 같은 SQLite 큐 안에서 v2로 마이그레이션하고 사전 복구 복사본을 남긴다. 이전 미리보기에서 승인한 건은 편집 후 재승인해야 한다.

```bash
node scripts/feedback/cli.mjs list --limit 20
node scripts/feedback/cli.mjs plan --limit 20
node scripts/feedback/cli.mjs register --id UUID --actor LOGIN --confirm
node scripts/feedback/cli.mjs register --batch --limit 20 --actor LOGIN --confirm
node scripts/feedback/cli.mjs reconcile --id UUID --actor LOGIN
```

로컬 Codex는 Owner가 요청한 대상과 확인된 승인만 처리한다. 새 POST 전에는 두 번의 bounded 목록 검사로 동일 ID가 없는지 확인한다. 기존 Issue 연결 또는 신규 POST 뒤에는 exact GET을 거치고, append-only SQLite intent와 receipt transaction을 사용한다. 연결·인증·결과 불확실 시 reason/state를 사용한다. 원격 응답이 유실되면 `reconcile`을 실행하여 조회로만 복구한다. 실행 전 확정한 worker/DB를 단일 writer로 사용한다.

2026-12-02 [Owner 결정](https://github.com/planner77/bm_webeditor/issues/7)의 `AUTH_POLICY=EXISTING_ONLY`를 적용한다. 등록 CLI는 `github.com`의 기존 `gh` 활성 인증원을 사용한다. 실행 환경에 기존 `GH_TOKEN` 또는 `GITHUB_TOKEN` 중 하나가 있으면 `gh`의 해당 인증을 사용한다. 두 환경 인증원이 동시에 활성화되거나 호스트가 다르면 차단한다. 인증원 토큰은 외부 출력 없이 로컬 프로세스 간 파이프에서 지문으로 변환해 버퍼를 비운다. 지문은 메모리에만 두고 각 API 요청 앞뒤로 일치시킨다.

쓰기 권한은 인증된 `GET /user`의 실제 actor와 OAuth `repo` 또는 `public_repo` 범위, 대상 repo의 admin/push/triage와 고정 ID, 공개/Issues 활성 상태, 실제 Actions 권한 조회 성공과 비활성을 모두 검증한다. 범위 또는 권한 증거가 불완전하면 쓰기를 차단한다. 어댑터는 고정 repo 조회 및 승인 처리당 한 번의 생성 요청만 허용한다. 기존 토큰의 권한 자체는 발급 설정에 따르며 증거 및 잔여 위험은 Work Packet에 기록한다. CLI에서 신규 전용 PAT 또는 private enrollment를 요구하지 않는다. [GitHub OAuth scopes](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/scopes-for-oauth-apps) · [GitHub CLI 인증 환경](https://cli.github.com/manual/gh_help_environment)

### 폐쇄망 전송

원본 PC와 연결 PC마다 별도 Ed25519 키를 생성하고 공개키를 신뢰 경로로 교환한다. 연결 PC의 등록 키와 큐는 한 쌍으로 운영한다. 같은 개인키나 다른 writer의 DB를 복제하면 단일 writer 보장이 성립하지 않는다. 키·전송 파일은 `.local/feedback/transfers/`의 0600 basename 파일을 사용한다.

```bash
node scripts/feedback/cli.mjs export --id UUID --key origin-private.pem --peer connected-public.pem --out transfer.json
node scripts/feedback/cli.mjs receive --file transfer.json --key connected-private.pem --peer origin-public.pem --out receipt.json --actor LOGIN --confirm
node scripts/feedback/cli.mjs import-receipt --file receipt.json --key origin-private.pem --peer connected-public.pem
```

원본 큐는 다른 등록을 차단하고 `TRANSFER_PENDING`을 표시한다. 연결 PC가 intent 저장 전에 연결 확인에 실패했다면 같은 파일을 명시적으로 다시 접수할 수 있다. intent 이후 불확실하면 그 PC에서 `reconcile`로 실제 GET을 확인한 뒤 같은 파일을 다시 접수하여 서명 receipt를 내보낸다. 잘못된 revision, 다른 대상/키, 미검증 JSON, 변조된 receipt는 수용하지 않는다. 응답 유실·DB 복원으로 기존 intent가 사라지는 이전 백업은 쓰기 용도로 바로 열지 말고 유지 관리자가 원격 marker와 인계 기록을 먼저 맞춘다.

I7-V09는 Owner가 승인한 총 건수·합성 내용·대상·정리 범위에서만 수행한다. 연결 PC에서 브라우저 승인 → dry-run/전송 → 실제 create 1회와 exact GET → local receipt/Chromium 링크 → 같은 UUID 처리 시 추가 POST 0을 확인한다. 원문·raw 인증 로그는 로컬 private에 보관한다. 최초 구현 시점에는 GitHub POST 통합 검사가 미승인이어서 NOT TESTED였다.

### I7-V09 실행 상태

[Issue #7 Owner 결정](https://github.com/planner77/bm_webeditor/issues/7)에 따라 공개 합성 Issue는 최대 1건을 등록하며 검증 성공 후 같은 Issue를 수동 종료할 수 있다. 쓰기에 앞서 현재 활성 `gh` 인증원과 필요한 실제 권한을 검산한다. 최초 UUID를 고정해 실제 UI와 기존 CLI로 처리하고 open/closed 조회에서 marker가 붙은 Issue 1건과 동일 UUID의 추가 POST 0건을 검산한다. 수동 종료 직전 번호·repo·marker·hash·공개 내용을 재검산하고 종료 후 exact GET에서 CLOSED를 확인한다.

2026-12-01 시도에서는 당시 요구한 전용 `GH_TOKEN` 및 `credential.json` 부재로 쓰기 전에 BLOCKED됐다. 당시 실제 등록은 0건이었다. 2026-12-02 Owner가 기존 인증만 사용하도록 변경했다. [Work Packet](../exec-plans/active/ISSUE_7.md#i7-v09-owner-승인-후-착수-확인-2026-12-01) · [I7-F01 차단 event](../ISSUE_7_FAILURE_ANALYSIS.md#i7-v09-전용-자격-증명-착수-차단).

2026-12-02 실제 제품 UI와 기존 `gh` 인증으로 I7-V09를 통과했다. [합성 Issue #29](https://github.com/planner77/bm_webeditor/issues/29)는 생성 1건, 동일 UUID 추가 생성 0건, 수동 종료 후 실제 GET CLOSED다. 원격 GET과 SQLite receipt, 브라우저 표시 및 scope 근거는 [Work Packet](../exec-plans/active/ISSUE_7.md#i7-v09-live-결과-및-최종-gate)에 연결한다.

<!-- bm-final:F06:2026-12-02 -->
## #7 OWNER_FINAL 수용 (2026-12-02)

[Issue #7 Owner 수용](https://github.com/planner77/bm_webeditor/issues/7)은 현재 구현된 EXISTING_ONLY 계약과 I7-V09 합성 LIVE 1건(정리 완료), 정형 처리, 원격 GET 검산 및 receipt/UI, 동일 UUID 재처리 무추가 POST, 최종 exact FULL 증거를 대상으로 한다. [구현 검증 커밋](https://github.com/planner77/bm_webeditor/commit/ec0c57afb82883545b49ab66bff9958a859b08b0) · [Codex 결과](https://github.com/planner77/bm_webeditor/issues/7#issuecomment-7337370845) · [Work Packet](../exec-plans/active/ISSUE_7.md#최종-owner_final-수용-및-종료-근거-2026-12-02). 기존 자격 증명 외 신규 전용 토큰 요구 없음; 실제 권한/인증원/대상·승인 경계 및 넓은 OAuth scope의 잔여 위험 유지. 최초 §1~5 계획 및 과거 전용 자격 증명 차단은 당시 기록이고 현재 계약은 §6과 최신 Owner 결정이 우선한다. 기존 검증 범위 이상의 제품/운영 수용은 아니다. #26 FortuneSheet 보안 FAIL/실행 BLOCKED, #27 Univer 라이선스 및 #28 CKEditor GPL 편입·실행 BLOCKED/OPEN 유지. F01~F12 canonical fixture, v1-rev1 51그룹/220단위/100점 및 anchor·분모·NATIVE 기준 불변. 실제 Windows Excel·OS IME·후보 제품 기능/조합·성능·점수 NOT TESTED; 합성 shell/계약 및 #29의 성공은 해당 실측의 PASS가 아니다. GHCR/운영 배포/제품 선정 N/A(미승인).
