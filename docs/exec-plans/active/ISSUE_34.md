# #34 · BM Solo 저장소·AI 문맥 및 Docker 검증

[Issue](https://github.com/planner77/bm_webeditor/issues/34) · [설계](../../architecture/ADR-0034-storage-context.md) · [운영 절차](../../../solo/OPERATIONS.md) · [미검증 원장](../../ISSUE_34_FAILURE_ANALYSIS.md)

2026-12-20 · base main ba2e60ce339e3f92a2e192605fce695b083a3a76 · HIGH · workflow_mode=local handoff · execution_mode=SINGLE. 단일 제품과 같은 데이터 흐름을 수정해 역할 분리 이익이 작다. 위임 0, effort 및 토큰 실측 UNKNOWN(미제공). Owner는 Docker 검증을 로컬 Codex에서 진행한다. main 반영, 게시, 실배포, 종료는 이 인계 시점에 수행하지 않았다.

- REUSE_DECISION · AGENTS §5~6, DESIGN, #33 소스·검증과 실패 원장, #32 설정 기록, root Dockerfile·Compose의 입력 제한 및 고정 Node 베이스 검토. 기존 저장 형식 및 백업 API를 유지한다. 비교 앱의 설치·기동·후보 검증 경계는 건드리지 않는다.
- TEST_LIFECYCLE_REVIEW · 기존 6개 서버 회귀와 브라우저 흐름을 보존하고 스키마·문맥·비동기 어댑터와 Docker 검사를 추가했다. 기존 비교 앱 전체 검사는 별도 범위다. 작업 파일은 solo/ 및 정책·문서, 원장이다.
- UI_POLICY_RESULT · AI 모달에서 안내, 추가 문맥 선택과 미리보기, 요청문, 제안 요청 순서로 배치한다. 체크박스의 레이블과 포인터 높이를 적용하고 AI 창을 다시 열 때 선택을 지운다. 기존 Ctrl+S·표 렌더링 및 5개 화면 폭 검사를 유지했다.
- 환경 · Linux x64, Node 24.24.0, npm 11.21.3, Chromium 158.0.8127.0, 임시 SQLite, 합성 문서·루프백 모델. 최종 node verify.mjs 1회 exit 0, 6048ms. 소스·검사 지문 63a59f3f65f32d82375ef93258a5690a0dc72d173a47ac1ce7fe0bc84a1aed3f, lock SHA256 859265de574b1e3cabeb68a84a862b5eb0d3f11dfb055094ff78a2dca0f2ee56. 코드 변경 시 재검증한다.

| AC | 결과 |
|---|---|
| AC1 | 드라이버 오설정 시 파일 생성 차단, 실제 SQLite 열 목록과 비동기 대역, readiness 200/503 통과. 실제 PostgreSQL 미구현 |
| AC2 | 선택 전 추가 전송 0건, 두 옵션 선택 시 모의 서버에서 요청 구조와 상위 제목 확인. 다른 본문·추가 필드 배제 및 다시 열 때 선택 초기화 통과 |
| AC3 | SINGLE 기본 유지. 단순 반복 검사는 스크립트로 실행 |
| AC4 | Compose YAML·Docker 입력 정적 검사 통과. 비 Docker 실행 묶음으로 별도 E2E 1회 통과 |
| AC5 | 오프라인 npm 설치·빌드, Node 8/8, Chromium 390/768/1024/1440/1920 폭 통과. 실제 Docker는 I34-B01 BLOCKED |

다음 단계는 로컬 Codex가 패치 적용 전 최신 원격·로컬 변경을 대조하고 solo에서 node verify.mjs와 python3 check-docker.py --run을 재실행하는 것이다. Docker 검증 전 main 반영은 보류한다. 기존 운영 DB, .env, GHCR, #24와 #26~28은 그대로 보존한다.

## 로컬 인수 계획 · 2026-12-20

- [원본 패치](https://github.com/planner77/bm_webeditor/issues/34#issuecomment-7881648408) BM-SOLO-34-V1은 57,070 bytes, SHA256 무결성 확인 `93705197a30280824a29dfec0bbcc6ce6e81523a27173ac189be4146f416e5bc`. 로컬 base `23bbff3f551eeb631541968ecfbd125b672032f6`에 26개 경로 검토와 git apply --check, 적용 완료. #35·#36 변경과 겹치는 AGENTS.md는 상단 Solo 안내만 바뀐다.
- workflow_mode=LOCAL_ONLY, execution_mode=SINGLE, Manager 단일 작성자, 위임 0. §5.1과 #34 AC3에 따라 저장·검증·문서 흐름을 함께 검토한다. 독립 승인이나 병렬 구현을 요구하는 제품 경계 변경이 없다. 실제 모델·effort·토큰 실측 UNKNOWN(런타임 계측 미제공).
- HIGH · #33 standalone의 AC1~5를 전체 재검증한다. 기존 테스트와 lock을 유지하고 #23 I23-F01, #33 원장에 따라 실제 권한과 복원, Chromium 증거를 추가 확인한다. 범위는 solo/와 연결 문서다. 공통 앱·후보 계약 변경이 없어 비교 runner는 제외한다. 승인 종료점은 원격 조건 확인 및 일반 fast-forward 후 #34 기록이다. 게시·운영·종료는 보류한다.

## 로컬 인수 결과 · LOCAL_VERIFIED

원본 26개 경로에 I34-F04 대응으로 solo/build.mjs 한 경로를 추가했다. 실제 비교 앱의 tsconfig를 복사하지 않고 독립 빌드 옵션을 고정했다. 최초 인계 단계의 Docker 보류 사유는 아래 결과로 해소됐다.

- WSL2 Linux 6.6.87.2 x86_64, Node 24.22.3, npm 11.19.1, Python 3.12.11(격리 환경), Playwright 1.66.1, PyYAML 6.0.5, Chromium 153.0.8010.12(CHROMIUM 지정), Docker Engine 29.8.0, Compose 플러그인 v5.5.1. Compose v2 계열 명령과 필요한 옵션을 설치된 플러그인으로 실행했다.
- Solo Git tree `232f82befb6787467a1ae2f3f91c84b1ef477afb`, verify.mjs 소스·fixture 결합 SHA256 `463f6d07ca32c8289ef0b6efdad4db6206f33ffb28755f1988a029461d5bb832`. lock SHA256은 인계와 동일하다. 합성 입력은 test.mjs, browser.py 및 check-docker.py 안에 있다.
- 로컬 linux/amd64 이미지 ID `sha256:1764b33c894b395ed28ed8e816f4c13aaf6513425b07e27ffd1b94f144360ada`. app.js SHA256 `e1d036e835e542adffe7c79a829b1d90e001f3a2a46e7a8f73e6500d6ed7e054`. 레지스트리 게시나 운영 반입은 하지 않았다.
- V1, 1차 보완본, 최종본 순으로 standalone 전체 검사를 3회 실행했다. 중간 Docker 직접 재검사 1회, 브라우저 직접 검사 2회. 최초 실패·추가 대조 결과는 [원장](../../ISSUE_34_FAILURE_ANALYSIS.md) 참조. 최종 결과는 이전 PASS 재사용 없이 아래 두 명령을 순서대로 실행했다. 로그 8,440 bytes를 표 5행으로 요약했다. 원문과 합성 화면 10장은 비공개 경로에만 보관한다.

| 조건 | 최종 관측 |
|---|---|
| AC1 PASS | 실제 SQLite 3개 테이블 열, 기본 선택, 미지원 드라이버 및 빈 값 거부, 비동기 대역, readiness 200/503. 이미지의 복원 CLI도 잘못된 두 값에서 DB 접근 전 exit 1 |
| AC2 PASS | Chromium과 루프백 모델 4회 요청. 기본 본문·요청, 두 옵션, 경로만, 스키마만 대조. 상위 제목과 초안 태그 확인, 다른 본문·키 제외. 잘못된 문맥은 HTTP 400으로 매핑할 오류로 거부 |
| AC3 PASS | SINGLE 유지. 자동 검사는 로컬 결정적 runner만 사용. AGENTS §5.1, #35·#36 정책·설정 보존 |
| AC4 PASS | solo/에서 `python3 check-docker.py --run` exit 0, 37,795ms. Docker build 내 Node 8/8, 파일 11개 SHA256 일치. Compose 기동 4회 각각 다른 컨테이너, 동일 이미지, healthy, 재시작 0, UID 1000, 읽기 전용 루트. v2 저장 후 재생성 시 v1 공유본 유지. 온라인 백업 → 새 볼륨 복원 → 두 버전 확인 → 과거 키 404 → 새 키 조회·회수 후 404 → 추가 저장·재생성 후 두 키 404 유지. 기존 볼륨 보존 경고 확인 후 임시 볼륨 3개와 프로젝트 정리 |
| AC5 PASS | solo/에서 `node verify.mjs` exit 0, 11,498ms. npm ci --offline 106개, npm ls, 문법·lock·MIT/ISC 고지, 번들, Node 8/8(skip 0), Chromium 및 Docker 정적 검사. 별도 --network none 이미지 기동 후 /readyz, /, /app.js, /licenses 4개 응답 확인 |

UI_POLICY_RESULT · 390/768/1024/1440/1920px에서 미리보기와 AI 창 가로 넘침, 저장·요청 버튼 접근 확인. 키보드 저장, 선택, Escape 초점 복원, Enter 재열기, 매 요청 선택 초기화, 원문 보존 통과. UX-09는 비교 평가 전용으로 해당 없음.

DOCUMENTATION_SYNC · README, DESIGN, AGENTS, Solo 안내와 운영 절차, ADR-0034, 원장과 회귀 인덱스를 동기화했다. 원격 사전 확인에서 planner77 admin/push, main 비보호, 적용 규칙 없음, Actions disabled 및 runs 0을 확인했다. 로컬 git diff --cached --check 및 변경 27경로·추가 상대 링크 32개·Solo tree·원장 ID 검사 통과. 최종 커밋·원격 대조는 [#34](https://github.com/planner77/bm_webeditor/issues/34)에 기록한다. 실제 PostgreSQL·사내 모델·프록시·CA, Windows Excel·OS IME 및 운영 반입 전 SBOM·취약점 검토는 미실행이다. NOT PUBLISHED / NOT DEPLOYED / OPEN.

## Owner 후속 승인 · 2026-12-20 · BM Solo 0.1.0

기존 보류 이후 Owner가 latest 태깅·정식 GHCR 게시, 로컬 운영 배포, 문서 갱신과 #34 수동 종료를 명시적으로 위임했다. #32의 비교 앱과 #34의 독립 사이트는 서로 다른 제품이므로 비공개 패키지, Compose 프로젝트, 포트와 데이터 볼륨을 분리한다. 새 SemVer 태그, 기존 비교 앱 교체, 외부 공개와 실제 모델 연결은 제외한다.

- HIGH · LOCAL_ONLY / SINGLE. 위임 0건. 기존 배포 절차를 Manager가 직접 수행하고 토큰·effort는 UNKNOWN이다. 최초 검토한 main은 `460b864eb4233fde3bfd37c5318595ed253aa94f`다.
- REUSE_DECISION · [#32 운영 기록](ISSUE_32.md)과 [Solo 절차](../../../solo/OPERATIONS.md)를 참조했다. 앱과 lock은 그대로 두고 I34-F05에 따라 실행 이미지를 보완한다. 빌드 시 OCI source, title, version, revision을 부여한다. 기존 제품 0.1.0을 유지한다.
- TEST_LIFECYCLE_REVIEW · 각 Solo tree에서 verify.mjs 재실행. 최초에는 check-docker.py를 비공개 임시 실행기로 호출해 빌드 단계만 기빌드 이미지 지정으로 교체하고 정적·파일·기동·영속성·복원 검사를 유지한다. 게시 전 이미지와 원격 digest로 가져온 이미지를 각각 검사한다. 운영 DB에는 테스트 문서를 쓰지 않는다.

### 게시 전 보완 · I34-F05

- 최초 및 1차 보완 이미지는 [실패 원장](../../ISSUE_34_FAILURE_ANALYSIS.md)에 보존했다. 최종 빌드는 Node 24.24.0 Alpine, npm 11.21.3과 digest 고정 Alpine 3.25를 사용한다. 실행 이미지에는 Node 및 LICENSE, 버전 고정한 musl·libgcc·libstdc++·CA 인증서 묶음과 APK 목록, 제품·고지를 넣었다. 셸과 npm이 없어 UID/GID·권한·11개 파일의 SHA256을 Node로 대조한다. 기빌드 및 pull한 이미지는 같은 검사기의 --run --image 옵션으로 검증한다.
- 검증 지문 `0156eb987d5884b8ac9d4034fa672502492ec43475e7308ad377f1bfe39b00f8`. 기존 lock·합성 fixture·브라우저 환경 유지. 최종 node verify.mjs 1회 10,450ms, Node 8/8, Chromium 5개 폭 및 python3 check-docker.py --run 1회 exit 0. 비루트·읽기 전용·복원·회수·재기동 통과. 두 로그 10,945 bytes를 이 절에 요약했다. 앱·UI 변경 없음.
- npm audit 전체·운영 각각 0건, npm CycloneDX SHA256 `9d60d913bf20ad4b1fd6cc69f3da711ed56f7a151503ebe41b462a8b338fb5a9`. 이미지 CycloneDX SHA256 `959158c07d06717347b4a3081c78eadd767ca4d13c8f0d3637cb7474d0063492`, Grype 일치 0건. 번들 MIT·ISC 고지 SHA256 `4ea86f9d26b67ad75b5c7319b288eb2c5231b89382b23eea94598ee0df7257dc`.
- 제3자 경계 · APK 메타데이터에서 musl(MIT), ca-certificates-bundle(MPL-2.0 AND MIT), libgcc·libstdc++(GCC 패키지의 GPL/LGPL 표기)를 확인했다. [GCC 런타임 예외](https://gcc.gnu.org/onlinedocs/libstdc++/manual/license.html)와 [라이선스 원문](https://gcc.gnu.org/onlinedocs/gcc/Copying.html)을 참조한다. 수정하지 않은 시스템 라이브러리와 제품 고지를 구분한다. Owner 비공개 저장 및 로컬 실행 범위다. 외부 재배포 전 원문 고지·대응 소스 제공 조건을 별도 검토한다.

### 정식 게시 및 로컬 운영 영수증 · 2026-12-20 KST

**GHCR_DIGEST_VERIFIED / DEPLOYED_VERIFIED / OWNER_FINAL** · Owner가 기존 보류 범위를 갱신하고 수동 종료까지 위임했다. AC1~5는 위 인수·보완 결과로 충족했다. [Issue #34](https://github.com/planner77/bm_webeditor/issues/34)에서 최종 상태를 확인한다.

| 검증 | 결과 |
|---|---|
| 원격 소스 | [77e09ca30aeb6b183cec17daeb2437e866f0a123](https://github.com/planner77/bm_webeditor/commit/77e09ca30aeb6b183cec17daeb2437e866f0a123) · 일반 fast-forward 후 clean main에서 OCI version 0.1.0과 해당 revision을 부여했다. 최초 검증본과 릴리스의 실행 파일시스템 레이어는 I34-F05 최종 수정본 기준으로 동일하다. |
| 공급망 | 최종 OCI 이미지 Syft 1.58.0 CycloneDX SHA256 `f50b40888d412bcb3914a20fd58e32f80effe7ba1a28248028b500872a1dd513`. Node 24.24.0과 APK 4개 식별. Grype 0.124.0 DB v6.1.11, 2026-12-20T06:18:31Z 일치 0건. 앱의 번들 의존성은 별도 npm SBOM 및 감사 결과를 적용한다. |
| [비공개 GHCR 버전 1806181446](https://github.com/users/planner77/packages/container/bm_webeditor-solo/1806181446) | `ghcr.io/planner77/bm_webeditor-solo`의 `sha-77e09ca30aeb6b183cec17daeb2437e866f0a123`와 `latest` 모두 `sha256:dc1f6a79497beba31a27bb3d74b2feb0a0e23c8c9550c5b875164876b60dbe63`. 두 참조의 실제 pull 후 linux/amd64 이미지 ID `sha256:1a4d56457ee1bc3369404d3706b9db12fba2ccd20af0241c1e2b85afcac1bc9a` 일치. #32 latest digest 불변. |
| 게시 순서 | 게시 전 OCI 이미지 1회, SHA 게시 후 digest pull 이미지 1회 `python3 check-docker.py --run --image` exit 0. 각 11개 파일 대조, 격리 Compose, 재생성, 온라인 백업·빈 볼륨 복원 및 기존·회수 링크 404 확인. 두 로그 9,003 bytes의 요약이다. 이후 같은 이미지로 latest 게시·pull·대조했다. |
| 운영 | 기존 Solo 인스턴스·볼륨이 없는 로컬 첫 설치로 사전 DB 이관은 N/A. 기존 비교 앱, 운영 설정과 데이터 보존. 전용 프로젝트에 digest 고정, 무작위 소유자 비밀번호와 권한 0600, loopback 8310, UID 1000, 읽기 전용, cap-drop ALL, no-new-privileges, healthy, 재시작 0. Chromium 로그인·편집기·AI 비활성·로그아웃, DB 경로 404, 미인증 401, Origin 거부 403 PASS. 브라우저 오류·외부 요청 0건. |
| 복원·복귀 | 최초 온라인 백업 I34-initial의 SHA256 `5c53d55a35c798263c230867823294fecfa255d33d72d07f34f1dc580bb1b9d1`. 백업 볼륨을 읽기 전용으로 연결하고 네트워크 없는 임시 파일시스템에 복원해 무결성과 링크 0개를 확인했다. 첫 배포에는 이전 Solo digest가 없다. 장애 시 전용 서비스만 정지하고 볼륨을 보존한다. [복구 절차](../../../solo/OPERATIONS.md)에 따라 검증된 동일 이미지와 백업을 새 볼륨에 복원한다. 초기 백업은 이후 작성한 문서를 포함하지 않는다. |

기존 인증만 사용하고 repo admin/push 및 별도 Docker write:packages 권한을 확인했다. 보호·적용 규칙 없음, Actions disabled 및 Run 0을 재조회했다. README와 Solo 운영 문서·실패 원장·회귀 인덱스를 갱신했다. AGENTS와 DESIGN은 제품·권한 정책 변경이 없어 추가 수정 N/A. 외부 HTTPS, 실제 모델·사내 CA·PostgreSQL 이전 및 별도 호스트의 백업 보관은 수행하지 않았다.
