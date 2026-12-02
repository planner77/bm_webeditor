# Issue #8 DOC-A NATIVE 관측

[Work Packet](../../exec-plans/active/ISSUE_8.md) · [실패 원장](../../ISSUE_8_FAILURE_ANALYSIS.md) · [사전 동결 기준](../CRITERIA.md) · [실제 Chromium 검사](../../../tests/e2e/doc-tiptap-native.spec.ts)

Tiptap 3.35.1, NATIVE, v1-rev1. 합성 Chromium 계측과 Windows 실환경 증거를 별도 기록한다. 문서 분모 54.5, 조합 100, 51그룹/220단위/6 anchor/9 mandatory gates는 동결 파일을 따른다. 점수·순위·최종 선정은 미측정이다.

## 최초 QUICK 관측

QUICK `20261202153641-39acbe556c38`, exit 1. 25개 의무 중 PASS 21/FAIL 2/BLOCKED 2. Unit 104/104, Chromium preview 22/24와 dev 21/24. 로그·화면 원문은 로컬 비공개. 실제 결과의 세부 이력은 원장에서 확인할 수 있다.

| 검증 | 합성 브라우저 제품 관측 |
| --- | --- |
| V03 F01 | HTML 구조 5×5. 기대 25개 표시값 중 공백 D2 하나 소실(24/25), blank와 빈 문자열 및 원래 유형 구분 미지원. native 복사의 `text/plain`·`text/html`을 확인했고 재붙여넣기에서 손실된 상태 그대로 재현됐다. |
| V05 F03 | Arial, 11pt, RGB, 굵기·기울임·밑줄, 단락 정렬 보존. 셀 채움·4면 테두리·세로 정렬·줄바꿈 설정·숫자 서식·행 높이 소실. 최초 td width 표현의 폭은 보존되지 않았다. |
| V06 F04/F05 | F04의 선행 0, 20자리 ID, 12.5%, 날짜 표시 및 오류 표시 보존을 확인했다. 수식처럼 보이는 리터럴이 포함된 전체 F04 붙여넣기는 안전 경계에서 거부됐다. Web 합성 원본의 전체 표시는 확인했다. 원래 수식·날짜 serial/date-system·셀 유형은 네이티브 문서 모델에 없다. F05 HTML의 CRLF·LF·탭이 있는 3칸 변화, Unicode 문자열 및 따옴표·앰퍼샌드 관측. TSV만 전달하면 문단이 생성된다. |
| V07/V08 F06 | H1~H6 의미 제목·초기 개요 및 동명 앵커, 기본 목록·인용·글자 표시·16×16 로컬 PNG 관측. 첨부는 텍스트만 남고, 합성 HTML의 글꼴 shorthand는 보존되지 않았다. |
| V11 F11 | 동결 HTML 5종 및 수식 4종, 과대 입력과 수식처럼 보이는 복사를 거부했다. 원본 저장값 유지, 해당 시나리오 외부 요청 0. 최초 QUICK 전체 NetLog 검사는 선행 브라우저 실패로 BLOCKED. |
| V12 F10 | 각 크기 warm-up 3, 50×20은 30개, 500×20은 5개. Preview 소형 load p95 39.60ms, paste p95 167.46ms, edit p95 39.94ms. 대형 load/paste 최대 818.10/1265.06ms, 새 저장 0/5로 새 초안 restore 미측정. 1 MiB 한도 안에서의 대형 저장 요구는 FAIL. |
| V13/V14 | 실제 Windows desktop Excel 양방향 및 실제 OS IME 모두 NOT TESTED. [수동 절차](../../../tests/manual/windows-excel.md) |

## 최종 FULL 관측

검증 commit `7de49732797e2541ee208119e2f83b3e88d6d105`, run `20261202154933-d7d3d49dd12f`. 자동 EXACT/ELIGIBLE 25/25, exit 0, 결과 재사용 0. 실제 Windows Excel과 OS IME는 NOT TESTED이고 release gate는 BLOCKED다. 합성 관측에 한해 기존 `validateBenchmarkResult` 및 `createResultLedger`로 dev/preview 16개 레코드의 schema, 중복·다른 source·mode 거부를 검증했다. `SYNTHETIC_ENGINE`, `productEvaluation=false`. 제품 점수 및 채택 판정은 미측정이다.

