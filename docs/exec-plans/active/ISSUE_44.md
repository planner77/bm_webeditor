# #44 · 자동 초안 보존·재시작 복구와 충돌 처리

[GitHub 원본](https://github.com/planner77/bm_webeditor/issues/44) · [상위 계획과 공통 실행 조건](ISSUE_37.md) · [설계](../../architecture/ADR-0037-document-model.md) · [이전 절차](../../architecture/SOLO_37_MIGRATION.md)

**PLAN / NOT TESTED** · HIGH · 설계 기준 b935feb171c3830940c2df2e7e2db62c6c43310a · 착수 시 최신 SHA로 갱신한다. 선행 [#40](ISSUE_40.md), [#43](ISSUE_43.md).

명시적 저장과 초안을 분리하고 사용자·문서·탭별 baseRev와 순번을 추적한다. 미저장 신규 문서도 포함한다.

## 실행 범위

- 담당은 Solo 단일 작성자다. 예정 범위는 `solo/drafts, store 및 편집 세션 연계`이다. 공통 파일 변경은 선행 결과를 병합한 뒤 한 명만 수행한다.
- REUSE_DECISION · #33 충돌·재로그인·초안 보존 경고, I3-F10 저장 실패.
- UI_POLICY_RESULT · DESIGN UX-01~08 및 ADR-0037 화면 계획을 적용하고 변경 전후 실제 브라우저 증거를 비교한다.
- TEST_LIFECYCLE_REVIEW · 기존 회귀를 유지하고 [V08](../../architecture/SOLO_37_VALIDATION.md#v08)를 검증 목록에 등록한다. 장애 주입별 복구점과 정식 버전·초안·공유 건수를 남긴다.

## 인수 조건

- [ ] 초안 저장이 정식 버전·공유·검색·모델 요청을 만들지 않는다. 저장 완료 확인 후 해당 순번만 정리한다.
- [ ] 네트워크 단절·세션 만료·조합 입력·탭 경쟁·역순 응답·브라우저 강제 종료 후 복구와 충돌 선택을 검증한다.
- [ ] 더 최신 초안을 덮어쓰지 않으며 복구·폐기·별도 문서로 저장을 구분한다.
- [ ] 검사·실패·재검사·미실행 및 사용자 안내를 실제 결과로 갱신한다.

LOCAL_ONLY / SINGLE 시작. 구현·검증 시 환경과 source, 범위별 명령 및 횟수·시간·근거·위임 여부를 이 파일에 기록한다. 실행 전에는 미측정이다. [실패 원장 연결](../../REGRESSION_INDEX.md)과 #37의 별도 승인 조건을 유지한다.
