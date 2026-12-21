# #59 · BM Solo 0.4.0 정식 릴리스

[GitHub 원본](https://github.com/planner77/bm_webeditor/issues/59) · [AI 통합 및 운영 이력](ISSUE_50.md) · [검증 방법](../../architecture/SOLO_50_AI_VALIDATION.md) · [이전 정식 버전](ISSUE_48.md)

## 2026-12-21 인수 검토

**Owner FINAL · 2026-12-21** · Owner가 [검토본 e977295](https://github.com/planner77/bm_webeditor/commit/e977295e29a08baf678eb413753bec983bd448b8)의 #33, #35~37, #40~49, #59 총 15건에 대해 구현·검증 결과를 최종 수용하고 하위 이슈부터 순차 종료하도록 승인했다. #41은 12월 20일의 수용 범위를 유지한다. #37의 마지막 통합 조건은 미검증 내역과 잔여 위험까지 고려한 이번 결정으로 충족했다.

[Windows 실측 #24](https://github.com/planner77/bm_webeditor/issues/24)와 [FortuneSheet 보안 #26](https://github.com/planner77/bm_webeditor/issues/26), [Univer 라이선스 #27](https://github.com/planner77/bm_webeditor/issues/27), [CKEditor GPL 제공 #28](https://github.com/planner77/bm_webeditor/issues/28)은 미해결 상태를 유지한다. 비교 기준, 분모, 후보 선정과 SDK 게시 조건에는 변경이 없다. [현장 확인 항목](#추가-검증-범위)은 계속 미검증으로 기록한다.

아래 표는 최종 수용 범위를 나타낸다. 종료 시점은 각 GitHub 이슈의 기록을 따른다. 하위 #40~49를 선행 관계에 따라 처리한 뒤 독립 이슈를 정리하고 #37을 마지막에 종료한다. 이후 본문의 과거 승인·보류 상태는 각 작업 당시의 기록이다.

| 이슈 | 인수 조건과 근거 | 최종 판정 |
|---|---|---|
| [#59](https://github.com/planner77/bm_webeditor/issues/59) 0.4.0 정식 릴리스 | [AC1~5 · 5/5](#릴리스-검사-결과) | Owner FINAL |
| [#33](https://github.com/planner77/bm_webeditor/issues/33) 개인 문서함 | [AC1~5 · 5/5](ISSUE_33.md) | Owner FINAL |
| [#35](https://github.com/planner77/bm_webeditor/issues/35) 에이전트 운용 지침 | [정책과 권장표](ISSUE_35.md) | Owner FINAL |
| [#36](https://github.com/planner77/bm_webeditor/issues/36) Codex 프로젝트 설정 | [설정 로드](ISSUE_36.md) | Owner FINAL · 설정 로드 한정 |
| [#37](https://github.com/planner77/bm_webeditor/issues/37) 문서 모델과 편집기 | [구현 12/12 · 통합 3/3](ISSUE_37.md) | Owner FINAL · 통합 수용 |
| [#40](https://github.com/planner77/bm_webeditor/issues/40) 버전별 원본 저장 | [V03 · 4/4](ISSUE_40.md) | Owner FINAL |
| [#41](https://github.com/planner77/bm_webeditor/issues/41) 이전 도구와 복귀 | [V04·V05 · 4/4](ISSUE_41.md) | Owner FINAL · 기존 수용 유지 |
| [#42](https://github.com/planner77/bm_webeditor/issues/42) 편집 엔진 어댑터 | [V06 · 4/4](ISSUE_42.md) | Owner FINAL |
| [#43](https://github.com/planner77/bm_webeditor/issues/43) 서식 편집과 모드 전환 | [V07 · 5/5](ISSUE_43.md) | Owner FINAL |
| [#44](https://github.com/planner77/bm_webeditor/issues/44) 자동 초안과 충돌 | [V08 · 4/4](ISSUE_44.md) | Owner FINAL |
| [#45](https://github.com/planner77/bm_webeditor/issues/45) 버전별 출력과 AI | [V09 · 5/5](ISSUE_45.md) | Owner FINAL |
| [#46](https://github.com/planner77/bm_webeditor/issues/46) 병합 표와 이미지 참조 | [V10 · 4/4](ISSUE_46.md) | Owner FINAL |
| [#47](https://github.com/planner77/bm_webeditor/issues/47) React와 Web Component | [V11 · 5/5](ISSUE_47.md) | Owner FINAL |
| [#48](https://github.com/planner77/bm_webeditor/issues/48) 통합 회귀와 운영 이전 | [V12·V13 · 5/5](ISSUE_48.md) | Owner FINAL |
| [#49](https://github.com/planner77/bm_webeditor/issues/49) 개요와 전체 화면 | [V13 · 4/4](ISSUE_49.md) | Owner FINAL |

### 구현과 운영 근거

- [#37 하위 작업](ISSUE_37.md#의존성과-착수-순서) 12건 중 #38·#39는 종료했다. #40~49의 체크 44개는 저장 4개, 이전 4개, 편집·호스트 31개, 통합 5개다. #48의 성능 수용과 운영 전환 승인은 이슈 전체의 최종 수용과 구분한다.
- [#41 격리 검증](ISSUE_41.md) 후 [#48 실제 이전](ISSUE_48.md#030-운영-전환)에서 기존 원문·이력·관계·링크 차이 0건을 확인했다. 0.1.0의 동결 v0를 보존했다. 0.2.0은 운영에 연결하지 않았다. 0.3.0 전환과 [AI 통합판 적용](ISSUE_50.md#owner-수용과-로컬-전환)을 거쳐 0.4.0에서 기존 v1을 유지했다.
- [정식 Release](https://github.com/planner77/bm_webeditor/releases/tag/v0.4.0)와 주석 태그의 대상 c8b0974를 직접 조회했다. 제품 커밋에서 최초 검토 기준 25e31f6까지 문서 9개만 달라졌다. 패키지와 lock의 0.4.0 및 lock SHA-256이 아래 실행 기록과 일치한다. GHCR 게시·운영 전환과 제품 시험은 당시 기록을 대조했다. 이번에는 재게시, 운영 접속, 제품 시험 재실행을 하지 않았다.

### 추가 검증 범위

| 대상 | 확보한 근거 | 현장에서 확인할 내용 |
|---|---|---|
| #33·#45·#59 | 모의 모델과 미설정 처리 | [모델 연결](../../../solo/OPERATIONS.md#040-모델-연결) 후 비민감 문서로 사내 CA·프록시, 선택 문맥과 응답, 제안 검토 후 저장을 확인한다. 실제 운영 LLM은 배포 당시 미설정이다. |
| #43·#46·#47·#48·#49 | Linux IBus, 합성 표, Windows Chrome·Edge 공유 화면 | [#24 실측 절차](../../../tests/manual/windows-excel.md#48-solo-운영-환경-피드백)에 따라 Excel 양방향과 Windows 한글 IME를 확인한다. 브라우저 공유 화면 검사로 두 항목을 통과 처리하지 않는다. |
| #36 | 프로젝트 설정 로드와 #41의 명시적 QA 호출 | 사용자 PC에서 역할을 자동 선택했을 때의 적용 출처·모델·강도는 [별도 확인](ISSUE_36.md#프로젝트-설정-재검사) 대상이다. |
| #48·#59 | 격리 복원과 동일 장비의 분리 보관 | 별도 장비 재해 복구, 운영 장애 주입, 현장 UAT는 미실행이다. 실사용 문제는 정제해 별도 이슈로 관리한다. |

[실패 및 잔여 항목](../../REGRESSION_INDEX.md#bm-solo-040-릴리스)과 #24~28의 기존 검증·선정 조건을 유지한다. [운영 절차](../../../solo/OPERATIONS.md#전환-후-운영-점검)에 따라 신규 쓰기 후 또는 변경 여부가 불명확할 때 v0를 재가동하지 않는다.

### 최종 수용 기록의 검증 범위

주 이슈 #59, LOW, SINGLE, 단일 작성자, 위임 0건. 기존 인수 자료와 실패 원장을 유지하고 문서·이슈 본문·종료 상태만 갱신한다. 제품, 배포 및 운영 설정 변경이나 제품 시험 재실행은 없다. 저장소 문서 검사, 이슈별 완료 조건과 링크, 원격 Git 트리 및 종료 결과를 대조한다. 실제 모델·추론 강도와 토큰은 계측값 미제공으로 UNKNOWN이다.

Owner는 이 작업에 한해 [기존 직접 확인 기록](#릴리스-검사-결과)을 근거로 관리자 설정 조회 예외를 승인했다. main 보호 여부, 권한, 상속 포함 ruleset 및 Actions 실행 수는 다시 확인한다. 이 예외는 후속 작업에 적용되지 않는다.

문서 22개와 이슈 15건의 변경안을 검사했다. git diff --check와 저장소 checkDocumentation 통과(266 ms, exit 0). 상대 링크 2,098개, 회귀 연결 82개, #5 기록 7개, 제외 경로 4개를 확인했다. 추가로 변경 줄의 절 링크 32개, 이슈 상단 파일 링크 62개, #40~49의 44개 조건 보존과 #37 통합 3/3을 대조했다.

### 최초 인수 검토 이력 · e977295

주 이슈 #59, LOW, execution_mode=SINGLE, Manager 단일 작성, 위임 0건. 동일 기준의 본문·체크리스트·원장 대조로 범위를 한정했다. UI_POLICY_RESULT는 N/A다. REUSE_DECISION과 TEST_LIFECYCLE_REVIEW에 따라 기존 검사 코드와 실행 기록을 보존했다. 153개 파일의 Git blob을 기준 트리와 대조하고 Node 24.24.0에서 저장소의 checkDocumentation으로 문서와 회귀 연결을 점검했다. 기준 문서의 상대 링크는 2,022개였다. I59-F05의 후행 공백을 제거한 뒤 git diff --check와 문서 검사를 통과했다(298 ms, exit 0). 문서 22개 변경 후 상대 링크 2,094개, 회귀 연결 82개, #5 기록 7개와 제외 경로 4개를 확인했다. 제품·설정·테스트·배포 변경은 없다. 실행 모델 세부 정보와 토큰 실측치는 미제공으로 UNKNOWN이다. 원격 확인 결과는 [#59](https://github.com/planner77/bm_webeditor/issues/59)에서 관리한다.

## 승인과 범위

2026-12-21 KST · 기준 b61548d0c8ee5e598ab99f67b7f94c72abe9341e. Owner가 #50~58을 포함한 0.4.0 버저닝, 비공개 GHCR 게시와 latest 변경, v0.4.0 Git 태그 및 정식 GitHub Release, 문서, 로컬 운영 배포 및 검증, 불필요한 워크트리와 임시 브랜치 정리를 승인했다. 기존 0.3.0과 SHA 태그, 운영 데이터·설정·백업·복귀 증거와 미병합 작업은 보존한다. 정식 이미지의 실행 코드는 전환 전 2945d6a와 같고 화면 버전 표기만 달라진다. 사용자 수용은 사용 중 발생한 문제를 별도 이슈로 처리한다. 비교 기준이나 후보에는 영향이 없다.

HIGH · LOCAL_ONLY · Manager GPT-6(세부 모델·강도 미제공)가 SINGLE로 분석한 뒤 §5.1에 따라 운영 데이터 보존과 게시 무결성을 독립 검토하기 위해 MULTI로 전환한다. 코드·문서 작성 및 운영은 Manager 단독, QA는 공개 소스와 정제된 절차만 읽는다. UI_POLICY_RESULT · 기존 로그인 화면의 위치와 스타일을 유지하고 버전 표기만 v0.4.0으로 갱신한다. Chromium에서 배포 전후 표시와 로그인 동작을 확인한다.

## AC와 검사 계획

1. 패키지와 lock의 루트 버전만 변경한다. REUSE_DECISION · TEST_LIFECYCLE_REVIEW · #48·#50의 Solo 검증기, 모의 모델, 격리 Docker·Windows 회귀, 공급망 및 SBOM 검사를 재사용한다. linux/amd64 OCI 버전과 revision, 단일 이미지 ID를 확인한다.
2. 원격 권한·보호·ruleset·Actions를 확인하고 검증한 제품 커밋을 fast-forward로 반영한다. SHA 게시와 digest pull 후 격리 검사를 반복한다. 기존 태그 충돌이 없고 0.3.0의 digest가 보존되는지 확인한 뒤 0.4.0과 latest를 같은 manifest에 연결한다.
3. 동일한 제품 커밋에 Git 태그와 정식 Release를 등록한다. 사용·운영 안내, 실패 이력과 실제 실행 증거를 동기화한다.
4. 로컬 기존 v1의 온라인 백업·복호화·격리 복원과 호환성을 검증한다. 중지 후 동결 보관본을 대조하고 동일 볼륨에 고정 digest로 전환한다. 인증·정적 파일·준비 상태·데이터·브라우저·복귀 가능성을 확인한다.
5. 워크트리의 커밋·수정·ignored 자료·복귀 참조를 조사하고 증거를 독립 보관한 후 병합된 임시 작업만 정리한다. 이슈 종료는 별도 수용 단계로 둔다.

## 릴리스 검사 결과

제품 [c8b09748e90f0014dea2df045eee82d583d75a93](https://github.com/planner77/bm_webeditor/commit/c8b09748e90f0014dea2df045eee82d583d75a93) · [v0.4.0](https://github.com/planner77/bm_webeditor/releases/tag/v0.4.0) · [GHCR 패키지](https://github.com/users/planner77/packages/container/bm_webeditor-solo/1810834704) · [실패 및 수정](../../ISSUE_59_FAILURE_ANALYSIS.md)

WSL2 Linux x64, Node 24.22.3, npm 11.19.1, Python 3.12.11, Chromium 153, Docker 29.8. 제품 지문 a980a723f7d5c5032dd4861b9f198bff96b09e731255464a2303e25c4197de0a, lock SHA-256 9e571cf1509d58a69665a2dd494be547e92de96e7d0973811e7303ec77a14f95. #50의 2945d6a 대비 의존성 및 실행 소스 동일. 번들은 기존 버전 표기 한 바이트만 변경됐다. 비교 FULL은 공통 경로와 후보 변경이 없어 해당하지 않는다.

### AC1 · 제품과 배포 후보

| 검사 | 결과 | exit | ms |
|---|---|---:|---:|
| solo에서 node verify.mjs --check-schema --v12 --windows | Node 180건, Python 이전 20건, Chromium·격리 Docker·Windows Chrome 159 및 Edge 159 공유 화면 4건 통과 | 0 | 549602 |
| Xvfb, IBus Hangul · 편집기 및 두 호스트 | 한글 조합, 저장, 전환 및 셀 편집 통과 | 0 | 10224 + 8811 |
| docker build · linux/amd64, OCI 버전 0.4.0 | 비루트 1000:1000, revision 일치 | 0 | 15131 |
| python3 check-docker.py --run --image · 정식 ID | 런타임 22개, 오프라인·용량 부족·재생성·복원·회수·모델 복귀 통과 | 0 | 96405 |
| 의존성 미포함 오프라인 압축본 | 격리 실행 5개 경로 확인 | 0 | 344 |
| npm audit 전체 및 운영, SBOM·고지 | 124개 중 MIT 123, ISC 1, 운영 고지 123개, 일치 취약점 0 | 0 | 1858 |
| Syft 1.58.0 · Grype 0.124.0 | Node 24.24.0, Alpine 3.25.1, APK 4개, 파일 6개, DB 2026-12-20, 일치 취약점 0 | 0 | 31683 |

npm CycloneDX SHA-256 7684773508ac67db5789c224edce595de272d0d440d515e548ab271fca3745cb. 이미지 CycloneDX SHA-256 845fecda7dd03979d278a1e6b9fbe7a77b04fb6683afb59dbecaf5a77484d795. 원본은 로컬 비공개 보관.

V12 고정 대조군과 같은 fixture에서 6그룹 각각 예열 3회와 본 측정 30회, 총 198회. 원표본의 지표 18개 및 변화율 6개 검산 통과. 아래 표는 p95 밀리초로, 두 수치는 V12의 v0와 후보 순이다. 직전 AI 통합판은 별도로 빌드 파일만 대조했다.

| 문서 | 표시 | 입력 | 저장 |
|---|---:|---:|---:|
| M1 | 334.8 → 283.3 | 29.6 → 32.0 | 144.0 → 122.2 |
| S1 | 436.0 → 403.7 | 30.9 → 29.5 | 165.1 → 170.2 |
| 서식 후보 | 425.9 | 25.8 | 174.7 |

공통 p95 증가 10% 초과 0/6. 입력 50 ms 초과는 각 그룹 0/30. M1 입력은 8.11%, S1 저장은 3.09% 늘었다. 서식 변환 p95 140.8 ms, 표 붙여넣기 55.9 ms. 100회 해제 후 힙 변화 p95 35280바이트.

### AC2·3 · MAIN_PUSHED 및 GHCR_DIGEST_VERIFIED

- planner77 admin·push, main 보호 없음, 적용 규칙 및 상속 ruleset 0건, Actions 비활성·실행 0건 확인. 제품 커밋 일반 fast-forward 2180 ms, 원격 SHA와 3개 파일 일치 2663 ms. 주석이 있는 Git 태그 v0.4.0의 대상과 OCI revision은 c8b0974다. GitHub Release 490788306의 정식 게시와 본문, 최신 릴리스 지정 여부를 API로 확인했다. 태그 push 1947 ms, 등록 1319 ms, 검증 3070 ms. 모두 exit 0.
- 고정 digest `sha256:b70b1285d3d9f5fcc4f44877dadc5c5cd1a9ad20763f3ecbcd1d72bc711421be`, 이미지 ID `sha256:dd821270549c9d54ca77738411c945f7ee15ac72baa257d524a6359fdbeb0316`. SHA 게시 7767 ms, digest pull 1385 ms, 승인 범위 및 세션 종료를 검증하는 네트워크 차단 모의 모델 3회 호출 910 ms, 동일 digest의 Docker 격리 재검사 89060 ms. 모두 exit 0.
- 0.4.0 게시 및 pull 3064·1383 ms, latest 변경 및 pull 2691·1317 ms. 모두 exit 0. 세 태그의 manifest와 로컬 이미지 ID가 일치했다. 0.3.0과 직전 AI 통합 SHA는 그대로 유지했다. 태그는 제품 커밋에 고정하고 게시 후의 문서와 결과는 main에 별도 반영했다.

### AC4 · DEPLOYED_VERIFIED

WSL2의 기존 프로젝트에 대해 Python 3.12.3으로 사전 실사 및 복원 검증 7003 ms, 전환 명령 24196 ms, Chromium 153 및 컨테이너 상태 1840 ms, 인계서에 따른 복구 재검사 2552 ms. 모두 exit 0. 정지 요청부터 healthy 및 인증 확인까지 12134 ms.

- 온라인·동결·직후 사본을 각 두 위치에 암호화하고 양쪽 사본의 복호화 결과를 대조했다. 이전 운영 이미지 2945d6a와 0.4.0의 격리 일반 복제 및 공유 폐기 복원을 검사했다. 동일 장비의 두 보관 위치는 기기 전체 손실에 대비한 외부 백업과 구분한다.
- 기존 Compose의 주소·보안 설정·볼륨·환경을 대조하고 고정 digest로 재생성했다. DB 세대 변경 없음. 동결본 대비 전환 직후 스키마·전체 행과 열 차이 0건. 시험 쓰기·모델 호출 0건. 운영 .env는 변경하지 않았고 LLM은 미설정이다.
- 준비 응답과 정적 파일 4종, 로그인 전·로그아웃 후 차단, 인증된 상태, 로그인 화면 v0.4.0, 단독 writer, 재시작 0건을 확인했다. 직전 보관본과 구판 제어 파일 지문은 전환 및 정리 후 일치했다. 0.3.0은 기존 복귀 증거를 보존했다. 운영에서 장애 주입 및 이전 이미지 재기동은 수행하지 않았다.

### AC5 · 보관 및 정리

- 병합된 임시 로컬 브랜치 6개를 Git bundle에 보관하고 검증했다. 이전 검증 워크트리 4개와 이번 릴리스용 1개의 추적 및 ignored 파일을 비공개 압축 보관하고 지문, 전체 경로, 내용을 삭제 직전에 대조했다. 복귀 절차가 참조하는 빌드 파일은 원래 위치에도 보존했다.
- 준비 13540 ms, 정리 11685 ms, 모두 exit 0. git worktree remove와 git branch -d를 사용했다. main과 미병합 커밋 2개가 있는 #27 작업은 유지했다. 원격 브랜치, 데이터 볼륨, 구판 이미지와 운영 보관본은 삭제하지 않았다.
- 독립 QA는 기존 gpt-6.3-astra high 검토자 1명에게 3회 위임했다. 게시·버전 및 운영 절차 정적 검토, 정리 및 복구 인계 검토, 지적 사항 수정 후 재검토 PASS. 운영 접근 및 실행은 Manager가 수행했다. 정리 직후까지 로컬 기록 51개, 원문 87097바이트, JSON 요약 14974바이트. 토큰 사용량은 UNKNOWN. AGENTS 실행 정책 변경 없음. 릴리스 당시 보류했던 최종 수용은 [상단 결정](#2026-12-21-인수-검토)을 따른다.
