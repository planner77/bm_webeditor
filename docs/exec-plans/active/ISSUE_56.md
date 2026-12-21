# #56 · 문서 검색·버전 비교와 답변 출처 표시

[GitHub 원본](https://github.com/planner77/bm_webeditor/issues/56) · [공통 설계](../../architecture/ADR-0050-solo-ai.md) · [검증 계획](../../architecture/SOLO_50_AI_VALIDATION.md) · [Epic](ISSUE_50.md)

**2026-12-21 · PLAN · OPEN**  |  BM Solo 0.3.0 · 기준 main `3265b753e064d6e82cc05a97610964b40d1d4eb8`

Owner가 8개 구현 단위의 로드맵과 1~4번 우선 상세 설계·검증 계획을 승인했다. 이번 변경은 이슈·문서까지다. 세부 기본값과 한도는 구현 시 검증할 설계안이다. 코드 구현, 실서버 호출, DB 변경, 패키지 게시, 배포, 기존 이슈 변경 및 종료는 포함하지 않는다.

상위 Epic #50 · P1 · 선행 #53 · #54 · 구현 위험 HIGH

답변의 근거를 원래 문서와 버전에서 확인하고 두 버전의 차이를 검토한다.

**담당 범위**  저장본 조회·검색·버전 비교·인용 UI

## 인수 조건

- [ ] AC1 · 기존 제한 검색을 권한 필터가 적용된 페이지 검색으로 확장한다. get_document_tree, get_document_version, compare_versions, get_table_schema의 조회 범위를 정의한다.
- [ ] AC2 · 서버가 반환한 참조만 인용으로 인정하고 문서명·버전·제목·블록으로 이동한다. 모델이 꾸며낸 출처는 링크하지 않는다.
- [ ] AC3 · 이동 시 권한·휴지통·버전을 재검사한다. 최신본과 과거본, 근거 없음과 접근 불가를 안전하게 처리한다.
- [ ] AC4 · 동명 문서·과거 버전·복원·회수·삭제·위조 링크·권한 차이와 Markdown/rich 비교 결과를 고정 fixture에 대조한다.

## 범위와 검증

제외 범위는 자동 공유 링크 생성, 벡터 검색, 전체 이력 자동 수집이다.

REUSE_DECISION · 선행 계약과 기존 Solo 어댑터를 우선 사용한다. TEST_LIFECYCLE_REVIEW · AC4의 인접 회귀를 유지하고 세부 fixture와 측정 조건은 착수 전 확정한다. UI_POLICY_RESULT · 화면 변경 시 DESIGN UX-01~09와 실제 브라우저 증거를 적용한다. 상세 설계 및 구현은 후속 범위다.

## 실행 기록과 승인 범위

- workflow_mode=LOCAL_ONLY · execution_mode=SINGLE. 정형 등록과 결합된 계획 문서의 단일 작성자 1명, 위임 0건. 제품 구현 위험 HIGH이며 구현 시 별도 독립 QA를 적용한다. 계획 단계의 제품 테스트·모델·토큰·경과 실측은 NOT TESTED 또는 UNKNOWN(미구현)이다.
- 현재 단계는 PLAN / DOCUMENTATION_SYNC 대상이다. 구현 시 최신 SHA·승인 범위와 선행 증거부터 확인한다. 새 의존성은 OSS·라이선스·고지·오프라인 검토 후 도입한다. 문서 전용 변경에 제품 빌드·GHCR·운영 배포는 N/A다.
- 검증과 운영을 구분한다. 미검증을 성공으로 기록하지 않는다. 기존 #24·#26~28과 평가 기준 유지, 자동 게시·배포·종료 없음.

## 후속 구현 승인 및 화면 계획

2026-12-21 KST · 기준 main d5435e5ff874ca5be8d1caa4a3a3f791a67baa89 · HIGH · LOCAL_ONLY. Owner가 후속 구현·GHCR·배포·수동 종료를 추가 지시했다. 기존 PLAN은 등록 이력이다. [Epic](ISSUE_50.md)에서 단계별 승인과 실제 검증을 구분한다. 위 AC와 제외 범위, REUSE_DECISION, TEST_LIFECYCLE_REVIEW를 유지한다.

조회 권한 안에서 버전·비교를 명시적으로 선택한다. 페이지 검색과 현재·이전 저장본, 표, 트리 도구를 허용한다. 응답 아래에 서버가 조회한 근거만 버튼으로 표시한다. 동명 저장본·복원·휴지통·세션 변경과 위조 참조를 독립 DB로 확인한다.

Manager가 SINGLE 분석 후 공통 요청과 저장소·제품 통합을 담당한다. 전문 구현과 독립 QA는 별도 writer로 분리한다. 합성 DB·모의 모델과 실제 Chromium, V12·격리 Docker에 기존 P0 회귀를 포함한다. 운영 데이터와 사내 모델은 개발에 사용하지 않는다.
