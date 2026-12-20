# 이전 계획 · 모든 Markdown 버전과 상태 보존

[설계](ADR-0037-document-model.md) · [검증](SOLO_37_VALIDATION.md) · [저장 계약 #40](https://github.com/planner77/bm_webeditor/issues/40) · [이전 도구 #41](https://github.com/planner77/bm_webeditor/issues/41)

**무손실 기준**은 이전 직전 SQLite에 실제 저장된 모든 본문 바이트와 메타데이터·키·관계를 그대로 읽을 수 있다는 뜻이다. 이미 저장 전에 삭제되거나 변환된 정보는 복구 대상에 포함할 수 없다. 모든 문법이 서식 편집으로 변환된다는 보장과 구분한다. 이 문서는 실행 계획이며 운영 DB에 적용할 스크립트가 아니다.

[#40 저장 상세 계약](SOLO_40_PERSISTENCE.md)은 DDL, API 호환/receipt 및 v0 기동 거부을 구체화한다. #40에서는 fresh/합성 격리 DB만 검증한다. 전체 backfill·active 승격·운영 전환은 #41/#48 및 별도 승인 범위이며 자동 기동 이전을 허용하지 않는다.

## 1. 스키마 확장

[기존 스키마](ADR-0034-storage-context.md)의 books, versions, links 열을 변경하거나 재작성하지 않는다. SQLite에 아래 테이블을 추가한다. #40은 [실행 DDL](../../solo/schema.mjs)과 [영수증 무결성 열](SOLO_40_PERSISTENCE.md)을 신규 파일에만 적용한다. 새 문서 저장은 전환 완료 이후에만 허용한다. DB 스키마 세대는 문서 스키마 버전과 구분한다.

```sql
CREATE TABLE version_content (
  id INTEGER NOT NULL,
  rev INTEGER NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('markdown','rich')),
  schema_version INTEGER,
  payload TEXT,
  body_sha256 TEXT NOT NULL CHECK(length(body_sha256)=64),
  payload_sha256 TEXT,
  projection_version TEXT,
  PRIMARY KEY(id,rev),
  FOREIGN KEY(id,rev) REFERENCES versions(id,rev),
  CHECK (
    (kind='markdown' AND schema_version IS NULL AND payload IS NULL
     AND payload_sha256 IS NULL AND projection_version IS NULL)
    OR
    (kind='rich' AND schema_version IS NOT NULL AND schema_version>=1
     AND payload IS NOT NULL AND payload_sha256 IS NOT NULL
     AND length(payload_sha256)=64 AND projection_version IS NOT NULL)
  )
);
CREATE TABLE migration_state (
  name TEXT PRIMARY KEY NOT NULL,
  source_manifest TEXT NOT NULL,
  tool_version TEXT NOT NULL,
  last_id INTEGER,
  last_rev INTEGER,
  phase TEXT NOT NULL CHECK(phase IN ('copying','verified','active'))
);
```

- 모든 과거 버전에 kind=markdown인 행 1개를 추가한다. payload에 재파싱 결과를 저장하지 않는다. 본문은 기존 versions.body에 둔다. 전체 DB를 무조건 JSON으로 바꾸는 작업이 없다.
- 서식 버전은 검증한 정규 JSON을 payload에 보관한다. body에는 검색·텍스트 표시용으로 서버가 생성한 Markdown을 저장하고 변환기 버전을 기록한다. 이 값으로 서식 원본을 복구하지 않는다. 양쪽 값이 동일 트랜잭션에서 확정되어야 한다.
- v0 스키마를 읽는 동안만 기존 행을 암묵적으로 Markdown으로 간주한다. v1 활성 후 누락·불일치·해시 오류는 손상으로 판정한다. 읽기 제한과 복구 알림을 표시하고 자동 재작성·덮어쓰기를 거부한다. 미완료 복제본과 미래 DB 세대는 기동을 중단한다.
- 자동 초안은 별도 drafts(owner_scope, draft_key, session, base_rev, seq, kind, payload, updated)로 설계한다. 키는 앞 세 열이다. 새 문서도 독립 draft_key를 부여한다. 본문 외에 제목·태그·부모 변경을 포함한다. 소유권은 서버에서 정하고 공유·검색·AI 인덱스·버전 목록에서 제외한다. 정식 저장 시 동일 세션의 확정 seq 이하만 정리한다.
- 요청 재시도는 별도 receipts(owner_scope, request_id, input_hash, id, rev, receipt_sha256)에서 검사한다. 앞 두 열을 고유 키로 둔다. 모델·DB 어댑터를 분리해 향후 PostgreSQL로 이전할 때 동일 계약을 검증한다. 두 DB 전환을 이번 릴리스에 합치지 않는다.

## 2. 저장·읽기 계약

기존 POST /api의 login, list, read, get, history, version, save, create, restore, share 등은 유지한다. 서버 status의 지원 형식과 protocolVersion을 먼저 협상한다. v2 요청에는 저장 형식, 요청 ID, 기대 rev를 포함한다. 이전 클라이언트의 rev는 검증 후 baseRev로 정규화한다. 둘이 다르면 거부한다.

| 요청 | 판정과 원자성 |
|---|---|
| get/version | 소유자 확인 후 요청 버전의 kind와 content를 반환한다. 목록과 history에는 본문·JSON을 미리 넣지 않는다. 구형 클라이언트의 서식 편집 진입은 업데이트 안내와 함께 거부한다. |
| create/save | 쓰기 허가·서버 한도·권한 → 요청 ID 재시도 확인 → 기대 rev·부모·순환·형식 검증 → 파생본 계산 → 잠금 안에서 요청 ID·rev·권한·부모 재검사 → books, versions, version_content, 자산 참조, receipt 및 확정 초안 처리를 한 번에 커밋한다. |
| restore | 선택한 과거 rev와 현재 baseRev를 별도로 받는다. 원본 형식과 제목·태그·본문을 복사해 새 rev를 만든다. 현재 부모·기존 링크는 유지한다. 미지원 원본을 강제 저장하지 않는다. |
| read | 키 해시·만료·휴지통 검사 후 links.(id,rev)의 문서만 조회한다. 서식은 검증한 공개 표시 전용 트리로 투영하고 원시 payload, 내부 ID, 다른 버전, 태그·경로·자산 비밀은 제외한다. 기존 Markdown 링크의 응답과 만료 시각은 유지한다. |
| 검색·AI | 검색은 현재 공개 범위가 아닌 소유자 최신본의 title/body/tags에 한정한다. AI에는 요청 시 현재 편집본의 텍스트 파생본과 사용자가 선택한 문맥만 보낸다. 원문·추가 자료가 한도를 넘으면 범위를 다시 선택하게 한다. |
| 파일 내보내기 | 특정 rev의 원문은 서버에서 BLOB 바이트로 전달한다. CRLF·BOM 변환과 자동 마지막 개행 추가를 금지한다. 단일 버전 교환 파일은 [전용 파일 계약](ADR-0037-document-model.md)을 따른다. |

동일 requestId와 동일 입력은 최초 결과를 반환하며 새 rev를 만들지 않는다. 같은 ID로 다른 입력, 오래된 rev 또는 변환 동의 누락은 409다. 미지원 서식·참조는 422, 한도 초과는 413, 저장 불가는 503으로 구분한다. 원문 폴백 저장이나 자동 절단은 없다. 현행 한도는 요청 3,200,000바이트, 제목 180·태그 500·본문 500,000 UTF-16 코드 단위, AI 본문 60,000이다. 서식 요청은 JSON 한 번만 보내고 파생 텍스트 한도도 적용한다. 기존 원문이 변환 후 한도를 넘으면 원문 모드를 유지한다. Nginx 요청 제한과도 대조한다.

## 3. 작업 순서와 중단 조건

| 단계 | 실행할 일 | 통과 기준 |
|---|---|---|
| A. 조사 | 전용 읽기 연결에서 SQLite encoding·열·제약·인덱스·무결성·외래키·저장 공간 확인. 전체 책·버전·링크, 휴지통, 최대 크기 및 구문 예외 집계 | NULL·중복·고아·순환·누락·잘못된 최신 번호가 0건. 예외는 원본을 건드리지 않고 별도 조사 |
| B. 리허설 | 백업 API로 만든 스냅샷과 격리된 새 볼륨만 사용한다. 이미지 digest, 도구 버전, 데이터 지문, 예상 시간·최대 디스크 사용량 기록 | 백업 독립 보관 및 복구 실증. 공간·시간 목표를 Owner와 확인하고 부족하면 중단 |
| C. 최종 동결 | 사용자 저장·초안 처리 후 생성·수정·복원·이동·휴지통·공유 발급/회수·백그라운드 쓰기까지 중단한다. 이전 프로세스 종료 후 최종 스냅샷과 지문 재생성 | 시작 전과 완료 전 원본 지문 동일. 운영 원본은 읽기 전용 보존 |
| D. 복제본 확장 | 원본과 다른 빈 경로에 SQLite backup API로 만든 복사본을 열고 외래키를 활성화한다. (id,rev) 순으로 배치 처리한다. | 동일 키·지문은 건너뛰고 불일치는 즉시 중단. 버전별 추가 행과 체크포인트가 같은 트랜잭션에서 확정 |
| E. 검증 | 아래의 전수 대조와 독립 검토, 새 프로그램의 읽기 전용 점검을 수행한다. 재개는 같은 원본·도구·세대의 복제본만 허용 | V04·V05의 차이 0건, 원문 유지 건수와 제한 사유 일치. 재실행 신규 행 0건 |
| F. 전환 | Owner가 승인한 점검 창에서 활성 세대·배포 이미지·볼륨을 짝지어 전환한다. 먼저 읽기만 점검한 후 별도 결정으로 쓰기를 허용한다. | 이전 프로그램의 접속 차단, 단일 writer, 고정 버전 공유·이력·원문 확인. 첫 쓰기 시각과 rev 기록 |

`copyDatabase(source,target,true)`는 [현재 백업 도구](../../solo/backup.mjs)에서 links를 삭제한다. **일반 이전에는 restore 모드를 쓰지 않는다.** 복제본 점검은 네트워크에서 격리하고 기존 공유 키를 실제로 수집하지 않는다. 운영에서는 link 행 비교와 승인된 합성 링크로만 확인한다. 재해 복구는 기존 정책대로 모든 링크를 폐기한다.

## 4. 전수 대조

동일한 파일의 물리적 DB 해시는 스키마 변경 전후 달라질 수 있다. 독립 검증기가 행을 기본키 순서로 읽고 열 이름·SQLite 자료형·NULL 구분·바이트 길이·실제 바이트 순으로 비교한다. 본문은 `CAST(body AS BLOB)`으로 읽고 디코딩 전 길이와 SHA-256을 산출한다. CRLF, BOM, 공백, 한글 자모, 결합문자에 정규화를 적용하지 않는다. 텍스트 인코딩이 예상과 다르면 전환을 멈춘다.

- books는 id, parent, rev, trashed 전 열, versions는 (id,rev), title, body, tags, updated 전 열, links는 id, rev, hash, expires 전 열을 양방향으로 비교한다. 새 버전·누락 키·중복 키·필드 차이와 버전별 원본 해시 불일치가 각각 0이어야 한다. 빈 DB도 허용한다.
- 모든 버전에 version_content가 정확히 1개 있어야 한다. 기존 버전 중 rich로 표시된 행과 고아 추가 행은 0개다. 현재 버전은 해당 문서의 마지막 rev와 일치해야 한다. 과거 이력의 간격이 발견되면 자동 재번호 없이 원인을 검토한다.
- 링크는 대상 버전과 만료 기준 시각을 고정해 비교한다. 작업 중 시간이 지나 자연 만료된 링크와 행 손실을 구분한다. 복원 검사에서는 links=0을 별도 기대값으로 사용한다.
- 이슈와 공개 문서에는 합성 자료와 집계만 남긴다. 실제 키별 대조표, DB·백업, 본문 지문, 링크 해시 및 실제 운영 경로는 보호된 로컬 위치에만 둔다.

## 5. 복귀

**새 쓰기 전**에는 후보를 중지하고 동결한 원본과 이전 이미지로 되돌린다. 두 writer가 한 볼륨에 접근하지 않도록 확인한다. 공유 회수 등 쓰기가 한 건이라도 있었다면 이 절차를 사용할 수 없다.

**새 쓰기 후**에는 즉시 쓰기를 막고 양쪽을 별도 백업한다. 신규 JSON과 초안을 이해하는 직전 호환 빌드로 새 DB를 읽거나, 그런 빌드가 없으면 읽기 제한 상태에서 수정 빌드를 준비한다. 0.1.0을 새 DB에 연결하거나 이전 백업으로 덮어쓰지 않는다. 변경된 모든 버전과 공유 해제·이동·삭제·초안을 대조하고, 새 쓰기 보존이 실증된 경로로만 재개한다. 이를 리허설할 수 없으면 최초 쓰기를 승인하지 않는다.


## 6. #41 격리 구현과 복귀 절차
[사용자 명령과 중단 대응](../../solo/OPERATIONS.md)에서 합성 예제로 실행한다. 쓰기 전에는 후보 지문과 원본 대조 뒤 v0를 복제한다. 쓰기 후에는 두 세대를 보관하고 새 v1 복제본의 모든 열과 기존 이력을 검증한다.
[전용 이전 도구 상세 계약](SOLO_41_MIGRATION_TOOL.md)과 [V04/V05 Work Packet](../exec-plans/active/ISSUE_41.md)을 적용한다. [운영 전환 결과](../exec-plans/active/ISSUE_48.md#030-운영-전환)를 참조한다. 동결 v0와 0.1.0을 보관하고 #41은 clean 백업과 격리 복제본에만 적용한다. 원래 세 테이블 전수 대조, cursor/transaction, independent oracle, copying→verified 및 disposable active clone의 승격을 구분한다. v0에서 허용된 태그 초과 등 v1 비호환 데이터는 자동 수정하지 않고 이전 차단 및 Owner 판단으로 남긴다. #48의 실제 운영 동결과 전환 및 신규 쓰기 허용은 별도 승인 사항이다.

## 7. #48 점검 경계

[실행법](../../solo/OPERATIONS.md#v12-통합-검증과-복귀) · [리허설](../../solo/tests/integration/v12.py) · [인수표](../exec-plans/active/ISSUE_48.md). API 점검 전에는 정지·독점 보관 중인 v1 후보가 필요하다. WAL 헤더나 보조 파일이 있으면 검사 전 중단한다. 단일 파일 마운트가 호스트의 보조 파일을 가릴 수 있어 마운트 전에도 검사한다. 점검 모드는 읽기 전용 바인드와 SQLite readOnly·query_only, 서버와 저장소 허용 목록을 함께 사용한다. 점검 전후 봉인 지문과 전체 행을 확인하고 후보 서버를 정지한 뒤에만 다음 단계로 진행한다.

확장 DB의 복귀본은 books, versions, links, version_content, receipts, migration_state, drafts, manifests, rich_grants를 원본과 대조한다. 재해 복원에서만 links와 rich_grants가 모두 0이어야 한다. V12의 직전 호환 이미지는 이 호스트에서 검증한 로컬 빌드다. 이번 운영 장애 복구에 한해 Owner 사용 승인을 받았다. 승인된 복귀 이미지, 실제 독립 백업, 공간·시간 목표, Owner 동결 및 쓰기 승인이 없으면 운영에 적용하지 않는다.
