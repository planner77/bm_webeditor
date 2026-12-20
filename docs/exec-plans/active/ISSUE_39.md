# #39 · Markdown/GFM 변환과 원문 보존·손실 보고

[GitHub 원본](https://github.com/planner77/bm_webeditor/issues/39) · [상위 계획과 공통 실행 조건](ISSUE_37.md) · [설계](../../architecture/ADR-0037-document-model.md) · [이전 절차](../../architecture/SOLO_37_MIGRATION.md)

**LOCAL_VERIFIED · V02 통과** · MEDIUM · 설계 기준 b935feb171c3830940c2df2e7e2db62c6c43310a · 착수 main 3ddd865a5a83104c5bfd65ae16c84181db057625 · 2026-12-20. 선행 [#38](ISSUE_38.md).

기존 react-markdown/remark-gfm 표시와 #20 결과를 대조한다. 지원 구문은 의미 왕복, 범위 밖 구문은 원문 유지 경로로 보낸다.

## 실행 범위

- 담당은 Solo 단일 작성자다. 구현 범위는 `solo/document/markdown, tests/codec`이다. 공통 파일 변경은 선행 결과를 병합한 뒤 한 명만 수행한다.
- REUSE_DECISION · #20 F06 손실과 skipHtml, M1·M2 원문 자료.
- UI_POLICY_RESULT · 직접 화면 변경 없음. API 변화는 후속 소비자 검증에 연결한다.
- TEST_LIFECYCLE_REVIEW · 기존 회귀를 유지하고 [V02](../../architecture/SOLO_37_VALIDATION.md#v02)를 검증 목록에 등록한다. 원문/의미 대조표와 손실 분류별 검증 결과를 남긴다.

## 인수 조건

- [x] Markdown으로 표현할 수 없는 서식은 별도 형식 `*.bmdoc.json`에 보존하고, Markdown으로 내보낼 때 손실을 항목별로 고지한다.
- [x] 원문 바이트 보존과 JSON 의미 동등성을 별도로 판정하고 파서 버전·경고 위치·이유를 기록한다.
- [x] HTML·각주·참조 링크·복합 표와 변환 오류에서 원문 다운로드 및 기존 읽기 경로가 유지된다.
- [x] 서식 손실이 있는 Markdown은 원본을 덮어쓸 수 없고, 명시적 별도 내보내기만 허용한다.
- [x] 검사·실패·재검사·미실행 및 사용자 안내를 실제 결과로 갱신한다.

[호출법과 손실 코드](../../architecture/SOLO_39_MARKDOWN.md) · [실패 원장](../../ISSUE_39_FAILURE_ANALYSIS.md). [실패 원장 연결](../../REGRESSION_INDEX.md)과 #37의 별도 승인 조건을 유지한다.

## 최초 착수 범위

[선행 #38 종료](https://github.com/planner77/bm_webeditor/issues/38#issuecomment-7884859519)를 확인했다. 이번 위임은 #39 착수까지다. LOCAL_ONLY / SINGLE, 관리자가 원문 보존 기준과 기존 경로를 조사하고 격리된 합성 문서로 미리보기·다운로드를 측정한다. 운영 DB, UI, 편집기, 저장 API, 패키지 및 lock은 변경하지 않는다. 구현 완료·배포·종료는 이번 단계에 포함하지 않는다.

- REUSE_DECISION · [#20 F06 결과](../../benchmark/export/RESULTS.md)의 HTML 보완 경로는 Solo의 skipHtml에서 복원 근거로 사용할 수 없다. [기존 화면](../../../solo/app.jsx)의 react-markdown 10.1.0과 remark-gfm 4.0.1, 고정 lock의 remark-parse 11.0.0, mdast-util-from-markdown 2.1.0 및 mdast-util-to-markdown 2.2.0을 확인했다(모두 MIT). 전이 패키지를 직접 사용하기 전 명시적 의존성 및 오프라인 설치를 검토한다.
- TEST_LIFECYCLE_REVIEW · #20·#38 원장과 기존 [브라우저 검사](../../../solo/browser.py), [V01](../../../solo/tests/model/v01.test.mjs)을 대조했다. V01은 교환 파일의 문자열을 검증한다. 기존 Solo 검사는 브라우저에서 실제로 받은 .md 바이트와 저장 이력을 대조하지 않는다. [M2](../../../solo/tests/model/m2.json)와 [R1](../../../solo/tests/model/r1.json)은 재사용한다.

## 착수 당시 기존 경로 측정 · 2026-12-20

- [착수 main](https://github.com/planner77/bm_webeditor/commit/3ddd865a5a83104c5bfd65ae16c84181db057625)과 [#38 릴리스 검증](ISSUE_38.md)의 Solo 실행 입력·lock·번들이 동일하다. Linux x64, Node 24.22.3, npm 11.19.1, Python 3.12.11, Playwright 1.66.1, Chrome for Testing 153.0.8010.12. 임시 SQLite와 루프백 서버만 사용했다.
- 합성 원문 8개를 아래 순서로 UTF-8 JSON 배열(공백·ASCII 강제 이스케이프·마지막 개행 없음)로 묶은 SHA-256은 `0649e7037602d9d302081e70663e688ee5f555d85f95a30b6775dbcdde4a51cc`다. M2는 기존 fixture의 content.source다. 아래 문자열은 JSON 표기다.

| 입력 | 원문 | 다운로드 바이트 | SHA-256 앞 12자리 | 입력란과 원문 |
| --- | --- | ---: | --- | --- |
| M1-1 | `""` | 0 | e3b0c44298fc | 일치 |
| M1-2 | `"끝"` | 3 | fa22cdfb3221 | 일치 |
| M1-3 | `"끝\n"` | 4 | 2f25494e407d | 일치 |
| M1-4 | `"\ufeff\t가 a\u0301 🙂  \r\n\n"` | 24 | a10bfaf4eae2 | 개행 차이 |
| M1-5 | `"Vie\u0323\u0302t\r\n목록\n\t끝  \n"` | 24 | 25cadb02d029 | 개행 차이 |
| 참조 링크 | `"[참조][id]\n\n[id]: https://example.org\n"` | 40 | 870048a2cfaf | 일치 |
| HTML 표 | `"<table><tr><td colspan=\"2\">병합</td></tr></table>"` | 51 | 5ff6dfa5ed38 | 일치 |
| M2 | 기존 원문 전체 | 226 | 7271d2e8d3ee | 개행 차이 |

1. 비공개 임시 검사 `python3 baseline39.py` 1회, exit 0, 7.005초. API로 각 원문을 생성한 뒤 Chromium에서 열기 → 미리보기 → 작성 → 더보기 → 본문 .md 내보내기를 수행했다. 실제 다운로드 UTF-8 바이트, get 결과 전체, history 1건 유지가 각각 8/8 일치했다. 외부 요청·페이지 오류 0건. CRLF가 포함된 3건은 입력란 값이 원문과 달랐다. 본문을 편집하지 않았을 때는 저장 원문을 그대로 사용한다.
2. 비공개 조사 `node parse39.mjs` 1회, exit 0, 289ms. 설치된 unified 11.0.5에 remark-parse와 remark-gfm을 연결해 8건의 구문 트리를 확인했다. 참조 링크와 정의는 1행 1열·3행 1열, HTML 표는 1행 1열이었다. M2 각주 참조·정의와 HTML은 각각 16행 3열·17행 1열·18행 1열이었다. 이 값은 파서 관측 결과다. 경고 위치의 독립 기대값은 원문에서 따로 대조한다.
3. 다음 구현에서는 지원 구문을 JSON 의미 트리로 대조하고 HTML·각주·참조·복합 표와 파싱 실패는 문서 전체를 원문으로 유지한다. R1은 서식·병합·자산별 손실 및 원본 불변성을 확인한다. 동의 전 파생본 생성 차단, 취소와 재입력, rev 보존, 변환 실패 중 원문 접근까지 검증해야 V02를 판정한다.

두 임시 검사 원문 합계 529바이트, 실행 요약 JSON 804바이트. 관리자가 단독 실행했고 위임 0건, 세부 모델·effort·토큰은 UNKNOWN이다. 이 착수 기록은 기존 경로의 관측이며 새 변환기와 전체 V02는 NOT TESTED다. 구현 단계에서 Solo 검증 목록과 지문에 정식 검사·fixture를 등록한다. 기존 회귀를 삭제하지 않는다. 사용자 절차·제품·정책 변경이 없어 README, DESIGN, AGENTS 및 #39 이미지 게시·배포는 N/A다.

## 구현 계획 · 2026-12-20

기준 main `3b3dee17a7b18a7fec13c841e8c96befeb053664`. Owner의 잔여 작업 요청으로 AC1~5 구현과 검증, 문서·Issue 갱신 및 조건 충족 시 일반 FF까지 진행한다. MEDIUM, LOCAL_ONLY / SINGLE. 공통 모델·서비스·UI·DB 변경, #40 이후 구현, 별도 승인 대상인 이미지 게시·운영 배포·종료는 제외한다.

- REUSE_DECISION · Solo lock에 있는 unified·remark-parse·remark-stringify를 같은 버전으로 직접 선언하고 remark-gfm과 조합한다. #38 문서·파일 검증기와 정규 직렬화, M2/R1, 기존 임시 서버와 Chromium 경로를 사용한다.
- TEST_LIFECYCLE_REVIEW · V01과 기존 제품 검사를 유지한다. V02에 지원 구문 독립 기대값, 미지원·오류 원문 복구, 경고 위치와 손실 목록, 동의·취소·재입력 불변성, 실제 다운로드 검사를 추가한다. 의존성 트리와 고지, 오프라인 설치, Docker 실기동을 확인한다.

## V02 검증 결과 · 2026-12-20

[구현 7250cee](https://github.com/planner77/bm_webeditor/commit/7250cee3f22b7f62b834f37403b4757cd3009c1a)에서 실행했다. 후속 커밋은 문서만 변경한다. workflow_mode=LOCAL_ONLY. SINGLE로 분석하고 원문·별도 사본 경계의 독립 검토에만 MULTI를 사용했다. 관리자 1명이 코드·검사·문서를 작성했고 읽기 전용 검토자 1명이 링크·줄바꿈·취소 결함을 재현했다. 위임 1회, 중복 편집 0건. Codex 기본 모델 상속, 세부 모델·effort·토큰 실측은 UNKNOWN이다.

| AC | 실제 결과 |
| --- | --- |
| 1 | R1을 단일 버전 .bmdoc.json으로 보존한 후 입력 트리와 자산 목록 모두 일치했다. Markdown 사본의 항목별 경고 26개와 재입력 차이가 있는 최상위 블록 6개를 구분했다. 병합 영역은 좌상단만 채우고 다른 셀은 비운다. |
| 2 | M1과 M2는 원본 바이트를 대조했다. M2 지원 부분의 제목 7개·코드·중첩 작업 목록·인용 링크와 추가 마크·줄바꿈·순서 목록·단순 정렬 표는 수작업 기대 트리와 일치했다. 버전·경고 코드·위치 또는 경로를 확인했다. |
| 3 | M2 전체에서 각주 16행 3열, 정의 17행 1열, HTML 18행 1열 경고 일치. 참조와 정의 2건·복합 HTML 표 1건 일치. [기존 8개 원문](#착수-당시-기존-경로-측정)에 빈 인용문으로 인한 COUNT 오류를 더해 Chromium 미리보기·다운로드 9/9 바이트 일치, get 결과와 이력 변경 0건. 변환 모듈과 기존 사이트 검사를 분리했다. |
| 4 | R1 취소·확인 누락·반복·재입력과 검토 도중 변경을 검사했다. 원본과 합성 rev는 그대로다. 지원하지 않는 링크 생성, 과대 사본은 차단하고 보존 파일을 유지한다. 실제 rich 저장은 #40 이후 범위다. |
| 5 | [V02](../../../solo/tests/codec/v02.test.mjs) 29/29, [다운로드](../../../solo/tests/codec/downloads.py) 9/9. 직접 재검사와 원인은 [원장](../../ISSUE_39_FAILURE_ANALYSIS.md)을 따른다. [개발 안내](../../../solo/README.md)와 호출 예제를 확인했다. |

- `solo/`에서 `node verify.mjs --check-schema` 1회 exit 0, 20.148초. V01 41/41, 독립 Draft 2020-12 정상 3·오류 30건 일치, V02 29/29, 오프라인 설치·의존성·빌드, 기존 8/8, Playwright 5개 너비 및 다운로드, Docker 정적 검사 통과. Node skip·취소 0. 앞선 브라우저 직접 실행 1회 16.047초 통과.
- `python3 check-docker.py --run` 1회 exit 0, 48.254초. linux/amd64 이미지 ID `sha256:52d3c8ac0608204d8437f7d8190960a57ac7da8447eaf03e7e68ebc151ba2395`. 일부 빌드 레이어 캐시 사용, Docker 빌드 내 8/8, 로컬과 이미지 파일 11개 일치, 격리 컨테이너 4회 healthy, 백업·복원·이전 링크 거부·재발급·회수·재저장 통과. 원시 로그 두 건 15,460바이트, 비공개 JSON 요약 1,709바이트. 기존 PASS 재사용 0건.
- Linux x86_64, Node 24.22.3, npm 11.19.1, Python 3.12.11, jsonschema 4.26.0, PyYAML 6.0.5, Playwright 1.66.1, Chrome for Testing 153.0.8010.12, Docker 29.8.0, Compose 5.5.1. 환경 목록 SHA-256 `8cfbfda293ca60dc0d66f6bcc3adf24d25e6a03652ff653337231cc4fb7ed776`.
- Solo 입력 SHA-256 `1e25114a812db56215181a4ba2a4e6b160c44a784fd969358436f1ba41b6dab5`, lock `231f8a61eef19a16d450d626ffff719271300250d33d0e2feab08f7bd8786ce2`, `sha256sum tests/codec/originals.json tests/model/{m2,r1,adr}.json | sha256sum` 결과 `f3fce1467a9279b33ba14bb1c7494e0ec7c8c5b280ff369b57e105d7d35252c7`.
- lock은 루트 직접 선언 3개만 추가했다. 기존 패키지 106개(MIT 105, ISC 1)의 모든 항목이 동일하다. 감사 전체·운영 각각 0건, npm CycloneDX SHA-256 `c36e09b851cdd9ca05551b81415b2feee0c556a5970dfe05a57a1bbc856d0f79`. 번들 `75d2a75d3bb97d973c5421527131bacdcf3975b53f7b72e04972e8c01b9ea689`는 #38과 다르며 고지 파일 지문은 동일하다. 변환기는 제품 번들과 Docker 실행 파일에 연결하지 않았다.
- UI_POLICY_RESULT=N/A. 제품 화면·공통 정책·비교 앱에 영향이 없어 DESIGN·AGENTS 변경과 루트 비교 Runner는 N/A. Windows Excel·실제 IME·운영 데이터 이전은 NOT TESTED. NOT PUBLISHED / NOT DEPLOYED / OPEN. 운영은 #38 이미지로 유지한다.
- 문서 정합성 검사에서 상대 링크 1,255개·기존 회귀 매핑 82개·#5 이력 7개·비공개 경로 4개를 확인했다. 별도로 #39 원장 3개 ID와 회귀 인덱스의 대응, 변경 경로 19개, 실행 입력 동일성 및 `git diff --check`를 검증했다.
