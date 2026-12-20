# #38 · 공통 JSON v1 스키마와 독립 검증 자료 확정

[GitHub 원본](https://github.com/planner77/bm_webeditor/issues/38) · [상위 계획과 공통 실행 조건](ISSUE_37.md) · [설계](../../architecture/ADR-0037-document-model.md) · [이전 절차](../../architecture/SOLO_37_MIGRATION.md)

**PLAN / NOT TESTED** · HIGH · 설계 기준 b935feb171c3830940c2df2e7e2db62c6c43310a · 착수 시 최신 SHA로 갱신한다. 선행 없음.

엔진·React·DB에 의존하지 않는 문서 계약과 실행 가능한 JSON Schema, 의미 검증기, 수작업 기대값을 작성한다. #17의 표와 문서 버전은 구분한다.

## 실행 범위

- 담당은 Solo 단일 작성자다. 예정 범위는 `solo/document/model, schema, tests/model`이다. 공통 파일 변경은 선행 결과를 병합한 뒤 한 명만 수행한다.
- REUSE_DECISION · #17 표 좌표 계약, #20 JSON 결과와 Solo의 기존 필드 한도.
- UI_POLICY_RESULT · 직접 화면 변경 없음. API 변화는 후속 소비자 검증에 연결한다.
- TEST_LIFECYCLE_REVIEW · 기존 회귀를 유지하고 [V01](../../architecture/SOLO_37_VALIDATION.md#v01)를 검증 목록에 등록한다. 스키마·예제 묶음·독립 기대값·오류 코드 표를 남긴다.

## 인수 조건

- [ ] 서식 원본 형식 `bm.document`와 교환 파일 `*.bmdoc.json`의 식별자·스키마 버전·메타데이터 및 자산 참조 한계를 고정한다.
- [ ] 블록 ID·마크·스타일·표 점유 격자·자산 참조와 포맷 버전을 검증한다.
- [ ] 알 수 없는 필드와 스키마, 중복 ID, 잘못된 병합, 외부 실행 속성, 한도 초과를 조용히 제거하지 않는다.
- [ ] 정규 직렬화 재실행 결과가 같고 입력 객체가 바뀌지 않는다. 다른 엔진에 대한 import 0건을 확인한다.
- [ ] 검사·실패·재검사·미실행 및 사용자 안내를 실제 결과로 갱신한다.

LOCAL_ONLY / SINGLE 시작. 구현·검증 시 환경과 source, 범위별 명령 및 횟수·시간·근거·위임 여부를 이 파일에 기록한다. 실행 전에는 미측정이다. [실패 원장 연결](../../REGRESSION_INDEX.md)과 #37의 별도 승인 조건을 유지한다.
