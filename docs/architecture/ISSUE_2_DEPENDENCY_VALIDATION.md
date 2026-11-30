# Issue #2 — 기술·전이 의존성 검증 결과

- 실행 환경: 2026-12-01 KST, WSL2 Ubuntu 24.04.4 LTS Linux x86_64. [기준 main](https://github.com/planner77/bm_webeditor/tree/5b243a4cbc079207ae1a77f6e716d19b6d0a0c29), [ADR-0001](ADR-0001-technology-and-oss.md), [Work Packet](../exec-plans/active/ISSUE_2.md), [실패·미실행 원장](../ISSUE_2_FAILURE_ANALYSIS.md).
- 범위: 공통 도구 및 후보별 독립 임시 진입점, 후보 다섯 workspaces(공통·문서 2·시트 2)의 공유 lock. 공개 npm Registry와 공식 Node 배포본 사용. 원시 로그·실제 lockfile·SBOM·정제 전 inventory·합성 probe는 비공개 로컬 evidence `I2-20261201-LOCAL`에 보존.
- 판정: 의존성 설치·빌드 호환성 검증 수행. FortuneSheet 보안 판정 FAIL. 라이선스 원문 불일치, 배포 고지 및 권리 승인 BLOCKED. 아래 결과는 후보 점수나 배포 근거로 사용하지 않는다.

## 정확 버전·peer·engines

Node `24.22.3` 공식 Linux x64 archive의 SHA-256을 공식 배포 목록과 대조했고 동봉 npm은 `11.19.1`이다. 직접 의존성 24개 exact version endpoint 모두 HTTP 200이며 tarball URL/SRI가 lockfile 및 받은 tarball과 일치했다. `npm ci`의 strict peer/engine 검증과 `npm ls --all --json`은 기본 6개 그래프에서 모두 exit 0이었다. 필수 설치 누락·lock/manifest identity 불일치 0. 플랫폼 조건부 항목 46개/그래프는 Linux 설치에서는 빠졌으나 tarball 검사에 포함했다. [공식 Node 배포본](https://nodejs.org/dist/v24.22.3/SHASUMS256.txt) · [npm Registry](https://registry.npmjs.org/).

| 구성 | 확인된 exact 및 라이선스 선언 | 주요 peer/엔진 확인 |
| --- | --- | --- |
| 공통 | React/React DOM `19.3.1`, Vite `8.4.0`, plugin-react `6.3.0`, Vitest `5.1.2` MIT. TypeScript `7.0.2`, Playwright Test `1.65.1` Apache-2.0 | React DOM → React `^19.3.1`. Vite와 plugin-react → Node `^20.19.0 \|\| >=22.12.0`, plugin → Vite `^8.0.0`. TS → Node `>=16.20.0`, Vitest → Node 24 및 Vite 8 범위 포함, Playwright → Node `>=20` |
| DOC-A Tiptap | ADR의 6개 패키지 각각 `3.35.1` MIT | React/React DOM 19 범위 포함. 설치된 Tiptap peer의 core/pm은 각각 `3.35.1` |
| DOC-B CKEditor | `ckeditor5@49.1.0`, `@ckeditor/ckeditor5-react@12.0.0`. 배포본 `LICENSE.md`에 GPL-2.0-or-later 또는 상용 조건 명시 | React 19 및 CKEditor `>=49.0.0` 충족. 두 tarball manifest의 `engines` 필드 없음 |
| SHEET-A Univer | presets 및 5개 sheets preset 각각 `1.6.2`, `rxjs@7.8.2` Apache-2.0 | 시트 5개 preset의 React/React DOM 19와 RxJS `>=7.0.0` 충족 |
| SHEET-B FortuneSheet | React 및 core 각각 `1.0.4` MIT 선언 및 exact upstream 원문 확인 | React/React DOM `>=18.2` 충족. core → `uuid@^8.3.2` |

## 명령·결과

| 검사 | 실행 명령 | 결과 |
| --- | --- | --- |
| 최초 lock 생성 | `npm install --package-lock-only --ignore-scripts --strict-peer-deps --engine-strict --no-audit --no-fund` | 기본 6개 exit 0, lockfile v3 |
| 잠금 설치·의존성 그래프 | `npm ci --ignore-scripts --strict-peer-deps --engine-strict --no-audit --no-fund`, `npm ls --all --json` | 기본 6개 각 exit 0 및 lock SHA 불변. 타입 진단 변형 3개도 exit 0 |
| 전이 의존성 및 보안 | `npm sbom --package-lock-only --sbom-format cyclonedx`, tarball SRI/manifest/license/notice 검사, `npm audit --package-lock-only --json --audit-level=low` 및 `--omit=dev` | 기본 6개 SBOM exit 0. 모든 exact tarball 목록 확보. security 및 license 해석은 아래 참조 |
| 빌드 | `vite build` | 공통·4개 독립 및 동일 5개 workspace 진입점 모두 exit 0. Univer 큰 chunk 경고 관측 |
| 타입 검사 | `tsc --project tsconfig.json` | 기본 독립 DOC-A/SHEET-A exit 0, 공통/DOC-B/SHEET-B exit 1 (`TS7016`, 공통 추가 `TS7026`). 기본 workspace 5개 exit 0. 누락된 두 React 타입 패키지를 exact로 명시한 격리 진단 변형 3개 exit 0 |
| 도구 | `vitest run toolchain.test.ts`, `playwright --version` | 각각 exit 0. Vitest 1/1, Playwright `1.65.1` |
| 오프라인 호환 | 연결 상태에서 받은 lock/cache 복사 후 `unshare -Urn npm ci --offline --strict-peer-deps --engine-strict --no-audit --no-fund` 및 각 진입점 `unshare -Urn …/vite build` | 기본 6개 clean install 및 10개 build exit 0, lock SHA 불변. Linux x86_64 네임스페이스에서 기본 lifecycle 설정을 사용했고 workspace의 `protobufjs@7.6.6` postinstall exit 0을 확인했다. npm의 allowScripts 미등록 경고는 로컬 기록에 남겼다. 온라인/오프라인 10개 쌍의 산출물은 바이트 동일했다. Windows 오프라인 반입·브라우저/폰트 세트 검증은 남음 |
| 브라우저 | Playwright CLI `0.1.25`의 `open`, `snapshot`, `console error`, `requests --static`. 정확 Playwright 배포 Chrome for Testing `159.0.8154.6` (headless shell v1255), loopback만 활성화한 WSL 네임스페이스 | 공통·4후보 smoke 각각 exit 0. 요청 13건 모두 loopback, 콘솔 오류 0. CKEditor 편집 영역 포커스 후 GPL Powered by 링크 검출 exit 0 |

타입 진단의 exact `@types/react@19.3.3`, `@types/react-dom@19.3.0`는 기본 workspace에서 이미 Tiptap을 통해 설치됐다. 세 격리 그래프에서 devDependency로만 추가해 검증했고 승인 기준의 변경이나 의존성 우회는 적용하지 않았다.

## 전체 lockfile 인벤토리

| 그래프 | 직접 / 전체 registry 경로 / Linux 설치 / 미설치 optional | lock SHA-256 |
| --- | ---: | --- |
| 공통 | 7 / 90 / 44 / 46 | `e319660d80e6611ba3ea4233555e38a5d6510f2598bdf85d52fd2eab462bbc87` |
| DOC-A | 13 / 147 / 101 / 46 | `0744162ffec1c364bbbc999f9fda947108318b2677d0afe3f1751b34d7ddd218` |
| DOC-B | 9 / 266 / 220 / 46 | `7dfde3353bcea847a144eacfe1e22e45c9f9c9593635640c1e9540d813d30950` |
| SHEET-A | 14 / 220 / 174 / 46 | `f6d8943fef9b82c83deca5f0921cb69896dc1adb35cc4ea110c501238cf98a3e` |
| SHEET-B | 9 / 104 / 58 / 46 | `7ddde4862dc71fa8bcef91e9f33d953318756ab76938b593aa8d711d57837a02` |
| 공유 workspace | 24 / 463 / 417 / 46 | `94f3c08e30a4a0206a794301b9aa8c5edc0366bdaa64f2d66c3fe537dc4154d2` |

Workspace 자체 링크 5개는 registry 경로에서 제외했다. 합집합은 **463개 고유 `name@version`**으로 exact 직접 대상 24개 외의 고유 버전 439개를 포함한다. 정제 전 inventory에는 이름·버전·후보/lock 경로·prod/dev/optional·SRI·upstream·manifest 선언·원문/NOTICE 경로와 해시를 보존했다. 선언 분포는 MIT 297, Apache-2.0 66, ISC 13, BSD-3-Clause 11, MPL-2.0 12, 0BSD 1, CKEditor `SEE LICENSE IN LICENSE.md` 62, legacy MIT 배열 1이다. NOTICE 이름 계열 파일이 들어 있는 tarball은 25개였다. 최초 검사기의 `@types/*` 15개 경로 오검출은 원장에 남겼으며 tarball root 처리 수정 후 identity/SRI 구조 차이는 0이다.

### 예외 및 의무

- CKEditor 62개 tarball의 `LICENSE.md`에서 GPL 2 이상 또는 상용 조건을 확인했다. Umbrella tarball에 `COPYING.GPL`이 있고 개별 원문에는 제3자 고지가 포함된다. GPL 경로의 기술적 동작과 제품을 결합·제공할 자격은 별도 판정한다. 실제 제공물의 GPL 버전 선택·대응 소스 및 제3자 고지 범위는 권한자 확인 전 BLOCKED. [CKEditor 라이선스](https://ckeditor.com/docs/ckeditor5/latest/getting-started/licensing/license-and-legal.html) · [GPL과 Apache 호환성](https://www.apache.org/licenses/GPL-compatibility.html).
- FortuneSheet core/React는 tarball에 standalone LICENSE가 빠져 exact npm gitHead의 MIT 원문을 확인했다. `blurhash@2.0.5`, `franc-min@6.2.0`, `@univerjs/protocol@1.6.2`도 해당 버전 upstream 원문 확인. `ot-json1@1.0.2`와 `unicount@1.1.0`는 integrity 확인한 타르볼 README에 ISC 고지와 전문이 있다. `jstat@1.9.6`은 legacy MIT 배열이며 동봉 `LICENSE`와 일치한다. 원문이 빠진 배포 경로에는 제공 전 원문과 저작권 고지를 모아야 한다. [FortuneSheet exact 원문](https://github.com/ruilisi/fortune-sheet/blob/94346608877db4747406707a177c4b8f3bacdbf9/LICENSE) · [BlurHash 2.0.5 원문](https://github.com/woltapp/blurhash/blob/cb151cab5b7d9cd3eef624e12e30381c6d292f0d/License.md) · [franc 원문](https://github.com/wooorm/franc/blob/3f9f0b51a96c5df32a407dad865a3011ac0fa2d1/license) · [Univer v1.6.2 원문](https://github.com/dream-num/univer/blob/v1.6.2/LICENSE).
- Rolldown 선택 바이너리 15개는 자체 tarball에 별도 원문이 없어 동일 `v1.3.4` upstream MIT와 부모 tarball의 `LICENSE` 및 `THIRD-PARTY-LICENSE`를 확인했다. Lightning CSS 12개는 MPL-2.0으로, 도구/선택 바이너리를 반입·제공할 때 적용되는 파일 단위 의무와 소스/고지 경계를 확인해야 한다. 이 기록은 npm lock 전체를 조사한 결과이며 네이티브 바이너리 내부 구성의 별도 SBOM이나 배포 NOTICE 확정은 남았다. [Rolldown v1.3.4](https://github.com/rolldown/rolldown/blob/v1.3.4/LICENSE) · [MPL 2.0 원문](https://www.mozilla.org/en-US/MPL/2.0/).
- `ot-text-unicode@4.0.0`: 같은 tarball `package.json`은 ISC, README는 MIT를 명시한다. npm gitHead에서 원문을 가져오지 못했다. 적용 라이선스 및 고지에 대해 upstream 확인 전 **미확정**이다. `react-remove-scroll-bar@2.3.8`: manifest와 README는 MIT이며 upstream 기본 브랜치에는 원문이 있다. exact tarball의 원문 부재와 npm gitHead 조회 실패로 해당 릴리스 저작권 고지 증거는 **미확정**이다. 둘 다 SHEET-A와 공유 lock에 포함된다. [ot-text-unicode 배포본](https://registry.npmjs.org/ot-text-unicode/-/ot-text-unicode-4.0.0.tgz) · [react-remove-scroll-bar 배포본](https://registry.npmjs.org/react-remove-scroll-bar/-/react-remove-scroll-bar-2.3.8.tgz) · [upstream MIT 원문](https://github.com/theKashey/react-remove-scroll-bar/blob/master/LICENSE).

### 폐쇄망 가져오기

검증된 Linux lock/cache로 clean install, build 및 최소 runtime을 실행했다. 실제 사용 환경에서는 별도 승인으로 registry snapshot과 대상 OS/arch의 tarball·native binary, 브라우저·폰트·locale·worker, 라이선스·SBOM·NOTICE를 확정하고 반입해야 한다. 취약점 DB 갱신 경로와 Windows clean install/build/runtime의 egress 0 검증을 기록한다.

### 보안 판정

- 공통·DOC-A·DOC-B·SHEET-A의 전체/production npm audit는 각각 exit 0, 검출 0이었다. SHEET-B 및 공유 workspace는 각 exit 1, moderate 항목 3개였다. 직접 권고는 `uuid@8.3.2` 1건이고 FortuneSheet core/React 2개는 npm이 계산한 전이 영향이다. SHEET-B의 타입 진단 변형에서도 동일했다. [CVE-2026-41907 / GHSA-w5hq-g745-h8pq](https://github.com/advisories/GHSA-w5hq-g745-h8pq).
- core manifest의 `^8.3.2` 범위는 이 권고의 수정 릴리스를 허용하지 않는다. 실제 core 배포 ESM 및 CJS에서 확인된 사용은 `uuid.v4`였다. 이 관찰의 범위는 해당 파일이며 advisory 해결 증거로 처리하지 않는다. 당시 FortuneSheet React의 npm latest는 `1.0.4`였고 npm audit의 `fixAvailable`은 false였다. 승인된 수정 릴리스가 나오면 지원되는 버전으로 다시 해결·검증한다. 현 lock의 채택과 사용 승인은 보류한다.
- Tiptap Pro, CKEditor premium npm 패키지, Univer Pro scope는 lock에서 관측되지 않았다. CKEditor umbrella 설치에는 CKBox/CKFinder 연결용 모듈이 들어 있으나 probe는 GPL key로 `Essentials`·`Paragraph`만 초기화했다. 상용 연결 기능의 사용·제공은 승인 범위에 없다. [CKEditor 공식 라이선스](https://ckeditor.com/docs/ckeditor5/latest/getting-started/licensing/license-and-legal.html).

## 증거 지문 및 잔여

- Node 배포본 SHA-256 `4f2b175a6d53a5c617a80dba2676238a0688cef28c6da4eba35c7d844e66fcfb`, registry metadata `30f0078d0fcbf4c967b2098239345c476bb3065e39456a1b67458af810a92b5b`, 전체 inventory `9a7ef1af4b487bf1cbca8de4cc41c181c4a8ddcfc1ab819844840889c0ea39f6`, 합성 fixture 묶음 `cb4ec66e484552d11e1d101ff44f781c64c16eb3dad7c77c5fcb36d3346fb911`, SBOM 묶음 `985969b21cb8def21cf958be33b7d828e88b48543dba4d18f45c65dcb2ef0475`.
- 타입 진단 lock SHA-256은 공통 `6056f3e735e93f394bab22835b8065557a18093ab88dd827e51106e2aae82601`, DOC-B `0435aa4d2765f0e3e6d9b0a6d7722f0f70b064dea222765cac205e24ab9d9695`, SHEET-B `6d4ea2046ddcaf43c023fa0d4411de18b9d127e5f97a5fc30bada137412fec5c`다.
- 회사의 공개·MIT 부여 권한, CKEditor 결합/제공 범위 및 소스/고지 의무 확인, 배포 대상의 최종 NOTICE 및 closed-network 반입 목록, FortuneSheet secure lock이 남아 있다. 실제 Windows Excel 양방향/한글 IME/제품 성능·복원 검증은 [CRITERIA](../benchmark/CRITERIA.md)의 후속 범위다. #2의 필수 gate 및 Owner 수용 전 #3/#4 착수 보류.

## 2026-12-01 KST 차단 해소 재검증

기준 main `9d1ed130b6f1a57f6cd5dc9210f8ce223b2243cc`. 기존 WSL2/Node/npm, exact tarball 및 lock을 사용했다. 변경 가능한 Registry 상태와 upstream 요청을 재조회했다. 비공개 근거 `I2-20261201-UNBLOCK`.

| 항목 | 새로 확인한 결과 | 해소 조건 |
| --- | --- | --- |
| I2-P02 FortuneSheet 보안 | React/core 공식 npm 최신판은 모두 `1.0.4`. 공식 기본 브랜치 core manifest도 `uuid@^8.3.2`. Registry에서 이 범위에 맞는 버전은 `8.3.2` 1개. `npm explain uuid --json` exit 0으로 production 경로 확인. 기존 lock SHA를 대조한 뒤 `npm audit --package-lock-only --json --audit-level=low` 전체·`--omit=dev` 각 exit 1, 직접 권고 1건과 전이 영향 2개, 수정 없음 | 지원되는 upstream 버전에서 패치된 uuid를 해결하고 strict peer/engines, 새 lock의 audit와 전체 라이선스, 빌드·최소 브라우저 실행 재검증. 현재 FAIL. [공식 최신 릴리스](https://github.com/ruilisi/fortune-sheet/releases/tag/v1.0.4) · [권고](https://github.com/advisories/GHSA-w5hq-g745-h8pq) |
| I2-P02 `ot-text-unicode@4.0.0` | npm manifest가 가리키는 `ottypes/text`에서 기존 조회가 실패했다. 실제 `ottypes/text-unicode`의 v4.0.0 태그가 npm gitHead `bdcfc545c1a2eda48fe5968ae2ce80cf743b9c08`를 가리킨다. 그 태그의 manifest와 README는 tarball과 각각 바이트 일치했다. manifest ISC와 README MIT가 같은 릴리스에 공존하며 README의 고지 보존 문구도 불완전하다. exact grant 질의에는 확인 시점 답변 0건 | 해당 릴리스에 적용되는 조건과 전체 고지를 권리자 또는 권한 있는 upstream에서 명시해 확인. provenance 확인 완료, 라이선스 BLOCKED. [exact 태그](https://github.com/ottypes/text-unicode/tree/v4.0.0) · [기존 공개 질의](https://github.com/ottypes/text-unicode/issues/11) |
| I2-P02 `react-remove-scroll-bar@2.3.8` | npm SRI 검산 후 `2.3.7`과 `2.3.8`의 두 tarball 파일 각 27개를 비교했다. manifest의 버전과 `react-style-singleton` 의존성 범위만 다르고, 배포 코드와 README 바이트는 같았다. upstream에서 2.3.7 소스와 README에 이어 MIT 전문을 추가한 PR은 저장소 maintainer가 병합했다. exact 2.3.8 gitHead는 HTTP 422, exact 태그 및 원문은 미확보. 기존 두 exact 질의 응답 0건 | 코드 동일성 및 upstream 전문은 근거에 추가한다. 해당 2.3.8 배포본에 적용되는 저작권·권한 고지는 권리자 또는 권한 있는 upstream 답변을 확보하기까지 BLOCKED. [upstream 고지 추가 PR](https://github.com/theKashey/react-remove-scroll-bar/pull/76) · [exact 질의 #96](https://github.com/theKashey/react-remove-scroll-bar/issues/96) · [exact 질의 #98](https://github.com/theKashey/react-remove-scroll-bar/issues/98) |

현재 상위 버전 범위는 `ot-json1@1.0.2 → ot-text-unicode@4`, `react-remove-scroll@2.7.2 → react-remove-scroll-bar@^2.3.7`이다. 전자는 동일 4.x만 공개되어 있고 후자의 `2.3.7` 배포본에도 LICENSE 전문이 없다. 기본 D1 직접 버전과 기존 lock은 유지한다. 재검증 Registry 증거 SHA-256 `1c1ae7bbf5ef748606be61eff1322f3bef46856ce92f1db2f80f633caa6779fa`, SHEET-B 전체 및 production audit 두 JSON SHA-256 `3dca3b7c02ef498d3133cd712b7c9b3627a872ff351b3f563d85ccbf5b7c541f`.

## 2026-12-01 KST D8~D10 범위 조정 (새 기술 검증 아님)

[D8~D10 Owner 결정](https://github.com/planner77/bm_webeditor/issues/2#issuecomment-7293538266). 원본 검증 및 463개 tarball/공유 lock의 보안 FAIL·라이선스 BLOCKED 이력 그대로 유지. [#26](https://github.com/planner77/bm_webeditor/issues/26) FortuneSheet 보안, [#27](https://github.com/planner77/bm_webeditor/issues/27) Univer 라이선스, [#28](https://github.com/planner77/bm_webeditor/issues/28) CKEditor GPL 실제 제공 경계. 최초 허용 scope는 기존 격리 공통/DOC-A 근거에 기반하며 제품용 신규 root lock은 아직 없음. #3에서 실제 lock/라이선스·NOTICE/SBOM/보안/오프라인/최소 실행을 검증한다. DOC-B/SHEET-A/SHEET-B는 해당 편입 gate 전까지 정상 실행/평가/제공 금지. 새 npm/Windows/브라우저 제품 검사 미수행. D8은 자체 코드 권리자 진술 확인, D9는 제공 범위 결정이지 실제 GPL 제공물 검증 PASS가 아니다.
