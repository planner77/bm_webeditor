# #48 · 통합 회귀·이전 리허설 및 운영 전환 판정

[GitHub 원본](https://github.com/planner77/bm_webeditor/issues/48) · [상위 계획과 공통 실행 조건](ISSUE_37.md) · [설계](../../architecture/ADR-0037-document-model.md) · [이전 절차](../../architecture/SOLO_37_MIGRATION.md)

**PLAN / NOT TESTED** · HIGH · 설계 기준 b935feb171c3830940c2df2e7e2db62c6c43310a · 착수 시 최신 SHA로 갱신한다. 선행 [#41](ISSUE_41.md), [#44](ISSUE_44.md), [#45](ISSUE_45.md), [#46](ISSUE_46.md), [#47](ISSUE_47.md), [#49](ISSUE_49.md).

새 제품 경로가 검증기·배포물에 포함되도록 검사한다. 기존 배포본과 새 후보를 격리 비교하고 검증 결과로 전환 여부를 제안한다.

## 실행 범위

- 담당은 Solo 단일 작성자다. 예정 범위는 `solo/verify.mjs, check-docker.py, Docker 입력 목록, 운영 절차·인수 기록`이다. 공통 파일 변경은 선행 결과를 병합한 뒤 한 명만 수행한다.
- REUSE_DECISION · #34 verify 및 Docker 검사, I34-F05 이미지 재검증 절차.
- UI_POLICY_RESULT · DESIGN UX-01~08 및 ADR-0037 화면 계획을 적용하고 변경 전후 실제 브라우저 증거를 비교한다.
- TEST_LIFECYCLE_REVIEW · 기존 회귀를 유지하고 [V12](../../architecture/SOLO_37_VALIDATION.md#v12) · [V13](../../architecture/SOLO_37_VALIDATION.md#v13)를 검증 목록에 등록한다. 인수표·이미지 및 데이터 복귀 기록·잔여 위험를 남긴다.

## 인수 조건

- [ ] V13 편집·읽기 전체 화면 및 개요, 전용 파일 왕복과 손실 경고를 포함한다.
- [ ] 전체 V01~V13 증거와 실패 원장, 실제 Windows·오프라인·Docker·복원 결과 및 미실행 항목을 취합한다.
- [ ] 읽기 전용 점검, 신규 쓰기 차단·허용 경계와 양쪽 롤백을 리허설한다. 실패나 미승인 시 운영 변경을 막는다.
- [ ] 동일 환경 성능과 새 이미지의 누락·고지·보안 점검, 독립 검토 및 Owner 결정을 기록한다. 게시·운영 전환은 별도 승인이다.
- [ ] 검사·실패·재검사·미실행 및 사용자 안내를 실제 결과로 갱신한다.

LOCAL_ONLY / SINGLE 시작. 구현·검증 시 환경과 source, 범위별 명령 및 횟수·시간·근거·위임 여부를 이 파일에 기록한다. 실행 전에는 미측정이다. [실패 원장 연결](../../REGRESSION_INDEX.md)과 #37의 별도 승인 조건을 유지한다.
