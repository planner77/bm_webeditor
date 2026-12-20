# BM Solo · Docker 검증 및 운영

[#34 검증 환경과 결과](../docs/exec-plans/active/ISSUE_34.md)를 참조한다. 운영 전 반드시 아래의 실제 Docker 검사를 통과시킨다. 기존 비교 앱의 Compose와 데이터는 별개다.

## DB 세대에 맞는 정식 이미지 선택

**기존 v0 DB에는 0.2.0이나 latest를 연결하지 않는다.** 기존 운영은 0.1.0의 고정 digest를 유지한다. Owner가 기존 데이터 이전이 가능해질 때까지 운영 교체와 #40 종료를 보류했다. [#41 복제본 이전](https://github.com/planner77/bm_webeditor/issues/41)과 [#48 통합 검증](https://github.com/planner77/bm_webeditor/issues/48)을 거쳐 전환을 결정한다. 운영 데이터 디렉터리나 볼륨을 비워 기동하지 않는다.

| 사용 대상 | 이미지 | 확인 기록 |
|---|---|---|
| 기존 Markdown v0 운영·복구 | 0.1.0 · `ghcr.io/planner77/bm_webeditor-solo@sha256:9e89c43222dfd5b99cd02b9207bc14662588a9c9893451e2bcfd1717761fd1e3` | [#39 운영 기록](../docs/exec-plans/active/ISSUE_39.md) · [#39 당시 도구](https://github.com/planner77/bm_webeditor/tree/014dbbeb39188705e3a839318c0a8a945a6ceb79/solo) |
| 새 전용 v1 DB 또는 격리 검증 | 0.2.0 · `sha-c13406c8165f6c32f22bd12970002115411ee0e7` | [#40 비공개 패키지](https://github.com/users/planner77/packages/container/bm_webeditor-solo/1806750464) · [게시 및 검증 기록](../docs/exec-plans/active/ISSUE_40.md) |

두 이미지는 linux/amd64용이다. 비공개 GHCR 읽기 권한과 기존 Docker 인증을 확인한다. `latest`는 이동할 수 있으므로 재현에는 digest를 쓴다. 비교 앱과 패키지가 다르다.

### 새 v1 환경에서만 0.2.0 받기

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

- 운영 DB는 로컬 Docker 볼륨 /data에 둔다. /backups도 같은 호스트에 있으므로 암호화한 별도 보관소로 복제한다. DB 및 백업 파일은 Git에 추가하지 않는다.
- 기존 Solo 파일형 설치에서는 [온라인 백업](README.md)을 만들고, 필요한 경우 아래의 외부 백업 복원 절차를 사용한다.
- 컨테이너에서 온라인 백업을 수행하는 예시다. 파일명은 중복되지 않게 지정한다.

```bash
umask 077
file="solo-$(date +%Y%m%d-%H%M%S).db"
docker compose exec -T solo node backup.mjs backup "/backups/$file"
docker compose cp "solo:/backups/$file" "./$file"
sha256sum "$file"
```

- 복원 전 원본을 보존하고 `docker compose stop solo`로 쓰기를 중단한다. .env에서 SOLO_DATA_VOLUME만 새 빈 이름으로 바꾼다. 백업 볼륨은 그대로 유지한다. Compose가 기존 데이터 볼륨의 이름 불일치를 경고하면 원래 이름과 새 이름을 대조하고 기존 볼륨을 보존한다. 아래 둘 중 한 가지 방법을 사용한다. 외부 파일은 먼저 해시를 확인하고 컨테이너 UID 1000이 읽을 수 있도록 전용 경로에 준비한다.

```bash
# 기존 백업 볼륨에서 복원
docker compose run --rm --no-deps solo node backup.mjs restore "/backups/$file"
# 또는 별도 보관 파일에서 복원
docker compose run --rm --no-deps -v "$PWD/$file:/restore.db:ro" solo node backup.mjs restore /restore.db
```

- 복원 도구는 존재하는 DB를 덮어쓰지 않고 공유 링크를 모두 폐기한다. 기동 후 문서·버전 수, 링크 거부, 로그인, 저장 및 재시작을 확인한다. 새 공유 링크는 필요한 경우에만 발급한다.
- 업데이트 전 백업, 기존 이미지 ID와 볼륨 이름, .env를 보호된 위치에 보관한다. 읽기·쓰기, 디스크 여유, 최근 백업 성공 시각, 컨테이너 상태와 재시작 수를 점검한다. unhealthy 표시는 자동 재시작을 보장하지 않는다.
- 실패 시 새 쓰기를 중지하고 양쪽 데이터를 보존한다. 이전 이미지와 호환되는 백업을 새 볼륨에 복구한다. 업데이트 이후 쓰기가 있으면 차이를 확인하고 대조가 끝나기 전 원본으로 전환하지 않는다.

### #40 정식 이미지의 v1 저장소와 격리 복구

현재 승인된 #39 digest/설정은 그대로 유지한다. [#40 저장 계약](../docs/architecture/SOLO_40_PERSISTENCE.md) 검증은 새 합성/임시 DB와 전용 Docker 프로젝트·볼륨에서만 수행한다. 기존 데이터의 세대 변경은 #41 복제본 이전 및 #48 통합 판정 후 별도 승인 사항이다. 일반 복제본은 링크를 유지하고 재해 복원은 링크를 폐기한다. JSON 버전 쓰기 이후 구형 이미지에 새 DB를 연결하거나 과거 백업으로 덮어쓰지 않는다. 기존 운영 전환 절차는 이전 검증 및 전환 승인 뒤 갱신한다.

- 별도 빈 DATA_DIR과 [개발용 파일 목록](README.md)을 사용한다. 새 파일만 한 트랜잭션으로 생성한다. 기존 빈 파일·v0·부분 복제본·미지원 세대는 기동 거부다. 기존 파일 삭제, pragma 변경이나 수동 marker 수정으로 해결하지 않는다. v0 복구는 #39 도구를 유지한다.
- v1의 `/readyz`가 503이면 다른 writer와 용량부터 점검한다. 잠금이 풀리지 않거나 검증이 실패하면 쓰기를 멈추고 DB와 저널을 보존한다. 정상 백업을 **새 디렉터리**에 복구한다. 백업과 대상은 암호화되지 않으므로 전용 로컬 파일시스템과 소유자 전용 권한을 사용한다.
- `backup`은 읽기 스냅샷과 복사본에서 모든 버전의 원본·파생본·지문, 최신 rev·계층·링크·영수증을 대조한다. 일반 복제본에는 유효한 공유 키가 남는다. `restore`는 링크만 삭제하고 검증한 뒤 빈 대상 이름에 완성본을 하드 링크한다. 동일 디렉터리에서 하드 링크를 지원해야 한다. 기존 대상은 덮어쓰지 않는다.
- 중단 시 `.solo-copy-*` 임시 디렉터리가 남을 수 있다. 공유 정보가 담겼을 수 있으므로 서버에 연결하지 않는다. 작업 종료와 정상 복구본을 확인하고 해당 작업의 임시 자료만 보호 절차에 따라 정리한다. 공간 부족(ENOSPC)은 여유 공간 확보 후 새 경로로 재시도한다. 복구본에서 이력과 고정 링크 거부, 같은 요청의 영수증 재생, 새 저장과 재기동을 점검한다.
- `python3 check-docker.py --run`은 15개 런타임 파일의 SHA-256 및 파일 목록을 대조한다. 네트워크 없는 별도 기동과 4 KiB 임시 백업 공간 부족, Compose 재생성·전환·복원·영수증·공유를 검사한다. 이전 #39 이미지는 #39 소스의 검사기와 짝지어 사용한다.


## #41 v0 → v1 이전 리허설 안내 (구현 예정, 실행 금지)
[상세 이전 계약](../docs/architecture/SOLO_41_MIGRATION_TOOL.md) · [검증 계획](../docs/exec-plans/active/ISSUE_41.md). 현재 0.1.0 운영 digest 고정, 0.2.0/latest는 기존 v0 볼륨에 연결 금지. 아래는 #41 구현 후 실제 명령·예제를 검증하여 확정할 운영자 절차이며 현재 CLI가 존재한다고 가정하지 않는다. #41은 실제 운영 DB에 실행하지 않는다.

| 순서 | 격리 리허설 | 통과 확인 / 실패 조치 |
|---|---|---|
| 1 | 합성 v0 DB, 또는 별도 승인된 clean 격리 백업을 준비한다. private dir(0700)/파일(0600), 원본·독립 백업·staging·후보 경로 모두 분리. 기존 운영 Compose/.env/볼륨 사용 금지. | 해시와 source generation, 권한/공간, 기존 경로 및 symlink alias 없는지 확인. hot journal/wal·실제 운영 파일은 거부. |
| 2 | inspect → prepare로 v0 읽기 검사 및 independent backup 생성, 데이터·링크·이력 전수 manifest 확보. | integrity/FK/type/encoding/관계/태그 길이 위반시 중단. 원본은 변경하지 않고 백업을 보호한다. |
| 3 | migrate/resume으로 staging만 배치 변환, 복사 상태와 cursor 확인. | 중단 시 동일한 job/backup/tool에 한해 resume. 원본·도구 drift, 용량 부족/잠금/변조는 실패 기록 후 조치. 파일/marker를 직접 수정하지 않는다. |
| 4 | verify로 독립 typed-row 전수 대조(본문 byte/hash, id/rev/parent/trash, title/tags/updated, links hash/rev/expires). | 차이 0, 신규 rev/receipts 0, 모든 history markdown content 정확히 1행, verified는 운영 승인 아님. |
| 5 | rehearsal에서 별도 disposable active clone 및 격리 v1 이미지로 읽기/공유 및 복귀를 검증한다. | 정상 이전은 공유 유지, 재해 restore는 모든 링크 폐기. 합성 키만 사용, 외부 공개·실서비스 연결 금지. |

복귀: 신규 쓰기 전에는 후보 중지 및 원래 v0 복제본과 0.1.0 이미지로 확인한다. 공유 발급/회수·이동·휴지통 등 rev가 바뀌지 않는 쓰기 또한 포함해 변경 0을 입증해야 한다. 신규 JSON 또는 기타 쓰기가 발생한 뒤에는 양쪽을 보존하고 호환 v1 이미지/수정 빌드 및 최신 v1 복제본으로만 복귀한다. 0.1.0을 새 DB에 연결하거나 이전 백업으로 덮어쓰지 않는다. 호환 복귀가 증명되지 않으면 신규 쓰기 허용 금지. 시간과 공간 실측값 및 실패 원인을 기록한다. 실제 운영 읽기 전용 점검/전환/쓰기 허용은 #48과 별도 Owner 승인 후 절차 확정. 임시 경로 삭제는 해당 리허설 소유 자원만 실시한다.
