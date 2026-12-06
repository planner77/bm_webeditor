# #22 DOC-A 출력 실측

[Work Packet](../../exec-plans/active/ISSUE_22.md) · [계획](PLAN.md) · [실패 원장](../../ISSUE_22_FAILURE_ANALYSIS.md) · [동결 기준](../CRITERIA.md)

| Candidate/mode | PDF | SVG | 수동 페이지 및 발표 |
| --- | --- | --- | --- |
| DOC-A NATIVE | Chromium 기본 A4 인쇄에서 F06 2장과 F02·F12 캐시 복사 각 1장을 생성했다. 텍스트 추출에 개요·한국어/영어/베트남어와 편집기 화면의 UI 문구가 나타난다. | 설치된 NATIVE 앱에는 SVG 출력 경로가 없다. | 기본 앱에 수동 경계나 발표 진입점이 없다. |
| DOC-A EXTENDED | 검증한 읽기 전용 출력물에서 실제 PDF를 생성했다. F06 수동 경계 2장, F02 복합 병합 1장, F12 캐시 복사 1장, F10 50×20 표 5장. | 브라우저 feasibility probe에서 SVG text/rect 렌더링을 확인했다. 범용 문서 SVG 출력은 미제공. | 출력 세션의 최상위 블록 경계 추가·제거·초기화, 페이지 전환 및 이전/다음, 읽기 전용 미리보기, Escape와 focus 복귀를 확인했다. |
| DOC-B NATIVE/EXTENDED | BLOCKED/NOT TESTED | BLOCKED/NOT TESTED | BLOCKED/NOT TESTED |

- EXTENDED 인쇄는 A4 14mm 기본 여백이다. Playwright가 앱에서 생성한 검증된 미리보기 문서를 Chromium에서 독립적으로 열어 PDF로 만들었다. F06은 A4 594.96×841.92pt이며 두 번째 장이 선택한 제목에서 시작한다. 한글, English, tiếng Việt 및 인용을 실제 PDF 텍스트에서 확인했다. 로컬 폰트 대체와 Unicode 매핑을 확인했으며 다른 OS의 글리프·배율은 별도 검증 대상이다. 실제 Windows 인쇄 대화상자 저장과 OS IME는 [수동 절차](../../../tests/manual/document-output.md)에 남긴다.
- F02 프리뷰의 18개 anchor와 복합 colspan/rowspan, PDF의 셀 텍스트를 각각 확인했다. F12는 합성 캐시 값 2·4와 A2:B2 병합이고 실제 시트 연결은 #18/#19 범위다. F10 넓은 표는 출력 폭에 재배치했다. 긴 표 한 블록은 여러 물리 PDF 페이지로 이어질 수 있다.
- 링크 동작은 제외했다. 이미지와 로컬 첨부는 파일/바이트 대신 대체 문구를 출력한다. #20 원본 snapshot은 렌더링 전후 일치했다.
- SVG text/rect probe는 F06 제목, F02 span 도형과 F12 캐시 문구를 벡터로 표시했다. XHTML `foreignObject`는 Chromium에서 보였으며 같은 유형의 독립 격리 GdkPixbuf/librsvg 관측에서는 내용이 투명하게 남았다(불투명/반투명 픽셀 0). PNG `image` 래퍼도 Chromium에서 표시됐고 SVG 텍스트 노드는 없다. 범용 SVG에서는 글꼴 이식성, 줄바꿈·복합 레이아웃 등 추가 비용이 남아 있다. SVG를 출력 UI에 추가하거나 배점을 산정하지 않았다.

격리 GdkPixbuf 2.42.10/librsvg 2.58.0 보완 probe의 벡터 76,571px, `foreignObject` 0px, F06 PNG 래스터 래퍼 1,024px가 렌더링됐다. 각 원본은 합성 fixture를 사용하며 결과는 브라우저/도구에 종속된다. NATIVE 추가 F02/F12 기본 인쇄에서 기대 표시값 누락 0을 관측했다.

## 최종 evidence

FULL `20261204044018-9ce8d7af87f3`의 Chromium preview/dev에서 F10 PDF는 각각 5장이다. 동결 좌표의 빈 셀과 표시값 1,000개 위치(숫자 910·빈 셀 90)를 모두 대조해 일치했다. F06 EXTENDED PDF의 실제 포함 폰트는 WenQuanYi Zen Hei·Liberation Sans였다. PDF와 UI 캡처의 원문은 비공개 증거에 저장했다.

| 최종 preview 산출물 | SHA-256 |
| --- | --- |
| f06-native-browser.pdf | `574d81e4782e3f1093257f6a1163d1b7ab454abd46132ce24e325fdace22f3d6` |
| f06-extended.pdf | `d6b7dbaaa88b939377a7b45232e3f5d31d46339e066f2a9056666d8e41a83b9b` |
| f02-merged.pdf | `6d57fcc929803e1620f0e9a8cad887bafdf4bd4f0b2ef4ff41da91fcc9ce53ee` |
| f12-cached.pdf | `7f80a775836570ee8b2df663e78cf3590ce064c7f7dd9184e14237003703c49a` |
| f10-wide-tall.pdf | `146b3d66944f66582c905010a46febb312cba3c1ed449efb0ccf93534cacba00` |
| preview.png | `9db61c262d8e0527e7867a649f566aecf58e71700401ca7f3f401262d1111b36` |

[정확 source·환경·봉인과 잔여 Gate](../../exec-plans/active/ISSUE_22.md#실제-quick-및-최종-full).

## 최신 main 재검증

2026-12-07 통합 FULL `20261206212346-89ce56600ca4`의 preview/dev F10 PDF에서 각각 5장과 위치 1,000개 일치(표시값 910·빈 셀 90)를 확인했다. SHA-256은 preview `4864897b0a33479bafc5747d63b0c5ba90419b883f50130d3ac47b2640bf32d7`, dev `87cd16765b3ff4e79863b0914a48d8b6bef080c60c4fecd5ea1a2bb008bd65bf`다. F06 NATIVE/EXTENDED 2장과 F02/F12 각 1장을 새 preview에서 확인했다. [통합 증거](../../exec-plans/active/ISSUE_22.md#최신-main-기준-full-및-통합-판정).
