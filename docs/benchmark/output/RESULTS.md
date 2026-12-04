# #22 DOC-A 출력 실측

[Work Packet](../../exec-plans/active/ISSUE_22.md) · [계획](PLAN.md) · [실패 원장](../../ISSUE_22_FAILURE_ANALYSIS.md) · [동결 기준](../CRITERIA.md)

| Candidate/mode | PDF | SVG | 수동 페이지 및 발표 |
| --- | --- | --- | --- |
| DOC-A NATIVE | Chromium 기본 A4 인쇄의 F06 PDF 2장 생성. 텍스트 추출에 개요·한국어/영어/베트남어와 편집기 화면의 UI 문구가 나타난다. | 설치된 NATIVE 앱에는 SVG 출력 경로가 없다. | 기본 앱에 수동 경계나 발표 진입점이 없다. |
| DOC-A EXTENDED | 검증한 읽기 전용 출력물에서 실제 PDF를 생성했다. F06 수동 경계 2장, F02 복합 병합 1장, F12 캐시 복사 1장, F10 50×20 표 5장. | 브라우저 feasibility probe에서 SVG text/rect 렌더링을 확인했다. 범용 문서 SVG 출력은 미제공. | 출력 세션의 최상위 블록 경계 추가·제거·초기화, 페이지 전환 및 이전/다음, 읽기 전용 미리보기, Escape와 focus 복귀를 확인했다. |
| DOC-B NATIVE/EXTENDED | BLOCKED/NOT TESTED | BLOCKED/NOT TESTED | BLOCKED/NOT TESTED |

- EXTENDED 인쇄는 A4 14mm 기본 여백이다. Playwright가 앱에서 생성한 검증된 미리보기 문서를 Chromium에서 독립적으로 열어 PDF로 만들었다. F06은 A4 594.96×841.92pt이며 두 번째 장이 선택한 제목에서 시작한다. 한글, English, tiếng Việt 및 인용을 실제 PDF 텍스트에서 확인했다. 로컬 폰트 대체와 Unicode 매핑을 확인했으며 다른 OS의 글리프·배율은 별도 검증 대상이다. 실제 Windows 인쇄 대화상자 저장과 OS IME는 [수동 절차](../../../tests/manual/document-output.md)에 남긴다.
- F02 프리뷰의 18개 anchor와 복합 colspan/rowspan, PDF의 셀 텍스트를 각각 확인했다. F12는 합성 캐시 값 2·4와 A2:B2 병합이고 실제 시트 연결은 #18/#19 범위다. F10 넓은 표는 출력 폭에 재배치했다. 긴 표 한 블록은 여러 물리 PDF 페이지로 이어질 수 있다.
- 링크 동작은 제외했다. 이미지와 로컬 첨부는 파일/바이트 대신 대체 문구를 출력한다. #20 원본 snapshot은 렌더링 전후 일치했다.
- SVG text/rect probe는 F06 제목, F02 span 도형과 F12 캐시 문구를 벡터로 표시했다. XHTML `foreignObject`는 Chromium에서 보였으며 독립 SVG 도구 호환은 NOT TESTED. PNG `image` 래퍼도 Chromium에서 표시됐고 SVG 텍스트 노드는 없다. 범용 SVG에서는 글꼴 이식성, 줄바꿈·복합 레이아웃 등 추가 비용이 남아 있다. SVG를 출력 UI에 추가하거나 배점을 산정하지 않았다.
