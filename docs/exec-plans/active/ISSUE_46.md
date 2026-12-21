# #46 · 병합 표·Excel 클립보드와 이미지 참조 보존

> **Owner FINAL · 2026-12-21 · V10 · 4/4**
>
> 2×2 병합과 셀 서식·표시값, 수식 비실행 및 버전별 참조 보호를 확인했다. HTML·TSV는 합성 입력으로 검증했다. 실제 Excel 양방향의 값·병합·서식 손실은 #24에서 실측해야 한다.
>
> Owner가 이 이슈의 구현 및 검증 결과를 최종 수용했다. 기존 미검증 항목, #24 실측과 #26~28 후보 편입 조건을 유지한다. [통합 판정표](ISSUE_59.md#2026-12-21-인수-검토) · [검토 근거](../../../solo/tests/editor/contracts.test.mjs)

[GitHub 원본](https://github.com/planner77/bm_webeditor/issues/46) · [상위 계획과 공통 실행 조건](ISSUE_37.md) · [설계](../../architecture/ADR-0037-document-model.md) · [이전 절차](../../architecture/SOLO_37_MIGRATION.md)

**LOCAL_VERIFIED · OPEN** · HIGH · 설계 기준 b935feb171c3830940c2df2e7e2db62c6c43310a · 최신 구현 지문은 아래 실행 기록에서 확인한다. 선행 [#42](ISSUE_42.md), [#43](ISSUE_43.md), [#45](ISSUE_45.md).

#12·#13·#17·#20의 중립 표 및 자산 검사를 재사용한다. 문서 버전과 표 Snapshot/Revision을 별도로 추적한다. 전체 첨부 서비스와 수식 계산은 제외한다.

## 실행 범위

- 담당은 Solo 단일 작성자다. 예정 범위는 `solo/editor/table, clipboard, assets 계약과 브라우저 검사`이다. 공통 파일 변경은 선행 결과를 병합한 뒤 한 명만 수행한다.
- REUSE_DECISION · #12 Clipboard, #13 셀 서식, #17 표 참조, #20 자산.
- UI_POLICY_RESULT · DESIGN UX-01~08 및 ADR-0037 화면 계획을 적용하고 변경 전후 실제 브라우저 증거를 비교한다.
- TEST_LIFECYCLE_REVIEW · 기존 회귀를 유지하고 [V10](../../architecture/SOLO_37_VALIDATION.md#v10)를 검증 목록에 등록한다. 격자·자산 참조 대조표, Excel 및 IME 실측 또는 미실행 원장를 남긴다.

## 인수 조건

- [x] 셀 병합·분할·헤더·행열 치수와 서식 및 표시값을 저장·복원한다. 수식은 실행하지 않는다.
- [x] 이미지 참조가 없거나 권한이 없으면 대체 표시하고 자동 다운로드는 차단한다. 버전별 참조의 삭제 방지와 권한을 검증한다.
- [x] HTML/TSV 입력과 Excel 왕복 결과에서 구조·값·서식·손실을 분리한다. 합성 검사와 #24 실제 Windows 관측을 구분한다.
- [x] 검사·실패·재검사·미실행 및 사용자 안내를 실제 결과로 갱신한다.

LOCAL_ONLY / SINGLE 시작. 구현·검증 시 환경과 source, 범위별 명령 및 횟수·시간·근거·위임 여부를 이 파일에 기록한다. 실행 전에는 미측정이다. [실패 원장 연결](../../REGRESSION_INDEX.md)과 #37의 별도 승인 조건을 유지한다.

## #37 연계 구현 착수
LOCAL_ONLY · SINGLE 분석 및 Manager 단일 작성, HIGH 영향 통합 후 독립 읽기 전용 QA. 기준 c46510e13f0de2e7362c718432a1af0916017db1. 위 AC·재사용·회귀와 [공통 화면 계획 및 경계](../../architecture/SOLO_37_EDITOR.md) 적용. 합성 M1/M2/R1/D1·Chromium·격리 Docker, Solo 전체 및 이 Issue의 브라우저·음성 검사와 라이선스·공급망 대조. 기존 실패 보존. #48 통합 전까지, 실제 배포·선정·게시·종료 제외.


## V10 로컬 인수 근거

R1 2×2 병합·셀 서식·표시값과 이미지·첨부·표 참조를 보존하고 부가 목록 손상과 무단 접근을 차단했다. HTML 및 TSV 합성 입력과 실제 IBus 셀 편집을 확인했다. Windows Excel 왕복은 #24 NOT TESTED다. [직접 검사](../../../solo/tests/editor/contracts.test.mjs) · [공통 검사와 지문](ISSUE_37.md) · [상태·손실·복구점 대조](../../architecture/SOLO_37_EDITOR.md) · [실패 및 재검사](../../ISSUE_37_FAILURE_ANALYSIS.md) I37-F03, I37-F05, I37-F09, I37-N01.

소스 55e3ae2659d7d6e6059afcaab18a25c4815696ac, LOCAL_ONLY, SINGLE 분석 후 공통 변경 HIGH로 MULTI. Manager 단일 작성·실행, bm_qa 독립 읽기 전용 검토. 중복 실행 없이 [상위 실행 기록](ISSUE_37.md)의 동일 소스·환경·fixture·명령·시간·호출·미검증을 적용한다. [사용자 절차](../../../solo/README.md) · [운영 제한](../../../solo/OPERATIONS.md) · [호스트 예](../../../solo/hosts/README.md). Owner FINAL 대기, #48 통합·운영 전환은 별도다.
