# #34 · 미검증 원장

[작업 기록](exec-plans/active/ISSUE_34.md) · [운영 절차](../solo/OPERATIONS.md)

- I34-B01 · 2026-12-20 · AC4~5 · Linux x64 · 합성 입력. python3 check-docker.py --run이 docker compose config --quiet 단계에서 실행 파일 부재로 종료했다. 명시적 도구 발견 검사를 추가한 재시도도 exit 1 BLOCKED다. 정적 검사와 독립 Node 실행 성공이 컨테이너 기동을 입증하지 않는다. Owner 지정 로컬 Codex에서 실제 Docker 엔진·Compose v2로 빌드, 컨테이너 재생성, 권한, 복구, 기존 공유 링크 거부를 재검증한다. 결과를 이 원장에 추가한다.
- I34-N01 · AC1~2 · 실제 PostgreSQL과 사내 모델·프록시·사내 CA는 미검증이다. 현재 SQLite와 비동기 대역, 내부 모델 모의 응답만 검사했다. PostgreSQL은 후속 구현 사항이다. 실제 모델 연결은 승인된 비민감 문서로 확인한다.

## 2026-12-20 로컬 인수 · WSL2 x64 · BM Solo 합성 fixture

아래 V1은 패치 원본(검증 지문 63a59f3f…aed3f), 최종 수정본은 [작업 기록](exec-plans/active/ISSUE_34.md)의 Solo tree `232f82befb6787467a1ae2f3f91c84b1ef477afb`이다. 앞선 실패와 별도로 재검사 결과를 기록한다.

- I34-B01 후속 · Docker Engine 29.8.0과 Compose 플러그인 5.5.1에서 실행 가능했다. 첫 실기동은 I34-F01로 실패했다. 최종 `python3 check-docker.py --run` exit 0으로 로컬 Docker 차단 해소. 기존 인계 환경에서는 재시도하지 않았다.
- I34-F01 · AC4~5 · V1에서 위 명령 exit 1. 빌드 후 healthy 기대와 달리 재시작했다. 권한을 제한한 checkout의 0600 파일을 root 소유로 복사해 UID 1000이 /app/server.mjs를 열 때 EACCES가 발생했다. 이미지의 실행 소스와 LICENSE에 COPY --chmod=0644 적용. 같은 checkout에서 재검사 및 최종 검사 통과. /data와 /backups는 1000:1000, 0700 유지. 기존 외부 볼륨은 운영 전 별도 확인한다.
- I34-F02 · AC1 · V1에서 명시한 빈 DB_DRIVER가 docker compose config --format json(exit 0)에서 sqlite로 변환됐다. 직접 실행과 같은 거부를 기대했으나 기본값 보간이 빈 값도 대체했다. 미지정 때만 기본값을 사용하도록 수정했다. 빈 값과 postgresql 보간, DB 생성 전 거부 및 이미지 복원 CLI의 거부(exit 1) 확인. 실제 DB 전환은 I34-N01로 유지한다.
- I34-F03 · AC2·5 · V1 앱에 키보드 회귀를 추가한 python3 browser.py exit 1. Escape 후 AI 버튼이 inactive였다. 모달 제거 뒤 실행되던 close를 DOM 분리 전으로 옮겼다. 재빌드 후 동일 검사와 최종 검사에서 Escape 초점 복원·Enter 재열기·Space 선택·초안 유지 통과. 실제 OS IME 검증과 구분한다.
- I34-F04 · AC4~5 · 1차 보완본(검증 지문 73740844…e815d)에서 두 runner는 exit 0이었으나 호스트와 이미지 10개 파일의 sha256sum 결과 대조(diff -q)는 exit 1. app.js만 달랐다. 로컬 esbuild가 상위 비교 앱 tsconfig.json의 JSX 설정을 물려받았다. 빈 tsconfig로 이미지 결과를 재현하고 solo/build.mjs에서 독립 JSX·target을 고정했다. 최종 이미지에서 LICENSE 포함 11개 파일 해시 일치 확인을 필수화하고 전체 재검사 통과. 과거 검증 이미지는 사용하지 않는다.
- I34-N01 후속 · 이번 검증도 합성 모델과 SQLite에 한정한다. 실제 PostgreSQL, 사내 CA·모델·프록시 연결은 NOT TESTED이며 이번 소스 반영 범위에서 제외한다.

## I34-F05 · 2026-12-20 · AC4 후속 정식 게시

- BM Solo linux/amd64, 최초 main `460b864eb4233fde3bfd37c5318595ed253aa94f`, OCI 표기 추가 이미지 `sha256:9ce620f074f043e15e5e2e916b276b110397724d0e67bfb48d7a082accaa3f4a`. 합성 저장·복원과 npm audit 전체/운영 0건 통과 후 이미지 검사에서 게시 중단. Syft 1.58.0 CycloneDX SHA256 `c5c79f6eec0d7b85ba7738420d437fdb0bc1ccb50aa911ab529329979824633a`.
- Grype 0.124.0, DB v6.1.11(2026-12-20T06:18:31Z), grype sbom:syft.json 스캔 자체는 exit 0이나 292건 일치(Critical 2, High 116). Node 24.22.3과 런타임에 불필요한 Perl·npm 등 기본 이미지 구성요소가 포함됐다. 이 이미지는 게시·배포하지 않았다. #32의 glibc-dynamic 기반 분리 방식을 적용하고 Node 24.24.0으로 갱신해 재검사한다.
- I34-F05 1차 재검사 · Node 24.24.0 + glibc-dynamic, 이미지 `sha256:ea825610c412db5b668adca071252043b5286fb67e62310199be07c70027a65a`. 전체 제품 및 Docker 검사 exit 0이나 같은 DB에서 glibc 2.44-r38에 2건 일치(High 1, Low 1). 0건을 요구한 로컬 게시 전 대조 exit 1. 해당 패키지의 수정 여부를 확정할 수 없어 게시 보류. 다른 런타임으로 교체해 재검증한다.
- I34-F05 2차 재검사 · Node 24.24.0 Alpine 및 scratch, 검증 지문 `0156eb987d5884b8ac9d4034fa672502492ec43475e7308ad377f1bfe39b00f8`. npm 감사 2종, verify.mjs, check-docker.py --run exit 0. Syft가 Node와 APK 4개를 식별했다. 동일 Grype DB에서 일치 0건, 게시 전 대조 exit 0. 이 결과는 해당 시점에 식별된 구성요소에 한정한다. 최종 OCI 이미지 및 원격 digest 영수증은 작업 기록에서 추적한다.
- I34-F05 최종 · [77e09ca](https://github.com/planner77/bm_webeditor/commit/77e09ca30aeb6b183cec17daeb2437e866f0a123)의 OCI 표기 이미지에서도 5개 구성요소, Grype 일치 0건을 재확인했다. SHA 게시 및 원격 digest 검증을 거쳐 latest와 운영을 동일 digest로 고정했다. [게시·복원 영수증](exec-plans/active/ISSUE_34.md)을 참조한다. I34-N01의 실제 모델 및 PostgreSQL 경계는 유지한다.
