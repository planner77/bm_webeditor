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
git archive --format=tar "$head_sha" |
  docker build --platform linux/amd64 --build-arg BM_SOURCE_REVISION="$head_sha" -t "bm-webeditor:sha-$head_sha" -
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
