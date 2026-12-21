# [#60](https://github.com/planner77/bm_webeditor/issues/60) BM Solo 소유자 비밀번호 하한

## 계획 및 결정

- 기준 main `c2b6490cd76b9084e43fd92362eb8fe93d97c0cb`, 선행 [#59](ISSUE_59.md). Owner가 최소 12자와 로컬 운영 교체를 요청했다. 기존 0.4.0 배포본은 16자 미만이면 기동을 중단한다. GHCR·버전 발행·종료는 승인 범위 밖이다.
- HIGH. 하한 완화로 추측 위험이 커진다. 긴 무작위 값 권고, Origin과 로그인 횟수 제한, 쿠키 정책을 유지한다. 운영 인증값은 로컬 보호 설정에만 둔다. 로컬 이미지로 재생성하면 이전 세션이 종료된다. 기존 이미지로 복귀 시 해당 이미지가 수용하는 비밀번호도 함께 복원해야 한다.
- workflow_mode=LOCAL_ONLY, execution_mode=SINGLE. Codex(GPT-6, effort 미표시)가 solo 서버·테스트·문서와 로컬 운영 설정 담당. 단일 검증 조건 변경이라 단일 작성자로 진행한다. UI_POLICY_RESULT=N/A, 화면 변경 없음. 비교 후보·모드, 실 Excel, IME 및 벤치마크에 영향 없음.
- REUSE_DECISION · 서버의 기존 기동 조건과 환경 변수, Compose 제어 파일을 재사용한다. 설정 우회나 별도 인증 경로를 추가하지 않는다.
- TEST_LIFECYCLE_REVIEW · [회귀 목록](../../REGRESSION_INDEX.md)과 #33·34·59 이력 확인. 기존 긴 값 인증·로그아웃·권한·복구 검사를 유지하고 [서버 테스트](../../../solo/test.mjs)에 합성 경계값만 추가한다.
- AC1 누락·빈 값·11자 거부, 12자 허용. AC2 기존 긴 값과 인증 보호 확인, 정적·오프라인 빌드·회귀·Chromium 및 격리 Docker 복원 검사. AC3 일반 fast-forward 이후 백업·복구 확인, 동일 이미지로 로컬 전환, 이전 인증 거부와 새 로그인·준비 상태 확인. 데이터·스키마·버전·의존성 변경 없음.

## 로컬 검증

구현 `a5a2be2e25384731818f4dfce73a74621cd2c7b3`, Linux x64, Node 24.22.3, npm 11.19.1, Python 3.12.11, Chromium 153.0.8010.12, Compose 5.5.1. [기존 검증기](../../../solo/verify.mjs) 지문 `c2aa95342e1d6401d77e6e98002b71a2b05f95b753fe3b3f157046f24ef8da7a`, lock SHA-256 `9e571cf1509d58a69665a2dd494be547e92de96e7d0973811e7303ec77a14f95`.

- AC1 PASS. [처음 실패와 재검사](../../ISSUE_60_FAILURE_ANALYSIS.md). 기존 인증 검사 유지. 로그인 비교·쿠키·시도 횟수·Origin 및 DB 코드 차이 없음.
- AC2 PASS. solo에서 `node verify.mjs --check-schema` exit 0. 오프라인 ci, 라이선스·구문·schema·빌드·Node 181건(제외 0), Python 이전 20건 및 Chromium 회귀 통과. 별도 Solo lint·typecheck 명령 없음. 저장 형식·성능·외부 호스트 변경이 없어 선택적 V12 성능 및 Windows 추가 실측은 범위 밖이다.
- `docker build --platform linux/amd64 --provenance=false --load -f solo/Dockerfile` 및 `python3 check-docker.py --run --image <로컬 태그>` exit 0. 이미지 ID `sha256:b35719aace5174453d5c5d85d455a0a0cedcd89b4cd5f20723548f28b178b4b5`, 런타임 22개 파일 일치, 격리 백업·복원 및 재생성 통과. 같은 이미지에 임시 DB와 합성 값을 사용해 11자 기동 거부, 12자 기동, Chromium 오입력 401·로그인 200·로그아웃 확인. npm audit 및 Syft SBOM 기반 Grype(DB 2026-12-20) 보고 0건, exit 0.
- AC3 사전 점검 PASS. 기존 0.4.0과 로컬 빌드에서 암호화 백업의 복제·복원과 링크 폐기를 격리 검증했다. 원본과 복제본 테이블 6개 일치. 운영 적용은 main 반영 후 진행한다.
- 문서 · Solo README·운영 안내·설정 예시·회귀 원장 동기화. DESIGN, AGENTS는 제품 구조와 실행 정책 변경이 없어 N/A. 기존 로컬 gh 계정 planner77의 push 및 초과 admin 권한 확인, 설정 변경 없음. Actions 비활성, 규칙 집합 없음, classic 보호 없음.

## 운영 확인 · 2026-12-21

- MAIN_PUSHED · c2b6490 → 8e1a06fccd65054fdd8280bd73b87ef163c34295 일반 fast-forward, 원격 SHA 일치, 신규 Actions 실행 0건. a5a2be2와 제품 소스 동일.
- AC3 DEPLOYED_VERIFIED · 전환 직전 설정과 동결 DB를 암호화해 보관하고 두 이미지에서 격리 복원했다. 위 이미지 ID로 로컬 Solo만 재생성했다. 정지부터 인증 확인까지 12.5초. 준비 상태 정상, 이전 비밀번호 401, 새 로그인과 인증 상태 200, 로그아웃 후 상태 401. 전환 전후 스키마·행·열 차이 0건. 볼륨·포트·권한과 다른 환경 변수 유지. 전환 및 대조 exit 0.
- 이전 이미지로 복귀할 때는 쓰기를 멈추고 최신 DB와 설정을 보존한 뒤 16자 이상 설정을 준비한다. 복귀 이미지와 설정을 함께 적용하고 준비 상태와 인증을 다시 확인한다.
- README·Solo 안내에 로컬 적용과 게시본 차이를 기록했다. GHCR NOT PUBLISHED, 신규 릴리스 없음. Owner 수용·수동 종료 대기.


## 2026-12-22 Owner FINAL · 최종 수용

Owner는 기존 구현·검증 결과를 최종 수용하고 수동 종료를 지시했다. AC1~3 3/3 기존 PASS, a5a2be2 구현·b6d3883 원격 기록, 0.6.0 제품까지 12자 최소 길이 계약 보존. I60-F01 최초 실패 및 동일 검사 재검증 기록 유지. [0.6.0 운영 기록](ISSUE_64.md#060-검증과-운영-전환). 이번 재실행·운영 변경·신규 이미지 게시 없음. 2026-12-22 Owner는 #60 및 0.6.0의 기존 Actions 비활성 확인 기록을 근거로 이번 설계 문서의 일반 fast-forward main 반영과 #60 최종 수용·종료, #66·#68 이슈 본문 갱신에 한해 예외를 승인했다. 연결 도구의 전역 설정 직접 조회 차단, planner77 push/admin 권한, main 비보호, 상속 포함 ruleset 0건, Actions 실행 0건을 재확인했다. 예외는 구현·GHCR·운영 배포·후속 종료 등으로 승계되지 않는다. 실제 이슈 종료는 이 문서 반영 후 수동 수행 및 재조회한다. 이전 이력의 종료 대기 문구는 본 결정으로 대체한다.
