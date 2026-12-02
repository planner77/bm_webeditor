# Issue #8 실패·미검증 원장 (append-only)

2026-12-03 PLAN. [Work Packet](exec-plans/active/ISSUE_8.md), [Issue #8](https://github.com/planner77/bm_webeditor/issues/8), 조사 base `eaebdb18359c989d16e8f683ba906193bdbccdbf`. 실제 테스트 실행 전이며 신규 실측 FAIL은 아직 관측되지 않았다. 아래는 기존 상태에서 이어지는 미검증 기록(실패 확정 아님). 실행 후 actual command/exit/fixture/env/expected/actual 및 cause/fix/retest/잔여 위험을 append한다. 최초 기록 삭제 금지.

| ID | 범위/관련 검증 | 현재 상태/사유 | 후속 |
| --- | --- | --- | --- |
| I8-F01 | I8-V13/V14, AC2/3/4, I3-F06/I4-F02/I6-F03/I12-F04/I17-F01 | NOT TESTED — 실제 Windows Excel 및 OS IME 이번 계획 단계 미실행; fixture/환경/명령/exit는 실행 전 미수집 | 실제 Windows 절차 및 exact 증거, 없으면 Owner 종료 판단; #24 gate 유지 |
| I8-F02 | I8-V01~V12/V15, AC1/2/4/5 | NOT TESTED — #8 실제 엔진 기능/패키지 확장/성능/손실/runner 신규 scope 미실행; 공식 문서는 exact install 증거 아님 | 실제 설치·case 등록 및 FULL, 독립 oracle, 결과 기록; #13 NATIVE 재실행 기준선 |
| I8-F03 | I8-V01/V11/V15, AC4/5 | #26 security FAIL / runtime BLOCKED, #27/#28 BLOCKED(기존 편입 상태); 실제 다른 후보 미실행 | 관련 gate 유지, DOC-A만 평가; 원래 실패 보존 |

공개 저장소에는 합성/정제 정보만, raw clipboard/업무자료/credential/로그 금지. 위 ID는 초기 미실행/기존 편입 추적용이며 실제 새로운 발견 실패는 별도 ID/event로 추가한다.

## 개발 검증 이벤트

| ID | 검사·명령 및 결과 | 기대·실제·영향 | 수정 및 후속 |
| --- | --- | --- | --- |
| I8-F04 | V01/V09/V15 · Linux x64, Node 24.22.3/npm 11.19.1 · 로컬 개발 설치/형식 검사와 Playwright discovery 각각 exit 1 | npm CLI가 Node prefix 밖에 설치되어 기존 inventory가 pacote를 찾지 못했다. 이후 정확 패키지 7개의 NOTICE 차이를 검출했다. 초기 TypeScript의 blocked draft 반환 타입과 Playwright JSON import attribute도 누락됐다. | 정확한 도구 prefix에 npm을 연결하고 동일 tarball에서 고지를 생성한 뒤 inventory 재검사 성공. 타입 좁히기 및 import attributes 수정. FULL exact 검증과 별도 기록. |
| I8-F05 | V02/V03/V04/V06/V07/V10 · dev Chromium · 변경 중 소스 · 표적 E2E exit 1, 4/10 및 8/10 | 피드백 메뉴에서 composer 단계가 누락됐고, TOC 초기 렌더 전 표시 판정 및 병합 셀 중앙 클릭이 다른 셀을 선택했다. 명시 fixture 로드와 후속 편집 및 분할과 병합이 엔진 history 시간 창 안에서 같은 undo에 묶였다. F04의 수식처럼 보이는 텍스트로 전체 안전 거부가 관측됐다. | 공통 메뉴 경로·텍스트 앵커로 시험을 수정했다. 명시 UI 명령별 history 경계를 ProseMirror 공개 API에 연결했다. F04는 전체 paste 차단, 안전한 부분의 paste, Web 원본의 전체 보존을 구분한다. |
| I8-F06 | V03/V05/V06 · F01/F03/F04/F05 · DOC-A/NATIVE · Chromium 합성 클립보드 | F01 HTML에서 공백 하나가 소실되고 빈 셀·빈 문자열·원래 유형을 구분할 수 없다. F05 HTML에서 3개 제어 문자 셀 값이 달라졌으며 TSV 단독은 문단으로 들어갔다. F03에서 네이티브 서식 일부만 보존됐다. Excel 호환성과 필수 값/구조 보존 gate는 미확정 또는 실패 상태다. | 계측은 canonical source/expected를 그대로 사용한다. 안전 거부와 엔진에서 발생한 변환 차이를 각각 보존한다. #13에서 동일 fixture로 재검사한다. |

위 개발 검사는 원격 base `ff60168e5c17c088b14adba1a00fea79da3e4550` 이후 변경 중 작업 트리, 동결 fixture, 고정 Chromium 1255에서 실행했다. 개발 시도별 exact source 지문은 미수집이다. 저장소에는 정제 이벤트만 보존한다.

## QUICK 최초 회귀 및 대형 원본 저장 한도

- **I8-F07 · V04/V09/V10/V15**. QUICK `20261202153641-39acbe556c38` exit 1. `SCOPED/FULL`, source `9ef29ebeb85ee62825e316e97582acda94b06bc8816090be2abe61d40ba93610`, lock `3fbb32614218ae963026b4b81966d657035a6c952b54374cc37eab5cd01ab019`, fixture `f64cd1bef1dcaa4ea5b084d601f4206f3ca0672d6bff75eb3b80a7795cc700a9`, env `10ba5e2fa8852f3c530fdb359a43fcbe127a979db8dd2f2881cd2995a447f26b`. Preview 22/24, dev 21/24. 공식 첫 행 머리글 토글은 기존 헤더를 제거해 5→3이었으나 최초 assertion은 증가를 기대했다. Foundation 초기화 취소 locator는 새로운 편집 명령과도 일치했다. Chromium 조합 후 저장 완료를 기다리기 전에 비교할 초안 원본을 취득한 dev race도 재현됐다. 토글 방향·dialog 안 정확 locator·저장 반영 대기를 수정했다. 표적 브라우저 재검사 4/4 exit 0. 최초 두 NetLog 작업은 선행 E2E 실패로 BLOCKED.
- **I8-F08 · V09/V12**. 동일 QUICK의 F10-C01 500×20 dev/preview 각 5개 측정에서 편집 세션의 로드·붙여넣기·편집·undo는 관측했고 1 MiB 제한으로 각 5/5개의 새 tab draft 저장이 거부됐다. 대형 새 초안 복원 지연은 미측정이다. 이후 검사에서 소형 last-good 초안을 둔 채 대형 저장 요청이 거부됐을 때 저장 바이트와 재개 시 소형 초안을 보존하는지 검증한다. 허용 한도를 그대로 적용하며 대형 영속성 요구 미충족을 보존한다.

- **I8-F06 후속 · V07/F06**. dev Chromium의 원본 앵커 전체 DOM 범위에서 네이티브 잘라내기를 수행했다. 텍스트가 클립보드로 이동하고 최종 H2 요소는 빈 상태로 남았다. 자동화는 이 관측을 그대로 검출하며, 고정 재배치의 순서·부모·앵커는 같은 native snapshot 복원 경로에서 별도로 검사한다. 해당 사용자 동작을 완전한 구조 이동 PASS로 간주하지 않는다.

- **I8-F05 후속 · V02/F05**. dev 표적 검사에서 피드백 미리보기의 두 `pre`가 매칭되어 exit 1. 출력에서 실제 NATIVE/F05-C01 대상과 fixture hash를 확인했다. 기존 공통 미리보기 검사와 같이 구조화 데이터 패널로 locator 범위를 구체화했다. 실 GitHub 등록은 범위 밖이다.

- **I8-F09 · V15 · FULL 최초 재검증**. Run `20261202154401-334ba3bf7df1`, commit `1ee19ef61b706347c9000bc22f590f27d1e05063`, 봉인 `31fcb09cc87410f047056f125b578a5371fbc0ffdfb1fadb562bc47e61962aa420`의 FULL --no-reuse exit 2. Runner의 `sourceEvents` 감시만 실패했다. 검증 중 실행한 일반 `git status` 시각에 Git index가 갱신됐으며, 종료 시 source hash와 격리 작업공간의 bytes 및 의존성은 다시 일치했다. Unit 104/104, preview 24/24는 그 시도에서 실행됐고 preview NetLog 및 dev 후속 작업은 DRIFT BLOCKED. 후속 exact 재검증 동안 Git index를 읽거나 갱신하는 작업을 중단한다. 감시 규칙은 유지한다.

- **I8-F06 후속 · 원본 구성 검산**. 중간 FULL `20261202154601-b21b5d5f0547`, 코드 `eb9d4cf02b1c651085d03b2c0a8c401b91ef0b8b`에서 자동 25/25가 완료됐다. 이후 F03/F10 Web 원본 구성 검토에서 fixture의 일부 지원 가능한 native 서식이 seed 입력에 빠진 것을 확인했다. F03 Web 원본에는 공식 text marks·단락 정렬·colwidth를, F10 load/paste 계측에는 canonical 생성기의 bold/color를 전달하도록 보완했다. 고정 fixture 파일·기준·타 후보 범위는 동일하다. 수정된 정확 소스에서 FULL 및 새 관측을 수행한다.

## 최종 재검사

- `20261202154933-d7d3d49dd12f` / `7de49732797e2541ee208119e2f83b3e88d6d105` / env `10ba5e2fa8852f3c530fdb359a43fcbe127a979db8dd2f2881cd2995a447f26b`, FULL --no-reuse exit 0, 자동 25/25. I8-F02/F04/F05/F07/F09의 개발/검증 실행 실패는 최종 회귀에서 해소했다. I8-F06 후보 clipboard/format loss와 I8-F08 대형 새 초안 제한은 최종 시험에서 다시 관측했다. F10의 이전 last-good 바이트 보존과 재열기는 확인했다.
- I8-F01 실제 Excel/OS IME NOT TESTED. I8-F03 비교 후보 편입 차단은 기존 원본과 동일하다. [최종 근거](benchmark/doc-tiptap-native/RESULTS.md)

## Owner 수용 후 판정 (2026-12-03)

I8-F06/I8-F08의 관측 손실을 포함해 로컬 NATIVE 기준선을 수용했다. I8-F01은 `NOT TESTED`, `releaseGate=BLOCKED`다. 원격 반영과 Issue 종료는 보류한다. [Owner 결정](exec-plans/active/ISSUE_8.md#owner-결정--로컬-native-기준선-수용-2026-12-03)

### I8-F01 실환경 전제조건 재확인 (2026-12-03)

Windows build 26300.9974 및 Edge 158.0.4370.45를 Windows PowerShell에서 조회했다. Excel의 기본 디렉터리, 실행 명령, App Paths, Office 설치 목록과 Excel COM 등록에서 데스크톱 Excel을 확인하지 못했다. Windows 사용자 언어 목록에 `ko-KR`와 해당 입력기가 없었다. V13/V14 실행 환경 BLOCKED, 테스트 NOT TESTED. 설정·설치를 변경하지 않았다. [실제 검증 절차](../tests/manual/windows-excel.md#doc-a-native--i8-v13-및-i8-v14)

- **I8-F01 인계 경로 점검**. 현재 Windows에서 WSL의 4173 localhost 접속은 curl exit 7이었다. Windows Node로 두 앱 빌드 후에는 4173/4174의 로컬 bind가 AccessDenied였고, Windows admission 실행은 npm 실행 파일 lookup ENOENT로 종료됐다. WSL 및 Windows 시스템 설정을 유지했다. 같은 소스와 도구 버전에서 Windows Node dev 5173/5174의 페이지와 진입 모듈 HTTP 200을 확보했다. 실제 Excel·IME가 있는 별도 PC의 검증은 NOT TESTED다.

- **I8-F01 일정 결정**. Owner가 구현을 우선하고 별도 Windows PC의 I8-V13/V14를 추후 실행하기로 했다. 두 검사 `NOT TESTED` 및 기존 release gate 판정을 유지한다. [Owner 결정](exec-plans/active/ISSUE_8.md#owner-결정--구현-우선-실환경-검증-추후-2026-12-03)

- **I8-F01 Owner 범위 결정 (2026-12-03)**. I8-V13/V14는 NOT TESTED다. Owner가 #8 기준선 구현·자동 검증·손실 기록을 반영 및 종료 범위로 승인했다. 실제 Excel·IME는 [#24](https://github.com/planner77/bm_webeditor/issues/24)에서 검증한다. I8-F06/I8-F08의 제품 관측과 선정 기준은 유지한다. [승인 기록](exec-plans/active/ISSUE_8.md#10-owner-승인-기준선-범위로-반영-및-종료)
