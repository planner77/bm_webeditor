# Issue #23 실패 원장

[Work Packet](exec-plans/active/ISSUE_23.md) · [Regression Index](REGRESSION_INDEX.md)

### I23-F01 컨테이너 Feedback 경로 소유권

- D10/DOC-A NATIVE, Linux/amd64 Docker, base `3bf0af46b3a6d2f0b90989e763027fa8e85e8e45`의 개발 probe. 합성 F06-C01.
- `docker run --network none --read-only` 및 `docker exec ... node --input-type=module - < scripts/container-smoke.mjs`는 exit 1. 승인된 같은 origin의 초안 요청은 HTTP 200이 기대되었으나 503을 반환했다. 최초 이미지의 `.local`이 root:root/0755였고, 비루트 Queue의 소유권 검사를 통과하지 못했다.
- 이미지가 `.local`과 `.local/feedback`을 각각 node:node/0700으로 생성하도록 수정했다. 수정 후 로컬 probe에서 저장과 동일 볼륨의 재시작 복원이 모두 exit 0을 반환했다. 이전 DB를 마운트할 때 기존 Queue의 private 권한 요건을 적용한다.

### I23-F02 초기 컨테이너 취약점 검사 DB 미준비

- D10 이미지 probe, Linux/amd64, Syft 1.57.2, Grype 0.122.1, base `3bf0af46b3a6d2f0b90989e763027fa8e85e8e45`.
- Syft SBOM 생성 후 `grype sbom:...`가 exit 1을 반환했다. DB 다운로드 임시 디렉터리가 존재했으나 Grype에 설치된 DB가 없었다. 이 시점에 이미지 취약점 판정은 BLOCKED였다. DB 설치 이후 동일 릴리스 이미지의 SBOM으로 재검사한다.

- 재검사 event. Grype DB v6.1.10(2026-12-02 UTC) 설치 후 소스 `eae426bafd1a35dba4f1b7c4030c52a229c5967e` 이미지 전체를 검사했다. Critical 2건 및 High 97건이 검출되어 게시를 보류했다. Critical은 런타임에 필요 없는 TypeScript 컴파일러 바이너리의 Go 표준 라이브러리에서 검출됐다. High는 해당 컴파일러, 시스템 패키지 및 npm CLI 전이 의존성에서 발견했다. Node 버전과 앱 lockfile을 유지하며 npm/테스트 도구를 런타임에서 제외하고 별도 고정 런타임 이미지를 사용한다. 최종 이미지로 다시 검사한다.

### I23-F03 최초 exact FULL 검증 중단

- 소스 `eae426bafd1a35dba4f1b7c4030c52a229c5967e`, Linux/amd64, Runner `20261202234604-cb73b27bdbea`. FULL --no-reuse가 preview E2E 단계에서 중단됐고 프로세스 exit 및 봉인 영수증이 없다. 이 실행은 NOT TESTED인 검사와 미완료 근거를 그대로 유지한다. 보안 보완으로 변경한 새 exact source에서 전체 검사를 다시 실행한다.
- 동일한 환경에서 소스 `f49b87bd5ccbd7651270408c7cd84cc06f857643`의 첫 FULL `20261203030302-619d50f83e63`도 검증 완료 전에 프로세스가 사라졌다. 다음 실행은 지속되는 로컬 사용자 서비스에서 실행해 종료 코드와 봉인 영수증을 수집한다.

### I23-F04 I17-V10 단위 검사 시간 초과

- 소스 `f49b87bd5ccbd7651270408c7cd84cc06f857643`, Linux/amd64, FULL --no-reuse `20261203115050-f407ced8c908` exit 1. `unit.all`의 기존 I17-V10에서 5,000ms 테스트 시간 초과가 관측됐다. 단위 103/104, Chromium preview/dev 각 24/24. 기존 계약과 테스트 제한으로 전체 회귀를 재검사한다.

### I23-F05 런타임 SBOM에서 빌드 전용 MPL 구성품 확인

