# #40 · 버전별 원본 저장과 동시 편집·복원 API

> **Owner FINAL · 2026-12-21 · V03 · 4/4**
>
> 원본·검색·현재 버전의 원자적 저장, 새 버전 복원, 충돌·재시도·중단을 검증했다. #48에서 전 버전 대조 차이 0건으로 기존 이전 보류 사유가 해소됐다. 0.2.0은 운영에 연결하지 않았다.
>
> Owner가 이 이슈의 구현 및 검증 결과를 최종 수용했다. 기존 미검증 항목, #24 실측과 #26~28 후보 편입 조건을 유지한다. [통합 판정표](ISSUE_59.md#2026-12-21-인수-검토) · [검토 근거](../../../solo/tests/persistence/v03.test.mjs)

> [0.3.0 이전과 전수 검증](ISSUE_48.md#030-운영-전환) 후 [0.4.0](ISSUE_59.md)으로 전환했다. 운영은 v1이며 동결 v0는 중지·보존한다. 아래 단계별 결정은 당시 기준이다.

[GitHub 원본](https://github.com/planner77/bm_webeditor/issues/40) · [상위 계획](ISSUE_37.md) · [상세 설계/API/DDL](../../architecture/SOLO_40_PERSISTENCE.md) · [이전](../../architecture/SOLO_37_MIGRATION.md) · [V03](../../architecture/SOLO_37_VALIDATION.md#v03) · [원장](../../ISSUE_40_FAILURE_ANALYSIS.md)

**GHCR_DIGEST_VERIFIED · OPEN · HIGH** · 2026-12-20 · 분석 기준 main `6032fce93a536441547521fa723a840fddeadd95`. 원래 설계 기준 b935feb171c3830940c2df2e7e2db62c6c43310a도 보존한다. 선행 #38·#39 CLOSED 확인. #33·#35·#36·#37 OPEN, #34 CLOSED. #26~28 OPEN/미편입 상태 유지. 0.2.0 게시 완료. 기존 데이터 이전 가능 시점까지 운영 교체와 종료 보류. 아래 릴리스 결과를 참조한다.

## 설계 당시 분석 근거 / 재사용

- #33 [기존 제품](ISSUE_33.md)·[실패](../../ISSUE_33_FAILURE_ANALYSIS.md): 로그인/공유/충돌/트리/복원 6/6 및 5개 폭 당시 관측. 실제 모델/CA 및 proxy 미검증. #34 [DB/운영](ISSUE_34.md)·[원장](../../ISSUE_34_FAILURE_ANALYSIS.md): SQLite adapter 비동기 경계, 잘못된 DB_DRIVER 차단, 이미지 권한·tsconfig·공급망 실패 이력. 기존 Docker 실제 검사 재사용하되 exact 새 소스로 재실행.
- #35 [SINGLE 정책](ISSUE_35.md), #36 [설정](ISSUE_36.md), [역할 가이드](../../AGENT_MODELS.md): Astra 6.3 medium 기본, agents.enabled=true, 하위 동시 2, depth 1. prompt-input bwrap 제한으로 역할 호출 미검증. 설정이 있다고 실제 호출 성공으로 간주하지 않는다.
- #37 [설계](../../architecture/ADR-0037-document-model.md), [이전](../../architecture/SOLO_37_MIGRATION.md): 기존 3개 테이블 유지, 별도 원본 및 receipt, v1 활성 전 무손실 이전. #38 [모델](ISSUE_38.md)·[원장](../../ISSUE_38_FAILURE_ANALYSIS.md), #39 [codec](ISSUE_39.md)·[원장](../../ISSUE_39_FAILURE_ANALYSIS.md): V01 41/41, 표준 스키마 3 정상/30 오류, V02 29/29, 기존 8/8, Chromium 다운로드 9/9, Docker 4회 healthy의 #39 보고를 기준선으로 사용(현행 검증 재실행 아님). #39 GHCR source 014dbbe, 운영은 여전히 Markdown, 저장 API 연결 전이다.
- REUSE_DECISION: 기존 store의 BEGIN IMMEDIATE, 복원/충돌/parent/share, database adapter, backup, #38 validateDocument/canonicalJSON 및 #39 readMarkdown. #39 M1/M2/R1·D1/S1, node:test, browser.py, verify.mjs 및 check-docker.py 재사용. 코드·lock·공통 모델·후보 편입 변경 없이 새 소비 경로와 데이터 계약 추가. 상세 소스 대조는 설계 §1에 기록.
- TEST_LIFECYCLE_REVIEW: 기존 검사 삭제/skip 0 계획. #33/#34/#38/#39 실패 재현 우선, V03은 기존 store/API와 새 실제 연결 검사로 등록. #39 Chromium 다운로드가 현재 registry에서 별도 실행되는지 실제 browser.py 확인 후 명시 등록(중복 방지). 런타임 모듈 연결 시 Docker allowlist·지문·실행 검사 확장.
- UI_POLICY_RESULT=N/A(이번 문서 및 서버 범위). 구형 화면의 오류 안내·초안 보존을 기존 브라우저로 검증한다. UI 변경이 꼭 필요하면 DESIGN UX-01~09, 목업 및 5개 폭/키보드/IME 근거를 별도 기재한다. 신규 UI/편집기는 #43 이후.

## 설계 당시 범위, 소유 및 실행

- LOCAL_ONLY / SINGLE 착수. Manager가 DB/계약/검사 작성과 통합 책임. HIGH 원본 보존·권한·복원 위험으로 구현 후 읽기 전용 독립 QA(필수) 1명, 필요 시 보안 검토 추가(최대 하위 동시 2, 재위임 금지). 실제 가용 Astra high 권장(Manager high도 권장); #36 실제 설정 및 모델 가용성 확인. 검토자 미확보 시 필수 gate BLOCKED. 문서 설계는 단일 작성자로 위임 0회.
- 소유: solo/store.mjs, database.mjs, server.mjs, backup.mjs, 최소 persistence/입력/projection 모듈, tests/persistence(예정), verify.mjs, build.mjs, Dockerfile/dockignore/check-docker.py 및 연관 문서. 다른 이슈와 공유 파일 단일 writer. #42 병행 및 #41 migration 실행 금지.
- 범위 밖: 운영 DB·기존 이미지/태그/배포 변경, 전체 이전 #41, 신규 엔진 #42, WYSIWYG #43, 초안 #44, rich 공개 렌더/AI/교환파일 #45, 참조 서비스 #46, 실시간 협업·PostgreSQL·최종 SDK·후보 선정. 기존 Gate 변경 및 자동 종료 금지.

## 인수 조건 (원래 AC 유지)

- [x] AC1 한 트랜잭션으로 버전·권위 원본·검색 파생본·현재 버전 갱신, 형식 미인지 쓰기 차단.
- [x] AC2 이전 버전 복원은 원본 형식을 보존해 새 rev를 만들고 현재 위치와 고정 공유 대상 유지.
- [x] AC3 오래된 rev, 중복 재시도, 중간 실패, 누락 JSON과 초과 크기의 부분 저장 0건.
- [x] AC4 V03 실제 실행, DDL·API 호환표·실패 주입·비동기 저장소 계약, 실패·재검사·미실행·사용자 안내 기록.

## 구현 순서 / 검증 매핑

| 단계 | 작업 | 결과/후속 검사 |
|---|---|---|
| P1 | latest main/source/실제 도구 및 원장 대조; 합성 M1/M2/R1/D1/S1 기준선; schema/active guard 및 독립 기대 행 정의 | V03-01/02 |
| P2 | strict API parser, 모델/format/참조 guard, canonical payload 및 projection, no-content metadata save | V03-03/04 |
| P3 | 조건부 rev, receipt lookup/replay, transaction, restore exact copy | V03-05~08 |
| P4 | get/version/list/history/read/share 호환/권한, backup/ready integrity | V03-09/10 |
| P5 | 실제 runtime packaging, registry/지문/fixture allowlist, existing browser and Docker | V03-11/12 |
| P6 | 독립 검토 → 결함 재현·수정·직접 재검사 → 정확 소스 전체 검사 → 문서 정합성 및 원격 gate → 일반 FF 후 원격 SHA | V03-13 |

## 로컬 검증 기준 (실행 결과는 하단 매핑 참조)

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

## 최초 설계 인계 기록 / 당시 승인 경계

최초 인계 당시 모든 결과가 NOT TESTED(계획 상태)이며 원래 AC 체크 0. 이번 문서 작성은 source 읽기 및 정합성 정적 확인만. #39의 과거 PASS 재사용을 #40 제품 PASS로 기재 금지. 구현 시 source/lock/fixture/env hashes, 명령/exit/count/시간/요약량, 실제 모델/effort·위임/토큰(미수집 UNKNOWN), 독립 검토 및 실패 이력 append, README/OPERATIONS/context schema와 설계 갱신. FULL·실제 Docker·독립 QA 및 docs 검증 완료 이전 main 금지. Owner는 이번 문서만 #39의 비활성 확인 기록에 근거한 일반 FF를 승인했다(Actions permissions API 직접 조회 불가, main 보호 없음, rulesets 0, push/admin, workflow runs 0). 다음 구현 시 재확인. 승인된 종료점: 계획 문서와 Issue 본문 갱신; Codex 구현 후 조건 충족 시 일반 FF 및 기록까지 권장, Owner FINAL 대기. 미승인 GHCR/alias/운영/자동 종료 금지. NOT PUBLISHED / NOT DEPLOYED.

문서 계획 정적 확인: 11개 Markdown 경로만 변경 예정, 상대 파일 링크 430개 존재(앵커·프로젝트 전체 docs.integrity 실행 아님), 원래 AC 미체크, 기존 원장 append-only. 제품 코드·lock·실행 검사·배포는 미변경/미실행. 실제 Agent effort/토큰 실측 UNKNOWN.

## 구현 착수 · 2026-12-20

LOCAL_ONLY / SINGLE, base 815f50c92d6e15b19d184d08908aa6fc71988082. #38·39 CLOSED, #40 OPEN 댓글 0, 설계 분석 이후 문서 11개 차이. 기존 REUSE_DECISION과 TEST_LIFECYCLE_REVIEW 유지. Manager 단독 writer, 원본·권한·원자성·복원 검토만 독립 QA에 위임한다. 기존 browser.py가 다운로드를 호출하므로 중복 등록하지 않는다. 승인 끝점은 검사와 설정 확인 후 일반 FF 및 Issue 갱신, OPEN 유지.
UI_POLICY_RESULT: 최신 rich의 legacy get 거부가 로그인 완료까지 막는 문제에 한정한다. 화면 계획은 기존 문서함 → 기존 alert에 업데이트 안내 → 목록에서 Markdown 선택이다. 신규 컨트롤/ID 노출/레이아웃 변경 없이 기존 편집 상태와 재로그인 초안을 보존하고 실제 Chromium 5개 폭·키보드·오류·다운로드를 확인한다.

## 최종 로컬 실행 · 2026-12-20 KST

**AC1~4 로컬 충족.** 구현 [211cc1a8e1e4c31a3515c50acb7bb2bd6fa130f0](https://github.com/planner77/bm_webeditor/commit/211cc1a8e1e4c31a3515c50acb7bb2bd6fa130f0). 이후 차이는 Markdown 문서만 허용한다. [실행 DDL](../../../solo/schema.mjs), [저장](../../../solo/store.mjs), [요청](../../../solo/protocol.mjs), [원본과 파생본](../../../solo/content.mjs), [실제 호환표](../../architecture/SOLO_40_PERSISTENCE.md), [사용 예제](../../../solo/README.md), [복구](../../../solo/OPERATIONS.md).

- Linux x86_64, Node 24.22.3 / npm 11.19.1, Python 3.12.11 / jsonschema 4.26.0 / PyYAML 6.0.5 / Playwright 1.66.1, Chrome for Testing 153.0.8010.12, Docker 29.8.0 / Compose 5.5.1. 환경 목록 SHA-256 `8cfbfda293ca60dc0d66f6bcc3adf24d25e6a03652ff653337231cc4fb7ed776`. 기존 로컬 도구·캐시 재사용, 임시 DB와 전용 볼륨만 사용.
- verify.mjs 입력 SHA-256 `8f9ee88eb32920f6aaed627d80e9b90c1b48ec1e085128510c98862744efe0d1`, lock `231f8a61eef19a16d450d626ffff719271300250d33d0e2feab08f7bd8786ce2` 불변. solo에서 `find tests -type f -name '*.json' -print0 | sort -z | xargs -0 sha256sum | sha256sum` → `50f2f82715140e37033cd76e2b933154c53daa67052620dff22ff8246f660dad`. D1/S1 생성과 기대값을 포함하는 v03.test.mjs `6049d11920ae7a6aee2cda44cfc53a5e3ed975f9c416e84556a09f5e7b596dd7`. tests Git tree `4b396dfab0859b62ede9500f5780c10786ef3754`.
- 실행 경로 LOCAL_ONLY. SINGLE 분석·단일 writer → MULTI 검토만 1명. 도구 목록에서 Astra 6.3 high 지원 확인. CLI 0.179.0의 app-server config/read에서 유효 기본 모델 gpt-6.3-astra/high, 새 checkout 프로젝트 layer 비활성, agents.enabled=false. 저장소 설정은 Astra 6.3 medium, 하위 동시 2·depth 1, bm_qa는 6.2 Sol medium이다. TOML 7개와 prompt-input exit 0은 역할 자동 적용 근거로 사용하지 않았다. 전역 설정 변경 0. Manager 런타임 자체 모델·effort의 별도 실측과 토큰은 UNKNOWN이다. 현재 세션에서 고위험 QA를 gpt-6.3-astra/high로 명시 호출, 같은 검토자 2회 후속 확인, 재위임·QA 쓰기 0. 보안·권한까지 같은 검토에 포함했다.

### AC → 실행 근거

| 범위 | 실제 관측 및 판정 |
|---|---|
| V03-01 / AC1 | [Node V03](../../../solo/tests/persistence/v03.test.mjs)의 동명 접두어 기준. 빈 파일·v0·계층·휴지통·고정 링크의 덤프와 파일 SHA 불변, 중단 저널도 불변. fresh marker, FK/중복/NULL/고아/순환/최신 누락/미활성·미래·UTF-16 거부 PASS. |
| V03-02~04 / AC1~3 | M1/M2 SQL 바이트·SHA, 제목·태그·부모만 저장 및 원문 복원, R1 독립 트리·정렬 JSON·수작업 projection, 참조 거부, 격자·ID·깊이·노드·면적, S1 표 30×10·100×30·500×50, 500000단위와 3200000바이트 양쪽 경계, 중복 키·잘못된 UTF-8·위조·초과 시 부분 행 0 PASS. |
| V03-05~07 / AC1,3 | [별도 HTTP worker](../../../solo/tests/persistence/worker.mjs) 2개와 각 SQLite 연결, 동일 baseRev 200/409 각 1회, 교차 이동 순환 0, 외부 프로세스 잠금 유지·busy·overflow. 생성/저장/복원 3종 동시·재로그인·응답 강제 단절·재기동·상충 입력, 3×5개 주입점과 3×2개 SIGKILL 경계, 대용량 중단 저널 복구 PASS. 독립 연결의 전체 행과 재시도 rev 대조. |
| V03-08~10 / AC1~3 | MD→rich→rich→MD→rich, 비정규 과거 제목·태그, 현재 부모 및 고정 링크 불변, 구형 경로·미인증·Origin·AI 거부, 공개 필드 4개, 기한·회수·휴지통·재발급, 지문과 영수증 변조 거부, 미래 원본 읽기 제한. 복제 전 행 일치·재해 links 0, 대상 경쟁·오류·중단, async run/ready/close와 DB_DRIVER 거부 PASS. |
| V03-11 / AC4 | [registry](../../../solo/verify.mjs) V01 41/41, 독립 Draft 2020-12 정상 3·오류 30 일치, V02 29/29, 기존 8/8, V03 26/26. skip·취소 0. 실제 Chromium 390/768/1024/1440/1920, 키보드·AI mock 및 6만 자 경계, [원본 다운로드](../../../solo/tests/codec/downloads.py) 9/9, [rich 안내·다시 로그인한 초안·CRLF](../../../solo/tests/persistence/browser.py), 해당 원문·호환 시나리오 외부 요청 0 PASS. |
| V03-12 / AC4 | 오프라인 ci/ls와 build, Docker 정적·실제 격리 기동, 파일 목록·SHA 15/15, UID/GID 1000, 읽기 전용 root, network none ready와 실제 4 KiB tmpfs ENOSPC 후 정리. Compose healthy 4회, MD 공유·rich 변환/조회·재생·복원·백업·재해 링크 폐기, 전용 컨테이너·네트워크·볼륨 정리 PASS. |
| V03-13 / AC4 | 독립 읽기 전용 QA가 원본, 권한, 원자성, 복원, 경합 및 기대값을 정적 검토했다. 발견 사항 수정 및 직접·전체 실행은 Manager 담당. 마지막 재검토에서 잔여 blocker 없음. [실패와 재검사](../../ISSUE_40_FAILURE_ANALYSIS.md), [회귀 연결](../../REGRESSION_INDEX.md). 문서 검사와 원격 exact SHA는 GitHub Issue에 최종 기록한다. |

### 명령 및 공급망

solo/에서 최종 각 1회, 모두 exit 0. 시간은 로컬 wrapper 기준이며 stdout/stderr는 비공개다.

| 명령 | 초 | 원문 → 요약 바이트 |
|---|---:|---:|
| `node --test tests/persistence/v03.test.mjs` | 15.339 | 2724 → 344 |
| `node verify.mjs --check-schema` | 44.246 | 9787 → 1054 |
| `python3 check-docker.py --run` | 47.779 | 8557 → 647 |
| `npm audit --json`, `npm audit --omit=dev --json`, `npm sbom --sbom-format cyclonedx --offline` 및 대조 | 2.518 | 469 → 317 |
| `syft docker:$IMAGE_ID -o cyclonedx-json=보호경로`, `grype sbom:보호경로 -o json` 및 대조 | 17.211 | 348 → 271 |
| README JSONL을 임시 site에서 HTTP로 순서대로 실행, 8개 응답과 4개 재생 대조 | 1.735 | 27 → 249 |

- npm 106개(MIT 105, ISC 1) 버전 대조, 런타임 고지 105개, audit 전체·운영 0건. npm CycloneDX SHA-256 `a9940c47e868ebac549b0fb375be803854a8a6ff6f905b901efa0409a298bb0c`. app.js `2f2f6da2505b0f7727b5071104b77de0b7f0a69dca10084589ab9d5b252898fd`, codec.mjs `93fe575a21dc3359fb8f9a5f76c59b2610b2070064d40a9ccf77d34a98f437a4`, licenses.txt `4ea86f9d26b67ad75b5c7319b288eb2c5231b89382b23eea94598ee0df7257dc`.
- 로컬 image ID `sha256:ca1d9963e35a9d6ef264b1167c581b738c3e4b6ebd1d3d2e51ebd9048ebb4639`. Syft 1.58.0 CycloneDX SHA-256 `47255af2c2711613440d23ccd3160f86bf34d564dfa01be894935a44e0497053`, Alpine 3.25.1, Node 24.24.0, APK 4개 고정 버전 일치. [#34 시스템 의존성 검토](ISSUE_34.md) 재사용. Grype 0.124.0 DB v6.1.11 2026-12-20T06:18:31Z 일치 0건. 공급망 결과 파일은 로그 요약 크기에서 제외했다.
- DOCUMENTATION_SYNC는 본 기록, 상위 #37, 관련 ADR·이전·검증·설계, 루트와 Solo README·OPERATIONS, 원장·회귀 인덱스 및 Issue 대상이다. AGENTS/DESIGN 변경 N/A(정책·공통 계약 불변). 비교 앱 FULL N/A(실행 변경은 solo/에 한정, 비교 소스·lock·fixture·평가 영향 없음). 실제 Windows Excel·OS IME, 사내 LLM·프록시·실운영 DB와 PostgreSQL은 NOT TESTED, 본 AC 밖이다. 이력 증가에 따른 전수 검증 비용·receipt 보존 용량은 후속 측정한다. 최초 구현 단계는 GHCR NOT PUBLISHED, 운영 NOT DEPLOYED였다. 후속 결과는 아래와 같다.

## 후속 릴리스 계획 · 2026-12-20

Owner가 버전 지정, 비공개 GHCR 정식 게시와 latest 이동, 로컬 운영 배포, 관련 문서와 불필요한 작업 폴더 정리, 수동 종료를 요청했다. 기준 805b303881fc07209ad253763f708803fb0e932f. 새 DB 세대와 v2 저장 API를 구분하기 위해 Solo 제품 버전 0.2.0을 선택한다. HIGH, LOCAL_ONLY, SINGLE. Manager가 버전 필드·검사·문서와 운영 절차를 담당한다. UI_POLICY_RESULT는 기존 브랜드의 같은 위치에 버전 문자열만 변경하고 Chromium 표시와 너비를 확인한다.

REUSE_DECISION · #39의 격리 검사·OCI·digest pull·복구 확인과 위 독립 QA를 적용한다. 기존 v0 데이터가 있는 볼륨에 새 버전을 연결하지 않는다. #41 이전·#48 통합 범위와 비교 앱은 변경하지 않는다. TEST_LIFECYCLE_REVIEW · 의존성 변경 없이 버전과 표시 검사를 추가한다. clean source의 전체 Solo, SBOM·감사, 게시 전 및 pull 후 동일 이미지의 격리 Docker를 확인한다. 기존 SHA와 복구 자료를 보존하고 운영 호환성이 확인되는 범위만 배포한다.

## 정식 게시 결과 · 2026-12-20 KST

**GHCR_DIGEST_VERIFIED · NOT DEPLOYED · OPEN.** 후속 Owner 결정에 따라 기존 데이터 이전이 가능해질 때까지 운영 교체와 #40 종료를 보류한다. 병행 운영 인스턴스도 만들지 않았다. [#41](https://github.com/planner77/bm_webeditor/issues/41)은 복제본 이전과 검증, [#48](https://github.com/planner77/bm_webeditor/issues/48)은 전환 전 통합 판정 범위다. 선행 저장 계약과 V03은 위 구현에서 충족했다. 기존 운영의 DB 세대를 변경하거나 기동을 시도하지 않았다.

- [릴리스 소스 c13406c](https://github.com/planner77/bm_webeditor/commit/c13406c8165f6c32f22bd12970002115411ee0e7) · clean main `c13406c8165f6c32f22bd12970002115411ee0e7`, linux/amd64, OCI 0.2.0. 버전 필드 이외 package/lock 차이 0개, 기존 UI 버전 표시를 package.json과 대조했다. 앱·저장 코드 변경 0개. 이전과 동일 환경·fixture, verify 입력 SHA-256 `1f47adc5fc52715e5598dfac1d74eb84d438ed85371a6f34e00010d8561a9f1b`, lock `6504fdae458a4b5ec7cf63fc3bcb1b54550d40ab83826de45e0ddacdb0828383`.
- [비공개 GHCR](https://github.com/users/planner77/packages/container/bm_webeditor-solo/1806750464) · `ghcr.io/planner77/bm_webeditor-solo:sha-c13406c8165f6c32f22bd12970002115411ee0e7`를 신규 게시하고 digest pull 후 격리 기동을 검증했다. 이후 신규 `0.2.0`과 Owner 승인 `latest`를 같은 이미지에 지정했다. 세 태그 digest `sha256:8bea4af95c1f8881c6862ff5aa3cd3ede258e24e28e08d46bfea64beae4aee9e`, 재조회한 이미지 ID `sha256:2f8c5de70ea5e44383bd24a91400b27c6ef807ce3194c3747c8e5f45852cf91e`. 기존 #34·#38·#39 SHA와 비교 앱 latest 불변.
- V01 41/41, V02 29/29, 기존 8/8, V03 26/26, skip·취소 0. Draft 3/30, 오프라인 설치·빌드, Chromium 5개 폭·버전 표시·다운로드 9개·재로그인 초안 통과. 이미지 두 검사에서 각각 15개 파일 SHA 일치, 4회 healthy, 네트워크 격리, ENOSPC, 문서·이력·영수증·재해 복원 및 공유 폐기 확인. 임시 프로젝트 잔여 0건.
- npm 106개(MIT 105, ISC 1), 런타임 고지 105개, 감사 전체·운영 탐지 0. npm SBOM SHA-256 `1981a93489749c76a8ef890689efa7467aea8cfa3a64717a980aa602eb4e99dc`, 이미지 SBOM `7f43da1ddaa895a3750c4bd0c28af0243e71fe8551ab43fc8a029c36b6de1a81`. Syft 1.58.0, Grype 0.124.0, DB v6.1.11(2026-12-20T06:18:31Z), Node 24.24.0·Alpine 3.25.1·APK 4개 일치, 탐지 0건.
- 기존 운영은 [#39](ISSUE_39.md) `sha256:9e89c43222dfd5b99cd02b9207bc14662588a9c9893451e2bcfd1717761fd1e3`에 고정했다. 태그 이동 전후 같은 컨테이너·설정 지문·digest, healthy, ready, 재시작 0을 확인했다. 기존 DB 이전·운영 교체·신규 운영 쓰기·운영 복구 리허설은 미실행이다. 기존 백업과 복구 자료는 보존했다. 미커밋 변경과 누락 커밋이 없는 이전 작업 트리 2개와 중복 checkout 1개를 정리하고 이전 Git 메타데이터는 비공개로 보관했다.
- 아래 명령은 각 1회 exit 0이다. GHCR SHA 게시와 digest pull을 포함한 검증 묶음은 50.633초(아래 pull 후 검사 포함)다. 원격 반영은 일반 FF, admin/push, 규칙 없음, 비보호, Actions 비활성·runs 0을 재확인했다. 추가 위임 0, 토큰 UNKNOWN. 비교 FULL·실제 Excel·실제 IME·사내 LLM 미실행 사유는 최초 구현과 같다.

| 명령 | 초 | 원문 → 요약 바이트 |
|---|---:|---:|
| npm run build 및 python3 browser.py | 16.355 | 398 → 457 |
| node verify.mjs --check-schema | 47.821 | 9784 → 1054 |
| docker build --platform linux/amd64 (버전·revision OCI 레이블 지정) | 15.920 | 4242 → 311 |
| npm audit 전체·운영 및 npm sbom --sbom-format cyclonedx --offline | 3.199 | 469 → 317 |
| Syft CycloneDX 및 Grype 대조 | 33.025 | 348 → 270 |
| python3 check-docker.py --run --image (게시 전) | 36.396 | 4519 → 729 |
| 동일 명령 (GHCR digest pull 후) | 37.371 | 4574 → 839 |
| 0.2.0 및 latest 각각 push·pull, 이전 SHA와 운영 고정 확인 | 15.887 | 647 → 890 |

## 0.3.0 게시 후 호환 범위

2026-12-21 [#48 실행 검증](ISSUE_48.md#030-게시-및-실행-결과)에서 latest가 0.3.0으로 이동했다. #40의 0.2.0 버전과 고정 digest는 그대로다. 0.3.0에서 초안·참조·서식 공유 부가 테이블을 쓴 DB는 0.2.0으로 직접 복귀할 수 없다. [이미지 선택](../../../solo/OPERATIONS.md#db-세대에-맞는-정식-이미지-선택)을 따른다. 운영 0.1.0 교체와 #40 종료는 계속 보류한다.
