# #39 실패와 재검사

[작업 기록과 환경](exec-plans/active/ISSUE_39.md) · [회귀 인덱스](REGRESSION_INDEX.md) · [V02 검사](../solo/tests/codec/v02.test.mjs)

2026-12-20 · 기준 main `3b3dee17a7b18a7fec13c841e8c96befeb053664`, Solo 독립 모듈, 합성 Markdown 및 R1. 아래 모듈 지문은 solo에서 `find document/markdown -name '*.mjs' -print0 | sort -z | xargs -0 sha256sum | sha256sum`으로 계산했다.

## I39-B01 · 오프라인 의존성 선언

- 기존 lock `859265de574b1e3cabeb68a84a862b5eb0d3f11dfb055094ff78a2dca0f2ee56`. npm 11.19.1에서 `npm install --offline --package-lock-only --save-exact --ignore-scripts --no-fund --no-audit unified@11.0.5 remark-parse@11.0.0 remark-stringify@11.0.0` exit 1. remark-parse의 레지스트리 메타데이터가 없어 ENOTCACHED가 발생했다. 설치용 tarball은 캐시에 있었다.
- 기존 고정 버전을 package.json에 직접 선언하고 오프라인 lock 생성으로 루트 선언을 확인했다. 최초 긴 diff를 head로 줄인 파이프가 exit 141로 끝나 뒤의 설치는 실행되지 않았다. npm이 다시 정렬한 lock에서 전이 항목도 달라져 기존 lock에 생성된 루트 선언 세 개만 적용했다. 기존 106개 항목의 모든 필드가 동일하고 생성된 루트와 일치함을 대조했다. 수정본에서 `npm ci --offline --ignore-scripts --no-audit --no-fund`, `npm ls --all --offline` 직접 및 전체 재검사 exit 0.

## I39-F01 · AC2~4 링크·줄바꿈·취소

- 초안 지문 `d609d9650ff765539cfd61b4913f6f1e495f03c7675cafd3b2d0946d01f92226`. 독립 검토 후 `node --test tests/codec/v02.test.mjs` exit 1, 465ms, 0/4. HTML이 있으면 잘못된 링크가 보고되지 않았고 여러 오류가 첫 블록 위치로 합쳐졌다. 일반 URL은 재입력 시 활성 링크가 됐다. 말미와 표 셀 줄바꿈의 개별 경고가 없었고 취소 후 available이 계속 참이었다. 취소 뒤 실제 다운로드는 차단됐다.
- 링크 노드마다 v1 검증을 적용하고 재파싱 전후 링크 주소와 문구가 달라지면 사본을 차단했다. 줄바꿈의 경로와 취소·소진 상태를 반영했다. 같은 명령 직접 재검사 exit 0, 345ms, 4/4. V02를 확장한 뒤 24/24 통과했다.

## I39-F02 · AC1·4 인용으로 시작하는 작업 목록

- 수정 중 지문 `6a633a83417e04d75d618ae2889d358888483c33c30d479ef9d811e55afda779`. R1 재입력 트리를 추가 대조하자 인용으로 시작한 항목에서 체크 값이 사라지고 일반 목록이 됐다. `node --test --test-name-pattern='task starting' tests/codec/v02.test.mjs` exit 1, 579ms, 0/1. 블록 차이 경고만으로는 상태 손실을 설명하지 못했다.
- GFM 체크 표시에 필요한 첫 문단이 없으면 사본에 ‘작업’을 추가하고 TASK_LABEL을 해당 항목 경로에 표시한다. JSON은 유지한다. `node --test --test-name-pattern='task starting|R1 warns' tests/codec/v02.test.mjs` exit 0, 762ms, 2/2. 체크·미체크 및 인용 보존 확인. 확장 후 28/28, 느슨한 목록 원문 유지 검사 추가 후 29/29 통과했다.

## 통합 재검사

`7250cee3f22b7f62b834f37403b4757cd3009c1a` · 모듈 지문 `f9f2d310dd223925d558a832a6e1ab4f10a3f3f49a9166479dbe82ecf5f7e1ca`. `node verify.mjs --check-schema` exit 0, 20.148초. V01 41/41, 표준 스키마 정상 3건·오류 30건, V02 29/29, 기존 8/8, Chromium 기존 검사와 다운로드 9건, Docker 정적 검사 통과. `python3 check-docker.py --run` exit 0, 48.254초. 복원 검증에서 원래 볼륨을 보존하는 Compose 경고를 확인했다. 검사 종료 후 해당 프로젝트의 컨테이너·볼륨·네트워크 잔여 0건이었다. 저장 API와 편집기 통합은 후속 범위다.
