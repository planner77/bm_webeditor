# #42 · 편집 엔진 어댑터와 입출력 계약 검증

[GitHub 원본](https://github.com/planner77/bm_webeditor/issues/42) · [상위 계획과 공통 실행 조건](ISSUE_37.md) · [설계](../../architecture/ADR-0037-document-model.md) · [이전 절차](../../architecture/SOLO_37_MIGRATION.md)

**PLAN / NOT TESTED** · HIGH · 설계 기준 b935feb171c3830940c2df2e7e2db62c6c43310a · 착수 시 최신 SHA로 갱신한다. 선행 [#38](ISSUE_38.md), [#39](ISSUE_39.md).

#13·#20 DOC-A를 격리 검증 대상으로 재사용한다. 구현 후보와 최종 엔진 선정은 구분한다. 후보별 OSS·lock·고지·보안 검토 후에만 제품에 도입한다.

## 실행 범위

- 담당은 Solo 단일 작성자다. 예정 범위는 `solo/editor/adapter, tests/adapter`이다. 공통 파일 변경은 선행 결과를 병합한 뒤 한 명만 수행한다.
- REUSE_DECISION · #13 DOC-A와 #20 export 결과. 후보별 편입 제한 유지.
- UI_POLICY_RESULT · DESIGN UX-01~08 및 ADR-0037 화면 계획을 적용하고 변경 전후 실제 브라우저 증거를 비교한다.
- TEST_LIFECYCLE_REVIEW · 기존 회귀를 유지하고 [V06](../../architecture/SOLO_37_VALIDATION.md#v06)를 검증 목록에 등록한다. 후보별 매핑·손실·의존성 검토와 적용 가능 범위를 남긴다.

## 인수 조건

- [ ] load, snapshot, command, subscribe, setReadOnly, destroy 및 capability 계약을 가짜 엔진과 허용 후보에서 검증한다.
- [ ] 지원 블록과 마크는 왕복 시 ID·순서·의미가 일치한다. 미지원 노드는 안전하게 읽고 저장을 차단한다.
- [ ] 모델에 엔진 상태가 유출되지 않고 반복 mount/unmount 후 리스너가 남지 않는다. #24~#28 조건은 유지한다.
- [ ] 검사·실패·재검사·미실행 및 사용자 안내를 실제 결과로 갱신한다.

LOCAL_ONLY / SINGLE 시작. 구현·검증 시 환경과 source, 범위별 명령 및 횟수·시간·근거·위임 여부를 이 파일에 기록한다. 실행 전에는 미측정이다. [실패 원장 연결](../../REGRESSION_INDEX.md)과 #37의 별도 승인 조건을 유지한다.
