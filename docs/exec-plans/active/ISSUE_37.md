# #37 · BM Solo 문서 모델과 편집기 실행 계획

> **Owner FINAL · 2026-12-21 · 구현 12/12 · 통합 3/3**
>
> 하위 #38·#39의 기존 종료와 #40~49의 인수 조건 44/44, 원본 보존·보안 독립 검토, 실제 이전 결과를 확인했다. Owner가 미검증 항목과 잔여 위험을 유지한 채 통합 조건 3까지 최종 수용했다. SDK 게시와 후보 선정은 별도다.
>
> 기존 미검증 항목, #24 실측과 #26~28 후보 편입 조건을 유지한다. [통합 판정표](ISSUE_59.md#2026-12-21-인수-검토) · [검토 근거](../../../docs/architecture/SOLO_37_VALIDATION.md)

> [0.3.0 이전과 전수 검증](ISSUE_48.md#030-운영-전환) 후 [0.4.0](ISSUE_59.md)으로 전환했다. 운영은 v1이며 동결 v0는 중지·보존한다. 아래 단계별 결정은 당시 기준이다.

[상위 이슈](https://github.com/planner77/bm_webeditor/issues/37) · [설계](../../architecture/ADR-0037-document-model.md) · [이전](../../architecture/SOLO_37_MIGRATION.md) · [검증](../../architecture/SOLO_37_VALIDATION.md)

## 통합 완료 조건

- [x] 원문·메타데이터·관계 전수 대조와 링크 정책, 중단 재개, 쓰기 전후 복귀. [격리 리허설](ISSUE_41.md)과 [실제 전환](ISSUE_48.md#030-운영-전환)을 구분한다.
- [x] 모델·편집·초안·개요·공유·표·호스트 회귀. [구현별 근거](../../architecture/SOLO_37_EDITOR.md)와 [0.4.0 검사](ISSUE_59.md#릴리스-검사-결과)를 확인했다.
- [x] 하위 이슈별 수용 결과와 독립 검토, [Windows 미검증 범위](../../../tests/manual/windows-excel.md#48-solo-운영-환경-피드백)를 종합해 Owner가 최종 수용했다. SDK 게시와 후보 선정은 별도다.

## 의존성과 착수 순서

[#38 종료](https://github.com/planner77/bm_webeditor/issues/38#issuecomment-7884859519) 후 [#39 독립 변환기와 V02 검증](ISSUE_39.md)을 마치고 기존 Markdown 서비스의 #39 이미지를 비공개 GHCR에 게시해 로컬 운영에 적용했다. 저장 API를 포함한 [#40 0.2.0](ISSUE_40.md)은 게시했고 서식 편집기는 후속 범위다. #41은 반드시 복제본에서 진행한다. #49는 추가 요구를 반영한 번호로 #47·#48의 선행 작업이다. 번호순으로 일괄 실행하지 않는다.

| Issue | 작업 기록 | 직접 선행 | 검사 |
|---|---|---|---|
| [#38](https://github.com/planner77/bm_webeditor/issues/38) | [공통 JSON v1 스키마와 독립 검증 자료 확정](ISSUE_38.md) | 없음 | V01 |
| [#39](https://github.com/planner77/bm_webeditor/issues/39) | [Markdown/GFM 변환과 원문 보존·손실 보고](ISSUE_39.md) | #38 | V02 |
| [#40](https://github.com/planner77/bm_webeditor/issues/40) | [버전별 원본 저장과 동시 편집·복원 API](ISSUE_40.md) | #38, #39 | V03 |
| [#42](https://github.com/planner77/bm_webeditor/issues/42) | [편집 엔진 어댑터와 입출력 계약 검증](ISSUE_42.md) | #38, #39 | V06 |
| [#41](https://github.com/planner77/bm_webeditor/issues/41) | [기존 전 버전 무손실 이전 도구 및 복귀 리허설](ISSUE_41.md) | #40 | V04 V05 |
| [#43](https://github.com/planner77/bm_webeditor/issues/43) | [React WYSIWYG 작업면과 안전한 모드 전환](ISSUE_43.md) | #40, #42 | V07 |
| [#45](https://github.com/planner77/bm_webeditor/issues/45) | [공유·검색·내보내기·AI의 버전별 렌더링](ISSUE_45.md) | #39, #40 | V09 |
| [#44](https://github.com/planner77/bm_webeditor/issues/44) | [자동 초안 보존·재시작 복구와 충돌 처리](ISSUE_44.md) | #40, #43 | V08 |
| [#46](https://github.com/planner77/bm_webeditor/issues/46) | [병합 표·Excel 클립보드와 이미지 참조 보존](ISSUE_46.md) | #42, #43, #45 | V10 |
| [#49](https://github.com/planner77/bm_webeditor/issues/49) | [제목 기반 문서 개요와 편집·보기 전체 화면](ISSUE_49.md) | #43, #45 | V13 |
| [#47](https://github.com/planner77/bm_webeditor/issues/47) | [React와 Web Component 재사용 계약 및 호스트 검증](ISSUE_47.md) | #42, #43, #44, #45, #46, #49 | V11 |
| [#48](https://github.com/planner77/bm_webeditor/issues/48) | [통합 회귀·이전 리허설 및 운영 전환 판정](ISSUE_48.md) | #41, #44, #45, #46, #47, #49 | V12 V13 |

[#40 상세 계획](ISSUE_40.md)과 [저장 API](../../architecture/SOLO_40_PERSISTENCE.md)에 V03 실행 근거를 연결했다. #40은 새 v1 DB에서만 원본 저장·재시도·복원을 구현했다. 0.2.0과 latest는 새 v1 전용이다. 기존 데이터 이전이 가능해질 때까지 운영 교체와 #40 종료를 보류한다. #41의 선행 저장 계약과 V03 검증 근거는 #40 기록에 남겼다.

## 결정과 범위

- 2026-12-20 Owner 요청에 따른 설계와 구현 단위 등록. 기준 [b935feb](https://github.com/planner77/bm_webeditor/commit/b935feb171c3830940c2df2e7e2db62c6c43310a). 추가 요구는 Markdown으로 표현할 수 없는 서식의 별도 포맷, 편집·보기 전체 화면, 제목 기반 개요다.
- 결정은 기존 Markdown 원문과 새 서식 JSON의 버전별 분리, 전용 교환 파일, 단일 편집 세션의 재사용이다. 사내 포털의 인증과 업무 데이터를 모델에서 제외한다. 구현·엔진 최종 채택·운영 DB 전환·공개 SDK 제공은 별도다.
- REUSE_DECISION · #13·#17·#20 관측, #33·#34의 최신 코드 및 원장 검토. [기존 실행 계획](PLAN.md)과 #24~#28의 비교 기준을 유지한다. #33의 종료 권한을 포함하지 않는다.
- UI_POLICY_RESULT · [설계](../../architecture/ADR-0037-document-model.md) 4·7절에 상태별 화면과 동작을 명시했다. 실제 UI 변경은 없으며 제품 구현 시 브라우저 증거를 추가한다.
- TEST_LIFECYCLE_REVIEW · 기존 테스트와 합성 자료를 보존한다. V01~V13은 후속 검증 계획이며 실행 PASS가 아니다. 실패 시 이슈별 append-only 원장과 [회귀 인덱스](../../REGRESSION_INDEX.md)를 함께 갱신한다.

## 실행 조건과 현재 증거

문서 작업은 SINGLE, 별도 위임 0. 모델·effort·토큰의 실측은 도구 미제공으로 UNKNOWN이다. 후속 코드는 LOCAL_ONLY, SINGLE로 요구사항을 분석하고 AGENTS §5.1을 적용한다. 원본 전환·공유·복귀는 HIGH로 독립 읽기 검토와 Owner 승인을 요구한다. 검증 완료 전 release·운영 변경은 허용하지 않는다. 공통 모델 작성은 #38 한 곳에서 시작하며 다른 모듈은 계약을 복제하지 않는다.

- 설계 점검으로 Node 24.24.0과 기존 Solo store/backup을 사용해 임시 SQLite에서 1회 시험했다. 문서 3개(부모·자식·휴지통), 저장본 4개, 과거 버전 링크 1개, BOM·CRLF·결합문자를 포함했다. 제안 DDL에 Markdown 메타데이터를 추가하고 기존 세 테이블 전체 행과 본문 바이트가 일치했다. 트랜잭션 취소 후 재처리, 재실행 추가 0건, 일반 복사 링크 1개·복원 모드 0개, 누락 payload 거부와 고의 훼손 탐지까지 확인했다. 실제 이전 도구·운영 DB·장애 복구 완료 증거로 사용하지 않는다.
- 문서 검증 범위는 상대 링크, 이슈와 작업 기록, 선행 그래프, 예제 JSON과 DDL, 원격 변경 경로·지문이다. 실행 요약은 [#37](https://github.com/planner77/bm_webeditor/issues/37)에 기록한다. 코드·lock·이미지·DB 변경 없음. 제품 테스트·실환경·게시·배포는 이 문서 변경에 해당하지 않는다.
- GitHub 기존 연결 planner77 push/admin, main 비보호, rulesets와 기존 Actions 실행 없음 확인. Actions permissions API는 직접 조회할 수 없어 [#34 동일 기준의 설정 검증](ISSUE_34.md)과 기존 Owner 설정 확인을 적용한다. 일반 fast-forward 후 SHA를 대조한다.


### #41 상세 설계 및 실행 조건 (2026-12-20)
[#41 Work Packet](ISSUE_41.md) · [이전 도구 상세](../../architecture/SOLO_41_MIGRATION_TOOL.md). #40 게시·검증된 저장 계약을 사용하되 #40 종료 보류 유지. #41은 #36 실제 역할 호출 확인 후 SINGLE 분석 및 독립 QA로 격리 복제본에서 전수 이전/복귀를 검증한다. #48 V12 전환 Gate는 별도이며 운영 DB·볼륨·digest는 변경하지 않는다. V04/V05 실행 결과와 실습의 한계는 [#41 결과](ISSUE_41.md)를 따른다.

## #48 이전 연계 구현과 검증 · 2026-12-20 KST

Owner 요청 범위는 [#42](ISSUE_42.md) → [#43](ISSUE_43.md) → [#45](ISSUE_45.md) → [#44](ISSUE_44.md) → [#46](ISSUE_46.md) → [#49](ISSUE_49.md) → [#47](ISSUE_47.md)까지다. 31개 로컬 AC의 판정은 각 작업 기록에 두었다. #37이 공통 실행 기록과 [단일 실패 원장](../../ISSUE_37_FAILURE_ANALYSIS.md)을 소유한다. [계약과 대조표](../../architecture/SOLO_37_EDITOR.md), [검증 계획](../../architecture/SOLO_37_VALIDATION.md), [회귀 인덱스](../../REGRESSION_INDEX.md)와 [사용 방법](../../../solo/README.md)을 연결한다.

### 범위와 검토

- 기준 c46510e13f0de2e7362c718432a1af0916017db1. AGENTS, DESIGN, ADR-0037, #36~41, #13·17·20 관측, 각 Issue 원문과 기존 실패를 확인했다. LOCAL_ONLY / SINGLE 분석 뒤 데이터·권한·공통 편집기 HIGH 독립 판정을 위해 MULTI로 전환했다. Manager가 코드·검사·문서 유일 작성자다. 구현 중 직접 검사를 먼저 실행하고 고정 소스에서 Solo 전체를 실행했다. 기존 검사 삭제·skip 0. AGENTS 규칙 변경은 필요 없었다.
- #36 선행 확인은 [실제 역할 호출 기록](ISSUE_41.md)을 따른다. 같은 세션의 bm_qa 1명, 지정 모델 gpt-6.2-sol medium, 이번 범위 followup_task 3회. 첫 정적 검토에서 기존 영수증·재로그인·호스트 경계·다중 ID·셀 순서를 발견했다. 두 번째에서 동일 복구 경합, 개요 접힘·스크롤, 셀 AI 순서, 브라우저 종료 증거를 보강했다. 중복 구현·QA 테스트 실행·파일 변경·재위임 0. 세 번째 검토는 코드·회귀와 사용자 안내를 읽기 전용으로 대조했다. **bm_qa 서명 2026-12-20 KST, 55e3ae2659d7d6e6059afcaab18a25c4815696ac, 7개 Issue 필수 코드 AC 잔여 차단 0건**. Manager의 실제 모델·effort, 호출별 토큰·정밀 경과는 도구가 제공하지 않아 UNKNOWN이다. 역할 설정과 실행 시 지정값을 별도 런타임 계측으로 간주하지 않았다.
- QUICK 기준 화면은 python3 browser.py 15.110초, 첫 연결 15.511초, 두 번 모두 exit 0. 합성 화면 전후와 원시 로그·DB·키는 비공개다. 개발 중 실패는 원장에 보존했다. 첫 고정 24e73e523ba7e802d8135c54e4675af8ada09258에서 전체 211.993초, Docker 61.269초, 이미지 42.954초, Linux IME Solo 6.199초 / 호스트 8.548초, 모두 exit 0. 그 뒤 독립 검토 수정에 따라 직접 회귀와 전체 검사를 반복했다. 첫 실행의 PASS를 최종 증거로 재사용하지 않았다.

### 최종 고정 입력

- source 55e3ae2659d7d6e6059afcaab18a25c4815696ac, 검증기 하위 소스·fixture 포함 SHA-256 97f66b7469cfe9a8114617a35151a2bffacfadefe8846d164760d228768dc674. Solo lock bb3780a804586fb38f0f70fd89b02c801b663c322c20f36a930a44d4cd55ea51.
- R1 f453f1007cdf3da044982270f4ed3b546e160df97cce0fcff072be16fdb7a8dd, M2 95be0cdd4159211b3023b902eb4263fd1fe669c087c026c008c099695f7dfc6e, ADR 1f73766db367759c4272ceb794a6da48d2792df91b5d0fd8b2776fe0abc11582. M1·D1·S1과 임시 DB는 같은 지문에 들어 있는 기존 합성 fixture 및 생성기다.
- Ubuntu 24.04 WSL2 x86_64, Node 24.22.3, npm 11.19.1, Python 3.12.11, SQLite 3.50.4(Python), jsonschema 4.26.0, Playwright 1.66.1, Chrome for Testing 153.0.8010.12, Docker 29.8.0 linux/amd64. 실제 조합은 독립 X11 Xvfb와 메모리 DBus 설정, IBus 1.5.29, ibus-hangul 1.5.5, GTK3, xdotool을 사용했다. Windows 시험으로 합산하지 않는다.

### 동일 소스 최종 실행

solo에서 node verify.mjs --check-schema 1회, exit 0, 내부 194.612초 / 외부 194.661초. 아래 각 명령 1회 exit 0. Node 112건, Python unittest 20건으로 132건이다. 독립 스키마와 브라우저 시나리오 및 부가 검사는 별도 집계했다.

| 명령 | 건수·관측 | 초 |
|---|---|---|
| node --test tests/model/v01.test.mjs | V01 41 | 0.625 |
| python3 tests/model/check-schema.py | Draft 2020-12 정상 3·거부 30 | 0.338 |
| npm ci --offline --ignore-scripts --no-fund --no-audit / npm ls --all --offline | 고정 설치와 트리 | 1.291 / 0.382 |
| node --test tests/codec/v02.test.mjs | V02 29 | 0.456 |
| npm run build / node --test test.mjs | 두 번들과 고지 / 8 | 0.354 / 1.148 |
| node --test tests/persistence/v03.test.mjs | V03 26 | 17.082 |
| python3 tests/migration/v04.py / python3 tests/migration/v05.py | V04 7 / V05 12, 확장 테이블 복귀와 조작 검출 포함 | 45.876 / 69.137 |
| python3 tests/migration/browser_check.py / python3 browser.py | 이전 브라우저 1 / 기존 5폭·원문 9·재로그인 등 3묶음 | 6.351 / 11.007 |
| node --test tests/editor/contracts.test.mjs | V08~10 8 | 4.591 |
| python3 tests/editor/browser.py | V07~10·13 6묶음, 두 클라이언트·강제 종료·지연 응답·공유 포함 | 25.019 |
| python3 tests/editor/host.py | V06·11 3묶음, 2호스트 각 5개·100회, 추가 잔류 0 | 9.693 |
| python3 check-docker.py | 허용 목록과 Compose | 0.112 |

격리 IME에서 BM_IME=1 python3 tests/editor/browser.py 8.133초 및 BM_IME=1 python3 tests/editor/host.py 10.741초, 각 exit 0. c46510e가 발급한 3개 영수증의 동일 요청을 최종 코드로 재생하고 추가 버전 0건을 확인했다(0.064초, exit 0). [테스트 명령과 복귀 경계](../../../solo/OPERATIONS.md#서식-편집기-검증용-소스).

### 오프라인·이미지와 원격 조건

최종 고정 소스에서 아래 각 묶음 1회 exit 0. 전체 검사, IME 2건, 재생, 아래 4개 묶음의 로컬 원문 합계 27,887바이트, 요약 JSON 3,806바이트다. 공개 저장소에는 수치와 지문만 남겼다.

- unshare -Urn 네트워크 격리에서 외부 연결 불가 확인 후 npm ci --offline --ignore-scripts --no-fund --no-audit, npm ls --all --offline, npm run build 4.380초.
- npm audit --json, npm audit --omit=dev --json, npm sbom --sbom-format cyclonedx --offline 및 고지 검산 2.073초. 두 감사 각각 0건, 공급망 구성 요소 124개·런타임 고지 123개, 전체 MIT 123개 / ISC 1개. SBOM SHA-256 b28529f68116e92ce324931a57024224b9ec7dde2d3650f088ef713b24ae84e6.
- python3 check-docker.py --run 51.757초. 로컬 이미지 ID sha256:8c50876a0b79db021bad894c5d264e25a12744cf02087813dad7de0c66b7fd01. 호스트 대비 런타임 16개 지문 일치, 비루트·격리·백업 공간 실패, 기존 V05-04/05 두 세대, 재기동·온라인 백업·새 볼륨 복원·서식 공개 회수·초안과 참조 보존 확인. 앱 e3fbcd6deb6a81b1fa448240ddc8185861b4a9b0bdb605bbf3762c9169ad4916, codec 0896ad98daa603888498b5ae84128a88fc99b7bdda2e8378eacfb97c3b80c2ec, 고지 98cd7cf51ded02cf7b2f87f98360cd389fd14c2d7fd6b369bca0d5788e20043b.
- syft docker:이미지ID -o cyclonedx-json=파일, grype sbom:파일 -o json과 인벤토리 검산 26.903초. Syft 1.58.0, Grype 0.124.0 DB v6.1.11 2026-12-20 06:18:31 UTC. Node와 APK 4개·OS 1·파일 6, matches 0건. 이미지 SBOM SHA-256 c13bd1b776ed68834f723223db85b1ff338741bf100fac578d7c9570a221ff5c. 이 값은 게시된 digest가 아니다.
- 문서 무결성과 범위 검사에서 로컬 링크 1,592개, 기존 회귀 82개, 신규 원장 ID 13개, AC 31개와 51개 변경 경로를 확인했다. 최종 소스 후 변경은 Markdown만 허용했다. 포털 SDK·실제 Windows Excel/IME·사내 모델·운영 데이터 미검증, #24~28 조건 불변.
- gh api 직접 조회 15.543초 exit 0. planner77 admin/push, 최신 main c46510e13f0de2e7362c718432a1af0916017db1 비보호, 상속 포함 rulesets·적용 규칙 0, classic 없음, Actions enabled=false / 실행 0. #38·39 CLOSED, #37 및 #40~49 OPEN. 과거 설정 예외 미사용. 일반 fast-forward 후 정확 원격 SHA를 Issue에 남긴다.

Owner FINAL 대기. #41의 기존 승인과 이번 검증을 구분한다. #40 OPEN과 0.1.0 고정 유지. 이번 작업은 NOT PUBLISHED / NOT DEPLOYED다. #48 V12 통합, 실제 전환 허가와 복귀 경로 승인, #40 종료는 별도다.

## #48 통합 후속 판정

[인수표·실행 근거](ISSUE_48.md) · [발견 사항](../../ISSUE_48_FAILURE_ANALYSIS.md) · [사용자 절차](../../../solo/OPERATIONS.md#v12-통합-검증과-복귀). 기존 선행 결과 위에 V12를 추가했다. 합성 데이터와 호환 로컬 이미지의 복귀 결과를 운영 승인으로 사용할 수 없다. #40 및 #48은 OPEN, 운영 0.1.0 유지. #24 Excel·#25 엔진·#26~28 기존 조건도 유지한다.

[AC4 A안 후속 인수표](ISSUE_48.md#a안-성능-인수표). 장문 입력 P95는 38.8ms로 50ms 이내다. 구판 대비 장문 최초 표시·입력 및 짧은 문서 저장 증가율이 10% 조사선을 넘어 운영 전환은 계속 보류한다. #40·48 OPEN 유지.

[AC4 두 번째 성능 인수표](ISSUE_48.md#두-번째-성능-인수표) · 3727044에서 V01~V13과 격리 복귀를 재검증했다. 이번 구판 대비 장문 저장 P95는 26.1% 감소했다. 장문 입력 P95는 54.8ms로 50ms를 넘었고 공통 지표 4개가 +10% 조사선을 넘었다. AC4 수용과 운영 전환을 보류한다. Windows Excel·한글 IME는 구현 후 승인된 운영 환경에서 [Owner가 검증하고 피드백](../../../tests/manual/windows-excel.md#48-solo-운영-환경-피드백)한다. 개발 실측은 NOT TESTED다.

[장문 입력 진단과 첫 포커스 수정](ISSUE_48.md#첫-포커스-수정-후-성능-인수표). 5982d85에서 처음 문서를 열 때 본문 끝으로 스크롤되는 현상을 수정했다. S1 입력 P95는 38.8ms(+4.9%), 50ms 초과 0/30이다. 단문 표시·입력과 장문 표시가 구판 대비 +10% 조사선을 넘어 AC4 수용과 운영 전환은 보류한다. #40·#48 OPEN, 운영 0.1.0과 Windows 운영 환경 피드백 방침 유지.

[첫 표시와 단문 입력 성능 인수표](ISSUE_48.md#첫-표시와-단문-입력-성능-인수표). 7eeb83e에서 세션 확인 중 비밀번호 포커스와 첫 입력 시 본문 이동을 제거했다. 같은 실행의 구판 대비 장문 표시 P95 325.7ms(−12.6%), 단문 입력 29.7ms(−8.0%). 단문 표시 329.2ms(+13.7%)가 조사선을 넘어 AC4 수용과 운영 전환은 계속 보류한다. #40·48 OPEN, 운영 0.1.0 고정.

[A안 최종 성능 인수표](ISSUE_48.md#a안-최종-성능-인수표). 7c69351의 공식 공통 P95 조사선 초과 0/6, 단문 표시 −21.4%·입력 +0.6%, 장문 표시 −15.3%·입력 −13.6%. 2026-12-21 Owner가 [#48 AC4 성능 수용을 승인했다](ISSUE_48.md#ac4-성능-수용-승인). 단문 표시 편차와 대조 입력 중앙값 증가는 계속 추적한다. #40·48 OPEN, 운영 0.1.0 고정. 게시·운영 전환은 별도 승인 전까지 보류한다.

[0.3.0 정식 게시와 실행 검증](ISSUE_48.md#030-게시-및-실행-결과). 2026-12-21 소스 637bee8로 비공개 Solo 패키지에 새 SHA·0.3.0을 게시하고 latest를 같은 digest로 이동했다. 0.2.0 태그는 유지했다. 운영은 0.1.0 고정, #40·48 OPEN. 승인된 별도 전환 전에는 v0 DB에 새 이미지를 연결하지 않는다.
