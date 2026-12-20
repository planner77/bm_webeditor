# 실제 Windows Excel 양방향 재현

상태 **NOT TESTED**. Owner는 최종 구현 후 [#24](https://github.com/planner77/bm_webeditor/issues/24)에서 아래 목록을 실행하고 결과를 공유한다. 후보별 이슈는 적용되는 항목을 연결한다. 합성 원본은 [fixture manifest](../../packages/fixtures/data/v1/manifest.json) 및 [평가 계약](../../docs/benchmark/CRITERIA.md)에 고정한다.

## 실행 전 기록

| 필드 | 기록값 |
| --- | --- |
| 날짜/시간, 관찰자 opaque ID, 절차 ID, run 및 case ID | |
| Windows 제품/build, CPU/RAM, Excel 제품 및 정확 build/32·64비트/locale | |
| Edge 또는 Chrome 정확 build 및 브라우저 프로필, 글꼴, DPI/zoom | |
| Git SHA/dirty fingerprint/lock SHA-256, 후보 버전, NATIVE/EXTENDED, admission 근거 | |
| fixture version/hash, criteria version/hash, origin/Clipboard 권한 | |
| date1904 모드, 사용 sheet/좌표, 원본/정제 파일 hash | |

## 실제 동작

1. 실제 Windows desktop Excel에서 manifest의 합성 workbook을 연다. F04의 1900/1904 모드와 표시 서식을 각각 확인한다. 동일 Excel·브라우저 프로필에서 다른 클립보드 동작을 중단한다.
2. **Excel → Web → Excel** 방향에서 Excel 범위를 키보드 또는 기본 메뉴로 복사한다. Web에서 붙여넣고 표시, 셀 유형, 행/열, anchor/span, 서식·수식 기대값을 비교한다. Web에서 동일 범위를 복사해 새로운 Excel 영역에 붙인다. 관측 MIME 종류·크기·권한·결과를 기록한다.
3. **Web → Excel → Web** 방향에서 중립 합성 기준으로 만든 Web 원본을 복사한다. Excel에서 붙여넣기, 유형·표시·서식·수식과 상대/절대 참조 확인, Excel에서 복사, Web의 새 표/시트에 붙여넣기 순서로 관측한다.
4. 한국어 IME에서 조합 중 입력과 확정, 취소, Enter·Space·화살표, 표 및 셀 내 편집, 전환 뒤 초안과 undo를 확인한다. 기본 컨텍스트 메뉴 및 데이터 불변 여부를 기록한다.
5. Excel/브라우저의 권한·DRM 제약이나 미지원은 실제 절차와 오류를 기록하고 원본을 보존한다. 운영 문서, 원시 clipboard, 고객 데이터, 원시 화면 또는 내부 주소는 공개하지 않는다.

## Owner 실행 목록

[1900 합성 Excel 원본](../../packages/fixtures/data/v1/excel.xlsx)과 [F04 1904 원본](../../packages/fixtures/data/v1/F04/dates-1904.xlsx)을 사용한다. 각 해당 후보의 NATIVE 및 EXTENDED에서 두 방향을 각각 실행하고 [독립 기대값](../../docs/benchmark/FIXTURES.md)과 비교한다. 후보가 편입 Gate를 통과한 뒤 해당 행을 실행한다.

| 확인 | Fixture | 실행 후 비교할 항목 |
| --- | --- | --- |
| ☐ | F01 | 5×5 원본의 셀 위치, 값, 빈 셀과 빈 문자열, 앞뒤 공백 |
| ☐ | F02 | 가로·세로·복합 병합, 머리글, 값 및 span 좌표. 중간 셀만 선택할 때 거부 또는 손실 표시와 원본 보존 |
| ☐ | F03 | 글꼴·크기·색·굵기, 채우기·테두리·정렬·줄바꿈, 열 너비와 행 높이 |
| ☐ | F04 | 선행 0과 긴 숫자 텍스트, 날짜 1900/1904, 소수·퍼센트·오류 표시와 실제 셀 유형 |
| ☐ | F05 | 한글·영어·베트남어·한자, CRLF/LF·탭·따옴표·특수문자 |
| ☐ | F07~F09 | 시트 후보에서 승인된 수식과 재계산, 상대·절대 참조, 교차 시트 값·오류 및 정렬·검증 등 지원 범위 |
| ☐ | F10 | 후보별 동결 크기의 시작/종료 시간, 대기와 실행, 반복 수, 실패 |
| ☐ | F11 | 합성 보호 텍스트 및 허용된 음성 fixture의 거부·손실 표시, 원본과 새 문서의 내용 |
| ☐ | F12 | 허용된 문서·시트 조합에서 캐시 표시값, 병합, revision 고정, 취소·되돌리기·재열기 및 손실 보고 |

두 방향의 전체 동작뿐 아니라 각 중간 단계의 관측을 함께 기록한다. 차이가 발생한 첫 위치와 속성, 예상·실제값, 후보와 모드, 정확 source 및 fixture hash를 기록해 [#24](https://github.com/planner77/bm_webeditor/issues/24)에 정제된 피드백을 남긴다.

## 관측행

| 방향/단계 | case/위치/속성 | 기대 | 실제/허용 편차 | status/사유 | 손실·failure ID | 정제 file ID/hash |
| --- | --- | --- | --- | --- | --- | --- |
| | | | | | | |

성능은 F10의 승인 규모와 repetition, median/p95/max를 적용한다. 부팅 포함 여부, cold/warm, 대기·실행 시간, 관측 실패를 별도 기록한다. 결과는 `evidenceKind=WINDOWS_EXCEL`와 manual observer/procedure를 사용하고 실측이 없으면 `NOT_TESTED`로 기록한다.

## DOC-A NATIVE — I8-V13 및 I8-V14

- I8-V13 담당은 실제 Windows/Excel 환경을 보유한 Owner 또는 지정 관찰자다. 정확하게 검증할 로컬 commit을 확인하고 Hub의 문서 비교에서 Tiptap NATIVE의 F01~F05를 차례대로 연다. Web 원본 방향은 **평가 원본 열기**에서 시작한다. 붙여넣기 거부가 관측되면 메타데이터와 보이는 상태만 기록하고 안전 경계를 우회하지 않는다. 후보 관측별 합성 원본 hash와 수동 run ID를 #8 원장에 연결한다.
- I8-V14는 같은 브라우저에서 Windows 한국어 IME를 실제로 사용한다. 입력, 조합 중 Enter/Space/화살표, 확정과 취소, 표 셀 사이 Tab/Shift+Tab, 일반 문단과 표 셀에서 undo/redo, 피드백 열기/취소, 읽기 전환, 새로 열어 탭 초안 복원을 확인한다. 한/영/베트남어 문자열을 보존하고 composition 이벤트와 결과의 정제된 관측만 남긴다.
- V13과 V14를 각각 `NOT TESTED`로 유지한다. Linux Chromium의 CDP 조합 이벤트나 브라우저 클립보드 관측은 각각의 수동 증거에 합산하지 않는다.


## DOC-A EXTENDED — I13-V15 및 I13-V16 (계획, NOT TESTED)

- #13 구현·자동 검증 후 같은 exact source/lock/fixture/criteria에서 DOC-A NATIVE와 EXTENDED를 각각 실행. 같은 Windows desktop Excel/Edge 또는 Chrome build·locale·font·DPI·profile·CPU/RAM, 동일 synthetic workbook의 F01~F05 및 F04 1900/1904. 매 실행 전 모드별 초기 원본/범위/저장 상태와 run ID 확인. 다른 clipboard 사용 금지. NATIVE는 #8 수동 절차 그대로. EXTENDED는 사용자가 Excel 출처를 명시한 표 paste/copy 경로 및 실제 Ctrl+C/V/기본 메뉴 사용; 일반 문단 경로와 구분.
- Excel→Web→Excel 및 Web→Excel→Web 각각 원본/중간/최종 표시·값·타입·anchor/span·style·보호 리터럴·cached formula의 실제 상태를 고정 oracle과 대조한다. raw clipboard/실데이터 업로드 금지. 원문 hash, MIME/byte/permission/provenance, 손실/좌표 및 observer/procedure를 정제 기록. 보호 접두사/수식 실행 여부·선행0/20자리 ID/CRLF-LF-Tab 실제 확인; 실제 위험식은 합성 비활성 입력만, 안전 가드 우회 금지. 권한 부재·DRM 제약·미지원·미측정 별도.
- I13-V16 같은 PC의 실제 한국어 OS IME 일반 문단·표 셀 조합/확정/취소, 키보드·focus/undo·feedback·읽기·저장 완료/복원. 신규 대용량 저장 상태와 명시 mode switch/dirty/async write 처리도 확인. #13 I13-V15/V16 현재 NOT TESTED. #8의 종료 승인으로 #13의 필수 실환경 gate를 해제하지 않는다. 환경 부재 시 #24 후속 절차와 담당자 연결, #13 별도 Owner 승인 전 종료 금지.

### #13 구현된 EXTENDED 화면에서의 실행

1. Excel에서 범위를 복사하고 Web의 본문 빈 위치에서 **Excel 표 붙여넣기**를 선택한다. 필요하면 브라우저의 사이트 클립보드 읽기를 승인한다. 준비 상태가 표시된 뒤 Ctrl+V 또는 브라우저 붙여넣기 메뉴를 사용한다. 기존 셀은 **Excel 표로 선택 셀 바꾸기**로 교체한다.
2. Web에서 셀 범위를 선택한 뒤 **선택 표 복사** 또는 Ctrl+C로 복사한다. 읽기 권한, HTML과 일반 텍스트 선택 결과, 보호 접두사와 Excel의 표시를 각각 기록한다. 범위가 병합 셀 중간을 가르면 안전 차단과 원본 보존을 확인한다.
3. 한국어 OS IME 시험에서 **입력 조합 중입니다**와 **이 탭에 초안을 저장했습니다**의 시점을 관측한다. 저장 완료 후 같은 탭과 실측 시나리오를 다시 열고 확정한 문자열과 표 구조를 확인한다.

실행 기록은 V15/V16에 각각 추가한다. 위 절차의 Windows 실행 결과는 현재 NOT TESTED다.

### #20 V10 실제 한국어 IME와 문서 파일 작업

동결 F06/F02와 검토 대상 exact SHA에서 Windows Edge 또는 Chrome의 실제 한국어 IME를 사용한다. NATIVE 및 EXTENDED 각각에서 문단과 표 셀에 합성 한글을 입력한다. 조합 중 파일 작업이 적용되지 않는지, 한글 확정 뒤 JSON 출력·HTML 재입력의 미리 보기에서 Escape를 누르면 입력 텍스트와 선택 문맥이 유지되는지 확인한다. 적용한 뒤 undo와 새로 열기의 실제 결과를 기록한다. EXTENDED에서 합성 PNG와 TXT의 삽입·다시 열기와 읽기 모드 동작을 이어서 확인한다. 브라우저·IME 설정과 실제 키 동작·결과를 정제하여 Issue #20에 보고한다. 실제 Excel 교환은 기존 #24 절차를 적용한다.

### #46 Solo 검증판 추가 관측

#24 Owner 실측 전 NOT TESTED. 비교 후보 배점과 분리한다. 합성 직사각형 표, 교차 병합, 머리글, 서로 다른 열 너비·행 높이·배경·테두리, 한글 조합, 수식 표시값을 준비한다. [서식 편집기](../../solo/README.md#서식-편집기-사용-순서)에서 셀 밖에 붙이고 저장·다시 열기·버전 복원·공개 읽기를 비교한다. 표 복사로 Excel 빈 영역에 붙인다. 값·좌표·병합·서식·손실과 수식 실행 여부를 각각 기록한다. TSV 경로에는 치수와 병합이 없고 표시값은 계산하지 않아야 한다. 양방향 원문, 클립보드와 실제 운영 문서는 올리지 않는다.

### #48 Solo 운영 환경 피드백

Owner가 구현 후 별도 승인된 운영 환경에서 수행한다. 개발 환경에서는 실제 Windows Excel·IME 모두 NOT TESTED다. 합성 시험용 문서와 빈 통합 문서를 사용한다. 운영 DB 연결이나 배포 변경을 위한 지시가 아니다.

1. 검증 대상 버전과 이미지 식별자, Windows·Excel·브라우저 버전, 한국어 입력기와 배율을 기록한다.
2. Excel에서 위 #46 합성 표를 복사한다. Solo의 서식 문서에 붙여넣고 저장 후 다시 연다. Solo에서 표를 복사해 Excel 빈 영역에 붙인다. 두 방향의 값·행열·병합·서식·수식 실행 여부를 따로 기록한다. 줄바꿈·병합·서식이 빠지는 표시값 TSV 제한과 실제 손실을 구분한다.
3. Windows 한글 IME로 Markdown 본문, 서식 문단, 표 셀에 각각 한글을 입력한다. 조합 중 Ctrl+S와 잠시 대기, 확정 후 저장·다시 열기, 실행 취소와 다시 실행을 확인한다. 조합 중 버전 생성, 글자 중복·누락, 커서 이동과 선택 손실을 기록한다.
4. Owner가 항목별 PASS / FAIL / NOT TESTED, 재현 순서·횟수, 기대와 실제 결과, 작업 영향만 전달한다. 원문·스크린샷·운영 주소·공유 키·클립보드 내용은 제외한다. 데이터 손실이나 수식 실행 시 해당 테스트를 중단하고 재현 조건을 알린다.

비교 후보의 #24 실측과 #26~28 조건은 그대로 유지한다.
