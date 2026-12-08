# Issue #23 — 허용된 NATIVE 기준선 컨테이너 게시

[Issue #23](https://github.com/planner77/bm_webeditor/issues/23) · [실행 규칙](../../../AGENTS.md) · [#8 기준선](ISSUE_8.md)

## Owner 승인과 범위

Owner가 현재 기준선의 정식 GHCR 게시와 `latest` 연결을 승인했다. 확인한 원격 main은 `3bf0af46b3a6d2f0b90989e763027fa8e85e8e45`다. D10의 허용된 부분 작업으로 Hub와 진입 허용된 Tiptap 3.35.1 NATIVE만 패키징한다. #18/#19/#20의 통합 작업과 #23 전체 AC, #26~#28 편입 및 #24 실환경 검증은 기존 Gate를 따른다. 이 게시 범위는 검증용 컨테이너다. 운영 제공 승인 및 제품 선정은 후속 범위다.

## 재사용·위험·실행 계획

- HIGH. `LOCAL_ONLY / SINGLE`, 위임 0. 제품 UI 및 공통 엔진 계약에 대한 변경은 N/A다. 기존 lockfile, Vite 로컬 preview 두 인스턴스, 실제 origin 및 Feedback Queue·SQLite 경계를 재사용한다. 기존 검사·fixture·oracle을 보존한다.
- 정확한 Git archive를 빌드 입력으로 사용한다. 승인된 소스가 archive 일치 및 OCI revision으로 확인되어야 한다. Node 및 npm 버전을 기존 계약과 맞춘다. 컨테이너는 비루트와 두 loopback 포트로 제공한다. 런타임 이미지에 빌드된 정적 자산과 공통 피드백 실행 모듈을 포함하고, 빌드와 검사 원문은 로컬에서 관리한다.
- 공식 Node 빌더에서 고정 버전 Node 24.22.3과 라이선스 파일을 가져온다. 런타임은 공개 Wolfi `glibc-dynamic` linux/amd64 digest에 고정한다. 런타임에서 npm CLI, TypeScript 컴파일러와 Playwright/Vitest를 제외하고 목록과 취약점을 최종 이미지 SBOM에서 확인한다. 기반 이미지의 시스템 라이브러리는 별도 동적 링크 구성품이다. 정식 게시는 Owner 계정의 검증용 패키지 범위다. [Node 소스](https://nodejs.org/dist/v24.22.3/) · [Wolfi 기반 이미지](https://images.chainguard.dev/directory/image/glibc-dynamic/overview) · [기반 이미지별 정확한 소스 확보 절차](https://support.chainguard.dev/hc/en-us/articles/56768221947675-Download-the-source-code-for-packages-in-a-Chainguard-image).
- issue runner 등록은 승인된 부분 범위의 FULL 회귀 확인에만 적용한다. 확인 항목은 strict lock 설치, fixture, 보안·라이선스·오프라인 build/runtime·Chromium 기존 회귀다. Docker 쪽에서 clean build, OCI revision 및 SBOM·취약점 검토, 격리된 비루트 앱 시작, 피드백 origin/권한·공개 금지 경로·SQLite 저장/재시작을 확인한다. 이미지 실제 브라우저 확인은 동일 synthetic fixture를 사용한다.
- 원격 main 일반 fast-forward 조건 및 GHCR 기존 자격 증명과 패키지 상태를 확인한다. 검증한 linux/amd64 이미지를 immutable SHA 태그로 게시하고 digest로 pull 후 smoke를 수행한다. 통과한 동일 digest에 `latest`를 연결하고 다시 조회한다. 기존 태그와 digest가 있을 경우 기존 운영 규칙을 따른다. #23 전체 종료는 선행과 기존 AC 충족 후 판정한다.

## 로컬 실행 경로

범위는 Linux Docker Engine의 신뢰된 로컬 PC다. Hub는 `http://127.0.0.1:4173`, DOC-A는 `http://127.0.0.1:4174`에서 열린다. 호스트의 두 포트는 사용 가능해야 한다. 이미지의 로컬 Feedback Queue는 컨테이너의 `/opt/bm-webeditor/.local` 볼륨에 저장된다. 기존 사용자 DB를 smoke 경로에 연결하지 않는다.

```bash
head_sha="$(git rev-parse HEAD)"
node scripts/build-release.mjs "$head_sha"
docker run --rm --network host --read-only --cap-drop ALL --security-opt no-new-privileges \
  --mount type=volume,source=bm-webeditor-feedback,target=/opt/bm-webeditor/.local \
  "bm-webeditor:sha-$head_sha"
```

로컬 확인용 preview 동작은 [Vite의 로컬 preview 범위](https://vite.dev/guide/static-deploy.html)와 [Docker의 host networking](https://docs.docker.com/engine/network/drivers/host/)을 따른다.

## 게시 영수증

2026-12-03 KST에 비공개 GHCR의 [Linux/amd64 이미지](https://github.com/users/planner77/packages/container/bm_webeditor/1688863501)를 생성했다. 패키지는 `planner77/bm_webeditor` 저장소에 연결되어 있다.

| 항목 | 실제 결과 |
| --- | --- |
| 빌드 및 main | [`2686d89cf6491c5563e13e10ea797525d5117313`](https://github.com/planner77/bm_webeditor/commit/2686d89cf6491c5563e13e10ea797525d5117313)를 Git archive로 빌드하고 archive의 commit ID 및 OCI revision과 대조했다. 일반 fast-forward 후 Git·GitHub API로 exact SHA를 확인했다. Actions 비활성, 새 Run 0개 |
| FULL 회귀 | `npm run verify -- --mode FULL --issue 23 --base 3bf0af46b3a6d2f0b90989e763027fa8e85e8e45 --no-reuse`. `20261203115711-a69dd4da8b50`, exit 0, EXACT / ELIGIBLE, 자동 25/25, 재사용 0, unit 104/104, Chromium preview·dev 각 24/24, 외부 앱 요청 0건 |
| 로컬 컨테이너 | UID 65532, read-only, `--network none`, 실제 HTTP/SQLite smoke와 재시작 복원 PASS. Chromium host loopback에서 Hub→F06-C01 DOC-A NATIVE, 초안 복원, #26~#28 차단, 외부 요청 및 페이지 오류 0건 확인 |
| SBOM 및 OSS | Syft 1.57.2, npm 91개(자체 앱 2개 포함), Wolfi apk 7개, Node 바이너리 1개. 앱 NOTICE와 Node LICENSE 확인. Wolfi 기반 SPDX 서명과 동일 digest를 Cosign 3.1.6으로 확인했다. 기반 구성품의 [대응 소스 다운로드 절차](https://support.chainguard.dev/hc/en-us/articles/56768221947675-Download-the-source-code-for-packages-in-a-Chainguard-image)를 따라 glibc/GCC/CA 번들의 정확한 공개 소스 응답을 확인했다. |
| 이미지 보안 | npm 전체/production audit 각각 0건. Grype 0.122.1 DB 2026-12-02 UTC 기준 Critical·High 0건. 나머지 upstream CPE 매칭은 Medium 2건 및 Low 1건이며 Wolfi `glibc-2.44`의 수정 버전 r25(CVE-2026-121758), r30(CVE-2026-124024), r26(CVE-2026-126765)을 실제 r31과 대조했다. [Wolfi 보안 목록](https://packages.wolfi.dev/os/security.json) |
| GHCR 태그 | `sha-2686d89cf6491c5563e13e10ea797525d5117313`, `latest`. 두 태그가 `sha256:9e845edf9d678e57b5b434e729566f8bd7cdd752cd4e42185afa038c50c414c3`에 연결된다. SHA 게시→digest pull→동일 이미지 ID·revision 대조→런타임 및 재시작 smoke PASS→`latest` 게시·pull→태그 digest 일치 확인 |
| 미실행 | Windows Excel·OS IME·제품 점수·성능 NOT TESTED. 운영 NOT DEPLOYED. #23 전체 AC와 Owner FINAL은 후속 작업을 추적한다. |

실행 환경은 Linux/amd64 WSL2, Docker Engine 29.8.0, Node 24.22.3, npm 11.19.1, Chromium revision 1255였다. 최종 FULL은 호스트 부하 상황에서 CPU 1,2,4,5,6,7,12,14에 고정해 기본 테스트 시간 제한을 적용했다. [실패 원장](../../ISSUE_23_FAILURE_ANALYSIS.md)의 최초 실패와 중단을 보존한다. 최종 실행은 I23-F01/F02/F04/F05의 컨테이너 저장·보안/라이선스·기존 단위 검사·런타임 SBOM을 재확인했고 I23-F03의 봉인 영수증을 생성했다. 실행은 SINGLE이며 위임 0, 토큰 사용량 UNKNOWN이다. 제품 설계와 공통 운영 규칙 변경은 N/A다.

- lockfile SHA-256 `3fbb32614218ae963026b4b81966d657035a6c952b54374cc37eab5cd01ab019`, Runner fixture `f64cd1bef1dcaa4ea5b084d601f4206f3ca0672d6bff75eb3b80a7795cc700a9`, 환경 `d54a8af01954afa6a9028b411f9a5ba8434a5ed8c5acccb8f45f68c535f60fe7`, 봉인 `abebd7cd98b174050c54468789916431286d8d5b405327ddd0e80e512ecdb97d`.
- CycloneDX SBOM SHA-256 `cb207009c96314f523876cf56052d8beac3182c1ce566ceba4106f2d6ae9de6f`. 최종 검사는 합성 자료와 분리한 로컬 볼륨으로 실행했다. 이 패키지의 첫 게시라 이전 릴리스 이미지는 N/A다.

인증된 Linux Docker에서 동일 이미지로 재현한다.

```bash
bmeditor_image='ghcr.io/planner77/bm_webeditor@sha256:9e845edf9d678e57b5b434e729566f8bd7cdd752cd4e42185afa038c50c414c3'
docker pull --platform linux/amd64 "$bmeditor_image"
docker run --rm --network host --read-only --cap-drop ALL --security-opt no-new-privileges \
  --mount type=volume,source=bm-webeditor-feedback,target=/opt/bm-webeditor/.local \
  "$bmeditor_image"
```

## Docker Compose 실행 예제 (2026-12-04 Owner 직접 요청)

- 범위: [루트 docker-compose.yml](../../../docker-compose.yml) 및 [README 실행 안내](../../../README.md#411-docker-compose로-게시된-이미지-실행) 추가. 기존 #23의 실제 게시 digest를 기본값으로 사용하고 명시적 프로젝트/서비스/컨테이너/영속 볼륨 이름과 한글 주석을 적용한다. 새 이미지 빌드, 게시, 제품 코드/UI, 후보 편입, 평가 기준, 운영 배포·#23 전체 AC/종료 상태는 변경하지 않는다.
- 실행 계약: Linux/amd64, host 네트워크 및 기존 4173/4174 loopback, UID/GID 65532, read-only root, cap-drop ALL, no-new-privileges, 기존 bm-webeditor-feedback 볼륨 및 mount 경로 재사용. host 네트워크에 별도 networks/name 및 ports를 넣지 않는다. 자동 재시작은 로컬 평가 범위에 맞춰 비활성. 기본 pull은 missing, 폐쇄망은 승인된 로컬 이미지 참조와 --pull never.
- REUSE_DECISION: 기존 게시 영수증의 Docker 실행 계약과 실제 digest 재사용; 별도 제품 변경 없음. UI_POLICY_RESULT=N/A, TEST_LIFECYCLE_REVIEW=기존 #23 runtime/보안 회귀 유지. SINGLE, 위임 0. 토큰 실측 UNKNOWN. 예제/가이드 변경에 한정하며 신규 제품/운영 검증을 대체하지 않는다.
- 기준 source: `838087be0f806589886d362e9b3d01e98bdbd9d2`. YAML 중복 키 검사 및 파싱 PASS, 기존 이미지/네트워크/권한/볼륨/명명 등 정적 계약 검산 11/11 PASS (Python PyYAML, exit 0). 예제 파일 SHA-256 `5370eb577b36fa94979e888a2e73a5bed11e0e2c9b26e33662ec29b89d28f5f2`. 현재 실행 환경 Docker CLI 부재: Compose config 및 실제 pull/up/HTTP/SQLite 재시작 검증 NOT TESTED. 이전 docker run 게시 검증을 Compose 실행 PASS로 승격하지 않는다. 후속 #23 로컬 검증에서 `docker compose -f docker-compose.yml config --quiet`, 승인 digest pull, up, Hub/DOC-A HTTP·비루트/읽기 전용·SQLite 재시작·down 후 보존을 실제 확인하고 원장을 갱신한다.
- 원격 설정 확인: Owner의 2026-11-30 Actions 비활성/Branches 설정 없음 확인과 2026-12-03 #23 게시 영수증을 유지하며 현재 API main protected=false, rulesets=[], workflow 경로 없음, Actions runs=0 확인. 관리자 Actions 설정 API는 이 연결에서 조회 불가, 기존 Owner 확인에 근거. GHCR 재게시/운영 배포/Owner FINAL/Issue 종료 N/A(이번 요청 범위 외).

## DOC-A 게시 및 로컬 실행 영수증

2026-12-04 KST에 Owner가 #20 반영분의 정식 비공개 GHCR 게시, `latest` 갱신, 신뢰된 로컬 PC의 Compose 실행과 임시 산출물 정리를 승인했다. Primary Issue는 #23이며 #20의 승인된 DOC-A 범위와 연계한다. LOCAL_ONLY/SINGLE, 위임 0, 실제 토큰 UNKNOWN. REUSE_DECISION은 기존 Dockerfile, exact lock, Compose, 비루트·loopback 계약과 [container smoke](../../../scripts/container-smoke.mjs) 재사용이다. TEST_LIFECYCLE_REVIEW는 #20 FULL 및 #23 Origin·피드백·복원 회귀 보존, 대상 이미지별 로컬 확인이다. 제품 UI 변경 N/A. #18/#19 조합, #26~#28 편입, #24 실제 Excel/OS IME와 #25 최종 선정은 기존 범위를 따른다.

| 항목 | 실제 결과 |
| --- | --- |
| 승인된 빌드 source | [`1fc9718d79e36df54efc281d3ee23309afad7c45`](https://github.com/planner77/bm_webeditor/commit/1fc9718d79e36df54efc281d3ee23309afad7c45)의 clean Git archive, Linux/amd64. OCI revision 일치. 이미지 ID `sha256:94ef99c0a114d0eb110114888bfbf5ac9fa0751e610c466f09cd5f1d3b411917`. OCI 설명은 NATIVE/EXTENDED를 명시했으며 버전은 기존 0.1.0을 사용했다. |
| 기본 자동 회귀 | [#20 FULL](ISSUE_20.md#main-반영-전-최종-자동-검증) `20261203221005-475f7953e2f0`, EXACT 25/25, Vitest 111/111, dev/preview 각 45/45, 재사용 0. 실행 source 대비 출시 source의 차이는 #20 결과 문서 한 파일이다. |
| SBOM·보안·라이선스 | Syft 1.57.2 CycloneDX `784aea2763b0e295a447cb7fd7a17f87dad2728d1245ebd8429b44c86dad6f3f`, npm 93개·apk 7개·Node 1개, 미편입 후보 패키지 0. Grype 0.122.1 이미지 직접 검사에서 DB 2026-12-03T06:27:31Z 기준 취약점 일치 0, exact lock으로 새 npm 전체·prod audit 각각 0. 런타임 lock `79f7153d463cfea64cc8905f5e59227d84c90382cfb7f8aa7bd544be1368e079`, NOTICE `426b717e5a0e4994e16927c2db40bf018d843fd36d6f46fa4e0ec308232aa903` 및 Node LICENSE 확인. 기존 기반 이미지 digest 및 해당 OSS 검증 근거를 유지했다. |
| GHCR | [비공개 패키지 버전 1693364379](https://github.com/users/planner77/packages/container/bm_webeditor/1693364379). `sha-1fc9718d79e36df54efc281d3ee23309afad7c45`와 `latest`가 `sha256:3ee6c2aa4d540283054df7baa0adf830685c4c6f124938183e3f05b95868b71c`에 연결된다. SHA 게시, 원격 digest pull 및 image ID·revision 대조, 동일 digest의 격리 smoke 이후 alias 갱신·pull·원격 재조회 순서로 확인했다. 기존 Docker 등록 actor planner77 및 `write:packages`를 검산했다. |
| 격리 및 로컬 실행 | 빌드 이미지와 GHCR digest 이미지에서 `--network none`, 비루트·read-only, Origin/세션, SQLite 초기 쓰기 및 재생성 후 복원 PASS. [Compose](../../../docker-compose.yml) 구문 및 exact image 확인 후 `up -d --pull never --wait` 실행. 현재 새 digest의 `bm-webeditor` 컨테이너가 127.0.0.1:4173/4174로만 응답한다. 실제 Chromium에서 Hub, DOC-A NATIVE/EXTENDED, Markdown 출력 및 초안 재열기 통과. 외부 앱 요청과 페이지 오류 각각 0. |
| 복귀 및 보존 | 실행 전 기존 컨테이너와 `bm-webeditor-feedback` 볼륨이 없어 이전 데이터 백업은 N/A다. 실제 데이터는 새 영속 볼륨에 유지한다. 이전 검증 이미지 `sha-2686d89cf6491c5563e13e10ea797525d5117313` 및 digest `sha256:9e845edf9d678e57b5b434e729566f8bd7cdd752cd4e42185afa038c50c414c3`를 GHCR과 로컬에서 확인했다. 운영 데이터가 생긴 뒤 복귀 시 서비스 중지, 현 볼륨 백업, 호환 백업의 복원 검증과 이전 exact digest로 기동하는 순서를 적용한다. |
| 정리 | 합성 smoke 컨테이너·볼륨, 중복 로컬 이미지 별칭, 초기 #20 테스트 이미지, 임시 스캐너와 DB 캐시, 봉인된 원본과 동일한 중복 스크린샷을 삭제했다. 검증 증거·Git 작업본·현재 볼륨·복귀용 이미지를 보존했다. |

정식 패키지 상태는 GHCR_DIGEST_VERIFIED, 로컬 PC는 DEPLOYED_VERIFIED다. 실제 Excel 및 OS IME는 #24에서 NOT TESTED이며 #23 전체 평가와 #25 선정은 후속 범위다. 이 구성의 재시작 정책은 기존 수동 기동 계약을 사용한다. [이전 로컬 기준선](#게시-영수증)은 별도 관측 및 복귀 근거로 남긴다.

## Compose 환경변수 분리 (2026-12-04)

- Owner 요청: Compose에서 사용할 설정 변수를 .env에 분리하고 한글 주석을 제공한다. Primary #23, 기존 로컬 실행 계약 재사용, SINGLE, 위임 0, 토큰 UNKNOWN. 제품 코드/UI/이미지 재빌드·게시·운영 배포·후보 편입·평가/전체 #23 AC·종료 변경 N/A.
- [docker-compose.yml](../../../docker-compose.yml)의 프로젝트명, 컨테이너명, 이미지 참조, pull 정책, 볼륨명 5개를 필수 변수로 전환한다. [.env.example](../../../.env.example)에서 검증 digest와 기존 기본값을 제공하고 실제 .env로 복사하여 사용한다. [.gitignore](../../../.gitignore)는 루트 예제만 허용하며 실제 .env 및 다른 .env.*는 제외한다. 기존 .dockerignore의 .env* 제외 유지. 새 digest 게시 시 예제 갱신, 실제 .env는 사용자 관리. 서비스 논리 이름, UID/GID, 플랫폼, host/loopback, read-only, cap-drop, no-new-privileges, 재시작 및 영속 mount 계약은 고정한다.
- REUSE_DECISION=기존 Compose 및 #23 승인 이미지·보안 계약 재사용. UI_POLICY_RESULT=N/A. TEST_LIFECYCLE_REVIEW=기존 #23 컨테이너/회귀 검증과 실패 원장 유지. 변경 범위는 실행 예제와 문서/환경변수 관리에 한정한다.
- 정적 확인 기준 base `6164e67a3a38f3f6d089f89f3f28c4cab545af99`. Python 3/PyYAML 6.0.3·Git 임시 저장소 검사 exit 0: 중복 YAML 키 없음, 참조 5개와 예제 변수 일치, 기본값 치환 결과 기존 전체 YAML 계약과 동일, 필수 변수 누락/빈 값 각 5개 정적 검사, 사용자 지정 5개 값 치환 확인, git check-ignore 3개 사례 확인. 이는 Compose 자체 파서/실행 검사가 아니다. 파일 SHA-256: Compose `12b6f040dd21a31f56d4ceafb15c50503698be605e8485834d8802f4c8224ac6`, 예제 `f55ce394108a2e9d0692ebf8e3a3c5930c644f4f598534a024872d231a1ce1d1`, gitignore `423f06cbd425754cdd080d4ba5226726d7ef9105bb8bb65240807742b2dbc700`.
- 현재 환경 Docker CLI 부재: 실제 `docker compose config --quiet`, 누락/빈 변수의 실제 Compose 실패, 기본/폐쇄망 설정의 config 비교, up/HTTP/보안·SQLite 재시작 및 down 후 볼륨 보존은 NOT TESTED. [실패·미실행 원장](../../ISSUE_23_FAILURE_ANALYSIS.md)과 [회귀 Index](../../REGRESSION_INDEX.md)에서 추적한다. 이전 게시 및 로컬 실행 영수증은 당시 설정의 검증으로 보존한다. 기존 컨테이너/볼륨/이미지 미변경.
- 원격 게이트: 기존 Owner의 Actions 비활성 확인과 최신 #23 게시 영수증 유지, 현재 planner77/admin·main protected=false·rulesets=[]·Actions runs=0 확인. 관리자 설정 재조회는 이 연결에서 불가. 범위 한정 정적 검증 후 예제/문서 반영; 실제 Docker 재검증은 로컬 Codex에서 위 명령으로 진행한다. #26~#28 및 #24 기존 조건 유지. 새 GHCR 게시, 전체 Owner FINAL 및 종료 없음.

## #22 DOC-A 게시 및 로컬 운영 반영

2026-12-07 KST Owner가 #22 반영분의 비공개 GHCR 게시, `latest` 갱신, 신뢰된 로컬 PC Compose 반영 및 작업 폴더 정리를 승인했다. #23은 게시·로컬 운영, #22는 문서 기능 검증의 원본이다. LOCAL_ONLY/SINGLE, 위임 0, Agent 토큰 UNKNOWN. 기존 Dockerfile, Compose, 격리 smoke, 롤백 경로와 [#22 FULL](ISSUE_22.md#최신-main-기준-full-및-통합-판정)을 재사용했다. UI 변경 N/A. 전체 제품의 Excel·Windows PDF·OS IME·후보 확정과 #26~#28 Gate는 후속 상태를 따르며 `releaseGate=BLOCKED`다.

| 항목 | 실제 결과 |
| --- | --- |
| 빌드·검증 소스 | [원격 main `c4cfd9f1d50ce8bcbd990a5863aca6e472712fa3`](https://github.com/planner77/bm_webeditor/commit/c4cfd9f1d50ce8bcbd990a5863aca6e472712fa3)의 clean Git archive, Linux/amd64, 기존 OCI version 0.1.0. FULL `20261206212346-89ce56600ca4`와의 소스 차이는 Markdown 다섯 파일이다. OCI revision 일치, image ID `sha256:22d890c40e2a1c6092aeed946b9ae16a4e540c44ff974b1d74aa3b3cb50d6be5`. |
| 보안·라이선스 | Syft 1.57.2 CycloneDX SHA-256 `045d3f1ce7c1b5862fce3f632be48d77764759ad47a7b73e36f64e33597a42d6`; npm 93, apk 7, Node 1, 미편입 엔진 및 배포 제외 검사 도구 0. Grype 0.122.1 DB v6.1.10(2026-12-06T06:20:04Z) 이미지 일치 0. npm audit 전체·prod 각각 0. 이미지 pull 이후 lock `79f7153d463cfea64cc8905f5e59227d84c90382cfb7f8aa7bd544be1368e079`, NOTICE `426b717e5a0e4994e16927c2db40bf018d843fd36d6f46fa4e0ec308232aa903`, 루트·Node 라이선스 파일 검산. |
| GHCR_DIGEST_VERIFIED | [비공개 버전 1711190035](https://github.com/users/planner77/packages/container/bm_webeditor/1711190035). `sha-c4cfd9f1d50ce8bcbd990a5863aca6e472712fa3`의 digest를 pull해 ID·revision·아키텍처와 격리 smoke의 저장·복원을 확인한 뒤 `latest`를 연결하고 pull했다. 두 태그는 `sha256:b1928ef9ea46501746f18076378e9fc7fb96d230def91a6dcd892776fe373e9d`를 가리킨다. 기존 #20 immutable SHA/digest는 원격과 로컬에 보존했다. |
| DEPLOYED_VERIFIED | 실제 Compose에서 기본/never 구문과 필수 설정 5개의 누락·빈 값 총 10건을 확인했다. 격리 컨테이너에서 Origin·세션, SQLite 합성 쓰기, down 후 볼륨 보존과 재생성 복원 PASS. 실제 운영 Compose는 기존 named volume에 새 digest를 고정하고 `up -d --pull never --wait`로 반영했다. 컨테이너 running, UID/GID 65532, 읽기 전용, 127.0.0.1:4173/4174, build marker 일치 및 직접 SQLite URL 404. Chromium에서 Hub, F06 NATIVE/EXTENDED, PDF 버튼 준비, 경계·발표 이동·Escape 초점 복귀 PASS. 외부 앱 요청 0. |
| 복귀 | 변경 전 중지된 실제 볼륨과 이전 Compose 설정을 비공개 백업 ID `issue22-c4cfd9f`로 보존했다. 보호된 tar의 SHA-256 `b04adcb2b8e8dbac097e72829139fab032cb016a31a74489941362b1ead7aef7`. 별도 볼륨으로 복원해 원본 tar 대조 및 이전/새 이미지 UID 접근을 확인했다. 기존 백업에서 SQLite 파일은 0개였고, 데이터 쓰기·복원은 별도 합성 볼륨에서 확인했다. 이전 digest `sha256:3ee6c2aa4d540283054df7baa0adf830685c4c6f124938183e3f05b95868b71c`와 이전 Compose 설정이 복귀 근거다. |

[Compose 예제](../../../.env.example)에 검증한 digest를 고정했다. [실패 및 복구 이력](../../ISSUE_23_FAILURE_ANALYSIS.md#i23-f06-22-이미지-및-compose-재검증). #23 전체 AC와 종료는 기존 선행 조건을 따른다.

## #32 연계

Hub/DOC-A 빌드 식별과 별도 승인된 릴리스 거래는 [#32 Work Packet](ISSUE_32.md)에 기록한다. 위 게시·로컬 실행 영수증과 #23 전체 인수 조건은 관측 당시 범위를 유지한다.

### #32 빌드 식별 이미지 게시 영수증

2026-12-08 KST, Hub 및 DOC-A NATIVE/EXTENDED, Linux/amd64. FULL EXACT 25/25를 통과한 source `e5a428e191b3d1793cfdf023a7a19a4e03c986a6`를 main에 일반 fast-forward했고 동일 Git archive에서 빌드한 이미지를 게시했다. [GHCR 패키지 버전](https://github.com/users/planner77/packages/container/bm_webeditor/1719288006)의 `sha-e5a428e191b3d1793cfdf023a7a19a4e03c986a6`와 `latest`가 모두 `sha256:71c669bb08f127f048aa6753f6e907e75ac682ec43adf0149422276c3e1c9418`를 가리킨다. digest pull과 latest pull 각각에서 이미지 ID·OCI version 0.1.0·revision, 실제 Chromium 화면 및 격리 SQLite 저장/복원을 확인했다. [.env.example](../../../.env.example)은 검증한 digest를 고정한다.

이전 승인 digest `sha256:b1928ef9ea46501746f18076378e9fc7fb96d230def91a6dcd892776fe373e9d`의 불변 SHA 태그와 운영 컨테이너를 보존했다. 해당 이미지를 따로 digest pull해 같은 합성 볼륨에서 저장·재시작 복원 smoke를 통과했다. 이 게시의 운영 배포는 미승인·미실행이다. #23 전체 종료 조건은 #23 범위를 따른다. [#32 검증·게시·정리 기록](ISSUE_32.md#6-최종-검증과-게시-영수증)

### #32 로컬 운영 배포

2026-12-09 KST Owner 승인으로 검증한 `sha256:71c669bb08f127f048aa6753f6e907e75ac682ec43adf0149422276c3e1c9418`를 기존 로컬 Compose 서비스에 배포했다. `latest`와 불변 SHA 태그의 digest 일치, OCI version/revision 및 휴지 상태 볼륨 백업·분리 복원을 확인했다. 로컬 Compose override에 이미지 값만 고정했고 원래 `.env` 및 named volume을 보존했다. 실제 Chromium Hub/NATIVE/EXTENDED와 별도 합성 SQLite 쓰기·재시작 복원 PASS. 실제 운영 SQLite 파일 0개였다. 이전 `sha256:b1928ef9ea46501746f18076378e9fc7fb96d230def91a6dcd892776fe373e9d` 및 비공개 백업 `I32-20261209-DEPLOY`를 보존했다. [#32 배포·복귀 영수증](ISSUE_32.md#7-로컬-운영-배포-및-owner-final)
