# #59 · BM Solo 0.4.0 정식 릴리스

[GitHub 원본](https://github.com/planner77/bm_webeditor/issues/59) · [AI 통합 및 운영 이력](ISSUE_50.md) · [검증 방법](../../architecture/SOLO_50_AI_VALIDATION.md) · [이전 정식 버전](ISSUE_48.md)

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
- 독립 QA는 기존 gpt-6.3-astra high 검토자 1명에게 3회 위임했다. 게시·버전 및 운영 절차 정적 검토, 정리 및 복구 인계 검토, 지적 사항 수정 후 재검토 PASS. 운영 접근 및 실행은 Manager가 수행했다. 정리 직후까지 로컬 기록 51개, 원문 87097바이트, JSON 요약 14974바이트. 토큰 사용량은 UNKNOWN. AGENTS 실행 정책 변경 없음. #59의 최종 수용과 수동 종료는 별도 단계다.
