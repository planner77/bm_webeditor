# #41 · 기존 전 버전 무손실 이전 도구 및 복귀 리허설

> **Owner FINAL · 2026-12-21 · V04·V05 · 4/4**
>
> 합성 DB 전수 대조, 강제 중단 후 재개, 일반 이전 시 링크 유지와 재해 복원 시 폐기, 쓰기 전후 격리 복귀를 검증했다. 2026-12-20 Owner FINAL은 이 범위에 한하며 이번 결정에서도 유지한다. 실데이터 전환은 #48에서 따로 수행했다.
>
> 기존 미검증 항목, #24 실측과 #26~28 후보 편입 조건을 유지한다. [통합 판정표](ISSUE_59.md#2026-12-21-인수-검토) · [검토 근거](../../../solo/tests/migration/v05.py)

[GitHub 원본](https://github.com/planner77/bm_webeditor/issues/41) · [상위 계획과 공통 실행 조건](ISSUE_37.md) · [설계](../../architecture/ADR-0037-document-model.md) · [이전 절차](../../architecture/SOLO_37_MIGRATION.md)

**LOCAL_VERIFIED · DOCUMENTATION_SYNC · OPEN** · HIGH · 설계 기준 b935feb171c3830940c2df2e7e2db62c6c43310a · 실제 착수 및 최종 SHA는 아래 실행 기록을 따른다. 선행 [#40](ISSUE_40.md).

읽기 전용 조사, 독립 백업, 새 복제본에만 이전, 전수 대조, 중단 재개, 롤백 절차를 구현한다. 실제 운영 DB 실행은 제외한다.

## 실행 범위

- 담당은 Solo 단일 작성자다. 실제 구현 경로는 `solo/migration`, `solo/tests/migration`, 공통 DDL helper와 검증 목록 및 사용자 문서다. 공통 파일 변경은 선행 결과를 병합한 뒤 한 명만 수행한다.
- REUSE_DECISION · #34 backup·restore, I33-F04 및 I34-B01 복구 절차.
- UI_POLICY_RESULT · 직접 화면 변경 없음. API 변화는 후속 소비자 검증에 연결한다.
- TEST_LIFECYCLE_REVIEW · 기존 회귀를 유지하고 [V04](../../architecture/SOLO_37_VALIDATION.md#v04) · [V05](../../architecture/SOLO_37_VALIDATION.md#v05)를 검증 목록에 등록한다. 비공개 전수 대조 기록과 정제된 건수·복귀 시간·검토 서명을 남긴다.

## 인수 조건

- [x] 현재·과거·휴지통 전 행의 키·저장값·본문 바이트와 관계·공유 지문이 일치한다. 원문 유지 건수와 이유를 별도로 보고한다.
- [x] 강제 종료·재실행·원본 변경·디스크 오류·고의 훼손에서 중복 0건과 잘못된 승인 0건을 확인한다.
- [x] 일반 이전의 링크 유지와 재해 복구의 전체 폐기, 신규 JSON 쓰기 전후의 서로 다른 복귀 절차를 실증한다.
- [x] 검사·실패·재검사·미실행 및 사용자 안내를 실제 결과로 갱신한다.

LOCAL_ONLY / SINGLE 시작. 구현·검증 시 환경과 source, 범위별 명령 및 횟수·시간·근거·위임 여부를 이 파일에 기록한다. 실행 전에는 미측정이다. [실패 원장 연결](../../REGRESSION_INDEX.md)과 #37의 별도 승인 조건을 유지한다.


## 2026-12-20 · 상세 설계 인계

**PLAN / REUSE_REVIEW / DRAFT_NOT_VERIFIED · OPEN**. 분석 기준 [96375380](https://github.com/planner77/bm_webeditor/commit/96375380b034bbcef24adff912d9786dbb76d379). [상세 설계](../../architecture/SOLO_41_MIGRATION_TOOL.md) · [실패/미검증 원장](../../ISSUE_41_FAILURE_ANALYSIS.md) · [사용자 가이드](../../../solo/OPERATIONS.md). 원래 AC 및 범위를 유지한다. #38/#39 CLOSED, #40 AC4/4와 GHCR 게시 완료/운영 전환·종료 보류. 이행에 필요한 저장 계약의 검증은 완료되었으므로 #40 CLOSED를 기다리지 않고 #41 격리 구현을 준비한다. #40/48/24/26~28 상태와 승인 조건은 변경하지 않는다.

### 41-P0 · 선행 조건, 소유권 및 환경
- [AGENTS](../../../AGENTS.md) §4/5.1/6, [DESIGN](../../../DESIGN.md) §7.1, [모델 권장](../../AGENT_MODELS.md), [#36](ISSUE_36.md), [Codex 설정](../../../.codex/config.toml), [QA 역할](../../../.codex/agents/bm_qa.toml) 확인. #36 TOML/config/read는 PASS, bwrap 제약으로 실제 role invocation NOT TESTED. 로컬 Codex에서 current model list/config read/trust 및 현재 Astra 6.3 medium, enabled=true, concurrent=2, max_depth=1, bm_qa 실제 역할 호출·read-only·반환 테스트를 합성 입력으로 먼저 실행한다. 실제 모델/effort와 동작을 기록하고 #36에 증거를 연결한다. 없거나 실패하면 독립 QA gate BLOCKED(구현 완료/MAIN_PUSHED/종료 불가; 분석/원인 진단만 가능). #36 자체 종료는 Owner 별도 수용. #40의 QA 검증 실적은 #41 독립 검토를 대체하지 않는다.
- workflow_mode=LOCAL_ONLY 구현, 이번 문서 분석 SINGLE/위임 0; 실제 구현은 SINGLE 분석 및 Manager 단일 writer, 이후 HIGH 데이터·복구·공유 보안에 필수 bm_qa 독립 read-only 1명(필요성이 별도로 입증될 때만 전문 보안 역할 추가, 최대 2 동시/깊이 1). QA에 AC/정제 fixture/소스/실행 receipt만 전달; 원격 쓰기/재위임 금지. 실제 호출 수·효과/모델·effort, 배치 수·실행 시간·검사량·토큰을 기록(현재 UNKNOWN). 리뷰 후 수정은 Manager만, 영향 재검증 및 QA 재확인.
- 소유 범위: solo/migration, solo/tests/migration(기존 예정 경로 tests/migration을 Solo registry에 맞게 구체화), solo/schema.mjs DDL 공통 helper/중간 phase 검증, 필요시 solo/verify.mjs·check-docker.py·Docker 입력 allowlist, solo/README.md·OPERATIONS.md 및 관련 docs. server/store/backup의 기존 동작 보존; 변경 필요시 이유/영향 V03 확대, #42~49 선점 금지. UI 직접 변경 N/A(DESIGN UX 기준 유지); 합성 후보의 5폭/기존 사용자 flow 재검증은 필수.
- Linux x64 WSL2, Node 24, pinned npm lock 및 Python sqlite3/jsonschema, Chromium 설치 경로, Docker Compose/네트워크 차단 격리, 별도 UID/볼륨, 임시 합성 DB/경로. v0 exact source 014dbbeb 및 0.1.0 digest(운영 환경 접속 금지), v1 0.2.0 c13406c exact 및 작업본. 소스/lock/fixture/tool/image/환경 지문 기록. 운영 .env와 백업은 접근하지 않는다.

### 41-P1 · REUSE_DECISION / TEST_LIFECYCLE_REVIEW
- v0 store/backup의 실제 세 테이블/원래 복구 링크 삭제 정책, #40 schema.mjs exact DDL 및 active 검증, backup.mjs의 read-only·private stage·no overwrite, protocol.mjs positive/valid, #39 codec/M1/M2/R1과 #38 model 독립 oracle 및 V03 테스트를 재사용한다. #40 validator를 v0/partial에 직접 적용할 수 없어 phase-specific helper를 분리하되 일반 gate 완화하지 않는다.
- #38 I38-F01~03/B01~04(독립 schema/오프라인/Chromium), #39 I39-B01/F01~02(원문/손실), #40 I40-F01~05/N02(태그·restore 공개·receipt 변조·hot journal·잠금·공급망/전환 보류), I33-F04/I34-B01 복구를 참조한다. 기존 테스트와 fixture를 삭제/skip하지 않는다. D1 fixture는 고정 v0 schema와 v0 API로 독립 생성하는 두 방식 사용; 손상 fixture는 직접 SQL/BLOB 변조(검사기와 독립). M1 BOM/CRLF/LF/개행/빈 본문/결합자/이모지, M2 HTML/각주/링크/표/지원 밖 구문 포함. S1 최대 길이와 다배치, R1 쓰기 후 복귀용. 예외 v0 저장된 tag overflow 실제 재현 포함.
- 비교 앱/공통 fixture/lock 비영향은 검증 후 N/A로 기록; 공통 경계 영향 또는 UNKNOWN이면 해당 FULL 실행. Solo HIGH는 최종 전체 suite 및 격리 Docker/오프라인/공급망·독립 QA, 정확 source/lock/env 확인. 이전 PASS는 baseline일 뿐 새 gate PASS가 아니다.

### 41-P2 · V04/V05 실행 매트릭스

설계 당시 모든 행은 NOT TESTED. AC1~4는 Issue 원본의 4개 항목 순서이며 AC4는 전항 근거/문서/독립 검토 포함. 신규 예정 파일 `solo/tests/migration/v04.test.mjs`, `v05.test.mjs`, `worker.mjs`, `oracle.py`, `fixtures/`를 실제 경로 확정 후 registry 및 원장에 연결한다.

| ID / AC | 시나리오·실행 | 기대값 / 필수 증거 |
|---|---|---|
| V04-01 / 1 | exact v0 DDL, empty DB, UTF-8 schema, 정상 D1 부모/자식/휴지통/과거 rev 및 현재/만료 링크 | source SHA/sidecar 불변, counts 및 typed manifest 동일, empty 0/0; 독립 backup 복구 검증 |
| V04-02 / 1 | M1/M2·S1 보존, 500000 UTF-16 경계와 BOM/CRLF/combining/한글/VI/emoji, v0 tag 정리 후 초과 | 모든 기존 키·열·바이트·hash·시각 100% 일치, markdown content N=versions, rich/receipt/new rev 0, 분류 사유·건수; overflow는 source 유지/BLOCKED |
| V04-03 / 1,2 | NULL rev/ID, FK/고아, cycle, trashed parent, latest 누락/초과/간격, link NULL/rev/hash/type, invalid UTF-8/NUL/UTF-16/unsafe integer/추가 trigger·schema drift | 각 독립 음성 fixture 거부 및 wrong approval/원본 쓰기 0; 원인 code 및 raw 비공개 기록 |
| V04-04 / 1,2 | 100건/8MiB 경계·다배치, before/after commit child SIGKILL, cursor/key mismatch 및 prefix 훼손 | atomic batch row+cursor, 재개와 uninterrupted logical manifest 동일, 중복/유실 0, 실제 종료코드와 복귀 elapsed |
| V04-05 / 2 | 동일 작업 2회, 기존 행 동일/변조, extra key/receipt, cursor ahead/behind, marker/source/tool manifest 변경 | 신규 행 0, silent skip/replace 0, mismatch는 중단; 정상 completed 재개 no-op |
| V04-06 / 1,2 | 독립 oracle에 1바이트 본문·제목/태그/시각/parent/trashed/rev/link hash/expiry/대상·content hash·누락/추가·type/NULL 변조 | 각각 false PASS 0; oracle 결과 행별 정제 요약과 직접 기대값 |
| V04-07 / 1,3 | copying/verified/partial/v0/미지원 세대에 v1 server startup; disposable active clone 준비 및 read-only 비교·v1 ready/list/history/version/download | non-active 기동 실패, stage/원본 불변, active copy만 정상; read-only 경로 쓰기 거부; 합성 공개 old rev/expired/trashed 확인 |
| V05-01 / 2 | 원본/백업/source inode 변경, tool/lock/schema drift, 동시 job lock, 외부 writer, hot v0 journal/WAL 및 symlink/hardlink·same path·target exists | 작업 중단, 원본 및 기존 대상 byte/sidecar 불변, 활성화 0; 잠금 정책·실제 child contention |
| V05-02 / 2 | 실제 좁은 tmpfs/SQLite FULL, ENOSPC, EACCES, fsync/link 실패, backup/prepare/verified 전후 kill·대상 경쟁 | 기존 대상 보존·미완성 unpublished, 오염 경로 거부, 재실행 안전; 실제 disk full와 합성 주입 구분 |
| V05-03 / 3 | normal clone과 재해 restore의 분리: 고정 past rev 및 expiry 경계, 공유 키 회수/재발급, 독립 visitor read | normal 링크 행/해시/기한 그대로 및 과거 본문, disaster 0 links/old key 404; revoked link 부활 0 |
| V05-04 / 3 | 신규 쓰기 전 candidate stop, 동결 v0 clone + 정확 0.1.0 재기동, 두 writer 차단; version 없는 쓰기 비교 | v0 원래 전수 manifest 및 정상 읽기, 신규 변경 0; 시간·용량·복귀 조건 증적 |
| V05-05 / 3 | 첫 rich write + 영수증, 이동/휴지통/회수 이벤트 후 중단·양쪽 독립 snapshot; v1 호환 build로 안전한 복귀 | 전수 JSON payload/원문/receipt replay/metadata 보존, 취소 링크 부활 0, v0 downgrade 거부; 호환 build 미확보 BLOCKED 및 최초 운영 쓰기 금지 |
| V05-06 / 4 | exact final source 전체 Solo V01~V05, 기존 regression, browser, docs + offline/egress/lock/security/license/SBOM/Grype + Docker 실제 두 세대 합성 볼륨 대조 | 기존 104건 baseline 유지 및 실제 신규 count/exit, SHA 파일 검증, image/volume/network/UID/clean-up 근거; 영향 공통 FULL 필요시 수행 |
| V05-07 / 4 | 독립 QA read-only AC/negative oracle/복귀 증거/승인 경계 검토, correction+재검증, #36 실제 호출 receipt | 차단 지적 0, 미실행 분리, QA 실제 역할/서명/검토 시간 및 증거 참조 |

### 41-P3 · 로컬 실행 순서와 증거
1. 최신 main fetch/dirty 상태/remote gate, #36 role smoke 및 선행 #38~40 evidence. 동결 source fixture를 합성 환경에서 만들고 독립 기대값 고정. baseline 기존 suite를 실제 실행; 증거 불충분 시 조사.
2. QUICK: 구현 단계마다 새 migration unit/case/negative tests와 기존 V03 직접 영향. 예정 명령 `cd solo; node --test tests/migration/v04.test.mjs tests/migration/v05.test.mjs` (실제 파일 생성 후), `python3 tests/migration/oracle.py ...` (CLI 구현 후). crash는 별도 프로세스로 실제 SIGKILL, 재개 후 독립 비교, raw 출력 제한.
3. VERIFY/FULL(Solo 전체 HIGH): `cd solo; npm ci --ignore-scripts --no-audit --no-fund`(캐시 준비가 필요할 때만, 기존 승인 네트워크/lock); `node verify.mjs --check-schema`; `python3 check-docker.py --run`. registry와 입력 hash에 신규 migration/fixture 하위 폴더·테스트 추가, old v0 exact source/image와 새 이미지 격리 smoke/Docker mount·read-only/space-failure 검사, 오프라인 실제 차단 및 audit 전체/omit dev, SBOM/Grype 대조. 제공용 runtime 변경 시 Docker allowlist/파일 지문 검사 확장. 실제 docs.integrity 명령은 root registry에서 확인 후 실행. 명령별 횟수/exit/cases/elapsed/env/source/fixture/lock hash, raw vs summary bytes, 실패 ID 및 재검사 기록.
4. QA 검토 후 수정하면 관련 및 최종 exact 검사 다시 실행. 생산 경로 접속/운영 .env 읽기 금지. 테스트 프로젝트별 개별 정리, down -v/prune 운영 금지. 실제 Windows Excel/IME·LLM 및 운영 DB NOT TESTED 범위 유지.
5. AC에 증거 매핑, 실제 구현한 CLI와 에러/백업/복귀 예제·사용자 문서 갱신, 실패 원장 append, 회귀 인덱스 갱신, 최종 정제 검증 보고와 Owner 판단점 표시. #48 V12/V13 및 Owner 별도 전환/GHCR/종료 승인 전 실제 운영 변경 금지.
6. 현재 문서 반영만 Owner 승인. 로컬 구현 반영은 실제 remote admin/push, 보호·rulesets·적용 rules·Actions enabled=false/runs=0 및 exact SHA 재확인, 정상 FF만. 허용 정책 미확인 또는 테스트/QA BLOCKED 시 push/close 중단. #40 보류, 기존 digest 유지, #41 Owner FINAL 대기. 이번 문서 검사는 아래 정제 기록에 한정한다.


### Codex 실행 프롬프트

> planner77/bm_webeditor #41을 대상으로 최신 main을 fetch하고 이 Work Packet, AGENTS.md, DESIGN.md, .codex/config.toml 및 역할 TOML, ADR-0037/0034, SOLO_37_MIGRATION/VALIDATION, SOLO_40_PERSISTENCE, SOLO_41_MIGRATION_TOOL, #38~40 Work Packet·실패 원장/코드 및 #36 상태를 대조하라. 먼저 SINGLE로 AC·scope·위험·reuse·영향을 분석하고 최신 #40의 운영 전환·종료 보류 상태를 확인하라. #36 실제 모델/role invocation과 read-only bm_qa 역할을 사용자의 로컬 Codex에서 합성 smoke로 검증하고 증거를 남겨라. 실제 역할 호출 불가/필수 독립 검토 미확보 시 BLOCKED로 중단하고 원인을 보고하라.
>
> clean v0 합성 백업에만 inspect/prepare/migrate/resume/verify/rehearsal 도구를 구현하라. 정확 v0 schema, raw byte/type/NULL/PK/FK/관계/링크 전수 보존, 원본 불변, 기존 v1 DDL·active gate 유지, private stage·atomic batch checkpoint·독립 oracle·no overwrite·재실행 중복 0·실제 kill/lock/space 오류를 검증하라. v0 비호환 태그·손상/원본 drift는 자동 수정하지 말고 BLOCKED. 기존 모든 rev는 markdown으로 유지하며 JSON 일괄 변환 금지. copying/verified stage 기동 거부, 격리 disposable active 후보만 검증. 일반 이전 링크 유지와 재해 복원 링크 폐기, 신규 쓰기 이전/이후 복귀를 구분하고 신규 JSON 및 공유 회수·receipt 보존을 실증하라. 실제 운영 DB/.env/볼륨/0.1.0 digest를 변경하거나 0.2.0/latest를 기존 DB에 연결하지 말라.
>
> V04-01~07, V05-01~07 및 전체 Solo V01~V05·독립 schema/Chromium/Docker/offline/supply-chain 검증을 exact source에서 실행하라. 신규 fixture와 테스트를 registry/hash/필요 Docker allowlist에 연결하며 비교 앱 영향 시 FULL로 확대하라. Manager 단일 writer, 분석 이후 필수 독립 read-only QA를 1명 확보하여 correction·재검증 후 차단 사유 0인지 확인하라. 실제 Windows #24, #26~28 Gate와 #48 운영 전환/쓰기 허용, #40 종료 보류를 유지하라. 기존 검사를 skip/delete하지 말고 미실행을 PASS로 표시하지 말라.
>
> 사용자 README/OPERATIONS 실제 명령과 안전한 절차, Work Packet, Issue AC, append-only 실패 원장, Regression Index, ADR/검증 연결 및 repo docs.integrity를 갱신하라. 실제 권한/설정(기존 승인 인증, main 비보호, rulesets/적용 규칙 0, Actions disabled·runs 0), latest main 및 최종 검증 source를 재확인하여 모든 해당 gate 충족 시 일반 FF main 반영 및 원격 내용/SHA 검증. 예외나 gate 실패 시 BLOCKED로 남겨라. 문서 전용 예외 승인을 구현에 재사용하지 말라. 원격 CI/PR/force/새 credential/자동 게시/운영 전환/자동 종료 금지. #41 OPEN/Owner FINAL 대기, #40 OPEN 유지. 작업 폴더는 해당 작업 소유의 임시 자원만 안전하게 정리하고 검증 결과·미해결·다음 결정점을 보고하라.

### 문서 전용 검증 및 승인 기록
- GitHub 연결에서 기준 main exact SHA, main 비보호, rulesets 0, admin/push true, Actions runs 0, #41 OPEN 및 기존 본문 불변을 확인했다. Actions 활성 설정 및 적용 rules 직접 조회는 HTTP 400 제한. Owner가 #40 최신 로컬 비활성 확인 기록을 근거로 이번 문서만 일반 FF 반영 승인했다. 후속 로컬 구현 검증 및 원격 gate 예외가 아니다.
- 변경 10개 Markdown의 상대 파일 링크 457개를 기준 tree + 신규 경로와 대조해 누락 0(앵커/전체 docs.integrity 미실행). 기존 원래 AC 4개 미체크 유지. V04/V05 14개 그룹 및 원장/회귀 연결, 기존 digest와 운영 금지 상태 유지. 제품 코드·테스트·lock·DB·Docker 이미지 변경 없음. 전체 제품 검사, #41 QA 및 실제 CLI는 NOT TESTED. 검사 시간·토큰 실측 UNKNOWN.

## 구현 착수 · 2026-12-20

기준 main 0b26236cd5d070fa417279658cc67151cb763f10. Owner 요청으로 로컬 구현·검증, 모든 gate 충족 시 일반 FF 및 #41 본문 갱신까지 진행한다. #40의 GitHub 본문에는 설계 시점 미실행 문구가 남아 있다. main 9637538의 릴리스 기록, c13406c 소스와 로컬 보유 이미지 digest로 선행 결과를 대조했다. #40·41 OPEN, #38·39 CLOSED. 전환·게시·종료 제외.

LOCAL_ONLY / SINGLE 분석 후 MULTI. HIGH 데이터 무결성에 독립 QA 필수. Manager만 작성한다. P0에서 Codex 0.179.0의 기본 홈은 프로젝트 미신뢰였다. 별도 임시 홈에 해당 복제본만 trusted로 지정하고 config/read와 model/list로 Astra 6.3 medium, enabled, 2/1, 7개 역할의 모델을 확인했다. #36의 bm_qa TOML 지침과 같은 이름·모델·강도를 지정해 실제 spawn_agent(gpt-6.2-sol medium) 1회, 합성 rev 1,3에서 누락 2 검출, 읽기 전용 변경 0건. 후속 검토는 동일 검토자에게 맡긴다. Manager 실행 세션의 실제 모델 강도와 토큰은 별도 노출되지 않아 UNKNOWN. 설정값과 실측을 구분한다.

P1의 재사용·회귀 검토를 적용한다. Linux의 파일 잠금과 SQLite backup API를 위해 이관 CLI는 Python 표준 라이브러리, 독립 대조는 Node 24 내장 SQLite·crypto로 분리한다. DDL·일반 validator·분류는 Solo 코드 재사용. 합성 입력과 독립 판정, 실기동은 tests/migration에서 관리한다. 운영 이미지에 도구는 포함하지 않는다. UI_POLICY_RESULT N/A, 공통 앱 영향 없음. 기존 verify.mjs --check-schema 기준 104건 통과(35.314초, exit 0).

## 2026-12-20 격리 구현 및 검증 결과

### 범위와 고정 입력

- 기준 main `0b26236cd5d070fa417279658cc67151cb763f10`. 구현 `a80d4d8021e4292ec38bb9e3ee9b065062931030`, 1차 수정 `06514549267619d254b607094f448b8ccadb8d93`, 최종 실행 코드 [89d0086](https://github.com/planner77/bm_webeditor/commit/89d0086cc90448a0243c1dc35da824eced9368b6). 이후 문서만 동기화했다. [명령](../../../solo/OPERATIONS.md) · [실패와 재검사](../../ISSUE_41_FAILURE_ANALYSIS.md).
- 검증 입력 SHA-256 `bb70a757103137088da611127c805190822bb367acd401a22032cb39db2a2b32`, Solo lock `6504fdae458a4b5ec7cf63fc3bcb1b54550d40ab83826de45e0ddacdb0828383`. Git tree solo/tests `2ed57e75b41f0703115aef8014ac9c4fdcaa0d75`, tests/migration `e222b9f0eea89c187faa254c8990bb1eb4b39e2a`. 실제 v0 store는 Git 014dbbeb39188705e3a839318c0a8a945a6ceb79에서 추출하고 SHA-256을 검사했다. 검증 시 원격 접근 없이 고정 DDL과 API 양쪽에서 합성 자료를 만들었다.
- Ubuntu 24.04.4 WSL2 6.6.87.2 x86_64, UID/GID 1000, Node 24.22.3(SQLite 3.54.1), npm 11.19.1, Python 3.12.11(SQLite 3.50.4), jsonschema 4.26.0, PyYAML 6.0.5, Playwright 1.66.1, Chrome for Testing 153.0.8010.12, Docker 29.8.0, Compose 5.5.1. 합성 fixture·로컬 mock만 사용했다. 사용자 경로, DB·작업 기록 원문, 링크·해시, 원시 로그는 비공개 보관한다.
- REUSE_DECISION · 공통 schema DDL과 active validator, #39 분류기, #34·40 재해 복원 경로를 유지했다. v0 전수 검증은 원본 타입·바이트를 독립적으로 읽어야 하므로 별도 Node 비교기로 구성했다. Python 이관 코드는 원문을 BLOB으로 읽고 JSON을 저장하지 않는다. TEST_LIFECYCLE_REVIEW · 기존 104건 삭제·skip 없음. 신규 검사 파일과 도구는 [Solo registry](../../../solo/verify.mjs) 지문에 포함했다. 런타임 파일 15개 외 CLI·테스트·데이터는 이미지에서 제외했다.

### AC별 판정

| 검증 | 실제 관측 |
|---|---|
| AC1 V04-01/02 | 빈 v0와 D1을 비교했다. D1 문서 3, 현재 3, 과거 1, 휴지통 문서 1, 유효 링크 1, 만료 링크 1. 원문 4/4, 최초 배치 4개, 재개 0개. 별도 M1/M2·S1 세트는 12/12 보존, 경고 없음 7, REFERENCE 1, HTML 1, FOOTNOTE 2, ROUND_TRIP 1. 500,000 UTF-16 경계와 1,000,000바이트 본문, BOM·개행·결합자·한글·베트남어·이모지 일치. 정리 후 초과한 실제 v0 태그 차단. |
| AC1/2 V04-03/06 | NULL·고아·순환·상위 휴지통·잘못된 최신 번호·간격·링크·타입·인코딩·한도·트리거 등 개별 입력 거부. 독립 비교기에 18개 변조를 직접 주입해 본문 1바이트·제목·태그·시각·관계·링크·content·커서·receipt·누락·추가를 모두 검출했다. 정상 대조의 차이와 잘못된 승인은 각각 0건. |
| AC2 V04-04/05 | 104행을 100+4로 처리하고 8MiB 정확 경계를 별도로 검사했다. 커밋 직전·직후 worker SIGKILL(자식 -9) 후 남은 행 0/100, 재개 104/4. 연속 실행과 동일한 논리 행, 중복·유실 0. prefix·cursor·세대·도구 변경, 이례 행과 영수증 차단. |
| AC1/3 V04-07 | v0, copying 부분·완료, verified, 미래 세대에서 일반 서버 생성 거부. 읽기 전용 연결 쓰기 거부. check를 통과한 별도 후보로 ready/list/history/version, 실제 Chromium 원문 다운로드와 독립 방문자 과거 rev 조회, 미인증 소유자 접근·만료/없는 키 거부 확인. |
| AC2 V05-01/02 | 원본·백업·stage 교체와 외부 writer, 잠금 충돌, hot journal/WAL, alias·대상 경쟁, marker·증거 변경을 차단했다. 실제 24MiB tmpfs에서 ENOSPC 및 SQLite FULL 두 단계와 252개 재개, 공개 직전 실제 EACCES, 인위적 fsync·link·unlink 오류와 SIGKILL을 구분했다. 완성 기록 없는 출력과 일부만 남은 복귀 세트는 --check가 거절했다. |
| AC3 V05-03 | 정상 과거 rev 유지, 만료 직전/정각 경계 확인. 재해 복원은 공유 0개, 구 키 404, 새 키 발급과 회수 확인. 기존 v1 백업 회귀도 재실행했다. |
| AC3 V05-04/05 | 쓰기 잠금 중 복귀 및 공유만 변경한 후보의 v0 복귀를 거부했다. 쓰기 전 v0 사본과 신규 쓰기 후 v1 사본을 각각 정확한 이미지로 열었다. R1에서 #46 자산 참조 3개만 제외한 rich 저장, 이동·휴지통·복구·회수·재발급 후 총 6개 버전과 receipt 1개를 비교했다. 원래 키와 휴지통 폐기 키 404, 정상 키 유지, 동일 요청을 최초 rev로 재생했다. v0 프로그램을 부르기 전에 세대 검사를 적용했다. |
| AC4 V05-06/07 | 아래 전체 검사·공급망 및 독립 검토를 적용했다. 운영 데이터 이전, 게시, 배포, 종료는 포함하지 않는다. |

### 검증 실행 기록

모두 solo/에서 실행했다. 설계의 예정 파일명을 [v04.py](../../../solo/tests/migration/v04.py), [v05.py](../../../solo/tests/migration/v05.py), [worker.py](../../../solo/tests/migration/worker.py), [fixture.py](../../../solo/tests/migration/fixture.py), [oracle.mjs](../../../solo/migration/oracle.mjs)로 확정했다. 최초 단계와 정정은 원장에 남겼다. 별도 표기 없는 표의 명령은 각 1회 exit 0이다. 경과는 초, 크기는 stdout/stderr 원문과 JSON 요약 바이트다. 별도 SBOM 등 파일 크기는 제외한다.

| 기준 및 명령 | 시간 | 원문 → 요약 |
|---|---:|---:|
| 0b26236 · node verify.mjs --check-schema, 기존 104건 | 35.314 | 9779 → 1053 |
| a80d4d8 구현 중 · python3 tests/migration/v04.py 7건 | 46.982 | 613 → 187 |
| a80d4d8 · python3 tests/migration/browser_check.py 1건 | 5.501 | 151 → 196 |
| a80d4d8 · python3 tests/migration/images.py (기존 0.2.0 이미지 ID) | 10.354 | 95 → 363 |
| 0651454 구현 중 · V05 직접 재검사 3건 I41-F03 | 16.081 | 317 → 284 |
| 0651454 구현 중 · v05.py V05.test_04_before V05.test_05_after V05.test_02_io | 15.187 | 961 → 248 |
| 0651454 · 위 3건과 V05.test_02_kill_after_link_has_no_receipt | 18.448 | 459 → 294 |
| 0651454 · unshare -Urn 오프라인 설치·빌드 | 3.074 | 191 → 276 |
| 0651454 · node verify.mjs --check-schema, 기존 104 + 신규 18건 | 116.716 | 11861 → 1084 |
| 0651454 · npm audit 전체/운영, SBOM·고지 확인 | 1.717 | 469 → 317 |
| 0651454 · python3 check-docker.py --run | 44.943 | 8622 → 748 |
| 0651454 · Syft, Grype 및 대조 | 22.303 | 348 → 270 |
| tree d6256dfb · v05.py V05.test_02_incomplete_return V05.test_02_kill_after_link_has_no_receipt V05.test_04_before V05.test_05_after | 20.253 | 430 → 309 |
| tree d6256dfb · python3 tests/migration/images.py (로컬 이미지 ID) | 7.282 | 95 → 362 |
| 89d0086 · 위 v05.py 4개 검사 반복 | 16.491 | 429 → 309 |
| 89d0086 · 운영 안내 명령 11회, 쓰기·재생 및 12행 대조 | 9.576 | 4941 → 1387 |
| 89d0086 · unshare -Urn 오프라인 설치·빌드 | 2.533 | 190 → 282 |
| 89d0086 · node verify.mjs --check-schema, 104 + 19건 | 134.387 | 11939 → 1084 |
| 89d0086 독립 clone · node verify.mjs --check-schema, 104 + 19건 | 138.177 | 11939 → 1084 |
| 89d0086 · npm 감사·SBOM·고지 대조 | 2.034 | 475 → 323 |
| 89d0086 · python3 check-docker.py --run | 45.025 | 7224 → 748 |
| 89d0086 · Syft CycloneDX 및 Grype 재대조 | 10.753 | 354 → 276 |

두 최종 실행의 세부 명령은 아래와 같다. 각 exit 0, skip·취소 0건이다. 별도 복제본은 동일 지문으로 기존 브라우저 서버가 종료된 뒤 해당 포트를 사용했다.

| 명령 및 건수 | 첫 실행 ms | 독립 복제 ms |
|---|---:|---:|
| node --test tests/model/v01.test.mjs · 41 | 684 | 805 |
| python3 tests/model/check-schema.py · 정상 3, 거부 30 | 345 | 375 |
| npm ci --offline --ignore-scripts --no-fund --no-audit · 106 | 1467 | 1343 |
| npm ls --all --offline | 551 | 542 |
| node --test tests/codec/v02.test.mjs · 29 | 584 | 595 |
| npm run build | 383 | 392 |
| node --test test.mjs · 8 | 1322 | 1459 |
| node --test tests/persistence/v03.test.mjs · 26 | 13968 | 15553 |
| python3 tests/migration/v04.py · 7 | 42558 | 45878 |
| python3 tests/migration/v05.py · 11 | 55402 | 53467 |
| python3 tests/migration/browser_check.py · 1 | 4691 | 4470 |
| python3 browser.py · 5폭, 원문 9건, 재로그인·초안·키보드 | 11350 | 12048 |
| python3 check-docker.py · 정적 입력 검사 | 104 | 120 |

- PASS V05-04 isolated 0.1.0 1.921 24576 (초, 별도 사본 바이트)

- PASS V05-05 isolated 0.2.0, receipt replay 2.355 122880 (초, 별도 사본 바이트)

- Docker linux/amd64 로컬 image ID `sha256:b0b57eaaeeb93ab133508b91f37060d606a9e107588c26ae5a5f3aa59543f353`. 검증 런타임 15개 SHA-256 일치, read-only root, UID 1000, cap-drop ALL, 네트워크 none 검사와 격리 임시 Compose 4회 healthy, 4KiB 공간 실패 및 복원. 별도 합성 bind 경로에만 CLI 반환본을 복사해 0.1.0 `sha256:9e89c43222dfd5b99cd02b9207bc14662588a9c9893451e2bcfd1717761fd1e3`, 0.2.0 `sha256:8bea4af95c1f8881c6862ff5aa3cd3ede258e24e28e08d46bfea64beae4aee9e`의 저장 모듈을 실행했다. V05-04/05 시간은 합성 복제·검사·이미지 실행 구간이다. 운영 RTO 및 디스크 최대치로 해석하지 않는다.
- unshare -Urn에서 외부 연결 ENETUNREACH, 위 offline ci·ls와 build를 확인했다. npm audit --json 및 --omit=dev 탐지 0건, npm sbom --sbom-format cyclonedx --offline 대조 106개(MIT 105, ISC 1), 런타임 고지 105개. syft docker:이미지ID -o cyclonedx-json 및 grype sbom:파일 -o json을 사용했다. Syft 1.58.0, Grype 0.124.0 DB v6.1.11(2026-12-20T06:18:31Z), Node 24.24.0과 Alpine 3.25.1, APK 4개 일치, 매칭 0건.
- npm-sbom SHA-256 `a72f08da1a385a02550122af995e21125c6f72b55f6c1fef8434362ea40a4019`
- image-sbom2 SHA-256 `230c47af969ed05ae16bb12456b8c71ecad0dd00e6730fe17ca82b61a55ffeba`

### 독립 검토와 종료 경계

- V05-07 · bm_qa 독립 읽기 전용 검토 서명(2026-12-20 KST, 89d0086). gpt-6.2-sol medium 1명, 최초 smoke 1회 후 검토 3회와 문서 정정 확인 1회. 첫 검토는 공개 후 오류와 경합·회수 증거, 두 번째는 강제 종료 후 묶음별 완료 판정과 정확한 산출물 기동, 세 번째는 코드와 전수 대조, 결과·문서를 검토했다. AC1~3 차단 0, AC4 종료값 표 지적 1건을 정정했다. 기동 전 검사와 세대별 증거를 보강한 뒤 직접 검증과 전체 검증을 반복했다. QA의 테스트 실행·변경·재위임은 0건이다. Manager가 모든 구현·실행을 담당했다. 검토별 정밀 경과와 토큰은 호출 도구 미제공으로 UNKNOWN이다.
- I41-F07 추가 실측 · D1 신규 작업에서 후보 생성 후 동일 대상 재시도, 완료 기록 이동 후 검사, 기록 복구 후 후보 링크 삭제와 검사를 차례로 실행했다. Python 보조 검사 3/3 exit 0, 2.158초(45 → 267바이트). 기존 대상 4, 기록 누락 4, 지문 불일치 3. 운영 가이드에서 해당 행을 구분했다.
- DOCUMENTATION_SYNC · 루트 및 Solo README, OPERATIONS, ADR-0037, SOLO_37_MIGRATION/VALIDATION, SOLO_41_MIGRATION_TOOL, #36/37/41 기록, #41 원장과 회귀 인덱스를 동기화했다. AGENTS/DESIGN은 정책 변경이 없어 N/A. 비교 앱 FULL은 공통 모델·UI·후보·평가 fixture·lock 변경이 없어 N/A. 임시 Docker 프로젝트의 컨테이너·네트워크·볼륨 잔여 0, 이번 검사 소유의 임시 이미지 태그 2개만 정리했다.
- 실행 승인 경계 · 일반 FF와 Issue 본문 기록까지만 허용한다. 실제 권한·보호·rulesets·적용 규칙·Actions 설정과 실행 건수, 전후 정확 SHA는 Issue에 기록한다. 문서 예외 재사용 없음. #41·#40 OPEN, #48 통합·전환/쓰기 승인 별도. 기존 운영 0.1.0 고정 유지. GHCR NOT PUBLISHED, NOT DEPLOYED. 실제 운영 DB·설정·볼륨, 사내 LLM, Windows Excel/IME는 미실행. #24 및 #26~28 조건을 유지한다.
- 최종 서명 · bm_qa, 2026-12-20 KST, 89d0086, 읽기 전용 독립 검토. 종료값 안내 정정과 서명 반영을 재확인했다. **AC1~4 잔여 차단 0건**. 총 1명, 호출 5회(합성 1회 포함), 중복 구현 0건. 마지막 검토는 21시 29분~31분 KST 사이에 결과와 정정 사항을 확인했다.
- docs.integrity · 저장소 checkDocumentation과 git diff --check, 실행 코드 동일성 및 원장 ID 대조 exit 0, 0.177초(250 → 218바이트). 상대 링크 1,463개, 기존 회귀 매핑 82개, #5 이력 7개, 제외 경로 4개 및 I41 ID 11개. 최종 문서 commit도 동일 절차로 재검사한다.
- I41-B02 후속 · 0b26236 최신 main에서 gh api로 actor·admin/push, 비보호와 classic 보호 없음, 상속 포함 rulesets 0, 적용 규칙 0, Actions enabled=false와 runs 0, #40/41 OPEN 직접 확인. exit 0, 6.106초. 전환이나 수동 종료는 Owner 승인 대기다.
