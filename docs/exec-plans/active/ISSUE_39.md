# #39 · Markdown/GFM 변환과 원문 보존·손실 보고

[GitHub 원본](https://github.com/planner77/bm_webeditor/issues/39) · [상위 계획과 공통 실행 조건](ISSUE_37.md) · [설계](../../architecture/ADR-0037-document-model.md) · [이전 절차](../../architecture/SOLO_37_MIGRATION.md)

**PLAN / NOT TESTED** · MEDIUM · 설계 기준 b935feb171c3830940c2df2e7e2db62c6c43310a · 착수 시 최신 SHA로 갱신한다. 선행 [#38](ISSUE_38.md).

기존 react-markdown/remark-gfm 표시와 #20 결과를 대조한다. 지원 구문은 의미 왕복, 범위 밖 구문은 원문 유지 경로로 보낸다.

## 실행 범위

- 담당은 Solo 단일 작성자다. 예정 범위는 `solo/document/markdown, tests/codec`이다. 공통 파일 변경은 선행 결과를 병합한 뒤 한 명만 수행한다.
- REUSE_DECISION · #20 F06 손실과 skipHtml, M1·M2 원문 자료.
- UI_POLICY_RESULT · 직접 화면 변경 없음. API 변화는 후속 소비자 검증에 연결한다.
- TEST_LIFECYCLE_REVIEW · 기존 회귀를 유지하고 [V02](../../architecture/SOLO_37_VALIDATION.md#v02)를 검증 목록에 등록한다. 원문/의미 대조표와 손실 분류별 검증 결과를 남긴다.

## 인수 조건

- [ ] Markdown으로 표현할 수 없는 서식은 별도 형식 `*.bmdoc.json`에 보존하고, Markdown으로 내보낼 때 손실을 항목별로 고지한다.
- [ ] 원문 바이트 보존과 JSON 의미 동등성을 별도로 판정하고 파서 버전·경고 위치·이유를 기록한다.
- [ ] HTML·각주·참조 링크·복합 표와 변환 오류에서 원문 다운로드 및 기존 읽기 경로가 유지된다.
- [ ] 서식 손실이 있는 Markdown은 원본을 덮어쓸 수 없고, 명시적 별도 내보내기만 허용한다.
- [ ] 검사·실패·재검사·미실행 및 사용자 안내를 실제 결과로 갱신한다.

LOCAL_ONLY / SINGLE 시작. 구현·검증 시 환경과 source, 범위별 명령 및 횟수·시간·근거·위임 여부를 이 파일에 기록한다. 실행 전에는 미측정이다. [실패 원장 연결](../../REGRESSION_INDEX.md)과 #37의 별도 승인 조건을 유지한다.
