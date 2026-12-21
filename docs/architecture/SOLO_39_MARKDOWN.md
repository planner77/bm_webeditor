# BM Solo Markdown/GFM 변환 v1

[#39 검증 기록](../exec-plans/active/ISSUE_39.md) · [구현](../../solo/document/markdown/index.mjs) · [V02](../../solo/tests/codec/v02.test.mjs) · [JSON v1 계약](SOLO_38_MODEL.md)

## 사용자와 호스트의 선택

현재 사이트는 Markdown 저장과 **더보기 → 본문 .md 내보내기**를 유지한다. 미리보기가 숨긴 HTML이나 변환하지 못한 문법도 원문에서 받을 수 있다. 개발용 [#40 저장 API](SOLO_40_PERSISTENCE.md)는 전환 시 readMarkdown으로 기존 원문의 지원 여부를 검사한다. 서식 편집·파일 가져오기 UI는 후속 범위다.

| 목적 | 호출 | 보존 및 제한 |
| --- | --- | --- |
| Markdown 열기 | `readMarkdown(bytes)` | UTF-8 바이트를 복사해 두고 매번 `original()`로 새 사본을 돌려준다. 화면의 textarea, 파싱한 트리나 미리보기 HTML에서 원문을 만들지 않는다. |
| 원문 유지 | `kind === 'markdown'` | 경고를 표시하고 기존 읽기와 원문 다운로드를 계속 제공한다. 일부만 변환한 JSON은 반환하지 않는다. |
| 서식 변환 검토 | `kind === 'rich'` | `document`는 검증된 변환 후보다. 원문 교체 권한은 없다. 동일 원문에서 부여한 구조 ID는 과거 버전의 ID와 연결하지 않는다. |
| 서식 보존 | `exportFile(file)` | 이미 저장한 한 버전의 bm.file을 검증한 후 `.bmdoc.json`으로 반환한다. 제목·태그·ID·자산 목록을 보존한다. 자산 바이트, 권한, 공유 키와 이력은 포함하지 않는다. |
| 별도 사본 | `reviewMarkdownCopy(file)` | rich 파일만 받는다. 고정한 입력을 메모리에서 시험 직렬화하고 재파싱한 뒤 손실 목록을 제공한다. 사본을 내보낸 이후에도 JSON이 원본이다. |

`solo/`에서 의존성 설치 후 Node 24로 실행하는 예다. 실제 호스트에서는 사용자가 손실을 검토하고 **별도 사본**을 선택한 경우에만 confirm을 전달한다.

```js
import {readFileSync} from 'node:fs'
import {readMarkdown, exportFile, reviewMarkdownCopy} from './document/markdown/index.mjs'

const file = JSON.parse(readFileSync('tests/model/r1.json', 'utf8'))
const preserved = exportFile(file)
const review = reviewMarkdownCopy(file)
console.table(review.losses)
if (review.available) {
  const copy = review.exportCopy({confirm:true})
  const separate = readMarkdown(copy.bytes)
  console.log(preserved.extension, copy.extension, separate.kind)
}
```

`cancel()`과 사본 생성은 검토를 소진한다. 확인 누락·거절·취소·소진·생성 불가 상태에서는 바이트를 전달하지 않는다. 파일을 재입력하더라도 기존 문서나 rev를 수정하는 경로가 없다. 변경한 문서는 다시 검토한다. 외부 JSON 파일의 전송 한도·중복 키·참조 권한 확인은 [호스트의 책임](SOLO_38_MODEL.md#검증-경계)이다.

## 판정 방법

- 파서와 직렬화 도구 버전은 결과의 `codec`에 있다. 기존 표시와 같은 remark-parse 및 remark-gfm을 사용한다. Markdown 입력은 UTF-8 오류를 대체 문자로 복구하지 않는다. BOM·CRLF·탭·결합 문자와 마지막 개행의 유무는 원문 바이트로 검증한다.
- 의미 비교에서는 v1 기본값과 마크 순서를 정규화하고 구조 ID만 제외한다. 순서·내용·문단 구조·목록 시작값과 체크 상태·표 좌표와 정렬은 비교한다. 다시 Markdown으로 표현해 재파싱한 의미가 달라지면 문서 전체를 원문으로 유지한다. 진단용 경로는 배열 인덱스가 0부터 시작한다.
- 지원 범위는 빈 문서, 문단, H1~H6와 Setext, 인용, 구분선, 코드(언어 생략 시 text), 순서·글머리·작업 목록, 단순 직사각형 GFM 표, 강한 강조·기울임·취소선·인라인 코드·줄바꿈과 v1 HTTP(S) 링크다. HTML을 서식 복원 수단으로 사용하지 않는다.
- 실패 위치는 파서의 1부터 시작하는 행·열이다. 모델 오류는 해당 최상위 블록 시작점과 v1 경로를 함께 기록한다. 위치를 제공할 수 없는 파일 단위 오류는 1행 1열이다. 원시 예외·문서 내용·주소를 경고에 복제하지 않는다. 입력 호스트는 읽기 전에 크기를 제한한다.

## 원문 유지 코드

| 코드 | 이유 |
| --- | --- |
| UTF8, NUL, BYTES, TEXT | 잘못된 UTF-8, NUL, 3,200,000바이트 또는 500,000 UTF-16 단위 초과 |
| HTML, FOOTNOTE, REFERENCE, EXTERNAL_IMAGE | HTML·각주·참조 및 정의·외부 이미지의 원래 구조나 자산을 확정할 수 없다. |
| LINK, LINK_TITLE, EMPTY_LINK | 허용되지 않은 링크, 별도 제목 속성, 표시 내용 없는 링크 |
| TASK_MIX, LOOSE_LIST, RAGGED_TABLE | 체크 목록 혼합, 빈 줄로 구분한 목록, 행마다 다른 셀 수 |
| CODE_META, MARKED_BREAK, UNSUPPORTED | 코드 부가 정보, 서식 내부의 줄바꿈, 지원하지 않는 노드 |
| ROUND_TRIP, CONVERSION, 기타 모델 코드 | 재입력 의미 차이, 변환 예외 또는 v1 문서 계약 위반 |

## 서식 사본 검토 코드

아래 손실은 복수로 발생할 수 있다. 파일 항목부터 개별 서식 속성까지 `path`와 함께 표시한다. 안전한 선택은 서식 보존 파일을 유지하는 것이다.

| 코드 | Markdown 사본의 변화 |
| --- | --- |
| TITLE, TAGS, IDS, MANIFEST | 제목·태그·구조 ID·자산 목록은 본문에 싣지 않는다. |
| STYLE, UNDERLINE, BREAK | 속성별 글꼴·크기·색·정렬·간격·테두리·치수, 밑줄 또는 단일 행과 끝 줄바꿈을 잃을 수 있다. |
| TASK_LABEL | 체크 상자 앞에 본문이 필요한 경우 첫 문단으로 ‘작업’을 추가해 체크 상태를 유지한다. |
| WIDTH, HEIGHT, MERGE, HEADER, CELL_ALIGN, CELL_BLOCKS | 표 치수·병합을 풀고 좌상단에만 내용을 둔다. 첫 행이 제목 행이며 열 정렬을 적용하고 복합 셀은 텍스트로 펼친다. |
| IMAGE, ATTACHMENT, CAPTION, TABLE_REF | 이미지·첨부는 대체 문구와 설명으로 표시하고 외부 표는 안내 문구로 바꾼다. 원시 경로나 내부 키를 내보내지 않는다. |
| ROUND_TRIP, BLOCK_COUNT | 재입력 시 의미가 달라지는 최상위 블록 또는 블록 수 차이를 추가로 알린다. |
| LINK_CHANGE, TEXT, CONVERSION, 재파싱 오류 | 주소·링크 문구가 달라지거나 자동 링크가 생긴 경우, 한도 초과 또는 파싱 실패 시 사본 제공을 차단한다. 보존 파일은 별도로 받을 수 있다. |


## 0.7.0 서식 후속 계획

[첨자 및 노트 사본 정책](../exec-plans/active/ISSUE_68.md). 기존 Markdown FOOTNOTE/HTML 원문 보존을 유지하고 Markdown으로 표현하기 어려운 v2 서식은 원본 파일과 손실 안내에 의존한다. 구현 전 계획.
