# BM Solo 0.1.0 · 개인 문서함

> **개발 예정 사항** · [#37 문서 편집 계획](../docs/exec-plans/active/ISSUE_37.md). 현재는 Markdown으로 작성한다. 차기 설계에서는 기존 저장본을 그대로 보존하고 새 서식 편집본에 전용 JSON을 사용한다. 제목 기반 개요와 편집·보기 전체 화면도 후속 구현에 포함된다. 지금 운영 DB에 별도 변환 작업을 실행할 필요는 없다.

한 명이 작성하고 링크를 받은 사람이 특정 버전을 읽는 독립 사이트다. 기존 비교 앱과 계정, 저장소, 포트를 공유하지 않는다. [제품 계획](../docs/architecture/ADR-0033-solo.md) · [검증 기록](../docs/exec-plans/active/ISSUE_33.md)

[Docker 검증·폐쇄망 반입·운영](OPERATIONS.md) · [SQLite 구조와 PostgreSQL 전환 기준](../docs/architecture/ADR-0034-storage-context.md) · [#34](https://github.com/planner77/bm_webeditor/issues/34)

**정식 이미지** · [비공개 GHCR 패키지](https://github.com/users/planner77/packages/container/bm_webeditor-solo/1806578995)의 `latest`와 SHA 태그를 제공합니다. [운영 절차](OPERATIONS.md)에서 고정 digest로 내려받아 사용하세요. [#39 게시·복구 검증 기록](../docs/exec-plans/active/ISSUE_39.md)을 확인할 수 있습니다.

현재 DB_DRIVER는 sqlite만 지원한다. postgresql을 설정하면 기동을 중단한다. 다른 DB로 자동 전환하거나 데이터를 복사하지 않는다.

## 1. WSL2 Ubuntu 또는 Linux x64에서 처음 실행하기

저장소 루트에서 시작한다. Node 24.24.0, npm 11.21.3으로 검증했다. 빌드 도구는 Linux x64 전용이다. Windows에서는 WSL2 안에서 실행한다. 최초 설치는 패키지 접근이 가능한 환경 또는 사전 준비한 캐시가 필요하다.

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
tar -czf ../bm-solo-runtime.tar.gz server.mjs database.mjs store.mjs ai.mjs context.mjs backup.mjs index.html style.css dist/app.js dist/licenses.txt .env.example package.json -C .. LICENSE
sha256sum ../bm-solo-runtime.tar.gz
```

운영 머신의 새 전용 폴더에서 검증한 파일을 풀고 소유자만 읽을 수 있는 .env를 만든다. 기존 DB 경로는 DATA_DIR에 절대경로로 지정한다. 기존 .env를 덮어쓰지 않는다.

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

1. **새 문서**를 누르고 제목과 본문을 입력한다. 상위 문서와 쉼표로 구분한 태그를 선택하고 저장 또는 Ctrl+S를 누른다. 자동 저장은 없다. 미리보기에서 Markdown 제목, 목록, 인용, 표를 확인한다. 원시 HTML과 외부 이미지 로드는 제한한다.
2. **더보기(•••) → 하위 문서 만들기**로 문서 트리를 구성한다. 이동하려면 상위 문서를 바꾸고 저장한다. 다른 부모 아래에 같은 제목이 있다면 구분되는 이름을 권장한다. 제목·본문·태그 검색과 태그 필터를 함께 쓸 수 있다.
3. **기록**에서 이전 버전을 확인하고 복원한다. 제목·본문·태그를 새 버전으로 저장하고 현재 트리 위치는 유지한다. 동시 편집 충돌이 나면 **더보기 → 본문 .md 내보내기**로 본문을 보관하고 제목·태그 변경을 따로 적은 후 새로고침한다.
4. **공유 → 링크 발급 → 링크 복사**를 선택한다. 링크로 접근 가능한 누구나 해당 시점의 제목과 본문을 7일간 읽을 수 있다. 하위 문서, 태그, 이력, 이후 저장본은 포함하지 않는다. 주소는 발급 시 복사한다. 분실 시 재발급하면 이전 주소는 무효가 된다. **공유 해제**는 재조회를 차단하며 이미 열거나 복사한 내용은 회수할 수 없다.
5. 하위 문서를 먼저 이동한 후 **더보기 → 휴지통으로 이동**을 선택한다. 공유가 즉시 해제된다. 휴지통에서 복구하면 최상위에 놓인다. 영구 삭제나 이력 자동 정리는 없다.

## 3. 사내 LLM

기본값은 꺼짐이다. .env에 LLM_URL(사내 HTTPS 전체 경로, 보통 /v1/chat/completions로 끝남), LLM_MODEL, 필요 시 LLM_KEY를 지정하고 재시작한다. 사내 CA는 서버 실행 전 `export NODE_EXTRA_CA_CERTS=/path/to/ca.pem`으로 지정한다. 서버에서 내부 사설 IPv4에만 연결하며 개발용 127.0.0.1은 HTTP도 허용한다. 리디렉션은 따라가지 않는다. 운영 네트워크에서도 승인된 모델만 허용한다.

**AI → 제안 요청**을 누르면 저장 전 내용까지 포함한 본문 전체(최대 6만 자)와 요청문이 전송된다. 승인된 자료만 사용한다. 결과를 검토하고 **본문 끝에 추가**를 선택한 뒤 저장한다. 자동 실행, 자동 저장 및 다른 문서 검색은 없다.

문서 경로·제목·태그와 사이트 구조·문서 스키마 설명은 각각 선택할 수 있다. 요청을 보낼 때와 AI 창을 다시 열 때 두 선택은 해제된다. 체크하면 추가 정보가 미리 표시되고 **제안 요청**을 누를 때만 전송된다. 경로에는 열어 둔 목록 기준으로 상위 제목 최대 16개가 포함된다. 상위 문서 본문·다른 문서·DB의 실제 행과 공유 키를 자동 전송하지 않는다. 모델은 SQL을 실행할 수 없다.

## 4. 백업·복구

DB와 백업은 암호화되지 않는다. 디렉터리 접근 권한과 디스크 보호를 적용한다. 운영 데이터는 Git 작업 폴더 밖에 둔다. 백업은 온라인으로 가능하다. 경로에 기존 파일이 있으면 중단한다.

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

[#39 Markdown 변환기](../docs/architecture/SOLO_39_MARKDOWN.md)는 별도 개발 모듈이다. 현재 사이트에서 원문을 받을 때는 **더보기 → 본문 .md 내보내기**를 사용한다. 미리보기만 한 문서는 저장한 개행을 그대로 받는다. 초안이 있으면 현재 작성 중인 본문을 내보낸다. 서식 보존 파일과 손실 검토는 아직 사이트에 연결되지 않았다.

의존성을 설치한 뒤 이 폴더에서 `node --test tests/codec/v02.test.mjs`로 변환과 사본 보호를 확인한다. 아래 전체 검증은 V02와 실제 Chromium 다운로드 검사도 포함한다. [실행 결과](../docs/exec-plans/active/ISSUE_39.md)

[#38 문서 모델 계약](../docs/architecture/SOLO_38_MODEL.md)과 [검증 현황](../docs/exec-plans/active/ISSUE_38.md)을 확인한다. 모델 전용 검사는 이 폴더에서 Node 24로 `node --test tests/model/v01.test.mjs`를 실행한다. #38 전체 검증은 아래 도구에 Python jsonschema 4.26.0을 준비하고 `node verify.mjs --check-schema`를 사용한다. 이어서 Docker 호스트에서 같은 빌드로 `python3 check-docker.py --run`을 실행해 [격리 기동과 복원](OPERATIONS.md)을 확인한다. 이 모듈은 운영 중인 편집기나 DB에 아직 연결되지 않았다.

`npm test`는 빌드 후 실행한다. 캐시가 채워진 환경에서 Python Playwright와 Chromium, PyYAML을 준비하고 `node verify.mjs`를 실행한다. 기본 브라우저가 없으면 CHROMIUM에 실행 파일 절대경로를 지정한다. 18431 포트를 비워 둔다. 검사는 임시 데이터와 루프백 모델을 사용한다. 실제 비밀번호·문서·모델 키를 테스트 자료로 사용하지 않는다.

### 다음 개발 단계 (#40, 구현 예정)

[버전 원본 저장 API 상세 설계](../docs/architecture/SOLO_40_PERSISTENCE.md)와 [로컬 검증 계획](../docs/exec-plans/active/ISSUE_40.md)을 참조한다. 기존 서비스는 Markdown 기반이다. 계획된 v2 API는 rev 및 requestId로 충돌/재요청을 구분하고 원본을 형식별 보존한다. 현재 운영 이미지에는 새 API가 적용되지 않았다. #41/#48의 이전/전환 검증 및 별도 Owner 승인 전 운영 DB, 이미지, 볼륨 또는 태그를 변경하지 않는다. Codex는 실제 구현 후 사용 가능한 명령·오류 및 복원 절차로 이 안내를 갱신한다.
