# BM Solo 문서 형식 v1

[#38 작업과 검증 상태](../exec-plans/active/ISSUE_38.md) · [설계 근거](ADR-0037-document-model.md) · [실행 스키마](../../solo/document/schema/bm-v1.schema.json) · [검증기](../../solo/document/model/index.mjs)

## 사용 범위

독립 모듈로 [#40 개발 서버](SOLO_40_PERSISTENCE.md)의 rich 저장 검증에도 사용한다. 운영 서비스는 Markdown 저장을 계속 사용한다. 운영 DB에 이 파일을 직접 넣지 않는다. 서식 원본은 `bm.document`의 `schemaVersion=1`이다. 저장 이력 rev, 초안 순번 seq, 권한과 계층은 서비스가 관리한다. `tableRef`의 `snapshotId`와 양의 안전 정수 `revision`은 #17의 고정 스냅샷을 가리킨다. 복사본을 다시 연결하거나 최신 표로 자동 교체하지 않는다.

`*.bmdoc.json`은 UTF-8 JSON 교환 파일이다. `bm.file`의 `fileVersion=1`과 제목·태그·자산 목록에 저장본 하나를 담는다. `rich`는 문서 객체를 포함하고 `markdown`은 source 하나에 원문을 유지한다. 미지원 문법을 임의로 변환하지 않는다. [원문 예제](../../solo/tests/model/m2.json)와 [서식 예제](../../solo/tests/model/r1.json)는 합성 자료다. 파일은 버전 이력이나 첨부 바이트를 백업하지 않는다.

## 호출 방법

`solo/`에서 Node 24를 사용한다. 입력은 파싱된 일반 JSON 값이다. 브라우저나 에디터 엔진을 로드하지 않는다.

```js
import {validateDocument, validateFile, canonicalJSON} from './document/model/index.mjs'
const doc = {format:'bm.document', schemaVersion:1, blocks:[{type:'paragraph',id:'p',content:[]}]}
validateDocument(doc)
const file = {format:'bm.file',fileVersion:1,title:'점검',tags:[],assets:[],content:{kind:'rich',document:doc}}
validateFile(file)
const serialized = canonicalJSON(file)
```

검증 함수는 성공 시 반환값이 없고 오류 시 `ModelError`의 code와 path를 제공한다. `canonicalJSON`도 먼저 검증한다. 객체 키와 마크 type을 오름차순으로 정렬한다. 기본값 align=start, indent=0, lineHeight=normal, header=false, verticalAlign=top, border=none, ordered start=1은 생략한다. 나머지 배열 순서와 문자열을 보존한다. source의 BOM·개행·조합 문자도 보존한다. 파일의 JSON 공백과 이스케이프 표현은 달라질 수 있다.

## 검증 경계

1. 입력 어댑터는 읽기 중 원시 바이트를 제한하고 UTF-8 및 중복 JSON 키를 파싱 단계에서 검사해야 한다. 파싱한 값만으로 원시 중복 키나 전송 크기를 복원할 수 없다. 이 모듈은 파일 I/O와 네트워크 호출을 수행하지 않는다.
2. Draft 2020-12 스키마는 닫힌 구조를 기술한다. 런타임은 동봉된 스키마의 제한된 키워드와 서로 겹치지 않는 분기만 처리한다. 표준 스키마 검사 후에도 의미 검사가 필요하다. 새 키워드나 분기를 도입할 때 두 검사와 독립 예제를 함께 갱신한다.
3. 호스트는 자산 및 외부 표의 존재·권한·버전과 실제 바이트 길이·미디어 형식·지문을 확인한다. 미해결 참조는 원본과 대체 문구를 보존하고 표시 및 다운로드를 제한한다. 링크는 명시적 클릭에 한정한다. 파일 내용으로 실행 코드나 경로를 구성하지 않는다.
4. 후속 API는 과대 요청에 413, 잘못된 신규 형식에 422를 매핑한다. 기존 원본과 이력에는 신규 쓰기 제한을 소급하지 않는다. 미지원 버전은 원본을 격리하고 자동 변환·절삭·재저장하지 않는다.

| 항목 | v1 범위 |
| --- | --- |
| 전체 | 공백 없는 입력 JSON 기준 UTF-8 3,200,000바이트. 문서 루트 포함 객체 깊이 32, 객체 100,000개. 배열·스칼라와 파일 껍데기·자산은 문서 노드에서 제외한다. 파일 전체 바이트 제한은 별도 적용한다. |
| 텍스트 | 스키마 길이는 코드 포인트 기준이고 Solo 호환 런타임 상한은 UTF-16 코드 단위다. NUL과 짝 없는 서로게이트를 거부한다. 원문 또는 본문 text·codeBlock 합계 500,000, hardBreak는 1로 센다. 제목은 공백만 허용하지 않으며 1~180, 태그는 쉼표와 공백으로 연결해 500 이하다. 중복, 빈 태그, 양끝 공백과 내부 쉼표를 거부한다. |
| ID와 서식 | ID 1~64자, 첫 문자는 ASCII 영숫자, 이후 영숫자와 밑줄·하이픈. 블록·항목·행·셀은 같은 이름 공간이다. 폰트 sans/serif/mono, 크기 8~96px, 색 #RRGGBB, 줄 간격 normal/1.15/1.5/2 문자열. 링크는 소문자 http 또는 https 스킴에 사용자 정보가 없는 절대 URL, 최대 2,048자다. 공백·역슬래시·C0/C1 제어 문자·DEL·U+FEFF는 PATTERN으로 거부한다. 호스트 앞의 빈 사용자 정보 구분자도 LINK로 거부하고 경로·쿼리·프래그먼트의 @는 보존한다. |
| 표 | 최대 10,000행, 256열, 문서 전체 점유 면적 50,000칸. 면적 확인 후 표당 한 바이트씩 점유 칸을 표시한다. 좌상단 좌표와 span 경계를 확인한 뒤 순회한다. 열 너비는 null 또는 1~16,384px, 행 높이는 같은 양의 범위다. 중첩 표와 셀 안의 표 참조를 금지한다. |
| 자산 | 파일 안에서 유일한 ID 최대 1,024개. 각 항목에 id, mediaType, byteLength(0~2,147,483,647), sha256(소문자 64자리 16진수)만 허용한다. rich의 참조 집합과 일치해야 하며 image는 image/ 형식이어야 한다. Markdown 목록은 비운다. 개별 문서 검증만으로 자산을 승인할 수 없다. |

## 오류 코드

| 코드 | 의미 |
| --- | --- |
| FORMAT, VERSION, CONST, VARIANT | 루트 식별자, 버전, 고정값 또는 노드·마크·본문 종류 오류 |
| FIELD, REQUIRED, TYPE, JSON | 미정의 속성, 필수값 누락, 타입 오류, 희소 배열·접근자 등 일반 JSON 이외의 입력 |
| ENUM, RANGE, COUNT, LENGTH, PATTERN, UNICODE | 허용 토큰, 정수, 항목 수, 길이, 표현 형식, 유니코드 제약 위반 |
| BYTES, DEPTH, NODES, TEXT, AREA | 공백 없이 직렬화한 JSON 크기, 깊이, 객체 수, 텍스트 합계, 전체 표 면적 초과 |
| ID, MARK, LINK, LIST, METADATA | 구조 ID·마크 중복, URL 해석 실패, 목록 종류별 제약, 제목·태그 오류 |
| SPAN, OVERLAP, HOLE, NESTED_TABLE | 경계 초과, 겹침, 빈 좌표, 중첩 표 |
| ASSET_ID, ASSET, UNUSED_ASSET, MEDIA | 목록 ID 중복, 참조 누락, 미사용 항목, 이미지 형식 불일치 |

## 재현

- `node --test tests/model/v01.test.mjs`로 [설계 예제](../../solo/tests/model/adr.json), M1·M2·R1, [오류 기대값](../../solo/tests/model/invalid.json), 한도와 재직렬화를 확인한다.
- 별도 검사 도구인 Python jsonschema 4.26.0 환경에서 `python3 tests/model/check-schema.py`로 표준 스키마와 공통 사례를 교차 검증한다. 배포 이미지나 앱 의존성에는 추가하지 않는다.
- #38 전체 검사는 `node verify.mjs --check-schema`로 두 검사를 먼저 실행한 뒤 기존 오프라인 제품 검사를 수행한다. 별도 Docker 호스트에서 `python3 check-docker.py --run`을 실행한다. 이 단계에서 모델은 제품 번들·Docker 입력에 포함하지 않는다. 최초 소비자가 생길 때 허용 목록과 빌드 및 런타임 검증을 함께 변경한다.


## 0.7.0 모델 후속 계획

[첨자 및 노트 모델 v2 계획](../exec-plans/active/ISSUE_68.md). 현재 v1 계약은 그대로 유지하며 신규 기능만 v2로 승격하는 방식은 구현·검증 전 계획이다.
