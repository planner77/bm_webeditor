# #50 · BM Solo AI 실행 계획

[GitHub Epic](https://github.com/planner77/bm_webeditor/issues/50) · [설계](../../architecture/ADR-0050-solo-ai.md) · [검증](../../architecture/SOLO_50_AI_VALIDATION.md)

작성자가 사내 모델을 골라 문서 일부를 검토하고, 이번 요청에 허용한 자료에서만 관련 근거를 찾고, 검토한 변경만 초안에 반영할 수 있게 한다. 독립 사이트에서 검증한 계약을 호스트에도 재사용한다.

## 출발점과 경계

#33·#34의 사내 모델과 요청별 선택 문맥, #37·#38·#39·#40의 원본/버전, #43~#47·#49의 편집·공유·호스트·개요, #48의 0.3.0 운영 기준을 잇는다. 기존 이슈의 완료 판정과 독립적이다. 비교 트랙 #24·#26~28과 평가 기준은 유지한다.

- 미설정 시 편집·저장·복구 가능. 기존 단일 모델과 도구 미지원 경로를 유지한다.
- 서버가 모델·도구·권한·분량을 통제한다. 모델에는 DB 계정, 임의 SQL, 임의 URL, 자동 쓰기 권한을 주지 않는다.
- 사용자가 선택한 문맥만 추가한다. 본문·도구 결과는 신뢰하지 않는 자료다. 원문, 공유 키, 인증값, 운영 환경은 공개하지 않는다.
- P0는 AI의 읽기와 제안까지다. 구조 변경은 P1의 검토·적용 단계에서만 다룬다. 임베딩·MCP는 별도 승인된 호스트와 모델에서 검증한다.

**2026-12-21 · [OWNER_FINAL 및 로컬 배포 결과](#owner-수용과-로컬-전환)**  |  [구현 승인과 결과](#p0-구현-승인--2026-12-21) · [통합 검증](../../architecture/SOLO_50_AI_VALIDATION.md#p0-실행-결과)

## 최초 계획 기록

**2026-12-21 · PLAN · OPEN**  |  BM Solo 0.3.0 · 기준 main `3265b753e064d6e82cc05a97610964b40d1d4eb8`

Owner가 8개 구현 단위의 로드맵과 1~4번 우선 상세 설계·검증 계획을 승인했다. 이번 변경은 이슈·문서까지다. 세부 기본값과 한도는 구현 시 검증할 설계안이다. 코드 구현, 실서버 호출, DB 변경, 패키지 게시, 배포, 기존 이슈 변경 및 종료는 포함하지 않는다.

| Issue | 우선 | 구현 단위 | 선행 | 검증 |
|---|---|---|---|---|
| [#51](ISSUE_51.md) | P0 | Docker 환경 설정 확장과 복수 LLM 관리 | 없음 | AI01-01~04 |
| [#52](ISSUE_52.md) | P0 | AI용 문서 스키마와 문맥 전달 계약 | #51 | AI02-01~04 |
| [#53](ISSUE_53.md) | P0 | 읽기 전용 문서 조회 API와 Tool Calling | #51 · #52 | AI03-01~04 |
| [#54](ISSUE_54.md) | P0 | 토큰 예산 관리와 선택 영역 중심 문맥 최적화 | #51 · #52 · #53 | AI04-01~04 |
| [#55](ISSUE_55.md) | P1 | 구조화된 문서 편집 제안과 변경점 미리보기 | #52 · #54 | AC1~4 · 합성 검증 |
| [#56](ISSUE_56.md) | P1 | 문서 검색·버전 비교와 답변 출처 표시 | #53 · #54 | AC1~4 · 합성 검증 |
| [#57](ISSUE_57.md) | P2 | RAG 및 멀티모달 검색 확장 | #56 | AC1~4 · 합성 검증 |
| [#58](ISSUE_58.md) | P2 | 외부 시스템 재사용과 MCP 연동 | #53 · #54 · #56 | AC1~4 · 합성 검증 |

## 단계별 완료 조건

- P0는 네 단위의 16개 검사 그룹과 통합 시나리오를 통과하고, 미지원 모델의 기본 제안과 기존 데이터 보존을 확인한다.
- P1은 구조화 제안의 선택 적용·충돌 거부, 출처와 저장 버전의 일치를 검증한다.
- P2는 검색 평가와 외부 호스트 간 격리, 회수·비활성 복귀를 입증한다.
- 각 단위는 검증 결과·원장·운영 안내를 동기화하고 남은 미검증과 승인 범위를 명시한다. 구현·게시·배포·종료는 별도 판단한다.

담당은 Solo 단일 작성자다. REUSE_DECISION · #34와 #37의 코드·데이터 계약을 따른다. UI_POLICY_RESULT · UX-01~09와 각 단위의 화면 계획을 적용한다. TEST_LIFECYCLE_REVIEW · 기존 회귀를 유지하고 통합 검증을 추가한다.

## 실행 기록과 승인 범위

- workflow_mode=LOCAL_ONLY · execution_mode=SINGLE. 정형 등록과 결합된 계획 문서의 단일 작성자 1명, 위임 0건. 제품 구현 위험 HIGH이며 구현 시 별도 독립 QA를 적용한다. 계획 단계의 제품 테스트·모델·토큰·경과 실측은 NOT TESTED 또는 UNKNOWN(미구현)이다.
- 현재 단계는 PLAN / DOCUMENTATION_SYNC 대상이다. 구현 시 최신 SHA·승인 범위와 선행 증거부터 확인한다. 새 의존성은 OSS·라이선스·고지·오프라인 검토 후 도입한다. 문서 전용 변경에 제품 빌드·GHCR·운영 배포는 N/A다.
- 검증과 운영을 구분한다. 미검증을 성공으로 기록하지 않는다. 기존 #24·#26~28과 평가 기준 유지, 자동 게시·배포·종료 없음.

## 2026-12-21 · 계획 문서 검증 기록

- #50과 #51~58 등록 후 9건의 번호·제목·본문·OPEN 상태를 재조회했다. 구현 이슈의 인수 조건 32개, P0 직접 검사 16개 그룹과 통합 시나리오 4건을 계획했다. 제품 실행 결과는 아직 없다.
- 기준 main 3265b753e064d6e82cc05a97610964b40d1d4eb8에서 Markdown 17개만 대상으로 했다. 초안의 상대 경로 오류를 수정했다. 등록 단계에서 git diff --check와 checkDocumentation을 재실행해 상대 링크 1,854개·회귀 연결 82개·#5 이력 7개·제외 경로 4개를 확인했다. 검사 함수 1회 45.976 ms, 종료 0. 이슈와 문서의 인수 조건, JSON 예시와 프로필 참조도 대조했다.
- 연결 도구의 Actions 전역 설정 조회 제한에 대해 Owner가 #48의 최신 로컬 비활성 확인 기록을 이번 이슈 및 문서 반영에 사용하도록 승인했다. main 비보호, ruleset 0건, Actions 실행 0건, admin/push 권한을 확인했다. 일반 fast-forward만 사용한다. 최종 원격 대조 결과는 Epic에 남긴다.

## P0 구현 승인 · 2026-12-21

Owner가 #51 → #52 → #53 → #54 순차 구현, 직접 검사와 통합 검증, 문서·Issue 갱신 및 조건부 일반 fast-forward를 승인했다. 기준 main 0bc7b4977eea3be2d1b57c4716cabe40b30afd64. 앞의 PLAN은 등록 당시 기록이다. HIGH, LOCAL_ONLY, SINGLE 분석 후 MULTI. 공통 계약·Solo 통합·검증은 Manager, 별도 Compose 합성 CA/복귀 검사는 gpt-6.2-sol medium이 담당한다. 운영·게시·종료·P1 이후는 제외한다. 위 REUSE_DECISION과 TEST_LIFECYCLE_REVIEW를 적용하고 기존 검사를 유지한다.

UI 계획은 기존 대화상자 안에 사용 모델 → 전송 범위 → 추가 문맥 → 저장본 조회 → 미리보기와 예산 → 질문·요청/취소 → 검토용 제안을 세로로 배치한다. 키보드와 ESC 복귀, 390~1920px 가로 넘침, IME 및 편집 상태를 확인한다. 변경 전 합성 Chromium 화면은 비공개 before/ai-{width}.png에 기록했다.

## P0 실행 기록

LOCAL_IMPLEMENTED · [#51](ISSUE_51.md) → [#52](ISSUE_52.md) → [#53](ISSUE_53.md) → [#54](ISSUE_54.md) 순서로 직접 검사를 통과한 뒤 다음 단계로 진행했다. [통합 소스](https://github.com/planner77/bm_webeditor/commit/93926a76ee0fd836f8959d9015257003532ae8fc)에서 [16개 검사 그룹과 I1~4](../../architecture/SOLO_50_AI_VALIDATION.md#p0-실행-결과)를 확인했다. [통합 원장](../../ISSUE_50_FAILURE_ANALYSIS.md)과 각 작업 원장에 초기 실패와 미검증을 분리했다.

| 역할 | 실행 모델·강도 | 범위와 위임 이유 |
|---|---|---|
| Manager | GPT-6, 세부 식별자·강도 미제공 | 초기 SINGLE 분석, 공통 계약과 제품 코드 단독 작성, 통합·정식 검사·문서와 원격 확인 |
| 구현 지원 3회 | gpt-6.2-sol medium | 서로 다른 전문 검증을 분리했다. 격리된 CA와 Compose 복귀는 compose.py, 비정상 도구 응답과 경합은 negative.test.mjs, 브라우저의 실제 선택·이력 검증은 selection.py에 한정했다. |
| 독립 QA | gpt-6.3-astra high | 구현에 참여하지 않고 인증·키·권한·버전, 예산과 회귀 누락을 읽기 전용 검토했다. 수정 후 통합 소스 재검토 PASS. 실행 결과는 Manager가 별도 확인했다. |

도구가 제공하지 않은 역할별 실제 토큰 사용량은 UNKNOWN이다. 독립 검토에서 응답에 인증 정보가 반사되는 경우와 혼합 오류, 기존 오류 코드, 표 내부 제목, 동일 제목 구분, 전체 범위 동의의 수명, 미리보기의 선택 좌표, 서식 삽입 전 저장용 길이 검사를 보강했다. 최초 발견과 재검사는 I51-F03, I53-F02, I54-F05~09에서 추적한다.

- REUSE_DECISION · #34의 전송 제한과 소유자 경계, #37~40의 스키마·변환기·저장본, #43~49의 편집기·초안·공유·개요와 V12를 유지했다. 사용자 동의와 Tool Calling은 같은 assist 안에서만 확장했다.
- TEST_LIFECYCLE_REVIEW · 기존 Solo 등록 검사를 유지하고 신규 Node·Chromium·Docker 검사를 추가했다. 비교 앱·후보 계약·평가 기준에 영향이 없어 비교 FULL은 N/A다. 잠금 파일과 패키지, 고지 대상 변경 없음.
- UI_POLICY_RESULT · UX-01~09 적용. 합성 전후 화면 5개 폭, 키보드·포커스·ESC와 실제 한글 조합, 초안·이력·방문자 격리, 취소 후 복귀를 확인했다.
- DOCUMENTATION_SYNC · README, DESIGN, Solo 사용자·운영 가이드, ADR-0034·0050과 편집기·저장·검증 문서, 회귀 색인·원장을 동기화했다. 실행 정책과 v1 원본은 그대로여서 AGENTS 및 ADR-0037 변경은 N/A다.
- 반영은 실제 actor 권한, main SHA, 보호·규칙과 Actions 비활성 상태를 다시 확인한 후 일반 fast-forward만 허용한다. 최종 SHA와 대조 결과는 [Epic #50](https://github.com/planner77/bm_webeditor/issues/50)에 기록한다. GHCR NOT PUBLISHED, 운영 NOT DEPLOYED. #50~54 OPEN, Owner FINAL과 #55~58 구현은 후속 승인 대상이다.

지원 역할은 단계별로 분리했다. Compose 대조에서 달러 기호 표기 차이를, 실제 선택 검사에서 초점 복귀와 병합 셀 구분자 결함을 확인했다. 독립적인 비정상 호출 23건을 정식 검사로 편입했다. 제품 구현을 중복 배정하지 않았으며 직접 검사와 통합 재검사에서 같은 회귀를 반복했다.

LOCAL_VERIFIED · 93926a7에서 세 최종 명령 exit 0, 228773·111375·497887 ms. AI01~04 16/16, I1~4 4/4, V12 p95 조사선 초과 0/6. 독립 QA PASS. 실환경 수용·운영 전환 판단은 포함하지 않는다. 원격 쓰기에 앞서 §6을 이번 소스 기준으로 직접 확인한다.

- 문서 검사 exit 0. git diff --check, checkDocumentation과 API·프로필 JSON 및 환경변수 30개 대조 307 ms. 상대 링크 1929개, 기존 회귀 연결 82개, #5 이력 7개, 제외 경로 4개를 확인했다.
- 원격 사전 확인 5570 ms exit 0. planner77의 admin·push 권한, 기본 브랜치 main 0bc7b49, protected=false, classic 보호 없음, 상속 포함 rulesets 및 main 유효 규칙 0건, Actions enabled=false, 실행 이력 0건을 직접 조회했다. 이전 문서 예외는 사용하지 않았다.

## P1·P2 및 운영 후속 승인

2026-12-21 KST · 이전 승인과 별도로 Owner가 후속 #55~58, GHCR, 운영 전환, Owner FINAL·수동 종료를 요청했다. main d5435e5에서 Issue #50~58의 본문과 댓글 상태, 종속성, 기존 실패 기록과 #48 배포 절차를 확인했다. HIGH, LOCAL_ONLY, SINGLE 분석 후 MULTI. Manager가 계약·서비스·저장소와 통합을 담당한다. #55의 편집기 트랜잭션과 #58의 호스트 경계는 별도 파일에서 전문 구현 담당자가 관리한다. #56에 맞춰 통합한 후 #57의 평가와 검색 확장을 확인한다. 독립 검토는 구현에 참여하지 않는 읽기 전용 QA로 분리한다. 배포 시 확인된 버전·백업·복원·registry digest·운영 점검은 각기 별도로 기록한다. 기존 정식 태그와 latest는 유지한다.

### 위임 결과

공통 계약·통합·최종 검증은 Manager(GPT-6, 세부 모델과 강도 UNKNOWN) 담당이다. 별도 지원 역할은 gpt-6.2-sol medium으로 진행했다. 편집기 선택·실행 취소(#55), 독립 다국어 평가·순위 계산(#57), 서비스 호환과 서버 MCP(#58)의 전문 검증 범위가 달라 세 역할을 분리했다. #55 담당자는 초기 공통 화면을 작성하고 #56 UI 통합 전 Manager에게 넘겼다. 단일 제품 파일을 동시 편집하지 않았다. 작성자와 분리한 gpt-6.3-astra high가 정적 독립 QA를 맡았다. 단계별로 참여해 같은 범위를 중복 위임하지 않았다. 역할별 토큰 실측은 UNKNOWN이다.

독립 QA에서 중복 JSON, 위치와 CRLF, 조회 근거의 실제 버전·태그·그림 순서, 위조 링크와 동명 목록, 서비스 회수 결함을 발견했다. 수정 후 PASS. 추가 권고인 근거 50건 초과 안내도 51건 fixture로 확인했다. 각 Issue 원장과 [검증 기록](../../architecture/SOLO_50_AI_VALIDATION.md#후속-구현-검증)을 참조한다.

### P0 GHCR 게시

- d5435e5ff874ca5be8d1caa4a3a3f791a67baa89의 깨끗한 소스에서 linux/amd64 OCI revision·version(sha-전체 SHA)을 지정했다. 빌드 3104 ms, Docker 재검사 91062 ms exit 0. 이미지 ID sha256:44c250f7517d3d57b62edb03b99c30340bbae687aae8b28e0d5d981050cd15b9.
- npm audit 전체·prod 0건, MIT 123·ISC 1, 고지 123개. npm CycloneDX SHA-256 d2c7d3e873a07797bd4ca84061aa625818996d45696fde234926cee3f4e5d2dd. Syft 1.58.0·Grype 0.124.0, 2026-12-20 DB. 이미지 SBOM ae75c8f032876bd792052f69fa4cebe102a83e4437e7bf6348c1df1c1b45f981, 일치 취약점 0건.
- [비공개 GHCR](https://github.com/users/planner77/packages/container/bm_webeditor-solo/1810056523)에 sha-d5435e5ff874ca5be8d1caa4a3a3f791a67baa89 최초 게시 7193 ms. manifest sha256:b2379148fc9de8b0ab6dfaf0a0960d09cf2756b1c739fcbdfdc36642fb5bc666, digest pull 1398 ms, 같은 ID의 check-docker.py --run --image 95388 ms exit 0. latest·0.3.0 유지.
- 운영 상태와 Compose 설정을 읽기 전용으로 대조했다. 이후 Owner가 운영 전환을 보류했다. 운영 백업·재시작·배포 및 실환경 모델 검증을 하지 않았다. 운영 DB·볼륨·.env 변경 없음. NOT DEPLOYED.

### 후속 통합 검사와 반영 조건

LOCAL_VERIFIED · 2945d6adeaa3e3f2bf11aaff218d58b02d0046f2 · 전체 Solo V12와 Windows exit 0, 520096 ms. 고정 source에서 Node 180건(신규 20건)과 Python 이전 20건, Chromium·Docker, 독립 QA 및 [성능 조사선](../../architecture/SOLO_50_AI_VALIDATION.md#후속-v12-성능) 통과. 기등록 공통 비교 후보·평가 기준과 #24·#26~28 변경 없음. 비교 FULL은 영향이 없어 N/A. AGENTS 정책은 변경하지 않았다. README·DESIGN·Solo 가이드·호스트 계약·ADR-0050·검증 결과·원장·색인을 동기화했다.

반영 전 직접 조회 5974 ms exit 0. planner77 admin·push, main d5435e5 비보호, classic 보호 없음, 활성 규칙과 상속 ruleset 0건. Actions 비활성·실행 0건. GHCR 비공개·후속 SHA 태그 미존재·latest 불변을 확인했다. 수동 fast-forward 이후 원격 대조 및 실제 게시 결과는 [Epic #50](https://github.com/planner77/bm_webeditor/issues/50)에서 관리한다. 운영은 별도 보류 상태다.

## Owner 수용과 로컬 전환

2026-12-21 KST · 기준 38ad1aed5cc6e78f3b55564aba0a04a4626da2aa. Owner가 #50~58 구현·검증·GHCR 게시를 수용하고 직접 수동 종료를 위임했다. 이전 보류 결정을 갱신해 로컬 운영 전환을 별도로 승인했다. 사용 중 발견한 문제는 배포 후 별도 이슈로 접수한다. 현장 UAT를 통과로 집계하지 않는다. 새 태그와 다른 운영 환경, #40·#48 수용은 제외한다.

HIGH · LOCAL_ONLY. Manager SINGLE 분석 후 §5.1에 따라 운영 전환의 데이터 보존과 복귀 조건을 독립적으로 검토하기 위해 MULTI로 전환한다. Manager가 문서와 로컬 운영 절차, 전환, 원격 반영을 전담한다. QA는 절차와 정제된 결과만 읽는다. UI_POLICY_RESULT 해당 없음. 제품 변경 없음.

REUSE_DECISION · TEST_LIFECYCLE_REVIEW · #48의 암호화 보관 절차와 백업 모듈, v1 검증기, 기존 Compose와 게시 후 검사를 재사용한다. 같은 v1 세대이므로 이전 작업은 없다. 고정 digest 재조회, 단독 마운트 및 설정 대조, 암호화·복호화와 격리 복원, 양쪽 이미지 호환성, 정지 후 동결본 확보, 같은 볼륨 재연결, HTTP·인증·파일·DB 대조를 순서대로 확인한다. 구판과 보관본을 보존하고 장애 시 최신 쓰기를 덮어쓰지 않는다. 운영 원본과 증거는 비공개로 유지한다.

### 구현·검증·게시 수용 결과

**OWNER_FINAL · #50~58** · [P0 이미지](https://github.com/users/planner77/packages/container/bm_webeditor-solo/1810056523)와 [통합 이미지](https://github.com/users/planner77/packages/container/bm_webeditor-solo/1810112501) 모두 GHCR_DIGEST_VERIFIED. P0 digest는 sha256:b2379148fc9de8b0ab6dfaf0a0960d09cf2756b1c739fcbdfdc36642fb5bc666. 후속 포함 [제품 커밋](https://github.com/planner77/bm_webeditor/commit/2945d6adeaa3e3f2bf11aaff218d58b02d0046f2)은 linux/amd64, digest는 sha256:73a031e674cb7837b790ec71ec5c39e57e7f769cfc29f6e8c974608a52f94611. SHA 게시 7493 ms, pull 1470 ms, 해당 ID로 python3 check-docker.py --run --image 검사 90292 ms exit 0. 런타임 파일 22개 일치와 격리 복원, 단일 모델 복귀 및 합성 요청을 확인했다. [검증 결과](../../architecture/SOLO_50_AI_VALIDATION.md)와 각 Issue의 AC 및 원장이 수용 근거다. 원격 38ad1ae의 변경 파일 47개 일치, Actions 실행 0건. 이전 OPEN·보류 문구는 각 단계 당시의 기록이다.

### 로컬 운영 결과

**DEPLOYED_VERIFIED** · WSL2 Linux x64, Docker 29.8, 호스트 Python 3.12.3. Manager GPT-6(세부 모델과 강도 미제공), 독립 읽기 전용 QA gpt-6.3-astra high. [사전 검사 실패와 수정](../../ISSUE_50_FAILURE_ANALYSIS.md#로컬-전환-사전-검사--2026-12-21-kst) 후 재검토 PASS. 운영 접근은 Manager만 수행했다. 전환 후 정제된 근거와 공개 문서에 대한 독립 검토도 통과했다.

- GHCR digest 재조회 및 docker pull 560 ms exit 0. 이전 0.3.0과 latest 유지. 컨테이너 이미지 ID sha256:096105f183ee6fa3decdb24c7355554c4a73faa1fb56caad7982a0d03b708946 및 OCI revision 일치. 제품 파일, lockfile, 기존 검증 fixture 변경 없음.
- 로컬 전환 명령 전체 31365 ms exit 0, 내부 절차 31222 ms. 온라인·동결·전환 직후의 세 보관본을 암호화한 뒤 두 위치에서 복호화 대조했다. 두 이미지로 각 시점의 격리 복제와 재해 복원을 검사했다. 일반 복제는 스키마·모든 열과 행, 재해 복원은 공유 폐기와 나머지 데이터 보존을 확인했다. 운영 원본을 복원본으로 교체하지 않았다. 인계서의 동결본 복원 재검사 3347 ms exit 0. 두 위치는 동일 호스트에 있어 장비 전체 장애 대비는 별도다.
- 기존 프로젝트에서 docker compose stop 후 고정 digest로 up -d --pull never --no-build --no-deps --force-recreate --wait. 중지 요청부터 healthy 및 인증 확인까지 15505 ms. 동일 주소·환경·v1 DB·볼륨, 단독 writer, 준비 응답, 정적 파일 4종, 로그인과 상태, 로그인 전과 로그아웃 후의 인증 거절 확인. 동결본과 전환 직후 스키마 및 모든 행의 차이 0건. Chromium 153 로그인 화면과 런타임 재검사 3627 ms exit 0. 외부 요청·화면 오류·재시작 0건.
- 기존 LLM 미설정 유지. 운영 문서 시험 쓰기와 모델 호출 0건. 실제 사내 LLM·CA·프록시·업무 활용 및 Windows Excel·IME, 운영 사용자 수용 시험은 NOT TESTED. 사용 중 발생한 문제를 별도 이슈로 접수한다. 주소·인증정보·데이터·원시 로그와 복구 절차의 호스트별 정보는 로컬 비공개 인계서와 보관함에만 둔다.
