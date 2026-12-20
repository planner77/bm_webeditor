# #38 · 공통 JSON v1 스키마와 독립 검증 자료 확정

[GitHub 원본](https://github.com/planner77/bm_webeditor/issues/38) · [상위 계획과 공통 실행 조건](ISSUE_37.md) · [설계](../../architecture/ADR-0037-document-model.md) · [이전 절차](../../architecture/SOLO_37_MIGRATION.md)

**GHCR_DIGEST_VERIFIED · DEPLOYED_VERIFIED · OWNER_FINAL** · HIGH · 2026-12-20 · main 55353d7e009b536882eceaeaebe605011bf66b97 · 선행 없음. [계약과 오류 코드](../../architecture/SOLO_38_MODEL.md) · [실패 원장](../../ISSUE_38_FAILURE_ANALYSIS.md)

엔진·React·DB에 의존하지 않는 문서 계약과 실행 가능한 JSON Schema, 의미 검증기, 수작업 기대값을 작성한다. #17의 표와 문서 버전은 구분한다.

## 실행 범위

- 담당은 Solo 단일 작성자다. 구현 범위는 `solo/document/model, schema, tests/model`이다. 공통 파일 변경은 선행 결과를 병합한 뒤 한 명만 수행한다.
- REUSE_DECISION · #17 표 좌표 계약, #20 JSON 결과와 Solo의 기존 필드 한도.
- UI_POLICY_RESULT · 직접 화면 변경 없음. API 변화는 후속 소비자 검증에 연결한다.
- TEST_LIFECYCLE_REVIEW · 기존 회귀를 유지하고 [V01](../../architecture/SOLO_37_VALIDATION.md#v01)를 검증 목록에 등록한다. 스키마·예제 묶음·독립 기대값·오류 코드 표를 남긴다.

## 인계 당시 후보 자체 검사 결과

아래 표시는 후보의 부분 검증 결과다. 전체 제품 검증과 Owner 수용은 열려 있다.

- [x] 서식 원본 형식 `bm.document`와 교환 파일 `*.bmdoc.json`의 식별자·스키마 버전·메타데이터 및 자산 참조 한계를 고정한다.
- [x] 블록 ID·마크·스타일·표 점유 격자·자산 참조와 포맷 버전을 검증한다.
- [x] 알 수 없는 필드와 스키마, 중복 ID, 잘못된 병합, 외부 실행 속성, 한도 초과를 조용히 제거하지 않는다.
- [x] 정규 직렬화 재실행 결과가 같고 입력 객체가 바뀌지 않는다. 다른 엔진에 대한 import 0건을 확인한다.
- [x] 검사·실패·재검사·미실행 및 사용자 안내를 실제 결과로 갱신한다.

## 작업과 인계

- workflow_mode=CHATGPT_HANDOFF. Owner의 다음 단계 진행 및 필요 시 Codex 인계 요청에 따라 `handoff/issue-38`에 후보만 보관한다. 정확한 SHA와 대조 결과는 [#38](https://github.com/planner77/bm_webeditor/issues/38)에 남긴다. 기존 Owner 설정 확인과 [#34 기록](ISSUE_34.md), #37과 동일한 원격 설정 확인 범위를 적용한다.
- execution_mode=SINGLE로 요구사항과 선행 자료를 분석하고 작성했다. HIGH 공통 입력 계약의 경계값·재직렬화 독립 검토에만 MULTI로 전환해 읽기 전용 QA 1회, 작성자 1명으로 제한했다. 희소 배열, 파일 포장 시 한도, 이미지 참조를 보강했다. 파일 편집 중복 0. 모델·effort는 기본 상속, 정확한 모델·effort와 토큰은 계측 미제공으로 UNKNOWN이다.
- REUSE_DECISION · #17 좌상단·고정 리비전 의미와 Solo의 문자열·요청 한도, ADR 예제, 기존 Solo registry를 재사용한다. 엔진별 데이터를 정식 저장 형식으로 채택하지 않는다. 제품과 비교 후보에 새 패키지, 실행 의존성, lock 변경이 없다. Python jsonschema는 외부 검증 도구로만 사용했다.
- TEST_LIFECYCLE_REVIEW · 기존 검사 삭제 0. [Solo 실행 목록](../../../solo/verify.mjs)에 V01과 독립 검사를 등록하고 모델·스키마·fixture 하위 경로를 지문에 포함했다. #33·#34 실패 이력에 따라 저장·공유·AI·준비 상태·오프라인 빌드·브라우저·Docker를 구분한다. 제품 런타임, Docker 허용 목록, 비교 후보 계약과 평가 분모는 변경하지 않았다. 비교 앱 전체 Runner, 실제 Excel·IME 및 운영 데이터 전환은 범위 밖이다.
- UI_POLICY_RESULT=N/A. 화면, 제품 조작, 운영·권한 정책이 그대로여서 DESIGN과 AGENTS 변경도 N/A. README 두 곳과 설계·검증·회귀 문서를 갱신했다. #39 변환, #40 저장, #41 이전, #49 전체 화면·개요 구현은 시작하지 않았다.

## 인계 당시 실행 증거

Linux x64, Node 24.24.0, npm 11.21.3, Python 3.12.16, jsonschema 4.26.0. 원격 경로별 blob을 대조한 작업 사본에서 실행했다. 기존 결과 재사용 없이 대상 코드를 검사했다. Solo 입력 SHA-256 `71f4aac342ffc3624f4e44556adf91bbff26f2d8fb381a8ab29621fdad8f712e`, lock `859265de574b1e3cabeb68a84a862b5eb0d3f11dfb055094ff78a2dca0f2ee56`, 스키마 `c41919326f3562a47ebe7bfdf67a36a098a1ad358ca0e657292932a926fb6173`. 자료 묶음·최초 실패·재검사는 원장을 따른다.

| 범위 | 결과 |
| --- | --- |
| Node V01 | 전체 3회(35/38 → 38/38 → 38/38), 직접 재검사 1회 5/5. 최종 777ms. 미정의 속성·잘못된 참조 수용 0건. 모델 외부 의존 import 0건. |
| 경계값 | 깊이 32, 노드 100,000, 표 면적 50,000과 초과 검사 518ms. 이 지점까지 테스트 프로세스 최대 RSS 114,888 KiB로, 모듈 단독 메모리나 운영 용량 측정치는 아니다. 본문·바이트 경계 101ms. 제안 상한 유지. |
| Draft 2020-12 | 통합 최초 1회 실패 뒤 직접 1회 및 통합 1회 통과. 스키마 유효, 정상 3건 수용, 비정상 28건 거부. Node와 중복되는 입력이다. |
| 제품 전체 | `node verify.mjs --check-schema` 두 번째 실행 2.456초, exit 1 ENOTCACHED. 기존 검사 중 별도 6건 통과. 빌드가 필요한 2건과 브라우저는 미완료. 최종 통합·분리 실행 로그 합계 4,657바이트를 요약 1,029바이트로 집계했다. |
| Docker | 정적 1회 통과. 실기동 1회 차단. 이미지 빌드·운영 반영 없음. |

## 인계 당시 남은 조건

로컬 Codex가 단일 작성자를 승계한다. 후보와 최신 main의 조상 관계를 검증하고 [검증 명령](../../architecture/SOLO_38_MODEL.md#재현)을 새로 실행한다. [원장](../../ISSUE_38_FAILURE_ANALYSIS.md)에 이력과 미실행 해소 근거를 추가하고 이슈에 실제 결과를 남긴다. 모든 필수 검사와 권한·설정 확인 전 main 반영은 차단한다. NOT PUBLISHED / NOT DEPLOYED / OPEN. 별도 승인 없이 이슈 종료·배포·후속 구현은 진행하지 않는다.

## 로컬 인수 계획 · 2026-12-20

- [인계 지시](https://github.com/planner77/bm_webeditor/issues/38#issuecomment-7884663709)에 따라 후보 `7615e086f32db1bc6981d4533c4b221cc96db87f`와 단일 부모인 최신 main을 대조하고 분리된 깨끗한 worktree에서 기존 커밋을 승계했다. 기존 인증으로 planner77 admin/push, ruleset·main 보호 없음, Actions 비활성 및 실행 0건을 API로 확인했다.
- workflow_mode=CHATGPT_HANDOFF 수신, 로컬 작성자 1명. SINGLE로 분석하고 HIGH 공통 입력의 링크 판정 변경에 한해 독립 읽기 검토 1명으로 MULTI 전환. 실행·수정·최종 판정은 관리자가 담당한다.
- REUSE_DECISION / TEST_LIFECYCLE_REVIEW · #33·#34 원장과 #37 V01을 대조했다. 기존 R1·오류 표·Python 대조기를 확장하고 기존 8건과 브라우저·Docker 검사를 유지한다. lock과 런타임은 변경하지 않는다.
- AC2~4 링크 오류 재현 및 직접 재검사 후 AC1~5 전체 Solo 검사, 격리 Docker 실기동, 문서 및 회귀 매핑, 원격 설정 재확인 순으로 진행한다. Owner가 승인한 종료점은 조건 충족 시 일반 fast-forward와 #38 기록까지다.

## 로컬 검증 결과

수정 커밋 `9959d29365287a42db969cad2a5754b7fe067cf3`에서 실행했다. 후속 문서 변경은 실행 입력에서 제외된다. [원장](../../ISSUE_38_FAILURE_ANALYSIS.md)에 환경 준비, 실패, 직접 재검사와 최초 후보 결과를 보존했다.

| AC | 확인 결과 |
| --- | --- |
| 1 | `bm.document` 및 `bm.file` v1의 독립 예제와 메타데이터·자산 한도 확인. Draft 2020-12 스키마 유효, 정상 3건 수용 및 오류 30건 거부. V01과 공유한 입력이다. |
| 2~3 | ID·마크·병합·참조·금지 속성·깊이·노드·표 면적·본문·바이트 검사 통과. 링크의 U+0085와 U+FEFF 거부를 두 구현에서 일치시켰다. 빈 사용자 정보는 URL 파싱 전에 거부한다. |
| 4 | 예제 3개와 링크의 재직렬화 및 입력 불변성 통과. 외부 엔진 import 0건. 독립 읽기 검토 1회에서 합성 링크 96건(문자 86, 사용자 정보 5, 정상 5)을 대조했고 추가 결함은 발견되지 않았다. |
| 5 | `solo/`에서 `node verify.mjs --check-schema` exit 0, 16.748초(내부 16.696초). V01 41/41(621ms), 독립 스키마 대조, npm 오프라인 설치 106개(MIT 105, ISC 1) 및 의존성 트리, 빌드, 기존 8/8(2,543ms), Chromium 390·768·1024·1440·1920px 작성·공유·모의 AI·복원·검색·휴지통, Docker 정적 검사 통과. Node skip·취소 0건. |
| 격리 Docker | `python3 check-docker.py --run` exit 0, 40.232초. 빌드 레이어 캐시 사용. 로컬 이미지 ID `sha256:ed6f588fab4379164c3564b18060abb7fdfa19074132ff946299280dade75a0a`, 로컬 런타임 11개 파일과 일치. 격리 Compose에서 새 컨테이너 4회 healthy, 각 재시작 0, 비루트·읽기 전용·볼륨 권한, 공유본 유지, 백업과 새 볼륨 복원, 이력·링크 폐기·재발급·회수·재저장 통과. |

### 재현 지문

- Linux x86_64, Node 24.22.3, npm 11.19.1, Python 3.12.11, jsonschema 4.26.0, PyYAML 6.0.5, Playwright 1.66.1, Chrome for Testing 153.0.8010.12(CHROMIUM 지정), Docker Engine 29.8.0 / Compose 5.5.1. 환경 버전 목록 SHA-256 `8cfbfda293ca60dc0d66f6bcc3adf24d25e6a03652ff653337231cc4fb7ed776`.
- Solo 입력 SHA-256 `ed36ee16572e4205b4aff195e5316c48847a2b3f6dd171ce1ad650269df54354`, lock `859265de574b1e3cabeb68a84a862b5eb0d3f11dfb055094ff78a2dca0f2ee56`, 스키마 `dbd087d56438c79724f9c7a3572f4351ab1902bf56cbc990849c2b503745134e`.
- 원장 방식 모델 묶음 `b08ed118dde66990be646ea3105b40baa62b705680bd3eb1e66aca2d6228c535`. 같은 방식으로 tests/model 아래 JSON 4개만 계산한 SHA-256 `d8699633513923b5dc68e1f51995656b357921560af58c96dd0884397cba719a`. 로컬 dist/app.js `e1d036e835e542adffe7c79a829b1d90e001f3a2a46e7a8f73e6500d6ed7e054`.
- 로컬 통합 실행 2회(후보 1회 실패, 수정본 1회 통과), Docker 실기동 1회. 이전 PASS 재사용 0건. 최종 두 명령 원문 11,826바이트, 비공개 JSON 요약 1,640바이트. 관리자 Codex 1명, 독립 검토 위임 1회(기본 모델 상속), 중복 편집 0건. 세부 모델·effort·토큰 계측은 UNKNOWN.
- UI_POLICY_RESULT=N/A. UI와 운영 절차, 비교 앱 및 기준 변경이 없어 DESIGN·AGENTS 변경과 루트 비교 Runner 실행은 N/A다. 실제 Windows Excel·IME, 외부 모델, 운영 이전 및 V02 이후는 NOT TESTED로 범위 밖이다. 당시 상태는 NOT PUBLISHED / NOT DEPLOYED / OPEN이었다. 최종 main SHA와 원격 대조 결과는 [#38](https://github.com/planner77/bm_webeditor/issues/38)에 기록한다.
- 문서 동기화 검사에서 checkDocumentation 상대 링크 1,210개, 기존 회귀 매핑 82개, #5 이력 7개, 비공개 경로 4개를 확인했다. 별도로 #38 원장 ID 7개의 인덱스 일치와 기존 원장 보존, 기반 main 대비 후보와 같은 18개 경로, `git diff --check`를 확인했다.

## 정식 게시와 로컬 운영 · 2026-12-20 KST

Owner가 앞선 보류를 해제하고 비공개 GHCR 게시와 latest 이동, 로컬 운영 배포, 문서 반영과 수동 종료를 명시적으로 위임했다. AC1~5는 위 검증 결과로 충족했다. 후속 작업은 HIGH, LOCAL_ONLY / SINGLE로 진행했다. 추가 위임 0건, 세부 effort·토큰 UNKNOWN. 상태와 종료 시각은 [#38](https://github.com/planner77/bm_webeditor/issues/38)을 따른다.

- REUSE_DECISION · [#34 절차와 시스템 라이브러리 검토](ISSUE_34.md)를 재사용했다. linux/amd64 0.1.0, Docker 입력·실행 레이어와 고지 파일이 이전 버전과 같다. OCI revision은 [검증한 clean main](https://github.com/planner77/bm_webeditor/commit/e0376891691ee0deb384a4c84b0d2fc1ffc34b50)이다. 문서 모델은 번들·이미지 외부의 독립 모듈로 유지했다. 새 SemVer 태그와 외부 재배포는 제외했다.
- TEST_LIFECYCLE_REVIEW · 같은 환경·Solo 입력으로 `node verify.mjs --check-schema` 재실행 exit 0, 16.078초. V01 41/41, 표준 스키마 정상 3건·오류 30건, 설치·빌드·기존 8/8·브라우저 5개 폭·정적 검사 통과. `python3 check-docker.py --run --image` 게시 전 34.364초 및 digest pull 후 34.469초 모두 exit 0. 각각 11개 파일 일치, 4회 healthy, 재생성·공유·복원·회수·재저장 통과. 세 실행 원문 13,619바이트, 비공개 요약 2,556바이트.
- npm audit 전체·운영 각각 0건, npm CycloneDX SHA-256 `7f3441779043493dbe6727e95e2dc7ce2c64ec632f1af79198fe298b72d51aef`. Syft 1.58.0 이미지 CycloneDX SHA-256 `057fcb3305f2329e570c79ae94bee623574513994526e4fc8408e95f4eb508e8`. Node 24.24.0 및 APK 4개, Grype 0.124.0 DB v6.1.11(2026-12-20T06:18:31Z) 일치 0건.
- [GHCR 버전 1806431511](https://github.com/users/planner77/packages/container/bm_webeditor-solo/1806431511) · `ghcr.io/planner77/bm_webeditor-solo`의 신규 `sha-e0376891691ee0deb384a4c84b0d2fc1ffc34b50` 게시 후 digest pull과 실기동을 마친 뒤에만 `latest`를 이동했다. 두 참조 모두 `sha256:ee4d4ddf29c8f141e86ba74a5521e0fcb2f6b2abb329f1d1c04afa8dc5576191`. latest도 다시 pull해 이미지 ID `sha256:8eb992698f11ff7cfad92ab25a875fece9462f49f5b8ea22cb79e24f6e49c4c7` 일치. 기존 #34 SHA 태그와 비교 앱 latest 불변.
- 기존 설정과 운영 온라인 백업을 보존했다. 새 이미지와 이전 이미지 각각 읽기 전용 백업에서 네트워크 없는 임시 파일시스템으로 복원해 무결성·문서와 모든 버전 일치·복원본 링크 0건을 확인했다(2.360초). 롤백용 #34 digest는 `sha256:dc1f6a79497beba31a27bb3d74b2feb0a0e23c8c9550c5b875164876b60dbe63`이다. 장애 시 쓰기를 중지하고 [복구 절차](../../../solo/OPERATIONS.md)에 따라 새 쓰기와 링크 정책을 대조한다.
- 로컬 Compose에서 SOLO_IMAGE만 digest로 교체했다. 운영 전후 기존 루프백 포트·계정·볼륨 유지, healthy·재시작 0·UID 1000·읽기 전용·권한 제한, 준비 상태, DB 경로 404·미인증 401·Origin 403, Chromium 로그인·AI 비활성·로그아웃, 외부 요청·페이지 오류 0건 확인. 교체와 사후 검사 12.482초, DB 무결성 및 배포 전후 문서·버전·공유 링크 양방향 차이 0건. 운영 DB에 합성 자료를 작성하지 않았다. 별도 호스트 백업과 외부 서비스 연동은 미실행이다.
