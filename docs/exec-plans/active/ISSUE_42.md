# #42 · 편집 엔진 어댑터와 입출력 계약 검증

> **Owner FINAL · 2026-12-21 · V06 · 4/4**
>
> 가짜 엔진과 허용된 Tiptap에서 문서 ID·의미 왕복, 읽기 전용·미지원 입력 차단과 구독 해제를 확인했다. 비교 후보 최종 선정은 #25에서 다룬다.
>
> Owner가 이 이슈의 구현 및 검증 결과를 최종 수용했다. 기존 미검증 항목, #24 실측과 #26~28 후보 편입 조건을 유지한다. [통합 판정표](ISSUE_59.md#2026-12-21-인수-검토) · [검토 근거](../../../solo/tests/editor/host.py)

[GitHub 원본](https://github.com/planner77/bm_webeditor/issues/42) · [상위 계획과 공통 실행 조건](ISSUE_37.md) · [설계](../../architecture/ADR-0037-document-model.md) · [이전 절차](../../architecture/SOLO_37_MIGRATION.md)

**LOCAL_VERIFIED · OPEN** · HIGH · 설계 기준 b935feb171c3830940c2df2e7e2db62c6c43310a · 최신 구현 지문은 아래 실행 기록에서 확인한다. 선행 [#38](ISSUE_38.md), [#39](ISSUE_39.md).

#13·#20 DOC-A를 격리 검증 대상으로 재사용한다. 구현 후보와 최종 엔진 선정은 구분한다. 후보별 OSS·lock·고지·보안 검토 후에만 제품에 도입한다.

## 실행 범위

- 담당은 Solo 단일 작성자다. 예정 범위는 `solo/editor/adapter, tests/adapter`이다. 공통 파일 변경은 선행 결과를 병합한 뒤 한 명만 수행한다.
- REUSE_DECISION · #13 DOC-A와 #20 export 결과. 후보별 편입 제한 유지.
- UI_POLICY_RESULT · DESIGN UX-01~08 및 ADR-0037 화면 계획을 적용하고 변경 전후 실제 브라우저 증거를 비교한다.
- TEST_LIFECYCLE_REVIEW · 기존 회귀를 유지하고 [V06](../../architecture/SOLO_37_VALIDATION.md#v06)를 검증 목록에 등록한다. 후보별 매핑·손실·의존성 검토와 적용 가능 범위를 남긴다.

## 인수 조건

- [x] load, snapshot, command, subscribe, setReadOnly, destroy 및 capability 계약을 가짜 엔진과 허용 후보에서 검증한다.
- [x] 지원 블록과 마크는 왕복 시 ID·순서·의미가 일치한다. 미지원 노드는 안전하게 읽고 저장을 차단한다.
- [x] 모델에 엔진 상태가 유출되지 않고 반복 mount/unmount 후 리스너가 남지 않는다. #24~#28 조건은 유지한다.
- [x] 검사·실패·재검사·미실행 및 사용자 안내를 실제 결과로 갱신한다.

LOCAL_ONLY / SINGLE 시작. 구현·검증 시 환경과 source, 범위별 명령 및 횟수·시간·근거·위임 여부를 이 파일에 기록한다. 실행 전에는 미측정이다. [실패 원장 연결](../../REGRESSION_INDEX.md)과 #37의 별도 승인 조건을 유지한다.

## #37 연계 구현 착수
LOCAL_ONLY · SINGLE 분석 및 Manager 단일 작성, HIGH 영향 통합 후 독립 읽기 전용 QA. 기준 c46510e13f0de2e7362c718432a1af0916017db1. 위 AC·재사용·회귀와 [공통 화면 계획 및 경계](../../architecture/SOLO_37_EDITOR.md) 적용. 합성 M1/M2/R1/D1·Chromium·격리 Docker, Solo 전체 및 이 Issue의 브라우저·음성 검사와 라이선스·공급망 대조. 기존 실패 보존. #48 통합 전까지, 실제 배포·선정·게시·종료 제외.


## V06 로컬 인수 근거

가짜 엔진과 DOC-A에서 R1·ADR의 ID·의미 왕복과 구독·읽기 제한·미지원 거부를 대조했다. 다중 문단 변환과 역순 셀 회귀 및 호스트별 100회 해제를 확인했다. [직접 검사](../../../solo/tests/editor/contract.mjs) · [공통 검사와 지문](ISSUE_37.md) · [상태·손실·복구점 대조](../../architecture/SOLO_37_EDITOR.md) · [실패 및 재검사](../../ISSUE_37_FAILURE_ANALYSIS.md) I37-B01, I37-F03.

소스 55e3ae2659d7d6e6059afcaab18a25c4815696ac, LOCAL_ONLY, SINGLE 분석 후 공통 변경 HIGH로 MULTI. Manager 단일 작성·실행, bm_qa 독립 읽기 전용 검토. 중복 실행 없이 [상위 실행 기록](ISSUE_37.md)의 동일 소스·환경·fixture·명령·시간·호출·미검증을 적용한다. [사용자 절차](../../../solo/README.md) · [운영 제한](../../../solo/OPERATIONS.md) · [호스트 예](../../../solo/hosts/README.md). Owner FINAL 대기, #48 통합·운영 전환은 별도다.
