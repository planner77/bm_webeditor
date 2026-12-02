# 실제 Windows Excel 양방향 재현

상태 **NOT TESTED**. #8~#16의 후보별 검증과 #24의 동일 환경 실측에 사용한다. 합성 원본은 [fixture manifest](../../packages/fixtures/data/v1/manifest.json) 및 [평가 계약](../../docs/benchmark/CRITERIA.md)에 고정한다.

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

## 관측행

| 방향/단계 | case/위치/속성 | 기대 | 실제/허용 편차 | status/사유 | 손실·failure ID | 정제 file ID/hash |
| --- | --- | --- | --- | --- | --- | --- |
| | | | | | | |

성능은 F10의 승인 규모와 repetition, median/p95/max를 적용한다. 부팅 포함 여부, cold/warm, 대기·실행 시간, 관측 실패를 별도 기록한다. 결과는 `evidenceKind=WINDOWS_EXCEL`와 manual observer/procedure를 사용하고 실측이 없으면 `NOT_TESTED`로 기록한다.

## DOC-A NATIVE — I8-V13 및 I8-V14

- I8-V13 담당은 실제 Windows/Excel 환경을 보유한 Owner 또는 지정 관찰자다. 정확하게 검증할 로컬 commit을 확인하고 Hub의 문서 비교에서 Tiptap NATIVE의 F01~F05를 차례대로 연다. Web 원본 방향은 **평가 원본 열기**에서 시작한다. 붙여넣기 거부가 관측되면 메타데이터와 보이는 상태만 기록하고 안전 경계를 우회하지 않는다. 후보 관측별 합성 원본 hash와 수동 run ID를 #8 원장에 연결한다.
- I8-V14는 같은 브라우저에서 Windows 한국어 IME를 실제로 사용한다. 입력, 조합 중 Enter/Space/화살표, 확정과 취소, 표 셀 사이 Tab/Shift+Tab, 일반 문단과 표 셀에서 undo/redo, 피드백 열기/취소, 읽기 전환, 새로 열어 탭 초안 복원을 확인한다. 한/영/베트남어 문자열을 보존하고 composition 이벤트와 결과의 정제된 관측만 남긴다.
- V13과 V14를 각각 `NOT TESTED`로 유지한다. Linux Chromium의 CDP 조합 이벤트나 브라우저 클립보드 관측은 각각의 수동 증거에 합산하지 않는다.
