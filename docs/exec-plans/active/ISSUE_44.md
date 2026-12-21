# #44 · 자동 초안 보존·재시작 복구와 충돌 처리

> **Owner FINAL · 2026-12-21 · V08 · 4/4**
>
> 초안 100회 후 정식 버전과 공유가 각각 1개로 유지됐다. 응답 유실·역순 도착, 두 탭의 복구 경합, 오프라인·재인증과 브라우저 강제 종료 후 복구를 확인했다.
>
> Owner가 이 이슈의 구현 및 검증 결과를 최종 수용했다. 기존 미검증 항목, #24 실측과 #26~28 후보 편입 조건을 유지한다. [통합 판정표](ISSUE_59.md#2026-12-21-인수-검토) · [검토 근거](../../../solo/tests/editor/contracts.test.mjs)

[GitHub 원본](https://github.com/planner77/bm_webeditor/issues/44) · [상위 계획과 공통 실행 조건](ISSUE_37.md) · [설계](../../architecture/ADR-0037-document-model.md) · [이전 절차](../../architecture/SOLO_37_MIGRATION.md)

**LOCAL_VERIFIED · OPEN** · HIGH · 설계 기준 b935feb171c3830940c2df2e7e2db62c6c43310a · 최신 구현 지문은 아래 실행 기록에서 확인한다. 선행 [#40](ISSUE_40.md), [#43](ISSUE_43.md).

명시적 저장과 초안을 분리하고 사용자·문서·탭별 baseRev와 순번을 추적한다. 미저장 신규 문서도 포함한다.

## 실행 범위

- 담당은 Solo 단일 작성자다. 예정 범위는 `solo/drafts, store 및 편집 세션 연계`이다. 공통 파일 변경은 선행 결과를 병합한 뒤 한 명만 수행한다.
- REUSE_DECISION · #33 충돌·재로그인·초안 보존 경고, I3-F10 저장 실패.
- UI_POLICY_RESULT · DESIGN UX-01~08 및 ADR-0037 화면 계획을 적용하고 변경 전후 실제 브라우저 증거를 비교한다.
- TEST_LIFECYCLE_REVIEW · 기존 회귀를 유지하고 [V08](../../architecture/SOLO_37_VALIDATION.md#v08)를 검증 목록에 등록한다. 장애 주입별 복구점과 정식 버전·초안·공유 건수를 남긴다.

## 인수 조건

- [x] 초안 저장이 정식 버전·공유·검색·모델 요청을 만들지 않는다. 저장 완료 확인 후 해당 순번만 정리한다.
- [x] 네트워크 단절·세션 만료·조합 입력·탭 경쟁·역순 응답·브라우저 강제 종료 후 복구와 충돌 선택을 검증한다.
- [x] 더 최신 초안을 덮어쓰지 않으며 복구·폐기·별도 문서로 저장을 구분한다.
- [x] 검사·실패·재검사·미실행 및 사용자 안내를 실제 결과로 갱신한다.

LOCAL_ONLY / SINGLE 시작. 구현·검증 시 환경과 source, 범위별 명령 및 횟수·시간·근거·위임 여부를 이 파일에 기록한다. 실행 전에는 미측정이다. [실패 원장 연결](../../REGRESSION_INDEX.md)과 #37의 별도 승인 조건을 유지한다.

## #37 연계 구현 착수
LOCAL_ONLY · SINGLE 분석 및 Manager 단일 작성, HIGH 영향 통합 후 독립 읽기 전용 QA. 기준 c46510e13f0de2e7362c718432a1af0916017db1. 위 AC·재사용·회귀와 [공통 화면 계획 및 경계](../../architecture/SOLO_37_EDITOR.md) 적용. 합성 M1/M2/R1/D1·Chromium·격리 Docker, Solo 전체 및 이 Issue의 브라우저·음성 검사와 라이선스·공급망 대조. 기존 실패 보존. #48 통합 전까지, 실제 배포·선정·게시·종료 제외.


## V08 로컬 인수 근거

서버 초안 100회 후 rev 1과 공유 1건 유지. 응답 유실 재시도, 지연 응답, 401·오프라인, 두 클라이언트와 동일 초안 복구 경쟁, Chrome 프로세스 강제 종료 후 복구·분리·폐기를 확인했다. [직접 검사](../../../solo/tests/editor/contracts.test.mjs) · [공통 검사와 지문](ISSUE_37.md) · [상태·손실·복구점 대조](../../architecture/SOLO_37_EDITOR.md) · [실패 및 재검사](../../ISSUE_37_FAILURE_ANALYSIS.md) I37-F01, I37-F02, I37-F07, I37-F10.

소스 55e3ae2659d7d6e6059afcaab18a25c4815696ac, LOCAL_ONLY, SINGLE 분석 후 공통 변경 HIGH로 MULTI. Manager 단일 작성·실행, bm_qa 독립 읽기 전용 검토. 중복 실행 없이 [상위 실행 기록](ISSUE_37.md)의 동일 소스·환경·fixture·명령·시간·호출·미검증을 적용한다. [사용자 절차](../../../solo/README.md) · [운영 제한](../../../solo/OPERATIONS.md) · [호스트 예](../../../solo/hosts/README.md). Owner FINAL 대기, #48 통합·운영 전환은 별도다.
