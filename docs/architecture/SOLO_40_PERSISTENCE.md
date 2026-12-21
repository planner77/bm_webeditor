# #40 버전 원본 저장·복원 API 구현 계약

[상위 ADR](ADR-0037-document-model.md) · [이전 계약](SOLO_37_MIGRATION.md) · [V03](SOLO_37_VALIDATION.md#v03) · [Work Packet](../exec-plans/active/ISSUE_40.md)

2026-12-20 · 분석 기준 main `6032fce93a536441547521fa723a840fddeadd95` · 구현 기준 815f50c. [실행 결과와 실패 이력](../exec-plans/active/ISSUE_40.md) 및 [실행 예제](../../solo/README.md)를 함께 참조한다. 이 계약을 포함한 0.2.0은 비공개 GHCR에 게시했다. 기존 운영은 [#39 고정 이미지](../../solo/OPERATIONS.md)를 유지한다. 기존 AC 및 #37의 결정과 #24~#28 Gate 불변.

## 1. 소스 대조와 설계 결정

| 설계 착수 당시 파일/기능 | 재사용 및 변경 근거 |
|---|---|
| [store.mjs](../../solo/store.mjs) | SQLite BEGIN IMMEDIATE/COMMIT/ROLLBACK, rev 검사, 계층·휴지통·공유 고정 rev를 유지. 현재 모든 버전은 versions.body TEXT, restore가 title/body/tags를 다시 정규화하고 INSERT한다. 신규 형식 메타데이터·영수증·무손실 복사·오류 분류 필요. 부모 탐색 순환/고아 및 rev overflow 방어. |
| [database.mjs](../../solo/database.mjs) | run(op,data), ready(), close() 비동기 호환 인터페이스 유지. SQL은 SQLite 어댑터 안에서만. PostgreSQL 미구현·잘못된 DB_DRIVER 거부 유지. |
| [server.mjs](../../solo/server.mjs) | POST /api, Origin, cookie, 로그인·공개 read 분기, no-store/CSP, 요청 3,200,000바이트 유지. 현재 Buffer.toString + JSON.parse는 invalid UTF-8/중복 키를 놓칠 수 있으므로 엄격 입력 경계 보완. status 협상 및 안전 오류 코드. |
| [backup.mjs](../../solo/backup.mjs) | SQLite online backup/배타적 새 파일/무결성 검사 및 재해 복원 links 삭제 유지. v1 의미 무결성/receipt까지 대조. 일반 복제(links 유지)와 재해 복원 분리. |
| [app.jsx](../../solo/app.jsx) | 구형 UI는 doc.body를 표시하고 doc 전체를 save에 전송. textarea 개행 변환 위험. Markdown 요청/응답 호환 유지, rich get/version/save/restore는 구형 경로에서 명시 거부. UI rich 편집은 #43, rich 공유/AI/export는 #45. |
| [#38 모델](SOLO_38_MODEL.md), [#39 변환](SOLO_39_MARKDOWN.md) | validateDocument/canonicalJSON/ModelError 및 readMarkdown/손실 경계 재사용. 원본은 모델의 canonical JSON, Markdown 파생본은 복원 경로가 아님. #38/39의 모델 및 codec API를 복제하지 않는다. |
| [build.mjs](../../solo/build.mjs), [Dockerfile](../../solo/Dockerfile), [허용 목록](../../solo/Dockerfile.dockerignore), [check-docker.py](../../solo/check-docker.py) | 현재 독립 모델/codec이 런타임 이미지에 없음. 새 서버 소비 경로는 실제 번들/스키마/파일 포함 및 독립 실행을 검증. scratch/nonroot/오프라인/고지 유지. |

대안: 기존 versions에 kind/payload를 직접 추가하면 기존 schema·구형 코드 계약 변경, DB 전체 JSON 변환이면 원문 손실 위험. **별도 version_content 및 receipts**를 유지한다. 복원은 현재 rev 변경이나 과거 행 수정 대신 새 rev append. CRDT/OT 실시간 협업 대신 낙관적 revision 충돌 방지(개인 사이트의 여러 탭); 자동 병합은 범위 밖.

## 2. 데이터 계약 및 DB 세대

[기존 DDL](SOLO_37_MIGRATION.md#1-스키마-확장)의 books/versions/links를 그대로 유지하고 version_content와 migration_state를 재사용한다. schema_version은 문서 문법 세대이며 DB 세대와 protocolVersion이 아니다. [실행 DDL](../../solo/schema.mjs)의 추가 영수증:

```sql
CREATE TABLE receipts (
  owner_scope TEXT NOT NULL,
  request_id TEXT NOT NULL,
  input_hash TEXT NOT NULL CHECK(length(input_hash)=64),
  id INTEGER NOT NULL,
  rev INTEGER NOT NULL,
  receipt_sha256 TEXT NOT NULL CHECK(length(receipt_sha256)=64),
  PRIMARY KEY(owner_scope,request_id),
  FOREIGN KEY(id,rev) REFERENCES versions(id,rev)
);
```

- owner_scope는 서버가 부여하는 고정 Solo 단일 소유자 범위(세션 토큰 아님); 재로그인·재시작에도 동일. requestId는 UUID 또는 [A-Za-z0-9_-] 1~64자, 클라이언트가 논리적 저장 1건마다 새로 생성. 무단 정리/TTL 금지; 용량은 후속 정책. input_hash는 요청 op와 검증된 입력(id/baseRev/restore source/parent/title/tags/형식/원본/전환 동의 등)을 타입 구분 가능한 결정적 JSON으로 SHA-256. MD 문자열은 재정규화하지 않는다. 키 순서·별칭 rev 정규화는 명시. 동일 요청 재생은 최초 결과의 id/rev 및 해당 불변 버전(현재 book 상태를 반환하지 않음). 최초 응답 형식도 동일 계약으로 제한하여 변동 메타데이터를 포함하지 않는다.
- 활성 v1에서 모든 versions 키에 version_content 1행, MD는 payload/schema/projection 관련 NULL, rich는 canonical payload + SHA-256 및 schema_version=1 + 서버 projection_version. body_sha256은 실제 저장된 UTF-8 바이트의 지문. FK 활성, 버전과 receipt는 append-only. 새 DB는 세대와 활성 marker를 한 트랜잭션에서 생성. 기존 v0는 기동을 거부한다. 정상 서비스는 active v1만 허용한다. 기존 운영 v0는 이전 이미지로 유지한다. 자동 DDL·백필·active 승격 금지. 복제본의 copying/verified 상태 및 미래/불명 세대는 정상 쓰기/ready 거부. #40은 임시 fresh v1, 독립 합성 v0/active fixture에서만.
- active v1의 누락/고아/형식·해시 불일치, 최신 rev 불일치는 손상. 시작/복원 시 무결성 및 의미 대조, 접근 시 대상 지문 재확인; 정상 반환/재저장 금지. 서버 로그에 원문을 남기지 않는다. 알 수 없는 미래 문서 스키마는 소유자 제한 읽기/원본 다운로드만 허용(해시·권한 확인된 원시 payload), 변환/restore 금지; DB 미래 세대는 기동 거부.
- rich projection은 서버가 버전 고정 순수 함수로 생성하는 검색 가능한 안전 Markdown 텍스트. #39의 사용자 내보내기(reviewMarkdownCopy)는 전환/사본 검토용이며 실패 가능한 사용자 사본과 DB 검색 projection을 혼동하지 않는다. 본문 순서·제목·목록·표 셀 표시 텍스트·alt를 보존, 링크 주소/자산 ID/실행 HTML은 넣지 않고 Markdown 활성 구문을 이스케이프한다. 500,000 UTF-16 단위 초과는 413, 자동 절단 금지. 검색은 title/body/tags 기존 최신본 경로 유지. projection 독립 기대 fixture를 수작업 작성. rich 원본은 projection에서 재생성하지 않는다.
- 새 자산/외부 표 참조는 #46의 resolver 권한 검증이 준비되기 전 422. syntactically valid 참조라도 실제 권한 미검증이면 저장 거부. 교환/읽기/복원 중 원본의 참조를 임의 제거 금지. 실제 rich 공유·AI 소비는 #45까지 차단한다.

## 3. API 상세 (POST /api 유지)

status는 인증 후 protocolVersion:2, DB/형식 capability 및 rich UI/공유 비활성 상태를 반환하도록 확장한다. 기존 model 필드 유지. legacy 응답/오류는 기존 클라이언트가 이해하는 형태를 유지(공개 read의 title/body/rev/updated 4필드). 요청 protocolVersion 미지정은 legacy; 미지원 명시 버전은 422. v2 envelope는 op별 필드 allowlist, 명시 형식, requestId, baseRev 사용; 기존 rev 별칭이 함께 오면 동일해야 한다. 인증/Origin 검사 후 소유자 op dispatch. raw UTF-8 fatal decoding 및 bounded duplicate-key 검출(escaped 동등 키·중첩·문자열 내 인용문 구분, 깊이 제한), JSON malformed 400; 검증 후 가용 모델 API 사용. body가 없는 metadata 변경 vs 빈 본문은 분리. 기존 MD 쓰기 한도·title/tags 입력 정책 유지.

| op | v2 입력/반환 계약 | legacy 및 제한 |
|---|---|---|
| create | requestId, parent, title, tags, content={kind:'markdown',source:string} 또는 {kind:'rich',document:bm.document}. baseRev 생략(또는 명시 0만 허용); rev1. | 기존 body 저장 그대로. requestId 없는 legacy는 동일 요청 정확 재시도 보장 불가, 별도 표시. |
| save | id, baseRev, requestId, title,tags,parent, content 또는 명시 metadataOnly:true. 현재 형식 유지; MD→rich만 명시 convert:true + #39 readMarkdown로 해당 base 원문의 지원 여부 확인 후 사용자 비교 승인. | legacy rich 대상 쓰기 409; MD metadata-only는 원본 DB body 그대로 복사, 기존 UI가 보낸 변경 없는 body도 바이트 일치. 명시적 정규화와 미편집을 혼동하지 않음. rich→MD 일반 save 금지, #39 별도 사본만. |
| get/version | id, version(후자) → rev, title,tags,updated, content:{kind,source/document}, 필요한 소유자 metadata. MD 원본 UTF-8 byte 정확. | Markdown 기존 형태 유지, rich는 명시 업데이트 필요 오류(409), projection을 편집 원본처럼 반환하지 않음. |
| restore | id, baseRev, version(복원할 rev), requestId. 선택 rev의 title,tags,body,kind,schema,payload 및 지문을 그대로 복사, updated 새 값; 현재 parent 유지. v2는 MD↔rich 복원 허용, source 검증 실패/미지원이면 거부. | legacy는 현재와 복원 대상 모두 MD일 때만. 기존 trim/tags 재정규화 없이 복사. 고정 공유 행 불변. |
| list/history | 기존 목록 유지, v2에 kind/schema만 필요한 경우 추가. 본문·payload·receipt·링크 hash 미포함. | 기존 필드 유지, rich 검색 projection은 owner only; 목록에서 rich 열기 요청은 제한 안내. |
| share/read | MD 링크 기존 응답/만료 유지. 현재 rich 신규 공유 거부(422), 기존 MD 과거 고정 링크는 현재 rich 여부와 무관하게 읽기. rich 공개 read는 #45 전 fail-closed; 휴지통·기한·회수 확인. | 공개 응답에 payload/태그/경로/id/receipt 불포함. 읽기 요청은 기존 링크 키 외 정보를 신뢰하지 않음. |
| trash/recover/revoke/assist | 기존 동작 보존, 읽기 전용 DB의 변경 op 차단. 기존 링크 폐기 유지. | rich 전용 assist/렌더링/내보내기는 #45. 기존 AI는 명시적 사용자의 MD 입력만, DB payload 자동 전송 없음. |

오류: 400 malformed/필드/legacy 입력, 401 인증, 403 Origin/권한, 404 미존재/만료 링크, 409 stale rev/requestId 재사용 입력 불일치/형식 미인지·전환 동의 부족, 413 한도, 422 신규 미지원 형식·참조, 503 lock/busy/저장 불가·손상(정제 메시지). ModelError의 제한된 code/path만 제공(비밀/SQL/원문 노출 금지). 기존 오류 호환 테스트 유지. 응답 소실 시 v2는 같은 requestId로 재요청, 이미 commit이면 최초 id/rev 반환.

## 4. 트랜잭션 순서

1. 인증·한도·필드·모델 검증, normalized command/입력 지문 준비. 변환 및 projection 위험을 검증. 네트워크 호출 금지.
2. BEGIN IMMEDIATE 후 동일 owner/requestId 조회(현재 rev 검사보다 먼저). 동일 지문이면 원본 rev 결과 재생; 다른 지문 409. receipt 없을 때 현재 book/rev/형식/parent·순환/trashed 및 필요한 source 원본 해시 재검사. rev는 양의 안전 정수이며 새 번호도 검사. 의도치 않은 공백·개행 변경 방지.
3. 새 문서라면 books 생성, 아니면 조건부 UPDATE ... WHERE id=? AND rev=? 및 영향 1건 확인. versions 및 version_content 삽입, 마지막 receipt 삽입. 모든 단계 한 트랜잭션; 공유 링크는 변경하지 않는다. restore는 기존 형식·projection 및 원본 지문을 정확 복사한다.
4. commit 후 정제된 응답 반환. 오류 시 트랜잭션 전체 rollback; rollback 오류가 원인을 가리지 않게 처리하고 DB ready 재평가, 실패 지점/원본 출력 금지. commit 이후 네트워크 실패는 재시도 receipt로 해결. sleep/await/외부 요청을 SQLite write lock 안에 두지 않는다. 비동기 어댑터 계약은 유지하고 동일 원자성 의미를 후속 PostgreSQL에 전달한다.
5. test-only 실패 주입은 SQL 단계/commit 전후에 내부 의존 주입으로 제한; 생산 API나 env 토글로 노출 금지.

## 5. 기존 데이터와 패키징

- #41의 전체 이전, 링크 보존/동결/복귀는 별도. #40은 DDL·세대 검증·독립 합성 DB에서의 원본 저장/복원만 제공. 운영 볼륨·기존 DB·백업과 기존 SHA 태그는 보존한다. 후속 Owner 요청으로 latest만 0.2.0으로 이동했다. 이전 이미지의 새 v1 DB 접근 금지(구형 이미지가 새 형식을 모름); #48 전환 Gate에서 writer 격리 입증.
- 백업: read-only source integrity + 대상 snapshot integrity/의미 검증; 새 파일만 생성, 충돌 및 실패 시 오직 이번 생성 파일만 제거. 복제는 모든 행/영수증/링크 유지, 재해 복원은 links만 폐기하고 문서/버전/receipt 보존. 새로운 v1 DB의 안전한 롤백 경로는 #41/#48.
- Docker 런타임에서 #38 schema/모델·#39 codec을 호출할 수 있어야 한다. 기존 고정 esbuild와 lock을 사용하여 서버 전용 변환 모듈을 Node 24 ESM bundle로 생성(또는 동등 검증된 최소 런타임 파일 구성). node builtins 외부화, schema JSON 포함, 브라우저 bundle과 분리, 동적 로드/외부 CDN 금지. 빌드/테스트/실행 파일 및 하위 경로 허용 목록, SHA 대조, 법적 고지/SBOM 업데이트. lock/기존 비교 앱 변화 없는 방식을 우선. #34의 Docker 권한/tsconfig 회귀 및 #39 오프라인 cache 오류 재현 방지.
- 사용자가 참조하는 README/OPERATIONS에는 실제로 구현되고 검증된 v2 요청 예, 오류·재시도·복원, v0/active 세대 구분, 구형 클라이언트 제한, 복제/재해 복원 및 운영 전환 금지 안내를 갱신한다. 운영 적용 승인과 별개다.


## 6. 구현 세부와 한계

- [SQLite 세대 검사](../../solo/schema.mjs)는 새 파일을 배타 생성한다. 기존 파일은 고정된 user_version만 SQLite immutable URI로 조회한다. 세대 1이면 일반 연결에서 저널 복구 후 UTF-8, 정확한 DDL, 단일 solo/active marker, FK·무결성·계층·최신 rev와 버전별 실제 바이트를 검증한다. 빈 파일도 자동 초기화하지 않는다. #41은 현재 DDL과의 일치를 검증해야 한다. 다른 연결이 변경하면 data_version을 확인해 전수 검증을 반복한다. 큰 이력의 성능은 별도 측정 대상이다.
- [입력](../../solo/protocol.mjs)은 UTF-8과 JSON 문자열의 유니코드, 중복 키 및 컨테이너 깊이 80을 확인한다. v2는 op별 허용 필드만 받는다. 모델 깊이 32와 별개다. [모델과 변환기](../../solo/build.mjs)는 운영 의존성만 사용해 dist/codec.mjs로 묶는다. ModelError는 제한된 코드만 반환한다.
- [저장](../../solo/store.mjs)은 op, id, baseRev 또는 rev(생성 생략은 0), 복원 대상, parent, title, tags, metadataOnly, convert, kind, 본문과 payload SHA-256 순의 고정 JSON 배열을 해시한다. 원문은 정규화하지 않는다. rich는 canonicalJSON 및 [text-1 검색용 텍스트](../../solo/content.mjs)를 쓴다. 목록·인용·표를 순서대로 펼치고 표시 문자열의 ASCII 구두점을 이스케이프한다. URL 마크, 내부 ID는 넣지 않는다. 미해결 참조는 422다. Markdown 검색과 달리 구두점이 섞인 검색어는 이스케이프 영향이 있다.
- 영수증은 TTL 없이 유지한다. 설계 초안에 추가한 receipt_sha256은 JSON 배열 [owner_scope,request_id,input_hash,id,rev]의 SHA-256으로, 다른 유효 버전으로의 잘못된 연결도 검출한다. 지문은 우발적 손상 검출용이다. DB 파일에 직접 접근해 행과 지문을 함께 다시 쓰거나 삭제하는 행위를 인증하지 않는다. 파일 보호와 백업이 필요하다.
- [복제와 재해 복원](../../solo/backup.mjs)은 읽기 트랜잭션으로 복사 기준을 고정한다. 대상 디렉터리의 비공개 임시 파일에서 복사·검증·선택적 링크 폐기를 완료하고 linkSync로 최종 경로를 배타 생성한다. 강제 종료 잔여물은 [운영 절차](../../solo/OPERATIONS.md)를 따른다. 정상 DB 변경과 백업은 원격 호출 없이 동작한다.

## #48 AC4 최초 문서 열기

소유자가 로그인한 뒤 `POST /api`에 `{"op":"workspace","protocolVersion":2}`를 보내면 서버는 모델 표시값 model과 list, first, draftCount를 반환한다. 추가 필드는 받지 않는다. list는 기존 v2 목록과 같은 공개 범위의 소유자 메타데이터다. first는 휴지통을 제외한 첫 문서의 v2 get 결과다. 활성 문서가 없으면 null이다. draftCount는 소유자의 내용이 남은 초안만 센다. 세 값은 한 읽기 트랜잭션에서 계산하며 새 테이블을 만들지 않는다. 초안 본문과 세션 키는 복구 요청이 있을 때만 조회한다. 공개 read와 연결되지 않으며 미인증은 401, 점검 모드는 403, 구형 요청은 400이다. 기존 status·list·get·drafts와 저장 영수증 계약은 유지한다.

검색어가 없을 때 목록 쿼리는 본문을 검색하지 않는다. 검색어가 있으면 기존 제목·본문·태그 검색과 정렬을 유지한다. [경계별 회귀](../../solo/tests/integration/workspace.test.mjs)에서 권한, 읽기 전용, 원문과 초안 분리 및 검색을 확인한다.

## #48 AC4 기존 문서 저장과 목록 갱신

인증된 소유자는 v2 `save`와 같은 필드로 `op:"sync"`를 보낼 수 있다. [서버](../../solo/server.mjs)는 v2 필드 검사와 점검 모드 차단을 거쳐 기존 `save`를 한 번 호출한다. 생성은 여전히 `create`다. 스키마·영수증 키·원문 저장 방식과 기존 API 응답은 바뀌지 않는다.

- 응답의 `saved`는 이번 요청으로 확정된 버전이다. 동일한 요청 ID와 내용으로 `save` 또는 `sync`를 재시도해도 같은 버전을 반환한다. 같은 ID에 다른 내용을 보내거나 새 ID로 낡은 기준 버전을 쓰면 409다.
- `list`는 커밋 후 별도로 읽은 v2 목록이다. 다른 창에서 저장했다면 더 최신일 수 있다. 이 목록으로 편집 중인 버전의 기준을 올리지 않는다. 목록 장애 시 `saved`를 반환하고 `list`는 null이다. 화면은 목록만 다시 요청한다.
- [HTTP 회귀](../../solo/tests/integration/workspace.test.mjs)에서 로그인·점검·잘못된 필드·재시도·충돌·목록 실패를 확인한다.

## #53 저장본 읽기

P0는 DB 세대·DDL·영수증·공유·초안 형식을 바꾸지 않는다. [내부 조회 경로](ADR-0050-solo-ai.md#도구와-권한)는 요청별 허용 목록의 최신 저장본만 읽는다. 새 저장소 어댑터에서 이 읽기 기능을 제공하지 않으면 조회는 거절하며 일반 제안은 유지한다. 데이터베이스 접근과 자격 증명은 모델에 제공하지 않는다.
