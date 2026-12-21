# BM Solo 0.3.0 · 개인 문서함

> **#48 통합 리허설** · [격리 실행법](OPERATIONS.md#v12-통합-검증과-복귀)과 [검증 결과](../docs/exec-plans/active/ISSUE_48.md)를 확인한다. [장문 편집 확인](OPERATIONS.md#ac4-장문-편집-확인)과 Owner 승인 후 [0.3.0 운영 전환](../docs/exec-plans/active/ISSUE_48.md#030-운영-전환)을 마쳤다. 전환 전에 열어 둔 탭의 미저장 내용을 먼저 안전하게 보관한다. 기존 주소에서 새로고침 후 다시 로그인한다.

> **문서함 열기** · 세션 확인이 길어지면 대기 안내가 나타난다. 로그인된 사용자는 비밀번호 입력창을 거치지 않고 문서를 연다. 첫 글자를 입력할 때 미저장 경고가 본문을 밀어내면 [개발용 진단 절차](OPERATIONS.md#첫-표시와-단문-입력-진단)를 참고한다. 날짜는 기기의 현지 시각이며 Markdown 글자 수는 기존 UTF-16 단위다. [표시 기준](../docs/architecture/SOLO_37_EDITOR.md#최초-표시의-날짜와-글자-수)과 [부하 진단](OPERATIONS.md#a안-부하와-브라우저-구간-확인)을 확인할 수 있다.

> **#48 추가 최적화** · Markdown을 열고 처음 포커스하면 커서와 스크롤이 글머리에 있어야 한다. [장문 입력 진단](OPERATIONS.md#s1-장문-입력-지연-진단)은 검증용 PC에서 실행한다. 기존 문서는 저장과 목록 갱신을 한 번에 요청한다. [저장 후 목록 오류 대응](OPERATIONS.md#저장-후-목록-오류와-windows-피드백)을 확인한다. Windows Excel과 Windows 한글 IME는 구현 후 승인된 운영 환경에서 Owner가 [확인 후 피드백](../tests/manual/windows-excel.md#48-solo-운영-환경-피드백)한다. 두 항목은 개발 환경에서 미검증이다.

> **기존 v0 DB에 0.3.0·0.2.0·latest를 연결하지 않는다.** 기존 0.1.0은 중지하고 원본과 함께 보관한다. 0.3.0은 새 전용 v1 DB 또는 [이전과 전수 대조](../docs/exec-plans/active/ISSUE_41.md)를 마친 별도 후보용이다. [운영 점검과 복구](OPERATIONS.md#전환-후-운영-점검)를 확인한다.

> **0.3.0 서식 편집기** · [서식 전환·표·개요·초안 복구](#서식-편집기-사용-순서)를 지원한다. v1 부가 테이블이 생긴 후에는 0.2.0으로 직접 되돌릴 수 없다. [호환성과 테스트](OPERATIONS.md#서식-편집기-검증용-소스)를 먼저 확인한다.

한 명이 작성하고 링크를 받은 사람이 특정 버전을 읽는 독립 사이트다. 기존 비교 앱과 계정, 저장소, 포트를 공유하지 않는다. [제품 계획](../docs/architecture/ADR-0033-solo.md) · [검증 기록](../docs/exec-plans/active/ISSUE_33.md)

[Docker 검증·폐쇄망 반입·운영](OPERATIONS.md) · [SQLite 구조와 PostgreSQL 전환 기준](../docs/architecture/ADR-0034-storage-context.md) · [#34](https://github.com/planner77/bm_webeditor/issues/34)

**정식 이미지** · [비공개 GHCR](https://github.com/users/planner77/packages/container/bm_webeditor-solo/1809187572)의 `0.3.0`, `sha-637bee8c569444424548ce37af9009c43879043b`, 게시 시점의 `latest`는 동일한 linux/amd64 이미지다. 고정 참조는 `ghcr.io/planner77/bm_webeditor-solo@sha256:323d581a2c0e8b9a5276f34ff392a7beaf361e3ce0076a2308c12fa7962f5f39`이다. [받기와 검증](OPERATIONS.md#030-받기와-실행-검증) · [게시 결과](../docs/exec-plans/active/ISSUE_48.md#030-게시-및-실행-결과)

현재 DB_DRIVER는 sqlite만 지원한다. postgresql을 설정하면 기동을 중단한다. 다른 DB로 자동 전환하거나 데이터를 복사하지 않는다.

## 1. WSL2 Ubuntu 또는 Linux x64에서 처음 실행하기

저장소 루트에서 시작한다. 개발 검증은 Node 24.22.3, npm 11.19.1을 사용했다. 이미지 런타임은 Node 24.24.0이다. 빌드 도구는 Linux x64 전용이다. Windows에서는 WSL2 안에서 실행한다. 최초 설치는 패키지 접근이 가능한 환경 또는 사전 준비한 캐시가 필요하다.

```bash
cd solo
npm ci --ignore-scripts --no-audit --no-fund
npm run build
npm test
umask 077
cp -n .env.example .env
nano .env
npm start
```

`OWNER_PASSWORD`에 16자 이상의 고유한 무작위 비밀번호를 넣는다. 예시 파일은 비어 있어 수정 전에는 서버가 시작되지 않는다. [내 문서함](http://127.0.0.1:8310)에서 로그인한다. 입력한 주소와 PUBLIC_ORIGIN이 정확히 일치해야 한다. 기본 설정의 링크는 같은 컴퓨터에서만 열 수 있다.

### 폐쇄망으로 이동하기

빌드 머신에서 위 테스트를 마친 뒤 solo/에서 아래 파일만 묶는다. 실행 머신은 호환되는 Node 24와 압축을 푼 파일만 있으면 된다. npm 설치나 CDN이 필요 없다. 실제 배포 전 사내 반입 정책으로 종속성·라이선스 및 취약점을 검토한다.

```bash
tar -czf ../bm-solo-runtime.tar.gz server.mjs database.mjs store.mjs schema.mjs protocol.mjs content.mjs ai.mjs context.mjs backup.mjs index.html style.css dist/app.js dist/codec.mjs dist/licenses.txt .env.example package.json -C .. LICENSE
sha256sum ../bm-solo-runtime.tar.gz
```

격리 검증 머신의 새 전용 폴더에서 검증한 파일을 풀고 소유자만 읽을 수 있는 .env를 만든다. DATA_DIR은 새 전용 디렉터리의 절대경로로 지정한다. 기존 .env를 덮어쓰지 않는다.

```bash
node --env-file=.env server.mjs
```

### 사내 다른 PC에서 링크 열기

- 전용 HTTPS 호스트의 루트에 게시한다. PUBLIC_ORIGIN은 실제 HTTPS 주소로 지정한다. 끝의 슬래시와 경로는 제외한다. 같은 호스트의 다른 포트에 신뢰하지 않는 앱을 두지 않는다.
- Windows Nginx에서 WSL2 loopback 연결을 먼저 확인한다. 기존 TLS server 블록에 아래 예시처럼 등록한다. Origin 헤더를 임의로 덮어쓰지 않는다. DB와 .env를 정적 경로에 두지 않는다.
- 기본 8310 포트는 외부에 공개하지 않는다. 단일 서버 프로세스와 로컬 디스크를 사용한다. 로그인은 8시간 유효하며 서버 재시작 시 해제된다. 전역 로그인 시도는 1분에 12회로 제한한다.

```nginx
location / {
    client_max_body_size 4m;
    proxy_read_timeout 60s;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_pass http://127.0.0.1:8310;
}
```

## 2. 작성과 관리

1. **새 문서**를 누르고 제목과 본문을 입력한다. 상위 문서와 쉼표로 구분한 태그를 선택하고 저장 또는 Ctrl+S를 누른다. 0.3.0은 편집 중인 초안과 정식 버전을 따로 보관한다. 미리보기에서 Markdown 제목, 목록, 인용, 표를 확인한다. 원시 HTML과 외부 이미지 로드는 제한한다.
2. **더보기(•••) → 하위 문서 만들기**로 문서 트리를 구성한다. 이동하려면 상위 문서를 바꾸고 저장한다. 다른 부모 아래에 같은 제목이 있다면 구분되는 이름을 권장한다. 제목·본문·태그 검색과 태그 필터를 함께 쓸 수 있다.
3. **기록**에서 이전 버전을 확인하고 복원한다. 제목·본문·태그를 새 버전으로 저장하고 현재 트리 위치는 유지한다. 동시 편집 충돌이 나면 **더보기 → 본문 .md 내보내기**로 본문을 보관하고 제목·태그 변경을 따로 적은 후 새로고침한다.
4. **공유 → 링크 발급 → 링크 복사**를 선택한다. 링크로 접근 가능한 누구나 해당 시점의 제목과 본문을 7일간 읽을 수 있다. 하위 문서, 태그, 이력, 이후 저장본은 포함하지 않는다. 주소는 발급 시 복사한다. 분실 시 재발급하면 이전 주소는 무효가 된다. **공유 해제**는 재조회를 차단하며 이미 열거나 복사한 내용은 회수할 수 없다.
5. 하위 문서를 먼저 이동한 후 **더보기 → 휴지통으로 이동**을 선택한다. 공유가 즉시 해제된다. 휴지통에서 복구하면 최상위에 놓인다. 영구 삭제나 이력 자동 정리는 없다.

### 서식 편집기 사용 순서

1. 합성 문서로 연습한다. **서식 전환**에서 원문과 변환 결과를 비교한다. 누락 위험이 있으면 표시한 위치와 오류 코드를 확인하고 Markdown을 유지한다. 취소하거나 단순히 읽으면 rev가 바뀌지 않는다. **서식 편집 시작**은 편집 취소 기록을 초기화한다. **저장**을 눌러야 새 버전이 확정된다. 이전 버전은 **기록**에서 복원한다.
2. **문단 형식**에서 본문·제목 1~6·코드를 고른다. 선택 영역에 굵게, 기울임, 밑줄을 적용한다. **글자·셀 → 상세 서식**에서 글꼴·크기·색이나 HTTP(S) 링크를 적용한다. 없는 글꼴은 대체 표시한다. Ctrl+Z와 Ctrl+Y는 실행 취소·다시 실행이다.
3. **표**로 2×2 표를 넣거나 셀 밖에 단일 HTML 표·직사각형 TSV를 붙인다. 셀 안에서 **글자·셀**을 열고 오른쪽 또는 아래로 병합한다. 기존 블록이 읽기 순서로 합쳐진다. 분할은 좌상단에 내용을 보존하고 나머지 칸을 비운다. 정확한 원래 경계는 실행 취소로 되돌린다. 머리글·열 너비·행 높이·배경·테두리·정렬을 지정할 수 있다. 표 복사는 표시값 TSV이며 수식으로 읽힐 수 있는 값 앞에 작은따옴표를 넣는다. 병합·서식·줄바꿈과 수식 계산은 복사되지 않는다. [Windows Excel 실측](../tests/manual/windows-excel.md)은 별도다.
4. **문서 개요**에서 같은 제목도 각각 선택할 수 있다. **집중 보기**는 문서함을 접는다. **전체 화면**이 거절되면 집중 보기가 유지된다. 대화상자가 있으면 먼저 닫고 Esc 또는 **집중 종료**로 돌아온다. 공유 화면에는 공개한 버전의 제목만 나타난다.
5. **더보기 → 서식 보존 .bmdoc.json 내보내기**는 저장한 현재 한 버전을 내려받는다. **전용 파일 가져오기**는 UTF-8, 최대 3,200,000바이트, 버전과 참조를 확인한 뒤 새 초안을 연다. 저장하면 새 문서 v1이 된다. 폴더·이력·권한·링크와 첨부 바이너리는 이 파일에 없다. 미연결 이미지·첨부·외부 표는 대체 문구로 보인다. **Markdown 사본 검토**에서는 손실 목록을 읽고 동의한 경우에만 내려받는다. 원본 보존에는 전용 파일을 사용한다.
6. **초안 보존됨**은 서버가 해당 순번을 확인한 상태다. 마지막 입력 2초 뒤, 연속 입력은 최대 30초 간격으로 보존을 시도한다. 조합·저장 처리 중에는 지연될 수 있다. 이력, 공유, 검색에는 정식 저장본만 반영된다. AI는 본인이 요청한 현재 편집본을 보낸다. 미확인 내용을 유지하려면 창을 닫지 않는다.
7. 재시작하면 **더보기 → 초안 복구**에서 제목·기준 버전·시각을 보고 복구한다. 최신 버전이 바뀌었거나 휴지통에 있다면 **별도 문서로 열기** 후 저장한다. 충돌 직후에는 문서 관리에서도 별도 문서로 열 수 있다. 별도 사본을 확인한 뒤 기존 서버 초안을 **폐기**한다. 폐기한 내용은 정식 이력에 남지 않는다. 세션 만료 시 같은 창에서 다시 로그인한다. 오프라인이면 연결 복구 후 상태와 최신 이력을 확인한다.

## 3. 사내 LLM

> [후속 AI 계획 #50](../docs/exec-plans/active/ISSUE_50.md)은 설계 단계다. 0.3.0은 단일 모델과 두 가지 선택 문맥을 지원한다. 복수 모델·다른 저장본 조회·선택 영역 전송은 아직 사용할 수 없다.

기본값은 꺼짐이다. .env에 LLM_URL(사내 HTTPS 전체 경로, 보통 /v1/chat/completions로 끝남), LLM_MODEL, 필요 시 LLM_KEY를 지정하고 재시작한다. 사내 CA는 서버 실행 전 `export NODE_EXTRA_CA_CERTS=/path/to/ca.pem`으로 지정한다. 서버에서 내부 사설 IPv4에만 연결하며 개발용 127.0.0.1은 HTTP도 허용한다. 리디렉션은 따라가지 않는다. 운영 네트워크에서도 승인된 모델만 허용한다.

**AI → 제안 요청**을 누르면 저장 전 내용까지 포함한 Markdown 원문 또는 서식 본문의 텍스트(최대 6만 자)와 요청문이 전송된다. 승인된 자료만 사용한다. 결과를 검토하고 **본문 끝에 추가**를 선택한 뒤 저장한다. 모델의 제안만으로 정식 버전이 만들어지지 않는다.

문서 경로·제목·태그와 사이트 구조·문서 스키마 설명은 각각 선택할 수 있다. 요청을 보낼 때와 AI 창을 다시 열 때 두 선택은 해제된다. 체크하면 추가 정보가 미리 표시되고 **제안 요청**을 누를 때만 전송된다. 경로에는 열어 둔 목록 기준으로 상위 제목 최대 16개가 포함된다. 상위 문서 본문·다른 문서·DB의 실제 행과 공유 키를 자동 전송하지 않는다. 모델은 SQL을 실행할 수 없다.

## 4. 백업·복구

아래 명령은 v1 전용이다. 기존 v0 백업은 해당 운영 이미지의 도구로만 취급한다. DB와 백업은 암호화되지 않는다. 디렉터리 접근 권한과 디스크 보호를 적용한다. 운영 데이터는 Git 작업 폴더 밖에 둔다. 백업은 온라인으로 가능하다. 경로에 기존 파일이 있으면 중단한다.

```bash
umask 077
mkdir -p backups
node --env-file=.env backup.mjs backup "backups/solo-$(date +%Y%m%d-%H%M%S).db"
```

복구 시 서버를 중지하고 기존 데이터 폴더를 보존한다. 다음 명령의 백업 파일명을 실제 값으로 바꾼다. 빈 새 폴더로 복원한 다음 DATA_DIR을 변경해 기동한다.

```bash
DATA_DIR=./restored node backup.mjs restore backups/선택한파일.db
```

무결성·외래키를 확인하고 복원본의 공유 링크를 모두 폐기한다. 문서 수, 하위 문서, 최신 이력, 기존 링크 접근 거부를 점검한다. 실패하면 기동을 멈추고 이전 프로그램과 데이터 경로를 함께 복귀한다. 과거 데이터로 되돌릴 때도 폐기한 공유가 살아나지 않도록 복구 명령을 사용한다.

## 5. 개발 검증

[#39 Markdown 변환기](../docs/architecture/SOLO_39_MARKDOWN.md)는 개발 서버의 전환 가능 여부 판정에도 사용한다. 현재 사이트에서 원문을 받을 때는 **더보기 → 본문 .md 내보내기**를 사용한다. 미리보기만 한 문서는 저장한 개행을 그대로 받는다. 초안이 있으면 현재 작성 중인 본문을 내보낸다. 서식 편집기의 전용 파일과 사본은 아래 절차를 따른다.

의존성을 설치한 뒤 이 폴더에서 `node --test tests/codec/v02.test.mjs`로 변환과 사본 보호를 확인한다. 아래 전체 검증은 V02와 실제 Chromium 다운로드 검사도 포함한다. [실행 결과](../docs/exec-plans/active/ISSUE_39.md)

[#38 문서 모델 계약](../docs/architecture/SOLO_38_MODEL.md)과 [검증 현황](../docs/exec-plans/active/ISSUE_38.md)을 확인한다. 모델 전용 검사는 이 폴더에서 Node 24로 `node --test tests/model/v01.test.mjs`를 실행한다. #38 전체 검증은 아래 도구에 Python jsonschema 4.26.0을 준비하고 `node verify.mjs --check-schema`를 사용한다. 이어서 Docker 호스트에서 같은 빌드로 `python3 check-docker.py --run`을 실행해 [격리 기동과 복원](OPERATIONS.md)을 확인한다. 이 모듈은 운영 중인 편집기나 DB에 아직 연결되지 않았다.

`npm test`는 빌드 후 실행한다. 캐시가 채워진 환경에서 Python Playwright와 Chromium, PyYAML을 준비하고 `node verify.mjs`를 실행한다. 기본 브라우저가 없으면 CHROMIUM에 실행 파일 절대경로를 지정한다. 18431 포트를 비워 둔다. 검사는 임시 데이터와 루프백 모델을 사용한다. 실제 비밀번호·문서·모델 키를 테스트 자료로 사용하지 않는다.

## 6. 0.2.0 서버에서 버전 저장과 복원

게시된 #40 이미지의 화면은 Markdown 전용이다. **서식 문서입니다** 안내가 나오면 문서함에서 Markdown 문서를 선택한다. 서식 문서를 구형 화면의 본문으로 덮어쓸 수 없다. 최신 버전과 선택한 과거 버전이 모두 Markdown일 때만 이 화면에서 복원할 수 있다. 변환 전에 발급한 Markdown 링크는 과거 저장본을 계속 보여 준다. 공개를 끝내려면 소유자가 `revoke`를 요청한다. 서식 문서 공유·AI·파일 내보내기는 제공하지 않는다.

### API 사용 예

새 격리 DB에서 로그인한 소유자가 같은 Origin에서 `Content-Type: application/json`으로 `POST /api`에 한 줄씩 보낸다. 먼저 `status`의 `protocolVersion: 2`, `databaseGeneration: 1`과 `formats`를 확인한다. 예제는 첫 생성 결과가 id 1, rev 1인 경우다. 실제로는 응답의 id와 최신 rev를 사용하고 논리적 작업마다 새 UUID를 발급한다.

```jsonl
{"op":"status"}
{"op":"create","protocolVersion":2,"requestId":"ex-1","parent":null,"title":"점검","tags":"","content":{"kind":"markdown","source":"# 점검\r\n"}}
{"op":"save","protocolVersion":2,"requestId":"ex-2","id":1,"baseRev":1,"parent":null,"title":"점검표","tags":"오늘","metadataOnly":true}
{"op":"save","protocolVersion":2,"requestId":"ex-3","id":1,"baseRev":2,"parent":null,"title":"점검표","tags":"오늘","convert":true,"content":{"kind":"rich","document":{"format":"bm.document","schemaVersion":1,"blocks":[{"id":"h","type":"heading","level":1,"content":[{"type":"text","text":"점검"}]}]}}}
{"op":"history","protocolVersion":2,"id":1}
{"op":"version","protocolVersion":2,"id":1,"version":1}
{"op":"restore","protocolVersion":2,"requestId":"ex-4","id":1,"baseRev":3,"version":1}
{"op":"get","protocolVersion":2,"id":1}
```

- 생성·저장·복원 결과는 `id, rev, title, tags, updated, content`다. 예제에서 rev 2는 원문 바이트를 유지한다. 본문을 지우려면 명시적으로 빈 `source`를 보낸다. rev 3 전환은 사용자가 [변환 결과](../docs/architecture/SOLO_39_MARKDOWN.md)와 원문을 비교하고 승인한 경우에만 보낸다. 서버는 기존 원문이 지원되는지 확인한다. 이미 서식 문서라면 `convert` 없이 같은 형식으로 저장한다.
- rev 4는 rev 1의 제목·태그·본문·형식을 새로 기록한다. 부모와 공유 대상은 유지된다. 과거 rev 3의 서식은 계속 조회할 수 있다. 최신 위치는 `get`으로 확인한다. 지원 범위를 넘는 문서 스키마는 `readOnly`와 원시 `payload`를 받아 별도 보존한다.
- 응답이 끊기면 로그인 상태를 확인하고 **같은 requestId와 같은 요청 전체**를 다시 보낸다. 이미 저장됐다면 최초 버전을 돌려준다. 이후 편집은 최신본을 다시 읽고 시작한다. 구형 API는 영수증을 발급하지 않으므로 재전송 전에 이력과 내용을 직접 확인한다.

| 상태 | 다음 조치 |
|---|---|
| 400 | UTF-8, 중복 키, 필수 필드, 제목 1~180자, 정리 후 태그 500자 및 rev 별칭 일치를 확인한다. |
| 401 / 403 | 재로그인하거나 Origin·Content-Type을 확인한다. |
| 404 | 문서와 버전, 링크의 만료·회수 여부를 확인한다. |
| 409 | 초안을 보관하고 최신본과 비교한다. 변경을 다시 적용할 때만 새 ID와 최신 baseRev를 쓴다. 요청 ID 재사용 오류와 형식 전환 안내도 확인한다. |
| 413 | 요청 3,200,000바이트와 본문·검색용 텍스트 각각 UTF-16 500,000단위 이내로 줄인다. |
| 422 | 지원 형식·문서 구조·변환 가능 여부를 확인한다. 참조가 있는 서식 문서는 0.3.0의 전용 파일과 유효한 참조 목록이 필요하다. |
| 429 / 503 | 로그인 제한은 잠시 기다린다. 저장소 오류는 준비 상태·잠금·디스크를 확인한 뒤 동일 요청으로 재시도한다. 무결성 오류가 계속되면 쓰기를 중지하고 격리 복구한다. |

[구현 계약과 DDL](../docs/architecture/SOLO_40_PERSISTENCE.md) · [검사 기록](../docs/exec-plans/active/ISSUE_40.md). 개발자는 의존성 설치와 `npm run build` 후 `node --test tests/persistence/v03.test.mjs`로 직접 검사한다. 최종 검증은 `node verify.mjs --check-schema` 후 `python3 check-docker.py --run` 순서다.


### 기존 0.1.0 이력 보존과 복귀 실습 (#41)

0.1.0은 동결 v0의 격리 확인에 사용한다. 기존 v0 DB에 0.2.0·0.3.0·latest를 연결하지 않는다. Linux x86_64에서 [격리 실습 절차](OPERATIONS.md#41--합성-v0-백업으로-이전과-복귀-연습하기)를 따라 합성 백업을 준비한다. Python 3.12와 Node 24가 필요하다. 도구는 서버 이미지 밖의 [로컬 CLI](migration/cli.py)다.

- inspect로 읽기 전용 검사 후 prepare로 독립 백업과 작업 사본을 만든다. migrate가 멈추면 같은 경로에서 resume하고 verify로 원본 전체를 대조한다. 원문은 모든 버전에서 Markdown으로 유지한다.
- rehearsal로 일회용 후보를 만들고 완료 기록을 검사한다. 일반 이전은 기존 링크가 가리키는 버전을 그대로 보존한다. 재해 복원은 모든 키를 폐기한다. 추가 쓰기가 있으면 최신 v1과 영수증을 보존하는 경로만 허용한다.
- [검증 결과](../docs/exec-plans/active/ISSUE_41.md)는 합성 자료 기준이다. #48과 별도 승인 전에는 운영에 적용하지 않는다.

전체 인수 검사는 기존 요구사항 외에 v0 commit 014dbbeb가 있는 Git 이력, Linux 로컬 잠금, util-linux unshare와 사용자·마운트 네임스페이스, 임시 tmpfs가 필요하다. Docker 실기동은 로컬의 두 고정 이미지가 필요하며 자동으로 가져오지 않는다. 아래 명령을 solo/에서 실행한다.

```bash
node verify.mjs --check-schema
python3 check-docker.py --run
```
