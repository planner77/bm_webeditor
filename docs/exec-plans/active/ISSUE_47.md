# #47 · React와 Web Component 재사용 계약 및 호스트 검증

> **Owner FINAL · 2026-12-21 · V11 · 5/5**
>
> 두 호스트의 저장 결과·이벤트·권한과 초점 복귀를 대조했다. 호스트별 동시 5개, 연결·해제 100회에서 추가 리스너·타이머 잔류 0건이다. SDK 게시와 사내 호스트 도입은 별도다.
>
> Owner가 이 이슈의 구현 및 검증 결과를 최종 수용했다. 기존 미검증 항목, #24 실측과 #26~28 후보 편입 조건을 유지한다. [통합 판정표](ISSUE_59.md#2026-12-21-인수-검토) · [검토 근거](../../../solo/tests/editor/host.py)

[GitHub 원본](https://github.com/planner77/bm_webeditor/issues/47) · [상위 계획과 공통 실행 조건](ISSUE_37.md) · [설계](../../architecture/ADR-0037-document-model.md) · [이전 절차](../../architecture/SOLO_37_MIGRATION.md)

**LOCAL_VERIFIED · OPEN** · HIGH · 설계 기준 b935feb171c3830940c2df2e7e2db62c6c43310a · 최신 구현 지문은 아래 실행 기록에서 확인한다. 선행 [#42](ISSUE_42.md), [#43](ISSUE_43.md), [#44](ISSUE_44.md), [#45](ISSUE_45.md), [#46](ISSUE_46.md), [#49](ISSUE_49.md).

공통 편집 세션 한 개를 React와 Custom Element로 노출하는 로컬 검증 앱을 만든다. 배포용 SDK와 최종 선정은 #25에서 다룬다.

## 실행 범위

- 담당은 Solo 단일 작성자다. 예정 범위는 `solo/editor/public, hosts/react, hosts/plain, tests/host`이다. 공통 파일 변경은 선행 결과를 병합한 뒤 한 명만 수행한다.
- REUSE_DECISION · #43 React 및 #49 개요 기능을 재사용하고 이중 구현을 금지.
- UI_POLICY_RESULT · DESIGN UX-01~08 및 ADR-0037 화면 계획을 적용하고 변경 전후 실제 브라우저 증거를 비교한다.
- TEST_LIFECYCLE_REVIEW · 기존 회귀를 유지하고 [V11](../../architecture/SOLO_37_VALIDATION.md#v11)를 검증 목록에 등록한다. 공개 타입·호환 정책·React 및 일반 HTML 검증 사례를 남긴다.

## 인수 조건

- [x] 호스트가 허용한 범위 안에서 #49 개요·전체 화면·Esc와 포커스 복귀를 확인한다.
- [x] 저장·AI·자산 서비스는 호스트가 주입한다. 외부에 인증값·DB·서버 주소를 내장하지 않는다.
- [x] 동일 fixture에서 두 호스트의 JSON·이벤트·읽기 전용 상태가 일치한다. Shadow DOM의 팝업·포커스·IME·전역 CSS 격리를 확인한다.
- [x] 한 화면 5개 인스턴스와 100회 연결/해제에서 교차 이벤트·중복 등록·잔존 리스너가 없다. iframe은 사용하지 않는다.
- [x] 검사·실패·재검사·미실행 및 사용자 안내를 실제 결과로 갱신한다.

LOCAL_ONLY / SINGLE 시작. 구현·검증 시 환경과 source, 범위별 명령 및 횟수·시간·근거·위임 여부를 이 파일에 기록한다. 실행 전에는 미측정이다. [실패 원장 연결](../../REGRESSION_INDEX.md)과 #37의 별도 승인 조건을 유지한다.

## #37 연계 구현 착수
LOCAL_ONLY · SINGLE 분석 및 Manager 단일 작성, HIGH 영향 통합 후 독립 읽기 전용 QA. 기준 c46510e13f0de2e7362c718432a1af0916017db1. 위 AC·재사용·회귀와 [공통 화면 계획 및 경계](../../architecture/SOLO_37_EDITOR.md) 적용. 합성 M1/M2/R1/D1·Chromium·격리 Docker, Solo 전체 및 이 Issue의 브라우저·음성 검사와 라이선스·공급망 대조. 기존 실패 보존. #48 통합 전까지, 실제 배포·선정·게시·종료 제외.


## V11 로컬 인수 근거

React와 일반 HTML의 R1 저장 트리와 공개 이벤트가 일치했다. 호스트별 동시 5개, 연결·해제 100회에서 추가 리스너·타이머 잔류 0건. 호스트 교체·거부·충돌·읽기 제한과 실제 IBus 표 입력을 확인했다. [직접 검사](../../../solo/tests/editor/host.py) · [공통 검사와 지문](ISSUE_37.md) · [상태·손실·복구점 대조](../../architecture/SOLO_37_EDITOR.md) · [실패 및 재검사](../../ISSUE_37_FAILURE_ANALYSIS.md) I37-F04, I37-B02.

소스 55e3ae2659d7d6e6059afcaab18a25c4815696ac, LOCAL_ONLY, SINGLE 분석 후 공통 변경 HIGH로 MULTI. Manager 단일 작성·실행, bm_qa 독립 읽기 전용 검토. 중복 실행 없이 [상위 실행 기록](ISSUE_37.md)의 동일 소스·환경·fixture·명령·시간·호출·미검증을 적용한다. [사용자 절차](../../../solo/README.md) · [운영 제한](../../../solo/OPERATIONS.md) · [호스트 예](../../../solo/hosts/README.md). Owner FINAL 대기, #48 통합·운영 전환은 별도다.
