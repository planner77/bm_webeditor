# #43 · React WYSIWYG 작업면과 안전한 모드 전환

[GitHub 원본](https://github.com/planner77/bm_webeditor/issues/43) · [상위 계획과 공통 실행 조건](ISSUE_37.md) · [설계](../../architecture/ADR-0037-document-model.md) · [이전 절차](../../architecture/SOLO_37_MIGRATION.md)

**PLAN / NOT TESTED** · MEDIUM · 설계 기준 b935feb171c3830940c2df2e7e2db62c6c43310a · 착수 시 최신 SHA로 갱신한다. 선행 [#40](ISSUE_40.md), [#42](ISSUE_42.md).

작성·원문·미리보기, 제목과 문단 서식, 목차, 선택·실행 취소, 저장 상태를 구현한다. 본문 DOM은 어댑터가 소유한다.

## 실행 범위

- 담당은 Solo 단일 작성자다. 예정 범위는 `solo/app.jsx, editor/react, style.css, browser.py`이다. 공통 파일 변경은 선행 결과를 병합한 뒤 한 명만 수행한다.
- REUSE_DECISION · #33 미리보기, #34 dialog·IME 회귀와 기존 스타일 토큰.
- UI_POLICY_RESULT · DESIGN UX-01~08 및 ADR-0037 화면 계획을 적용하고 변경 전후 실제 브라우저 증거를 비교한다.
- TEST_LIFECYCLE_REVIEW · 기존 회귀를 유지하고 [V07](../../architecture/SOLO_37_VALIDATION.md#v07)를 검증 목록에 등록한다. 목업 대비 화면 및 키보드·IME 증거, 모드별 상태표를 남긴다.

## 인수 조건

- [ ] 전체 화면과 제목 개요를 #49에서 연결할 수 있도록 동일 편집 인스턴스와 블록 위치 조회 API를 유지한다.
- [ ] 기존 Markdown은 열기만 해서는 형식이나 rev가 바뀌지 않는다. 전환은 비교 후 명시적 새 버전으로 확정한다.
- [ ] 저장 실패와 취소 시 초안·선택을 보존한다. IME 조합 중 단축키와 변환을 실행하지 않는다.
- [ ] 5개 폭과 키보드 탐색, 실제 한글 조합·붙여넣기·undo와 다국어 문서를 검증한다.
- [ ] 검사·실패·재검사·미실행 및 사용자 안내를 실제 결과로 갱신한다.

LOCAL_ONLY / SINGLE 시작. 구현·검증 시 환경과 source, 범위별 명령 및 횟수·시간·근거·위임 여부를 이 파일에 기록한다. 실행 전에는 미측정이다. [실패 원장 연결](../../REGRESSION_INDEX.md)과 #37의 별도 승인 조건을 유지한다.
