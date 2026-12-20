# #40 · 버전별 원본 저장과 동시 편집·복원 API

[GitHub 원본](https://github.com/planner77/bm_webeditor/issues/40) · [상위 계획과 공통 실행 조건](ISSUE_37.md) · [설계](../../architecture/ADR-0037-document-model.md) · [이전 절차](../../architecture/SOLO_37_MIGRATION.md)

**PLAN / NOT TESTED** · HIGH · 설계 기준 b935feb171c3830940c2df2e7e2db62c6c43310a · 착수 시 최신 SHA로 갱신한다. 선행 [#38](ISSUE_38.md), [#39](ISSUE_39.md).

기존 books/versions/links를 유지하고 문서 형식과 페이로드를 분리한다. SQLite 어댑터 뒤로 SQL을 한정한다.

## 실행 범위

- 담당은 Solo 단일 작성자다. 예정 범위는 `solo/store.mjs, database.mjs, server.mjs, backup.mjs`이다. 공통 파일 변경은 선행 결과를 병합한 뒤 한 명만 수행한다.
- REUSE_DECISION · #33 store·backup, #34 DB 인터페이스 및 기존 충돌 검사.
- UI_POLICY_RESULT · 직접 화면 변경 없음. API 변화는 후속 소비자 검증에 연결한다.
- TEST_LIFECYCLE_REVIEW · 기존 회귀를 유지하고 [V03](../../architecture/SOLO_37_VALIDATION.md#v03)를 검증 목록에 등록한다. DDL·API 호환표·실패 주입·비동기 저장소 계약 테스트를 남긴다.

## 인수 조건

- [ ] 한 트랜잭션으로 버전·권위 원본·검색 파생본·현재 버전 갱신을 처리한다. 형식 미인지 클라이언트의 서식 문서 쓰기를 차단한다.
- [ ] 이전 버전 복원은 원본 형식을 보존해 새 rev를 만들고 현재 위치와 기존 공유 대상을 바꾸지 않는다.
- [ ] 오래된 rev, 중복 재시도, 중간 실패, 누락 JSON과 초과 크기에서 부분 저장 0건을 확인한다.
- [ ] 검사·실패·재검사·미실행 및 사용자 안내를 실제 결과로 갱신한다.

LOCAL_ONLY / SINGLE 시작. 구현·검증 시 환경과 source, 범위별 명령 및 횟수·시간·근거·위임 여부를 이 파일에 기록한다. 실행 전에는 미측정이다. [실패 원장 연결](../../REGRESSION_INDEX.md)과 #37의 별도 승인 조건을 유지한다.
