# #45 · 공유·검색·내보내기·AI의 버전별 렌더링

[GitHub 원본](https://github.com/planner77/bm_webeditor/issues/45) · [상위 계획과 공통 실행 조건](ISSUE_37.md) · [설계](../../architecture/ADR-0037-document-model.md) · [이전 절차](../../architecture/SOLO_37_MIGRATION.md)

**PLAN / NOT TESTED** · HIGH · 설계 기준 b935feb171c3830940c2df2e7e2db62c6c43310a · 착수 시 최신 SHA로 갱신한다. 선행 [#39](ISSUE_39.md), [#40](ISSUE_40.md).

하나의 형식 판별기로 Markdown 원본과 JSON 원본의 표시·검색·내보내기·AI 입력을 분기한다. 기존 공개 권한 경계를 보존한다.

## 실행 범위

- 담당은 Solo 단일 작성자다. 예정 범위는 `solo/document/views, context.mjs, ai.mjs, server.mjs, 공유 화면`이다. 공통 파일 변경은 선행 결과를 병합한 뒤 한 명만 수행한다.
- REUSE_DECISION · #33 고정 링크, #34 선택 문맥·모의 모델과 공개 필드 검사.
- UI_POLICY_RESULT · DESIGN UX-01~08 및 ADR-0037 화면 계획을 적용하고 변경 전후 실제 브라우저 증거를 비교한다.
- TEST_LIFECYCLE_REVIEW · 기존 회귀를 유지하고 [V09](../../architecture/SOLO_37_VALIDATION.md#v09)를 검증 목록에 등록한다. 모의 요청 필드·독립 방문자 네트워크 검사·버전별 출력 매트릭스를 남긴다.

## 인수 조건

- [ ] `*.bmdoc.json` 내보내기→새 문서 재입력 시 글꼴·병합·배치·제목 ID와 의미가 유지되고 과거 이력·권한·공유 키는 포함되지 않는다.
- [ ] 공유는 링크가 고정한 버전의 표시 정보만 사용한다. 비공개 경로·태그·자산·원시 JSON·후속 변경은 전달되지 않는다.
- [ ] Markdown·구조화 JSON 내보내기와 재입력 결과를 비교한다. 렌더링·입력·AI 제안에서 실행성 HTML과 외부 자동 요청을 막는다.
- [ ] #34의 추가 문맥은 매번 기본 해제한다. 검색과 AI의 입력 범위·크기·미지원 처리 및 초안과 다른 버전 구분을 검증한다.
- [ ] 검사·실패·재검사·미실행 및 사용자 안내를 실제 결과로 갱신한다.

LOCAL_ONLY / SINGLE 시작. 구현·검증 시 환경과 source, 범위별 명령 및 횟수·시간·근거·위임 여부를 이 파일에 기록한다. 실행 전에는 미측정이다. [실패 원장 연결](../../REGRESSION_INDEX.md)과 #37의 별도 승인 조건을 유지한다.
