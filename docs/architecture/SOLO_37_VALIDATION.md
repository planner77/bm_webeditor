# 공통 문서 모델과 편집기 검증 계획

[설계](ADR-0037-document-model.md) · [이전](SOLO_37_MIGRATION.md) · [작업 순서](../exec-plans/active/ISSUE_37.md)

V01 로컬 검증 결과는 [#38 기록](../exec-plans/active/ISSUE_38.md)에서 관리한다. V02의 [#39 실행 결과](../exec-plans/active/ISSUE_39.md)와 [변환 계약](SOLO_39_MARKDOWN.md)을 확인한다. V03은 #40에서 격리 검증했다. V04와 V05의 합성 검증은 아래 #41 기록을 따른다. 현재 문서 단계의 소규모 SQLite 시험은 [상위 기록](../exec-plans/active/ISSUE_37.md)에 구분한다. 기존 후보 점수·분모·실측 조건은 바꾸지 않는다.

## 환경과 증거

- 기존 [Solo 검증](../../solo/verify.mjs)과 [컨테이너 검사](../../solo/check-docker.py)를 유지한다. 구현 이슈에서 새 모듈·자료·검사를 명시적으로 등록하고 입력 지문과 Docker 허용 목록이 하위 폴더까지 포함하는지 검사한다. 기존 루트 비교 패키지에 영향을 줄 때만 해당 비교 Runner와 동결 fixture를 함께 실행한다.
- Linux x64, Node 24, 고정 lock, 임시 SQLite, Playwright Chromium과 일반 HTML/React 호스트를 사용한다. 운영과 격리된 Docker 볼륨, 네트워크 차단 상태의 런타임을 추가한다. 실제 Windows 11, Edge·Chrome, 한글 IME와 Excel은 별도 실측하고 빌드·글꼴·DPI를 기록한다. 합성 이벤트와 실제 IME를 합산하지 않는다.
- 각 실행은 소스·lock·도구·이미지 및 합성 fixture 지문, 환경, 명령, 종료 코드, 케이스 수, 시간, 실패 ID와 재검사 상태를 남긴다. 실제 원문·백업·스크린샷·연결 정보는 로컬 보호 경로에 한정한다. 검증 전용 기대값은 구현 변환기로 생성하지 않는다.

| 자료 | 독립적으로 정할 기대값 |
|---|---|
| M1 원문 | 빈 문자열, BOM, LF/CRLF 혼합, 마지막 개행 유무, 탭과 두 칸 강제 줄바꿈, 한글 자모·베트남어 결합 문자·이모지의 길이와 바이트 |
| M2 구조 | H1~H6, 같은 제목 3개, H2→H4, Setext, 제목처럼 보이는 코드, 목록·작업·인용·링크·각주·HTML, 안전한 원문 유지 분류 |
| R1 서식 | 글꼴·색·줄간격·정렬과 병합 표, 이미지 대체 문자열, 지정 자산과 미해결 자산, 잘못된 셀 격자 및 미래 스키마 |
| D1 이력 | 빈 DB, 부모/자식/휴지통, 과거 공유 버전, 기한 경계, 현재와 다른 위치의 과거 버전, NULL·고아·순환·해시 변조 및 누락 |
| S1 크기 | 10만 자 본문, 500,000자 전후, 요청 3,200,000바이트 전후, AI 60,000자 전후, 표 30×10·100×30·500×50 및 초과 입력 |

### V01

[#38 모델 검사](../../solo/tests/model/v01.test.mjs) · [독립 스키마 대조](../../solo/tests/model/check-schema.py) · [범위와 실행법](SOLO_38_MODEL.md). 예제와 M2/R1을 읽고 직렬화→재검증을 두 번 수행한다. 정규 결과와 독립 기대 트리 일치, ID 중복·격자 구멍·과도한 계층·실행성 속성·잘못된 참조의 수용 0건이 합격이다. 입력 값이 제자리에서 변경되면 실패한다.

### V02

[#39 변환](../../solo/tests/codec/v02.test.mjs) · [Chromium 다운로드](../../solo/tests/codec/downloads.py). M1을 열기→미리보기→닫기→원문 다운로드하고 바이트 단위로 비교한다. M2에서 지원 집합은 의미 일치, 미지원 집합은 원문 접근 100% 및 손실 고지 누락 0건을 요구한다. R1을 Markdown으로 내보내 취소하거나 재입력해도 원본·rev는 바뀌지 않는다.

### V03

[#40 상세 검증 V03-01~13 / AC1~4](../exec-plans/active/ISSUE_40.md) · [API·DDL 계약](SOLO_40_PERSISTENCE.md). [저장 검사](../../solo/tests/persistence/v03.test.mjs)와 [브라우저](../../solo/tests/persistence/browser.py)를 Solo registry에 연결했다. V03-01~10은 Node 26건, V03-11은 기존 전체 검사와 Chromium, V03-12는 격리 Docker 및 공급망, V03-13은 독립 QA와 문서 검사다. 실제 지문과 재검사는 위 작업 기록을 따른다. V04/05 이전 전환 및 V09 rich 공유·AI 소비는 별도다.

#40 · 저장. 같은 baseRev로 두 쓰기를 경합해 성공 1건과 409 1건을 확인한다. 같은 요청 재전송으로 추가 rev가 발생하면 실패한다. 각 SQL 단계 직후 오류를 주입하고 재시작 후 부분 행이 없어야 한다. 구형 클라이언트의 서식 덮어쓰기 거부, metadata만 수정한 M1의 바이트, v1→v2→v3→v1 복원 결과 v4와 부모·고정 링크를 확인한다.

### V04

#41 · 전수 이전. D1 전체에서 [전수 대조](SOLO_37_MIGRATION.md)를 실행한다. 모든 키·행·원본 길이·해시·저장 시각·관계·링크가 일치하고 신규 정식 버전 0개여야 한다. 배치 커밋 직전과 직후 강제 종료 후 재개해 독립 실행과 같은 결과를 얻는다. 동일 작업 재실행은 새 행 0개다. 손상 fixture는 각각 전환을 차단한다.

### V05

#41 · 복귀. 원본 변경, 공간 부족, 도구 버전 변경, 잠금 실패를 주입한다. 후보 활성화와 원본 쓰기는 0건이어야 한다. 일반 이전 링크 1개 유지와 재해 복원 링크 0개를 독립 확인한다. 새 쓰기 전 복귀와 서식 버전·회수 이벤트 추가 후 복귀에서 데이터 유실과 폐기 링크 부활이 없어야 한다. 실제 소요 시간·추가 용량을 기록한다.

### V06

#42 · 엔진. 공통 모델→후보→공통 모델 왕복을 가짜 구현과 허용 후보에서 비교한다. 의미와 ID 차이 0건, 미지원 노드 자동 삭제 0건, 가용 명령 표시와 실제 결과 일치가 필요하다. 엔진 로드 실패 시 원본 다운로드·기존 Markdown 사용을 보장한다. 라이선스·공급망 검증 전 제품 lock에 포함하지 않는다.

### V07

#43 · 편집기. 390/768/1024/1440/1920px에서 제목·툴바·표·메뉴·AI·저장에 접근한다. 마우스, 키보드, 실제 한글 조합에서 입력·undo/redo·Ctrl+S·전환 취소·네트워크 오류를 재현한다. 이중 입력·명령 중복·전역 가로 넘침·조합 파괴 0건, 포커스 복귀와 초안 유지가 필요하다. 서식 모드에서 Markdown 열람만으로 rev가 증가하면 실패다.

### V08

#44 · 초안. 자동 저장 전·후, 명시 저장 중, 두 탭에서 교차 저장, 느린 이전 응답, 세션 만료, 오프라인 복귀, 강제 종료를 시험한다. 서버 확인된 최신 seq가 복구되고 승인 전 내용은 보존 완료로 나타나지 않아야 한다. 누적 자동 저장 100회로 정식 rev가 늘거나 공유·검색·AI로 누출되면 실패다.

### V09

#45 · 소비자. 독립 브라우저에서 v1·v2 링크를 각각 발급·교체하고 이후 저장·만료·회수·휴지통의 효과를 확인한다. 공개 응답·DOM·네트워크에 다른 버전과 내부 정보가 없어야 한다. 모의 LLM으로 기본 요청과 옵션 조합 4가지를 대조한다. R1의 .bmdoc.json을 새 문서에 재입력해 서식·블록이 일치하고 이력 복제 0건을 확인한다. 위장 파일·잘못된 버전·과대 입력·깨진 참조·외부 자동 로드도 검사한다.

### V10

#46 · 표와 자산. 기존 [#13 관측](../benchmark/doc-tiptap-extended/RESULTS.md), [#17 계약](TABLE_EXCHANGE.md), [#20 파일 검사](../benchmark/export/RESULTS.md)를 대조한다. 교차 병합의 직사각형, 표시값, 셀 좌표, 머리글·치수와 자산 참조를 저장→복원→공유 순서로 검증한다. 임의 수식 실행과 승인 없는 자산 읽기는 0건이다. 지원 서식의 손실은 개별 기록하고 Excel 왕복은 [실환경 절차](../../tests/manual/windows-excel.md)에서 별도 판정한다.

### V11

#47 · 호스트. 같은 R1을 Solo·React·일반 HTML에서 편집해 공개 이벤트 순서·의미 트리·오류와 권한을 비교한다. 전역 button/table/td CSS, 팝업, 포커스, 화면 전환과 격리된 주입 서비스를 확인한다. 5개 동시 인스턴스·100회 재연결에서 이벤트 중복, 교차 저장, 리스너·타이머 잔류가 0건이어야 한다. 패키지 두 가지의 독립 오프라인 사용 예와 지원 버전표를 남긴다.

### V12

#48 · 통합. 운영과 분리한 이미지·볼륨에서 이전→읽기 검증→쓰기 허용→재생성→온라인 백업→복구→복귀를 수행한다. 현행 #34 배포본과 후보의 지문·의존성·고지·SBOM·취약점·비루트·상태 점검·정적 파일 포함·외부 요청 부재를 기록한다. 기존 읽기·저장·로그인 회귀 및 V01~V11, V13의 필수 결함이 남으면 전환을 보류한다.

성능은 동일한 장비와 fixture로 준비 3회 후 30회 측정한다. 초기 표시, 키 입력부터 다음 표시, 변환·저장·표 붙여넣기, 100회 해제 후 잔류 메모리를 구분해 중앙값·P95·최댓값을 남긴다. M1·S1의 공통 경로는 0.1.0과 비교한다. 신규 서식 경로는 독립 기준선을 만든다. 입력 P95 50ms, 공통 경로 P95 회귀 10% 초과를 초기 조사 대상으로 제안한다. 확정된 벤치마크 배점으로 간주하지 않는다. 측정 전에 제품 허용치를 기록하고 초과분을 검토한다.

### V13

#49 · 개요와 전체 화면. M2에서 예상 제목 개수·순서·깊이를 명시하고 중복 제목 각 항목의 이동 위치를 검증한다. 접기·펼치기, 제목 수정·삭제·재배치·undo, 스크롤 현재 위치, 코드 내 가짜 제목 제외를 확인한다. 소유자 편집, 미리보기, 공유 읽기에서 각각 진입과 해제를 반복한다. 5개 폭, Esc, 팝업 중 Esc, 브라우저 거절·강제 해제, 회전, IME, 호스트 거부를 포함한다. 선택·초안·undo 손실, 권한 상승, 다른 문서 제목 노출, 불필요한 새 버전이 각각 0건이어야 한다.

## 완료 판정

개별 Issue는 AC별 실행 근거와 실패·재검사 기록을 연결한다. #48에서 고위험 원본 보존·공유 격리·롤백에 대한 읽기 전용 독립 검토를 확보한다. 해당 필수 검사 미실행·불일치·독립 검토 누락은 전환을 차단한다. Owner 수용, GHCR 게시, 운영 적용, SDK 배포, 기존 평가 이슈 종료는 각각 별도 판단한다.


## #41 V04/V05 상세 실행 연결
[이전 도구 설계](SOLO_41_MIGRATION_TOOL.md) · [V04-01~07 및 V05-01~07/AC 매핑](../exec-plans/active/ISSUE_41.md) · [원장](../ISSUE_41_FAILURE_ANALYSIS.md). [Solo 검사 목록](../../solo/verify.mjs)에 [V04](../../solo/tests/migration/v04.py), [V05](../../solo/tests/migration/v05.py), [Chromium](../../solo/tests/migration/browser_check.py)을 등록했다. [Docker](../../solo/check-docker.py) 실기동은 [두 세대 복귀 검사](../../solo/tests/migration/images.py)를 호출한다. V05-06은 전체 검사와 공급망, V05-07은 별도 독립 검토다. #36 역할 호출 선행, 독립 read-only QA, Solo 전체 V01~V05/격리 Docker 및 오류 주입을 유지한다. #40 종료·운영 교체 보류, #48 전환 Gate 및 기존 후보 평가 조건 불변.

## #48 이전 V06~V11 및 V13

[실행 증거](../exec-plans/active/ISSUE_37.md) · [편집·표·장애별 기대값](SOLO_37_EDITOR.md) · [실패와 재검사](../ISSUE_37_FAILURE_ANALYSIS.md). [등록부](../../solo/verify.mjs)는 [서버 계약](../../solo/tests/editor/contracts.test.mjs), [실제 Chromium](../../solo/tests/editor/browser.py), [가짜 구현·DOC-A·독립 호스트](../../solo/tests/editor/host.py)를 실행한다. IBus 실측은 [격리 절차](../../solo/OPERATIONS.md#서식-편집기-검증용-소스)에서 별도로 실행한다. Windows와 Excel은 [#24](../../tests/manual/windows-excel.md)에 남긴다. #48 V12의 운영 후보, 성능, 승인 및 복귀 판정은 이 항목과 구분한다.

## #48 V12 실행 연결

[등록부](../../solo/verify.mjs)의 `--check-schema --v12 --windows`는 기존 전체 검사와 [점검 모드](../../solo/tests/integration/readonly.test.mjs), [Docker](../../solo/check-docker.py), [세대별 복귀](../../solo/tests/integration/v12.py), [Windows 공개 읽기](../../solo/tests/integration/windows.py), [성능](../../solo/tests/integration/perf.py)을 실행한다. Windows 옵션을 빼면 해당 브라우저는 미실행이다. [한글 IME·재현 조건](../../solo/OPERATIONS.md#서식-편집기-검증용-소스), [측정 전 기준·결과](../exec-plans/active/ISSUE_48.md), [실패 원장](../ISSUE_48_FAILURE_ANALYSIS.md)을 함께 본다. 입력은 같은 위치의 실제 키 이벤트에서 두 번째 애니메이션 프레임까지의 근사 측정이다. 표는 합성 TSV이며 #24 실측과 구분한다.

## AC4 A안 회귀

[워크스페이스 권한·검색](../../solo/tests/integration/workspace.test.mjs)과 [10만 자 편집·복구](../../solo/tests/integration/long_text.py)를 기존 Solo 검증기에 포함한다. [IBus](../../solo/tests/editor/browser.py)에서는 Markdown 본문의 조합이 끝나기 전 초안과 정식 버전 증가가 없어야 한다. 성능은 [기존 V12](#v12)와 동일한 스크립트·순서·표본으로 평가한다. 입력 이벤트 내부의 추가 계측은 원인 분석 전용이다.

### AC4 두 번째 최적화

- 기존 V12 표본과 조사선을 그대로 사용한다. 이전 후보 대비 변화와 이번에 함께 측정한 0.1.0 대비 변화를 구분한다. 세부 구간 진단은 본 측정 집계에서 제외한다.
- 기존 문서는 [저장과 목록 갱신](SOLO_40_PERSISTENCE.md#48-ac4-기존-문서-저장과-목록-갱신)을 검증한다. 소유자 탭과 공유 탭은 요청을 분리해 기록한다.
- Owner 결정에 따라 Windows Excel과 Windows 한글 IME는 구현 후 별도 승인된 운영 환경에서 [수동 확인 후 피드백](../../tests/manual/windows-excel.md#48-solo-운영-환경-피드백)을 받는다. 개발 단계에서는 NOT TESTED로 기록한다. Linux IBus와 Windows 공개 화면 측정은 각각 독립된 증거다. #24와 #26~28의 조건을 유지한다.

### S1 프레임 진단

[실행 절차](../../solo/OPERATIONS.md#s1-장문-입력-지연-진단) · [계측](../../solo/diagnostics/input_trace.py) · [경계 검사](../../solo/diagnostics/test_input_trace.py). 0.1.0과 검증 후보에 동일한 S1을 사용한다. 조합별 임시 DB를 두고 한 라운드마다 구판 대조·후보 대조·구판 추적·후보 추적 순서와 역순을 번갈아 실행한다. 기존 perf.trial에서 브라우저 컨텍스트와 편집 화면을 매번 새로 열고 첫 글자 삽입과 저장 완료를 확인한다. 원시 CDP 레코드는 메모리에서만 처리한다.

- `marked`는 document의 keydown 캡처부터 두 번째 requestAnimationFrame 콜백까지다. V12의 `input`은 textarea의 keydown부터 잰다. 진단 마커는 별도로 예약하므로 차이를 검산한다.
- 시간순 분해는 keydown → beforeinput → input 이벤트 → window 입력 처리 → 첫 프레임 → 두 번째 프레임이다. 각 구간은 keyBefore, beforeInput, handler, toFrame1, betweenFrames다. handler는 이벤트 전파 구간으로 React 실행만을 뜻하지 않는다.
- 같은 렌더러 메인 스레드에서 측정 범위에 걸친 구간을 자르고 중복을 제거한다. task는 RunTask 구간의 합집합이다. 첫 프레임 전후의 나머지 시간 gap1·gap2는 단순히 작업 기록이 없는 간격이다. CPU 유휴나 디스플레이 대기 시간으로 단정할 수 없다.
- rendering은 Layout, UpdateLayoutTree, PrePaint, Paint, Layerize, Commit 기록의 합집합이다. Layout은 input 이벤트 전후로 구분한다. rendering은 task에 포함되는지 표본별 확인한다. 서로 다른 분해 방식이나 지표별 P95는 합산하지 않는다. 실제 V12 결과와 별도로 추적 오버헤드와 느린 표본을 기록한다.

### M1·S1 첫 표시 진단

[입력 추적](../../solo/diagnostics/input_trace.py)에 `--body M1` 또는 `--body S1`과 `--startup`을 추가한다. 기존 기본 동작은 S1 입력 추적이다. [실행 방법](../../solo/OPERATIONS.md#첫-표시와-단문-입력-진단)을 따른다. 공식 perf.py의 fixture와 시간 기준을 유지한다. 추적을 끈 대조는 기존 trial을 호출한다.

| 지표 | 의미 |
|---|---|
| jsResource | app.js 요청 시작부터 응답 완료까지 |
| jsEval | 초기 스크립트 주입부터 제목 DOM 관찰까지 동일 메인 스레드의 EvaluateScript·v8.evaluateModule 합집합 |
| openRequests | 첫 API 요청부터 제목 관찰 전 마지막 API 응답 완료까지 |
| afterResponse | 마지막 API 응답 완료부터 합성 제목이 DOM에서 관찰될 때까지 |
| beforeTitleLayout | 초기 주입부터 제목 관찰 전까지 Layout 시간 |
| afterTitleRender | 제목 관찰부터 두 번째 애니메이션 프레임까지 레이아웃·스타일·페인트·레이어·커밋 합집합 |
| titleToFrame | 위 두 시점의 전체 간격 |

관찰기는 DOM을 읽고 제목 확인 직후 해제한다. 기하 정보는 추적 중 강제로 계산하지 않는다. 프리로드 스캐너가 먼저 요청할 수 있다. 자원 요청·API 대기와 스크립트 실행은 겹치며 지표별 중앙값과 P95도 서로 다른 표본일 수 있다. 구간을 더해 첫 표시 시간을 추정하지 않는다. JS 평가는 백그라운드 파싱과 모든 후속 콜백 시간을 포함하지 않는다.

### A안 상세 진단

`input_trace.py --detail`은 기존 시작 추적을 포함한다. 공식 V12와 같은 문서 생성·탐색·입력·저장 순서에서 대조 2그룹과 CDP 추적 2그룹을 순방향·역방향으로 번갈아 실행한다. 그룹마다 독립 DB에 같은 수의 문서를 만든다. 각 그룹의 첫 3회는 예열, 이후 30회에 중앙값·P95·최대를 구한다. 구판과 후보를 같은 순번으로 비교한다. 세부 계측이 없는 대조에도 표본 경계에서 Linux PSI를 읽는다. [실행 절차](../../solo/OPERATIONS.md#a안-부하와-브라우저-구간-확인)를 따른다.

- backgroundParse는 app.js 요청부터 제목 관찰까지 같은 렌더러의 다른 스레드에 잡힌 v8.parseOnBackground 시간의 합집합이다. 다른 스크립트가 포함될 수 있다. foregroundCompile은 초기 주입~제목 관찰 도중 메인 스레드 v8.compile·v8.compileModule이다. 0은 해당 이벤트가 관찰되지 않은 경우도 포함한다.
- responseScript는 마지막 API 응답 완료 후 제목 관찰까지 FunctionCall·v8.callFunction 합집합이다. React 이외의 콜백과 브라우저 동작도 포함될 수 있다. titleLayout과 titlePaint는 제목 관찰 후 두 번째 프레임까지의 Layout과 PrePaint·Paint·Layerize·Commit 구간이다. 서로 중첩되는 지표를 합산하지 않는다.
- windowMs는 합성 문서 생성부터 페이지 정리까지의 경과 시간이며 추적을 켜면 CDP 준비·수집·해석도 포함한다. cpuPressurePct·ioPressurePct·memoryPressurePct는 Linux 전체 some 누적 마이크로초 증가량을 경과 마이크로초로 나눈 백분율이다. 개별 입력의 CPU 사용률이나 Windows 호스트 전체의 부하로 해석할 수 없다. 느린 측정값을 제외하거나 보정하는 데 쓰지 않는다.

## 운영 인수 기록

[0.3.0 전환 결과](../exec-plans/active/ISSUE_48.md#030-운영-전환)에서 동결 백업, 전체 행과 Markdown 바이트 대조, 읽기 전용 점검 및 기동 후 독립 백업 검사를 확인한다. V12의 합성 쓰기·복귀 및 Windows 실사용 피드백과 구분한다.
