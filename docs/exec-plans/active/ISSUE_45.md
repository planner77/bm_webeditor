# #45 · 공유·검색·내보내기·AI의 버전별 렌더링

> **Owner FINAL · 2026-12-21 · V09 · 5/5**
>
> 고정 버전 공유와 회수, 검색 범위, 단일 버전 .bmdoc.json 왕복과 모의 AI 문맥 4개 조합을 검증했다. #50~58의 후속 기능은 별도 수용됐고 운영 모델은 미설정이다.
>
> Owner가 이 이슈의 구현 및 검증 결과를 최종 수용했다. 기존 미검증 항목, #24 실측과 #26~28 후보 편입 조건을 유지한다. [통합 판정표](ISSUE_59.md#2026-12-21-인수-검토) · [검토 근거](../../../solo/tests/editor/contracts.test.mjs)

[GitHub 원본](https://github.com/planner77/bm_webeditor/issues/45) · [상위 계획과 공통 실행 조건](ISSUE_37.md) · [설계](../../architecture/ADR-0037-document-model.md) · [이전 절차](../../architecture/SOLO_37_MIGRATION.md)

**LOCAL_VERIFIED · OPEN** · HIGH · 설계 기준 b935feb171c3830940c2df2e7e2db62c6c43310a · 최신 구현 지문은 아래 실행 기록에서 확인한다. 선행 [#39](ISSUE_39.md), [#40](ISSUE_40.md).

하나의 형식 판별기로 Markdown 원본과 JSON 원본의 표시·검색·내보내기·AI 입력을 분기한다. 기존 공개 권한 경계를 보존한다.

## 실행 범위

- 담당은 Solo 단일 작성자다. 예정 범위는 `solo/document/views, context.mjs, ai.mjs, server.mjs, 공유 화면`이다. 공통 파일 변경은 선행 결과를 병합한 뒤 한 명만 수행한다.
- REUSE_DECISION · #33 고정 링크, #34 선택 문맥·모의 모델과 공개 필드 검사.
- UI_POLICY_RESULT · DESIGN UX-01~08 및 ADR-0037 화면 계획을 적용하고 변경 전후 실제 브라우저 증거를 비교한다.
- TEST_LIFECYCLE_REVIEW · 기존 회귀를 유지하고 [V09](../../architecture/SOLO_37_VALIDATION.md#v09)를 검증 목록에 등록한다. 모의 요청 필드·독립 방문자 네트워크 검사·버전별 출력 매트릭스를 남긴다.

## 인수 조건

- [x] `*.bmdoc.json` 내보내기→새 문서 재입력 시 글꼴·병합·배치·제목 ID와 의미가 유지되고 과거 이력·권한·공유 키는 포함되지 않는다.
- [x] 공유는 링크가 고정한 버전의 표시 정보만 사용한다. 비공개 경로·태그·자산·원시 JSON·후속 변경은 전달되지 않는다.
- [x] Markdown·구조화 JSON 내보내기와 재입력 결과를 비교한다. 렌더링·입력·AI 제안에서 실행성 HTML과 외부 자동 요청을 막는다.
- [x] #34의 추가 문맥은 매번 기본 해제한다. 검색과 AI의 입력 범위·크기·미지원 처리 및 초안과 다른 버전 구분을 검증한다.
- [x] 검사·실패·재검사·미실행 및 사용자 안내를 실제 결과로 갱신한다.

LOCAL_ONLY / SINGLE 시작. 구현·검증 시 환경과 source, 범위별 명령 및 횟수·시간·근거·위임 여부를 이 파일에 기록한다. 실행 전에는 미측정이다. [실패 원장 연결](../../REGRESSION_INDEX.md)과 #37의 별도 승인 조건을 유지한다.

## #37 연계 구현 착수
LOCAL_ONLY · SINGLE 분석 및 Manager 단일 작성, HIGH 영향 통합 후 독립 읽기 전용 QA. 기준 c46510e13f0de2e7362c718432a1af0916017db1. 위 AC·재사용·회귀와 [공통 화면 계획 및 경계](../../architecture/SOLO_37_EDITOR.md) 적용. 합성 M1/M2/R1/D1·Chromium·격리 Docker, Solo 전체 및 이 Issue의 브라우저·음성 검사와 라이선스·공급망 대조. 기존 실패 보존. #48 통합 전까지, 실제 배포·선정·게시·종료 제외.


## V09 로컬 인수 근거

독립 방문자 두 형식의 고정·교체·회수·만료·휴지통을 검증했다. 모의 모델 4개 조합, 검색 범위와 크기, R1 단일 버전 파일 대조 및 잘못된 입력 거부·외부 요청 0건을 확인했다. [직접 검사](../../../solo/tests/editor/browser.py) · [공통 검사와 지문](ISSUE_37.md) · [상태·손실·복구점 대조](../../architecture/SOLO_37_EDITOR.md) · [실패 및 재검사](../../ISSUE_37_FAILURE_ANALYSIS.md) I37-F09, I37-F10.

소스 55e3ae2659d7d6e6059afcaab18a25c4815696ac, LOCAL_ONLY, SINGLE 분석 후 공통 변경 HIGH로 MULTI. Manager 단일 작성·실행, bm_qa 독립 읽기 전용 검토. 중복 실행 없이 [상위 실행 기록](ISSUE_37.md)의 동일 소스·환경·fixture·명령·시간·호출·미검증을 적용한다. [사용자 절차](../../../solo/README.md) · [운영 제한](../../../solo/OPERATIONS.md) · [호스트 예](../../../solo/hosts/README.md). Owner FINAL 대기, #48 통합·운영 전환은 별도다.
