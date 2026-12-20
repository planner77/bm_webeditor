# #41 · v0 → v1 무손실 이전 도구 상세 설계

**설계 당시 PLAN / DRAFT_NOT_VERIFIED** · 2026-12-20 · 기준 main `96375380b034bbcef24adff912d9786dbb76d379`. [상위 ADR](ADR-0037-document-model.md) · [이전 계약](SOLO_37_MIGRATION.md) · [저장 계약](SOLO_40_PERSISTENCE.md) · [Work Packet 및 V04/V05](../exec-plans/active/ISSUE_41.md). 이 문서는 구현 지시이며 실제 CLI와 운영 전환 승인이 아니다.

## 1. 근거와 결정
- #38 CLOSED: V01 41/41, 독립 schema 정상 3/오류 30. #39 CLOSED: V02 29/29, 원문 다운로드 9건 및 기존 화면/격리 Docker 통과. 원문 보존과 의미 변환은 별개다. [#38](../exec-plans/active/ISSUE_38.md) · [#39](../exec-plans/active/ISSUE_39.md).
- #40 OPEN / GHCR_DIGEST_VERIFIED / NOT DEPLOYED: 0.2.0 릴리스 c13406c, Node 104/104, Docker 15/15 파일 대조 등 [실행 기록](../exec-plans/active/ISSUE_40.md). Owner가 #41과 #48 결과 이후 운영 교체 및 #40 종료를 재평가하도록 보류했다. #40의 구현·검증된 저장 계약을 선행 산출물로 사용한다. CLOSED를 요구하다 순환 대기하지 않는다. 실제 종료 상태를 변경하지 않는다.
- v0 실제 [store](https://github.com/planner77/bm_webeditor/blob/014dbbeb39188705e3a839318c0a8a945a6ceb79/solo/store.mjs)는 books/versions/links만 생성하고 user_version=0이다. v0 [backup](https://github.com/planner77/bm_webeditor/blob/014dbbeb39188705e3a839318c0a8a945a6ceb79/solo/backup.mjs)은 restore 시 링크를 삭제하고 완성 전 대상 이름을 생성한다. 이전 도구로 직접 재사용하지 않는다. v1 [schema](../../solo/schema.mjs)는 정확 DDL, UTF-8, user_version=1, 단일 active marker, 원본 지문·관계·receipt 검증을 요구한다. [store](../../solo/store.mjs)의 ready()는 이를 호출하며 [server](../../solo/server.mjs)는 별도 읽기 전용 전환 모드를 제공하지 않는다. 기존 v1 [backup](../../solo/backup.mjs)은 active만 허용하고 private temp + 배타적 hard link 방식이다. 재해 복원은 links 삭제. v0 입력에 사용할 수 없다.
- 결정 M41-A: DB 전체 재작성/Markdown→JSON 일괄 변환/기동 중 자동 이전 대신 동결된 v0 백업을 읽고 독립 백업 및 별도 복제본에 추가 스키마만 적용한다. 원래 세 테이블과 모든 저장 바이트·기존 링크 그대로, 모든 과거 rev에 markdown 메타데이터 1건, receipts 0건. 변환 불가 문법도 원형 보존. #39 codec은 읽기 전용 분류(통계 및 이유)에만 쓰며 결과·경고·위치로 원본을 대체하지 않는다. 이후 서식 전환은 #43 명시 작업.
- 결정 M41-B: 정확히 허용한 v0 DDL/타입/인코딩/관계 및 v1 허용 데이터만 이전한다. v0는 태그 정리 후 500자 초과를 저장할 수 있었고 v1은 거부한다(원장 I40-F02/F03). NULL rev, 고아, 해시 변형, 손상 UTF-8, 정수 안전 범위 위반도 가능하다. 발견 시 원본과 독립 백업을 유지하여 BLOCKED; 절단/정규화/자동 복구/강제 활성화 금지. 호환 계약 확장이 필요하면 별도 Owner 결정 및 V03 재검증. rev 간격은 결손으로 추정 수정하지 않고 보고·판정 대기. 저장 당시 이미 바뀐 값은 복원 범위 밖.
- 결정 M41-C: 데이터베이스 전환과 배포를 분리한다. 실제 운영 데이터·볼륨·.env·태그·이미지는 변경 금지. 0.1.0 digest는 [운영 가이드](../../solo/OPERATIONS.md)대로 유지. #48의 V12와 별도 Owner 승인 전 운영 쓰기/활성화/교체 없음. PostgreSQL, 초안 서버 저장(#44), 첨부/자산(#46), rich 공유(#45), #24 실제 Windows 및 #26~28 후보 Gate는 별도.

## 2. 모듈 경계와 CLI 계약(예정)

| 단위 | 책임 |
|---|---|
| solo/migration/cli.mjs | 명시 경로와 operation만 수용, 오류 코드·정제 요약, 기본 dry inspection, 서버/LLM/네트워크 사용 없음 |
| solo/migration/source.mjs | clean v0 백업의 readOnly 연결, 일관 snapshot, typed 행·바이트·스키마·공간 사전검사, 원본 지문 |
| solo/migration/engine.mjs | SQLite backup API, 별도 staging, 공유 DDL helper, 배치/재개, 작업 상태 및 fsync, 후보 생성 |
| solo/migration/verify.mjs (또는 독립 Python oracle) | 구현 변환기 및 hash helper와 독립적인 전수 비교, 차이의 종류/수, 승인용 정제 결과 |
| solo/migration/rehearsal.mjs | 격리 후보 생성, read-only 검사, 쓰기 전/후 복귀 검증, 영수증/공유 부활 검증 |
| solo/schema.mjs | 기존 DDL 상수와 migration-only 검증 재사용 경계; 일반 connect/validateDatabase의 active/무결성 강제 유지 |
| solo/tests/migration/ | 고정 v0 DDL과 독립 기대값, worker/kill/오류 주입, Python oracle 및 격리 기동 |

명령명은 구현 후 확정하며 현재 미존재:
- `node migration/cli.mjs inspect --source <clean-v0-backup> --job-dir <private-dir>`: source를 readOnly로 열고 보고; 경로 자체/원문/키는 stdout 금지. 정확한 스키마, PRAGMA, 행 통계, 가용 용량, 이유별 원문 유지/차단 보고.
- `... prepare --source <clean-v0-backup> --job-dir <private-dir>`: 독립 백업 + staging에 snapshot. 동일 파일·same inode·symlink·hardlink alias·대상 존재·운영 path/volume·비전용 경로 거부. 작업 디렉터리 0700/파일 0600, umask 077; source는 read-only mount 권장. 소스 세대/manifest, tool/source SHA, lock/codec version, schema fingerprint, batch size, job ID를 고정.
- `... migrate --job-dir <private-dir>` / `... resume --job-dir <private-dir>`: 동일 job과 immutable snapshot에서만 backfill. 강제 종료 후 SQLite 자체 저널 복구는 staging에만. source·백업·경로·도구 drift, 예상하지 못한 marker/row/checkpoint에서 중단.
- `... verify --job-dir <private-dir>`: 독립 비교와 DB 검증을 수행하고 verified 상태 기록. `... rehearsal --job-dir <private-dir> --target <new-isolated-path>`: 별도 복제본을 테스트용 active로 만들고 기존 제품 read/ready/API/Docker를 격리 점검한다. 일반 사용자 운영 활성화 명령은 범위 밖. 실행 플래그로 safety를 우회할 수 없게 한다.
- status/summary는 phase, 안전한 reason code, counts, duration, storage usage, exit를 제공(예: 0 success, 2 invalid/admission, 3 mismatch/drift, 4 IO/lock, 5 verification BLOCKED). 실패/미실행시 성공 receipt 금지. 실제 기기/경로/키/본문/개별 해시는 private evidence에만 저장한다.

## 3. 이전 알고리즘과 내구성

1. **입력 경계**: #41은 합성 또는 Owner가 별도 승인한 보호된 격리 백업만 받는다. live DB 및 hot journal 입력은 거부한다. immutable URI는 live WAL을 무시할 수 있어 실제 행 조회에 사용하지 않는다. 운영 동결·snapshot 생성은 #48에서 별도 승인. 일반 readOnly SQLite snapshot 및 backup API로 sidecar와 logical state를 일관되게 취급한다. 원본 파일/sidecar 변경 전후 비교; source file/dir write, checkpoint, journal recovery 금지. 필요시 v0 도구로 만든 clean backup을 별도 제공받고 원본에서 recovery하지 않는다.
2. **사전 검사**: UTF-8, user_version=0, 정확히 허용한 세 테이블/PK/FK/unique 인덱스/열과 불필요한 trigger/view/추가 객체 없음. sqlite_schema/sql과 PRAGMA table_info/index/foreign_key_list를 대조한다. integrity_check 전체 결과 ok, foreign_key_check 0건. 키는 안전 정수(+), rev/updated/expires 타입 검사, NULL 구분, 외래키, parent cycle/trashed parent 금지, 휴지통 parent NULL/링크 없음, 최신 rev=max 및 실제 존재, 링크는 해당 역사 rev(현재일 필요 없음); 만료되었어도 행 그대로. BLOB/typeof 및 raw UTF-8 라운드트립 검사(title/body/tags/hash); 길이/정수/NUL/invalid UTF-8 위반은 fail closed. v0 schema의 nullable 키는 별도 거부. empty DB 허용.
3. **스냅샷/독립 백업**: 파일 SHA-256, 정렬된 logical manifest(테이블/열/type/NULL marker/length/value의 충돌 없는 length-prefix framing, raw UTF-8 BLOB, integer exact decimal) 및 schema fingerprint. BEGIN read snapshot → SQLite backup → 일치 대조 → 별도 경로에 완성본 exclusive publish(동일 FS 임시 파일, fsync file 및 directory; 지원 불가 시 BLOCKED). 원본과 backup을 별도 inode로 관리, backup 재검증 및 변경 금지, 충분 공간 산정(원본·백업·스테이징·저널·검증 사본 및 여유). 디스크 부족 시 원본 불변 및 미완성 경로만 남김.
4. **스테이징**: 백업에서 또 다른 독립 clone 생성, 원래 세 테이블 무수정. v1에서 사용하는 정확 DDL을 공유(중복 정의 금지), 신규 3개 테이블 및 user_version/marker copying은 한 transaction. v0의 실제 sqlite_schema 문자열과 v1 exact DDL이 다르면 원인 확인 후 차단; 무조건 schema 재작성이나 기존 validator 완화 금지. marker name solo/source_manifest/tool_version, last_id/last_rev 둘 다 NULL 또는 동일한 실제 완료 키. 외부 manifest는 job 경계·버전·경로/소유권·backup fingerprint 고정; phase/cursor 권위는 DB. 외부 요약 stale은 DB를 검증한 뒤 재생성하고 우선 적용 금지.
5. **batch**: (id,rev) 오름차순 keyset pagination, 한 배치당 최대 100건 또는 8MiB(큰 1행도 처리, 실제 최적화 측정). raw BLOB로 body_sha256, version_content(kind=markdown, 나머지 4 nullable 속성 NULL, body SHA) 추가. original versions에는 INSERT/UPDATE/DELETE 0, receipts 0. 기존 행의 모든 열·hash가 동일할 때만 skip; INSERT OR IGNORE/REPLACE 금지. 누락 prefix, cursor 뒤 이례 행, mismatch와 extra row는 중단. cursor update와 행 삽입 같은 BEGIN IMMEDIATE/COMMIT. pre/post commit kill 후 다시 전체 prefix·manifest 및 체크포인트 대조. 원본/backup 변경이나 concurrent job owner lock 충돌은 fail closed; 잠금 해제는 프로세스 부재/소유 증적 확인 후 명시적 처리(자동 stale 삭제 금지).
6. **검증 및 승격**: copying→verified는 independent oracle + stage validator의 완전 성공, 전체 typed row/원문/관계·content 일치, receipt 0, 신규 rev 0. 일반 v1 validateDatabase는 active만 허용하므로 migration-only helper로 phase를 명시적으로 확인하고 동일 무결성 검사를 재사용; 일반 connect/ready는 copying/verified를 그대로 거부. 검증 후 변화(backup, staging, tool, marker, 외부 writer) 시 verified 무효. 검증 완료 stage는 원본 이름에 덮어쓰지 않고 별도 테스트 clone의 transaction에서 marker active로 바꾸고 v1 validateDatabase + 독립 재검증 후에만 배타적 공개(파일/dir fsync). 실제 서버는 기본 쓰기 가능하므로 read-only 점검은 DB readOnly 및 쓰기 거부 adapter/격리 smoke로 증명하고 일반 서버는 disposable active clone에만 기동; #48의 운영 읽기→쓰기 Gate를 대신하지 않음. 중단 후 partial 파일과 verified/active를 혼동하지 않으며 검사 성공 marker 자체를 승인으로 취급하지 않는다.

## 4. 독립 검증·복귀 계약

Oracle: 별도 Python sqlite3 read-only snapshot(또는 독립 구현), CAST(TEXT AS BLOB), typeof, sorted primary key로 세 원본 테이블의 모든 key/value/type/length와 bytes 양방향 대조; SHA-256은 독립 라이브러리. expected version_content는 v0의 모든 (id,rev) 기준으로 직접 계산하고 receipts 0, schema/cursor/phase 별 검사. fixture 기대값을 이관 코드로 생성하지 않는다. current/rev count, trash, valid/expired link와 동일 기준시각을 분리한다. 문제 행 원문과 해시/키는 공개하지 않는다. 비교기 자체의 false negative는 본문 1 byte, 메타 1필드, 관계, 고정 링크 대상/해시/만료, 누락/추가 행 및 checkpoint 조작 음성 검사로 검증한다.

- **일반 이전**: 링크 row/hash/rev/expires 원형 보존, 합성 키로 이전 고정 rev 반환 내용 확인. 만료·회수·휴지통 키는 404. raw 공유 정보로 실제 URL 생성 금지. **재해 복구**: 기존 v1 backup.mjs restore=true 별도 빈 경로에서 links 0, 기존 키 404, 신규 발급만 허용; normal clone과 혼동 금지.
- **쓰기 전 복귀**: 후보 중지, 원본 백업 재검증, 원래 v0 호환 이미지+원래 복제본으로 격리 복귀. 대상에 신규 version/receipt뿐 아니라 move/trash/recover/share/revoke 등 버전 없는 쓰기도 0임을 기준 manifest로 확인. 두 writer 금지. 실제 운영 원본과 digest는 변경하지 않는다.
- **쓰기 후 복귀**: synthetic active v1에서 rich 저장 및 receipt, move/trash/recover/share/revoke를 발생시킨 후 write 차단/양쪽 snapshot 보관. 이전 0.1.0/v0는 호환 불가; 직전 v1 호환 이미지(검증된 0.2.0 exact 또는 동일 contract 수정 빌드)로 새 clone 재기동 또는 read-only 보류. 모든 최신 내용, JSON payload, 과거 rev, metadata, receipt replay와 공유 회수 상태를 전체 대조; 링크 부활·유실 0. disaster restore와 continuity copy 구분. 호환 빌드가 없거나 future #44 drafts까지 보존 못하면 최초 운영 쓰기 자체를 #48에서 차단. v0 downgrade, 운영 덮어쓰기, 과거 snapshot으로 새 쓰기 폐기하는 대안 금지.
- 목표 RPO 0(승인된 동결 snapshot/신규 쓰기 보존 기준); RTO는 실제 경과·추가 용량 측정 후 Owner 운영 창 결정, 임의 목표 통과 처리 금지. 독립 read-only QA는 소스/음성 fixture/검증 결과와 gate를 검산하며 미확보 시 BLOCKED.

## 5. 공급망 및 문서 변경 경계
기존 Node 24 SQLite/crypto/fs 및 Python 독립 검증을 우선; 신규 npm 의존성 불필요. 실제 제품 패키지 변경은 #41 구현에서 scope 결정. CLI는 로컬 도구를 기본으로 하고 컨테이너 내부 제공이 필요하면 Dockerfile COPY/전용 allowlist/check-docker 런타임 파일 목록과 SHA 대조를 함께 변경, 쉘 없는 scratch 런타임·UID 1000·비루트·read-only root·network none 유지. 검증 도구를 production에 불필요하게 포함하지 않는다. 단순 재귀 wildcard로 실데이터 포함 금지. #48에서 제공물 포함 여부와 실제 반입/검증을 재확인한다. 제품 이미지 게시·운영 교체 승인 아님.

## 6. 구현 결정과 검증 경계

앞의 예정 명령 대신 [실제 운영 안내](../../solo/OPERATIONS.md)와 [구현·검증 기록](../exec-plans/active/ISSUE_41.md)을 사용한다. Linux에서 잠금과 backup을 함께 관리하기 위해 [Python CLI](../../solo/migration/cli.py), [파일 경계](../../solo/migration/files.py), [배치와 복귀](../../solo/migration/engine.py)를 선택했다. [독립 Node 대조](../../solo/migration/oracle.mjs)는 Python manifest·hash 구현을 호출하지 않는다. 스키마 계약은 [공통 DDL](../../solo/schema.mjs)에서 가져오며 테스트 입력은 v0 소스와 별도 고정 DDL로 생성한다. 신규 패키지나 서버 API는 없다.

- 동결본과 백업에는 rollback journal 모드의 SQLite RESERVED 바이트에 Linux OFD 공유 잠금을 잡고 읽기 트랜잭션을 연다. 작업 디렉터리 flock은 프로세스 종료 시 커널이 반환한다. stale 파일을 삭제하지 않는다. stage는 BEGIN IMMEDIATE와 data_version으로 외부 변경을 검사한다. journal 복구는 이 파일에만 허용한다.
- job.json은 입력·백업·stage 식별자와 시각, DDL·도구·빌드 codec·lock SHA-256, 런타임 버전과 배치 크기를 묶는다. marker의 tool_version에 작업 기록 지문을 결합한다. 진행 위치는 SQLite가 결정한다. verified.json은 대조 완료 뒤 별도로 stage 지문을 고정한다. 중단 시 검증을 다시 수행한다.
- candidate.json과 before.json 또는 after.json으로 출력 세트 전체의 완료를 확인한다. 일반 예외에는 이번 호출의 inode만 회수한다. SIGKILL 뒤 잔여 파일이나 완료 기록 없는 출력은 격리한다. --check를 먼저 수행하는 브라우저·Docker 실습 경로에서만 사용한다. 현행 서버와 0.1.0 자체에는 이 기록에 대한 강제가 없다. 실운영 접근 차단과 프로세스 전환은 #48에서 별도 검증한다.
- 동일 계정이 모든 파일과 지문을 일괄 다시 쓰는 경우의 진본 인증, 실운영 용량·시간, 하드웨어 장애 또는 디스크 분실 대비는 이 도구가 보장하지 않는다. 보호된 외부 백업과 접근 제한을 유지한다.
