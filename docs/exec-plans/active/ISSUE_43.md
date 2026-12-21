# #43 · React WYSIWYG 작업면과 안전한 모드 전환

> **Owner FINAL · 2026-12-21 · V07 · 5/5**
>
> 5개 화면 폭에서 Markdown 전환 취소·명시 저장, 원문·선택·초안 보존과 재인증을 확인했다. Linux IBus의 한글 조합을 검증했다. Windows 한글 IME는 #24에서 추적한다.
>
> Owner가 이 이슈의 구현 및 검증 결과를 최종 수용했다. 기존 미검증 항목, #24 실측과 #26~28 후보 편입 조건을 유지한다. [통합 판정표](ISSUE_59.md#2026-12-21-인수-검토) · [검토 근거](../../../solo/tests/editor/browser.py)

[GitHub 원본](https://github.com/planner77/bm_webeditor/issues/43) · [상위 계획과 공통 실행 조건](ISSUE_37.md) · [설계](../../architecture/ADR-0037-document-model.md) · [이전 절차](../../architecture/SOLO_37_MIGRATION.md)

**LOCAL_VERIFIED · OPEN** · MEDIUM · 설계 기준 b935feb171c3830940c2df2e7e2db62c6c43310a · 최신 구현 지문은 아래 실행 기록에서 확인한다. 선행 [#40](ISSUE_40.md), [#42](ISSUE_42.md).

작성·원문·미리보기, 제목과 문단 서식, 목차, 선택·실행 취소, 저장 상태를 구현한다. 본문 DOM은 어댑터가 소유한다.

## 실행 범위

- 담당은 Solo 단일 작성자다. 예정 범위는 `solo/app.jsx, editor/react, style.css, browser.py`이다. 공통 파일 변경은 선행 결과를 병합한 뒤 한 명만 수행한다.
- REUSE_DECISION · #33 미리보기, #34 dialog·IME 회귀와 기존 스타일 토큰.
- UI_POLICY_RESULT · DESIGN UX-01~08 및 ADR-0037 화면 계획을 적용하고 변경 전후 실제 브라우저 증거를 비교한다.
- TEST_LIFECYCLE_REVIEW · 기존 회귀를 유지하고 [V07](../../architecture/SOLO_37_VALIDATION.md#v07)를 검증 목록에 등록한다. 목업 대비 화면 및 키보드·IME 증거, 모드별 상태표를 남긴다.

## 인수 조건

- [x] 전체 화면과 제목 개요를 #49에서 연결할 수 있도록 동일 편집 인스턴스와 블록 위치 조회 API를 유지한다.
- [x] 기존 Markdown은 열기만 해서는 형식이나 rev가 바뀌지 않는다. 전환은 비교 후 명시적 새 버전으로 확정한다.
- [x] 저장 실패와 취소 시 초안·선택을 보존한다. IME 조합 중 단축키와 변환을 실행하지 않는다.
- [x] 5개 폭과 키보드 탐색, 실제 한글 조합·붙여넣기·undo와 다국어 문서를 검증한다.
- [x] 검사·실패·재검사·미실행 및 사용자 안내를 실제 결과로 갱신한다.

LOCAL_ONLY / SINGLE 시작. 구현·검증 시 환경과 source, 범위별 명령 및 횟수·시간·근거·위임 여부를 이 파일에 기록한다. 실행 전에는 미측정이다. [실패 원장 연결](../../REGRESSION_INDEX.md)과 #37의 별도 승인 조건을 유지한다.

## #37 연계 구현 착수
LOCAL_ONLY · SINGLE 분석 및 Manager 단일 작성, HIGH 영향 통합 후 독립 읽기 전용 QA. 기준 c46510e13f0de2e7362c718432a1af0916017db1. 위 AC·재사용·회귀와 [공통 화면 계획 및 경계](../../architecture/SOLO_37_EDITOR.md) 적용. 합성 M1/M2/R1/D1·Chromium·격리 Docker, Solo 전체 및 이 Issue의 브라우저·음성 검사와 라이선스·공급망 대조. 기존 실패 보존. #48 통합 전까지, 실제 배포·선정·게시·종료 제외.


## V07 로컬 인수 근거

Markdown 비교 취소는 v1, 전환 저장은 v2, 이전 원문은 유지됐다. 5개 폭에서 다국어 편집, 화면 전환, 저장·실패와 재인증을 확인했다. Linux 실제 IBus 조합과 Ctrl+S 및 undo/redo를 통과했다. [직접 검사](../../../solo/tests/editor/browser.py) · [공통 검사와 지문](ISSUE_37.md) · [상태·손실·복구점 대조](../../architecture/SOLO_37_EDITOR.md) · [실패 및 재검사](../../ISSUE_37_FAILURE_ANALYSIS.md) I37-F02, I37-B02.

소스 55e3ae2659d7d6e6059afcaab18a25c4815696ac, LOCAL_ONLY, SINGLE 분석 후 공통 변경 HIGH로 MULTI. Manager 단일 작성·실행, bm_qa 독립 읽기 전용 검토. 중복 실행 없이 [상위 실행 기록](ISSUE_37.md)의 동일 소스·환경·fixture·명령·시간·호출·미검증을 적용한다. [사용자 절차](../../../solo/README.md) · [운영 제한](../../../solo/OPERATIONS.md) · [호스트 예](../../../solo/hosts/README.md). Owner FINAL 대기, #48 통합·운영 전환은 별도다.
