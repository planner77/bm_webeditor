# BM Solo · Docker 검증 및 운영

## 0.7.0 신규 설치와 폐쇄망 반입

[정식 0.7.0](https://github.com/planner77/bm_webeditor/releases/tag/v0.7.0) · [비공개 GHCR](https://github.com/users/planner77/packages/container/bm_webeditor-solo/1817282970) · linux/amd64 · `sha-7ab7ad6bde74a6fafd09c59988f1a80a37c75be3` · `ghcr.io/planner77/bm_webeditor-solo@sha256:551764618e1f6de5a82529c0e39c6b6153b806a289812859bc4264e279b4ae31`

이미지 ID `sha256:a44f0b1fd8aa8491ce6b1935f26f7b56dde059bc8fe8bff206aa9a0d6b971429`. 연결망에서 `DIGEST=sha256:551764618e1f6de5a82529c0e39c6b6153b806a289812859bc4264e279b4ae31`로 지정한다. 배포에는 검증한 digest를 고정한다. `latest`는 이동할 수 있다.

**기존 설치**는 [전환과 복구](#070-전환과-복구)를 먼저 확인한다. DB, 이미지 폴더, 기존 제어 파일과 설정을 함께 백업하고 복원 검증을 마쳐야 한다. 승인 전에 운영 서비스를 중지하거나 새 이미지에 연결하지 않는다.

아래 예제는 신규 v1 전용이다. 기존 설치에는 적용하지 않는다. 운영자는 기존 제어 파일과 프로젝트, 포트, .env, 데이터·백업 볼륨, DB 세대, 현재 이미지 ID를 먼저 대조한다. 미저장 작업을 보존하고 쓰기를 중지한 뒤 최신 백업을 별도 볼륨에 복원해 검증한다. 전환 시 기존 설정에서 승인된 이미지 참조만 바꾼다. 장애 시 쓰기를 차단하고 최신 DB·저널을 보존한다. v2가 저장되면 0.6.0 직접 복귀를 금지한다.

1. 연결망에서 정식 릴리스의 digest, revision, 이미지 ID를 신뢰할 수 있는 경로로 확보한다. 아래 명령은 기존 인증을 사용한다. 불일치하거나 버전이 아직 게시되지 않았다면 중단한다. 0.4.0은 [기존 이미지와 검증값](#040-받기와-실행-검증)을 사용한다.

~~~bash
repo=ghcr.io/planner77/bm_webeditor-solo
docker pull --platform linux/amd64 "$repo@${DIGEST:?}"
docker image inspect "$repo@$DIGEST" --format '{{.Id}} {{.Os}}/{{.Architecture}} {{json .Config.Labels}}'
# 로컬 태그가 비어 있는지 먼저 확인한다. 기존 태그를 덮어쓰지 않는다.
docker tag "$repo@$DIGEST" bm-solo:import-070
docker save -o solo-070.tar bm-solo:import-070
sha256sum solo-070.tar > solo-070.tar.sha256
~~~

2. 반입 파일과 별도 전달받은 SHA256을 대조한다. 폐쇄망에서도 같은 태그가 이미 있으면 덮어쓰지 않는다. 반입 후 ID, linux/amd64, OCI version 0.7.0 및 revision을 원본과 대조한다. tar 해시와 이미지 ID는 registry digest와 각각 다르다.

~~~bash
sha256sum -c solo-070.tar.sha256 && docker load -i solo-070.tar
docker image inspect bm-solo:import-070 --format '{{.Id}} {{.Os}}/{{.Architecture}} {{json .Config.Labels}}'
~~~

3. 전용 빈 폴더에 **solo/compose.yaml과 solo/.env.example**만 복사한다. 저장소 루트 Compose 사용 금지. 셸에 같은 이름의 변수가 있으면 먼저 해제한다. `umask 077` 후 `cp -n .env.example .env`로 준비하고 OWNER_PASSWORD에 긴 무작위 값을 넣는다(0.4.0 최소 16자, #60, 0.5.0~0.7.0 최소 12자). SOLO_IMAGE는 검증한 저장소@digest 또는 반입한 bm-solo:import-070으로 바꾼다. PORT와 PUBLIC_ORIGIN의 주소·포트를 맞춘다. 기본 바인딩은 로컬 전용이며 외부 서비스는 아래 프록시 정책을 따른다.
4. `docker compose ls -a`, `docker ps -a`, `docker network ls`, `docker volume ls`와 호스트의 수신 포트를 확인한다. SOLO_PROJECT와 두 볼륨 이름은 미사용이어야 하며 서로 다른 볼륨을 지정한다. 중복·누락·다른 프로젝트의 볼륨·점유 포트·이미지 부재 시 **기동하지 않는다**. Compose가 기존 볼륨을 자동 거부한다고 가정하지 않는다. 비밀이 포함되는 config 출력과 로그는 로컬에서만 확인한다.

~~~bash
docker compose --env-file .env -f compose.yaml config --quiet &&
docker compose --env-file .env -f compose.yaml up -d --pull never --no-build --wait solo
docker compose --env-file .env -f compose.yaml ps solo
docker compose --env-file .env -f compose.yaml logs --tail 10 solo
~~~

5. 지정한 주소의 /readyz, 로그인, 합성 문서 저장과 기록을 확인한다. 같은 폴더에서 `docker compose stop solo`, `docker compose start --wait solo` 후 재확인한다. 재생성은 위 up에 `--force-recreate`를 추가한다. 같은 볼륨에서 재로그인·재열기와 아래 백업·격리 복원을 확인한다. 운영에서 볼륨 삭제 명령을 사용하지 않는다.


## 0.6.0 신규 설치와 폐쇄망 반입

[정식 0.6.0](https://github.com/planner77/bm_webeditor/releases/tag/v0.6.0) · [비공개 GHCR](https://github.com/users/planner77/packages/container/bm_webeditor-solo/1816581018) · linux/amd64 · `sha-6c7f7fe6a76db2e8cbcdc0bb8fa4dad07b29f288` · `ghcr.io/planner77/bm_webeditor-solo@sha256:e4c89bb10ae4387c62e8df6869d741a3d551ba5d4aa469ee987e80737d1f2cdb`

이미지 ID `sha256:fdf6b9212dd08525a83061beecce6f77a2489c86e6739dbd38854bc8126df4ae`. 연결망에서 `DIGEST=sha256:e4c89bb10ae4387c62e8df6869d741a3d551ba5d4aa469ee987e80737d1f2cdb`로 지정한다. 별도 경로로 받은 전송 파일 해시와 실제 반입본을 대조한다.

이전 버전의 [설치 및 반입 절차](https://github.com/planner77/bm_webeditor/blob/v0.6.0/solo/OPERATIONS.md#060-신규-설치와-폐쇄망-반입)는 v2 데이터가 없는 사본에 한한다.

## 0.5.0 신규 설치와 폐쇄망 반입

[정식 0.5.0](https://github.com/planner77/bm_webeditor/releases/tag/v0.5.0) · [비공개 GHCR](https://github.com/users/planner77/packages/container/bm_webeditor-solo/1814431617) · linux/amd64 · `sha-b46f479533eb0a94cd60f562c188cee4f4ca7f67` · `ghcr.io/planner77/bm_webeditor-solo@sha256:77c0cccd754fbe0869b2bde2efc6efa0609155b4a1c5a3fdb2e494795a2f5a5d`

이미지 ID `sha256:99225cdaf2b0a3b52554e9b4e4f46567696bf6f59232150e1616412000a1dd55`. 0.5.0을 반입할 때는 `DIGEST=sha256:77c0cccd754fbe0869b2bde2efc6efa0609155b4a1c5a3fdb2e494795a2f5a5d`로 설정한다. 반입 tar는 전송할 때마다 따로 해시를 확인한다.

0.5.0 전용 절차는 [당시 설치 문서](https://github.com/planner77/bm_webeditor/blob/v0.5.0/solo/OPERATIONS.md#050-신규-설치와-폐쇄망-반입)에 보존한다. 이전 이미지는 별도 태그로 보관한다.

[#34 검증 환경과 결과](../docs/exec-plans/active/ISSUE_34.md)를 참조한다. 운영 전 반드시 아래의 실제 Docker 검사를 통과시킨다. 기존 비교 앱의 Compose와 데이터는 별개다.

## DB 세대에 맞는 정식 이미지 선택

**기존 v0 DB에는 0.7.0·0.6.0·0.5.0·0.2.0·0.3.0·0.4.0·latest를 연결하지 않는다.** 2026-12-21 Owner 승인으로 [0.3.0 전환과 전수 대조](../docs/exec-plans/active/ISSUE_48.md#030-운영-전환)를 마쳤다. 기존 v0 원본과 중지한 0.1.0은 보관한다. 운영 데이터 디렉터리나 볼륨을 비워 기동하지 않는다.

| 사용 대상 | 이미지 | 확인 기록 |
|---|---|---|
| 동결 Markdown v0 격리 점검 | 0.1.0 · `ghcr.io/planner77/bm_webeditor-solo@sha256:9e89c43222dfd5b99cd02b9207bc14662588a9c9893451e2bcfd1717761fd1e3` | [#39 운영 기록](../docs/exec-plans/active/ISSUE_39.md) · [#39 당시 도구](https://github.com/planner77/bm_webeditor/tree/014dbbeb39188705e3a839318c0a8a945a6ceb79/solo) |
| 운영 및 신규 DB 세대 1 · 문서 v1/v2 | 0.7.0 · `sha-7ab7ad6bde74a6fafd09c59988f1a80a37c75be3` | [운영 전환 기록](../docs/exec-plans/active/ISSUE_66.md#070-운영-전환) |
| 직전 정식 버전 · v2 기록이 없는 호환 사본만 | 0.6.0 · `sha-6c7f7fe6a76db2e8cbcdc0bb8fa4dad07b29f288` | [운영 전환 기록](../docs/exec-plans/active/ISSUE_64.md#060-검증과-운영-전환) |
| 이전 정식 v1 | 0.5.0 · `sha-b46f479533eb0a94cd60f562c188cee4f4ca7f67` | [운영 전환 기록](../docs/exec-plans/active/ISSUE_61.md) |
| 이전 정식 v1 | 0.4.0 · `sha-c8b09748e90f0014dea2df045eee82d583d75a93` | [비공개 패키지](https://github.com/users/planner77/packages/container/bm_webeditor-solo/1810834704) · [검증과 전환 기록](../docs/exec-plans/active/ISSUE_59.md) |
| 구판 v1 호환성 확인 | 0.3.0 · `sha-637bee8c569444424548ce37af9009c43879043b` | [비공개 패키지](https://github.com/users/planner77/packages/container/bm_webeditor-solo/1809187572) · [게시 결과](../docs/exec-plans/active/ISSUE_48.md#030-게시-및-실행-결과) |
| #40 전용 v1 기본 테이블 검증 | 0.2.0 · `sha-c13406c8165f6c32f22bd12970002115411ee0e7` | [#40 비공개 패키지](https://github.com/users/planner77/packages/container/bm_webeditor-solo/1806750464) · [게시 및 검증 기록](../docs/exec-plans/active/ISSUE_40.md) |

위 이미지는 linux/amd64용이다. 비공개 GHCR 읽기 권한과 기존 Docker 인증을 확인한다. `latest`는 이동할 수 있으므로 재현에는 digest를 쓴다. 비교 앱과 패키지가 다르다.

### 전환 후 운영 점검

- 전환 전에 열어 둔 탭에 미저장 내용이 있으면 먼저 안전하게 보관한다. 기존 주소에서 새로고침 후 다시 로그인한다. 구판 Compose는 시작하지 않는다. 기존 설정 파일은 그대로 두고 전용 실행 명령에서 기존 프로젝트와 두 볼륨, 고정 이미지, 쓰기 모드를 확인한다. 호스트별 명령과 보관 위치는 비공개 운영 인계서에 있다.
- 아래 명령은 인계서의 전용 Compose 실행 파일을 `CTL`로 지정한 뒤 사용한다. 현재 프로젝트와 이미지부터 대조한다. 일반 설치 예제의 기본 Compose를 운영 명령으로 사용하지 않는다.

~~~bash
"$CTL" ps solo
"$CTL" exec -T solo node -e 'fetch("http://127.0.0.1:8310/readyz").then(async r=>{if(!r.ok||!(await r.json()).ready)throw Error(); console.log("ready")})'
~~~

- 일반 이전은 링크를 유지한다. 전환 시점 보관본과 이후 일상 백업을 구분한다. 아래 백업 예제도 현재 프로젝트에서 실행하고 복호화와 무결성을 검증한다. 동일 PC의 암호화 사본은 장비 분실에 대비한 외부 보관을 대신할 수 없다.
- 신규 쓰기가 가능해졌다. 첫 실사용 버전의 저장 시각과 rev를 비공개로 기록한다. 초안·이동·공유 변경은 버전 증가 없이도 발생한다. 장애 시 신규 쓰기를 막고 최신 v1, 저널, 동결 v0를 모두 보존한다. 변경 여부가 불명확해도 구판 자동 복귀를 금지한다.
- 승인된 [V12 호환 빌드](#v12-통합-검증과-복귀)는 API 점검 모드를 지원하지 않는다. 외부 접속을 막고 복제본을 읽기 전용으로 마운트한다. 최신 v1의 전체 테이블, 초안, 링크 회수와 재시도 결과를 대조한 후 복구한다. 별도 재해 복원에서만 기존 링크와 서식 공개 승인을 폐기한다.

### 0.4.0 받기와 실행 검증

[GitHub Release](https://github.com/planner77/bm_webeditor/releases/tag/v0.4.0)에 대응하는 제품 커밋은 `c8b09748e90f0014dea2df045eee82d583d75a93`이다. 정식 태그 `0.4.0`과 게시 당시의 `latest`는 같은 manifest를 가리킨다. 재현할 때는 아래 digest를 사용한다.

~~~bash
export IMAGE=ghcr.io/planner77/bm_webeditor-solo@sha256:b70b1285d3d9f5fcc4f44877dadc5c5cd1a9ad20763f3ecbcd1d72bc711421be
docker pull --platform linux/amd64 "$IMAGE"
docker image inspect --format '{{.Id}} {{index .Config.Labels "org.opencontainers.image.version"}} {{index .Config.Labels "org.opencontainers.image.revision"}}' "$IMAGE"
~~~

기대값은 `sha256:dd821270549c9d54ca77738411c945f7ee15ac72baa257d524a6359fdbeb0316`, `0.4.0`, 위 제품 커밋 순이다. 일치하지 않으면 중단한다. 격리 검증용 PC에서 v0.4.0 소스와 아래의 검증 환경을 준비하고 solo/에서 다음 검사를 실행한다. 런타임 파일 22개와 백업·복원·공유·모의 모델이 검사 대상이다.

~~~bash
node verify.mjs --check-schema
python3 check-docker.py --run --image "$IMAGE"
~~~

1. 새 설치는 0.4.0의 compose.yaml과 .env.example을 사용해 별도 프로젝트와 새 볼륨을 지정한다. [모델 연결](#040-모델-연결)은 선택 사항이다.
2. 기존 v1 환경에서는 변경 전에 편집 내용을 보관하고 현재 이미지 digest, 설정, 프로젝트 이름과 두 볼륨을 대조한다. [백업·복원](README.md#4-백업복구)을 격리 검증한 후 서비스를 정상 중지하고 동결 사본을 보관한다. 기존 v1을 그대로 사용하며 DB 이전은 없다.
3. 기존 설정 전달 방식을 유지하고 이미지 참조에 SOLO_IMAGE로 위 IMAGE 값을 적용한다. 전용 제어 파일이 있으면 그 파일에서 지정한 digest도 대조한다. 기존 프로젝트에서 `docker compose config --quiet`로 확인한다. `docker compose up -d --pull never --no-build --no-deps --force-recreate --wait solo`로 재생성한다. 제어 파일이 프로젝트와 설정을 지정하는 경우 두 명령의 docker compose 부분을 해당 파일로 대체한다. 원본 설정과 inspect 출력을 공유하지 않는다.
4. [전환 후 점검](#전환-후-운영-점검)과 인증, 단일 writer, 스키마와 전체 데이터 보존을 확인한다. 신규 쓰기가 있으면 과거 백업으로 현재 DB를 덮어쓰지 않는다. 직전 이미지는 [AI 통합판](#ai-개발-이미지와-운영-경계)이다. 이상 시 쓰기를 차단하고 최신 데이터와 저널을 확보한 뒤 독립 복제본에서 구판 호환성을 확인한다.

### 0.3.0 받기와 실행 검증

빈 검증 환경에서 다음을 실행한다. `latest`와 `0.3.0`은 게시 시점에 같은 manifest를 가리켰다. 재현에는 아래 고정값을 사용한다.

~~~bash
IMAGE=ghcr.io/planner77/bm_webeditor-solo@sha256:323d581a2c0e8b9a5276f34ff392a7beaf361e3ce0076a2308c12fa7962f5f39
docker pull --platform linux/amd64 "$IMAGE"
docker image inspect --format '{{.Id}} {{index .Config.Labels "org.opencontainers.image.version"}} {{index .Config.Labels "org.opencontainers.image.revision"}}' "$IMAGE"
~~~

기대값은 `sha256:b2270ca327350dc9d7fba73204839c56c7724d497ce8b6162ee44a647403faa3`, `0.3.0`, `637bee8c569444424548ce37af9009c43879043b` 순이다. 인증 오류가 나면 비공개 패키지 읽기 권한과 Docker 인증을 확인한다. 조회값이 다르면 기동하지 않는다. 운영 환경에 연결하지 않고 격리 실행까지 확인하려면 아래 개발 PC 준비 조건과 V12의 구판 고정 이미지 두 개를 갖추고, 해당 소스의 저장소 루트에서 같은 셸로 실행한다.

~~~bash
cd solo
node verify.mjs --check-schema
python3 check-docker.py --run --image "$IMAGE"
~~~

임시 프로젝트에서 런타임 파일 16개, 비루트 기동·상태, 저장·재시작·공유·복원을 확인한다. 이 검사에서 사용하는 합성 데이터는 운영 DB와 분리된다. 0.3.0의 초안·서식 참조가 기록된 DB를 0.2.0에 연결하지 않는다. 이전 도구는 [로컬 CLI](migration/cli.py)로 별도 실행하며 이 이미지를 받는 것만으로 기존 데이터가 이전되지 않는다.

### 새 v1 환경에서만 0.2.0 받기

아래는 #40 당시의 기본 v1 DB에 한정한 이전 버전 재현 절차다.

```bash
IMAGE=ghcr.io/planner77/bm_webeditor-solo@sha256:8bea4af95c1f8881c6862ff5aa3cd3ede258e24e28e08d46bfea64beae4aee9e
docker pull --platform linux/amd64 "$IMAGE"
docker image inspect --format '{{.Id}} {{index .Config.Labels "org.opencontainers.image.version"}} {{index .Config.Labels "org.opencontainers.image.revision"}}' "$IMAGE"
```

기대값은 이미지 ID `sha256:2f8c5de70ea5e44383bd24a91400b27c6ef807ce3194c3747c8e5f45852cf91e`, 버전 `0.2.0`, revision `c13406c8165f6c32f22bd12970002115411ee0e7`다. 검증한 뒤 빈 전용 폴더에 solo/compose.yaml과 solo/.env.example을 복사한다. .env의 SOLO_IMAGE에 위 IMAGE 전체를 지정한다. 기존 운영과 겹치지 않는 프로젝트명, 포트, PUBLIC_ORIGIN, 데이터 및 백업 볼륨 이름을 지정한다. 예시 파일의 기본값을 그대로 사용하면 기존 운영과 충돌할 수 있다. 외부 모델은 기본 해제 상태다.

## 개발 PC에서 검증

WSL2 Linux x64, Docker Engine과 Compose 플러그인(up --wait 및 config --format json 지원, 검증 버전 v5.5.1), Node 24, Python 3, jsonschema, PyYAML, Playwright와 Chromium을 준비한다. 기존 승인된 인증과 프록시·CA만 사용한다. 저장소 루트에서 실행한다.

```bash
cd solo
# 최초 npm 캐시가 비어 있을 때만 실행
npm ci --ignore-scripts --no-audit --no-fund
node verify.mjs --check-schema
python3 check-docker.py --run
```

첫 검사는 오프라인 재설치·빌드·서버·브라우저와 Docker 입력 및 YAML 정적 검사다. 두 번째는 첫 검사에서 생성한 번들·고지와 런타임 소스 및 LICENSE의 SHA256을 이미지와 대조한다. 두 명령은 순서대로 실행한다. 별도 임시 프로젝트·가상 계정·합성 DB·루프백 포트를 사용한다. Compose 해석, 빌드, 이미지 ID 일치, 비루트 기동, 읽기 전용 루트, 볼륨 권한, 헬스체크, 저장, 강제 재생성, 공유본 유지, 백업, 새 볼륨 복원, 과거 링크 거부, 재발급·회수와 복원 후 저장 및 재기동을 점검한다. 운영 .env와 override를 읽지 않는다. 성공하면 임시 볼륨만 정리하고 검사한 로컬 이미지 이름을 출력한다. 실패하면 임시 프로젝트 이름으로 상태를 확인하고 해당 검사 자원만 정리한다. 운영 환경에서 down -v 또는 전역 prune을 실행하지 않는다.

## 이미지 준비와 반입

루트의 Dockerfile은 비교 앱이다. Solo는 루트에서 `docker build --platform linux/amd64 -f solo/Dockerfile -t bm-solo:local .`로 빌드한다. 빌드 시 고정한 Node·Alpine 이미지, npm 및 Alpine APK 저장소가 필요하다. 고정한 패키지가 없으면 빌드를 중단하고 버전 변경과 전체 검증을 함께 진행한다. 실제 운영 이미지는 셸과 npm을 포함하지 않는다. 로컬에 준비한 이미지의 재검증은 solo에서 `node verify.mjs --check-schema` 후 `python3 check-docker.py --run --image "$IMAGE"`를 실행한다. 운영 반입 시 재빌드 없이 앞서 실제 검사한 이미지 ID와 태그를 사용한다. Dockerfile 전용 allowlist로 루트 LICENSE와 Solo 소스만 전송한다. 운영 배포 전 베이스 패치, 라이선스, SBOM과 취약점 검토를 수행한다.

```bash
# 검증한 정확한 이미지 이름을 IMAGE에 지정한 후 빌드 PC에서 실행
docker image inspect --format '{{.Id}}' "$IMAGE"
docker save -o bm-solo.tar "$IMAGE"
sha256sum bm-solo.tar > bm-solo.tar.sha256
# 반입 후 운영 PC에서 실행
sha256sum -c bm-solo.tar.sha256
docker load -i bm-solo.tar
docker image inspect --format '{{.Id}}' "$IMAGE"
```

승인한 원본 해시 및 이미지 ID와 비교해 불일치 시 중단한다. 운영 폴더에는 compose.yaml과 .env.example을 함께 복사한다. .env는 운영 PC에서 소유자가 생성하고 권한을 600으로 제한한다. 전체 compose config 출력, inspect 환경변수, 키가 들어간 로그를 공유하지 않는다. 환경변수는 Docker 관리자에게 노출될 수 있다.

## 신규 v1 환경 최초 기동

1. `cp -n .env.example .env` 후 OWNER_PASSWORD, PUBLIC_ORIGIN, PORT, SOLO_IMAGE, 프로젝트명, 데이터 및 백업 볼륨 이름을 확인한다. 기존 v0 환경의 .env를 재사용하지 않는다. DB_DRIVER는 sqlite로 유지한다. 생략하면 SQLite를 사용하며 명시한 빈 값과 다른 드라이버는 거부한다. 단일 인스턴스로 기동한다. 데이터와 백업에는 서로 다른 볼륨을 지정한다.
2. 호스트 127.0.0.1만 노출한다. 다른 PC에서 공유하려면 전용 HTTPS 도메인과 [Nginx 설정](README.md)을 적용한다. 컨테이너의 127.0.0.1은 컨테이너 자신이다. 사내 모델에는 컨테이너에서 접근할 수 있는 사설 HTTPS 주소와 CA가 필요하다.
3. 필요 시 compose.override.yaml에서 solo 서비스에 CA 파일을 읽기 전용으로 마운트하고 NODE_EXTRA_CA_CERTS를 해당 내부 경로로 설정한다. 인증서 검증을 끄지 않는다.
4. `docker compose config --quiet`와 `docker compose up -d --pull never --wait`를 실행한다. `docker compose ps`와 기본 포트 기준 `curl -fsS http://127.0.0.1:8310/readyz`로 확인한다. PUBLIC_ORIGIN이 HTTPS라면 인증은 해당 HTTPS 주소에서 검증한다. DB 점검은 LLM 또는 프록시 연결 검사가 아니다.
5. 같은 세대의 파일형 Solo에서 옮길 때는 아래 절차에 따라 빈 볼륨에 복원한 후 기동한다. 호스트 DATA_DIR 경로는 컨테이너에 자동 연결되지 않는다.

## 동일 세대 백업·복원·롤백

**0.6.0부터 적용되는 이미지 보관** · 이 소스의 서버는 /data/solo.db.images/ 아래에 변경하지 않는 PNG 파일을 둔다. DB 저장본·휴지통·과거 버전·보존 초안에 연결된 이미지를 백업한다. 저장하기 전 탭 안에만 남은 변경은 별도로 보관한다. 실행 취소와 오래된 이력을 지키기 위해 업로드 직후 중단하거나 편집기에서 지운 파일도 자동 삭제하지 않는다. 일상 백업 도구는 저장본과 초안에서 참조하지 않는 파일을 제외한다. 운영 전환 시에는 미참조 파일을 포함한 전체 이미지 디렉터리도 별도로 암호화해 보존한다. 디스크 여유를 확인하고 운영 디렉터리에서 개별 파일을 삭제하지 않는다.

이미지를 사용한 뒤에는 해당 파일을 인식하는 같은 소스의 백업·복원 도구를 사용한다. 0.5.0 이하의 방식으로 DB만 복사하거나 구형 백업 도구를 혼용하면 그림을 잃을 수 있다. 파일이 없거나 길이·해시·PNG 검증이 실패하면 작업을 중단하고 보관본을 보존한다. 복원 중에는 서버를 기동하지 않는다. 중단 후 대상에 파일이 남았다면 원인을 조사하고 새 빈 경로에서 재시도한다.

- 운영 DB는 로컬 Docker 볼륨 /data에 둔다. /backups도 같은 호스트에 있으므로 암호화한 별도 보관소로 복제한다. DB 및 백업 파일은 Git에 추가하지 않는다.
- 기존 Solo 파일형 설치에서는 [온라인 백업](README.md)을 만들고, 필요한 경우 아래의 외부 백업 복원 절차를 사용한다.
- 컨테이너에서 온라인 백업을 수행하는 예시다. 파일명은 중복되지 않게 지정한다.

```bash
umask 077
set -eu
bundle="solo-$(date +%Y%m%d-%H%M%S)"
file="$bundle/solo.db"
mkdir -m 700 "$bundle"
docker compose exec -T solo node -e 'require("node:fs").mkdirSync(process.argv[1],{mode:0o700})' "/backups/$bundle"
docker compose exec -T solo node backup.mjs backup "/backups/$file"
docker compose cp "solo:/backups/$bundle/." "./$bundle/"
find "$bundle" -type f -print0 | sort -z | xargs -0 sha256sum > "$bundle.sha256"
sha256sum -c "$bundle.sha256"
```

- 복원 전 원본을 보존하고 `docker compose stop solo`로 쓰기를 중단한다. .env에서 SOLO_DATA_VOLUME만 새 빈 이름으로 바꾼다. 백업 볼륨은 그대로 유지한다. Compose가 기존 데이터 볼륨의 이름 불일치를 경고하면 원래 이름과 새 이름을 대조하고 기존 볼륨을 보존한다. 아래 둘 중 한 가지 방법을 사용한다. 외부 파일은 먼저 해시를 확인하고 컨테이너 UID 1000이 읽을 수 있도록 전용 경로에 준비한다.

```bash
# 기존 백업 볼륨에서 복원
docker compose run --rm --no-deps solo node backup.mjs restore "/backups/$file"
# 또는 별도 보관 파일에서 복원
sha256sum -c "$bundle.sha256"
docker compose run --rm --no-deps -v "$PWD/$bundle:/restore:ro" solo node backup.mjs restore /restore/solo.db
```

- 복원 도구는 존재하는 DB를 덮어쓰지 않고 공유 링크를 모두 폐기한다. 기동 후 문서·버전 수, 링크 거부, 로그인, 저장 및 재시작을 확인한다. 그림이 있다면 현재 본문과 과거 버전, 초안에서 표시와 캡션을 확인한다. 새 공유 링크는 필요한 경우에만 발급한다.
- 업데이트 전 백업, 기존 이미지 ID와 볼륨 이름, .env를 보호된 위치에 보관한다. 읽기·쓰기, 디스크 여유, 최근 백업 성공 시각, 컨테이너 상태와 재시작 수를 점검한다. unhealthy 표시는 자동 재시작을 보장하지 않는다.
- 실패 시 새 쓰기를 중지하고 양쪽 데이터를 보존한다. 이전 이미지와 호환되는 백업을 새 볼륨에 복구한다. 업데이트 이후 쓰기가 있으면 차이를 확인하고 대조가 끝나기 전 원본으로 전환하지 않는다.

### #40 정식 이미지의 v1 저장소와 격리 복구

#39 당시 설정은 보존한다. [#40 저장 계약](../docs/architecture/SOLO_40_PERSISTENCE.md) 검증은 새 합성/임시 DB와 전용 Docker 프로젝트·볼륨에서만 수행한다. 기존 데이터의 세대 변경은 #41 복제본 이전 및 #48 통합 판정 후 별도 승인 사항이다. 일반 복제본은 링크를 유지하고 재해 복원은 링크를 폐기한다. JSON 버전 쓰기 이후 구형 이미지에 새 DB를 연결하거나 과거 백업으로 덮어쓰지 않는다. 현재 운영은 별도 프로젝트로 분리했다.

- 별도 빈 DATA_DIR과 [개발용 파일 목록](README.md)을 사용한다. 새 파일만 한 트랜잭션으로 생성한다. 기존 빈 파일·v0·부분 복제본·미지원 세대는 기동 거부다. 기존 파일 삭제, pragma 변경이나 수동 marker 수정으로 해결하지 않는다. v0 복구는 #39 도구를 유지한다.
- v1의 `/readyz`가 503이면 다른 writer와 용량부터 점검한다. 잠금이 풀리지 않거나 검증이 실패하면 쓰기를 멈추고 DB와 저널을 보존한다. 정상 백업을 **새 디렉터리**에 복구한다. 백업과 대상은 암호화되지 않으므로 전용 로컬 파일시스템과 소유자 전용 권한을 사용한다.
- `backup`은 읽기 스냅샷과 복사본에서 모든 버전의 원본·파생본·지문, 최신 rev·계층·링크·영수증을 대조한다. 일반 복제본에는 유효한 공유 키가 남는다. `restore`는 링크만 삭제하고 검증한 뒤 빈 대상 이름에 완성본을 하드 링크한다. 동일 디렉터리에서 하드 링크를 지원해야 한다. 기존 대상은 덮어쓰지 않는다.
- 중단 시 `.solo-copy-*` 임시 디렉터리가 남을 수 있다. 공유 정보가 담겼을 수 있으므로 서버에 연결하지 않는다. 작업 종료와 정상 복구본을 확인하고 해당 작업의 임시 자료만 보호 절차에 따라 정리한다. 공간 부족(ENOSPC)은 여유 공간 확보 후 새 경로로 재시도한다. 복구본에서 이력과 고정 링크 거부, 같은 요청의 영수증 재생, 새 저장과 재기동을 점검한다.
- `python3 check-docker.py --run`은 해당 빌드의 런타임 파일 전체에 대해 SHA-256 및 파일 목록을 대조한다. 네트워크 없는 별도 기동과 4 KiB 임시 백업 공간 부족, Compose 재생성·전환·복원·영수증·공유를 검사한다. 이전 #39 이미지는 #39 소스의 검사기와 짝지어 사용한다.


## #41 · 합성 v0 백업으로 이전과 복귀 연습하기

이 절차는 **격리 실습용**이다. 현재 운영과 분리한다. 운영 DB·볼륨·백업이나 운영 설정을 열지 않는다. #48에서 동결, 두 writer 차단, 실제 복구 창, 읽기 확인과 첫 쓰기를 별도로 승인해야 한다. 도구에는 운영 활성화 기능이 없다. [계약](../docs/architecture/SOLO_41_MIGRATION_TOOL.md)과 [실측 기록](../docs/exec-plans/active/ISSUE_41.md)을 함께 본다.

### 준비

- Linux x86_64 로컬 파일시스템에서 본인 계정으로 실행한다. 디렉터리 잠금, SQLite 잠금, 하드 링크, 파일·디렉터리 동기화가 필요하다. 네트워크 드라이브, 동기화 폴더, 공동 쓰기 경로는 피한다. 동결본과 작업 폴더는 같은 전용 폴더에 둔다. 이 경로가 실제 운영 볼륨인지 도구가 판별할 수 없으므로 격리된 호스트에서만 실행한다.
- 저장소의 `solo/`에서 Node 24, npm 11, Python 3.12와 내장 SQLite를 사용한다. Python 도구는 서버 이미지에 들어 있지 않다. Git 전체 이력은 v0 모듈 재현 검사에 필요하다. 아래 설치는 lock에 맞는 npm 캐시가 준비된 상태에서 실행한다.
- 원본은 별도 디렉터리에 보존한 **동결된 v0 단일 파일 백업**이어야 한다. 아래 예제는 합성 파일을 새로 만든다. 서버가 열고 있는 DB를 복사하거나 저널·WAL 파일을 떼어내지 않는다. 원본 파일을 수정하거나 이름만 바꾸어 입력으로 사용하지 않는다. 외부 보관 백업과 복원 검증은 별도다. 작업 폴더 안의 독립 사본은 같은 디스크 장애까지 대비하지 못한다.

```bash
set -eu
umask 077
npm ci --offline --ignore-scripts --no-audit --no-fund
npm run build
D=$(mktemp -d)
python3 - "$D" <<'PY'
import sys
from pathlib import Path
sys.path.insert(0, 'tests/migration')
from fixture import seed
seed(Path(sys.argv[1]) / 'frozen.v0.db')
PY
J="$D/job"
S="$D/frozen.v0.db"
C="$D/candidate.v1.db"
python3 migration/cli.py inspect --source "$S" --job-dir "$J"
python3 migration/cli.py prepare --source "$S" --job-dir "$J"
python3 migration/cli.py migrate --job-dir "$J"
python3 migration/cli.py resume --job-dir "$J"
python3 migration/cli.py verify --job-dir "$J"
python3 migration/cli.py rehearsal --job-dir "$J" --target "$C"
python3 migration/cli.py rehearsal --job-dir "$J" --target "$C" --check candidate
```

1. `inspect`는 원본을 읽기 전용으로 열고 세대·DDL·무결성·관계·타입·UTF-8·한도와 공간을 확인한다. 경로에 .. 성분 없이 정규 절대 경로를 사용한다. 폴더 0700, 입력 0400 또는 0600, 단일 링크, 소유자 일치가 필요하다. 시작 시 폴더에는 `frozen.v0.db`만 있어야 한다. `available`과 `required`는 바이트다. 6배 원본 크기 + 버전당 1,024바이트 + 16MiB를 준비 기준으로 잡았다. 실제 최대 사용량은 파일시스템·추가 보관본에 따라 달라진다.
2. `prepare`는 별도 inode의 `job/backup.db`와 `job/stage.db`를 만들고 `job.json`에 기준을 고정한다. 입력과 백업은 변경하지 않는다. `migrate`는 최대 100개 버전 또는 원문 8MiB씩 체크포인트와 함께 커밋한다. 중단됐다면 동일한 폴더·도구·환경에서 `resume`을 실행한다. 정상 완료 후 예제처럼 다시 실행하면 `inserted=0`이다. 중단된 prepare는 재개 대상이 아니다.
3. `verify`는 원본 전 행, 키와 저장 타입·바이트, 버전별 Markdown 지문과 빈 영수증을 독립 대조한다. 예제는 문서 3개, 휴지통 1개, 버전 4개, 과거 버전 1개, 링크 2개 중 만료 1개다. `at`은 준비 시각(ms), `retained`는 기존 일반·과거·휴지통 버전 총수다. `reasons`는 버전별 최초 경고 또는 `KEEP_ORIGINAL` 집계다. 분류 결과와 관계없이 모든 원문을 보존한다.
4. `copying`·`verified` 파일은 서버에서 열지 않는다. `rehearsal`은 전수 대조한 다른 복제본만 active로 만든다. **명령 성공과 해당 `--check` 성공을 모두 확인한 뒤** 격리된 일회용 사본만 연다. 기존 제품은 완료 기록을 읽지 않는다. 파일명이나 active 표지만 믿고 직접 기동하지 않는다. 원래 주소로 공개하거나 외부 방문자를 연결하지 않는다.

### 복귀 경로 결정

후보를 멈추고 쓰기·공유 변경을 모두 차단한다. 기존 동결본과 후보를 동시에 서비스하지 않는다. 아래 두 경로 중 상황에 맞는 한 가지만 실행한다.

**아직 쓰기가 없을 때** 다음 검사가 성공하면 `return.v0.db`의 별도 사본을 위 표의 0.1.0 이미지와 짝지어 격리 확인한다. 후보의 물리 지문과 전체 행이 준비 상태와 같아야 한다. 공유 회수·휴지통 변경만 있었어도 이 경로는 중단한다.

```bash
python3 migration/cli.py rehearsal --job-dir "$J" --target "$C" --rollback before
python3 migration/cli.py rehearsal --job-dir "$J" --target "$C" --check before
```

**쓰기가 한 번이라도 있었다면** 이전 백업으로 덮어쓰지 않는다. 아래는 실습 후보 자체에서 합성 쓰기를 마치고 종료한 경우다. 이 도구가 추적하지 않은 다른 DB에 쓴 경우에는 진행하지 않는다.

```bash
python3 migration/cli.py rehearsal --job-dir "$J" --target "$C" --rollback after
python3 migration/cli.py rehearsal --job-dir "$J" --target "$C" --check after
```

`archive.v0.db`와 `archive.v1.db`를 모두 보존한다. `return.v1.db`는 중지한 최신 v1의 연속 복제본이다. 이 #41 기본 테이블 실습에 한해서 고정 0.2.0 호환 빌드에서 이 복제본의 사본으로 JSON·과거 원문·최근 위치·영수증 재시도·공유 회수 결과를 확인한다. 구형 0.1.0은 자체 세대 검사가 없으므로 v1에 절대로 연결하지 않는다. 새 데이터 형식이나 향후 초안을 보존할 빌드가 없으면 원본을 봉인하고 쓰기를 계속 중단한다.

**재해 복원**은 위 절차와 목적이 다르다. 일반 이전·연속 복제는 유효 링크와 과거 고정 버전, 만료·회수 상태를 유지한다. 재해 복원은 위의 `backup.mjs restore` 절차를 새 빈 경로에서 사용해 모든 공유를 폐기하고 기존 키 404를 확인한 뒤 필요한 링크만 다시 발급한다.

### 오류 대응과 재실행

| 종료값 | 조치 |
|---|---|
| 0 | 해당 단계가 성공했다. 반환된 phase와 건수를 대조하고 출력 세트의 check까지 확인한다. |
| 2 | 인자, 경로, 소유권, 모드, SQLite 헤더를 확인한다. symlink·hardlink는 사용할 수 없다. |
| 3 | 원본·도구·이력·커서·완료 기록의 지문(OUTPUT) 또는 쓰기 상태가 다르다. WRITES는 v0 복귀 금지다. 작업물을 격리하고 변경 원인을 확인한다. |
| 4 | 기존 대상(EXISTS), 완료 기록 파일 누락, 잠금, 남은 저널, 용량, 권한 또는 SQLite 오류다. 작업자와 열린 파일을 확인하고 디스크 공간을 확보한다. 잠금 파일을 지우거나 원본에서 저널 복구를 시도하지 않는다. |
| 5 | 독립 검사 실패다. TAGS는 기존 태그 한도 초과, GAP은 이력 결손이다. 원문·태그를 자르거나 번호를 고치지 말고 호환성 검토를 요청한다. |

강제 종료 시 SQLite가 복구할 수 있는 경로는 작업용 stage뿐이다. 검증 도중 멈추면 `verify`를 다시 수행한다. 후보·복귀본 생성 중 멈췄거나 파일 일부만 남았거나 완료 기록이 없으면 **기동 금지**다. 기존 출력을 삭제하거나 덮어쓰지 않는다. 원인 조사와 최신 쓰기 보존을 먼저 하고, 쓰기 전 실습은 새 빈 폴더에서 처음부터 수행한다. 쓰기 후에는 중지한 최신 v1과 모든 보관본을 보호하고 별도 복구 검토를 받는다. 지문은 파일 접근 권한과 독립 백업을 대체하지 못한다. 원본·작업 폴더·키·상세 오류를 Git이나 Issue에 올리지 않는다.

## 서식 편집기 검증용 소스

#42~47·#49 기능은 0.3.0에 포함된다. 기존 0.2.0 이미지와 DB 호환 범위가 다르다. **v0에는 0.1.0만 호환된다.** 실습 환경에 운영 데이터, 볼륨, .env를 연결하지 않는다. 최초 v2 초안·티켓 저장·참조 목록·서식 공유부터 v1에 부가 테이블 3개가 생긴다. #40 기게시 빌드는 이 DB의 기동 검사를 거부한다. 이전 빌드로 되돌리기 위해 테이블을 지우면 안 된다.

Linux x64에서 Node 24, npm 캐시, Python 3.12, jsonschema, Playwright와 Chromium, Docker 및 Compose를 준비한다. 격리된 작업 사본에서 실행한다. Chromium 실행 파일 경로가 기본값과 다르면 CHROMIUM을 지정한다. 최초 npm 설치에만 승인된 레지스트리가 필요하다. Docker 검사는 고유한 프로젝트와 볼륨을 만들며 빌드에 별도 네트워크가 필요하다.

~~~bash
cd solo
npm ci --offline --ignore-scripts --no-fund --no-audit
npm run build
node verify.mjs --check-schema
python3 check-docker.py --run
~~~

빠른 재현은 빌드 후 아래 명령을 사용한다. 처음 두 브라우저 검사는 일반 Chromium으로 실행한다. 마지막 두 명령은 **격리한 X11 시험 세션 안에서만** 실행한다. xdotool이 활성 창에 실제 키를 보낸다. Xvfb, 독립 DBus와 임시 HOME, ibus-daemon, ibus-gtk3, ibus-hangul(초기 영문), xdotool을 준비하고 GTK_IM_MODULE=ibus, XMODIFIERS=@im=ibus를 설정한다. 호스트 개인 세션에 키를 보내지 않는다.

~~~bash
node --test tests/editor/contracts.test.mjs
python3 tests/editor/browser.py
python3 tests/editor/host.py
ibus engine hangul
BM_IME=1 python3 tests/editor/browser.py
BM_IME=1 python3 tests/editor/host.py
~~~

- 브라우저 검사는 임시 DB와 루프백 모의 서버를 사용한다. 18431, 18433 포트를 비워 둔다. 실제 Windows IME/Excel, 실데이터와 사내 모델 결과는 이 검사에 포함되지 않는다.
- 버전 전환 전에는 #41의 작업 폴더·실행 파일과 지문을 함께 보관한다. 도구 지문이 달라지면 중간 체크포인트를 혼용하지 않는다. 동일 파일 세트에서 재개하거나 보존된 독립 백업으로 새 작업을 시작한다.
- 확장 DB를 보존할 때는 이 소스와 같은 빌드의 backup.mjs를 사용한다. 위 백업·복구 절차의 **새 대상**에만 복원한다. 정식 이력, 참조 목록과 초안이 유지되고 재해 복원에서는 공유 링크와 서식 공개 승인이 모두 사라져야 한다. 일반 복제본 이전은 기존 링크를 유지한다.
- 새 쓰기 전에는 동결한 v0와 고정 0.1.0의 조합을 유지한다. 초안까지 포함해 새 쓰기가 있으면 추가 쓰기를 멈추고 최신 전체 DB와 원본을 따로 보존한다. 호환 빌드로 전체 대조에 성공하기 전에는 재개하지 않는다. #48에서 실제 전환 후보와 복귀 빌드의 지문, 읽기·쓰기 경계와 복귀를 다시 판정한다. 이 단계에서는 GHCR 게시나 운영 전환을 수행하지 않는다.

## V12 통합 검증과 복귀

[검증 결과와 미해결 항목](../docs/exec-plans/active/ISSUE_48.md)을 먼저 확인한다. **합성 실습 전용**이다. 운영 프로젝트에 적용하지 않는다. 기존 DB나 .env를 복사하지 말고 별도 작업 사본과 Docker 호스트를 준비한다. 이 절차는 서비스 중단, 게시, 설정 변경을 수행하지 않는다.

### 준비와 실행

앞 절의 도구, PyYAML, Linux x86_64 UID 1000, 로컬 파일시스템, 충분한 임시 공간과 Git 이력(014dbbe 및 df7b74c 포함)이 필요하다. Python 최적화 옵션을 끈다. [두 고정 이미지](tests/migration/images.py)와 [직전 호환 이미지](tests/integration/lab.py)가 로컬에 있어야 한다. #40 이미지는 기존 6개 테이블 시나리오에서만 쓴다. 다음은 저장소 루트에서 실행하는 확인 명령이다.

~~~bash
set -eu
umask 077
docker image inspect --format '{{.Id}}' \
  ghcr.io/planner77/bm_webeditor-solo@sha256:9e89c43222dfd5b99cd02b9207bc14662588a9c9893451e2bcfd1717761fd1e3 \
  ghcr.io/planner77/bm_webeditor-solo@sha256:8bea4af95c1f8881c6862ff5aa3cd3ede258e24e28e08d46bfea64beae4aee9e
work=$(mktemp -d)
git archive df7b74c6eebe54a07dc6594949ad5657bfec0d85 -- LICENSE solo | tar -x -C "$work"
docker build --platform linux/amd64 -f "$work/solo/Dockerfile" --iidfile "$work/id" "$work"
test "$(cat "$work/id")" = sha256:8c50876a0b79db021bad894c5d264e25a12744cf02087813dad7de0c66b7fd01
cd solo
node verify.mjs --check-schema --v12 --windows
~~~

- 직전 이미지 ID는 이 호스트에서 보관·재빌드한 결과다. 다른 캐시나 빌드 시각이면 값이 달라질 수 있다. 일치하지 않으면 중단하고 보관한 동일 이미지를 확보한다. 새 복귀 빌드는 별도 검토와 전수 리허설이 필요하다. 임의로 ID를 바꾸거나 0.2.0 태그로 대체하지 않는다.
- 마지막 명령은 WSL에서 Windows PowerShell, Chrome과 Edge, localhost 전달이 필요하다. 임시 프로필로 공개 화면만 읽는다. Linux만 있는 경우 마지막의 `--windows`를 빼면 Windows 항목은 미실행이다. Excel·Windows IME는 [별도 실측](../tests/manual/windows-excel.md)이다. 앞 절의 IBus 검사는 성능 측정과 시간을 분리한다.
- 검증기는 기존 전체 검사와 격리 Compose 복원, 호환 이미지 확인, 양쪽 복귀, 브라우저 및 성능 측정을 순서대로 실행한다. 로컬 이미지 ID와 종료값, PASS 및 PERF 요약을 확인한다. 원시 출력과 SAMPLES는 접근을 제한한 로컬 폴더에만 보관한다. Docker 정리 시 이번 실행의 임시 프로젝트 이름과 ID를 대조한다. 전체 볼륨·이미지 일괄 삭제는 금지한다.

### 점검과 중단 판단

1. [이전 도구](../docs/architecture/SOLO_41_MIGRATION_TOOL.md)로 만든 새 후보의 완료 지문을 확인한다. 작성자를 모두 중지한다. 원본과 백업은 마운트하지 않는다. 실습기는 호스트에서 보조 파일 부재와 헤더를 검사한 뒤 봉인된 후보만 읽기 전용으로 마운트한다. 이름 변경도 완료 지문을 바꾼다.
2. `SOLO_READ_ONLY=1`은 이 소스의 **API 점검 전용**이다. 편집 화면과 앱 스크립트는 403이다. 로그인 후 status의 readOnly=true, 기존 원문·이력·공유와 초안을 확인한다. 쓰기·AI는 403이어야 한다. 기본값 0은 쓰기 가능하다. 설정만으로 호스트의 다른 쓰기를 차단할 수 없으므로 읽기 전용 마운트와 외부 접근 차단이 필요하다. WAL 모드, 저널 또는 무결성 오류는 즉시 중단한다. 보조 파일을 지우지 말고 정지한 독립 스냅샷을 새로 확보한다.
3. 점검기를 중지하고 완료 지문을 다시 확인한다. **쓰기 전** 복귀는 변경이 없는 경우에만 확인된 v0 복제본과 고정 0.1.0을 짝짓는다. 승인 누락 시 운영은 이 지점에서 멈춘다. 실습기의 다음 단계는 폐기 가능한 합성 후보에만 쓰기를 허용한다.
4. **쓰기 후**에는 v0 복귀가 금지된다. 초안·공유 회수·이동도 쓰기다. 변경 여부가 불명확하면 쓰기 후로 취급한다. 추가 쓰기를 멈추고 양쪽 보관본과 최신 v1을 확보한다. 승인된 호환 빌드로 최신 복제본의 9개 테이블과 재시도 결과를 대조한다. 불일치하거나 호환 빌드가 없으면 쓰기를 계속 막는다. 재해 복원은 별도 빈 대상에서 모든 링크와 서식 공개 승인을 폐기한다.

### AC4 장문 편집 확인

첫 화면의 새 `workspace` 요청은 이 소스와 같은 서버가 필요하다. 서버와 정적 파일을 한 이미지로 유지한다. 기존 0.1.0에 새 화면 파일만 넣지 않는다. 새 소스는 정적 app.js만 gzip으로 제공할 수 있다. API 원문과 공유 응답은 압축하지 않는다. 버전·접속 문제를 확인하는 동안 미저장 편집 탭을 닫거나 개인 데이터를 진단 기록에 복사하지 않는다.

앞의 격리 환경에서 `solo`로 이동해 설치·빌드를 마친 뒤 아래 명령으로 영향 범위를 먼저 확인한다.

~~~bash
node --test tests/integration/workspace.test.mjs
python3 browser.py
python3 tests/editor/browser.py
~~~

첫 요청·저장·선택·복구에 문제가 있으면 전환을 멈춘다. Xvfb 전용 세션의 IBus 검사와 위 V12 전체 명령을 이어서 실행한다. 성능은 고정 두 버전의 같은 fixture에서 예열 3회 후 30회를 비교한다. 입력 P95가 50ms를 넘거나 공통 경로 P95 증가가 10%를 넘으면 [원장과 인수 기록](../docs/exec-plans/active/ISSUE_48.md)을 확인하고 Owner 판단을 받는다.

### 저장 후 목록 오류와 Windows 피드백

같은 이미지의 서버와 화면을 함께 사용한다. 기존 문서에서 Ctrl+S를 누르면 서버가 확정한 버전과 최신 문서 목록을 한 응답에 보낸다. 새 문서 생성은 기존 절차를 유지한다.

- 저장 완료 후 목록 오류가 보이면 문서를 다시 저장하기 전에 별도 탭의 기록에서 제목·버전·본문을 확인한다. 목록 조회 실패 때 화면이 목록만 한 번 더 요청한다. 서버가 확정한 버전보다 다른 탭의 버전이 앞설 수도 있다.
- 저장 결과가 불명확하거나 충돌 경고가 뜨면 편집 탭을 열어 둔다. 초안을 보존하고 최신 버전과 대조한다. 충돌을 덮어쓰지 않는다. 저장이나 선택이 유실되면 전환 절차를 중단한다.
- Windows Excel과 Windows 한글 IME는 구현 후 별도로 승인된 운영 환경에서 Owner가 [실측하고 피드백한다](../tests/manual/windows-excel.md#48-solo-운영-환경-피드백). 공개 화면 자동 검사와 Linux 한글 조합만으로 호환성을 확정하지 않는다. 운영 0.1.0에 새 정적 파일이나 v1 DB를 연결하지 않는다.

### S1 장문 입력 지연 진단

[입력 추적 도구](diagnostics/input_trace.py)는 개발 PC에서만 사용한다. 기존 V12 검증을 마치고 같은 PC에 남아 있는 검증용 로컬 이미지 ID와 0.1.0 고정 이미지를 사용한다. 레지스트리 게시나 운영 DB는 필요 없다. 도구는 격리 컨테이너 네 개를 동시에 사용한다. 실제 문서가 열린 브라우저에 연결하지 않는다.

1. 위 V12 환경에서 `solo`로 이동한다. UID 1000과 Playwright Chromium을 확인한다. 같은 환경의 `CHROMIUM` 경로를 유지한다. 진단 중 다른 부하 검사를 실행하지 않는다.
2. V12의 `Local image ID`에 출력된 sha256 전체 값을 준비한다. `docker image inspect`로 ID가 일치하는지 확인한다. 실행할 후보는 직접 빌드하고 검증한 로컬 Solo 이미지여야 한다.
3. 다음 명령을 실행한다. 예비 검사에서는 조합별 한 번만 실행한다. 전체 실행은 각 조합에서 예열 3번 뒤 30번을 측정한다.

~~~bash
python3 diagnostics/test_input_trace.py -v
read -r -p '검증한 로컬 Solo 이미지 ID를 입력하세요 ' candidate
docker image inspect --format '{{.Id}}' "$candidate"
python3 diagnostics/input_trace.py "$candidate" --quick
python3 diagnostics/input_trace.py "$candidate"
~~~

4. `control`은 추적을 끈 결과, `trace`는 Chromium 추적을 켠 결과다. 각 그룹의 PERF 열은 중앙값·P95·최대(ms)다. `input`은 V12의 키 입력부터 두 번째 애니메이션 프레임까지의 시간이다. 같은 기기의 결과를 비교하되 실제 모니터 표시 시각으로 해석하지 않는다. SAMPLES는 로컬에만 보관한다.
5. 마커 누락·중복, 타임아웃이나 추적 손실이 발생하면 해당 실행을 사용하지 않는다. 입력과 Chromium 버전, 이미지 ID 및 자원 상태를 대조한다. 진단용으로 기준을 바꾸거나 일부 표본을 제외하지 않는다. 기존 인수표와 조사선은 그대로 유지한다.

### 첫 표시와 단문 입력 진단

위 S1 진단과 같은 검증 전용 PC, 같은 `solo` 디렉터리와 로컬 후보 이미지 ID를 사용한다. 새 버전은 index.html과 단일 ES 모듈 app.js를 한 이미지로 배포해야 한다. 정적 앱만 gzip으로 압축한다. 서버와 화면 파일이 섞였거나 문서함이 열리지 않으면 기존 편집 탭을 보존하고 이미지·브라우저 모듈 로드 오류를 확인한다. 운영 환경에서 진단용 컨테이너를 기동하지 않는다.

~~~bash
python3 diagnostics/test_input_trace.py -v
python3 diagnostics/input_trace.py "$candidate" --body M1 --startup
python3 diagnostics/input_trace.py "$candidate" --body S1 --startup
~~~

각 명령은 [측정 구간](../docs/architecture/SOLO_37_VALIDATION.md#m1s1-첫-표시-진단)에 따라 추적·대조 출력을 분리한다. 각 그룹의 display는 탐색 시작부터 계산한 기존 표시 지표다. 브라우저별 성능을 단정하거나 공식 V12 점검을 대체하는 데 사용하지 않는다. 사용자 문서나 원시 로그를 공유하지 않는다.

### A안 부하와 브라우저 구간 확인

Linux 또는 WSL2에서 같은 검증용 이미지와 합성 데이터만 사용한다. 위 절차에서 확인한 로컬 이미지 ID를 candidate에 둔다. 다른 부하 검사를 동시에 실행하지 않는다.

~~~bash
test -r /proc/pressure/cpu && test -r /proc/pressure/io && test -r /proc/pressure/memory
python3 diagnostics/test_input_trace.py -v
python3 diagnostics/input_trace.py "$candidate" --body M1 --detail
python3 diagnostics/input_trace.py "$candidate" --body S1 --detail
~~~

각 문서 길이마다 132회 실행한다. 추적이 없는 control과 추적이 있는 trace를 따로 읽는다. [세부 구간과 PSI](../docs/architecture/SOLO_37_VALIDATION.md#a안-상세-진단)를 함께 확인한다. pressure 파일이 없거나 카운터가 감소하면 상세 진단을 중단하고 환경을 확인한다. 이때 부하를 0으로 기입하지 않는다. 원시 SAMPLES는 비공개로 보관한다.

## AI 설정 변경 리허설 계획

**모델 설정 적용 범위** · 0.3.0과 로컬 운영에 유지한 기존 Compose는 LLM_URL, LLM_MODEL, 선택 LLM_KEY만 전달한다. 아래 신규 설정은 0.4.0 이미지와 해당 소스의 Compose를 함께 사용해야 한다. 기존 .env에 항목만 추가해도 기존 Compose가 새 항목을 전달하지 않는다. 우선 격리 프로젝트에서 시험한다.

**시험 이미지 준비** · 깨끗한 v0.4.0 소스의 저장소 루트에서 실행한다. Docker 빌드에는 승인된 패키지 공급 경로가 필요하다. 이미지와 검증이 끝난 뒤에만 별도 시험 폴더의 설정을 준비한다.

~~~sh
image="bm-solo:040-$(git rev-parse --short=12 HEAD)"
docker build --platform linux/amd64 -f solo/Dockerfile -t "$image" .
(cd solo && python3 check-docker.py --run --image "$image")
docker image inspect --format '{{.Id}}' "$image"
printf 'SOLO_IMAGE=%s\n' "$image"
~~~

새 시험 폴더에 solo/compose.yaml과 solo/.env.example을 복사한다. 그 폴더에서 예제 파일을 .env로 복사하고 접근 권한을 제한한다. SOLO_IMAGE에 위에서 확인한 시험 이미지 이름을 넣는다. 운영 환경과 겹치지 않는 새 SOLO_PROJECT, SOLO_DATA_VOLUME, SOLO_BACKUP_VOLUME, PORT를 정하고 PUBLIC_ORIGIN을 해당 포트의 루프백 주소로 맞춘다. OWNER_PASSWORD에 두 빌드에서 쓸 수 있는 16자 이상의 별도 시험 비밀번호를 설정한다. #60 적용 빌드의 하한은 12자다. 정식 0.4.0으로 되돌릴 때는 16자 이상의 설정도 함께 복원한다. Compose 명령은 이 폴더에서 실행한다. 기존 .env와 운영 볼륨은 그대로 둔다.

1. 합성 문서와 시험용 모의 서버 2개를 준비한다. 컨테이너의 127.0.0.1은 해당 컨테이너 내부다. 외부 시험 서버에는 사설 IPv4로 해석되는 HTTPS 이름을 사용한다. 기존 단일 설정의 기동·저장·제안을 먼저 확인한다. 새 설정 파일은 소유자만 읽게 하고 셸의 같은 이름 변수를 점검한다. 구형 URL·MODEL·KEY는 새 목록과 함께 사용하지 않는다.
2. 예시의 .invalid 주소는 접속할 수 없는 설명용 값이다. 실제 시험은 별도로 승인된 내부 시험 주소와 테스트 키로 진행한다. 필요한 CA는 아래 override 지침을 따른다. 키와 인증서 원문은 형상 관리하지 않는다.

```dotenv
# 신규 목록 방식. 표시명과 모델 식별자를 분리한다.
LLM_ENABLED=true
LLM_DEFAULT_PROFILE=writer
LLM_PROFILES='[{"id":"writer","label":"문서 작성","url":"https://writer.invalid/v1/chat/completions","model":"sample-a","contextWindow":32768,"supportsTools":true,"supportsStream":false,"keySlot":1},{"id":"review","label":"검토","url":"https://review.invalid/v1/chat/completions","model":"sample-b","contextWindow":8192,"supportsTools":false,"supportsStream":false}]'
# LLM_KEY_1은 시험 환경에서만 별도로 채운다.
LLM_TIMEOUT_MS=45000
LLM_MAX_OUTPUT_TOKENS=4096
LLM_STREAM=false
AI_CONTEXT_MAX_TOKENS=16000
# 조회는 초기 비활성. 통합 시험에서만 명시적으로 켠다.
AI_TOOLS_ENABLED=false
AI_TOOLS_READ_ONLY=true
AI_SEARCH_ENABLED=false
AI_TOOLS_MAX_ROUNDS=5
AI_TOOLS_MAX_RESULTS=10
AI_LOG_TOKEN_USAGE=false
AI_LOG_TOOL_CALLS=false
```

3. 시험 프로젝트인지 확인한 후 `docker compose config --quiet`로 문법을 확인하고 `docker compose up -d --pull never --force-recreate --wait solo`로 시험 컨테이너를 재생성한다. 원문 config, inspect 환경변수, 전체 요청 로그는 공유하지 않는다. /readyz는 모델 접속을 검사하지 않는다.
4. 로그인 후 두 모델의 선택과 짧은 제안을 확인한다. 도구와 검색을 켠 시험에서는 지원 모델로 지정한 저장본 하나만 조회하고 미지원 모델에서 재선택 안내를 확인한다. 인증 오류·CA 오류·기한 초과 시 다른 모델로 전송되지 않는지 확인한다.
5. 이상 시 시험 설정을 비활성화하거나 이전 단일 설정을 복원하고 같은 프로젝트와 볼륨으로 재생성한다. 문서·버전·초안·공유 유지, 모델 목록, 실패 시 무호출을 대조한다. DB 다운그레이드나 볼륨 삭제는 하지 않는다.

[설계 및 설정 계약](../docs/exec-plans/active/ISSUE_51.md) · [통합 검증](../docs/architecture/SOLO_50_AI_VALIDATION.md)

### 0.4.0 모델 연결

기존 0.3.0과 같은 단일 구성은 다음 세 값만 쓴다. 예시의 주소와 모델은 설명용이다. 인증이 없으면 키는 비운다.

~~~dotenv
LLM_URL=https://writer.invalid/v1/chat/completions
LLM_MODEL=sample-a
LLM_KEY=
~~~

| 변수 | 필수 여부와 빈 값 | 범위와 효과 |
|---|---|---|
| LLM_ENABLED | 선택, 자동 | true는 정상 구성을 요구하고 false는 강제 해제한다. 누락·오류 시 AI만 중단한다. |
| LLM_URL / LLM_MODEL / LLM_KEY | 단일 방식 앞 두 값 필수, 키 선택 | 사설 IPv4 HTTPS 전체 경로와 모델명. 개발용 127.0.0.1만 HTTP 허용. 키는 Bearer 접두사 없이 입력한다. |
| LLM_PROFILES / LLM_DEFAULT_PROFILE | 목록 방식 둘 다 필수 | 1~8개 JSON 배열과 그 안의 기본 id. 단일 방식 세 값은 비운다. |
| LLM_KEY_1 ~ LLM_KEY_8 | 지정한 슬롯만 필수 | keySlot 정수 1~8. 인증이 필요 없는 항목은 keySlot 자체를 생략한다. |
| LLM_PROVIDER | 선택, openai-compatible | 현재 이 값만 지원한다. |
| LLM_TIMEOUT_MS | 선택, 45000 | 1000~180000 정수, 모든 왕복을 합한 시간이다. |
| LLM_MAX_OUTPUT_TOKENS | 선택, 목록 방식 4096 | 1~32768 정수. 단일 방식은 생략하면 서버에 지정하지 않는다. |
| LLM_TEMPERATURE | 선택, 미전송 | 0~2 소수 허용 |
| LLM_STREAM | 선택, false | true이고 지원하는 모델에서만 SSE를 모아 완료된 답변을 표시한다. 도구 사용 중에는 비활성화한다. |

각 프로필의 id는 영문 소문자로 시작하고 소문자·숫자·하이픈을 사용해 32자 이내로 쓴다. label은 사용자가 볼 1~60자 이름이다. 각각 중복할 수 없다. url과 model, contextWindow(2048~1048576 정수), supportsTools와 supportsStream(각각 true 또는 false)이 필요하다. 창 크기에 출력과 안전 여유를 확보한다. 표시명과 단일 방식 모델명에 비밀값을 넣지 않는다. 서버 운영자만 읽을 수 있도록 설정 파일 권한을 600으로 제한한다. 셸 환경이 파일보다 우선하므로 이전 값을 제거한다.

시험 전용 compose.override.yaml 예시다. 공개 CA 인증서만 사용하고 개인 키를 마운트하지 않는다.

~~~yaml
services:
  solo:
    volumes:
      - ./test-ca.pem:/run/ca.pem:ro
    environment:
      NODE_EXTRA_CA_CERTS: /run/ca.pem
~~~

인증 오류는 선택한 keySlot과 키 유효기간을, 연결 실패는 컨테이너 DNS의 사설 IPv4, 방화벽, 인증서 이름·체인과 요청 경로를 확인한다. 429는 대기 후 직접 재요청한다. 5xx, 기한 초과, SSE 종료 누락 시 부분 답변을 버리며 다른 모델로 자동 전송하지 않는다. 단일 방식으로 복귀할 때는 목록·기본 별칭과 슬롯을 비우고 단일 설정을 복원한 뒤 같은 전용 볼륨으로 재생성한다.

### P0 문맥·조회·예산 설정

모두 선택 사항이며 빈 값은 기본값을 쓴다. 불리언은 소문자 true 또는 false다. 설정 오류는 AI 또는 도구를 중단한다. 서버를 재생성한 뒤 새로 로그인해 목록과 제안·취소를 확인한다. 시험 서버에서 설정한 기한보다 프록시 읽기 시간이 짧으면 프록시가 먼저 종료할 수 있다.

| 환경변수 | 기본값 | 의미와 허용 범위 |
|---|---|---|
| AI_CONTEXT_SCHEMA | true | 구조 설명 선택 허용 |
| AI_CONTEXT_DOCUMENT_PATH | true | 경로·제목·태그 선택 허용 |
| AI_CONTEXT_SELECTION_FIRST | true | 선택이 있으면 선택 우선. false이면 직접 범위 지정 |
| AI_CONTEXT_MAX_TOKENS | 16000 | 512~1048576 정수, 목록 방식의 회차당 추정 입력 한도 |
| AI_TOOLS_ENABLED | false | 지원 모델의 저장본·구조 조회 기능 |
| AI_TOOLS_READ_ONLY | true | false이면 모든 도구를 끈다. 쓰기 기능은 없다. |
| AI_SEARCH_ENABLED | false | 저장본에서 별도 동의를 받아 리터럴 검색 |
| AI_TOOLS_MAX_ROUNDS | 5 | 1~5 정수, 모델 요청은 최대 이 값 + 1 |
| AI_TOOLS_MAX_RESULTS | 10 | 1~10 정수, 한 번에 반환할 항목과 요청할 블록 수 |
| AI_LOG_TOOL_CALLS | false | 성공한 도구의 이름·상태·시간·건수만 기록 |
| AI_LOG_TOKEN_USAGE | false | 추정 방법·수와 모델이 보고한 수치 또는 UNKNOWN만 기록 |

입력 예산은 설정값과 모델 창에서 출력 예약·안전 여유를 뺀 값 중 작은 값이다. 여유는 256과 창의 5% 올림 중 큰 값이다. 창 32768, 출력 4096이면 여유 1639, 기본 입력 16000, 누적 32000이다. 매 요청은 메시지·도구 정의의 UTF-8 바이트 수에 메시지당 16과 요청당 64를 더한다. 이 추정치는 실제 토큰의 상한을 보장하지 않는다. 단일 방식은 모델 한도 미확인으로 표시하며 기존 문자 한도를 사용한다. 초과 시 더 좁은 범위로 다시 요청한다. 서버가 보고하지 않은 사용량을 0으로 보지 않는다.

통합 검사는 전용 Docker 프로젝트와 새 임시 볼륨을 생성한다. 셸에 운영 환경변수를 불러오지 않는다. [기존 도구](#v12-통합-검증과-복귀)와 openssl 명령이 필요하다. P0 검증 순서는 아래와 같다. Windows 옵션은 위 WSL 전제에서만 붙인다.

~~~sh
node verify.mjs --check-schema
python3 check-docker.py --run
node verify.mjs --check-schema --v12 --windows
~~~

현장 확인은 별도 승인받은 시험망과 비민감 문서에서 한다. CA를 적용하기 전후의 인증서 검증, 프록시 시간 제한, 모델별 짧은 답변·도구·스트림·사용량·취소, 허용 모델 외 연결 차단을 확인한다. 연결이 끊긴 후 다른 모델로 자동 전송되거나 범위 밖 문서가 보이면 즉시 중단하고 설정을 비활성화한다. 운영 DB·볼륨을 시험에 연결하지 않는다.

## AI 개발 이미지와 운영 경계

**0.4.0 전환 직전 운영 이력** · [통합 SHA 이미지](https://github.com/users/planner77/packages/container/bm_webeditor-solo/1810112501)로 전환했다. 고정 참조는 `ghcr.io/planner77/bm_webeditor-solo@sha256:73a031e674cb7837b790ec71ec5c39e57e7f769cfc29f6e8c974608a52f94611`이고 revision은 `2945d6adeaa3e3f2bf11aaff218d58b02d0046f2`다. 당시 latest는 0.3.0이었다. 현재 기동에는 [0.4.0 고정값](#040-받기와-실행-검증)을 사용한다. 기존 v1 DB와 볼륨, .env 및 모델 연결 상태를 유지했다. 모델 설정은 자동으로 추가되지 않는다.

[전환 검증과 보존 범위](../docs/exec-plans/active/ISSUE_50.md#owner-수용과-로컬-전환) · 전환 직후 기존 탭의 미저장 내용을 보관하고 다시 로그인한다. 장애 시 쓰기를 멈추고 현재 DB와 저널을 보존한다. 최신 복제본을 구판으로 검증한 뒤 같은 프로젝트와 볼륨에서 호환 이미지로 복귀한다. 과거 스냅샷으로 최신 쓰기를 덮어쓰지 않는다. 재해 복원은 별도 빈 대상에서 진행하고 기존 링크와 서식 공개 승인을 폐기한다. 호스트별 명령과 보관 위치는 로컬 인계서에 있다.

**P0 전용 시험 이미지** · 아래 명령은 #51~54까지만 포함한 이미지용이다. 별도 시험 호스트에서 비공개 패키지에 로그인한 뒤 실행한다.

~~~sh
image=ghcr.io/planner77/bm_webeditor-solo@sha256:b2379148fc9de8b0ab6dfaf0a0960d09cf2756b1c739fcbdfdc36642fb5bc666
docker pull --platform linux/amd64 "$image"
docker image inspect --format '{{.Id}} {{index .Config.Labels "org.opencontainers.image.revision"}}' "$image"
~~~

위 P0의 revision은 d5435e5ff874ca5be8d1caa4a3a3f791a67baa89다. 이미지 검사는 **해당 revision의** solo/에서 실행한다. 실행 파일 지문은 후보마다 다르다. 각 SHA의 검증·게시 digest는 [Epic #50](https://github.com/planner77/bm_webeditor/issues/50)에서 확인한다. 버전 라벨은 SHA 태그로 관리한다. 새 정식 버전을 발급하지 않았다.

후속 #55~58 소스는 P0와 같은 환경변수 30개를 사용한다. 추가 데몬이나 DB 이전 작업은 없다. 편집 제안은 일반 모델로도 요청할 수 있으며 구조화된 응답이 필요하다. 버전 조회에는 supportsTools와 AI_TOOLS_ENABLED, AI_TOOLS_READ_ONLY가 필요하다. 관련 검색은 AI_SEARCH_ENABLED도 켠 시험 환경에서만 노출된다. 사용자는 범위와 검색·그림 설명을 별도 승인한다. 미승인 상태에서 서버가 자동으로 색인하지 않는다. 검색·비교 결과가 크면 저장본 수를 줄여 다시 요청한다. 오류 시 도구를 끄고 기본 제안으로 복귀할 수 있다.

[호스트 주입과 MCP](hosts/README.md#서버-내부-mcp-어댑터)는 소스 통합용이다. 독립 사이트의 Docker 이미지가 공개 MCP 서비스를 시작하지 않는다. 외부 호스트의 인증과 세션 회수는 연결 측이 담당한다. 승인 누락·버전 불일치 시 해당 서비스를 중단한다. 호스트에서 부가 서비스를 제거하고 독립 편집기로 복귀할 수 있다.


## 0.7.0 전환과 복구

[정확한 소스와 검증 상태](../docs/exec-plans/active/ISSUE_66.md#070-통합-결과)에서 게시된 digest와 전환 승인을 확인한다. DB 세대는 1이며 DDL 변경은 없다. 0.7.0은 기존 Markdown과 v1에 더해 v2 원본을 저장한다. 0.6.0과 0.7.0을 동시에 연결하지 않는다.

1. Owner가 저장과 편집 중단을 확인한 뒤 기존 프로젝트·포트·볼륨·제어 파일·환경 변수·자격 증명과 LLM 설정을 보호한다. 새 설치용 예제 값으로 기존 환경을 교체하지 않는다.
2. 기존 도구로 온라인 백업을 만들고 서비스 정지 후 동결본을 만든다. DB와 동명 .images 디렉터리 전체, 설정 및 제어 파일을 암호화해 별도 위치에 보관한다. [백업과 복원](#동일-세대-백업복원롤백) 절차로 격리 복원하고, 9개 테이블의 모든 행과 각 버전 원본·해시, 이미지 목록·내용을 대조한다. 재해 복원에서는 공유 링크와 연결 권한이 회수되어야 한다.
3. 승인된 digest만 기존 이미지 참조와 교체한다. 단독 기동 후 준비 상태, 로그인, 설정과 권한, 전수 대조를 마친 뒤 합성 문서로 저장·재열기와 재생성, 최신 백업의 격리 복원을 검사한다.
4. 불일치 시 쓰기를 중단하고 최신 파일 전체를 보존한다. **v2 초안이나 버전 기록 이후에는 0.6.0에 해당 DB를 직접 연결하지 않는다.** 0.7.0 호환 복원 또는 별도 보존한 이전 사본의 손실 범위를 검토해 Owner 결정을 받는다. 자동 복귀하지 않는다.
