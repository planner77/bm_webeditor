# BM Solo · 저장소와 AI 문맥

> [P0 개발 소스 #50](ADR-0050-solo-ai.md)는 요청별 문맥 선택 원칙을 유지하며 별도 동의한 저장본만 조회하는 내부 읽기 경로를 추가했다. DB 세대와 공개 링크 권한은 같다. 아래 내용은 기존 결정 기록이며 최신 배포는 [0.3.0 전환](../../solo/OPERATIONS.md)을 참조한다.

다음 단계의 [버전별 원본 저장과 무손실 이전](SOLO_37_MIGRATION.md)은 제안 단계다. 아래 SQLite 표는 배포된 현행 구조를 설명한다. [#40 저장 상세 설계](SOLO_40_PERSISTENCE.md)는 기존 열을 유지하며 개발용 v1에 활성 세대·원본·receipt를 추가했으며, 실제 PostgreSQL 전환을 포함하지 않는다.

[제품 계획](ADR-0033-solo.md) · [#34](https://github.com/planner77/bm_webeditor/issues/34) · [운영 절차](../../solo/OPERATIONS.md)

## 사이트 구조와 입력 경계

- 소유자는 문서함에서 트리·태그·검색 또는 휴지통을 선택한다. 작성 화면은 부모, 제목, Markdown 원문과 태그를 관리한다. 저장 시 버전이 추가되고 복원도 새 버전이 된다. 문서의 현재 위치는 과거 버전으로 복원되지 않는다.
- [React UI](../../solo/app.jsx)는 [서버](../../solo/server.mjs)의 POST /api를 호출한다. 로그인 전에는 login과 키를 제시하는 read만 허용한다. GET /readyz는 DB 질의 준비 여부만 반환한다. 로그인 후 목록, 작성, 저장, 조회, 이력, 복원, 휴지통, 복구, 공유 및 회수, AI를 사용한다. 공유 독자는 버전 하나만 읽는다.
- 개발용 Codex는 아래 스키마와 [저장 구현](../../solo/store.mjs), [회귀 검사](../../solo/test.mjs)를 함께 확인한다. 실데이터·환경 파일·백업이나 요청 로그를 문맥에 넣지 않는다. 변경 시 스키마 테스트와 이 문서를 함께 갱신한다.

## SQLite 스키마

| 테이블 | 열 및 제약 | 의미 |
|---|---|---|
| books | id INTEGER PK, parent INTEGER NULL FK books.id, rev INTEGER NOT NULL, trashed INTEGER NOT NULL DEFAULT 0 | 현재 트리와 최신 버전 번호. 휴지통은 1, 최상위는 parent NULL |
| versions | id INTEGER FK books.id, rev INTEGER, title·body·tags TEXT NOT NULL, updated INTEGER NOT NULL, PK(id,rev) | 문서별 제목, Markdown, 쉼표 구분 태그, UTC epoch 밀리초. 저장본은 불변 |
| links | id INTEGER PK, rev INTEGER, hash TEXT UNIQUE NOT NULL, expires INTEGER NOT NULL, FK(id,rev) → versions | 문서당 활성 키 최대 1개. 키 해시와 만료 시각(밀리초)을 보관 |

개발 버전은 [schema.mjs](../../solo/schema.mjs)에 version_content, migration_state, receipts를 둔다. 서식 버전은 versions.body를 검색용으로만 쓰며 JSON 원본은 version_content.payload다. 기존 v0는 기동을 거부한다.

books의 최신 (id,rev)와 versions 간 일치는 애플리케이션 트랜잭션에서 유지한다. SQLite의 복합 키 열은 명시적 NOT NULL이 없으므로 이전 전 NULL과 누락 관계를 별도로 검사한다. 외래키 검사만으로 순환과 현재 저장본 누락을 알 수 없다.

## AI 도우미

요청문과 현재 본문 전체(저장 전 포함)가 기본이다. 창을 열 때와 요청을 보낼 때 두 옵션을 해제한다. 다음 요청에 문맥을 추가하려면 다시 선택한다. 사용자가 선택하고 미리 본 후 제안 요청을 누르면 다음 자료만 추가한다.

| 선택 | 추가 필드 | 제한 |
|---|---|---|
| 문서 경로·제목·태그 | document.ancestors, title, tags | 화면 목록 기준 상위 제목 최대 16개와 현재 초안 제목·태그. 순환·누락 시 옵션 비활성 |
| 사이트 구조·문서 스키마 설명 | structure.site, books, versions, sharing | 코드에 고정한 관계·동작 요약. 스키마 명칭은 제공하되 실제 키와 행, DDL은 제외 |

[공통 모듈](../../solo/context.mjs)로 미리보기와 서버 허용 필드를 일치시킨다. [모델 호출](../../solo/ai.mjs)은 선택 자료를 데이터로 전달한다. 모델에 DB 권한이나 SQL 실행 기능은 없다. 본문·요청에 입력한 민감정보는 별도로 가려지지 않는다. 다른 문서 전문 검색과 RAG는 향후 권한 필터·출처 표시 설계 후 검토한다.

## PostgreSQL 전환 판단

현재 DB_DRIVER=sqlite만 허용한다. [DB 연결](../../solo/database.mjs)에서 드라이버를 선택하고 서버는 run(op,data), ready(), close()의 비동기 결과를 기다릴 수 있다. SQLite 작업과 백업은 여전히 전용 구현이다. PostgreSQL 드라이버나 자동 마이그레이션은 없다.

단일 프로세스의 동시 쓰기 지연, 잠금 오류, 복구 목표, 다중 인스턴스 요구를 확인한 뒤 전환한다. PostgreSQL은 별도 서비스로 두고 DB 포트를 외부에 기본 공개하지 않는다. 최소 권한 앱 계정과 DDL 계정을 구분한다. 다중 서버 전에는 세션·로그인 시도 제한을 공용 저장소로 옮긴다.

1. 전환 리허설에서 SQLite 백업을 복제하고 쓰기를 동결한다. 기존 프로그램·데이터·설정의 복귀 지점을 기록한다.
2. 대상 스키마에 id, rev, parent 및 밀리초를 보존한다. bigint를 JS로 변환할 때 정밀도를 검사한다. books 삽입 후 부모를 연결하고 versions를 이관한다. 다음 문서 번호를 최댓값보다 높게 설정한다. 링크는 재발급을 원칙으로 하며 전환 전 사용자에게 공지한다.
3. 트랜잭션은 연결 하나에 고정한다. 같은 문서 변경은 기대 rev 조건으로 충돌을 판별한다. 계층 이동은 작업공간별 잠금 또는 직렬화와 재시도로 교차 순환을 차단한다. 검색 대소문자 및 한·영·베트남어 결과 차이를 검증한다.
4. 양쪽 문서 수, 휴지통 수, 문서별 버전 수, 정렬한 본문·태그 해시, 부모 관계, 순환 0건, 최신 버전 누락 0건을 대조한다. 장애 복구와 동일 API·권한·동시 편집 회귀 통과 후 전환한다.
5. 쓰기 재개 전 실패하면 기존 프로그램과 복구된 SQLite로 돌아간다. 새 쓰기가 발생했다면 두 DB를 보존하고 차분 이전·대조 후 복구한다. PostgreSQL 백업 및 복원에는 전용 도구를 사용한다.
