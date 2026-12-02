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