| ID | 자동 검증 · 관측 결과 |
| --- | --- |
| V01 | 정확 OSS/strict install, dependency graph, all/prod audit, SBOM·고지, loopback 격리 install/build, bundle 및 dev/preview NetLog 통과. npm 권고 각각 0, 외부 앱 요청 각각 0. |
| V02 | F01~F06/F10/F11 실제 DOC-A 진입과 F12·잘못된 주소·EXTENDED 차단. 이전 F06 기본 문단과 탭 격리, F05 피드백의 case·fixture·mode 메타데이터 확인. |
| V03 | F01 합성 HTML 25칸에서 24/25 정확. D2 공백 값 소실, blank/빈 문자열·원래 유형 구분 미지원. 브라우저 native `text/plain` 및 `text/html`을 재붙여넣어 동일 결과 재현. TSV 단독은 문단. |
| V04 | F02 25개 위치/18개 anchor의 값·span 검산. A1:B2에 실제 셀 선택, 분할·병합, undo/redo, 추가한 행열만 삭제, 열 폭 약 112px·머리글 토글·재열기 확인. 행 높이와 고정 머리글 지원 근거 없음. |
| V05 | F03 Web 원본 및 합성 colgroup 입력과 native copy→paste에서 112px/84px, Arial 11pt, RGB, 굵기·기울임·밑줄·단락 정렬 보존. 원래 셀 채움·테두리·세로 정렬·줄바꿈·행 높이·숫자 서식은 손실. |
| V06 | F04 안전한 부분의 자릿수·일자·오류·퍼센트 표시 확인. 수식처럼 보이는 텍스트가 있는 전체 F04 합성 붙여넣기 안전 거부, Web 원본 표시 보존. F05 HTML의 CRLF/LF/탭 포함 3칸 변화, TSV 단독 문단. |
| V07 | F06 의미 H1~H6, 공식 TOC 초기/변경 부모·순서·탐색, 레벨·제목 편집과 undo/redo. 재배치 fixture는 strict native snapshot 재열기에서 확인. 마지막 제목의 native cut은 빈 제목 블록을 남겼다. |
| V08 | 일반 mark·목록·인용과 로컬 PNG, 링크·읽기 모드 확인. 합성 HTML의 font shorthand 및 첨부 링크/관리 기능은 보존되지 않았다. |
| V09 | 기존 문단 초안 및 native 표·제목·marks 복원. scope/hash·버전·node/attrs·span 오류의 원래 바이트 유지, quota·취소·reset·BFCache 회귀 확인. |
| V10 | 390/768/1024/1440/1920, 자동 합성 Chromium composition, 편집 메뉴와 공통 피드백 회귀. 소형 툴바는 줄바꿈하며 개요는 본문 위에 배치된다. |
| V11 | 고정 HTML 5종, 수식 4종, 과대 payload, 편집 및 읽기 선택 복사 경계 확인. 업스트림 clipboard parser로 수용 전에 전체 위험 이벤트를 거부한다. |
| V12 | 아래 styled F10 실측. 500×20은 새 초안 저장 0/5. 작은 last-good draft의 바이트를 보존하고 새로 열어 이전 표를 복원했다. |
| V13·V14 | 실제 Windows Excel 두 방향 및 OS IME는 NOT TESTED. [재현 절차](../../../tests/manual/windows-excel.md) |
| V15 | 실제 case 발견/실행, 25개 작업 봉인 및 회귀 매핑과 결과 검증. 고정 기준·분모·#26~#28을 유지했다. |

### F10 성능, ms

