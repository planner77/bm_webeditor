# #39 · Markdown/GFM 변환과 원문 보존·손실 보고

[GitHub 원본](https://github.com/planner77/bm_webeditor/issues/39) · [상위 계획과 공통 실행 조건](ISSUE_37.md) · [설계](../../architecture/ADR-0037-document-model.md) · [이전 절차](../../architecture/SOLO_37_MIGRATION.md)

**REUSE_REVIEW · V02 착수** · MEDIUM · 설계 기준 b935feb171c3830940c2df2e7e2db62c6c43310a · 착수 main 3ddd865a5a83104c5bfd65ae16c84181db057625 · 2026-12-20. 선행 [#38](ISSUE_38.md).

기존 react-markdown/remark-gfm 표시와 #20 결과를 대조한다. 지원 구문은 의미 왕복, 범위 밖 구문은 원문 유지 경로로 보낸다.

## 실행 범위

- 담당은 Solo 단일 작성자다. 예정 범위는 `solo/document/markdown, tests/codec`이다. 공통 파일 변경은 선행 결과를 병합한 뒤 한 명만 수행한다.
- REUSE_DECISION · #20 F06 손실과 skipHtml, M1·M2 원문 자료.
- UI_POLICY_RESULT · 직접 화면 변경 없음. API 변화는 후속 소비자 검증에 연결한다.
- TEST_LIFECYCLE_REVIEW · 기존 회귀를 유지하고 [V02](../../architecture/SOLO_37_VALIDATION.md#v02)를 검증 목록에 등록한다. 원문/의미 대조표와 손실 분류별 검증 결과를 남긴다.

## 인수 조건

- [ ] Markdown으로 표현할 수 없는 서식은 별도 형식 `*.bmdoc.json`에 보존하고, Markdown으로 내보낼 때 손실을 항목별로 고지한다.
- [ ] 원문 바이트 보존과 JSON 의미 동등성을 별도로 판정하고 파서 버전·경고 위치·이유를 기록한다.
- [ ] HTML·각주·참조 링크·복합 표와 변환 오류에서 원문 다운로드 및 기존 읽기 경로가 유지된다.
- [ ] 서식 손실이 있는 Markdown은 원본을 덮어쓸 수 없고, 명시적 별도 내보내기만 허용한다.
- [ ] 검사·실패·재검사·미실행 및 사용자 안내를 실제 결과로 갱신한다.

LOCAL_ONLY / SINGLE로 진행한다. 전체 V02는 미실행이다. [실패 원장 연결](../../REGRESSION_INDEX.md)과 #37의 별도 승인 조건을 유지한다.

## 착수 범위

[선행 #38 종료](https://github.com/planner77/bm_webeditor/issues/38#issuecomment-7884859519)를 확인했다. 이번 위임은 #39 착수까지다. LOCAL_ONLY / SINGLE, 관리자가 원문 보존 기준과 기존 경로를 조사하고 격리된 합성 문서로 미리보기·다운로드를 측정한다. 운영 DB, UI, 편집기, 저장 API, 패키지 및 lock은 변경하지 않는다. 구현 완료·배포·종료는 이번 단계에 포함하지 않는다.

- REUSE_DECISION · [#20 F06 결과](../../benchmark/export/RESULTS.md)의 HTML 보완 경로는 Solo의 skipHtml에서 복원 근거로 사용할 수 없다. [기존 화면](../../../solo/app.jsx)의 react-markdown 10.1.0과 remark-gfm 4.0.1, 고정 lock의 remark-parse 11.0.0, mdast-util-from-markdown 2.1.0 및 mdast-util-to-markdown 2.2.0을 확인했다(모두 MIT). 전이 패키지를 직접 사용하기 전 명시적 의존성 및 오프라인 설치를 검토한다.
- TEST_LIFECYCLE_REVIEW · #20·#38 원장과 기존 [브라우저 검사](../../../solo/browser.py), [V01](../../../solo/tests/model/v01.test.mjs)을 대조했다. V01은 교환 파일의 문자열을 검증한다. 기존 Solo 검사는 브라우저에서 실제로 받은 .md 바이트와 저장 이력을 대조하지 않는다. [M2](../../../solo/tests/model/m2.json)와 [R1](../../../solo/tests/model/r1.json)은 재사용한다.

## 기존 경로 측정 · 2026-12-20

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
