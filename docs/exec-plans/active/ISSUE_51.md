# #51 · Docker 환경 설정 확장과 복수 LLM 관리

[GitHub 원본](https://github.com/planner77/bm_webeditor/issues/51) · [공통 설계](../../architecture/ADR-0050-solo-ai.md) · [검증 계획](../../architecture/SOLO_50_AI_VALIDATION.md) · [Epic](ISSUE_50.md)

**OWNER_FINAL · 2026-12-21** · [#50~58 구현·검증·GHCR 게시 수용 및 별도 운영 전환](ISSUE_50.md#owner-수용과-로컬-전환). 사용자 수용은 배포 후 사용 중 접수되는 문제로 관리한다. 아래의 OPEN과 보류 상태는 당시의 기록이다.

**2026-12-21 · P0 구현 당시 기록**  |  [구현 승인과 결과](#p0-구현-승인--2026-12-21) · [통합 검증](../../architecture/SOLO_50_AI_VALIDATION.md#p0-실행-결과)

## 최초 계획 기록

**2026-12-21 · PLAN · OPEN**  |  BM Solo 0.3.0 · 기준 main `3265b753e064d6e82cc05a97610964b40d1d4eb8`

Owner가 8개 구현 단위의 로드맵과 1~4번 우선 상세 설계·검증 계획을 승인했다. 이번 변경은 이슈·문서까지다. 세부 기본값과 한도는 구현 시 검증할 설계안이다. 코드 구현, 실서버 호출, DB 변경, 패키지 게시, 배포, 기존 이슈 변경 및 종료는 포함하지 않는다.

상위 Epic #50 · P0 · 선행 없음 · 구현 위험 HIGH

운영자가 이미지 재빌드 없이 사내 모델을 등록하고, 작성자가 AI 창에서 이번 요청에 사용할 모델을 선택한다. 모델 장애 중에도 로컬 문서 기능은 유지한다.

**담당 범위**  solo/.env.example, compose.yaml, ai.mjs, server.mjs, protocol.mjs, app.jsx, Dockerfile 및 check-docker.py, 신규 설정 모듈과 검사

## 인수 조건

체크는 합성 환경의 구현·검증 결과이며 최종 수용은 별도다.

- [x] AC1 · 기존 단일 설정과 비활성 모드가 유지되고 명시한 프로필·기본값·키 슬롯만 사용한다.
- [x] AC2 · 서버 검증과 화면 선택이 일치한다. 키·접속 주소 노출 및 다른 서버 자동 호출 0건이다.
- [x] AC3 · 기한, 취소, 응답 한도와 모델별 스트리밍·도구 지원 차이를 처리한다.
- [x] AC4 · Compose 재생성 및 복귀를 검증하고 .env.example과 운영 지침을 한글로 갱신한다.

## 상세 설계와 구현 순서

1. 서버 시작 시 한 번 설정을 파싱한다. LLM_ENABLED 미지정은 기존 URL+MODEL 쌍으로 자동 감지, false는 강제 해제, true는 유효한 기본 모델 필수다. LLM_PROFILES가 비어 있으면 기존 LLM_URL·LLM_MODEL·선택 LLM_KEY를 legacy 하나로 매핑한다. 모두 비면 꺼짐이다. 일부만 있거나 신규 목록과 기존 값이 함께 존재하면 설정 오류로 AI만 끈다.
2. 신규 방식은 LLM_PROFILES에 JSON 배열, LLM_DEFAULT_PROFILE에 기본 별칭을 둔다. 최대 8개, id는 영문 소문자 시작의 소문자·숫자·하이픈 1~32자, label은 1~60자다. id와 표시명 중복, 누락된 기본 id, 알 수 없는 필드·타입, 제어문자, 범위 밖 숫자는 거부한다. 각 항목에 url, model, contextWindow, supportsTools, supportsStream을 명시한다. keySlot은 선택적인 1~8 정수이며 서버가 LLM_KEY_1~8 중 지정 슬롯만 읽는다. 빈 지정 키는 오류다. 환경변수 이름을 입력받지 않는다.
3. Compose는 기존 변수, 신규 변수와 키 슬롯을 각각 명시적으로 전달한다. 미설정과 빈 문자열 규칙을 통일하고 Node와 Compose에서 동일한 JSON 파싱을 확인한다. 사내 CA는 읽기 전용 override와 NODE_EXTRA_CA_CERTS를 유지한다. 컨테이너 재생성 후 재검증한다. Dockerfile·빌드 허용 목록과 파일 지문 검사에 새 런타임 모듈을 포함한다.
4. LLM_PROVIDER는 openai-compatible 하나로 시작한다. LLM_TIMEOUT_MS 기본 45000(1000~180000), LLM_MAX_OUTPUT_TOKENS 선택 1~32768, LLM_TEMPERATURE 선택 0~2, LLM_STREAM 기본 false다. 기존 미지정 파라미터는 전송하지 않는다. 신규 모델에서 출력 예약은 미지정 시 4096이며 contextWindow(2048~1048576) 안에 입력 여유가 있어야 한다. 모델 한도와 요청 옵션을 검증한다. 도구 호출은 비스트리밍으로 고정한다.
5. 인증된 v2 status/workspace에 공개용 profiles[{id,label,supportsTools,supportsStream}]와 defaultProfileId만 추가한다. 기존 model 필드는 legacy에서 기존 표시를 유지하고 신규 방식에서는 기본 표시명을 쓴다. 로그아웃·공유·점검 모드에는 목록을 주지 않는다. v2 assist에서 aiVersion=1일 때만 선택 profileId를 허용하고 생략 시 기본값을 쓴다. 미등록 값은 거절한다. 다른 모델로 자동 재전송하지 않는다. 2번에서 context를 추가하기 전에도 aiVersion=1과 profileId만으로 기존 본문·요청을 보낼 수 있다.
6. 매 호출 때 기존 사설 IPv4·HTTPS·주소 고정·redirect 금지·선택 Bearer를 유지한다. HTTP는 개발 루프백 예외만 허용한다. 요청 전체에 단일 기한과 취소 신호를 적용한다. 응답당 2,000,000바이트·답변 500,000자 한도를 유지한다. 스트리밍은 설정과 모델이 모두 허용할 때만 서버가 SSE 조각을 UTF-8 경계에 맞춰 조립하고 종료 마커를 검증해 기존 단일 answer로 돌려준다. 화면 실시간 출력은 후속 UX 범위다. 중단·비정상 종료 시 부분 제안은 폐기한다.

**UI_POLICY_RESULT** · 기존 AI 창 맨 위에 ‘사용 모델’ 선택, 단일 모델은 이름만 표시한다. 기능별 지원 상태와 재시도 안내를 제공한다. 요청 중 선택을 잠그고 취소 시 초안과 포커스를 복귀한다. DESIGN UX-01~09를 적용한다.

**REUSE_DECISION** · #34의 사설 IPv4 고정 연결·인증서 검증, #45의 제안 UI, status/workspace, test.mjs 모의 서버와 Docker 검사 재사용. 브라우저용 환경변수나 별도 DB 테이블은 만들지 않는다.

**TEST_LIFECYCLE_REVIEW** · 기존 검사를 유지하고 아래 네 그룹을 Solo 검증 목록에 추가한다.

## 로컬 검증 계획

- **AI01-01 · 호환·파싱**  LLM 없음, 기존 키 유무, 강제 off, 2개·8개 모델, 누락·혼합·9개·잘못된 슬롯·경계값을 Node와 Compose로 대조한다. 잘못된 설정은 외부 호출 0회, 저장·재시작 정상이다.
- **AI01-02 · 라우팅·격리**  독립 모의 서버 2개에 서로 다른 표식 키를 둔다. 선택한 서버 1곳만 요청을 받고 다른 키·브라우저·오류·로그에 표식 0건이다. 임의 URL·id, 공개망, 리디렉션, 미신뢰 CA를 거부한다.
- **AI01-03 · 전송·오류**  기한 전후, 401/429/5xx, 본문 상한 ±1, 분할 UTF-8, 종료 누락, 취소, 기능 미지원, 잘못된 JSON을 주입한다. 부분 적용·자동 우회 호출 0건, 정상 제안은 1건이다.
- **AI01-04 · 운영·화면**  격리 Compose에서 설정 변경 후 재생성·기존 단일 구성 복귀, CA 장착 전후와 비루트·볼륨 보존을 확인한다. 기본 선택, 키보드 전환, 로그아웃, 읽기 전용 모드에서 목록과 호출 노출을 검사한다.

## 실행 기록과 승인 범위

- workflow_mode=LOCAL_ONLY · execution_mode=SINGLE. 정형 등록과 결합된 계획 문서의 단일 작성자 1명, 위임 0건. 제품 구현 위험 HIGH이며 구현 시 별도 독립 QA를 적용한다. 계획 단계의 제품 테스트·모델·토큰·경과 실측은 NOT TESTED 또는 UNKNOWN(미구현)이다.
- 현재 단계는 PLAN / DOCUMENTATION_SYNC 대상이다. 구현 시 최신 SHA·승인 범위와 선행 증거부터 확인한다. 새 의존성은 OSS·라이선스·고지·오프라인 검토 후 도입한다. 문서 전용 변경에 제품 빌드·GHCR·운영 배포는 N/A다.
- 검증과 운영을 구분한다. 미검증을 성공으로 기록하지 않는다. 기존 #24·#26~28과 평가 기준 유지, 자동 게시·배포·종료 없음.

## P0 구현 승인 · 2026-12-21

Owner가 #51 → #52 → #53 → #54 순차 구현, 직접 검사와 통합 검증, 문서·Issue 갱신 및 조건부 일반 fast-forward를 승인했다. 기준 main 0bc7b4977eea3be2d1b57c4716cabe40b30afd64. 앞의 PLAN은 등록 당시 기록이다. HIGH, LOCAL_ONLY, SINGLE 분석 후 MULTI. 공통 계약·Solo 통합·검증은 Manager가 담당한다. 위임 범위와 독립 QA는 [Epic 기록](ISSUE_50.md#p0-실행-기록)에 정리했다. 운영·게시·종료·P1 이후는 제외한다. 위 REUSE_DECISION과 TEST_LIFECYCLE_REVIEW를 적용하고 기존 검사를 유지한다.

UI 계획은 기존 대화상자 안에 사용 모델 → 전송 범위 → 추가 문맥 → 저장본 조회 → 미리보기와 예산 → 질문·요청/취소 → 검토용 제안을 세로로 배치한다. 키보드와 ESC 복귀, 390~1920px 가로 넘침, IME 및 편집 상태를 확인한다. 변경 전 합성 Chromium 화면은 비공개 before/ai-{width}.png에 기록했다.

AI01-01~04 직접 검사 PASS. Node 24.22.3 test.mjs + profiles.test.mjs 11/11 (1996 ms), browser.py 20390 ms, [오류와 재검사](../../ISSUE_51_FAILURE_ANALYSIS.md). 운영 0.3.0 불변.

## 인수 조건별 구현과 검증

[구현 72cd43a](https://github.com/planner77/bm_webeditor/commit/72cd43abd1f26558bc4d81c4f4c3613bc6b742ad) · [통합과 재검증](../../architecture/SOLO_50_AI_VALIDATION.md#p0-실행-결과) · [원장](../../ISSUE_51_FAILURE_ANALYSIS.md) · [Epic](ISSUE_50.md)

| 조건 | AI01 검사 | 합성 환경 결과 |
|---|---|---|
| AC1 | 01·04 | PASS · 단일·비활성·1~8개 목록, 기본 모델과 키 슬롯을 구분했다. 설정 오류 때도 문서 작업을 유지했다. |
| AC2 | 02·04 | PASS · 두 모의 서버 중 선택한 곳만 호출했다. 주소·키 반사, 리디렉션, 미신뢰 CA를 차단했다. |
| AC3 | 03 | PASS · 401·429·500, 기한·취소, 응답 200만 바이트·50만 자 경계, SSE 분할과 종료 누락을 검사했다. |
| AC4 | 01·04 | PASS · Compose 26개 설정과 실제 재생성·단일 복귀, 볼륨 보존을 확인하고 한글 예시와 운영 절차를 반영했다. |

직접 검사 모두 최종 exit 0. Node 11건 1996 ms, 일반 화면 20390 ms, AI 화면 4337 ms, Docker 재검사 99975 ms. 최초 실패 및 제외는 원장에 유지한다. 최종 통합 소스는 93926a7이다. UI_POLICY_RESULT와 실행 지문, 역할·검토, 원격 반영 절차는 Epic의 공통 기록을 따른다. 운영 0.3.0 유지, 실환경 NOT TESTED, Owner FINAL 전 OPEN.