각 입력은 고정 coordinate generator의 값·굵기·색을 사용한다. 각 크기 warm-up 3회는 표본에서 제외했다. 로드는 렌더 프레임, 붙여넣기와 편집/undo는 Chromium 이벤트부터 DOM 확인, 저장은 sessionStorage 쓰기 호출, 복원은 재열기와 작업 DOM 확인을 잰다. 로드·편집의 시간에는 동기 저장 경로가 포함된다. 브라우저 cold boot 및 실제 Windows는 측정하지 않았다. 대형 새 초안은 1 MiB 제한으로 저장되지 않아 새 초안 복원 시간을 얻을 수 없었다.

| 환경 · 크기 · n · 통계 | 로드 | 붙여넣기 | 편집 | undo | 저장 API | 복원 | 저장 건수 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| preview 50×20 · 30 · median/p95 | 26.65 / 29.70 | 120.38 / 137.49 | 20.05 / 24.38 | 22.11 / 24.98 | 1.00 / 1.40 | 122.11 / 177.85 | 30/30 |
| preview 500×20 · 5 · median/max | 175.30 / 208.40 | 1035.96 / 1062.24 | 74.41 / 78.33 | 78.33 / 86.00 | 미측정 | 미측정 | 0/5 |
| dev 50×20 · 30 · median/p95 | 33.45 / 36.30 | 149.22 / 177.18 | 23.41 / 25.86 | 25.12 / 27.48 | 1.10 / 1.40 | 187.35 / 210.62 | 30/30 |
| dev 500×20 · 5 · median/max | 173.70 / 206.20 | 1092.41 / 1144.20 | 82.52 / 146.53 | 93.21 / 100.04 | 미측정 | 미측정 | 0/5 |

소형 preview 저장 문서 크기는 200,287B였다. 대형 preview에서 붙여넣기 이후 측정한 CDP JS heap 최대는 240,127,852B다. CPU Intel(R) Core(TM) Ultra 7 255H (논리 16개), RAM 15.33 GiB의 Ubuntu 24.04.4 LTS/Linux x64 WSL2, Chromium 159.0.8154.6, Node 24.22.3/npm 11.19.1에서 실행했다. #24 비교 실측은 별도다.

### 비공개 Chromium 캡처 지문

| preview 합성 화면 | SHA-256 |
| --- | --- |
| `headings-outline.png` | `1d60bddc6ef610ca95cdff6259a8976c706df4de2586c1fff78c9d484dd8062e` |
| `merged-table.png` | `9b26d16e49ea08d0c1112c3108c2d54d12b7bbc1f200f21acfb3c70f0caf0fbc` |
| `native-390.png` | `269dfa95453e0cca75071e79bed8a267c172db8300c29f170adaf29811fd184b` |
| `native-1440.png` | `ba95d03c067d47faa16743a3ea22d4b662d200883379b1a66b0da9e60ffad78a` |

원시 캡처/NetLog/클립보드와 측정 샘플은 Runner의 로컬 봉인 안에만 보관한다.

### 로컬 기준선 수용 (2026-12-03)

Owner가 관측 손실을 포함한 #8 로컬 NATIVE 기준선을 수용했다. 원격 반영과 Issue 종료는 보류한다. Windows Excel·OS IME는 `NOT TESTED`이고, 후보 손실 기록과 `releaseGate=BLOCKED`를 유지한다. [Owner 결정](../../exec-plans/active/ISSUE_8.md#owner-결정--로컬-native-기준선-수용-2026-12-03)

### Owner 반영 범위 승인 (2026-12-03)

Owner가 DOC-A NATIVE 기준선 구현·자동 검증·손실 기록을 Issue #8 반영 및 종료 범위로 승인했다. 이 문서의 F01/F05 값·텍스트, F03 일부 서식, F10 대형 초안 등 관측은 유지한다. 실제 Windows Excel과 한국어 IME는 NOT TESTED이며 [#24 실환경 검증](https://github.com/planner77/bm_webeditor/issues/24)으로 추적한다. [승인 범위](../../exec-plans/active/ISSUE_8.md#10-owner-승인-기준선-범위로-반영-및-종료)
