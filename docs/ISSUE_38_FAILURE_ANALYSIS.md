# #38 실패·차단 기록

[작업 기록](exec-plans/active/ISSUE_38.md) · [회귀 인덱스](REGRESSION_INDEX.md) · [형식 계약](architecture/SOLO_38_MODEL.md)

2026-12-20 · Solo v1 합성 입력 · 기반 55353d7e009b536882eceaeaebe605011bf66b97 · Linux x64 / Node 24.24.0 / npm 11.21.3 / Python 3.12.16 / jsonschema 4.26.0. 각 사건은 기존 결과를 남기고 재검사를 덧붙인다. 이하 모델 묶음 지문은 solo에서 `find document tests/model -type f -print0 | sort -z | xargs -0 sha256sum | sha256sum`으로 계산했다.

## I38-F01 · V01 최초 단위 검사

- 모델 묶음 `41dbe391e4f55ab374cfa487b822538ee516084554a14296adf250f2dddfc3ad`. `node --test tests/model/v01.test.mjs` exit 1, 633ms, 35/38. 색과 자산 지문에 짧은 문자열을 넣어 PATTERN을 예상했으나 먼저 LENGTH가 나왔다. 희소 배열에 숫자처럼 보이는 비인덱스 키를 넣으면 키 개수만 통과하고 의미 검사 중 TypeError가 발생했다.
- 독립 검토에서 파일로 감싼 10만 노드 문서의 초과 판정 및 이미지와 문서 파일의 형식 불일치도 확인했다. 배열 인덱스 범위, 문서 노드 계수, image 참조를 수정하고 색은 길이를 유지한 잘못된 문자, 짧은 지문은 LENGTH로 구별했다. UTF-16 제약은 별도 명시했다.
- 재검사 `node --test --test-name-pattern='marks.5.color|sha256|metadata|depth|mark, link' tests/model/v01.test.mjs` exit 0, 5/5, 820ms. 이후 V01 38/38 통과.

## I38-F02 · 독립 스키마 대조

- `node verify.mjs --check-schema` 입력 지문 `b867799ab64fe86b73c374d7a1675751c9f340233153a95bde4005ab57146a59`, exit 1, 2.165초. Node V01 38/38 후 Python 검사에서 끝에 LF가 있는 ID를 잘못 허용했다. 두 환경의 정규식 끝 경계 해석 차이를 확인했다.
- 패턴을 뒤에 어떤 문자도 없는 경우만 허용하도록 변경했다. `python3 tests/model/check-schema.py` 직접 재검사 및 아래 통합 재검사에서 정상 3건, 거부 28건 일치. 이후 모델 묶음 `5383a0f2ebaec0d889970238e9e4dd58c001b8a47ca6248e6848ca3366659f6f`.
- 별도 임시 요약 스크립트 수정 중 목록 닫힘 누락으로 한 차례 실행 전 중단했다. 스크립트를 복구하고 다음 명령을 실제로 실행했다.

## I38-B01 · 오프라인 설치와 제품 회귀

- 최종 입력 지문 `71f4aac342ffc3624f4e44556adf91bbff26f2d8fb381a8ab29621fdad8f712e`. `node verify.mjs --check-schema` exit 1, 2.456초. V01과 독립 스키마는 통과했다. `npm ci --offline`에서 @esbuild/linux-x64 0.28.2 캐시 누락 ENOTCACHED. npm ls, build, 통합 실행 내 전체 test 및 브라우저는 미실행이다.
- 별도 `node --test --test-name-pattern='^(?!authentication|storage selection)' test.mjs`는 의도와 달리 8건을 실행해 exit 1, 6/8, 197ms. 인증과 준비 상태 검사는 dist/app.js 누락으로 기동하지 못했다. 양의 이름 목록으로 6건을 분리 실행해 exit 0, 192ms. 두 건은 여전히 BLOCKED다.
- 고정 lock과 승인된 캐시가 준비된 로컬 환경에서 전체 명령을 다시 실행한다. 대체 번들이나 검증 생략으로 성공 처리하지 않는다.

## I38-B02 · 컨테이너 확인

- `python3 check-docker.py` exit 0, 76ms. `python3 check-docker.py --run` exit 1, 86ms. 정적 검사는 통과했으나 Docker CLI 부재로 컨테이너 검사는 BLOCKED다. Docker 입력은 이번 변경에 포함되지 않는다. 로컬 격리 환경에서 재검사한다.
