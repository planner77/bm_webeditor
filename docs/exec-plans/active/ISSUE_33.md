# #33 · BM Solo 작업 기록

> **Owner FINAL · 2026-12-21 · AC1~5 · 5/5**
>
> 인증·계층·검색·휴지통, 재시작과 이력 복원·충돌 방지, 고정 링크 만료·회수, 명시적 AI 제안과 오프라인 빌드를 확인했다. 최초 서버 검사 6건과 Chromium 5개 폭을 통과했다. AC4는 모의 모델 기준이다. 사내 모델·CA·프록시와 외부 접속 환경은 미검증이다.
>
> Owner가 이 이슈의 구현 및 검증 결과를 최종 수용했다. 기존 미검증 항목, #24 실측과 #26~28 후보 편입 조건을 유지한다. [통합 판정표](ISSUE_59.md#2026-12-21-인수-검토) · [검토 근거](../../../solo/test.mjs)

[Issue](https://github.com/planner77/bm_webeditor/issues/33) · [ADR](../../architecture/ADR-0033-solo.md) · [운영 안내](../../../solo/README.md) · [원장](../../ISSUE_33_FAILURE_ANALYSIS.md)

- 2026-12-20, base main 28f50801863864aea23a8d90c11563f20e9893c7. Owner 요청 범위는 독립 1인 사이트 구현과 저장소 반영까지다. HIGH(저장·접근·LLM), workflow_mode=local verification → FF, execution_mode=SINGLE, 위임 0. 단일 제품 경계에서 직접 검증했다. 모델 effort 및 토큰 실측 UNKNOWN(계측 미제공).
- REUSE_DECISION: AGENTS, DESIGN §5, #20, #24, #32 및 apps/doc-tiptap/src/main.tsx, package.json, scripts/check-foundation.mjs, Regression Index I23-F01·I3-F10, #32 원장 검토. 후보 UI는 평가용 피드백과 라우트에 결합되어 제품에 넣지 않았다. React·Node·SQLite와 디자인 밀도 기준을 재사용했다. #17 표 교환 Revision은 문서 이력과 별도다.
- TEST_LIFECYCLE_REVIEW: 기존 비교용 Runner, 테스트, lock, 배포를 변경하지 않았다. 독립 AC registry와 전체 제품 검사는 solo/verify.mjs에서 관리한다. 실제 고객 데이터 없이 임시 DB와 합성 한국어·영어·베트남어, loopback mock 사용. 기존 비교 앱 전체 회귀는 미실행이다.
- UI_POLICY_RESULT: [화면 계획](../../architecture/ADR-0033-solo.md)과 UX-01~08 적용. UX-09 평가 전용 N/A. 접이식 트리, 36px 버튼·30px 도구·coarse 44px, 키보드 저장, 원문 상태 유지, 표 내부 스크롤, 기술 ID 숨김. 전체 접근성 및 실제 터치 검증은 남아 있다.

## AC와 실행 증거

Linux x64, Node 24.24.0, npm 11.21.3, Chromium 158.0.8127.0. QUICK 단계 서버 검사 2회(5개, 6개), 브라우저 2회. 최종 `cd solo && node verify.mjs`(CHROMIUM 지정) 1회 6252ms exit 0. 원문 대신 아래 5행으로 요약했다. 실행 파일·테스트·lock 결합 지문 `296917b674d3ee06ee24bc3b6b42a7d3587aa5fef3014000a986f4c12f19f678`, lock SHA256 `859265de574b1e3cabeb68a84a862b5eb0d3f11dfb055094ff78a2dca0f2ee56`.

| 조건 | 검사 및 관측 |
|---|---|
| AC1 | test.mjs와 browser.py에서 작성, 검색, 태그, 트리·순환 거부, 부모 삭제 거부, 복구, 재시작·백업·덮어쓰기 차단 PASS |
| AC2 | 충돌 거부, v1 → v2 → v1 복원 시 v3 생성 및 기존 이력 유지 PASS |
| AC3 | 미인증 API 차단, 잘못된 Origin 거부, 독립 브라우저 문맥에서 고정 저장본 읽기, 재발급·만료·회수·휴지통·DB 복구 후 무효화 PASS |
| AC4 | 미설정, 외부 주소 거부, 리디렉션 거부, OpenAI 호환 모의 요청, 사용자 선택 후 초안 삽입 PASS. 실제 모델 NOT TESTED |
| AC5 | 오프라인 npm ci 106개, npm ls, MJS 문법, JSX 번들, 라이선스 검사, Node 6/6, Chromium 390·768·1024·1440·1920 화면 폭 및 저장 버튼, 표·스크립트 차단 PASS. 별도 실행 묶음 압축 해제 후 동일 E2E 1회 추가 PASS |

본문 및 화면 원본은 커밋하지 않는다. 기존 Owner 설정 확인(#2), #32의 동일 main 기록과 현재 planner77 admin/push 권한 확인. GitHub API 추가 확인 결과 main protected=false, rulesets 없음, Actions Run 0이다. Actions permissions 직접 조회는 지원되지 않아 기존 Owner 확인과 #32의 disabled 기록을 적용했다. 원격 결과는 Issue 댓글에서 추적한다. 별도 게시·운영 배포 및 종료 요청 없음. NOT PUBLISHED / NOT DEPLOYED / OPEN. 실제 사내망 통합, Windows IME, Excel 실측, 보안 자문 및 배포 전 취약점 점검은 별도다.
