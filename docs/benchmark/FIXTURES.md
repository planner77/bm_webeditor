# 공통 계약과 합성 fixture v1

[공개 API](../../packages/contracts/src/index.ts)는 후보·편입·모드, 셀과 표, snapshot/참조, 6개 Adapter port, 결과와 채점을 제공한다. 타입과 런타임 검사는 엔진이나 브라우저에 의존하지 않는다. 실패는 코드와 필드 경로를 반환한다. 원본 native JSON은 수정 없이 복사해서 동결한다. 출처·모드·버전이 다른 snapshot과 stale reference는 거부한다.

표의 좌표는 0부터 시작하며 끝점을 포함한다. 병합 셀은 왼쪽 위 anchor만 저장한다. 최대 10,000행, 256열, 총 300,000 위치와 JSON 깊이 64, 단일 JSON 128 MiB를 검사한다. 날짜 시스템이 불명확한 값은 원문을 보존하며 1900 시스템의 serial 60을 유효한 날짜로 변환하지 않는다. text의 수식 접두사는 입력 문자로 유지한다. 승인 내부 수식 문법을 검사하며 계산 책임은 각 엔진에 있다. 합성 표 HTML은 inert string으로 검사하며 실제 clipboard 파싱·무해화는 #12에서 다룬다.

[Manifest](../../packages/fixtures/data/v1/manifest.json)에는 R 요구, 적용 방향/영역, 입력과 독립 expected 파일, case SHA-256, 평가 항목과 실패·손실 oracle이 있다. F10은 좌표 기반 generator와 4개 규모의 JSON Lines hash를 사용한다. JSON 해시는 정렬된 키, 보존된 배열 순서, UTF-8을 사용하며 Unicode를 정규화하지 않는다. 원본 파일 해시는 바이트 기준이다. 릴리스 시 버전과 hash를 함께 고정하고 변경은 재측정 범위를 기록한다.

| 범위 | 재현 근거 |
| --- | --- |
| F01~F05 | 중립 표·별도 expected, [1900 합성 XLSX](../../packages/fixtures/data/v1/excel.xlsx)와 [1904 날짜](../../packages/fixtures/data/v1/F04/dates-1904.xlsx), F05 원문 HTML/TSV |
| F06 | 제목·서식·문단·로컬 이미지/첨부와 계층·TOC expected |
| F07~F09 | 승인 함수·참조/recalc, 오류, 정렬 동률, validation·저장 oracle |
| F10 | [generator](../../packages/fixtures/src/coordinate.mjs)와 50×20/500×20/1000×30/10000×30 범위 |
| F11~F12 | 타입·버전·다중 입력 경계, 위험 입력·원본 불변, 참조 revision/copy와 손실 oracle |

`npm run fixtures:validate`는 실제 byte SHA-256, 두 번 생성한 F10과 두 합성 XLSX 구조를 검산한다. `npm run test:fixtures`는 후보 코드 없이 입력과 독립 expected를 비교한다. 기존 fixture를 변경할 때는 버전을 올리고 생성 명령과 적용 기준의 영향을 기록한다. XLSX 재생성은 `python3 scripts/fixture-workbook.py --write`, manifest 재계산은 `node scripts/fixtures.mjs --write`다. Windows용 원본 개방·왕복은 [수동 템플릿](../../tests/manual/windows-excel.md)을 따른다.

[CRITERIA](CRITERIA.md)·[criteria.json](../../packages/fixtures/data/v1/criteria.json)은 각 단위의 관측 방법과 기대치, 필수 gate, 범위 및 가중치를 정한다. 값·유형·topology 단위는 선언된 case 전체 위치를 비교하며 스타일은 F03의 속성 단위다. 적용 영역의 고정 분모를 사용한다. 정성 anchor의 확인 항목별 비중은 1/5이며 미확인 항목의 비중은 미측정 합계에 더한다. W08 응답률은 같은 조회일 직전 12개월 중 30일 관찰창이 확보된 최근 20건까지의 사람이 올린 Issue를 표본으로 삼는다. 동률은 숫자 ID 오름차순이다. 확인 가능한 사람 maintainer 응답만 분자에 포함하고 역할·일자 또는 표본을 확인할 수 없으면 미측정 근거를 남긴다.

제품 집계에 앞서 `validateBenchmarkResult`와 신뢰된 scope의 `createResultLedger`에서 evidence·편입 상태·source/fixture/criteria/env 일치를 확인한다. 평가 산술 함수 `scoreRubric`에는 검증된 제품 관측치를 전달한다. 합성 계약 증거와 과거 편입 진단은 `productEvaluation=false`로 기록한다. 필수 gate와 측정 범위가 전부 충족되어야 `ELIGIBLE_FOR_REVIEW`를 얻는다. 실제 결과 수집 및 runner 연결은 후속 Issue에서 진행한다.

## Foundation 인수 및 fixture 동결 (2026-12-01)

[#3 Owner FINAL](https://github.com/planner77/bm_webeditor/issues/3#issuecomment-7298570062), [#4 Owner FINAL](https://github.com/planner77/bm_webeditor/issues/4#issuecomment-7298570696). F01~F12 합성 manifest 및 독립 oracle·평가 단위/anchor·분모의 최초 실측 전 버전을 수용한다. 검증 당시 manifest byte SHA-256 `45f568eb519a222444547a553b0fbcaa790631db850fdd6ba29789e7c2de0857`, Git blob `98fb3632e74d47278ce4af580f951f192bc70629`; 원본 파일/criteria 수정 없음. [검증 결과](../architecture/FOUNDATION_VERIFICATION.md). 실제 Windows Excel/OS IME/제품 실측 NOT TESTED, #26~#28 편입 gate 유지.