- 소스 `f49b87bd5ccbd7651270408c7cd84cc06f857643`, Linux/amd64. 최종 runtime SBOM의 목적은 실제 제공 구성품의 확인이다. Syft exit 0이어도 Lightning CSS와 linux-x64 바인딩 1.33.0(MPL-2.0)이 발견되어 배포 전용 범위 확인이 필요했다. 빌드와 lockfile의 기존 도구는 유지한다. 두 패키지를 최종 runtime 스테이지에 보내기 전에 제외하고 SBOM, 실행 및 Chromium으로 재검사한다.

### DOC-A 갱신 시 합성 볼륨 정리 재확인

I23-F01 후속 실행 관측. exact source `1fc9718d79e36df54efc281d3ee23309afad7c45`, Linux/amd64의 GHCR digest pull 이후 격리 smoke 두 회에서 SQLite 저장/복원과 Origin 검사 PASS. 종료 시 해당 합성 컨테이너의 자동 제거보다 볼륨 삭제 요청이 앞서 정리 명령이 exit 1이었다. 컨테이너 연결 0건 및 합성 볼륨 label을 재확인한 뒤 해당 볼륨만 삭제해 exit 0. 로컬 실제 `bm-webeditor-feedback`와는 별도였다. [DOC-A 게시 및 로컬 실행 영수증](exec-plans/active/ISSUE_23.md#doc-a-게시-및-로컬-실행-영수증).

### I23-F06 Compose 환경변수 분리 후 Docker 실검증 미실행 (2026-12-04)

- 기준 `6164e67a3a38f3f6d089f89f3f28c4cab545af99`, Owner 요청의 실행 예제 변경. PyYAML 정적 검사 및 기본 계약 동등성, 필수 변수 5개의 누락/빈 값, 대체 설정 및 Git 제외 검사 PASS. 현재 실행 환경에 Docker CLI가 없어 실제 Compose CLI 해석 및 컨테이너 검증은 NOT TESTED(실패 결과가 아님).
- 로컬 Codex: .env.example에서 신규 또는 기존 .env 누락 키를 채운 뒤 `docker compose config --quiet`, 기본·never 설정의 렌더링과 변수 누락/빈 값 실패를 확인한다. 실제 컨테이너와 영속 데이터에 영향이 없도록 합성 볼륨 및 비충돌 환경에서 검증된 digest의 up/HTTP·UID/read-only·Origin·SQLite 재시작/down 후 보존을 확인한다. 실제 이전 볼륨에는 변경/삭제하지 않는다. [Work Packet](exec-plans/active/ISSUE_23.md#compose-환경변수-분리-2026-12-04). 기존 이미지 게시·런타임 증거를 새 설정의 PASS로 대체하지 않는다.

### I23-F06 #22 이미지 및 Compose 재검증

- 2026-12-07 KST, 원격 main `c4cfd9f`의 Linux/amd64 이미지. 실제 Compose에서 기본/never 렌더링, 5개 설정의 누락·빈 값 총 10건 거부, 격리 UID·read-only 및 합성 SQLite 저장·재생성 복원 검증을 마쳤다. 이전 I23-F06 미실행 및 원래 범위는 이력으로 보존한다.
- 첫 운영 기동은 Compose `--wait`를 통과했으나 별도 확인이 Docker healthcheck가 있다고 가정해 `.State.Health.Status` 템플릿 파싱에서 exit 1이었다. 이전 digest와 Compose 설정으로 복귀한 뒤 `.State.Status`와 실제 두 HTTP 응답·build marker로 교정했다. 재실행에서 running, 127.0.0.1 바인딩, 기존 볼륨, 새 exact digest 및 브라우저 동작을 확인했다.
- 브라우저 CLI의 기본 Chrome 미설치와 명령 버전 차이는 기존 고정 Chromium 1255 경로 및 `requests --static`으로 복구했다. 스테이징 favicon 404는 이전 digest에서도 같았으며 실제 운영 확인에서 앱 외부 요청과 콘솔 오류는 0이었다. [실제 영수증](exec-plans/active/ISSUE_23.md#22-doc-a-게시-및-로컬-운영-반영).
