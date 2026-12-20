# #40 · 버전별 원본 저장과 동시 편집·복원 API

[GitHub 원본](https://github.com/planner77/bm_webeditor/issues/40) · [상위 계획](ISSUE_37.md) · [상세 설계/API/DDL](../../architecture/SOLO_40_PERSISTENCE.md) · [이전](../../architecture/SOLO_37_MIGRATION.md) · [V03](../../architecture/SOLO_37_VALIDATION.md#v03) · [원장](../../ISSUE_40_FAILURE_ANALYSIS.md)

**PLAN / REUSE_REVIEW / DRAFT_NOT_VERIFIED · OPEN · HIGH** · 2026-12-20 · 분석 기준 main `6032fce93a536441547521fa723a840fddeadd95`. 원래 설계 기준 b935feb171c3830940c2df2e7e2db62c6c43310a도 보존한다. 선행 #38·#39 CLOSED 확인. #33·#35·#36·#37 OPEN, #34 CLOSED. #26~28 OPEN/미편입 상태 유지. 현재 요청은 문서 반영 및 로컬 Codex 인계까지만.

## 분석 근거 / 재사용

- #33 [기존 제품](ISSUE_33.md)·[실패](../../ISSUE_33_FAILURE_ANALYSIS.md): 로그인/공유/충돌/트리/복원 6/6 및 5개 폭 당시 관측. 실제 모델/CA 및 proxy 미검증. #34 [DB/운영](ISSUE_34.md)·[원장](../../ISSUE_34_FAILURE_ANALYSIS.md): SQLite adapter 비동기 경계, 잘못된 DB_DRIVER 차단, 이미지 권한·tsconfig·공급망 실패 이력. 기존 Docker 실제 검사 재사용하되 exact 새 소스로 재실행.
- #35 [SINGLE 정책](ISSUE_35.md), #36 [설정](ISSUE_36.md), [역할 가이드](../../AGENT_MODELS.md): Astra 6.3 medium 기본, agents.enabled=true, 하위 동시 2, depth 1. prompt-input bwrap 제한으로 역할 호출 미검증. 설정이 있다고 실제 호출 성공으로 간주하지 않는다.
- #37 [설계](../../architecture/ADR-0037-document-model.md), [이전](../../architecture/SOLO_37_MIGRATION.md): 기존 3개 테이블 유지, 별도 원본 및 receipt, v1 활성 전 무손실 이전. #38 [모델](ISSUE_38.md)·[원장](../../ISSUE_38_FAILURE_ANALYSIS.md), #39 [codec](ISSUE_39.md)·[원장](../../ISSUE_39_FAILURE_ANALYSIS.md): V01 41/41, 표준 스키마 3 정상/30 오류, V02 29/29, 기존 8/8, Chromium 다운로드 9/9, Docker 4회 healthy의 #39 보고를 기준선으로 사용(현행 검증 재실행 아님). #39 GHCR source 014dbbe, 운영은 여전히 Markdown, 저장 API 연결 전이다.
- REUSE_DECISION: 기존 store의 BEGIN IMMEDIATE, 복원/충돌/parent/share, database adapter, backup, #38 validateDocument/canonicalJSON 및 #39 readMarkdown. #39 M1/M2/R1·D1/S1, node:test, browser.py, verify.mjs 및 check-docker.py 재사용. 코드·lock·공통 모델·후보 편입 변경 없이 새 소비 경로와 데이터 계약 추가. 상세 소스 대조는 설계 §1에 기록.
- TEST_LIFECYCLE_REVIEW: 기존 검사 삭제/skip 0 계획. #33/#34/#38/#39 실패 재현 우선, V03은 기존 store/API와 새 실제 연결 검사로 등록. #39 Chromium 다운로드가 현재 registry에서 별도 실행되는지 실제 browser.py 확인 후 명시 등록(중복 방지). 런타임 모듈 연결 시 Docker allowlist·지문·실행 검사 확장.
- UI_POLICY_RESULT=N/A(이번 문서 및 서버 범위). 구형 화면의 오류 안내·초안 보존을 기존 브라우저로 검증한다. UI 변경이 꼭 필요하면 DESIGN UX-01~09, 목업 및 5개 폭/키보드/IME 근거를 별도 기재한다. 신규 UI/편집기는 #43 이후.

## 범위, 소유 및 실행

- LOCAL_ONLY / SINGLE 착수. Manager가 DB/계약/검사 작성과 통합 책임. HIGH 원본 보존·권한·복원 위험으로 구현 후 읽기 전용 독립 QA(필수) 1명, 필요 시 보안 검토 추가(최대 하위 동시 2, 재위임 금지). 실제 가용 Astra high 권장(Manager high도 권장); #36 실제 설정 및 모델 가용성 확인. 검토자 미확보 시 필수 gate BLOCKED. 문서 설계는 단일 작성자로 위임 0회.
- 소유: solo/store.mjs, database.mjs, server.mjs, backup.mjs, 최소 persistence/입력/projection 모듈, tests/persistence(예정), verify.mjs, build.mjs, Dockerfile/dockignore/check-docker.py 및 연관 문서. 다른 이슈와 공유 파일 단일 writer. #42 병행 및 #41 migration 실행 금지.
- 범위 밖: 운영 DB·기존 이미지/태그/배포 변경, 전체 이전 #41, 신규 엔진 #42, WYSIWYG #43, 초안 #44, rich 공개 렌더/AI/교환파일 #45, 참조 서비스 #46, 실시간 협업·PostgreSQL·최종 SDK·후보 선정. 기존 Gate 변경 및 자동 종료 금지.

## 인수 조건 (원래 AC 유지)

- [ ] AC1 한 트랜잭션으로 버전·권위 원본·검색 파생본·현재 버전 갱신, 형식 미인지 쓰기 차단.
- [ ] AC2 이전 버전 복원은 원본 형식을 보존해 새 rev를 만들고 현재 위치와 고정 공유 대상 유지.
- [ ] AC3 오래된 rev, 중복 재시도, 중간 실패, 누락 JSON과 초과 크기의 부분 저장 0건.
- [ ] AC4 V03 실제 실행, DDL·API 호환표·실패 주입·비동기 저장소 계약, 실패·재검사·미실행·사용자 안내 기록.

## 구현 순서 / 검증 매핑

| 단계 | 작업 | 결과/후속 검사 |
|---|---|---|
| P1 | latest main/source/실제 도구 및 원장 대조; 합성 M1/M2/R1/D1/S1 기준선; schema/active guard 및 독립 기대 행 정의 | V03-01/02 |
| P2 | strict API parser, 모델/format/참조 guard, canonical payload 및 projection, no-content metadata save | V03-03/04 |
| P3 | 조건부 rev, receipt lookup/replay, transaction, restore exact copy | V03-05~08 |
| P4 | get/version/list/history/read/share 호환/권한, backup/ready integrity | V03-09/10 |
| P5 | 실제 runtime packaging, registry/지문/fixture allowlist, existing browser and Docker | V03-11/12 |
| P6 | 독립 검토 → 결함 재현·수정·직접 재검사 → 정확 소스 전체 검사 → 문서 정합성 및 원격 gate → 일반 FF 후 원격 SHA | V03-13 |

## 로컬 검증 세부 (모두 NOT TESTED)

| Case / AC | 실제 수행할 검사와 성공 기준 |
|---|---|
| V03-01 / 1 | v0 DB 합성 원본(빈·계층·휴지통·고정 링크 포함), 독립 SQL dump 및 CAST(body AS BLOB) hash. 후보 v0 정상 writes/자동 DDL 0, 원본 물리/논리 차이 0. fresh v1 DDL/marker 제약, partial/unknown generation 기동 거부, FK/중복/NULL/고아/현재 rev 누락 음성. |
| V03-02 / 1,2 | M1 전체 원문(빈/BOM/CRLF/LF/개행/탭/결합 한베/emoji), M2 unsupported, title/tags/parent-only 저장에서 바이트 일치; existing MD get/version/history/download 동일, 정규화 금지. 선택한 Markdown 과거 rev의 title/tags/body를 신규 rev로 정확 복사(신규 updated만). |
| V03-03 / 1,3 | valid rich R1 중 참조 없는 독립 예제(실제 asset/tableRef는 422), 병합/서식/heading ID 유지, projection 독립 기대 텍스트 및 canonical hash 대조, client body/projection 위조 거부; invalid fields/unknown schema/격자/ID/링크/depth/nodes/area, 누락·NULL·hash tamper 각각 거부. |
| V03-04 / 3 | 원시 HTTP 3,200,000 bytes −1/=/+1, UTF-16 본문 499999/500000/500001 및 title/tags, UTF8 fatal, escaped duplicate keys, nested dup/depth, NUL/unpaired surrogate 신규 v2, invalid JSON. 400/413/422 구분, 기존 정상 M1 불변. payload/projection 크기 초과 부분 저장 0. |
| V03-05 / 1,3 | 두 독립 HTTP 세션/DB 연결 동일 baseRev, 경쟁 성공 1/409 1, 부모 교차 이동 순환 0, stale 및 overflow 409/정제 오류, locks/busy 503, 이력·receipt 정확 수. |
| V03-06 / 3 | 같은 요청 id 동일 입력 반복·동시·응답 소실·재로그인·재시작(생성/저장/복원 각각) 후 동일 id/rev 반환, 추가 rev 0. 같은 id 다른 입력 409; 서로 다른 id와 stale base 409; legacy no-id는 명시 제한. |
| V03-07 / 1,3 | 실제 SQL book 생성/갱신, versions insert, version_content insert, receipts insert 직후 및 commit 전 실패 주입; rollback 후 다른 연결/restart의 독립 행 비교 차이 0. 강제 프로세스 중단 commit 전/후와 재시도; 성공 회복은 정확 1 rev. 기존 링크 0변경. |
| V03-08 / 2 | v1 MD→v2 rich→v3 rich→v1 복원(v4 MD), rich 재복원(v5), 현재 부모/기존 rev/고정 MD share 보존; conversion 동의/unsupported/no legacy rich overwrite/reverse save 금지, source 미지원·손상 복원 거부. |
| V03-09 / 1,2,3 | 인증/Origin/미지원 버전/구형 UI 및 API 거부, get/version owner-only, list/history payload 0, read 고정 MD 4필드, expired/revoke/trash/rotation, rich 공개/AI 직접 접근 및 projection leak 금지, 오류의 내부 원문/SQL/경로 0. MD 기존 모의 AI/옵션 재검증. |
| V03-10 / 1,2 | SQLite online backup 및 기존 경로 덮어쓰기 거부, 독립 복제에서 모든 행/바이트·receipt/links 유지, 재해 restore links 0(원본 그대로), 복원 후 같은 receipt 재요청 추가 rev 0. 손상/unknown schema/partial·disk/IO 음성, 비동기 대역의 run/ready/close 및 DB_DRIVER 거부. |
| V03-11 / 4 | solo registry 전체 V01(41 baseline), V02(29), 기존 test(8), Draft 검증 3/30, V03 신규, actual Chromium 5개 폭과 M1/M2 다운로드 9개, 키보드/충돌 초안, 외부 요청 0. 수치 증가 가능, 이전 수용 사례 감소/skip 0. |
| V03-12 / 4 | 고정 lock/오프라인 빌드, dependency/license/NOTICE, npm audit 전체/운영, SBOM 및 이미지 취약점 대조. Docker static 및 실제 isolated Compose에서 runtime 모든 파일 SHA 대조, rich 저장/read-back/복원/receipt/restart, MD 공유·backup/재해 복원, UID·ready·no network 및 격리 cleanup. 운영 DB 접근 0. |
| V03-13 / 4 | 독립 read-only QA: DDL/트랜잭션·receipt·raw byte·권한/복원과 실패 주입 오라클 독립성 검토. 실제 검사·재검사 근거·원장/회귀 링크·변경 경로 및 사용법·정책 정합성 검증. |

명령(신규 V03 파일명은 예정이며 실제 registry 등록 필요): solo/에서 `node --test tests/persistence/v03.test.mjs`(QUICK), `node verify.mjs --check-schema`(전체 Solo FULL 상당), `python3 check-docker.py --run`(실 Docker). 필요 시 독립 프로세스/브라우저 보조 검사는 registry에 등록. root 비교 code/lock/공통 계약 영향 발생 시 기존 FULL --no-reuse까지, 무영향은 근거와 N/A. pinned Node 24/Linux x64, npm offline cache, Python jsonschema/PyYAML/Playwright, CHROMIUM 기존 설치, Docker Engine/Compose 실제 버전 기록. 테스트 전 데이터 경로·볼륨·포트·네트워크 분리. `git diff --check`, 기존 docs.integrity 및 정책 검사 수행. 공급망 데이터베이스 미확보라면 PASS 아닌 BLOCKED. UI 실측/Windows Excel/OS IME·PostgreSQL·사내 LLM 실제 환경 미실행을 구분한다.

## 기록 / 승인 경계

모든 결과가 현재 NOT TESTED(계획 상태)이며 원래 AC 체크 0. 이번 문서 작성은 source 읽기 및 정합성 정적 확인만. #39의 과거 PASS 재사용을 #40 제품 PASS로 기재 금지. 구현 시 source/lock/fixture/env hashes, 명령/exit/count/시간/요약량, 실제 모델/effort·위임/토큰(미수집 UNKNOWN), 독립 검토 및 실패 이력 append, README/OPERATIONS/context schema와 설계 갱신. FULL·실제 Docker·독립 QA 및 docs 검증 완료 이전 main 금지. Owner는 이번 문서만 #39의 비활성 확인 기록에 근거한 일반 FF를 승인했다(Actions permissions API 직접 조회 불가, main 보호 없음, rulesets 0, push/admin, workflow runs 0). 다음 구현 시 재확인. 승인된 종료점: 계획 문서와 Issue 본문 갱신; Codex 구현 후 조건 충족 시 일반 FF 및 기록까지 권장, Owner FINAL 대기. 미승인 GHCR/alias/운영/자동 종료 금지. NOT PUBLISHED / NOT DEPLOYED.

문서 계획 정적 확인: 11개 Markdown 경로만 변경 예정, 상대 파일 링크 430개 존재(앵커·프로젝트 전체 docs.integrity 실행 아님), 원래 AC 미체크, 기존 원장 append-only. 제품 코드·lock·실행 검사·배포는 미변경/미실행. 실제 Agent effort/토큰 실측 UNKNOWN.

## 구현 착수 · 2026-12-20

LOCAL_ONLY / SINGLE, base 815f50c92d6e15b19d184d08908aa6fc71988082. #38·39 CLOSED, #40 OPEN 댓글 0, 설계 분석 이후 문서 11개 차이. 기존 REUSE_DECISION과 TEST_LIFECYCLE_REVIEW 유지. Manager 단독 writer, 원본·권한·원자성·복원 검토만 독립 QA에 위임한다. 기존 browser.py가 다운로드를 호출하므로 중복 등록하지 않는다. 승인 끝점은 검사와 설정 확인 후 일반 FF 및 Issue 갱신, OPEN 유지.
UI_POLICY_RESULT: 최신 rich의 legacy get 거부가 로그인 완료까지 막는 문제에 한정한다. 화면 계획은 기존 문서함 → 기존 alert에 업데이트 안내 → 목록에서 Markdown 선택이다. 신규 컨트롤/ID 노출/레이아웃 변경 없이 기존 편집 상태와 재로그인 초안을 보존하고 실제 Chromium 5개 폭·키보드·오류·다운로드를 확인한다.
