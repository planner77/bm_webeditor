# #47 · React와 Web Component 재사용 계약 및 호스트 검증

[GitHub 원본](https://github.com/planner77/bm_webeditor/issues/47) · [상위 계획과 공통 실행 조건](ISSUE_37.md) · [설계](../../architecture/ADR-0037-document-model.md) · [이전 절차](../../architecture/SOLO_37_MIGRATION.md)

**PLAN / NOT TESTED** · HIGH · 설계 기준 b935feb171c3830940c2df2e7e2db62c6c43310a · 착수 시 최신 SHA로 갱신한다. 선행 [#42](ISSUE_42.md), [#43](ISSUE_43.md), [#44](ISSUE_44.md), [#45](ISSUE_45.md), [#46](ISSUE_46.md), [#49](ISSUE_49.md).

공통 편집 세션 한 개를 React와 Custom Element로 노출하는 로컬 검증 앱을 만든다. 배포용 SDK와 최종 선정은 #25에서 다룬다.

## 실행 범위

- 담당은 Solo 단일 작성자다. 예정 범위는 `solo/editor/public, hosts/react, hosts/plain, tests/host`이다. 공통 파일 변경은 선행 결과를 병합한 뒤 한 명만 수행한다.
- REUSE_DECISION · #43 React 및 #49 개요 기능을 재사용하고 이중 구현을 금지.
- UI_POLICY_RESULT · DESIGN UX-01~08 및 ADR-0037 화면 계획을 적용하고 변경 전후 실제 브라우저 증거를 비교한다.
- TEST_LIFECYCLE_REVIEW · 기존 회귀를 유지하고 [V11](../../architecture/SOLO_37_VALIDATION.md#v11)를 검증 목록에 등록한다. 공개 타입·호환 정책·React 및 일반 HTML 검증 사례를 남긴다.

## 인수 조건

- [ ] 호스트가 허용한 범위 안에서 #49 개요·전체 화면·Esc와 포커스 복귀를 확인한다.
- [ ] 저장·AI·자산 서비스는 호스트가 주입한다. 외부에 인증값·DB·서버 주소를 내장하지 않는다.
- [ ] 동일 fixture에서 두 호스트의 JSON·이벤트·읽기 전용 상태가 일치한다. Shadow DOM의 팝업·포커스·IME·전역 CSS 격리를 확인한다.
- [ ] 한 화면 5개 인스턴스와 100회 연결/해제에서 교차 이벤트·중복 등록·잔존 리스너가 없다. iframe은 사용하지 않는다.
- [ ] 검사·실패·재검사·미실행 및 사용자 안내를 실제 결과로 갱신한다.

LOCAL_ONLY / SINGLE 시작. 구현·검증 시 환경과 source, 범위별 명령 및 횟수·시간·근거·위임 여부를 이 파일에 기록한다. 실행 전에는 미측정이다. [실패 원장 연결](../../REGRESSION_INDEX.md)과 #37의 별도 승인 조건을 유지한다.
