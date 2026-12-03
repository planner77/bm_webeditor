# #20 DOC-A 문서 내보내기 및 로컬 파일 비교

[Work Packet 및 실제 검증](../../exec-plans/active/ISSUE_20.md) · [실패·미검증 기록](../../ISSUE_20_FAILURE_ANALYSIS.md) · [동결 fixture](../FIXTURES.md) · [평가 기준](../CRITERIA.md).

| 시나리오 | NATIVE | EXTENDED |
| --- | --- | --- |
| F06 JSON | 현재 엔진·모드·fixture revision을 포함하는 원본 snapshot. | 동일 계약, 로컬 asset의 digest 및 참조를 보존. 참조 byte는 IndexedDB에 별도 저장. |
| F06 HTML | Tiptap `getHTML()`의 안전한 fragment를 출력하고 allowlist 및 schema로 재입력한다. | 동일. typed 셀 origin, 일부 셀 서식 및 행 높이는 HTML 재입력에서 손실될 수 있다. |
| F06/F02 Markdown | 설치된 NATIVE 확장 집합에서 UNSUPPORTED. | GFM과 허용된 HTML fragment. 변환 후 같은 블록으로 복원되지 않으면 schema HTML을 사용한다. 복합 병합·머리글·표시값을 보존한다. HTML을 차단하는 별도 Markdown 렌더러는 이 보완을 표시하지 않을 수 있다. |
| F12 cached copy | 별도 엔진 조합 및 live reference 실측 대기. | F12 r1 캐시와 2×2 병합을 합성 문서로 재입력한다. [#17 기존 harness](../../../tests/unit/exchange/revision.test.mjs)가 r2, STALE 및 수식/유효성 검사 손실을 독립 확인한다. |
| F06 PNG/TXT | 파일 붙여넣기와 첨부 관리 UNSUPPORTED. 기존 합성 fixture 이미지는 로컬 앱 리소스로 표시한다. | PNG 붙여넣기·선택 및 TXT 파일 선택. 검증된 PNG를 blob URL로 표시하고 TXT는 다운로드한다. JSON은 같은 탭·fixture 보관소에서 참조를 해석한다. HTML/Markdown은 파일명과 파일 필요 메시지를 표시한다. |

F06의 `#overview`는 기존 엔진에서 링크 문자열이 남고 문단 ID가 보존되지 않는 관측이다. JSON은 현재 엔진 원본을 저장한다. HTML·Markdown 가져오기는 별도 형식의 파일을 미리 보기·확인 후 새 revision으로 적용하며, 기존 편집은 실행 취소로 복원할 수 있다.

`@tiptap/markdown` 3.35.1 및 전이 `marked` 17.0.6 (MIT), DOC-A EXTENDED 전용. [Tiptap Markdown Manager](https://tiptap.dev/docs/editor/markdown/api/markdown-manager) · [정확한 lockfile](../../../package-lock.json) · [상위 라이선스 원문](../../../THIRD_PARTY_NOTICES.txt).

fixture, #4 v1-rev1 분모·점수·anchor 및 #8/#13 원본 관측은 그대로 적용한다. 새 점수 산정은 N/A(범위 외). DOC-B는 #14/#28 편입 전 BLOCKED/NOT TESTED. Windows Excel과 실제 OS IME는 NOT TESTED.

## 실측 결과

- F06 양쪽 모드 JSON 재입력의 원본 content가 일치했다. HTML 재입력에서 독립 oracle의 H1~H6와 추가 H2, 인용, ordered/unordered 목록, 링크 문자열과 주요 mark를 확인했다. `#overview` 대상 누락을 표시한다.
- F02 NATIVE JSON/HTML 및 EXTENDED Markdown 재입력에서 25개 논리 위치, 18개 anchor, 병합 형태와 셀 표시값을 확인했다. EXTENDED HTML 보완은 혼합 Markdown에서 `rowspan`/`colspan`을 보존한다. F12의 캐시값 2·4와 A2:B2 병합은 합성 문서에서 확인했고, r2 3·6 및 STALE·loss는 #17 계약 회귀 결과다.
- F06 PNG는 Chromium에서 실제로 16×16 픽셀로 디코딩됐다. TXT를 재시작 뒤 다운로드하고 합성 원래 바이트와 비교했다. v1 초안 이전, abort, 사람의 명시적 초기화, undo/redo, 다른 탭 가져오기 차단, 로컬 파일 누락·digest 불일치, 개수·용량 한도를 각각 확인했다. 브라우저가 강제 종료되는 타이밍에 참조 없이 저장된 파일은 해당 탭·fixture 초기화 때 제거된다.
- 자동 FULL 25/25, Vitest 111/111, Chromium dev/preview 각 45/45. 실제 한국어 OS IME는 NOT TESTED로 release gate BLOCKED. [정확 소스·환경·fixture 및 영수증](../../exec-plans/active/ISSUE_20.md#최종-로컬-검증-및-반영-판정).

Owner는 위 자동 검증 범위의 DOC-A 수용을 승인했다. DOC-B 비교는 [#30](https://github.com/planner77/bm_webeditor/issues/30), 실제 한국어 OS IME와 Excel 실측은 [#24](https://github.com/planner77/bm_webeditor/issues/24)에서 추적한다.
