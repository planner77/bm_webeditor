# #3·#4 Foundation 검증

[#3 Work Packet](../exec-plans/active/ISSUE_3.md) · [#4 Primary Work Packet](../exec-plans/active/ISSUE_4.md) · [ADR-0001](ADR-0001-technology-and-oss.md) · [공통 회귀 Index](../REGRESSION_INDEX.md).

## 실행 명령

```sh
npm ci --strict-peer-deps --engine-strict
npm ls --all
npm audit --json --audit-level=low
npm audit --omit=dev --json --audit-level=low
npm sbom --sbom-format cyclonedx
npm sbom --omit=dev --sbom-format cyclonedx
node scripts/inspect-foundation-licenses.mjs
npm run lint
npm run typecheck
npm run test:unit
npm run test:contracts
npm run test:fixtures
npm run fixtures:validate
npm run build:hub
npm run build:doc-a
npm run verify:admission
```

연결 환경에서 확보한 cache와 브라우저를 가져온 후, clean clone에서 아래 순서로 폐쇄망과 브라우저를 재현한다. 외부 인터페이스나 default route가 없는 실제 Linux network namespace에서 실행한다. Chrome NetLog를 통계로만 수록하며 테스트 artifact는 ignored 경로에 둔다.

```sh
unshare -Urn bash -ec '
  ip link set lo up
  ip -brief addr
  test "$(ip route show default | wc -l)" = 0
  npm ci --offline --strict-peer-deps --engine-strict --no-audit
  npm run build:hub
  npm run build:doc-a
  npm run verify:admission
  npm run test:e2e
  node scripts/check-runtime-netlog.mjs output/playwright/net-preview.json 4173
  BM_E2E_DEV=1 npm run test:e2e
  node scripts/check-runtime-netlog.mjs output/playwright/net-dev.json 5173
'
```

브라우저 반입 시 `PLAYWRIGHT_BROWSERS_PATH`에 검증된 Chromium cache의 절대 경로를 지정한다. 공통 글꼴은 OS에 설치된 시스템 글꼴을 사용한다. 토큰을 앱 빌드에 주입하지 않도록 Vite의 환경 파일 로딩과 사용자 변수 expose를 껐다.

## UI와 적용 범위

문서/시트/통합/결과는 상단 탐색, 후보는 문서·시트 좌측 선택, 실행 상태와 조작은 본문에 두는 Issue #3의 목업을 구현했다. 모바일에서는 후보 선택과 본문을 세로로 쌓는다. 색은 밝은 배경·짙은 본문·청록 focus와 행동을 사용하며 한글과 베트남어는 시스템 글꼴로 표시한다.

| UX | Foundation 확인 |
| --- | --- |
| UX-01 | 표시명과 진단 영역 내부 ID |
| UX-02 | 기본 36 CSS px 및 coarse 44 CSS px 토큰 |
| UX-03 | 페이지/영역 heading의 의미 구조 |
| UX-04 | 편집 작업 면적과 모바일 세로 배치 |
| UX-05~06 | Tab/focus/Escape, 합성 조합 입력, 확인 후 초기화, 초안과 저장 실패 원본 보존 |
| UX-07 | 390/768/1024/1440/1920 CSS px의 줄바꿈, 전역 넘침 및 긴 한·영·베트남어 |
| UX-08~09 | 차단·미지원·빈·오류·읽기 전용 상태, 편집영역의 기본 컨텍스트 메뉴 보존 |
| 후속 | 실제 표·heading outline·편집 명령·피드백, 실제 Windows IME와 Excel, 후보 기능 및 성능 실측 |

## 2026-12-01 KST 최종 로컬 실행

- 기준 원격 main `27d566175c199b8e7eb5522d7caefee056682deb`. 실행 source `8ca7e2486ce6dca30d576ddec8e85faeb00fba23` clean clone. 원격 반영과 Owner 수용은 Issue에 영수증을 연결한다. 검증 결과를 추가한 커밋은 문서만 변경한다.
- Ubuntu 24.04/WSL2 Linux 6.6.87.2 x86_64, Intel Core Ultra 7 255H, 16 logical CPUs, 15,694 MiB, C.UTF-8, system font DejaVu Sans, Node 24.22.3, npm 11.19.1, Python 3.12.3, Git 2.43.0, gh 2.45.0. Playwright 1.65.1 Chrome for Testing headless shell 159.0.8154.6/r1255. 브라우저 실행 파일 SHA-256 `24eb0a14de64ab0c9c2e283a5512ca817db64af8fd853cdb4d818f19a8e23b9b`. 실제 Windows/Excel/OS IME 환경 정보는 미수집이다.
- lock SHA-256 `6b1207df450882820eb066137bc3175f34bd27795ad0700f3a7d4ab50af32d0e`. fixture manifest byte SHA-256 `45f568eb519a222444547a553b0fbcaa790631db850fdd6ba29789e7c2de0857`, canonical SHA-256 `a9daeb762b6bbc2537114b032555df1e5e459aa00c295c17f373d22a1f07377c`; criteria v1/rev1 SHA-256 `fe4f838fe83736857d8a90ec1b0e8d57a7d24e7930873526b87aad8d2d92b6b9`. notice SHA-256 `500868fb7c8ee24b46442ada58b159e9d6a55d346a2a6ec7df4bc1838b8b4c57`.
- 증거 묶음 `FOUNDATION-20261201-8CA7E24`은 비공개 로컬에 보존한다. build 파일 해시 목록 SHA-256 `1e37cb00723ea9652c24c648fb2656795bb706df756421ade151ea9a532951c4`, screenshot 28개 목록 SHA-256 `bbd2b4d9541c35e6040202fd6f742dfa6b2943d2846a2fc938dddc9be028c537`. desktop Hub와 mobile DOC-A를 직접 확인했다. 원시 로그·screenshot은 공개 repo에 포함하지 않는다.
- LOCAL_ONLY/SINGLE, agent 위임 0. 검증 명령 15개 격리 + 7개 연결을 실행했다. 격리 명령 합계는 shell 초 단위 관측 약 25초이며 실제 active effort와 token 사용량은 UNKNOWN. 최초 clone부터 최종 로컬 검사까지 약 40분이다.

### #3 AC 검증 매핑

| 검사 | 상태 | 확인한 증거 |
| --- | --- | --- |
| I3-V01 | PASS | 두 clean clone의 exact `npm ci`와 `npm ls --all`, strict TypeScript, 5 workspaces 및 Linux registry package 89개; lock 불변 |
| I3-V02 | PASS | source/manifest/lock/설치/production 모듈 그래프, 상용·미편입 모듈/조작 loader 음성 10/10. Hub에서 Tiptap chunk 0, 차단 후보 package/import/chunk 0 |
| I3-V03 | PASS | 연결 전체·prod audit 각 exit 0, 권고 각 0. 전체 135 exact tarball identity/SRI/라이선스/고지, Linux 선택 미설치 46 포함. unresolved 0, SBOM 전체 94 / prod 50 components(로컬 workspace 포함) |
| I3-V04 | PASS | 격리 clean `npm ci --offline`, build:hub/build:doc-a, 독립 dev/preview 실제 Chromium. lo만 활성화, IPv4/IPv6 default route 없음 |
| I3-V05 | PASS | 문서/시트/통합/결과, 4개 후보·4개 쌍, 고정 gate 링크, 조작 query 거부와 차단 후보 loader 호출 0 |
| I3-V06 | PASS | 실제 Tiptap 편집, 후보·탭/모드/시나리오 경계, 10회 dispose/remount, 손상/다른 엔진 snapshot·quota·reset·load 오류, 합성 page cache 복귀 및 stale update 검사 |
| I3-V07 | PASS | Linux Chromium의 viewport 5개, coarse/keyboard/focus/Escape/기본 메뉴와 합성 한글 조합; Windows OS IME는 NOT TESTED |
| I3-V08 | PASS | cold/warm 앱 관측 74/586건, 전체 NetLog production/dev URL 159/1143건에 앱 외부 목적지 0; Chromium 자체 IPv6 도달성 socket 5/7건은 route 부재로 전송 전 차단, UDP payload 0 |
| I3-V09 | PASS | 명령 재현, ignore 경계, THIRD_PARTY_NOTICES 동봉, 상대 링크 193개 중 누락 0 및 원장 연결. Owner FINAL 별도 |

CycloneDX SHA-256은 전체 `33aa687d1727c04ba1f9f85272dbc2a0f5133325a90af2701d446bdff3786add`, production `43a59a282a1e6d7565a94609c5b20de41ddbca6e91165211974c7bf37dc09f45`다. audit JSON 두 범위의 SHA-256은 `4fca47154159025b2e1e49523e784269499e22d4f6dd504f796e8974220be90c`다.

라이선스 inventory SHA-256 `56acd13e582a3d5d988828a9349e5198ec04199c6e6c044cfe4c209cdde5e344`. runtime registry 45개는 MIT다. Rolldown 바이너리들의 동일 release 고지를 부모 tarball과 #2 provenance에 연결한다. Lightning CSS의 MPL-2.0 항목 12개는 개발 도구 범위다. Darwin 전용 fsevents lifecycle은 Linux 설치에서 제외됐으며 Linux 대상 실행 스크립트는 관측되지 않았다. 실제 개발 도구·브라우저의 별도 반입/제공 시 해당 플랫폼 고지와 적용 범위를 확인한다. [#2 증거](ISSUE_2_DEPENDENCY_VALIDATION.md).

브라우저 probe는 NetLog에서 로컬 TCP connector 및 실패 코드, UDP payload 부재로 귀속을 확인했다. [Chromium resolver 소스](https://chromium.googlesource.com/chromium/src/+/HEAD/net/dns/host_resolver_manager.cc).

### #4 AC 검증 매핑

| 검사 | 상태 | 확인한 증거 |
| --- | --- | --- |
| I4-V01 | PASS | strict typecheck, 표·fixture·snapshot·결과의 양성 및 잘못된 버전/타입/path/NaN/depth/cycle/128 MiB 음성 |
| I4-V02 | PASS | F01 25개 위치 및 F02 non-overlap anchor/span/covered/누락 검증, F10 최대 10,000×30 |
| I4-V03 | PASS | 12/12 case·R→expected 추적, 두 번 재생성한 F10 4규모 및 XLSX 2개/6시트, raw HTML/TSV·PNG CRC와 독립 oracle |
| I4-V04 | PASS | 날짜 1900/1904/UNKNOWN, 선행 0·긴 ID·blank/empty, Unicode, 허용 내부 수식, inert 음성 HTML, tolerance/loss 및 stale revision |
| I4-V05 | PASS | 합성 6 Adapter와 4 후보/4 조합 및 2 모드, lifecycle·UNSUPPORTED·차단 및 native cross-load 거부 |
| I4-V06 | PASS | W01~W10 100점, 51그룹·220단위·고정 분모, 정성 anchor와 S/U/coverage·mandatory gate 음성 및 손계산 |
| I4-V07 | PASS | 증거 layer, scope fingerprint, append-only 및 artifact·raw/secret 음성, 합성 결과와 실제 Excel 구분 |
| I4-V08 | PASS | 같은 clean checkout의 contract 31개, fixture 11개, #3 소비자와 동시 검증 및 문서·원장; Owner FINAL 별도 |

실제 Windows Excel 개방·양방향 clipboard·OS IME, 네 후보의 제품 기능·성능 및 평가/선정은 **NOT TESTED**. DOC-B #28, SHEET-A #27, SHEET-B #26의 실제 엔진 실행은 **BLOCKED**, #26의 기존 보안은 **FAIL**이다. Docker/이미지·GHCR·운영 배포는 이번 Issue의 실행 범위 밖이다.

## 2026-12-01 Owner FINAL 및 종료 확인 기준

[#3 Owner FINAL](https://github.com/planner77/bm_webeditor/issues/3#issuecomment-7298570062), [#4 Owner FINAL](https://github.com/planner77/bm_webeditor/issues/4#issuecomment-7298570696). 기존 `8ca7e2486ce6dca30d576ddec8e85faeb00fba23` 실행 증거와 `b6013549caf10447353dc61975e0d9eebedd729d` 원격 상태(문서 6개만 추가)를 수용했다. 원격 기준 파일의 51그룹/220 unique unit/100점/3개 domain 분모 및 F01~F12 12 case를 재검산했다. 이번은 문서·원격 정합성 검사로 기존 실행을 반복하지 않았다. 제품 source·lockfile·fixture·criteria.json 및 실패 원장은 변경하지 않는다. #26 FAIL·실행 BLOCKED, #27/#28 BLOCKED/OPEN, Windows Excel/OS IME/제품 평가·성능 NOT TESTED 및 게시·배포 미승인 유지. 최종 commit과 수동 종료 receipt는 각 Issue 원본에 기록한다.
