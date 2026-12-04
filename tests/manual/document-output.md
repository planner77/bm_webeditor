# #22 실제 브라우저 PDF 저장 및 한국어 IME

상태 NOT TESTED. 대상은 Windows의 실제 Edge 또는 Chrome이다. 최종 source·lock·fixture hash, OS/브라우저/입력기 build, 설치 글꼴·DPI·PDF 대상을 기록한다. 합성 F06과 F02 원본을 연다.

- NATIVE에서 브라우저 기본 인쇄를 연다. PDF로 저장한 뒤 페이지 크기와 장수, 브라우저 UI 포함 여부, 한글/베트남어 텍스트의 선택·복사, 병합 셀 텍스트 및 잘림을 기록한다.
- EXTENDED에서 **출력 · 발표**를 열고 제목 앞에 경계를 하나 추가한다. **인쇄 / PDF 저장**에서 A4, 실제 배율, 머리글·바닥글 및 배경 인쇄 설정을 기록한다. Windows PDF 저장 대화상자로 만든 파일에서 페이지 경계, 값, 글꼴, 병합 표 폭/잘림 및 이미지 대체 문구를 확인한다. 취소 경로도 확인한다.
- 실제 한국어 입력기로 문단과 표 셀 안에서 조합을 시작한다. 조합 중 출력 진입 차단, 입력 확정 후 미리 보기의 정확한 한글, 발표 탐색, Escape·focus 복귀 및 원래 초안/undo 동작을 확인한다.
- 결과, 관측 차이 및 정제 파일 hash를 [#22](https://github.com/planner77/bm_webeditor/issues/22)에 연결한다. 원시 PDF는 로컬 비공개 경로에 둔다. 실제 Excel 실측은 별도의 [#24 Owner 목록](windows-excel.md#owner-실행-목록)을 적용한다.
