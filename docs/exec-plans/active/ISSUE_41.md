# #41 · 기존 전 버전 무손실 이전 도구 및 복귀 리허설

[GitHub 원본](https://github.com/planner77/bm_webeditor/issues/41) · [상위 계획과 공통 실행 조건](ISSUE_37.md) · [설계](../../architecture/ADR-0037-document-model.md) · [이전 절차](../../architecture/SOLO_37_MIGRATION.md)

**PLAN / NOT TESTED** · HIGH · 설계 기준 b935feb171c3830940c2df2e7e2db62c6c43310a · 착수 시 최신 SHA로 갱신한다. 선행 [#40](ISSUE_40.md).

읽기 전용 조사, 독립 백업, 새 복제본에만 이전, 전수 대조, 중단 재개, 롤백 절차를 구현한다. 실제 운영 DB 실행은 제외한다.

## 실행 범위

- 담당은 Solo 단일 작성자다. 예정 범위는 `solo/migration, tests/migration, solo/OPERATIONS.md`이다. 공통 파일 변경은 선행 결과를 병합한 뒤 한 명만 수행한다.
- REUSE_DECISION · #34 backup·restore, I33-F04 및 I34-B01 복구 절차.
- UI_POLICY_RESULT · 직접 화면 변경 없음. API 변화는 후속 소비자 검증에 연결한다.
- TEST_LIFECYCLE_REVIEW · 기존 회귀를 유지하고 [V04](../../architecture/SOLO_37_VALIDATION.md#v04) · [V05](../../architecture/SOLO_37_VALIDATION.md#v05)를 검증 목록에 등록한다. 비공개 전수 대조 기록과 정제된 건수·복귀 시간·검토 서명를 남긴다.

## 인수 조건

- [ ] 현재·과거·휴지통 전 행의 키·저장값·본문 바이트와 관계·공유 지문이 일치한다. 원문 유지 건수와 이유를 별도로 보고한다.
- [ ] 강제 종료·재실행·원본 변경·디스크 오류·고의 훼손에서 중복 0건과 잘못된 승인 0건을 확인한다.
- [ ] 일반 이전의 링크 유지와 재해 복구의 전체 폐기, 신규 JSON 쓰기 전후의 서로 다른 복귀 절차를 실증한다.
- [ ] 검사·실패·재검사·미실행 및 사용자 안내를 실제 결과로 갱신한다.

LOCAL_ONLY / SINGLE 시작. 구현·검증 시 환경과 source, 범위별 명령 및 횟수·시간·근거·위임 여부를 이 파일에 기록한다. 실행 전에는 미측정이다. [실패 원장 연결](../../REGRESSION_INDEX.md)과 #37의 별도 승인 조건을 유지한다.
