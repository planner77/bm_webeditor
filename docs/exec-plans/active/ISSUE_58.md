# #58 · 외부 시스템 재사용과 MCP 연동

[GitHub 원본](https://github.com/planner77/bm_webeditor/issues/58) · [공통 설계](../../architecture/ADR-0050-solo-ai.md) · [검증 계획](../../architecture/SOLO_50_AI_VALIDATION.md) · [Epic](ISSUE_50.md)

**2026-12-21 · PLAN · OPEN**  |  BM Solo 0.3.0 · 기준 main `3265b753e064d6e82cc05a97610964b40d1d4eb8`

Owner가 8개 구현 단위의 로드맵과 1~4번 우선 상세 설계·검증 계획을 승인했다. 이번 변경은 이슈·문서까지다. 세부 기본값과 한도는 구현 시 검증할 설계안이다. 코드 구현, 실서버 호출, DB 변경, 패키지 게시, 배포, 기존 이슈 변경 및 종료는 포함하지 않는다.

상위 Epic #50 · P2 · 선행 #53 · #54 · #56 · 구현 위험 HIGH

독립 사이트에서 검증한 문맥·조회 계약을 외부 호스트와 MCP 클라이언트가 재사용한다.

**담당 범위**  solo/hosts · 서버 측 서비스 어댑터 · 별도 MCP 경계

## 인수 조건

- [ ] AC1 · #47 React 및 Web Component의 서비스 주입을 유지한다. 인터페이스 버전·기능 협상·취소·오류와 서비스 부재 동작을 정의한다.
- [ ] AC2 · 기존 읽기 도구를 MCP에 매핑한다. 호스트·사용자·문서 범위를 매 호출 재검사한다. 서버 인증값과 DB 접속 정보를 번들에 포함하지 않는다.
- [ ] AC3 · 기본 비활성화, 승인된 호스트만 허용하고 요청별 격리·감사·회수·호환 복귀를 갖춘다. RAG가 없어도 동작한다.
- [ ] AC4 · React·일반 HTML·모의 MCP 클라이언트로 교차 호스트 거부, 동시 요청, 만료·취소, 버전 불일치, 번들 비밀값과 단독 에디터 회귀를 검사한다.

## 범위와 검증

제외 범위는 공용 MCP 서버 공개, 임의 명령·쓰기 도구, 외부 서비스 자동 연결이다.

REUSE_DECISION · 선행 계약과 기존 Solo 어댑터를 우선 사용한다. TEST_LIFECYCLE_REVIEW · AC4의 인접 회귀를 유지하고 세부 fixture와 측정 조건은 착수 전 확정한다. UI_POLICY_RESULT · 화면 변경 시 DESIGN UX-01~09와 실제 브라우저 증거를 적용한다. 상세 설계 및 구현은 후속 범위다.

## 실행 기록과 승인 범위

- workflow_mode=LOCAL_ONLY · execution_mode=SINGLE. 정형 등록과 결합된 계획 문서의 단일 작성자 1명, 위임 0건. 제품 구현 위험 HIGH이며 구현 시 별도 독립 QA를 적용한다. 계획 단계의 제품 테스트·모델·토큰·경과 실측은 NOT TESTED 또는 UNKNOWN(미구현)이다.
- 현재 단계는 PLAN / DOCUMENTATION_SYNC 대상이다. 구현 시 최신 SHA·승인 범위와 선행 증거부터 확인한다. 새 의존성은 OSS·라이선스·고지·오프라인 검토 후 도입한다. 문서 전용 변경에 제품 빌드·GHCR·운영 배포는 N/A다.
- 검증과 운영을 구분한다. 미검증을 성공으로 기록하지 않는다. 기존 #24·#26~28과 평가 기준 유지, 자동 게시·배포·종료 없음.

## 후속 구현 승인 및 화면 계획

2026-12-21 KST · 기준 main d5435e5ff874ca5be8d1caa4a3a3f791a67baa89 · HIGH · LOCAL_ONLY. Owner가 후속 구현·GHCR·배포·수동 종료를 추가 지시했다. 기존 PLAN은 등록 이력이다. [Epic](ISSUE_50.md)에서 단계별 승인과 실제 검증을 구분한다. 위 AC와 제외 범위, REUSE_DECISION, TEST_LIFECYCLE_REVIEW를 유지한다.

기존 React와 Web Component에 선택형 서비스 협상을 추가한다. 기존 화면과 키보드 조작을 유지한다. 인증된 호스트가 생성한 요청별 세션에서만 읽기 도구를 로컬 MCP로 연결한다. 동시성·권한·회수·취소와 번들 분리를 검사한다.

Manager가 SINGLE 분석 후 공통 요청과 저장소·제품 통합을 담당한다. 전문 구현과 독립 QA는 별도 writer로 분리한다. 합성 DB·모의 모델과 실제 Chromium, V12·격리 Docker에 기존 P0 회귀를 포함한다. 운영 데이터와 사내 모델은 개발에 사용하지 않는다.
