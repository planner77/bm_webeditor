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
