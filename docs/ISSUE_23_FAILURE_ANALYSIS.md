# Issue #23 실패 원장

[Work Packet](exec-plans/active/ISSUE_23.md) · [Regression Index](REGRESSION_INDEX.md)

### I23-F01 컨테이너 Feedback 경로 소유권

- D10/DOC-A NATIVE, Linux/amd64 Docker, base `3bf0af46b3a6d2f0b90989e763027fa8e85e8e45`의 개발 probe. 합성 F06-C01.
- `docker run --network none --read-only` 및 `docker exec ... node --input-type=module - < scripts/container-smoke.mjs`는 exit 1. 승인된 같은 origin의 초안 요청은 HTTP 200이 기대되었으나 503을 반환했다. 최초 이미지의 `.local`이 root:root/0755였고, 비루트 Queue의 소유권 검사를 통과하지 못했다.
- 이미지가 `.local`과 `.local/feedback`을 각각 node:node/0700으로 생성하도록 수정했다. 수정 후 로컬 probe에서 저장과 동일 볼륨의 재시작 복원이 모두 exit 0을 반환했다. 이전 DB를 마운트할 때 기존 Queue의 private 권한 요건을 적용한다.

### I23-F02 초기 컨테이너 취약점 검사 DB 미준비

- D10 이미지 probe, Linux/amd64, Syft 1.57.2, Grype 0.122.1, base `3bf0af46b3a6d2f0b90989e763027fa8e85e8e45`.
- Syft SBOM 생성 후 `grype sbom:...`가 exit 1을 반환했다. DB 다운로드 임시 디렉터리가 존재했으나 Grype에 설치된 DB가 없었다. 이 시점에 이미지 취약점 판정은 BLOCKED였다. DB 설치 이후 동일 릴리스 이미지의 SBOM으로 재검사한다.
