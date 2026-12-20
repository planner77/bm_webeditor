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

## 2026-12-20 · 로컬 인수

공통 환경과 최종 지문은 [로컬 검증 결과](exec-plans/active/ISSUE_38.md#로컬-검증-결과)에 기록한다. 아래 시간은 별도 표시가 없으면 명령 전체의 경과 시간이다.

### I38-B03 · 수신 및 검증 도구 준비

- 로컬 clone의 fetch 설정은 main만 추적했다. 두 브랜치를 fetch한 뒤 후보 추적 ref 조회 실패(조합 명령 exit 1). 명시적 refspec으로 다시 fetch하고 원격 후보 `7615e086f32db1bc6981d4533c4b221cc96db87f`와 단일 부모 `55353d7e009b536882eceaeaebe605011bf66b97` 일치를 확인했다. 기존 작업 폴더에서 checkout하지 않았다.
- 기존 Python 환경의 jsonschema 버전 조회에서 PackageNotFoundError 발생. 별도 가상환경에 4.26.0과 기존 브라우저·YAML 도구를 준비해 독립 검사를 실행했다. 앱 의존성 변경 없음.

### I38-B01 후속 및 I38-B04 · 브라우저 시작

- 원 후보에서 `node verify.mjs --check-schema` exit 1, 9.217초. 기존 캐시에서 고정 lock과 @esbuild/linux-x64 0.28.2를 사용했다. V01 38/38, Draft 정상 3·오류 28건 일치, 오프라인 설치·의존성·빌드, 인증과 준비 상태 포함 8/8 통과. Solo 입력 지문은 인계본과 동일했다.
- I38-B04 · Playwright 기본 headless shell 빌드 1260이 없어 시작 실패. 이 실행에서는 Docker 정적 검사가 실행되지 않았다. README에 따라 CHROMIUM에 설치된 Chromium 계열 Chrome for Testing 153.0.8010.12 경로를 지정했다. `python3 browser.py` 직접 재검사 exit 0, 6.954초, 5개 너비와 합성 사용자 흐름 통과.

### I38-F03 · AC2~4 링크 경계

- 후보 R1의 링크만 바꾸어 확인했다. Node가 U+0085, Python 스키마가 U+FEFF를 각각 잘못 허용했다. 또한 URL 파싱 과정에서 빈 사용자 정보가 사라져 런타임이 호스트 앞의 빈 사용자 정보 구분자를 수용했다.
- 회귀 추가 직후 모델 묶음 `0e518492706ea624e570340b577d2779fe77c7768d865d1c90d8d9a59fbbe00a`. `node --test --test-name-pattern='href|userinfo' tests/model/v01.test.mjs` exit 1, 2/4, 180ms. `python3 tests/model/check-schema.py` exit 1, 323ms. 양쪽 정규식의 공백 집합이 달랐다.
- `9959d29365287a42db969cad2a5754b7fe067cf3`에서 스키마의 제어 문자와 U+FEFF 제외를 명시하고 URL 파싱 전 원래 호스트 구간을 검사했다. 경로·쿼리·프래그먼트의 @는 유지했다. `node --test --test-name-pattern='href|userinfo|mark, link' tests/model/v01.test.mjs` exit 0, 5/5, 432ms. Python 직접 재검사 exit 0, 710ms, 정상 3·오류 30건 일치. 호스트는 표준 스키마 대조 후에도 런타임 의미 검사를 수행해야 한다.

### 통합 재검사 · I38-B01~B04 및 I38-F01~F03

- 수정본 `9959d29`에서 `node verify.mjs --check-schema` exit 0, 16.748초. V01 41/41, 독립 스키마 정상 3건·오류 30건 기대 일치, 오프라인 설치·빌드, 기존 8/8, 브라우저 5개 너비 및 Docker 정적 검사 통과. 새 입력·환경 지문은 작업 기록에 연결했다.
- I38-B02 · 같은 소스와 빌드에서 `python3 check-docker.py --run` exit 0, 40.232초. Docker CLI 사용 가능, 런타임 11개 파일 대조, 격리 기동 4회와 복원·공유 검증 통과. 정리 후 부가 조회에서 컨테이너 출력 필드를 잘못 지정해 형식 오류가 났다. 프로젝트 이름으로 컨테이너·볼륨·네트워크를 각각 ID로 다시 조회해 모두 0건을 확인했다. 실서비스 자료는 사용하지 않았다.
