# BM Solo AI · 모델 및 문맥 접근 설계

[Epic #50](../exec-plans/active/ISSUE_50.md) · [검증 매트릭스](SOLO_50_AI_VALIDATION.md)

**2026-12-21 · [#50~58 OWNER_FINAL 및 운영 전환](../exec-plans/active/ISSUE_50.md#owner-수용과-로컬-전환)**  |  [구현 계약](ADR-0050-solo-ai.md#p0-구현-계약--93926a7) · [실행 결과](SOLO_50_AI_VALIDATION.md#p0-실행-결과)

[0.4.0 정식 게시 및 운영 검증](../exec-plans/active/ISSUE_59.md) · 기존 승인 경계와 OPEN 표기는 당시의 기록이다.

## 최초 계획 기록

**2026-12-21 · PLAN · OPEN**  |  BM Solo 0.3.0 · 기준 main `3265b753e064d6e82cc05a97610964b40d1d4eb8`

Owner가 8개 구현 단위의 로드맵과 1~4번 우선 상세 설계·검증 계획을 승인했다. 이번 변경은 이슈·문서까지다. 세부 기본값과 한도는 구현 시 검증할 설계안이다. 코드 구현, 실서버 호출, DB 변경, 패키지 게시, 배포, 기존 이슈 변경 및 종료는 포함하지 않는다.

## 결정과 근거

1. 모델의 역할은 질문 해석과 제안 생성으로 한정한다. 연결 주소와 인증은 서버에 둔다. 별도의 관리 DB 없이 운영자가 전용 .env에서 관리하므로 초기 설정과 폐쇄망 복귀가 단순하다. 설정 변경에는 컨테이너 재생성이 필요하다.
2. [기존 문맥 계약](ADR-0034-storage-context.md)을 유지하며 [JSON v1](ADR-0037-document-model.md)에서 작업에 필요한 설명만 제공한다. DB 전체 구조와 원문을 매번 보내면 선택하지 않은 내용이 포함되고 입력이 커진다. 직접 SQL 대신 고정된 읽기 도구를 사용해 물리 저장 방식과 모델의 계약을 분리한다.
3. 사이트는 단일 소유자 기준이다. 검색 가능한 범위는 현재 세션에서 사용자가 허용한 문서와 저장 버전의 교집합이다. 공유 링크는 AI 실행 권한을 부여하지 않는다. 향후 호스트 권한은 같은 경계에서 재검사한다.
4. 기존 0.3.0의 API·원본·DB 세대를 유지한다. 새 요청은 기능을 지원하는 서버에만 보낸다. 도구 미지원 모델, 토큰 수 미확인, 네트워크 장애를 구분한다. 임베딩·MCP 도입이나 저장소 교체 없이 P0를 완료할 수 있어야 한다.

## 요청과 응답

앱이 편집본을 고정하고 허용 범위를 표시한다. 인증된 POST /api에서 기존 Origin·세션·읽기 전용 검사를 거쳐 허용 필드를 검증한다. 서버가 모델과 예산을 확정한 뒤 필요할 때만 도구를 직렬 호출한다. 최종 제안은 사용자 확인 뒤 초안에 추가하고 정식 저장은 기존 절차를 따른다.

다음은 P0 완료 후의 합성 입력 예다. 선택한 문단과 별도로 사용자가 저장본 하나의 조회를 허용한 경우다.

```json
{
  "op": "assist",
  "protocolVersion": 2,
  "aiVersion": 1,
  "profileId": "writer",
  "prompt": "선택한 문단과 지정한 저장본의 용어가 일치하는지 확인해 주세요.",
  "body": "화물을 인계한 뒤 완료를 보고한다.",
  "context": {"kind":"rich","source":"draft","mode":"selection","schemaParts":["document"]},
  "retrieval": {"documents":[{"id":12,"rev":3}],"search":true}
}
```

서버는 id를 직접 모델에 전달하지 않는다. 추가 자료가 없는 기존 요청은 기존 answer 계약을 그대로 사용한다. 새 응답은 answer와 함께 sources(서버가 확인한 요청 내 참조·버전), usage(회차별 입력·출력·추정 여부), truncated(완전한 항목을 제외했는지)를 선택 반환한다. sources는 조회 이력이며 답변의 근거 매칭은 P1에서 검증한다.

| 상태 | 의미 | 화면 동작 |
|---|---|---|
| 400 / 422 | 잘못된 필드·버전·기능 | 전송 범위 또는 모델 재선택 |
| 401 / 403 | 세션 종료·접근 거부·점검 | 중단, 자료 폐기, 필요 시 재인증 |
| 409 | 선택한 저장본 또는 편집 세대 변경 | 변경 내용 확인 후 새 요청 |
| 413 | 신규 요청의 분량·예산 초과 | 과다 항목 안내와 범위 축소 |
| 502 / 503 / 504 | 상위 응답 오류·미설정·시간 초과 | 원문과 초안 보존, 사용자 재시도 |

기존 요청은 오류 상태까지 기존 호환 경로를 유지한다. 취소 시 늦게 도착한 응답을 폐기한다. 모델이 보낸 오류 본문·주소·인증값은 노출하지 않는다.

## 구현 순서와 배포 경계

- 1번에서 설정과 라우팅을, 2번에서 공통 전송 계약을 고정한다. 3번은 요청별 제한과 도구 실행을 검증한다. 4번이 누적 예산과 선택 영역을 통합하기 전까지 도구는 로컬 합성 검증에서만 켠다.
- UI의 확장 선택은 매번 해제한다. 환경변수는 기능 허용 상한만 정한다. 기존 사용자의 자료 전송 동의를 설정으로 대체하지 않는다.
- P0가 끝나면 모델별 실제 지원 결과와 미확인 항목, 운영자 설정·장애 대응, 사용자 화면과 기술 검증을 따로 검토한다. 5~8번은 각각 별도 상세 설계·검증 후 진행한다.
- 기존 운영은 0.3.0과 v1 DB다. 이 결정은 운영 환경 변경을 수반하지 않는다. [운영 안내](../../solo/OPERATIONS.md)를 유지한다.

## 구현별 세부 규격

- [#51 Docker 환경 설정 확장과 복수 LLM 관리](../exec-plans/active/ISSUE_51.md)
- [#52 AI용 문서 스키마와 문맥 전달 계약](../exec-plans/active/ISSUE_52.md)
- [#53 읽기 전용 문서 조회 API와 Tool Calling](../exec-plans/active/ISSUE_53.md)
- [#54 토큰 예산 관리와 선택 영역 중심 문맥 최적화](../exec-plans/active/ISSUE_54.md)

## P0 구현 계약 · 93926a7

앞의 PLAN은 최초 설계 시점의 기록이다. 이번 승인 범위는 #51~54의 구현과 검증, 문서·Issue 동기화와 조건부 main 반영까지다. 운영 0.3.0의 배포 상태와 DB 세대는 유지한다. [사용 방법](../../solo/README.md#040에서-ai-제안-받기) · [환경변수와 CA](../../solo/OPERATIONS.md#040-모델-연결)

### POST /api

정확한 Origin, application/json, 소유자 쿠키가 필요하다. 공유 read는 해당 저장본만 반환한다. 점검 모드는 모델 목록과 assist를 제공하지 않는다. 기동 시 서버가 설정을 한 번 읽는다. 모델이 있으면 인증된 v2 status·workspace에서 model과 defaultProfileId, profiles, contextOptions를 보낸다. 각 프로필은 id·label·supportsTools·supportsStream만 갖는다. contextOptions는 schema, path, selectionFirst, tools, search, 선택적 limit 및 프로필별 budgets를 담는다. 각 예산은 limit·output과 목록 방식의 margin이다. 런타임 키와 주소는 클라이언트에 제공하지 않는다.

기존 무버전과 기존 v2의 assist는 body·prompt와 선택적인 includeSchema·documentContext를 사용한다. 신규 assist는 protocolVersion 2와 aiVersion 1, 문자열 body·prompt를 요구한다. 위 예제와 다음 선택 필드만 허용한다. 두 방식을 섞거나 중복 키를 보낼 수 없다.

| 필드 | 검증과 효과 |
|---|---|
| profileId | 등록된 별칭, 생략 시 기본 별칭. 실패 시 자동 대체 없음 |
| base | 현재 문서가 저장된 적이 있으면 화면이 보내는 양의 정수 id·rev 쌍. 응답까지 최신성 검사에만 사용한다. 모델과 공유하지 않는다. |
| context | kind는 markdown 또는 rich, source는 draft 또는 saved, mode는 selection 또는 document. source는 화면 표시용이며 조회 권한과 무관하다. |
| context.metadata | 선택 시 ancestors(제목 16개 이하), title(180자), tags(500자). document로 투영한다. |
| context.schemaParts | site, document, table, asset 중 중복 없는 목록. site는 structure, 나머지는 descriptions로 전송한다. 도구 사용 중에는 키 이름만 먼저 보낸다. |
| context.excerpts | 선택 모드에서만 순서대로 최대 8개. 각 항목은 kind(heading 또는 paragraph)와 text. body와 합쳐 UTF-16 기준 60000 이하 |
| retrieval | documents는 중복 없는 id·rev 쌍 최대 10개, search는 불리언. 문서가 없으면 동의한 구조 도구만 허용한다. |

[스키마 추출기](../../solo/describe.mjs)는 검토된 JSON v1 정의의 지문을 확인하고 허용한 required 목록과 의미 제약 설명만 dist/ai-schema.mjs로 만든다. 스키마 변경 시 지문만 교체하지 말고 모델의 추가 제약, 설명 버전, 독립 변형 검사와 함께 재검토한다. Markdown 원본은 변환하지 않는다. 서식 본문은 셀 좌표 순서의 평문이며 참조·자산 원본을 포함하지 않는다. 전달 대상에 사용자가 직접 적은 민감 문자열은 자동 익명화되지 않는다.

### 도구와 권한

[도구 명세](../../solo/tool-schema.mjs)와 [실행기](../../solo/tools.mjs)는 외부 op를 추가하지 않는다. library.aiRead는 정상 쓰기 모드에서만 사용하는 서버 내부 읽기 트랜잭션이다. 고정 SELECT에 명시한 id·현재 rev를 바인딩하고 휴지통을 제외한다. 조회 전과 DNS 해석·연결 후 전송 직전, 응답 처리 전에도 세션과 버전을 확인한다. 요청마다 생성하는 참조와 캐시는 종료 후 재사용하지 않는다. 목록과 결과는 모델에 권한을 부여하지 않는다.

| 도구 | 인수 | 결과 |
|---|---|---|
| get_site_schema | 빈 객체 | 선택한 사이트 관계 |
| get_document_schema | part | 선택한 document·table·asset 중 하나 |
| get_document_outline | docRef, offset, limit | 선두 구간과 제목 순서, 수준, 블록 참조. 긴 절은 참조 개수 단위로 이어지며 표 안 제목은 원본 표를 함께 참조한다. |
| get_document_blocks | docRef, blockRefs | 같은 요청에서 받은 참조만 원본 순서·종류·평문으로 제공 |
| search_documents | query, limit | 명시적으로 허용한 제목·본문·태그에서 1~200자 리터럴 일치, 최신 수정 시각과 문서 번호 내림차순으로 최대 160자 발췌 |

회차당 tool_calls 하나만 받고 ID·정규화한 인수 중복을 거절한다. items와 truncated를 담은 결과는 한 번에 16 KiB, 누적 64 KiB 이내의 완전한 항목만 포함한다. 초과한 단일 항목은 413으로 중단한다. 다음 모델 요청은 assistant와 대응하는 tool_call_id의 tool 메시지를 함께 포함한다. 마지막 회차에는 도구를 뺀다.

확장 응답의 usage 배열은 회차별 method=utf8, estimated, input, output을 담는다. 모델 보고가 없으면 해당 값은 UNKNOWN이다. sources는 조회한 임시 docRef·title·rev, truncated는 조회 항목 일부 제외 여부다. 화면은 임시 참조를 숨긴다. 실제 출처 인용이나 자동 수정은 제공하지 않는다. 모델의 오류 원문과 미완료 스트림은 노출하지 않는다.

## P1과 P2 구현 계약

[후속 검증과 한계](SOLO_50_AI_VALIDATION.md#후속-구현-검증) · [작성자 사용 순서](../../solo/README.md#편집-제안과-근거-확인) · [서버 연동](../../solo/hosts/README.md#서버-내부-mcp-어댑터)

### 편집 제안 v1

#55는 기존 assist의 전송 범위를 유지하고 구조화 요청을 고른 경우에만 응답 형식 안내를 prompt에 포함한다. 미리보기와 예산에도 같은 문자열을 사용한다. 편집기는 요청 당시 저장 버전·편집 세대와 블록 위치를 로컬에 고정한다. 모델이 반환할 수 있는 형태는 다음과 같다.

~~~json
{"version":1,"operations":[{"op":"replace","block":1,"from":0,"to":2,"before":"초안","text":"검토본"}]}
~~~

- 승인한 평문 안에서 줄 경계와 탭으로 나눈 구간을 1부터 센다. from·to는 구간 안의 0부터 시작하는 UTF-16 좌표로 끝은 제외한다. add는 빈 범위·빈 before, delete는 빈 text, replace는 원문과 다른 내용이어야 한다.
- 1~24개 연산의 중복 키·알 수 없는 필드·겹침·원문 불일치·문자소 분리·실행성 입력을 적용 전에 검사한다. Rich에서는 하나의 텍스트 범위를 벗어나 문서 구조나 병합을 바꿀 수 없다. 선택한 연산만 일괄 반영한다. 적용 전 저장본과 편집 세대를 다시 확인한다. 편집 도중 타 창에서 저장하면 최종 저장의 기존 충돌 검사도 유지한다.
- 결과는 편집 초안이다. 적용은 Chromium의 기본 편집 이력 또는 서식 편집기의 단일 트랜잭션을 쓴다. 미지원 동작은 거부하고 구조를 임의 변환하지 않는다.

### 저장본 조회 확장

#56~57은 기존 protocolVersion 2, aiVersion 1에서 요청별 retrieval을 아래와 같이 확장한다. 신규 필드는 선택 사항이다.

~~~json
{"documents":[{"id":1,"rev":3,"version":1}],"search":true,"extended":true,"related":true,"images":false}
~~~

rev는 현재 저장본 번호다. version은 이전 버전 하나에 대한 별도 동의로 1 이상 rev 미만이며 extended를 요구한다. 현재 버전의 유효성과 휴지통 여부를 먼저 확인한다. 도구에는 원시 id를 전달하지 않는다. 검색은 허용 문서 안에서만 수행한다. 기존 단순 검색 인수는 그대로 지원한다.

| 도구 | 인수와 전송 범위 |
|---|---|
| get_document_tree | offset·limit. 동의한 문서 사이의 부모 관계만 반환한다. |
| get_document_version | docRef·version·offset·limit. 현행 또는 지정한 과거 버전의 평문 블록을 읽는다. |
| compare_versions | docRef·offset·limit. 과거 버전 동의가 필요하다. 같은 순번의 블록 종류·제목 수준·평문·표 구조 요약을 비교한다. 서식별 상세 diff와 이동 추적은 지원하지 않는다. |
| get_table_schema | docRef·offset·limit. 표 순서와 행·열 수 및 병합 수를 읽는다. |
| search_documents | extended 선택 시 query·offset·limit. 최신본 제목·태그·본문에서 찾은 결과를 승인 범위 내에서 나눠 받는다. |
| get_related_documents | query·limit. 검색 및 extended·related 동의가 모두 필요하다. images를 별도로 선택한 경우에만 그림 대체 텍스트와 설명을 검색한다. |

서버는 실제로 반환한 항목에 한해 인증 세션에 귀속된 근거 참조를 최대 50개 발급한다. 초과 시 생략을 표시한다. POST /api의 v2 evidence는 ref 하나를 받아 제목·버전·블록 위치·관련 제목과 평문을 표시한다. 문서 정보와 태그도 구분한다. 발급 후 5분, 다음 AI 요청, 로그아웃, 세션 만료 또는 휴지통 이동 시 권한이 사라진다. 조회 시에도 현재 버전을 검사한다. 모델 본문은 링크를 활성화하지 않는다. 사용자가 원문에 추가한 자료는 일반 편집기 표시 규칙을 따른다.

#57의 로컬 텍스트 색인은 요청별 메모리에만 유지한다. 재조회 전에 승인 스냅샷과 버전·청크를 동기화하고 결과 전송 전 세션을 재검사한다. 요청이 끝나면 폐기한다. [사전 평가 기준](../exec-plans/active/ISSUE_57.md#로컬-검색-실험-사전-등록)을 따른다. 별도 임베딩 모델이나 공용 벡터 DB가 없으며 이미지 원본·파일은 처리하지 않는다. MCP는 승인된 호스트 내부의 별도 어댑터로만 제공한다.
