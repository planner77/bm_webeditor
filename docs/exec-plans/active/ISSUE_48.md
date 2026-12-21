# #48 · 통합 회귀·이전 리허설 및 운영 전환 판정

> **Owner FINAL · 2026-12-21 · V12·V13 · 5/5**
>
> V01~V13 통합 회귀, 격리 복귀와 AC4 성능 수용 후 0.3.0으로 전환했다. 기존 원문·관계·이력·링크 전수 대조 차이 0건이다. 신규 쓰기 후 또는 쓰기 여부 불명 시 v0를 재가동하지 않는다. 별도 장비 재해 복구는 미검증이다.
>
> Owner가 이 이슈의 구현 및 검증 결과를 최종 수용했다. 기존 미검증 항목, #24 실측과 #26~28 후보 편입 조건을 유지한다. [통합 판정표](ISSUE_59.md#2026-12-21-인수-검토) · [검토 근거](../../../solo/tests/integration/v12.py)

[GitHub 원본](https://github.com/planner77/bm_webeditor/issues/48) · [상위 계획과 공통 실행 조건](ISSUE_37.md) · [설계](../../architecture/ADR-0037-document-model.md) · [이전 절차](../../architecture/SOLO_37_MIGRATION.md)

**[AC4 성능 수용 승인](#ac4-성능-수용-승인) · [0.3.0 운영 전환 완료](#030-운영-전환)** · HIGH · 설계 기준 b935feb171c3830940c2df2e7e2db62c6c43310a · DEPLOYED_VERIFIED · OPEN. 이전 보류 판정은 당시 기준이다. 선행 [#41](ISSUE_41.md), [#44](ISSUE_44.md), [#45](ISSUE_45.md), [#46](ISSUE_46.md), [#47](ISSUE_47.md), [#49](ISSUE_49.md).

새 제품 경로가 검증기·배포물에 포함되도록 검사한다. 기존 배포본과 새 후보를 격리 비교하고 검증 결과로 전환 여부를 제안한다.

## 실행 범위

- 담당은 Solo 단일 작성자다. 초기 범위는 `solo/verify.mjs, check-docker.py, Docker 입력 목록, 운영 절차·인수 기록`이다. 점검을 위해 schema·database·server·store와 Compose 설정, 이미지 세대 검사에도 변경을 적용했다.
- REUSE_DECISION · #34 verify 및 Docker 검사, I34-F05 이미지 재검증 절차.
- UI_POLICY_RESULT · DESIGN UX-01~08 및 ADR-0037 화면 계획을 적용하고 변경 전후 실제 브라우저 증거를 비교한다. 점검 전용 기동에서는 편집 화면을 차단한다.
- TEST_LIFECYCLE_REVIEW · 기존 회귀를 유지하고 [V12](../../architecture/SOLO_37_VALIDATION.md#v12) · [V13](../../architecture/SOLO_37_VALIDATION.md#v13)를 검증 목록에 등록한다. 인수표·이미지 및 데이터 복귀 기록·잔여 위험을 남긴다.

## 인수 조건

- [x] V13 편집·읽기 전체 화면 및 개요, 전용 파일 왕복과 손실 경고를 포함한다.
- [x] 전체 V01~V13 증거와 실패 원장, 실제 Windows·오프라인·Docker·복원 결과 및 미실행 항목을 취합한다.
- [x] 읽기 전용 점검, 신규 쓰기 차단·허용 경계와 양쪽 롤백을 리허설한다. 실패나 미승인 시 운영 변경을 막는다.
- [x] 동일 환경 성능과 새 이미지의 누락·고지·보안 점검, 독립 검토 및 Owner 결정을 기록한다. 게시·운영 전환은 별도 승인이다.
- [x] 검사·실패·재검사·미실행 및 사용자 안내를 실제 결과로 갱신한다.

LOCAL_ONLY / SINGLE 시작. 구현·검증 시 환경과 source, 범위별 명령 및 횟수·시간·근거·위임 여부를 이 파일에 기록한다. [실패 원장 연결](../../REGRESSION_INDEX.md)과 #37의 별도 승인 조건을 유지한다.

## 착수와 사전 판정 기준

2026-12-20 KST, 기준 df7b74c6eebe54a07dc6594949ad5657bfec0d85. Owner 요청은 #48 통합 검증이다. GitHub 본문·댓글(0), AGENTS·DESIGN, ADR-0037, 이전·검증 계획, #34 I34-F05, #37~47 및 #49 실행·회귀 기록을 대조했다. LOCAL_ONLY, SINGLE 분석. HIGH 데이터 전환과 공통 서버 접근 경계로 독립 읽기 전용 bm_qa 검토를 추가한다. Manager만 작성한다. 운영 변경, 실제 동결·쓰기 허용, GHCR, 종료와 선정은 제외한다.

- #41 합성 D1과 이전 CLI·독립 대조기, #37 V06~11·13, #34 Docker 검사를 재사용한다. 읽기 전용 서버와 부가 테이블까지 이해하는 직전 빌드 복귀를 추가한다. 단일 writer로 기동·정지를 순차 실행하고 격리 볼륨만 사용한다. 신규 화면 설계 변경 없음. 이전 화면·검증판과 공개 읽기·변환·사본 손실 경고를 실제 브라우저에서 대조한다.
- 측정 전 기준은 기존 V12 제안대로 입력 P95 50ms와 공통 경로 P95 변화 +10%다. 초과 항목은 원자료와 원인 검토를 남기고 Owner의 수용 판단 전 전환을 보류한다. 기능·보존·권한 차이는 0건만 허용한다. 신규 서식과 해제 메모리는 최초 기준선으로 기록한다. 임의 점수로 환산하지 않는다.
- 동일 호스트·Chromium·고정 digest/로컬 이미지 ID, M1 혼합 개행 및 S1 100,000자, 합성 서식과 표를 사용한다. 항목별 준비 3회와 본 측정 30회에서 중앙값, nearest-rank P95, 최대를 기록한다. 코드와 fixture를 고정한 뒤 최종 측정하며 중간 QUICK 수치는 구분한다. 운영 허용 시간·공간, Windows Excel과 실제 운영 자료는 별도 판단이다.

## 검증 대상과 재현 조건

- 기준 main 위 첫 구현 A `51412087578ba3fc34fca18a7d50f32c4e917b11`, 독립 QA 보강 B `26ab996f5b2d14deda2e7bd0d8099d8e3526c6f8`. B는 분리한 clean worktree에서 동결했다. 검증 입력 지문 `7aca1af86289fc2a1119611bce27a5cb6df48ad04bfda35f33e50999ecad9a74`, lock `bb3780a804586fb38f0f70fd89b02c801b663c322c20f36a930a44d4cd55ea51`. B 이후 Markdown만 변경한다. 루트 비교 앱·fixture·점수 및 의존성 변경이 없어 비교 Runner 재측정은 N/A다. 제품 검사는 [Solo 등록부](../../../solo/verify.mjs)와 [Docker](../../../solo/check-docker.py)를 사용한다.
- 합성 입력 SHA-256은 M1 originals.json `3816b7668997b9df6666d3a94069a6868adc6743aa95d0c9110134224ce2bdcb`, M2 `95be0cdd4159211b3023b902eb4263fd1fe669c087c026c008c099695f7dfc6e`, R1 `f453f1007cdf3da044982270f4ed3b546e160df97cce0fcff072be16fdb7a8dd`, D1 fixture.py `9097103e3b8390b342b12ea2bb281d9f4d2d1ca9489706c33497b9d5ab8020df`, M1·S1·표 생성 및 측정 perf.py `8649e4d56b62b4633cf0fa2589230545527edaa2cb1dd1c2e98d896d536ca7e2`다.
- Ubuntu 24.04 WSL2 6.6.87.2 x86_64, Core Ultra 7 255H, 논리 CPU 16, 메모리 15 GiB, UID 1000. Node 24.22.3, npm 11.19.1, Python 3.12.11, Python SQLite 3.50.4, jsonschema 4.26.0, PyYAML 6.0.5, Playwright 1.66.1 Chromium 153.0.8010.12, Docker 29.8.0 및 Compose 5.5.1 linux/amd64. Windows 11 10.0.26300.10251 ko-KR, 시스템 논리 DPI 96, 메시지 기본 글꼴 맑은 고딕. 실제 브라우저 렌더링 글꼴·DPI를 단정하지 않는다.
- #36 [호출 확인](ISSUE_41.md)과 역할 TOML을 대조했다. SINGLE 분석 후 MULTI로 전환했다. #41과 같은 독립 bm_qa 1명, 지정 모델 gpt-6.2-sol medium. 고위험 DB·공유 경계에서 이전 검토 이력과 재현 가능한 독립 판정을 활용했다. A 검토에서 I48-F03을 발견하고 B 재검토에서 구현 차단 0건을 확인했다. 검토자는 읽기 전용이며 실행·수정·재위임 0건이다. Manager 설정은 gpt-6.3-astra medium, 실제 Manager 모델·effort, 호출별 토큰과 정밀 경과는 도구 미제공으로 UNKNOWN이다.

## 두 이미지와 공급망

[준비와 한글 실행법](../../../solo/OPERATIONS.md#v12-통합-검증과-복귀) · [실패와 재검사](../../ISSUE_48_FAILURE_ANALYSIS.md). npm·이미지 SBOM은 각각 별도 범위다. 원문과 비공개 이미지 자료는 로컬에만 보관한다.

| 항목 | 운영 기준 0.1.0의 격리 사본 | B 후보 |
|---|---|---|
| Git source | 014dbbeb39188705e3a839318c0a8a945a6ceb79 | 26ab996f5b2d14deda2e7bd0d8099d8e3526c6f8 |
| 고정 digest | sha256:9e89c43222dfd5b99cd02b9207bc14662588a9c9893451e2bcfd1717761fd1e3 | NOT PUBLISHED |
| 로컬 ID | sha256:d10a0c65197b314f3350aa0eff5e3c85e599ed40c944a81bc3f4b011e452a795 | sha256:7fd5a6ecf299fbac9aa082c5baa99831e5fed51ff0034dbf4d3684638c1d048e |
| npm 구성 요소 / 런타임 고지 | 106 / 105, MIT 105·ISC 1 | 124 / 123, MIT 123·ISC 1 |
| 앱 바이트 | 397,273 | 756,195 |
| npm CycloneDX SHA-256 | 48b85134673a3eac3da7dc2ac2234041b329edc9ff522c4d07f63745ae69a496 | a030b20e311f09a3494caef5dc04348f94d4c50c5f03def10ab1d1d3a3bb6a0b |

- 구판 lock `231f8a61eef19a16d450d626ffff719271300250d33d0e2feab08f7bd8786ce2`. 해당 커밋의 LICENSE와 solo를 추출했다. 두 소스에서 각각 `unshare -Urn`으로 외부 연결 ENETUNREACH 확인 후 `npm ci --offline --ignore-scripts --no-fund --no-audit`, `npm ls --all --offline`, `npm run build`를 실행했다. 3.567 / 3.505초 exit 0. 의존성 캐시를 사용했다.
- 각각 `npm audit --json`, `npm audit --omit=dev --json`, `npm sbom --sbom-format cyclonedx --offline` 후 lock 이름·버전과 런타임 고지 전수 대조 2.540 / 2.606초 exit 0, 감사 각 0건. 감사와 Docker 빌드에는 별도 네트워크가 필요하다. 구판은 `docker run --rm --read-only --pull never --network none --cap-drop ALL`에서 UID와 11개 파일을 빌드 결과와 대조했다(0.726초 exit 0). B는 기존 Docker 검사에서 16개 파일을 대조한다. 번들에 포함된 npm 구성 요소는 이미지 패키지 검사만으로 판정하지 않는다.
- 직전 호환 빌드 df7b74c6eebe54a07dc6594949ad5657bfec0d85의 git archive와 docker build 1.160초 exit 0. 로컬 ID `sha256:8c50876a0b79db021bad894c5d264e25a12744cf02087813dad7de0c66b7fd01`이 [직전 기록](ISSUE_37.md)과 일치했다. 게시된 #40 0.2.0 digest `sha256:8bea4af95c1f8881c6862ff5aa3cd3ede258e24e28e08d46bfea64beae4aee9e`는 기존 V05의 6개 테이블 전용이다. 확장 DB를 여기에 연결하지 않는다.

## 검사별 실행 근거

`solo`에서 B 기준 `node verify.mjs --check-schema --v12 --windows`. 다음 각 명령은 1회 exit 0이다. Node 115건과 Python unittest 20건을 합한 135건에 독립 스키마·시나리오·IME·컨테이너와 성능 표본은 포함하지 않았다.

| 범위 | 명령 | 관측 | 초 |
|---|---|---|---|
| V01 | node --test tests/model/v01.test.mjs | 41 | 1.367 |
| 독립 검증 | python3 tests/model/check-schema.py | 2020-12 정상 3·거부 30 | 0.470 |
| 의존성 | npm ci --offline --ignore-scripts --no-fund --no-audit / npm ls --all --offline | 설치와 트리 | 1.778 / 0.482 |
| V02 | node --test tests/codec/v02.test.mjs | 29 | 0.488 |
| 기존 제품 | npm run build / node --test test.mjs | 번들·고지 / 8 | 0.376 / 1.725 |
| V03 | node --test tests/persistence/v03.test.mjs | 26 | 24.696 |
| V04 | python3 tests/migration/v04.py | 7 | 78.173 |
| V05 | python3 tests/migration/v05.py | 12, 용량·강제 종료·재개·복귀 | 82.492 |
| V04·05 | python3 tests/migration/browser_check.py | 1, 이력·공유 | 6.681 |
| 제품과 V02·03 | python3 browser.py | 5개 폭, 미리보기 9, 재로그인 등 3묶음 | 14.517 |
| V08~10 | node --test tests/editor/contracts.test.mjs | 8 | 6.076 |
| V07~10·13 | python3 tests/editor/browser.py | 편집·취소·오프라인·두 탭·강제 종료·표·공개·M2·화면 등 6묶음 | 25.618 |
| V06·11 | python3 tests/editor/host.py | 구현 교체, React·일반 HTML 각각 5개 동시·100회 재연결, 3묶음 | 8.518 |
| V12 | node --test tests/integration/readonly.test.mjs | 3, 부재·쓰기·WAL | 0.527 |
| Docker 정적 | python3 check-docker.py | 허용 목록·Compose | 0.147 |

격리 Xvfb·DBus·임시 HOME과 IBus Hangul, xdotool에서 `BM_IME=1 python3 tests/editor/browser.py`(11.280초)와 `BM_IME=1 python3 tests/editor/host.py`(13.267초) 각각 exit 0. 한글 조합, undo·redo, Ctrl+S와 전환 보호, React와 일반 HTML의 셀 조합을 확인했다. [실환경 범위](../../ISSUE_48_FAILURE_ANALYSIS.md#i48-n01--ac2-실제-windows-범위)는 별도로 관리한다.

### 선행 실험과 재검사

A의 `node verify.mjs --check-schema --v12 --windows`는 입력 지문 `863650320b1e767cd3eb7480aef58562376f5f92b597dc0eac1e07568c802d0d`, 582.696초 exit 0, Node 114·Python 20, 독립 스키마, Docker·Windows·성능까지 실행했다. A의 오프라인·공급망·이미지 검사는 4.151 / 2.251 / 36.351초 exit 0이었다. 그 실행에서 발견하지 못한 [독립 QA 지적](../../ISSUE_48_FAILURE_ANALYSIS.md)을 B에 반영해 직접 재검사와 전체 검증을 반복했다. 기존 검사 삭제·skip은 없다.

`python3 tests/integration/perf.py 이미지ID --quick`은 A 런타임 42.873초와 B 44.738초, 6개 그룹 각 1회 exit 0. A의 3+30은 수정 준비와 분리된 작업 사본의 다른 부하가 겹쳤고 입력 위치도 고정 전이었다. M1 표시·입력·저장 P95 변화 +117.2 / +57.3 / +91.3%, S1은 −4.3 / +104.9 / −12.8%, S1 입력 58.6→120.1ms로 조사선을 넘었다. B의 성능 측정 구간은 다른 검증과 겹치지 않게 분리했다. 선행 수치나 QUICK을 최종 표본에 섞지 않는다.

## V12 볼륨 및 복귀 인수표

[호스트](../../../solo/tests/integration/lab.py)와 [실행 시나리오](../../../solo/tests/integration/v12.py)는 임의 데이터 경로를 받지 않는다. Compose는 임의 프로젝트·데이터·백업·복구 볼륨 3개를 만든 후 해당 세 개만 제거한다. 세대 리허설은 전용 임시 폴더 바인드를 사용한다. 루프백·임시 자격·읽기 전용 루트·cap-drop ALL·UID/GID 1000에서 이미지 ID, healthy 및 readyz, 비인증 거부와 로그인을 확인한다.

| 순서 | 격리 경로·버전 | 확인할 결과 |
|---|---|---|
| 1 | 동결 v0 → 독립 백업·stage → 별도 active | D1 문서 3·버전 4·링크 2. inspect·prepare·migrate 4개·resume 0개·verify·rehearsal. 원래 3개 테이블 전체와 모든 Markdown 바이트 일치. 변환 0개 |
| 2 | active 단일 파일 → B API 전용 | 호스트 WAL·저널 4종 거부. 읽기 전용 마운트, v2 11개와 구형 create 1개 403. 편집기와 스크립트 403. 원문·과거 고정 공유·이력·계층·휴지통 확인, 종료 후 지문·행 재검사 |
| 3 | 쓰기 전 return.v0 사본 → 0.1.0 | 후보 정지 후 구판에서 링크 과거판과 최신 원문 확인. 기존 V05-04도 1.777초, 24,576바이트 |
| 4 | 후보 재확인 → 동일 파일을 B 단일 writer로 기동 | 합성 R1 새 문서, 초안, 공유 회수·재발급, 자식 이동·휴지통. 재생성 후 서식·참조·비공개 초안과 조회 결과 일치 |
| 5 | B → 온라인 백업 → 새 재해 복구 폴더 | 백업 9개 테이블 일치. 복원은 links·rich_grants 모두 0개, 기존 키 404, 나머지 7개 테이블 일치 |
| 6 | 쓰기 후 v0 복귀 시도 → 양 세대 보관 → return.v1 사본 → 직전 호환 빌드 | WRITES로 구판 복귀 거부. 최신 9개 테이블 전 열 일치, 요청 영수증 재생 시 중복 버전 0개. 동결 원본 지문 불변. 별도 V05-05는 6개 테이블 4.202초, 122,880바이트 |

Docker 호스트에 `docker image save`로 복귀용·B 이미지만 각각 태그 없이 비공개 보관했다(3.263초 exit 0). manifest가 가리키는 config의 SHA-256이 각각 로컬 ID와 일치했다. 보관 파일 SHA-256은 순서대로 `05106517b5d8837a768fd62cedcd6c8ce3848edd77798ba783e8ae9b294bfe1c`, `922090b3981551f4f2d5627caaad62b41cf4798555767df7c5bac6d15afca541`이다. 재반입·레지스트리 게시·운영 승인 이력은 없다.

최종 B에서 최초 합성 쓰기는 2026-12-20 13:34:32.694 UTC, rev 1이다. books·versions·links·version_content·receipts·migration_state·drafts·manifests·rich_grants는 4·6·1·6·2·1·1·1·1행이었다. 전환과 양방향 복귀 56.826초 중 조사~후보 확인 2.960초. 사전 요구 공간 16,928,768바이트, 실습 폴더 종료 직전 파일 합계 592,872바이트. 약 50ms 간격 1,106회 관측한 논리 크기 최댓값 592,872바이트, 할당 610,304바이트(대기 포함 관찰기 188.300초 exit 0). 순간 최대나 운영 소요량의 상한은 아니다. 실제 RTO·용량 한도는 미정이다.

### 성능 측정 방법

[측정 코드](../../../solo/tests/integration/perf.py)는 Chromium 1440×900 DPR 1, GPU 비활성, 루프백에서 이미지별 별도 DB와 브라우저 컨텍스트를 사용한다. M1 30자, S1 100,000자 각각 0.1.0 → B 순서다. 매 회 새 문서를 추가하고 새 컨텍스트에 인증 쿠키를 넣는다. 최초 표시에는 로그인 시간과 생성 API가 빠진다. 제목 도착과 두 번째 프레임까지를 측정하고 원문 표시도 대조한다. 같은 맨 앞 위치에서 x 키를 누르고 변경을 확인한다. 저장은 버튼 동작부터 완료 표시 후 두 번째 프레임까지다. 이 값은 실제 모니터 표시 시점의 근사치다.

서식은 짧은 Markdown에서 변환 확인·진입 후 키 입력, 합성 TSV 30×10 붙여넣기와 저장을 측정한다. R1은 일반 HTML 호스트의 Web Component 100회 연결·해제 전후 강제 GC 뒤 JS 힙 사용량 차이다. 브라우저 전체 메모리나 장기 누수 부재를 보장하지 않는다. 매 그룹 준비 3회 제외 후 30회, P95는 오름차순 29번째다.

| 항목 | 0.1.0 중앙값 / P95 / 최대 ms | B 중앙값 / P95 / 최대 ms | P95 변화 |
|---|---|---|---|
| M1 표시 | 389.7 / 811.6 / 915.6 | 569.25 / 742.2 / 814.2 | −8.6% |
| M1 입력 | 25.3 / 33.9 / 53 | 26.85 / 32.1 / 33.3 | −5.3% |
| M1 저장 | 122 / 311.2 / 359.1 | 135.75 / 199.4 / 354.5 | −35.9% |
| S1 표시 | 450.25 / 660.7 / 673.3 | 588.6 / 863 / 942.4 | +30.6% |
| S1 입력 | 22.85 / 29.8 / 31.2 | 33.35 / 54.5 / 59 | +82.9% |
| S1 저장 | 166.1 / 215.1 / 279.4 | 167.6 / 260.7 / 482.3 | +21.2% |
| 서식 전 초기 표시 | N/A | 459.95 / 814.4 / 976.7 | 신규 |
| 서식 전환 | N/A | 98.85 / 147.2 / 156.5 | 신규 |
| 서식 입력 | N/A | 22.35 / 25.8 / 28.4 | 신규 |
| 표 붙여넣기 | N/A | 52.1 / 88.6 / 131.8 | 신규 |
| 서식 저장 | N/A | 162.75 / 257.8 / 270.7 | 신규 |

R1 100회 해제 후 힙 차이는 중앙값 2,304 / P95 22,064 / 최대 90,488바이트다. V11 이벤트·리스너 검사를 함께 본다. 두 버전의 공통 6개씩, 서식 5개와 힙 1개의 표본을 독립 Python 계산으로 검산했다(0.090초 exit 0, 18개 항목 × 30회, 준비 54개 별도). S1 입력 50ms 초과는 구판 0/30, B 3/30이다. M1의 P95가 낮아도 표시 중앙값은 179.55ms 늘었다. 장문 3개 경로는 조사 기준 초과다. [원인 검토와 후속](../../ISSUE_48_FAILURE_ANALYSIS.md#i48-p01--ac45-장문-성능)을 따른다.

### 최종 집계와 인수 판정

- B 전체 명령은 내부 639.128초, 외부 639.210초 exit 0, 그중 `python3 check-docker.py --run --v12 --windows` 383.148초 exit 0. Docker에서 외부 네트워크 없는 런타임과 백업 공간 부족도 재현했다. Windows Chrome 159.0.8154.108과 Edge 159.0.4402.72에서 양쪽 이미지의 공개 제목·강조와 비공개 태그 부재를 4/4 확인했다. B 전체·공급망·오프라인·이미지·IME 2회·공간 관측·요청 조사·표본 검산 9개 실행의 비공개 원문 45,105바이트, 요약 3,649바이트다.
- I34-F05 재검사. `syft docker:이미지ID -o cyclonedx-json=파일`, `grype sbom:파일 -o json`과 인벤토리 대조는 구판 25.218초, B 44.459초 exit 0. Syft 1.58.0, Grype 0.124.0 DB v6.1.11 2026-12-20 06:18:31 UTC. 두 이미지 모두 Node 24.24.0, APK 4·Alpine 3.25.1·파일 6, 탐지 0건. 이미지 SBOM SHA-256은 각각 `be8a817479f38c4b09b2b2e02e8341dfd179ab581888c45b59ffa444804d1a02`, `a011da13a6c824259f981c10150858ad186dd8b78afef0a971effa44d25069f5`.
- AC1 PASS. V13 M2와 소유자·공유 읽기, V09 전용 파일 왕복과 V12 Docker에서 R1 전체 일치, Markdown 사본 손실 5종·취소·확인 후 새 버전 0개.
- AC2 PASS(증거 취합). V01~13, Windows 공개 읽기, Linux IBus, 오프라인, 복구와 미실행 항목을 분리했다. 실제 Windows Excel과 Windows IME, 사내 모델 및 운영 원본은 미검증이다.
- AC3 PASS(격리 실습). 쓰기 전·후와 재해 복원 표의 모든 관측 일치. 신규 쓰기 후 구판으로 복귀할 수 없다.
- AC4 측정과 이미지 검사 완료. [독립 QA](../../ISSUE_48_FAILURE_ANALYSIS.md) 보강 후 Owner 결정 대기. #41의 Owner FINAL 승인은 이 범위에 적용하지 않는다.
- AC5 PASS(실행·보고). V12를 실행해 수치와 실패, 버전·볼륨별 복귀 경계와 미해결 항목을 남겼다.

**운영 제안은 NO-GO**다. #48의 합성 검증과 측정은 완료했다. 장문 지연 조사·재측정 및 Owner 수용, 승인된 호환 복귀 빌드, 실제 백업·시간·공간 계획과 전환 창 승인 전까지 0.1.0을 유지한다. 게시·운영 동결·교체·최초 쓰기는 각각 별도 결정이다. #40은 승인된 기존 운영 데이터 이전과 적용 확인 후 종료 판단을 받는다. #37·40·41·48 OPEN, #24~28과 후보 평가 기준 유지. NOT PUBLISHED / NOT DEPLOYED.

## 독립 검토와 반영 조건

- 2026-12-20 KST, bm_qa 최종 서명 B `26ab996f5b2d14deda2e7bd0d8099d8e3526c6f8`. #48에서 같은 독립 역할에 followup_task 3회(최초 정적 검토, 수정 재검토, 최종 증거·문서 대조)를 수행했다. 세 번째 검토는 22시 41~42분 사이에 완료했다. main 반영용 코드 차단 0건, 운영 NO-GO와 AC4 Owner 결정 대기를 확인했다. 변경된 실행 지침, 디자인 정책 및 평가 기준은 없다.
- 링크·회귀·범위 검사 `sourceState`와 `checkDocumentation` 및 추가 #48 매핑 1.084초 exit 0, 링크 1,644개, 기존 회귀 82개, #48 원장 ID 5개, 변경 경로 23개. diff --check 및 B 이후 비문서 변경 0건 확인.
- git fetch와 gh api 직접 확인 22.022초(설정·Issue 재조회) exit 0. 기존 예외를 쓰지 않았다. planner77 admin/push, 기준 main df7b74c6eebe54a07dc6594949ad5657bfec0d85 비보호, classic 없음, 상속 포함 rulesets와 적용 규칙 0개, Actions 비활성·실행 0건. #38·39 CLOSED, #37 및 #40~49 OPEN. 일반 fast-forward 후 최종 SHA와 재조회 결과를 GitHub 원본에 기록한다.

## AC4 A안 · 장문 성능 개선 계획

Owner가 A안을 선택했다. I48-P01을 수용 보류하고 같은 #48에서 개선과 재측정을 진행한다. 기준 main e27e2ca2c036f136b3633ade5a7ca9a29bd190d6. GitHub 본문과 기존 원장·V12 계약을 확인했다. LOCAL_ONLY, Manager SINGLE 분석 및 단일 작성, HIGH 입력·저장·공유 경계로 독립 읽기 전용 QA를 추가한다. UI_POLICY_RESULT는 화면·기능 유지와 실제 키 입력·IME·초안·손실 회귀 확인이다. 기존 M1/S1·서식 fixture, 장비, V12 전체 3+30·P95 50ms 및 공통 경로 +10% 조사선, 두 고정 이미지와 이전 호환 빌드는 유지한다. REUSE_DECISION 및 TEST_LIFECYCLE_REVIEW는 기존 등록부와 프로파일 측정을 구분하고, 기능·권한·이력·복구 회귀를 줄이지 않는 것이다. 측정 코드나 판정선은 변경하지 않는다. 운영·실데이터·태그·게시·종료는 범위 밖이다.

### A안 검증 대상

- 기존 #48 본문과 댓글 0건, [원인 조사](../../ISSUE_48_FAILURE_ANALYSIS.md#i48-p01-후속--a안-선택과-원인-조사), 기존 실패 및 회귀 인덱스, #37·#40 계약을 대조했다. [최초 조회 계약](../../architecture/SOLO_40_PERSISTENCE.md#48-ac4-최초-문서-열기), [편집 흐름](../../architecture/SOLO_37_EDITOR.md#48-ac4-장문-markdown), [실행 안내](../../../solo/OPERATIONS.md#ac4-장문-편집-확인)를 갱신했다. 제품 설계·운영 정책·비교 엔진 변경이 없어 DESIGN·AGENTS·루트 비교 Runner 변경은 N/A다.
- 검증 코드 `da18e5d3cee1cd41369468b0667ad1e5b2953637`, Solo 입력 지문 `1db09a5a36be63469921a35f907cfaacc499eb44a3a26a0e78d7abb6332d5015`. 상단 B의 호스트·도구·lock·합성 fixture·V12 측정 코드와 해시를 그대로 사용했다. 실행 중 코드를 수정하지 않는다. B의 0.1.0 기준을 유지하고 같은 지표의 이번 구판 측정과 대응시킨다.
- SINGLE 분석 후 독립 검토를 위해 MULTI. #36 모델 설정과 가용 목록 확인 후 인증 경계, 입력 동기화와 영수증 보존 검토에 bm_qa 역할을 gpt-6.3-astra high로 명시 호출했다. 이전 gpt-6.2-sol medium 검토와 구분한다. 역할 파일과 프로젝트 모델 설정은 변경하지 않았다. Manager가 유일한 작성자이며 런타임 모델·effort 및 토큰 계측은 UNKNOWN이다. 최초 독립 검토에서 main 코드 차단 0건, Markdown 한글 조합과 초안 실제 복구·재로그인 후 선택 검증을 권고했다.
- 작업 사본 QUICK `python3 browser.py` 18.646초, `python3 tests/editor/browser.py` 21.511초, 격리 `BM_IME=1 python3 tests/editor/browser.py` 9.532초, 조합 중 단축키·2.2초 대기 후 초안 억제 추가 12.108초, 장문 복구와 재인증 선택 추가 후 `python3 browser.py` 14.520초, 모두 exit 0. 실제 IBus를 사용하고 조합 중 Ctrl+S 이벤트는 별도 주입했다. 확정 뒤 실제 단축키로 저장했다.

### A안 재검증 환경과 독립 실행

[중단 이력 I48-B01](../../ISSUE_48_FAILURE_ANALYSIS.md#i48-b01--a안-전체-실행-중단과-재시작)은 최종 수치와 분리했다. 앞의 구판 빌드 및 B 공급망 명령을 같은 환경에서 반복했다. 아래 각 항목 1회 exit 0이며 코드와 지문을 확인한 완결 기록만 사용했다.

| 항목 | 0.1.0 고정 사본 | da18e5d 후보 |
|---|---|---|
| unshare -Urn 외부 연결 거부, npm 오프라인 설치·트리·빌드 | 4.996초 | 6.301초 |
| 전체·prod npm audit, CycloneDX와 전수 고지 검산 | 4.148초, 감사 0건, 구성 요소 106·고지 105 | 2.848초, 감사 0건, 구성 요소 124·고지 123 |
| npm SBOM SHA-256 | 4c327aa08f5331e235e65b39dc13e45011d5e512f77f9d680a4a80c7d1282642 | 926552eb41b427353359bf2f3cebd8934711cb39ded5cf998b87be2b7cba68ad |

구판의 11개 런타임 파일 대조 1.253초, Syft·Grype와 구성 검산 44.979초, 탐지 0건. 이미지 SBOM SHA-256 `fb9dc6e47b63dc06e288c0363dd51aa1b92b25b983fe9a6c1373b8d7e8f8aa3d`. 후보 앱 SHA-256 `230d440b47a34c027c3c239c4331d46b80189c83a576940f868bd60c684def4d`. 양쪽 npm 의존성과 라이선스는 기존 B 비교표와 같다. 실제 IBus 격리 실행은 `BM_IME=1 python3 tests/editor/browser.py` 13.080초와 `BM_IME=1 python3 tests/editor/host.py` 14.379초다. Markdown·서식·두 호스트의 실제 한글 조합을 확인했다.

### V13 수정 후 최종 소스

da18e5d에서 재시작한 전체 검사는 [I48-F04](../../ISSUE_48_FAILURE_ANALYSIS.md#i48-f04--ac1-v13-전체-화면-즉시-종료)로 210.119초 exit 1이었다. 앞의 da18e5d 표는 수정 전 이력이다. 공통 화면 처리와 즉시 종료 검사를 고친 뒤 코드 `0f2a9c1862aeba78f1bdac975a661d2b7bce96ff`로 고정했다. 입력 지문 `d9b7af4f678bfc6c677ec3106babe97776d1c5563c4ce840c75a7a9849594ffb`. lock·V12 스크립트·fixture·기준 이미지·환경은 그대로다.

- 후보 오프라인 설치·빌드 5.911초, npm 감사 및 고지 3.400초 exit 0. 구성 요소 124·고지 123, 감사 0건. 앱은 756,629바이트, gzip 269,672바이트, SHA-256(비압축) `5c7f40e6220d8e330c0ae0cc1706bd819f3e8e90ab2061b7215807bf71319733`. npm SBOM SHA-256 `e35ef85af12a153f8af40e0a31ad35642f3c4e17d06997fa94880b6c58ad7837`.
- 실제 한글 IBus를 다시 실행했다. 격리한 세션에서 `BM_IME=1 python3 tests/editor/browser.py` 13.177초, `BM_IME=1 python3 tests/editor/host.py` 9.709초 exit 0. 화면 코드 변경과 관계없는 구판 독립 검산은 위 표와 동일하다.

### 최종 등록부 실행

`solo`에서 `node verify.mjs --check-schema --v12 --windows`로 동일 순서의 전체 등록부를 실행했다. Node 117건과 Python unittest 20건이다. 독립 스키마, 브라우저 시나리오, IME와 이미지 검사는 별도다. 아래는 각 1회 exit 0이다.

| 검사 | 명령 | 건수 또는 대조 | 초 |
|---|---|---|---|
| V01 | node --test tests/model/v01.test.mjs | 41 | 1.106 |
| 독립 스키마 | python3 tests/model/check-schema.py | 정상 3·거부 30 | 0.620 |
| 의존성 | npm ci --offline --ignore-scripts --no-fund --no-audit / npm ls --all --offline | lock·트리 | 4.025 / 1.290 |
| V02 | node --test tests/codec/v02.test.mjs | 29 | 1.224 |
| 번들·제품 | npm run build / node --test test.mjs | 빌드·고지 / 8 | 0.832 / 1.692 |
| V03 | node --test tests/persistence/v03.test.mjs | 26 | 20.959 |
| V04·05 | python3 tests/migration/v04.py / python3 tests/migration/v05.py | 7 / 12 | 51.146 / 71.162 |
| 이전 후 표시 | python3 tests/migration/browser_check.py | 1 | 6.098 |
| 제품·S1 | python3 browser.py | 기존 3묶음과 10만 자 타이핑·undo/redo·저장·복구·재로그인 선택 | 19.380 |
| V08~10 | node --test tests/editor/contracts.test.mjs | 8 | 4.831 |
| V07~10·13 | python3 tests/editor/browser.py | 6묶음, 화면 즉시 종료·포커스 포함 | 22.505 |
| V06·11 | python3 tests/editor/host.py | 3묶음, 두 호스트 각각 5개·100회 | 7.602 |
| I48-P01 | node --test tests/integration/workspace.test.mjs | 2 | 0.585 |
| V12 | node --test tests/integration/readonly.test.mjs | 3 | 0.356 |
| 이미지 입력 | python3 check-docker.py | 정적 목록·Compose | 0.143 |

후보 로컬 이미지 ID `sha256:b64d680e9820d7a3e854cb51d69fd9c43b5c94611bd0ae19748b19e58a59d94c`. 16개 파일 대조, 네트워크 차단 및 백업 공간 부족 검사 통과. `docker image save`로 태그 없는 로컬 보관본의 config와 이미지 ID를 대조했다(1.160초 exit 0, 보관 파일 SHA-256 `50319b60d4c05e68bb4888f14c624f295a0c47a816a1e73aa84ca6e1b6ae9f88`). 레지스트리 digest는 발급하지 않았다.

- 전체 564.699초(검증기 내부 564.616초), exit 0. `python3 check-docker.py --run --v12 --windows`는 이 중 347.069초, exit 0. 앞의 137건에는 Docker 빌드 안에서 다시 실행한 기존 제품 8건을 중복 산입하지 않았다. 전체·오프라인·공급망·IME 2회·이미지·검산 7개 실행 원문 47,282바이트, 요약 3,205바이트를 비공개 보관했다.
- V05-04 구판 복귀 2.506초, V05-05 기존 6개 테이블과 영수증 재생 2.939초. V12 독립 실습 50.516초(후보 확인까지 2.247초), 요구 공간 16,928,768바이트, 종료 직전 592,860바이트. 위 인수표 순서로 오염 입력 4종, 쓰기 12개 거부, 일반 이전 원문·링크 대조, 쓰기 전 복귀, 합성 최초 저장 2026-12-20 14:27:17.631 UTC rev 1, 재생성·온라인 백업·재해 복원 시 공유 폐기를 확인했다. 신규 쓰기 후 구판 복귀 거부와 직전 호환 빌드의 9개 테이블 전 열 일치(4·6·1·6·2·1·1·1·1행), 재시도 중복 0건을 확인했다.
- Windows Chrome 159.0.8154.108, Edge 159.0.4402.72의 공개 읽기 4/4. 실제 Windows 한글 IME·Excel은 미검증이다. 동일 Syft·Grype DB의 후보 이미지 검사 28.042초 exit 0, Node 24.24.0·APK 4·OS 1·파일 6, 탐지 0건. 이미지 SBOM SHA-256 `b24751314da119b39c1c3efcf23d00ce10fbb96a60fe879c81e41141a517406f`.

### A안 성능 인수표

[기존 측정법](#성능-측정-방법)과 같은 준비 3회·본 측정 30회다. 값 순서는 중앙값 / P95 / 최대(ms)다. 변화율은 **이번 실행의 구판** 대비 후보 P95다. 각 그룹의 원시 표본을 별도로 정렬해 18개 항목의 중앙값·29번째 값·최댓값을 다시 계산했다(0.052초 exit 0).

| 항목 | 0.1.0 | 0f2a9c1 | P95 변화 |
|---|---|---|---|
| M1 표시 | 341.4 / 523.9 / 587.8 | 369.05 / 457.7 / 566.4 | −12.6% |
| M1 입력 | 23.5 / 31.1 / 34.8 | 25.7 / 32.4 / 35.4 | +4.2% |
| M1 저장 | 120.15 / 151.6 / 272 | 105.7 / 253.7 / 378.6 | +67.3% |
| S1 표시 | 370.7 / 471.9 / 526.1 | 506.5 / 687.4 / 690.5 | +45.7% |
| S1 입력 | 20.7 / 28.6 / 32.8 | 30.35 / 38.8 / 44 | +35.7% |
| S1 저장 | 133.9 / 182.2 / 187.9 | 134.55 / 178.3 / 181.8 | −2.1% |
| 서식 전 표시 | N/A | 355.2 / 407.7 / 439.4 | 신규 경로 |
| 서식 전환 | N/A | 81.95 / 101.3 / 109 | 신규 경로 |
| 서식 입력 | N/A | 24.35 / 25.2 / 31.2 | 신규 경로 |
| 표 붙여넣기 | N/A | 45.9 / 60.5 / 63.8 | 신규 경로 |
| 서식 저장 | N/A | 137.6 / 176 / 179 | 신규 경로 |

R1 100회 해제 후 JS 힙 차이는 2,434 / 26,308 / 96,928바이트다. S1 입력 P95는 이전 후보 B의 54.5ms에서 38.8ms로 줄었다. 입력 50ms 초과도 3/30에서 0/30으로 줄었다. S1 표시와 저장 P95는 후보 간 863→687.4ms, 260.7→178.3ms다. 구판 측정값도 달라져 이전 실행과의 차이를 전부 코드 효과로 볼 수 없다. 공통 경로 6개 중 3개가 +10% 조사선을 넘었다. M1 저장 중앙값은 낮지만 후보의 30건 중 2건이 200ms를 넘었고 구판은 1건이었다. 이상치를 제거하지 않았다.

[추가 구간 진단](../../ISSUE_48_FAILURE_ANALYSIS.md#i48-p01-재측정--0f2a9c1)은 지연을 입력 단계와 첫 요청 전후로 나눴다. 공통 경로 조사선 초과 3건이 남아 **운영 전환은 NO-GO**다. A안 구현 및 검증 실행과 Owner의 결과 수용을 분리한다. AC1·2·3·5는 최종 소스에서 다시 확인했다. AC4는 새 결과에 대한 Owner 결정 대기다. Windows Excel·Windows IME, 실제 운영 이전과 복귀 빌드 승인, 시간·공간 계획 및 전환 창은 미완료다. 운영 0.1.0, #40 OPEN 및 #24~28 조건 유지. 게시·운영 변경·종료는 수행하지 않았다.

### A안 독립 QA

중단 전 정적 검토에 이어 새 세션에서 bm_qa 역할을 동일한 gpt-6.3-astra high로 지정해 읽기 전용 검토를 받았다. 최종 코드 0f2a9c1에서 V13 종료와 포커스 복귀, 이전 검토의 권고 반영, v2 권한·원문·초안 경계와 성능 조건 불변을 확인했다. 필수 코드 차단 0건이다. Manager가 모든 실행을 담당했다.

2026-12-20 KST, bm_qa 최종 서명 `0f2a9c1862aeba78f1bdac975a661d2b7bce96ff`. 137건 집계와 Docker 중복 제외, 18개 지표와 6개 변화율, I48-F04 복귀·I48-P01 잔여 위험을 대조했다. main 코드·측정 증거 차단 0건이다. A안에서 두 세션의 검토자 각 1명, 총 3회(기존 정적 1, 재개 후 정적 1·최종 1), 지정 gpt-6.3-astra high. 검토자의 검사 실행·파일 변경·재위임 0건, 실제 호출별 토큰·정밀 경과는 UNKNOWN이다.

### 원격 반영 조건

- 문서와 범위 검사 `sourceState`·`checkDocumentation` 및 #48 추가 매핑 0.646초 exit 0. 상대 링크 1,678개, 기존 회귀 82개, #48 원장 7개 ID와 변경 경로 19개, 고정 소스 이후 비문서 변경 0건이다.
- git fetch 후 main e27e2ca2c036f136b3633ade5a7ca9a29bd190d6 일치. gh api 직접 조회 13.510초 exit 0. planner77 admin/push, main 비보호, classic 없음, 상속 포함 rulesets·적용 규칙 0개, Actions 비활성·실행 0건. #38·39 CLOSED, #37 및 #40~49 OPEN. 기존 예외를 사용하지 않았다. 일반 fast-forward 후 실제 SHA와 재조회를 GitHub 본문에 남긴다.

## 두 번째 최적화 계획

2026-12-20 KST, 기준 main 9127ce568c1389b826653752e0c77b733a652875. #48 원본 및 댓글 0건, #37과 #24, 직전 실행과 I48-P01·I48-F04, DESIGN·AGENTS, #40 저장 계약과 #37 편집기 검증을 대조했다. Owner가 추가 성능 최적화 1회를 요청했다. Windows Excel·Windows IME는 구현 후 승인된 운영 환경에서 Owner가 테스트하고 피드백하는 실측 항목으로 분리한다. 개발 환경의 Linux IBus·Windows 브라우저 공개 읽기, 기존 자동 검사와 #24~28 검증 조건은 유지한다. 실제 운영 적용·게시·종료 승인은 포함하지 않는다.

- LOCAL_ONLY / SINGLE 분석, 인증·저장과 공통 입력 HIGH로 독립 read-only QA를 추가한다. Manager가 단일 작성자다. UI_POLICY_RESULT는 기존 화면 유지와 원문·선택·키보드·초안·접근 권한의 브라우저 검증이다.
- REUSE_DECISION은 기존 v2 저장·영수증·목록·workspace, 현재 번들러와 편집기를 사용한다. 최초 API 요청 시점을 앞당기고 편집과 관련 없는 초기화·반복 렌더링 및 저장 직후 추가 왕복을 줄인다. 저장 검증과 목록 확인을 생략하지 않는다.
- TEST_LIFECYCLE_REVIEW는 기존 V01~V13, 동일 perf.py, 구판·직전 호환 이미지와 fixture, 준비 3회·30회 및 P95 50ms와 +10% 조사선을 유지한다. 표시·입력·저장 세부 계측은 별도 진단이다. 이전 원장과 기준을 덮어쓰지 않는다.

### 두 번째 구현과 표적 검사

- 검증 소스 `372704410ec4d92c953aed05b045aaa9acc3c909`, 등록부 지문 `5f44df60c49d08c2f2e01cd0111eeda2cdd472d20c065dd92665078a2422934c`. 위 [환경과 합성 입력](#검증-대상과-재현-조건) 및 구판·직전 호환 빌드, lock과 perf.py를 유지했다. 이후 변경은 Markdown에 한한다.
- [최초 요청과 입력](../../architecture/SOLO_37_EDITOR.md#첫-요청과-반복-입력), [기존 문서 저장](../../architecture/SOLO_40_PERSISTENCE.md#48-ac4-기존-문서-저장과-목록-갱신), [검증 기준](../../architecture/SOLO_37_VALIDATION.md#ac4-두-번째-최적화)을 갱신했다. 기존 verify의 editor 지문 수집과 workspace·browser 등록을 재사용하고 Docker 입력 두 곳에 신규 모듈을 등록했다. 루트 비교 도구·UI 설계·정책·DB 형식·의존성 불변으로 해당 Runner, DESIGN·AGENTS와 ADR 변경은 N/A다.
- [사전 실패와 재검사](../../ISSUE_48_FAILURE_ANALYSIS.md#i48-f05--ac2-공유-탭-회귀-검사-준비) 외 QUICK은 npm run build 0.781초, python3 check-docker.py 0.136초, python3 tests/editor/browser.py 6묶음 22.719초, python3 tests/editor/host.py 3묶음 7.682초, 각각 exit 0이었다.
- SINGLE 분석 후 MULTI. #36 검증 이력이 있는 bm_qa_final에 인증·저장과 입력 경계의 독립 검토를 요청했다. 기존 담당 1명, 기존 지정 gpt-6.3-astra high 유지. 9127ce5에서 작업 트리 dad52ed까지 9개 파일 정적 차단 0건. 권고 2건을 반영해 탭별 요청을 구분하고 첫 글자 직후 이동 취소를 확인했다. 보강한 소스에서 영향 검사와 전체 검증을 다시 수행했다. Manager만 작성·실행하며 검토자 쓰기·검사 실행·재위임은 없다. Manager 실제 모델·effort와 호출별 토큰·정밀 경과는 도구 미제공으로 UNKNOWN이다.

### 두 번째 오프라인·공급망과 한글 조합

위와 같은 명령과 호스트에서 모두 각 1회 exit 0이다. 구판은 014dbbeb 아카이브와 고정 digest의 격리 사본을 사용했다.

| 검사 | 0.1.0 | 3727044 |
|---|---|---|
| unshare -Urn 외부 거부·오프라인 ci/ls/build | 3.182초 | 3.224초 |
| npm audit 전체·prod, CycloneDX·고지 | 2.888초, 탐지 0, 구성 106·고지 105 | 2.376초, 탐지 0, 구성 124·고지 123 |
| npm SBOM SHA-256 | 28a3cba4cf355987d5b592f12676d674518b7bb912f2e5a1d1fed4b4c5b32bed | 6ce610c7fc2163395aa72e9e992387d9049e63ce33744d7ced8f8e1569c4db3c |

구판 파일 11개 전수 일치 0.819초, Syft·Grype 26.507초 탐지 0건, 이미지 SBOM SHA-256 `b9bf549b12de2402a22e2bc50da1b7d2b42f3c02ca00e7e720d69c3c8da4597e`. 후보 app.js SHA-256 `e29031332d7c1fab7bd95233deed541fddac291d85a1df917adc895c36ca15e3`. 초기화 시점을 바꾸면서 단일 번들은 765,578바이트, gzip 274,684바이트로 직전보다 각각 8,949바이트와 5,012바이트 커졌다.

격리 Xvfb·IBus에서 `BM_IME=1 python3 tests/editor/browser.py` 11.041초, `BM_IME=1 python3 tests/editor/host.py` 8.575초. 실제 한글 조합과 조합 중 저장 차단, 확정 후 저장 및 React·plain 표 셀을 확인했다. Windows IME·Excel은 [운영 환경 피드백](../../../tests/manual/windows-excel.md#48-solo-운영-환경-피드백)을 기다린다.

### 두 번째 전체 실행

`solo`에서 `node verify.mjs --check-schema --v12 --windows` 563.378초(내부 563.013초), 아래 모든 검사 각 1회 exit 0. Node 118건·Python unittest 20건에 Docker 내부 재실행 8건을 중복 산입하지 않았다. 스키마와 브라우저 시나리오, IBus, 이미지 검사는 별도다. 전체·오프라인·공급망·IME 2회·이미지·표본 검산 7개 실행 비공개 원문 46,716바이트, 요약 3,160바이트다.

- `python3 check-docker.py --run --v12 --windows` 349.265초. 로컬 후보 ID `sha256:0c8e1f469c7794b04c4e55235d33299cd7a58a8d76c1731bf16278843c8e9777`. 배포 파일 16개 일치, 외부 네트워크 차단·백업 공간 부족·컨테이너 재생성·새 볼륨 복원 통과. V05-04 구판 복귀 1.929초, V05-05 고정 0.2.0 영수증 재생 2.396초.
- V12 D1 52.341초, 후보 확인까지 2.749초, 공간 요구 16,928,768바이트·종료 직전 592,872바이트. 오염 입력 4개·쓰기 12개 거부, 원문·링크 유지와 쓰기 전 복귀를 대조했다. 합성 최초 쓰기 2026-12-20 14:51:05.150 UTC rev 1, 재생성·R1 왕복·Markdown 손실 경고·온라인 백업·재해 복원 시 링크 폐기 확인. 신규 쓰기 후 구판 복귀 거부와 호환 빌드 df7b74c의 9개 테이블 전 열 일치(4·6·1·6·2·1·1·1·1행), 재시도 중복 0건.
- Windows 공개 DOM은 Chrome 159.0.8154.108·Edge 159.0.4402.72에서 양쪽 이미지 4/4. 동일 Syft·Grype DB 후보 검사 28.539초, Node 24.24.0·APK 4·OS 1·파일 6, 탐지 0건. 이미지 SBOM SHA-256 `513ca5a0f9f5a4e65842a8e20ae22d11e9fa5f9230e3c897d31a29391d439080`. `docker image save` 및 태그 없는 보관본 config 검산 1.630초, 보관 파일 SHA-256 `7f8e9491a63a7fc4babb7ba8e7dc45016b6d9e9fd48b10be1872e8711f506dd9`. 레지스트리 게시 없음.

| 검사 | 명령 | 건수 또는 대조 | 초 |
|---|---|---|---|
| V01 | node --test tests/model/v01.test.mjs | 41 | 0.984 |
| 독립 스키마 | python3 tests/model/check-schema.py | 정상 3·거부 30 | 0.588 |
| 의존성 | npm ci --offline --ignore-scripts --no-fund --no-audit / npm ls --all --offline | lock·트리 | 2.440 / 0.640 |
| V02 | node --test tests/codec/v02.test.mjs | 29 | 0.564 |
| 번들·제품 | npm run build / node --test test.mjs | 빌드·고지 / 8 | 0.503 / 2.266 |
| V03 | node --test tests/persistence/v03.test.mjs | 26 | 20.723 |
| V04·05 | python3 tests/migration/v04.py / python3 tests/migration/v05.py | 7 / 12 | 51.069 / 69.379 |
| 이전 후 표시 | python3 tests/migration/browser_check.py | 1 | 4.777 |
| 제품·S1 | python3 browser.py | 기존 3묶음과 10만 자 타이핑·undo/redo·저장·복구·재로그인 선택·소유자와 공유 탭 분리 | 17.493 |
| V08~10 | node --test tests/editor/contracts.test.mjs | 8 | 9.333 |
| V07~10·13 | python3 tests/editor/browser.py | 6묶음, 화면 즉시 종료·포커스 포함 | 22.388 |
| V06·11 | python3 tests/editor/host.py | 3묶음, 두 호스트 각각 5개·100회 | 7.653 |
| I48-P01 | node --test tests/integration/workspace.test.mjs | 3 | 0.823 |
| V12 | node --test tests/integration/readonly.test.mjs | 3 | 0.478 |
| 이미지 입력 | python3 check-docker.py | 정적 목록·Compose | 0.104 |

### 두 번째 성능 인수표

단위는 ms이며 각 칸은 중앙값 / P95 / 최대다. 이번에 함께 측정한 구판과 후보의 P95를 비교한다. 직전 후보의 P95는 별도 실행으로 참고용이다.

| 항목 | 0.1.0 | 3727044 | 구판 대비 P95 | 직전 후보 P95 |
|---|---|---|---|---|
| M1 표시 | 365.45 / 531.1 / 545.5 | 393.25 / 526.1 / 544.1 | -0.9% | 457.7 |
| M1 입력 | 23.45 / 30.6 / 36 | 24.85 / 36 / 40.1 | +17.6% | 32.4 |
| M1 저장 | 128.15 / 203.5 / 245 | 121.95 / 241.6 / 280 | +18.7% | 253.7 |
| S1 표시 | 391.1 / 588.8 / 620.1 | 413.3 / 779.8 / 912.5 | +32.4% | 687.4 |
| S1 입력 | 22.6 / 40 / 41.1 | 26.9 / 54.8 / 65.7 | +37.0% | 38.8 |
| S1 저장 | 162.9 / 267.8 / 353.3 | 121.3 / 197.9 / 261.9 | -26.1% | 178.3 |
| 서식 전 표시 | N/A | 364.35 / 560.8 / 642.4 | 신규 경로 | 407.7 |
| 서식 전환 | N/A | 123.15 / 193.4 / 195.3 | 신규 경로 | 101.3 |
| 서식 입력 | N/A | 23.7 / 32.8 / 36 | 신규 경로 | 25.2 |
| 표 붙여넣기 | N/A | 45.45 / 113.8 / 165.4 | 신규 경로 | 60.5 |
| 서식 저장 | N/A | 123.95 / 174.9 / 223 | 신규 경로 | 176 |

R1 100회 해제 후 JS 힙 차이는 2,440 / 22,344 / 104,828바이트다.

동일 Chromium 153에서 6개 그룹별 3회 준비 후 30회씩 측정했다. 원자료에서 18개 지표를 별도 재계산해 일치 확인(0.061초 exit 0). M1 저장과 S1 저장 모두 중앙값은 줄었다. 공통 6개 중 M1 입력·저장과 S1 표시·입력이 +10% 조사선을 넘었다. 입력 50ms 초과는 S1 후보 3/30이고 나머지 입력은 0/30이다. 직전 실행에서 38.8ms였던 S1 입력 P95가 54.8ms로 증가했다. 직전과 구판 수치도 달라져 실행 간 차이를 코드만의 영향으로 단정하지 않는다.

AC1·2·3·5는 전체 회귀·증거 취합·격리 복귀와 안내 갱신을 확인했다. AC4는 측정 및 이미지 검사와 Owner의 성능 수용을 분리한다. **운영 전환 NO-GO**. #40·48 OPEN, 운영 0.1.0 고정. #24~28 조건 유지. Windows Excel·IME는 구현 후 승인된 운영 환경에서 Owner 피드백 예정이고 운영 이전은 미실시다. 실제 백업·복귀 이미지·시간과 공간·전환 창 및 최초 쓰기는 별도 승인 대상이다. NOT PUBLISHED / NOT DEPLOYED.

[3개 이미지 교차 진단](../../ISSUE_48_FAILURE_ANALYSIS.md#i48-p01-추가-측정--3727044)에서 직전 후보 대비 S1 첫 요청 중앙값 291.60→96.00ms, 첫 표시 414.75→401.10ms, 입력 25.45→24.55ms, 저장 128.40→119.85ms였다. 실행 순서를 바꾼 별도 진단에서도 구판보다 S1 표시·입력이 느렸다. 본 측정의 조사선 초과를 해소하지 않는다.

### 두 번째 독립 검토와 반영 조건

동일 bm_qa_final 1명, 지정 gpt-6.3-astra high로 이번 범위에서 총 2회(정적 1·최종 1) 검토했다. 최종 검증 소스 3727044의 두 권고 반영, I48-F05, 138건 집계와 중복 제외, 18개 지표 및 6개 변화율, 교차 진단과 실측 시점에 대해 main 코드·측정 증거 차단 0건을 확인했다. 최종 권고로 키 측정 시작이 keydown임을 원장에 명시했다. 원표본 재계산과 실행은 Manager가 담당했다. 보관본 해시 재확인 후 이번 실행에 사용한 임시 이미지와 태그만 정리했다.

- QA 반영 후 sourceState·checkDocumentation·범위 대조 0.421초 exit 0. 상대 링크 1,702개, 기존 회귀 82개, #48 원장 ID 8개, 변경 경로 19개. 3727044 이후 비문서 변경 0건.
- 직접 조회 14.732초 exit 0. 최신 main 9127ce568c1389b826653752e0c77b733a652875와 일치, planner77 admin/push, main 비보호, classic 보호 없음, 상속 포함 rulesets·적용 규칙 0개, Actions 비활성 및 실행 0건, #38·39 CLOSED와 #37·40~49 OPEN 확인. 설정 예외 사용 없음. 일반 fast-forward 후 원격 SHA와 재조회 결과는 #48 및 #37 본문에 기록한다.

## 장문 입력 지연 정밀 진단 계획

2026-12-21 KST, 기준 main 715139281e5c858daf01b81f32b79d53670cd3b9. Owner가 권장한 장문 입력 지연 분석과 AC4 수용 판정을 요청했다. #48 본문과 댓글 0건, #37, I48-P01 원장·인덱스, AGENTS §4~5, SOLO_37_VALIDATION V12와 직전 두 측정을 확인했다. LOCAL_ONLY, SINGLE로 분석하고 HIGH 전환 판단의 독립 검토만 bm_qa에 분리한다. Manager 단일 작성자다.

- REUSE_DECISION은 기존 S1·perf.trial·lab을 그대로 사용하고 Chromium의 키 이벤트, 레이아웃·페인트, 메인 스레드 작업과 프레임 시각을 같은 표본에 연결하는 것이다. 직전 후보 3727044의 비공개 보관본 SHA-256과 로컬 ID를 대조했다. 0.1.0 고정 digest를 대조군으로 유지한다.
- TEST_LIFECYCLE_REVIEW는 도구 예비 확인 후 별도 진단에서 구판·후보 순서를 교차하고 각각 준비 3회와 30회를 실행한다. 같은 조건에서 추적을 끈 대조도 실행한다. 진단이 본 측정의 50ms·+10% 조사선과 18개 지표를 대체하지 않는다. 원시 추적은 공개하지 않는다. UI_POLICY_RESULT는 동일 화면·첫 입력·저장 검증 유지, 화면 변경 시 별도 영향 검증이다.
- 실제 운영 접근·전환·게시·종료 및 Owner 최종 승인 대행은 범위 밖이다. 근거가 충분한 경우에만 제품 변경을 검토한다. Windows Excel·IME는 승인된 운영 환경에서 Owner 피드백 예정이다.

### 추적 대상과 검증 범위

- [실행 절차](../../../solo/OPERATIONS.md#s1-장문-입력-지연-진단) · [측정 구간 정의](../../architecture/SOLO_37_VALIDATION.md#s1-프레임-진단). 진단 소스 `6456f6fe2b278c86813cf3feffa18d6fe93d4885`, input_trace.py SHA-256 `654fa33ed16a308eb7c577f54813d929fe7506693d4a509788a7931611410934`. 기존 결과의 후보 3727044와 구판 014dbbeb, 로컬 이미지 ID 각각 0c8e1f46… 및 d10a0c65…를 그대로 사용했다. 후보 보관본 검산 후 태그 없이 docker image load 0.522초 exit 0. 위 WSL2·Playwright·Docker 환경, Chromium 153.0.8010.12, 1440×900, 배율 1, GPU 비활성, 10만 자 S1 SHA-256 `ac9195356479cf0bcad92d5978645b2dd35221f56b8d67935ceeaf92e81926b9`.
- 추가 진단은 격리 개발 도구다. 제품·Docker 입력·검증 등록부·기준 fixture와 성능 코드 및 기존 판정은 변경하지 않는다. 런타임과 비교 앱에 새 의존성이나 UI가 없어 루트 비교 Runner, 배포 및 설계 정책 변경은 N/A다. 직전 3727044 대비 제품 경로·lock·앱 번들·lab.py·perf.py·기존 검증 지문과 실행 로그 8개의 SHA-256을 대조했다(0.153초 exit 0). 직전 전체 결과는 같은 제품에 대한 증거로만 재사용하고 진단 도구의 검사와 분리한다.
- Chromium CDP 예비 프로브 1건 9.685초, `python3 diagnostics/input_trace.py "$candidate" --quick` 4건 37.078초, `python3 diagnostics/test_input_trace.py -v` 3건 0.302초와 커밋 후 3건 0.191초, 모두 exit 0. 중첩 구간과 스레드 분리, 마커 누락·중복·순서·스레드 오류의 거부를 확인했다.
- SINGLE 분석 후 HIGH 독립 검토를 위해 MULTI로 전환했다. 기존 bm_qa_final 1명(gpt-6.3-astra high로 지정)을 유지했다. 정적 검토 차단 0건, 표본별 합계와 기존 input 대비 계측 시점 차이를 검산하라는 권고를 적용한다. Manager 단일 작성·실행, 실제 Manager 모델·effort와 호출별 토큰·경과는 계측 수단 부재로 UNKNOWN이다.

### 첫 포커스 수정 범위

추적 30쌍 중 29쌍에서 후보의 Layout 누적 시간이 길었다. 같은 S1에서 초기 커서와 첫 포커스 시 스크롤을 확인했다. 구판은 처음에 커서 0, 후보는 100000이다. 후보에서 focus 후 즉시 글머리로 선택을 옮기면 keydown 시점에도 맨 아래 스크롤 151485px가 남았다. 구판도 초점을 받기 전에 커서를 끝으로 옮기면 같은 현상이 나타났다. 후보에서 미리 커서를 처음으로 옮기면 스크롤이 0으로 유지됐다.

제품 변경 범위를 새 Markdown 편집 세션의 첫 선택 위치에 한정한다. 이미 열려 있는 문서의 선택과 한글 조합, 직접 편집·undo·도구·재인증을 유지한다. 기존 S1 검사로 먼저 재현하고 QA와 V01~V13, 오프라인·Docker·IBus·공급망을 새 소스에서 다시 실행한다. 동일한 진단 명령으로 재측정한다. 최초 추적과 새 결과를 별도로 보존한다.

### 장문 진단과 수정 검증

[추적 결과와 I48-F06](../../ISSUE_48_FAILURE_ANALYSIS.md#i48-f06--ac4-장문-최초-포커스-시-끝으로-이동) · [첫 포커스 규칙](../../architecture/SOLO_37_EDITOR.md#markdown-첫-포커스). 수정 전 `python3 diagnostics/input_trace.py "$candidate"` 259.039초 exit 0. 합성 S1을 4개 조합에서 33회씩 실행하고 지표 40개와 시간 합계 검산 0.051초 exit 0. 보조 프로브 6건과 회귀 실패, 수정 후 정상화 기록은 원장에 보존했다.

진단 도구 및 보강 회귀 포함 최종 코드 `5982d85d97a8b8553b4cc95427509b62af6439a0`, Solo 입력 지문 `24c9755bd03c10ec51b749f9ad47a9f48dbae2057182e0fd8367f88c5250daaa`. 등록부 밖의 별도 진단 파일은 위 추적 도구 SHA-256 및 test_input_trace.py `0284fc75cb2fb92c15f7af9e6e5e613fa52462c41693a037c4576e081fe7690e`로 대조한다. 3727044 대비 제품 변경은 app.jsx와 long_text.py에 한정했다. 소스·입력 지문 대조 0.107초 exit 0. 기존 구판 0.1.0 고정 digest·호환 빌드·fixture·lock·실행 환경은 위 기록과 동일하다. 구판은 변경이 없어 직전 공급망 검산과 고정 ID를 유지한다. 후보 검증은 새로 수행한다.

- 같은 독립 검토자가 6456f6f와 수정 트리 537b872를 비교해 최초 선택, 초안, 한글 조합, 재로그인, 기존 검사 보존에 코드 차단 0건을 확인했다. 이후 새 소스에서 검증을 실행했다.
- 진단 단위 3건 0.347초, `unshare -Urn` 외부 거부·오프라인 설치·트리·빌드 5.732초, npm audit 전체·prod·SBOM·고지 3.173초, 각 exit 0. 감사 탐지 0건, 구성 124개(MIT 123·ISC 1), 런타임 고지 123개. npm SBOM SHA-256 `a683e1db25447077e482529708114771caf038f0a58446b306789381fc2a7bae`, app.js SHA-256 `929ed3e6b2df89215ab7ef3e9db138ff168cad3b3cc502254bf52ea0e0a63072`.
- 같은 Xvfb·IBus 실조합에서 `BM_IME=1 python3 tests/editor/browser.py` 12.729초, `BM_IME=1 python3 tests/editor/host.py` 13.224초 exit 0. Markdown·서식·React 및 plain 표 셀과 한글 입력을 확인했다. Windows IME·Excel은 승인된 운영 환경에서 Owner 피드백 예정이며 NOT TESTED다.

### 첫 포커스 수정 후 전체 실행

`solo`에서 `node verify.mjs --check-schema --v12 --windows` 실행 565.784초, 내부 565.705초, 아래 각 1회 exit 0. 등록부 19단계의 Node 118건·Python unittest 20건은 Docker 내부 중복 8건을 제외한 결과다. 브라우저 시나리오와 진단 도구 단위 3건은 별도다. 전체·오프라인·공급망·이미지·IME 2회·표본 검산 실행 7개 원문 46,447바이트, 요약 3,203바이트를 비공개 보관했다. 집계와 지문을 재검산했다.

- `python3 check-docker.py --run --v12 --windows` 334.973초. 후보 ID `sha256:0f255bfef8b056a14a55199a1f14d2890d460cf61a803b8e02f384a6435a5e16`. 파일 16개 대조와 네트워크 차단, 백업 공간 부족, 재생성·새 볼륨 복원 통과. V05-04 구판 복귀 2.165초, V05-05 고정 0.2.0 영수증 재생 2.619초.
- D1 V12 49.856초, 후보 확인까지 2.251초, 요구 16,928,768바이트·종료 직전 592,862바이트. 오염 입력 4종과 쓰기 12개 차단, 일반 이전 시 원문과 공유 링크 유지, 쓰기 전 구판 복귀, 합성 최초 쓰기 2026-12-20 15:16:36.014 UTC rev 1, R1 파일·손실 경고·온라인 백업과 재해 복원 시 링크 폐기를 확인했다. 쓰기 후 구판 복귀 거부 및 직전 호환 빌드의 9개 테이블 전 열 일치(4·6·1·6·2·1·1·1·1행), 재시도 중복 0건.
- Windows Chrome 159.0.8154.108·Edge 159.0.4402.72 양쪽 이미지 공개 DOM 4/4. 동일 Syft·Grype DB 후보 검산 20.210초, Node 24.24.0·APK 4·OS 1·파일 6, 탐지 0건. 이미지 SBOM SHA-256 `6dbc70dce591a610620d2b4242d3961e7aa291df283a00753fefb7bdcb11c78d`. `docker image save`와 태그 없는 보관본 config 대조 1.027초, 파일 SHA-256 `b88ba70c1c3e1fa18c608970f4d9791797fc6e24dba2db3fae4087d2be00b592`. 실제 게시·배포 없음.

| 검사 | 명령 | 건수 또는 대조 | 초 |
|---|---|---|---|
| V01 | node --test tests/model/v01.test.mjs | 41 | 1.111 |
| 독립 스키마 | python3 tests/model/check-schema.py | 정상 3·거부 30 | 0.628 |
| 의존성 | npm ci --offline --ignore-scripts --no-fund --no-audit / npm ls --all --offline | lock·트리 | 2.905 / 0.576 |
| V02 | node --test tests/codec/v02.test.mjs | 29 | 0.712 |
| 번들·제품 | npm run build / node --test test.mjs | 빌드·고지 / 8 | 0.549 / 1.465 |
| V03 | node --test tests/persistence/v03.test.mjs | 26 | 19.280 |
| V04·05 | python3 tests/migration/v04.py / python3 tests/migration/v05.py | 7 / 12 | 58.410 / 75.989 |
| 이전 후 표시 | python3 tests/migration/browser_check.py | 1 | 5.795 |
| 제품·S1 | python3 browser.py | 기존 3묶음과 10만 자 타이핑·undo/redo·저장·복구·재로그인 선택·첫 선택과 스크롤·탭 분리 | 19.779 |
| V08~10 | node --test tests/editor/contracts.test.mjs | 8 | 3.754 |
| V07~10·13 | python3 tests/editor/browser.py | 6묶음, 화면 즉시 종료·포커스 포함 | 25.170 |
| V06·11 | python3 tests/editor/host.py | 3묶음, 두 호스트 각각 5개·100회 | 11.326 |
| I48-P01 | node --test tests/integration/workspace.test.mjs | 3 | 0.764 |
| V12 | node --test tests/integration/readonly.test.mjs | 3 | 0.396 |
| 이미지 입력 | python3 check-docker.py | 정적 목록·Compose | 0.151 |

### 첫 포커스 수정 후 성능 인수표

단위는 ms이며 각 칸은 중앙값 / P95 / 최대다. 이번에 함께 측정한 구판과 후보의 P95를 비교한다. 직전 후보의 P95는 별도 실행으로 참고용이다.

| 항목 | 0.1.0 | 5982d85 | 구판 대비 P95 | 직전 후보 P95 |
|---|---|---|---|---|
| M1 표시 | 279.2 / 426.1 / 430.4 | 429.5 / 769.5 / 921.5 | +80.6% | 526.1 |
| M1 입력 | 24.45 / 28.6 / 32.3 | 21.9 / 36.2 / 41 | +26.6% | 36 |
| M1 저장 | 96.7 / 137.4 / 154.5 | 102.55 / 139 / 146 | +1.2% | 241.6 |
| S1 표시 | 437.7 / 621.4 / 642.7 | 450.4 / 723.6 / 919 | +16.4% | 779.8 |
| S1 입력 | 23.0 / 37 / 57.1 | 27.35 / 38.8 / 47.5 | +4.9% | 54.8 |
| S1 저장 | 150.0 / 227 / 270.1 | 128.2 / 163.4 / 170.2 | -28.0% | 197.9 |
| 서식 전 표시 | N/A | 326.5 / 402.2 / 558.4 | 신규 경로 | 560.8 |
| 서식 전환 | N/A | 111.35 / 135.5 / 148 | 신규 경로 | 193.4 |
| 서식 입력 | N/A | 24.1 / 25.2 / 25.3 | 신규 경로 | 32.8 |
| 표 붙여넣기 | N/A | 44.25 / 64 / 64.7 | 신규 경로 | 113.8 |
| 서식 저장 | N/A | 136.0 / 197.8 / 206.6 | 신규 경로 | 174.9 |

R1 100회 해제 후 JS 힙 차이는 1,932 / 20,084 / 105,464바이트다.

공식 성능은 6그룹 각 3회 준비 후 30회, 18개 지표 원자료 재계산 일치 0.050초 exit 0. 장문 입력 P95는 이번 구판 37.0ms, 후보 38.8ms(+4.9%)로 50ms와 +10% 안에 든다. 50ms 초과는 이번 장문 구판 1/30, 후보 0/30이다. 직전 후보 54.8ms·3/30보다 낮지만 실행 간 구판 수치도 바뀌었다. 이번 후보의 단문 표시 +80.6%, 단문 입력 +26.6%, 장문 표시 +16.4%가 조사선을 넘었다. 단문 입력 중앙값은 구판보다 2.55ms 낮지만 P95는 7.6ms 높다. 단문 표시 P95가 직전 526.1ms에서 769.5ms로 증가한 원인을 이번 장문 계측으로 확정할 수 없다. 표본 삭제나 재선별은 하지 않았다.

### 정밀 진단 후 AC4 판정

[수정 후 추적 결과](../../ISSUE_48_FAILURE_ANALYSIS.md#i48-p01--첫-포커스-수정-후-재추적). 5982d85에서도 같은 별도 진단을 132회 실행했다. 전후 두 실행 및 별도 검산의 로컬 로그 합계 60,001바이트, 실행 요약 987바이트다. 새 후보의 추적 입력 전 Layout 중앙값은 5.279→2.128ms로 개선됐다. 추적을 끈 별도 대조는 입력 P95 35.8ms(+11.2%), 추적을 켜면 57.7ms였다. 후속 렌더링 부담은 남았다. 공식 지표와 혼합하지 않았다.

- AC1·2·3·5 PASS. 편집과 전체 화면·파일 회귀, V01~V13과 미실행 구분, 격리 복귀, 실패·재검사와 사용자 안내를 확인했다. 첫 포커스 회귀 I48-F06 해소. 실제 운영 원본과 Windows Excel·IME는 미검증이다.
- AC4 기술 판정은 **수용 보류, 운영 전환 NO-GO**다. 공식 장문 입력 P95는 두 조사선 안이지만 공통 경로 세 항목과 추가 진단의 편차가 남았다. 조사선을 변경하거나 Owner 수용을 대신하지 않는다. #37·#40·#48 OPEN, 0.1.0 고정, #24~28 유지. NOT PUBLISHED / NOT DEPLOYED. 운영 환경 실측과 실제 데이터 이전·복귀 빌드·전환 창·쓰기 승인은 별도다.

### 진단 및 수정 독립 검토와 반영 조건

동일 독립 bm_qa_final 1명, 지정 gpt-6.3-astra high로 도구·제품 수정·최종 증거 총 3회 읽기 전용 검토를 받았다. 5982d85 최종 서명에서 I48-F06 해소, 138건·공식 지표 18개·P95 변화율 6개, 별도 진단 및 수용 보류 판정을 대조했다. main 코드·측정 증거 차단 0건이다. 검토자의 테스트 실행·변경·재위임 0건, 실행과 검산은 Manager가 담당했다. 두 후보 보관본 해시 재확인 후 진단을 위해 불러온 태그 없는 이미지와 이번 실행의 검증용 태그만 정리했다.

- sourceState·checkDocumentation 및 추가 범위 대조 0.145초 exit 0, 상대 링크 1,725개·기존 회귀 82개·#48 원장 ID 9개·변경 경로 12개. 검증 코드 이후 비문서 변경 0건.
- main 715139281e5c858daf01b81f32b79d53670cd3b9 일치, gh api 직접 조회 13.675초 exit 0. planner77 admin/push, main 비보호·classic 없음, 상속 포함 rulesets와 적용 규칙 0개, Actions 비활성·실행 0건. #38·39 CLOSED, #37·40~49 OPEN. 별도 예외를 사용하지 않았다. 일반 fast-forward 후 원격 SHA 및 후속 조회는 #48·#37 본문에 기록한다.

## 단문·장문 첫 표시와 단문 입력 최적화 계획

2026-12-21 KST, 최신 main 1e0c0ae45b3cbcc038c885e372c9b69e8699a00d. Owner 요청에 따라 M1·S1 첫 표시와 M1 입력 지연을 분석하고 최적화한다. #48 본문·댓글 0건, #37 본문, 직전 I48-P01·F06, 회귀 인덱스, V12, AGENTS §4~5.1과 기존 UI·빌드·검증 경로를 대조했다. LOCAL_ONLY, SINGLE 분석에서 HIGH 공통 UI·번들 변경과 전환 판단에 한해 별도 독립 read-only QA를 추가한다. Manager 단일 작성자다.

- REUSE_DECISION은 5982d85 검증 이미지와 0.1.0 고정 이미지, perf.trial·input_trace·lab 및 기존 esbuild·React를 활용하는 것이다. 탐색·스크립트·문서 응답·첫 표시를 같은 표본에서 관찰하고 M1의 입력 직후 레이아웃·페인트를 분리한다. S1 첫 포커스·일반 편집·서식·읽기·복구는 유지한다.
- UI_POLICY_RESULT는 입력 시 상태 문구가 나타나도 본문 위치가 유지되는지, 첫 표시와 오프라인 사용·인증·공유 경계가 그대로인지 실제 Chromium에서 확인한다. TEST_LIFECYCLE_REVIEW는 V01~V13, IBus, Windows 공개 화면, 오프라인·이미지·공급망을 유지한다. 공식 비교는 3회 예열, 30회 측정, 입력 50ms·공통 P95 +10%로 고정한다. 진단 자료와 공식 결과는 분리한다. 실제 운영 변경·게시·종료는 제외한다.

### 첫 표시 원인과 선행 실험

[원인과 비교 실험](../../ISSUE_48_FAILURE_ANALYSIS.md#i48-p01--m1s1-첫-표시와-m1-입력-원인-조사) · [초기 상태와 화면 배치](../../architecture/SOLO_37_EDITOR.md#문서함-최초-표시와-상태-안내) · [계측 정의](../../architecture/SOLO_37_VALIDATION.md#m1s1-첫-표시-진단). 직전 후보 보관본 SHA-256 b88ba70c… 검산 후 태그 없이 docker image load 0.204초 exit 0. 사전 조사에서 지연 시간과 별도로 비밀번호 포커스 1회 및 본문 이동 3.1875px를 재현했다. 첫 문서가 열리기 전 로그인 폼의 불필요한 배치를 제거하고 상태 문구의 줄바꿈 공간을 확보했다.

- [I48-F07](../../ISSUE_48_FAILURE_ANALYSIS.md#i48-f07--ac4-최초-인증-화면과-첫-글자-입력-시-위치-변경) 실패와 수정 후 단일 ES 모듈 탐색에서 npm run build 0.311초·python3 browser.py 15.464초. 상태 안내 보강 후 같은 명령 0.344초·16.792초, python3 tests/editor/browser.py 6묶음 20.205초. 모두 exit 0.
- HIGH로 SINGLE 분석에서 MULTI로 전환해 기존 독립 검토자 bm_qa_final 1명(지정 gpt-6.3-astra high)에게 정적 검토를 요청했다. 1e0c0ae→4549ea0 트리 8개 파일에서 코드 차단 0건. 좁은 화면에서 문구가 줄바꿈될 때 위치 확인을 권고받아 390px·상태 글꼴 24px·접근성 트리 검사를 보강했다. [I48-F08](../../ISSUE_48_FAILURE_ANALYSIS.md#i48-f08--시작-구간-단위-검사-데이터-생성-오류) 단위 검사 오류도 수정했다. Manager만 작성·실행한다. 실제 Manager 모델·effort와 토큰·역할별 정밀 소요 시간은 도구 미제공으로 UNKNOWN이다.
- 최종 코드 `7eeb83e9f01cebfc70ef2191ea4d522187ab4cc5`, Solo 입력 지문 `30dc4166fcafbba7e751b8ae96d3483fe605c4b30f85d2941eedb351c841a62b`. 등록부 밖 진단 input_trace.py SHA-256 `edb04c43dc19f1f53f50fa05a1ae5549ec9fe4b6e09ac25fb30a06c7f1eedc27`, test_input_trace.py `ab2a09a6ec78f6efd57b3409fe3e90827d601fd6a7bec44b0e6e8d945689e1df`. 검증기·M1/S1·perf.py·lab.py·lock과 기존 구판 0.1.0 및 직전 호환 복귀 이미지 지문은 위와 동일하다. 별도 진단은 제품 이미지에 포함하지 않는다. 루트 비교 앱·DB 계약·설계 정책과 의존성이 그대로여서 루트 Runner, DESIGN·AGENTS와 ADR 변경은 N/A다.

### 첫 표시 수정 환경과 실행

같은 Ubuntu WSL2·Node 24.22.3·npm 11.19.1·Python 3.12.11·Chromium 153.0.8010.12·Docker linux/amd64, 각 1회 exit 0. 구판은 고정 digest와 앞의 검산을 유지한다. 후보는 최종 소스에서 새로 실행했다.

- `python3 diagnostics/test_input_trace.py -v` 5건 0.395초. unshare -Urn 외부 연결 거부·오프라인 설치·트리·빌드 4.007초. npm audit 전체·prod, CycloneDX와 전수 고지 2.628초, 감사 0건·구성 124개·고지 123개. npm SBOM SHA-256 `2fb7dab458dac39019ea05eed15b0cf51dd32a1cc62a0ebeb20d8c347079bdf6`.
- app.js SHA-256 `0a3004c09008934cd973a512a70439d14e4273740b3f79fb03e42c431db33643`. 로컬 Node에서 직전 검증 이미지의 실제 app.js(929ed3e6…)와 새 번들을 각 서버 설정으로 압축해 비교했다. 원본 765,631→761,086바이트, gzip 274,702→240,497바이트(−12.5%)다. 표준입력으로 다시 빌드한 탐색 파일은 해시가 달라 비교에서 제외했다. v2 API·공유 응답은 계속 압축하지 않는다.
- 격리 Xvfb·IBus에서 `BM_IME=1 python3 tests/editor/browser.py` 12.613초, `BM_IME=1 python3 tests/editor/host.py` 9.952초. Markdown·서식과 두 호스트의 실제 한글 조합을 확인했다. Windows 한글 IME·Excel은 별도 승인된 운영 환경에서 Owner 피드백 예정이며 NOT TESTED다.

### 첫 표시 수정 후 V01~V13

`solo`에서 `node verify.mjs --check-schema --v12 --windows` 486.047초(내부 485.890초). 19단계 각 1회 exit 0. Node 118건과 Python unittest 20건을 합한 138건에서 실패·생략 0건이다. Docker 중복 8건은 제외했고 브라우저 시나리오와 진단 단위 5건은 별도로 집계했다. 오프라인·공급망·IME 2회·전체·이미지·표본 검산 7개 실행의 로그 46,734바이트와 요약 3,157바이트는 비공개로 보관하고 지문을 확인했다.

- AC1·2는 아래 등록부와 원장으로 대조했다. AC3은 `python3 check-docker.py --run --v12 --windows` 292.611초에 포함된다. 실행 파일 16개 일치, 네트워크 차단·백업 디스크 가득 참, V05-04 구판 1.775초·V05-05 신판 2.317초와 응답 재생, 새 볼륨 복원을 확인했다.
- D1 리허설 51.514초, 조사·이전 2.914초, 요구 16,928,768바이트·종료 직전 592,872바이트. 오염 입력 4종과 읽기 전용 쓰기 12건 차단, 원문·공유 유지, 쓰기 전 구판 복귀를 확인했다. 합성 첫 쓰기 2026-12-20 21:14:36.399 UTC rev 1 이후 재생성·R1 파일·손실 경고·온라인 백업·재해 복원 시 링크 폐기, 구판 복귀 차단과 호환 빌드 df7b74c의 9개 테이블 전 열 일치(4·6·1·6·2·1·1·1·1행)를 확인했다.
- AC4 이미지 ID `sha256:8158be47150dfaea2e655eb3b95a95dfd273a2e8985148262a6e44d449303fea`. Windows Chrome 159.0.8154.108·Edge 159.0.4402.72 공개 화면 headless DOM 두 이미지 4/4. Syft 1.58.0 CycloneDX·Grype 0.124.0 검사 28.296초, DB v6.1.11(2026-12-20 06:18:31 UTC), Node·APK 4개·OS 1개·파일 6개, 일치 취약점 0건. SBOM SHA-256 `5fa78f7c9526b15ead1ba71f6fa953e0a1fc30b1a8fdf5c61706bb71d8845f7a`. docker image save 1.223초, 비공개 보관본 137,966,592바이트 SHA-256 `8f82a1859b6f78871096469c4802fec040ce4c09058243587863fb76d5079661`. 별도 검사 각 exit 0.
- AC5는 Solo 사용·운영 문서의 세션 대기·오류·상태 표시와 별도 추적 절차를 갱신했다.

| 검사 | 명령 | 건수 또는 대조 | 초 |
|---|---|---|---|
| V01 | node --test tests/model/v01.test.mjs | 41 | 0.767 |
| 독립 스키마 | python3 tests/model/check-schema.py | 정상 3·거부 30 | 0.408 |
| 의존성 | npm ci --offline --ignore-scripts --no-fund --no-audit / npm ls --all --offline | lock·트리 | 2.750 / 0.575 |
| V02 | node --test tests/codec/v02.test.mjs | 29 | 0.469 |
| 번들·제품 | npm run build / node --test test.mjs | 빌드·고지 / 8 | 0.337 / 1.483 |
| V03 | node --test tests/persistence/v03.test.mjs | 26 | 22.971 |
| V04·05 | python3 tests/migration/v04.py / python3 tests/migration/v05.py | 7 / 12 | 43.798 / 61.090 |
| 이전 후 표시 | python3 tests/migration/browser_check.py | 1 | 4.066 |
| 제품·S1 | python3 browser.py | 기존 3묶음과 10만 자 타이핑·undo/redo·저장·복구·재로그인 선택·M1 최초 표시와 입력 | 18.714 |
| V08~10 | node --test tests/editor/contracts.test.mjs | 8 | 4.385 |
| V07~10·13 | python3 tests/editor/browser.py | 6묶음, 화면 즉시 종료·포커스 포함 | 21.292 |
| V06·11 | python3 tests/editor/host.py | 3묶음, 두 호스트 각각 5개·100회 | 7.513 |
| I48-P01 | node --test tests/integration/workspace.test.mjs | 3 | 0.639 |
| V12 | node --test tests/integration/readonly.test.mjs | 3 | 0.326 |
| 이미지 입력 | python3 check-docker.py | 정적 목록·Compose | 0.120 |

### 첫 표시와 단문 입력 성능 인수표

단위는 ms이며 각 칸은 중앙값 / P95 / 최대다. 이번에 함께 측정한 구판과 후보의 P95를 비교한다. 직전 후보의 P95는 별도 실행으로 참고용이다.

| 항목 | 0.1.0 | 7eeb83e | 구판 대비 P95 | 직전 후보 P95 |
|---|---|---|---|---|
| M1 표시 | 242.7 / 289.5 / 324.2 | 231.35 / 329.2 / 478.4 | +13.7% | 769.5 |
| M1 입력 | 28.35 / 32.3 / 32.3 | 23.5 / 29.7 / 32.3 | -8.0% | 36.2 |
| M1 저장 | 121.3 / 137.1 / 137.3 | 119.5 / 136.9 / 173 | -0.1% | 139 |
| S1 표시 | 309.85 / 372.5 / 382.7 | 257.35 / 325.7 / 347 | -12.6% | 723.6 |
| S1 입력 | 20.3 / 26.5 / 36.1 | 17.4 / 23.7 / 24.2 | -10.6% | 38.8 |
| S1 저장 | 150.6 / 170.9 / 184.3 | 128.7 / 150.4 / 151.1 | -12.0% | 163.4 |
| 서식 전 표시 | N/A | 216.65 / 245.1 / 278.4 | 신규 경로 | 402.2 |
| 서식 전환 | N/A | 98.1 / 113.6 / 118.7 | 신규 경로 | 135.5 |
| 서식 입력 | N/A | 25.3 / 26.1 / 26.4 | 신규 경로 | 25.2 |
| 표 붙여넣기 | N/A | 38.05 / 45.8 / 46.2 | 신규 경로 | 64 |
| 서식 저장 | N/A | 130.3 / 147.5 / 158.5 | 신규 경로 | 197.8 |

R1 100회 해제 후 JS 힙 차이는 2014.0 / 20048 / 106036바이트다.

- 6그룹 각 3회 예열과 30회 측정, 총 198회. 원표본 18개 지표와 변화율 6개 검산 0.047초 exit 0. 구판·후보 M1·S1과 서식 입력 모두 50ms 초과 0/30이다.
- M1 표시 중앙값은 11.35ms 감소했으나 P95는 구판보다 39.7ms 길다. 공통 지표 중 이 한 항목이 +10% 조사선을 넘었다. 직전 실행의 구판도 이번과 속도가 달라 직전 후보와의 차이를 모두 수정 효과로 해석하지 않는다. [교차 진단과 잔여 지연](../../ISSUE_48_FAILURE_ANALYSIS.md#i48-p01--첫-표시와-단문-입력-재측정)을 함께 기록했다.
- **AC4 수용 보류, 운영 전환 NO-GO**. 기술 검증 완료와 성능 수용을 구분한다. #37·#40·#48 OPEN, 운영 0.1.0 고정 digest와 #24~28 조건 유지. Windows Excel·한글 IME 운영 피드백, 실제 데이터 이전·복귀 및 전환 창·최초 쓰기는 별도다. NOT PUBLISHED / NOT DEPLOYED.

### 첫 표시 독립 진단 결과

3개 이미지의 실행 순서를 바꾼 72회 진단에서 직전 후보 대비 스크립트 평가와 첫 입력 후 Layout 비용이 줄었고 M1·S1 표시가 각각 10/12·11/12회 빨랐다. 구판과 수정 후보의 별도 대조·추적 264회에서 M1 대조 표시 P95는 구판 420→수정 314.8ms로 공식 결과와 순서가 달랐다. S1 대조 입력 P95는 29.2→34.4ms, 후보 1/30회 50ms 초과다. 표본·지문·구간 검산과 지연 분석은 [원장](../../ISSUE_48_FAILURE_ANALYSIS.md#i48-p01--첫-표시와-단문-입력-재측정)에 기록했다.

### 첫 표시 독립 검토와 반영 조건

독립 bm_qa_final 1명(지정 gpt-6.3-astra high)에게 이번 범위에서 정적 검토와 최종 증거 대조를 각각 1회 요청했다. 7eeb83e 최종 서명에서 좁은 화면 회귀 보강, I48-F07·F08, 중복 제외 138건·공식 18개 지표·변화율 6개, 대조·추적과 AC4 보류 판정을 확인했다. main 코드·측정 증거 차단 0건이다. 추가 권고 1건은 I48-F07에 화면별 접근성 검사 범위를 구분해 정정했다. 최종 서명 후 문서만 갱신했다. 독립 검토자는 테스트 실행·변경·재위임 없이 읽기 전용으로 검토했다. 두 후보의 보관본 해시를 다시 대조한 뒤 이번 검증용 태그와 진단을 위해 불러온 태그 없는 이미지만 정리했다.

- sourceState·checkDocumentation 및 범위 검사 0.192초 exit 0. 상대 링크 1,746개·기존 회귀 82개·#48 원장 ID 11개·변경 경로 16개. 검증 코드 이후 비문서 차이 0건이다.
- 최신 main 1e0c0ae45b3cbcc038c885e372c9b69e8699a00d, gh api 직접 조회 13.253초 exit 0. planner77 admin/push, main 비보호·classic 없음, 상속 포함 rulesets와 적용 규칙 0개, Actions 비활성·실행 0건. #38·39 CLOSED, #37·40~49 OPEN. 설정 조회 예외를 사용하지 않았다. 일반 fast-forward 후 원격 SHA와 후속 조회 결과는 #48·#37 본문에 남긴다.

## A안 최종 진단 및 검증 계획

2026-12-21 KST. Owner가 선택한 마지막 정밀 분석의 시작점은 원격 main f6d1851d1ddf06308d7af714d801e0463a653de3, 제품 7eeb83e다. #48 본문과 댓글 0건, #37 본문과 설계 댓글, AGENTS §4~5.1, DESIGN §7.1, I48-P01·F06~08과 Regression Index, V12 및 직전 인수표의 공식 M1 표시 +13.7%와 별도 대조 S1 입력 최대 51.9ms를 확인했다.

- LOCAL_ONLY, SINGLE로 범위 분석. HIGH로 계측·제품 변경과 최종 전환 판단의 독립 검토가 필요해 검토 시 MULTI로 전환한다. Manager만 작성·검사·통합하고 bm_qa는 읽기 전용이다. 운영·게시·종료 및 조사선 변경은 제외한다.
- REUSE_DECISION은 기존 격리 lab, perf.trial, input_trace, 합성 M1·S1, 고정 0.1.0 및 보관한 직전 후보를 사용한다. 실행 순서와 WSL 부하를 함께 관찰하고 스크립트 수신·컴파일·평가, API와 DOM 구성, 목록 및 장문 입력 지연을 구분한다. 계측을 끈 대조를 유지한다. 별도 진단은 수용 점수에 합치지 않는다.
- TEST_LIFECYCLE_REVIEW는 기존 공식 V12 각 3회 예열·30회 측정, 입력 P95 50ms 및 공통 P95 +10% 조사선을 지킨다. 사전 실험에서 반복된 비용과 개선 근거가 있는 변경만 채택한다. 변동성이 큰 표본도 제외하지 않는다. 최종 V01~V13, 독립 스키마, 실제 Chromium·IBus·Windows 공개 읽기, 오프라인·격리 Docker·복귀 및 공급망 결과를 기록한다. Windows Excel·IME는 별도 운영 승인 후 피드백한다.
- UI_POLICY_RESULT는 기존 문서함 배치, 최초 포커스·키 입력·경고·복구 및 공유 탭 동작 유지다. 새 화면이나 조작 방식은 계획하지 않는다.

### A안 원인과 변경 범위

- [예비 대조와 S1 재현 확인](../../ISSUE_48_FAILURE_ANALYSIS.md#i48-p01--a안-마지막-원인-분리), [임시 도구 오류와 재검사](../../ISSUE_48_FAILURE_ANALYSIS.md#i48-f09--a안-예비-계측-도구의-인자-및-모듈-충돌), [진단 정의](../../architecture/SOLO_37_VALIDATION.md#a안-상세-진단). 세션 데이터 수신 후 날짜와 글자 수를 함께 표시하는 구간에서 줄일 수 있는 비용을 확인했다. [표시 함수](../../architecture/SOLO_37_EDITOR.md#최초-표시의-날짜와-글자-수)와 기존 Docker 허용 목록, 회귀 검사를 갱신했다. 원본·시간대·개행·저장·인증·링크·호환 계약과 단일 번들은 유지한다. 루트 후보 앱·공통 정책·설계 계약에 영향이 없어 루트 Runner·AGENTS·DESIGN·ADR 변경은 N/A다.
- 독립 bm_qa_final 1명(지정 gpt-6.3-astra high)이 bdc028659bd7656581f3caeceb287a51755e7315 트리 8개 경로를 정적 검토했다. 코드 차단 0건. 브라우저 언어와 숫자 기본 설정, PSI 표본 범위를 구분하라는 권고를 받았다. Manager는 단일 작성자이며 실제 모델·effort와 토큰·역할별 시간은 도구 미제공으로 UNKNOWN이다.
- 예비 계측 단위 검사 7건 0.254초. 검토 트리에서 `python3 diagnostics/test_input_trace.py -v` 7건 0.205초, `npm run build` 0.581초, `python3 check-docker.py` 0.106초, `node --test tests/integration/workspace.test.mjs` 4건 0.632초, `python3 browser.py` 5묶음 16.714초. 각 exit 0. Chromium에서 한글·이모지·혼합 개행 M1의 수정 시각과 글자 수, 10만 자 S1 입력 전후 글자 수를 대조했다.

### A안 최종 소스와 환경

- 제품 `7c69351c7a00901ae6e21c273926c2762f9af09c`, Solo 지문 `9f3f12e2a47652405e64ee354a13bd7e03b0b3935aa1b9e11a65bf112a3593b8`, app.js SHA-256 `d62c78a98baa5b153b55e7ba13abb09ccf0cac7b69cf75674c1dfe7be8c36cc5`. 비제품 진단 input_trace.py 및 test_input_trace.py SHA-256은 각각 `7e5b8eb2a2e332a64c1784014653eb92cd0128b3cee42be688a22c53318eeed2`, `87becd49ea9c601dc7b2302f3f95c6d81a6774cb73ad978e16914bc68fe2d9bc`다.
- Ubuntu WSL2 linux/amd64, Node 24.22.3·npm 11.19.1·Python 3.12.11·Chromium 153.0.8010.12 및 격리 Docker. 상단의 고정 구판·이전 호환 이미지, D1·M1·S1·R1과 perf.py·lab.py·lock 지문이 동일하다. 루트 비교 fixture나 점수에는 반영하지 않는다.
- 진단 단위 7건 0.189초. Python Playwright로 최종 labels.mjs를 UTC/en-US, 서울/ko-KR, 뉴욕/fr-FR, 카트만두/ar-EG에서 현지 시각·현지 숫자 기본 표시와 비교했다. 시간대별 2,564건(일광절약시간 경계 포함)과 글자 수 11건, 총 10,300건 2.560초. 각 exit 0. 브라우저 언어와 숫자 설정을 별도로 강제한 조합은 미검증이다.
- Xvfb·IBus `BM_IME=1 python3 tests/editor/browser.py` 9.688초, `BM_IME=1 python3 tests/editor/host.py` 7.932초. 실제 Linux 한글 입력, 조합 중 동작과 저장 원문을 확인했다. Windows Excel·한글 IME는 승인된 운영 환경에서 Owner 피드백 예정으로 NOT TESTED다.
- unshare -Urn 네트워크 거부·오프라인 설치·의존성 트리·빌드 2.555초, npm audit 전체·prod, CycloneDX와 전수 고지 확인 2.060초. 각 exit 0, 감사 0건, 124개 구성·123개 고지, npm SBOM SHA-256 `4ae5ba3be047bf9e6c1f73de22cbd3706eda6dce4227434c5b3548b6f99f5182`.

### A안 최종 통합 실행

`solo`에서 `node verify.mjs --check-schema --v12 --windows` 414.072초(내부 414.025초), 19단계 각 1회 exit 0. Node 119건·Python unittest 20건 합계 139건, 실패·생략 0건이다. Docker 중복 8건은 제외했고 실제 브라우저 및 별도 진단 검사는 따로 집계했다. 오프라인·공급망·IME 2회·전체·이미지·표본 검산 7개 실행 원문 46,811바이트와 요약 3,158바이트의 무결성을 확인했다. 전체 로그 SHA-256 `580eb9540f5971af25f7814c10e0564a19cf3744d5fb3c79c4c1748e843acac9`.

- AC1·2는 등록부와 원장으로 대조했다. AC3은 `python3 check-docker.py --run --v12 --windows` 261.012초에 포함된다. 실행 파일 16개 일치, 네트워크 및 백업 디스크 가득 참 경계, V05-04 구판 1.625초, V05-05 신판 1.850초와 중복 요청, 빈 볼륨 복원을 검사했다.
- D1 리허설 47.293초, 조사·이전 2.148초, 요구 16,928,768바이트·종료 직전 592,870바이트. 오염 입력 4종과 쓰기 12건 차단, 기존 원문·공유 유지, 쓰기 전 구판 복귀를 확인했다. 합성 첫 쓰기 2026-12-20 21:48:29.517 UTC rev 1 이후 재생성·R1 파일·손실 경고·온라인 백업·재해 복원 시 링크 폐기, 쓰기 후 구판 복귀 차단, 호환 빌드 df7b74c의 9개 테이블 전 열 일치(4·6·1·6·2·1·1·1·1행)를 확인했다.
- AC4 로컬 이미지 `sha256:8e97ec8c831db8adf8d72978f480c73758c4075a94bbb2c1acf4f630f33d95c5`. Windows Chrome 159.0.8154.108·Edge 159.0.4402.72 공개 화면 headless DOM 두 이미지 4/4. Syft 1.58.0 CycloneDX·Grype 0.124.0 검사 17.464초, DB v6.1.11(2026-12-20 06:18:31 UTC), Node·APK 4개·OS 1개·파일 6개, 일치 취약점 0건. SBOM SHA-256 `5762b0e33c9aff631a063585a0d4a57ee8744e2fcc23d8e949a9926acc4b9af9`. docker image save 0.703초, 비공개 137,967,104바이트 보관본 SHA-256 `80d2035b9ba6ff7fcf7fa5500a1bee1fa71856e25d02b897d8a49bc12ac183ae`. 각 exit 0.
- AC5는 [사용 안내](../../../solo/README.md), [상세 진단](../../../solo/OPERATIONS.md#a안-부하와-브라우저-구간-확인)과 실패·회귀 원장을 갱신했다.

| 검사 | 명령 | 건수 또는 대조 | 초 |
|---|---|---|---|
| V01 | node --test tests/model/v01.test.mjs | 41 | 0.594 |
| 독립 스키마 | python3 tests/model/check-schema.py | 정상 3·거부 30 | 0.339 |
| 의존성 | npm ci --offline --ignore-scripts --no-fund --no-audit / npm ls --all --offline | lock·트리 | 1.336 / 0.380 |
| V02 | node --test tests/codec/v02.test.mjs | 29 | 0.385 |
| 번들·제품 | npm run build / node --test test.mjs | 빌드·고지 / 8 | 0.328 / 1.345 |
| V03 | node --test tests/persistence/v03.test.mjs | 26 | 14.974 |
| V04·05 | python3 tests/migration/v04.py / python3 tests/migration/v05.py | 7 / 12 | 37.152 / 44.655 |
| 이전 후 표시 | python3 tests/migration/browser_check.py | 1 | 3.616 |
| 제품·S1 | python3 browser.py | 기존 3묶음과 10만 자 타이핑·undo/redo·저장·복구·재로그인 선택·M1 날짜와 글자 수·S1 글자 수 | 15.717 |
| V08~10 | node --test tests/editor/contracts.test.mjs | 8 | 4.861 |
| V07~10·13 | python3 tests/editor/browser.py | 6묶음, 화면 즉시 종료·포커스 포함 | 18.894 |
| V06·11 | python3 tests/editor/host.py | 3묶음, 두 호스트 각각 5개·100회 | 6.338 |
| I48-P01 | node --test tests/integration/workspace.test.mjs | 4 | 0.537 |
| V12 | node --test tests/integration/readonly.test.mjs | 3 | 0.263 |
| 이미지 입력 | python3 check-docker.py | 정적 목록·Compose | 0.073 |

### A안 최종 성능 인수표

단위는 ms이며 각 칸은 중앙값 / P95 / 최대다. 이번에 함께 측정한 구판과 후보의 P95를 비교한다. 직전 후보의 P95는 별도 실행으로 참고용이다.

| 항목 | 0.1.0 | 7c69351 | 구판 대비 P95 | 직전 후보 P95 |
|---|---|---|---|---|
| M1 표시 | 228.85 / 267.3 / 268.1 | 189.55 / 210 / 229.4 | -21.4% | 329.2 |
| M1 입력 | 24.25 / 32.1 / 32.3 | 25.25 / 32.3 / 32.4 | +0.6% | 29.7 |
| M1 저장 | 105.25 / 134.8 / 138.3 | 90.8 / 106.8 / 107.9 | -20.8% | 136.9 |
| S1 표시 | 264.1 / 310.1 / 394.2 | 225.15 / 262.6 / 265.4 | -15.3% | 325.7 |
| S1 입력 | 26.65 / 29.4 / 30.4 | 21.65 / 25.4 / 26.2 | -13.6% | 23.7 |
| S1 저장 | 133.95 / 154.3 / 155.9 | 107.3 / 124.3 / 130 | -19.4% | 150.4 |
| 서식 전 표시 | N/A | 183.4 / 202.6 / 210.3 | 신규 경로 | 245.1 |
| 서식 전환 | N/A | 87.35 / 101.4 / 102.8 | 신규 경로 | 113.6 |
| 서식 입력 | N/A | 25.95 / 26.8 / 26.8 | 신규 경로 | 26.1 |
| 표 붙여넣기 | N/A | 40.5 / 41.7 / 44.2 | 신규 경로 | 45.8 |
| 서식 저장 | N/A | 113.9 / 130.8 / 139.2 | 신규 경로 | 147.5 |

R1 100회 해제 후 JS 힙 차이는 1920.0 / 20048 / 106712바이트다.

6그룹 각 예열 3회·측정 30회로 총 198회. 원표본 18개 지표와 P95 변화율 6개 검산 0.033초 exit 0. 구판·후보 M1·S1 및 서식 입력 5그룹 모두 50ms 초과 0/30이다. 공통 P95 조사선 초과 0/6. 단문 입력 P95는 구판보다 0.2ms 길고 나머지 5개는 짧았다. 직전 실행과 구판 속도도 달라 두 실행의 차이를 전부 코드 효과로 귀속하지 않는다.

### A안 기술 판정과 수용 범위

[최종 교차 진단](../../ISSUE_48_FAILURE_ANALYSIS.md#i48-p01--a안-최종-대조와-잔여-위험) 264회는 공식 198회와 분리했다. 추적을 끈 대조에서 첫 표시는 M1 28/30쌍, S1 29/30쌍 단축됐다. S1 대조 입력 최대 28.1ms, 추적 최대 28.4ms다. 단문 대조 입력의 중앙값 증가(18.95→25.65ms), 추적 첫 표시 최대 442.3ms와 과거 S1 대조 입력 51.9ms 이력은 잔여 위험이다. 부하와 브라우저 작업이 겹치는 정도가 달라 정확한 과거 개별 지연 원인은 미확정이다.

**독립 검토 당시 AC4 성능 수용을 권고했다.** 근거는 공식 조사선 초과 0건, 동일 문서·환경의 추가 대조에서 첫 표시 P95 단축 및 입력 50ms 초과 0건이다. AC1·2·3·5 재확인. 운영 전환은 NO-GO다. #37·40·48 OPEN, 0.1.0 고정 digest와 #24~28 조건 유지. GHCR 게시, 실제 운영 백업·이전과 복귀 이미지, 시간·공간 계획, 전환 창과 최초 쓰기는 별도 승인 대상이다. Windows Excel·IME는 별도 승인된 운영 환경에서 피드백 예정이다. NOT PUBLISHED / NOT DEPLOYED.

### A안 최종 독립 검토와 원격 조건

독립 bm_qa_final 1명(지정 gpt-6.3-astra high)에게 정적 검토와 최종 증거 대조를 각 1회 요청했다. 검토 트리와 최종 코드 7c69351의 트리가 일치한다. 최종 서명에서 139건, 지역화 10,300건, 공식 18개 지표, 별도 진단의 편차, Owner 판단 및 운영 보류를 확인했다. main 코드·증거 차단 0건, 추가 권고 0건이다. 검토자의 코드 변경·테스트 재실행·재위임은 없었다. 최종 별도 진단과 보관까지 포함한 14개 실행의 로그 181,104바이트와 요약 4,850바이트를 검산했다. 두 후보 보관본의 해시를 다시 확인하고 이번 임시 태그와 진단용으로 불러온 태그 없는 이미지만 정리했다.

- sourceState·checkDocumentation 및 범위 대조 0.174초 exit 0. 상대 링크 1,768개·기존 회귀 82개·#48 원장 ID 12개·변경 경로 16개. 검증 코드 이후 비문서 차이 0건이다.
- 최신 main f6d1851d1ddf06308d7af714d801e0463a653de3, gh api 직접 조회 12.897초 exit 0. planner77 admin/push, main 비보호·classic 없음, 상속 포함 rulesets와 적용 규칙 0개, Actions 비활성·실행 0건. #38·39 CLOSED, #37·40~49 OPEN. 설정 조회 예외를 사용하지 않았다. 일반 fast-forward 후 원격 SHA와 후속 조회 결과는 #48·#37 본문에 남긴다.

## AC4 성능 수용 승인

2026-12-21 KST, Owner가 [A안 최종 성능 인수표](#a안-최종-성능-인수표)의 제품 `7c69351c7a00901ae6e21c273926c2762f9af09c`에 대해 **성능 수용을 승인했다.** 공식 공통 P95 조사선 초과 0/6, 입력 50ms 초과 각 0/30이다. [단문 대조 입력 중앙값 증가와 첫 표시 편차](../../ISSUE_48_FAILURE_ANALYSIS.md#i48-p01--a안-최종-대조와-잔여-위험)는 계속 추적한다. AC1~5의 검증·결정 기록을 완료했다.

운영 전환은 NO-GO다. GHCR 게시, 운영 데이터 이전·최초 쓰기, 운영 0.1.0 교체 및 Issue 종료에는 별도 승인이 필요하다. #40·#48 OPEN, 운영 고정 digest와 #24~28 조건을 유지한다. Windows Excel·한글 IME는 미검증이며 승인된 운영 환경에서 Owner 피드백 예정이다.

- LOCAL_ONLY / SINGLE, 문서 갱신 LOW. 기준 main `ab029715397d6e6aa0e1298fca3f3721fa2d3109`. 두 Work Packet과 Issue 본문에만 반영한다. 제품·검사·화면·설계·운영 절차·실패 이력 변경이 없어 기존 독립 QA와 검증 결과를 사용했다. 제품 검사는 재실행하지 않았다. 검증 로그와 보관 이미지의 SHA-256을 재확인했다.
- 문서·범위 대조 0.180초 exit 0. 링크 1,770개, 기존 회귀 82개, 원장 ID 12개, AC 5개와 변경 경로 2개를 확인했다. 반영 전 gh api 직접 조회 13.387초 exit 0. planner77 admin/push, main 비보호, 상속 포함 rulesets와 적용 규칙 0개, Actions 비활성·실행 0건. 반영 SHA와 재조회 결과는 #37·#48 본문에 기록한다.

## BM Solo 0.3.0 정식 게시 계획

2026-12-21 KST, 기준 main 6d88a1df6037bffa1a530ede66fc4d8d5dc16b2b. Owner가 버전 지정, 정식 GHCR 게시, latest 이동과 실행 검증을 승인했다. #48 AC4를 수용한 제품 7c69351에 대해 #40의 0.2.0 이후 서식 편집·초안·참조 목록 및 호환 범위 변경을 구분하기 위해 0.3.0을 선택한다. 기존 비공개 Solo 패키지와 linux/amd64를 유지한다. 비교 앱·Git 태그·운영 전환·실제 DB·.env·Issue 종료는 제외한다.

- HIGH, LOCAL_ONLY. Manager가 SINGLE 분석 후 독립 QA만 MULTI로 의뢰하고 직접 작성·검증·게시한다. UI_POLICY_RESULT는 기존 브랜드 버전만 변경하고 실제 Chromium에서 확인한다.
- REUSE_DECISION은 #40 OCI 레이블·SHA 게시·digest pull 절차, #48 V01~V13과 격리 Docker 검사를 적용하는 것이다. TEST_LIFECYCLE_REVIEW는 의존성 동일성, 기존 버전 연동 검사, 공급망과 복귀를 유지하고 배포물의 버전과 이미지 ID를 확인한다.
- clean source에서 검증한 이미지를 일반 fast-forward 후 SHA 태그로 먼저 게시한다. digest로 다시 받아 격리 실행을 확인한 뒤 신규 0.3.0과 이동 승인된 latest를 순차 지정한다. 각 단계에서 기존 0.2.0·구판 SHA 태그, 비교 앱과 운영 0.1.0 고정을 대조한다. 이번 게시로 운영 전환을 승인하지 않는다.

## 0.3.0 게시 및 실행 결과

**GHCR_DIGEST_VERIFIED · NOT DEPLOYED · OPEN** · 2026-12-21 KST. [비공개 GHCR](https://github.com/users/planner77/packages/container/bm_webeditor-solo/1809187572) · [정확한 이미지 받기](../../../solo/OPERATIONS.md#030-받기와-실행-검증). Owner가 정식 게시와 latest 이동을 별도로 승인했다. 기존 AC4 성능 수용과 운영 전환 보류를 유지한다.

| 항목 | 검증값 |
|---|---|
| 패키지 | `ghcr.io/planner77/bm_webeditor-solo` · private · linux/amd64 |
| 소스와 OCI revision | [637bee8c569444424548ce37af9009c43879043b](https://github.com/planner77/bm_webeditor/commit/637bee8c569444424548ce37af9009c43879043b) |
| 게시 태그 | `sha-637bee8c569444424548ce37af9009c43879043b` · `0.3.0` · `latest` |
| 세 태그의 manifest digest | `sha256:323d581a2c0e8b9a5276f34ff392a7beaf361e3ce0076a2308c12fa7962f5f39` |
| 빌드·pull 이미지 ID | `sha256:b2270ca327350dc9d7fba73204839c56c7724d497ce8b6162ee44a647403faa3` |
| Solo 입력 지문 | `6c58a5bb8647007faf600fd84c23095a5ef5e139ef162a2c4eaa54f4e13c34d5` |
| package-lock.json SHA-256 | `1131bd526ca3ab821646e890a00f354d7f3740421ce9644768182c3fa3c7f21b` |
| app.js SHA-256 | `cc1d6779232facb10cb674bec67503294b22072321d9f6a130a1d5b4511ddb84` |
| npm / 이미지 CycloneDX SHA-256 | `8d924f9e778c132dfda7185177d4fd72cd62db4280c6fdb4db73ec19b595679e` / `efaf567a2d07de669ecc16d309525908a422aaf97cf458fc9c154bb2fed1e68a` |

### 게시 전 검증

승인본 7c69351과 비문서 차이는 package.json과 lock의 제품 버전 3곳뿐이다. 의존성 및 원문·DB·화면 동작은 그대로다. A안과 같은 환경·fixture·구판 digest 및 호환 복귀 빌드에서 다시 실행했다. 아래 각 1회 exit 0. 비교 앱·공통 평가·라이선스 정책은 바뀌지 않아 루트 비교 Runner, AGENTS·DESIGN·ADR 갱신은 N/A다.

- clean main 작업 사본에서 `docker build --platform linux/amd64 --provenance=false --load -f solo/Dockerfile`에 OCI title BM Solo, source https://github.com/planner77/bm_webeditor, version 0.3.0, revision 전체 SHA를 지정했다. 11.629초. 이미지 사용자 1000:1000, 빌드 후 재빌드 없이 같은 ID로 검사·게시했다.
- `unshare -Urn` 격리 설치·트리·빌드 2.618초, npm audit 전체·prod 및 npm sbom·고지 대조 2.073초. 구성 124개, 고지 123개, 잠금 패키지 MIT 123개·ISC 1개, 취약점 0건. Syft 1.58.0·Grype 0.124.0 15.638초, DB v6.1.11(2026-12-20 06:18:31 UTC). Node 24.24.0·APK 4개·OS 1개·파일 6개 대조, 일치 0건.
- 격리 Xvfb·Linux IBus에서 `BM_IME=1 python3 tests/editor/browser.py` 10.818초, `BM_IME=1 python3 tests/editor/host.py` 8.180초. Chromium 153.0.8010.12에서 실제 이미지 기동 후 버전·app.js·고지·Markdown 저장·서식 전환·다국어 입력·두 번째 저장·첫 버전 원문·새로고침 확인 8.701초. 외부 요청 0건.
- `node verify.mjs --check-schema` 155.704초, [A안 등록부](#a안-최종-통합-실행)와 같은 순서로 Node 119건·Python 20건, 실패 및 생략 0건. Docker 중복 8건은 제외했다. 18단계 실행 시간(ms)은 613, 290, 1366, 368, 406, 320, 1259, 12660, 35969, 47970, 4559, 16805, 4155, 20156, 6482, 583, 270, 103이다.
- `python3 check-docker.py --run --image "$IMAGE" --v12 --windows` 247.558초. V05-04/05 각 1.517·1.877초, 임시 프로젝트 healthy 4회, D1 45.381초. 쓰기 차단 12건, 신규 쓰기 전 구판 복귀와 이후 구판 복귀 거부, 호환 이미지 9개 테이블 전 열 일치, 재해 복원 시 공유 폐기 확인. Windows Chrome 159.0.8154.108·Edge 159.0.4402.72의 공개 읽기 4/4. 원표본 검산 0.035초. Windows Excel·한글 IME는 승인된 운영 환경에서 Owner 피드백 예정으로 NOT TESTED다.

V12 공식 6그룹 각 3회 예열·30회 측정, 총 198회. 단위는 ms, 칸은 중앙값 / P95 / 최대다. 기존 인수 이력과 별도로 이번 실행의 구판과 비교한다.

| 항목 | 0.1.0 | 0.3.0 | P95 변화 |
|---|---|---|---|
| M1 표시 | 212.9 / 244.3 / 252.6 | 184.8 / 215.4 / 220.2 | −11.8% |
| M1 입력 | 19.35 / 29.5 / 31.8 | 24.15 / 32.3 / 32.3 | +9.5% |
| M1 저장 | 105.5 / 117.1 / 119.8 | 90.8 / 118.4 / 119.9 | +1.1% |
| S1 표시 | 253.2 / 302.1 / 306.7 | 220.9 / 282.3 / 292.7 | −6.6% |
| S1 입력 | 26.5 / 30.5 / 30.6 | 22.6 / 28.3 / 30.3 | −7.2% |
| S1 저장 | 122.85 / 151.9 / 186.7 | 107.35 / 124.6 / 311.9 | −18.0% |

공통 조사선 초과 0/6, 입력 50ms 초과 5그룹 각 0/30. 단문 입력은 +10%에 근접했고 장문 저장 최대 311.9ms가 관찰됐다. 서식 표시 185.4 / 224.4 / 259.4, 전환 87.45 / 102.2 / 104.8, 입력 25.85 / 26.7 / 26.9, 붙여넣기 39.55 / 41.5 / 41.6, 저장 113.9 / 130.7 / 245.7. R1 100회 후 잔류 JS 힙 1,914 / 19,976 / 104,796바이트다.

### 게시 순서와 실행 증거

- 독립 bm_qa_final 1명(지정 gpt-6.3-astra high)의 정적 검토와 게시 전 검증 대조에서 차단 0건. 이미지 ID 경로 동일성, 태그별 직전 상태와 패키지 경계, 버전별 DB 안내를 확인했다. Manager만 작성·검증·반영했다. 실제 Manager 모델·effort와 정밀 토큰 사용량은 도구 미제공으로 UNKNOWN이다.
- 문서 검사 0.214초(링크 1,770개·기존 회귀 82개), 일반 fast-forward 전후 gh api 직접 조회 13.365 / 13.136초, 각 exit 0. admin/push, 비보호, 상속 포함 rulesets와 적용 규칙 0개, Actions 비활성·실행 0건. 원격 main과 검증한 clean SHA 일치를 확인했다.
- 태그별 대상·원격 main·이미지 ID·이전 태그 대조 후 수동으로 같은 ID에 docker tag 및 docker push를 실행했다. 각 행은 순서대로 실행한 초 단위 기록이며 모두 exit 0이다. manifest는 `docker buildx imagetools inspect --raw` 결과의 SHA-256과 config digest를 대조했다.

| 대상 | 사전 대조 | push | pull | 패키지 상태 | manifest 대조 |
|---|---|---|---|---|---|
| sha-637bee8… | 5.324 | 23.794 | 1.660 (digest) | 2.704 | 7.282 |
| 0.3.0 | 5.076 | 2.569 | 1.300 | 2.261 | 9.438 |
| latest | 5.396 | 3.309 | 1.778 | 2.294 | 9.725 |

- SHA 게시 직후 GHCR에서 digest pull했다. Docker는 기존 로컬 레이어를 재사용했다. 버전 및 latest 이동 전에 `python3 check-docker.py --run --image "$IMAGE"` 39.061초와 Chromium 8.634초를 재실행해 16개 런타임 파일 일치, V05-04/05 1.960·2.193초, healthy 4회, 네트워크 차단·백업 디스크 부족, 재기동·새 볼륨 복원·공유 회수와 원문·서식 이력을 확인했다. 임시 프로젝트 정리와 12개 실행 지문(원문 52,157바이트·요약 6,827바이트)을 검산했다. latest로도 Chromium 8.398초 재검증, 각 exit 0.
- 기존 0.2.0 및 이전 SHA 4개와 비교 앱 태그 불변. 기존 운영은 0.1.0의 `sha256:9e89c43222dfd5b99cd02b9207bc14662588a9c9893451e2bcfd1717761fd1e3`에 고정된 동일 컨테이너, 동일 시작 시각, healthy, 재시작 0이다. 실제 DB·볼륨·.env 변경 및 운영 전환은 수행하지 않았다. #40·48 OPEN, #24~28 조건 유지. 이전·운영 변경·수동 종료는 별도 승인 대상이다.
- 같은 독립 검토자가 게시 후 digest·이미지 ID·pull 실행 결과·호환 안내 6개 문서를 재대조했다. 이번 릴리스에서 읽기 전용 총 3회, 차단 및 최종 추가 권고 0건. 검토자의 테스트 실행·파일 변경·재위임은 없었다. 문서·범위 검사 0.159초 exit 0, 링크 1,773개·기존 회귀 82개. 게시 후 문서만 변경했다. 문서 반영 전 설정 재조회 13.223초 exit 0, 동일 권한·보호·Actions 조건을 확인했다. 최종 문서 SHA는 #37·40·48 본문에 남긴다.

## 0.3.0 운영 전환

2026-12-21 KST · **DEPLOYED_VERIFIED · OPEN**. Owner가 실제 백업·전수 이전·운영 전환을 요청하고 전수 대조와 읽기 점검 직후 신규 쓰기 및 장애 시 #48 호환 빌드 사용을 승인했다. #40·#48 종료, 다른 이미지 게시, 재해 복원은 범위 밖이다.

- HIGH · LOCAL_ONLY · SINGLE 분석 후 MULTI. Manager 단일 작성, 독립 bm_qa_final 1명(기존 지정 gpt-6.3-astra high)에게 정적 검토를 요청했다. 도구가 실제 추론 설정과 Manager 모델을 별도로 보고하지 않아 UNKNOWN이다. 7개 작업 스크립트에서 차단 0건. 권고대로 120초는 쓰기 개시 직전의 경과 검사로 한정했다. 복구 시간 상한은 보장하지 않는다. 잔류 마운트와 지문 불일치 시 수동 확인하고 쓰기 노출 후 장애는 정지·보존한다.
- 기준 main `64c6ea8b6dbf05745fe39f95d41cc8d6b5875a06`, 제품 `637bee8c569444424548ce37af9009c43879043b`, linux/amd64, Docker 29.8.0, Compose 5.5.1, Python 3.12.11, SQLite 3.50.4. 비문서 차이 0. 위 게시 결과의 0.3.0 digest `sha256:323d581a2c0e8b9a5276f34ff392a7beaf361e3ce0076a2308c12fa7962f5f39` 및 이미지 ID 일치. 0.1.0과 로컬 호환 빌드 ID도 각각 재대조했다.
- REUSE_DECISION · TEST_LIFECYCLE_REVIEW · #41 CLI, 독립 검증기, #48 V12 호환 이미지, 기존 Compose와 backup.mjs 사용. 기존 시험 삭제·제외 없음. 제품과 UI 변경 없음. 이 단계에서 V01~13 합성 검사를 새로 실행하지 않았다. 실사용 정보는 비공개 로컬 보관하며 이 기록에는 절차와 판정만 남긴다.
- 기존 서비스와 설정 지문, 단독 사용, 여유 공간 확인. 도구 요구량과 각 위치 1GiB 여유 기준 충족. 구판 마운트는 구판 이미지에서만 읽었다. 온라인 SQLite 백업으로 사전 이전과 복호화 대조를 마쳤다. 원래 서비스를 정상 종료하고 자동 재시작을 차단했다. 동결 원본의 보조 파일 부재와 헤더를 검사하고 독립 보관본의 파일 지문을 원본과 대조했다. [사전 도구 실패와 재검사](../../ISSUE_48_FAILURE_ANALYSIS.md#i48-f10--운영-전환-사전-보관과-복귀-점검).
- [CLI 명령과 인자](../../../solo/OPERATIONS.md#41--합성-v0-백업으로-이전과-복귀-연습하기)에서 합성 생성 단계를 제외하고 동결본의 독립 복제본으로 실행했다. inspect 82ms, prepare 278ms, migrate 98ms, resume 69ms, verify 245ms, rehearsal 428ms, check candidate 6회 211/239/200/207/212/211ms. 모두 exit 0. 재개 추가 0행. 문서·계층·휴지통·이력·링크의 전 열과 저장 타입, 모든 원문 BLOB·SHA-256, Markdown 매핑·영수증·세대, SQLite 무결성과 외래키를 대조해 차이 0건. 자동 변환과 링크 폐기 없음.
- 새 전용 데이터 볼륨에 봉인본과 바이트가 같은 사본을 만들었다. 격리 네트워크에서 볼륨 읽기 전용 마운트와 SOLO_READ_ONLY=1로 편집 자원 2개와 변경·AI 요청 12개가 403인지 검사했다. 인증·목록·현재 버전·이력·버전별 원문·초안 조회와 로그아웃을 확인했다. 승인된 호환 빌드에서도 별도 격리 읽기와 전후 지문을 확인했다.
- 구판 정지 요청부터 새 프로젝트 준비 응답까지 12.052초, healthy와 인증 점검까지 17.411초. 주소·인증·기존 설정 파일은 유지했다. 5개 HTTP 경로, 쓰기 허용 상태와 workspace 및 원문 조회, 단일 writer, 재시작 0건 확인. Chromium 로그인 화면 3.374초 exit 0. 운영에 시험 쓰기는 하지 않았다. 전환 직후 원본과 신규 온라인 백업 전수 비교 차이 0건. 온라인 v0·동결 v0·봉인 v1·가동 v1 암호화 사본 4개 복호화·지문·SQLite 재검사 1.363초 exit 0. 같은 장비 내 분리 보관으로 별도 장비 재해 복구는 미검증이다.
- 최초 검사 시 신규 사용자 쓰기는 관찰되지 않았다. 첫 실사용 저장 시각과 rev는 비공개로 추적한다. [복구 제한](../../../solo/OPERATIONS.md#전환-후-운영-점검)에 따라 쓰기 후 또는 불명확할 때 v0 재가동 금지. Windows Excel·한글 IME는 Owner 운영 피드백 대기이며 #24·#26~28 조건을 유지한다. AGENTS는 정책 변경이 없어 수정하지 않았다.
- 같은 독립 검토자가 사후 백업·복호화 검사 코드와 정제 결과, 문서 변경을 다시 대조했다. 총 2회 검토, 운영 증거 차단 0건. 검토자는 운영 데이터에 접근하지 않았다. 권고대로 새로고침 전 미저장 내용 보관을 안내했다. 문서 검사 0.216초 exit 0, 링크 1,790개와 기존 회귀 82개. 설정 직접 조회 13.122초 exit 0, admin/push, main 비보호, rulesets·적용 규칙 0개, Actions 비활성·실행 0건. 최종 SHA와 재검사 결과는 Issue에 기록한다.
