# #49 · 제목 기반 문서 개요와 편집·보기 전체 화면

> **Owner FINAL · 2026-12-21 · V13 · 4/4**
>
> 중복 제목과 계층 건너뛰기, 변경·삭제·실행 취소, 공유 제목 80개의 스크롤 복귀, 전체 화면 거부·Esc·회전과 호스트 격리를 확인했다.
>
> Owner가 이 이슈의 구현 및 검증 결과를 최종 수용했다. 기존 미검증 항목, #24 실측과 #26~28 후보 편입 조건을 유지한다. [통합 판정표](ISSUE_59.md#2026-12-21-인수-검토) · [검토 근거](../../../solo/tests/editor/browser.py)

[GitHub 원본](https://github.com/planner77/bm_webeditor/issues/49) · [상위 계획과 공통 실행 조건](ISSUE_37.md) · [설계](../../architecture/ADR-0037-document-model.md) · [이전 절차](../../architecture/SOLO_37_MIGRATION.md)

**LOCAL_VERIFIED · OPEN** · MEDIUM · 설계 기준 b935feb171c3830940c2df2e7e2db62c6c43310a · 최신 구현 지문은 아래 실행 기록에서 확인한다. 선행 [#43](ISSUE_43.md), [#45](ISSUE_45.md).

문서 트리와 구분된 H1~H6 개요를 편집·미리보기·공유 읽기에 적용한다. 기본값은 앱 내부 전체 화면으로 하고 허용된 환경에서 브라우저 전체 화면도 제공한다.

## 실행 범위

- 담당은 Solo 단일 작성자다. 예정 범위는 `solo/editor/outline, React 레이아웃, 공유 뷰 및 브라우저 검사`이다. 공통 파일 변경은 선행 결과를 병합한 뒤 한 명만 수행한다.
- REUSE_DECISION · #43 편집 상태와 #45 공개 렌더링 및 기존 5개 폭 검사.
- UI_POLICY_RESULT · DESIGN UX-01~08 및 ADR-0037 화면 계획을 적용하고 변경 전후 실제 브라우저 증거를 비교한다.
- TEST_LIFECYCLE_REVIEW · 기존 회귀를 유지하고 [V13](../../architecture/SOLO_37_VALIDATION.md#v13)를 검증 목록에 등록한다. 5개 화면 폭·키보드·중복 제목·읽기 전용·호스트 격리 결과를 남긴다.

## 인수 조건

- [x] 동일한 제목, 단계 건너뛰기, 이름·순서 변경과 삭제 시 개요 계층·현재 위치·이동 결과가 정확하다. 코드 블록과 숨긴 원문은 제외한다.
- [x] 편집과 읽기 각각 전체 화면 진입·해제·Esc·거부·화면 회전 후 원래 패널·선택·스크롤·초안·undo를 보존한다. 조합 중 전환을 유예한다.
- [x] 고정 공유 버전의 공개 제목만 표시한다. 임베드 시 인스턴스 범위·호스트 허가와 포커스 복귀를 확인하고 외부 화면을 임의로 점유하지 않는다.
- [x] 검사·실패·재검사·미실행 및 사용자 안내를 실제 결과로 갱신한다.

LOCAL_ONLY / SINGLE 시작. 구현·검증 시 환경과 source, 범위별 명령 및 횟수·시간·근거·위임 여부를 이 파일에 기록한다. 실행 전에는 미측정이다. [실패 원장 연결](../../REGRESSION_INDEX.md)과 #37의 별도 승인 조건을 유지한다.

## #37 연계 구현 착수
LOCAL_ONLY · SINGLE 분석 및 Manager 단일 작성, HIGH 영향 통합 후 독립 읽기 전용 QA. 기준 c46510e13f0de2e7362c718432a1af0916017db1. 위 AC·재사용·회귀와 [공통 화면 계획 및 경계](../../architecture/SOLO_37_EDITOR.md) 적용. 합성 M1/M2/R1/D1·Chromium·격리 Docker, Solo 전체 및 이 Issue의 브라우저·음성 검사와 라이선스·공급망 대조. 기존 실패 보존. #48 통합 전까지, 실제 배포·선정·게시·종료 제외.


## V13 로컬 인수 근거

M2의 H1,2,4,3,5,6,1과 중복 3개 이동, 제목 변경·삭제·재배치·undo, 접힘·회전과 80개 제목의 공유 스크롤 복귀를 확인했다. 5개 폭, 거절·해제, 대화상자 Esc와 임베드 허가를 대조했다. [직접 검사](../../../solo/tests/editor/browser.py) · [공통 검사와 지문](ISSUE_37.md) · [상태·손실·복구점 대조](../../architecture/SOLO_37_EDITOR.md) · [실패 및 재검사](../../ISSUE_37_FAILURE_ANALYSIS.md) I37-F06, I37-F08.

소스 55e3ae2659d7d6e6059afcaab18a25c4815696ac, LOCAL_ONLY, SINGLE 분석 후 공통 변경 HIGH로 MULTI. Manager 단일 작성·실행, bm_qa 독립 읽기 전용 검토. 중복 실행 없이 [상위 실행 기록](ISSUE_37.md)의 동일 소스·환경·fixture·명령·시간·호출·미검증을 적용한다. [사용자 절차](../../../solo/README.md) · [운영 제한](../../../solo/OPERATIONS.md) · [호스트 예](../../../solo/hosts/README.md). Owner FINAL 대기, #48 통합·운영 전환은 별도다.
