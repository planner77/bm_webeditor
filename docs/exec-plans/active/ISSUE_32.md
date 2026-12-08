# Issue #32 — 제품 버전 및 실제 빌드 정보 표시

[Issue #32](https://github.com/planner77/bm_webeditor/issues/32) · [AGENTS](../../../AGENTS.md) · [DESIGN](../../../DESIGN.md) · [#23 게시 영수증](ISSUE_23.md) · [설계](../../architecture/BUILD_IDENTITY.md) · [실패 원장](../../ISSUE_32_FAILURE_ANALYSIS.md)

## 1. PLAN / REUSE_REVIEW (2026-12-08)

- base main: 9b8cff705bdf1998c8ebfdd654f3f07eda6f7da0. #3/#6/#7/#8/#12/#13/#17/#20/#22 CLOSED; #23 부분 게시, #24 실환경 NOT TESTED. #26~#28 OPEN/BLOCKED 유지(보안 FAIL 포함). #32 AC01~06 원문 불변, 모두 미체크. 실제 UI 및 제공물 검증 미실행.
- Owner의 최신 요청은 #32 분석·설계·구현·검증, 승인된 범위 정식 GHCR 게시와 latest 연결 및 정리, Codex 인계다. 신규 SemVer 정책/번호는 별도 지정하지 않았다. 기존 제품 버전 0.1.0 유지 + immutable sha-<exact SHA> + latest를 사용 가능한 기본안으로 한다. 명시 승인 없는 새 SemVer tag 및 기존 immutable tag 덮어쓰기 금지. 운영 환경 배포는 미승인. #23 전체 AC/편입 Gate 변경 금지.
- workflow_mode=CHATGPT_HANDOFF / execution_mode=SINGLE. Agent 위임 0. 실제 모델 GPT-6.2, effort/토큰 UNKNOWN(계측 미제공). 위험 HIGH(공통 UI·build·배포·메타데이터 무결성); Codex는 필요한 독립 read-only 검토 확보, 불가하면 해당 gate BLOCKED. 단일 writer, #28 Docker context 작업과 직렬화. 평가 anchor/분모·fixture·NATIVE/EXTENDED 및 후보 480분 한도 불변. 공통 #32 effort는 별도 기록.
- 실제 설정: actor planner77, repo push/admin true, main protected=false, active rulesets [] 및 Actions runs=0. 관리자 protection 세부 403, actions/permissions 연결 도구 미지원. 기존 Owner Actions 비활성 확인 및 [#23의 기록](https://github.com/planner77/bm_webeditor/issues/23#issuecomment-7392603138)을 근거로 handoff만 생성. Codex는 관리자 조회 또는 Owner 확인으로 현재 정책을 재확인하고 설정 불일치/불명확 시 main/publish 중단.
- REUSE_DECISION: packages/ui/src/index.tsx Workspace 및 FeedbackWorkspace(모든 Hub·DOC-A 경로), styles.css control/frame/topbar token, vite.foundation.mjs 기존 writeBundle, scripts/local-feedback/context.mjs verifiedBuild/previewBuild/artifactHash, existing feedback getBuild/resolveTarget, Dockerfile 및 scripts/container-preview.mjs/container-smoke.mjs, #23 digest/Compose 계약, 기존 registry/cases/test/egress/admission/docs checker 재사용. 새 런타임 의존성·별도 상태 저장·telemetry 금지. schema pure helper만 분리(서버·검증에서 재사용); 본 handoff에서 앱 연결 미수행.
- TEST_LIFECYCLE_REVIEW: 기존 metadata/feedback·admission·NATIVE/EXTENDED·UX·offline·Compose·container smoke 회귀 삭제/skip 금지. 아래 새 검사 중 기존 coverage 재사용 후 부족분만 작성. registry.mjs issueVerification[32]/failureRegression, cases.json, docs checker의 현행 구조에 실제 경로와 AC 매핑. #23 최종 검증에는 #32 exact source 반영. QUICK은 작업 중, FULL --no-reuse EXACT는 최종 필수.

## 2. 상세 설계와 파일 소유권

[BUILD_IDENTITY.md](../../architecture/BUILD_IDENTITY.md)에서 계약·목업·보안·빌드·릴리스 설계를 관리한다. 현재 handoff는 [순수 메타데이터 검증기](../../../scripts/build-info.mjs)와 [Vitest 검사 초안](../../../tests/unit/build-info/metadata.test.mjs)을 포함한다. UI, Vite, Docker, runtime wiring, registry 변경은 Codex 소유이며 DRAFT_NOT_VERIFIED 상태다. 아래 파일은 실제 코드 분석 후 변경 범위를 확정한다.

| 소유 영역 | 예상 변경/재사용 |
| --- | --- |
| 공통 계약 | scripts/build-info.mjs, scripts/local-feedback/context.mjs 및 기존 build marker 검증 |
| 빌드·서버 | vite.foundation.mjs, scripts/container-preview.mjs, Dockerfile, scripts/container-smoke.mjs |
| UI | packages/ui/src/index.tsx, styles.css, 필요 최소 typed component/hook; Hub/DOC-A 소비자 |
| 검증 | tests/unit/build-info/metadata.test.mjs, 기존 feedback/unit/E2E/egress/admission, registry.mjs/cases.json, docs checker |
| 기록 | README/DESIGN, 이 Packet/원장/REGRESSION_INDEX/PLAN, #23 영수증, .env.example(실제 digest 확인 후) |

## 3. 검증 행렬 (원래 AC 보존)

| ID | AC | 수행 및 기대 결과 | 인계 당시 |
| --- | --- | --- | --- |
| I32-V01 | AC02/03 | SemVer, exact SHA, schema, app/engine, UNKNOWN, stale mismatch 양·음성; 제품 version과 engine 구분 | 순수 helper 제한 검사 6/6; 실제 Vitest NOT TESTED |
| I32-V02 | AC03 | clean checkout/dirty dev, archive commit 검증, root version 및 app/lock/OCI 값 일치; 동일 버전 두 SHA 구분, invalid args fail | NOT TESTED |
| I32-V03 | AC02/03/05 | 두 앱 build-info/asset hash/feedback marker 일치, stale/missing/invalid/extra fields·hash 변조, production fail closed, dev UNKNOWN | NOT TESTED |
| I32-V04 | AC01/02 | 모든 Hub 일반/invalid/blocked shell, DOC-A NATIVE/EXTENDED/loading/error; 표시·엔진 N/A 또는 실제 값; 읽기/발표/내보내기 본문 비간섭 | NOT TESTED |
| I32-V05 | AC04 | Chromium dev/preview 390/768/1024/1440/1920, fine/coarse pointer 36/44px, contrast, long SHA/KO/EN/VI, overflow·정렬·간격, keyboard/Escape/focus; 변경 전후 합성 스크린샷 | NOT TESTED |
| I32-V06 | AC04/05 | 기존 draft/undo/selection/clipboard/native menu/feedback payload build/engine·IME synthetic non-interference; 실제 OS IME는 #24 | NOT TESTED |
| I32-V07 | AC03/05 | same-origin/no-store GET, wrong method/origin/path, no credentials, no state mutation; egress 0, blocked engine/lock/bundle 검사 | NOT TESTED |
| I32-V08 | AC03/05 | linux/amd64 exact Git archive Docker build/run; OCI revision/version, artifact/display/feedback 일치, non-root/read-only/SQLite restart 및 offline; 부적합 이미지/metadata release 거부 | NOT TESTED |
| I32-V09 | AC05/06 | pinned Node/npm strict clean install, 기존 audit all/prod/SBOM/NOTICE/egress 및 FULL --no-reuse EXACT/ELIGIBLE; 독립 read-only review | NOT TESTED |
| I32-V10 | AC03/05/06 | 기존 인증·권한·설정 재확인, main 일반 FF, immutable SHA tag→registry digest pull+smoke→동일 digest latest→재조회; 이전 digest/롤백 보존 | NOT PUBLISHED |
| I32-V11 | AC06 | README/DESIGN/배포/PLAN/원장/회귀/registry/AC 증거 정합성; 실제 .env 보존, .env.example 승인 digest 갱신, source와 docs receipt 분리 | DRAFT |
| I32-V12 | AC06 | 이슈 소유 임시 worktree/폴더만 안전 정리, raw 실패·검증 영수증/rollback·사용자 자료 보존; Owner FINAL/명시 수동 종료 | NOT TESTED / OPEN |

## 4. 현재 실행 영수증 및 인계

- 임시 Linux 환경 Node 22.16.0 / npm 10.9.2 (project pinned 24.22.3/11.19.1 불일치). git ls-remote https://github.com/planner77/bm_webeditor.git HEAD exit 128, DNS 실패. Docker/gh CLI 없음. 로컬 repo 전체·npm 설치·실제 Vite/Chromium/Docker/GHCR 미수행.
- scripts/build-info.mjs 및 tests/unit/build-info/metadata.test.mjs의 node --check 각각 exit 0. Vitest 의존성이 없으므로 같은 테스트 본문의 import 한 줄만 node:test로 치환한 임시 복사본에서 node --test 실행: 6/6 pass, exit 0. 실제 프로젝트 Vitest, registry, 앱 기능/전체 AC의 PASS가 아니다. 코드 blob 기대 ae7e951ccf5bc27e73f133d6b821364f4dfeb44b, Vitest 초안 blob 기대 391069cf67f6e65b8b11b7a8b06eed8656175ba6; 로컬 SHA256 e1d8a69f6764c56821e048d1295bbd3b6a8ed33a5a0e4e8728d171d684182f74 / 7d010dfde519930d71b891cee666f475db7ab864a670291d325885c49571ae0e.
- 실행 횟수: 구문 검사 2회, 변환 standalone 검사 1회(6 cases, TAP duration 92.444858ms); 실제 runner/빌드 0회. 비용/token UNKNOWN, raw 결과는 임시 합성 자료. 문서 링크와 정확한 remote blob은 인계 시 별도 확인. 본 Packet은 DRAFT_NOT_VERIFIED. 제품 UI 동작·통합·main·GHCR·운영 배포·Owner FINAL/종료 없음.
- Codex: fetch latest main/handoff exact, compare ancestry/status, 보존된 dirty/worktree 충돌 및 #28 writer 확인 → 설계/코드 검토·기존 테스트 재사용 → 구현·registry mapping → QUICK → pinned env FULL --no-reuse --issue 32 --base <actual-base> 및 별도 Docker/manual gates → 증거·문서 sync → main 일반 fast-forward → 승인된 이미지 동일 digest release → receipt 및 .env.example sync → 정리 → Owner FINAL 요청 및 수동 종료. 명시적인 최종 수용 전 자동 종료 금지. #24 실제 OS IME/Excel NOT TESTED 보존. AUTH_POLICY=EXISTING_ONLY; 새 자격증명·PR/Actions/운영 배포 금지.

## 5. 로컬 인수 및 구현

- 원격 `main`은 인계 base와 동일하고 handoff는 그대로 한 커밋 앞섰다. 원래 경로는 Git 체크아웃이 아니어서 별도 clean clone과 이슈 전용 브랜치를 사용했다. 원래 `.env`를 사용하거나 수정하지 않았다. 수신 환경의 Node/npm을 24.22.3/11.19.1로 맞춘 뒤 strict install exit 0.
- planner77/admin·push, classic protection 없음(API 404), effective/active rulesets 없음, Actions permissions enabled=false 및 기존 Run 0. 기존 인증만 사용. #28의 독립 앱 파일을 가져오거나 수정하지 않았으며 기본 Dockerfile에 허용 입력 목록을 적용했다. #28의 V07 원래 실패와 독립 게이트는 해당 원장에 남는다.
- 공통 Workspace와 피드백의 기존 요청 경계 및 자산 검증을 재사용했다. 네트워크·DB·후보 의존성을 추가하지 않았으며 dev/preview의 임의 경로·낡은 응답을 테스트한다. 포커스/닫기 동작은 기본 auto popover와 36/44px 토큰을 사용한다. 변경 전 Chromium 화면은 합성 Hub/NATIVE/EXTENDED × 5개 폭으로 캡처했다.
- Manager 단일 writer와 V09 독립 read-only 기술 검토 1회로 역할을 분리했다. 실제 모델 세부 ID/effort 및 토큰 계측은 UNKNOWN. 기존 테스트를 보존하고 Vitest/Playwright discovery, registry 및 docs integrity에 #32 신규 케이스를 연결했다. Runner의 exact 자동 검사와 별도 Docker·수동 게시 gate를 구분한다.

독립 검토에서 확인한 좁은 화면의 anchor/포커스, DOC-A loading 전환, 이전 marker의 피드백 SHA 호환성을 반영했다. 공식 제공 이미지는 `node scripts/build-release.mjs "$head_sha"`로 빌드한다. Dockerfile의 ARG에는 명령이 검증한 archive 입력을 전달한다. 이전 marker로 로컬 preview를 실행하면 새 화면용 메타데이터는 UNKNOWN이며, 검증된 기존 피드백 값은 유지한다.

## 6. 최종 검증과 게시 영수증

**GHCR_DIGEST_VERIFIED / OPEN / Owner FINAL 대기.** 2026-12-08 KST. 승인 범위는 Hub, DOC-A NATIVE/EXTENDED, 제품 0.1.0의 Linux/amd64 GHCR 제공 이미지다.

| 항목 | 확인한 값 |
| --- | --- |
| base / 제품 코드 | `9b8cff705bdf1998c8ebfdd654f3f07eda6f7da0` / [`e5a428e191b3d1793cfdf023a7a19a4e03c986a6`](https://github.com/planner77/bm_webeditor/commit/e5a428e191b3d1793cfdf023a7a19a4e03c986a6) |
| FULL / 실행 시간 | `20261207234521-43f72f266b5c`, FULL EXACT ELIGIBLE, exit 0. 25/25, 명령 24, 재사용 0, 440.298s. 단위 125/125, Chromium dev 54/54·preview 54/54, 외부 앱 요청 0/0. |
| 정적·공급망·오프라인 | strict install, typecheck/lint, fixture, admission, 두 앱 build, npm audit all/prod 각각 0건, npm SBOM 및 NOTICE, offline install/graph, dev/preview NetLog PASS. 이미지 Syft 1.57.2 CycloneDX SHA-256 `391d18d0ed2fc8847e718c6da1088bf3221ee8bc30d86b0fb81dfe19471a00c0`, Grype 0.122.1 DB v6.1.10 2026-12-07T06:29:24Z 일치 0건. NOTICE SHA-256 `426b717e5a0e4994e16927c2db40bf018d843fd36d6f46fa4e0ec308232aa903`. |
| 환경 | Linux/amd64, Node 24.22.3/npm 11.19.1 공식 배치, Chromium 159.0.8154.6, Docker Engine 29.8.0. 환경 SHA-256 `0086b165aeb9a26b4c11678689409c6b24e5f60773d4390b248a6fae43cc5022`. |
| 소스 지문 | archive SHA-256 `e8e754571cfa740c325f858a11d0923bacedd1f2fe1de903ab3dbd7236574faf`, tar commit ID는 제품 코드 SHA와 동일. lock `79f7153d463cfea64cc8905f5e59227d84c90382cfb7f8aa7bd544be1368e079`, fixture `f64cd1bef1dcaa4ea5b084d601f4206f3ca0672d6bff75eb3b80a7795cc700a9`, Runner source `e0ff76b327d385882a9b7ae10f97a9899da9451e213e99b9965bec40f1c52fbc`, seal `5233bed2f1f63ed32f7000dd57ec270e8fc09eb9b0b8f778463a958061e4b9eb`. |
| GHCR SHA 및 alias | [비공개 패키지 버전 1719288006](https://github.com/users/planner77/packages/container/bm_webeditor/1719288006), `sha-e5a428e191b3d1793cfdf023a7a19a4e03c986a6`, `latest` → `sha256:71c669bb08f127f048aa6753f6e907e75ac682ec43adf0149422276c3e1c9418`. 실제 digest pull과 latest pull 후 같은 이미지 ID `sha256:72f2ba3853bd2e30555e742f898d5e15fb165afe8e1247e2a41356fe6f89f0ef` 확인. |
| OCI와 화면 | `org.opencontainers.image.version=0.1.0`, revision `e5a428e191b3d1793cfdf023a7a19a4e03c986a6`, Linux/amd64. 후보 이미지·digest pull·latest pull에서 실제 Chromium Hub/NATIVE/EXTENDED의 상세와 OCI가 일치했고, 피드백 SQLite를 저장·재시작·재생성 후 복원했다. `--network none`, UID/GID 65532, 읽기 전용, 외부 앱 요청 0·페이지 오류 0. |
| 롤백 | 이전 `sha-c4cfd9f1d50ce8bcbd990a5863aca6e472712fa3` 및 `sha256:b1928ef9ea46501746f18076378e9fc7fb96d230def91a6dcd892776fe373e9d` 원격/로컬 보존. 이전 digest pull 및 같은 합성 볼륨 저장·재기동 복원 PASS. 기존 운영 컨테이너는 이전 digest로 실행 중이고 이번 운영 배포는 미승인·미실행이다. |
| 화면 증거 | 변경 전 15개, 최종 dev/preview의 다섯 폭 화면과 제품 리비전이 포함된 Docker 캡처를 비공개로 보존했다. 예시 SHA-256은 변경 전 Hub 1440px `91b42f14489f70cac5691e500cd0f7c5fb66fdf302a031292c37f5dd0bafd5dd`, latest Hub `b967918fe270185323f7ab56ea3318437f69e57bb302e679365ad28bc1001ff9`, DOC-A NATIVE `3868c01f45d1eeac07bb68af5ccd0ed066f6e7c1c7b180d03a60d2c7f4cac967`, EXTENDED `135f2d3560f01a31ef536d0a353947f4325d65d0c3f4c9acb4b221cfb430ce70`다. |

최종 명령은 `taskset -c 1,2,4,5,6,7,12,14 npm run verify -- --mode FULL --issue 32 --base 9b8cff705bdf1998c8ebfdd654f3f07eda6f7da0 --no-reuse`다. QUICK은 exit 1(3.063s), 첫 FULL은 exit 1(219.518s)이며 [실패 원장](../../ISSUE_32_FAILURE_ANALYSIS.md)에 보존했다. 최종 Runner의 원문 산출물 730,841,964바이트와 요약 773바이트는 비공개 근거에 연결한다. Runner LLM 호출 0. 독립 read-only 검토 1회, Agent 토큰은 계측 값 미제공으로 UNKNOWN.

기존 GitHub/Docker 인증은 planner77에 연결됐으며 실제 repo push/admin, 기존 Docker `write:packages`를 확인했다. 토큰의 다른 권한은 사용하지 않았다. classic protection 없음, active/effective rulesets 없음, Actions disabled, main 반영 전후 Run 0을 재조회했다. 최초 main 반영은 검증한 코드 SHA이고 게시 영수증은 후속 문서·예제 커밋에 기록한다.

정리 전 이슈 checkout은 단일 clean worktree였고 untracked/stash가 없었다. 자체 archive·Runner 임시 작업 디렉터리, 합성 Docker 컨텍스트 `context.jrD4wRQG` 및 `context.EFbSYJeF`, 공급 이미지 확인용 `bm-issue32-candidate`/ `-candidate-negative`/ `-pulled`/ `-latest`/ `-rollback`, 도구 추출 `-toolchain` 임시 컨테이너, 미게시 중간 로컬 이미지 `0e6c7a1`·`5c201fe`를 정리했다. 실제 개발 체크아웃, raw 영수증/스크린샷, handoff ref, #32 합성 SQLite 볼륨 `bm-issue32-synthetic-evidence`, 이전 승인 이미지와 원래 `.env`·사용자 데이터·기존 named volume·다른 Issue 작업 폴더를 보존했다.

[.env.example](../../../.env.example)에 승인 digest를 고정하고 한글 주석과 명시적 프로젝트·컨테이너·볼륨 이름을 유지했다. 실제 Compose config에서 기본 및 폐쇄망 `never` 설정을 대조했다. [README](../../../README.md)·[DESIGN](../../../DESIGN.md)·[PLAN](PLAN.md)·[#23 영수증](ISSUE_23.md#32-연계)·[실패 원장](../../ISSUE_32_FAILURE_ANALYSIS.md)·[Regression Index](../../REGRESSION_INDEX.md)를 연결했다. AGENTS 수정은 N/A(기존 lifecycle/정책 적용).

## AC01~AC06

| AC | 판정 | 근거 |
| --- | --- | --- |
| AC01 | PASS | Hub 일반·편입 대기·오류 화면과 DOC-A NATIVE/EXTENDED의 공통 상단 버튼. 향후 편입 앱 규칙은 빌드 식별 계약에 기록했다. |
| AC02 | PASS | 제품 `0.1.0`, DOC-A Tiptap `3.35.1`, 빌드 모드 및 exact SHA를 독립 표시했다. Hub/미편입 안내에서 엔진 패키지 값은 해당 없음이다. |
| AC03 | PASS | clean/dirty, SHA·버전·manifest·lock, asset 해시 및 stale/missing/invalid를 검증했다. 제공 이미지의 revision/version label과 화면 및 피드백 값이 일치했다. |
| AC04 | PASS | Chromium dev/preview 다섯 폭, 화면 전후, fine/coarse pointer, 대비, 키보드·Escape·포커스 복귀, 편집 회귀를 확인했다. 실제 OS IME·Excel은 #24의 별도 실환경 조건이다. |
| AC05 | PASS | FULL 오프라인·egress·admission·기존 기능, npm 감사·NOTICE/SBOM, Docker 비루트·읽기 전용·SQLite 영속 및 digest pull을 확인했다. |
| AC06 | PASS | Work Packet과 실패 원장, Regression Index, README/DESIGN/PLAN/#23/예제, 공개 요약을 실제 결과로 동기화했다. Owner FINAL과 수동 종료는 대기 상태다. |

## I32-V01~V12

| ID | 판정 | 근거 |
| --- | --- | --- |
| I32-V01 | PASS | SemVer·SHA·스키마·UNKNOWN 및 엔진 구분과 릴리스 동등성. 실제 Vitest. |
| I32-V02 | PASS | 동일 0.1.0의 서로 다른 소스·clean/dirty 테스트, exact Git archive commit ID, 잘못된 SHA/OCI 버전 인수 거부. |
| I32-V03 | PASS | build info/asset/marker/feedback 대조, stale·missing·invalid 음성 검사와 컨테이너 시작 거부. |
| I32-V04 | PASS | Hub 탐색·편입 대기·잘못된 주소, DOC-A NATIVE/EXTENDED·로딩·오류 및 본문 제외. |
| I32-V05 | PASS | 390/768/1024/1440/1920px, 36/44px, 대비 ≥ 4.5:1, 긴 SHA 줄바꿈, Enter/Space/Escape 및 포커스. 기존 한국어/영어/베트남어 UI 회귀도 실행했다. |
| I32-V06 | PASS | 기존 편집·읽기·내보내기·발표·피드백·clipboard·초안·undo/selection 및 합성 IME 회귀. 실제 OS IME·Excel은 #24에서 NOT TESTED. |
| I32-V07 | PASS | GET·same-origin·no-store 및 음성 요청, dev/preview 외부 앱 요청 0, 후보 lock/번들 제외. |
| I32-V08 | PASS | 실제 linux/amd64 archive 이미지, OCI/화면/피드백 동일성, network none, UID/GID 65532, read-only, SQLite 저장·재시작·컨테이너 재생성 복원. Docker 컨텍스트 canary와 이미지 경계를 확인했다. |
| I32-V09 | PASS | 핀 Node/npm, strict install, FULL EXACT 25/25 및 독립 read-only 검토. npm 감사 all/prod 0건, 이미지 Grype 0건과 SBOM/NOTICE 검증. |
| I32-V10 | PASS | GitHub 기존 권한·보호 상태·Actions 비활성, 일반 FF, SHA 태그 → digest pull/smoke → 동일 digest latest → pull·화면 및 OCI 대조. 이전 digest 복귀 smoke도 통과했다. |
| I32-V11 | PASS | release source와 문서 영수증을 분리했다. 예제의 exact digest와 명시적 Compose 이름·기본/폐쇄망 설정을 확인했다. |
| I32-V12 | PASS / Owner FINAL 대기 | 이슈 전용 임시 산출물만 정리했다. 사용자 자료·원장·롤백·비공개 증거를 보존했다. #32는 OPEN이다. |

## 7. 로컬 운영 배포 및 Owner FINAL

**DEPLOYED_VERIFIED / OWNER_FINAL.** 2026-12-09 KST Owner가 같은 릴리스의 로컬 운영 배포, 문서·작업 폴더 정리 및 #32 수동 종료를 승인했다. 로컬 SINGLE, 위임 0, Agent 토큰 UNKNOWN. [기존 게시 영수증](#6-최종-검증과-게시-영수증)의 이미지·Compose·합성 smoke를 재사용했다. 변경 범위는 운영 이미지 고정 및 문서다. UI와 제품 소스 변경은 N/A다.

| Gate | 실제 결과 |
| --- | --- |
| 게시 및 latest | [GHCR 1719288006](https://github.com/users/planner77/packages/container/bm_webeditor/1719288006), `sha-e5a428e191b3d1793cfdf023a7a19a4e03c986a6` 및 `latest` → `sha256:71c669bb08f127f048aa6753f6e907e75ac682ec43adf0149422276c3e1c9418`. 이전/새 digest와 latest를 pull했다. 새 digest와 latest의 로컬 이미지 ID, linux/amd64와 OCI version 0.1.0/revision `e5a428e191b3d1793cfdf023a7a19a4e03c986a6` 일치를 확인했다. 기존 태그와 digest를 재사용했다. |
| 적용 전 백업 | 운영 서비스를 중지하고 기존 named volume을 읽기 전용으로 마운트하여 백업했다. 비공개 백업 ID `I32-20261209-DEPLOY`, tar SHA-256 `b04adcb2b8e8dbac097e72829139fab032cb016a31a74489941362b1ead7aef7`. 분리 경로로 복원하여 다시 만든 tar를 바이트 단위로 대조하고, 이전/새 exact 이미지의 비루트 UID로 접근했다. 실제 운영 백업 및 배포 후 SQLite 파일은 0개로 실제 DB 무결성 검사는 N/A다. |
| 운영 실행 | 기존 `.env`와 기본 Compose 파일을 보존하고 로컬 `docker-compose.override.yml`에 image 항목만 고정했다. 합쳐진 Compose 설정의 차이가 image 하나임을 확인하고 기존 named volume으로 `docker compose up -d --no-deps --pull never --wait bm-webeditor`를 실행했다. UID/GID 65532, read-only root, cap-drop ALL, no-new-privileges, 재시작 정책 no, loopback 두 포트를 확인했다. 운영 컨테이너는 새 digest로 running이다. |
| 실제 smoke | Chromium 159.0.8154.6으로 Hub 및 DOC-A NATIVE/EXTENDED 제품 버전·리비전·모드·엔진 표시와 Escape 포커스 복귀를 확인했다. 두 편집 모드에서 합성 문단 입력 PASS. 외부 앱 요청·페이지 오류 0. HTTP 자산과 같은 출처 build-info, 잘못된 Origin 및 DB 경로 거부 확인. 운영 검사는 피드백을 쓰지 않았다. 별도 합성 볼륨과 `--network none` 컨테이너에서 SQLite 쓰기와 재시작 복원을 PASS했다. |
| 복귀 | 이전 digest `sha256:b1928ef9ea46501746f18076378e9fc7fb96d230def91a6dcd892776fe373e9d`, 불변 SHA 태그와 사전 Compose 설정·백업을 보존했다. 로컬 override를 비활성화하면 이전 digest를 선택한다. 복원 시에만 별도 확인한 사본을 사용하고 기존 named volume은 보존한다. |
| 증거 및 정리 | Chromium 화면 SHA-256 Hub `b967918fe270185323f7ab56ea3318437f69e57bb302e679365ad28bc1001ff9` / NATIVE `f6b32f1cbfd7ba915baf8901ea26eaf68d6c36a35adf90eb52f74a28ea6c5b88` / EXTENDED `7cd99c1fa04cd918f2d6d6ab72ae3537d07655883d318bc01c300a6db0edbbd9`. 격리 복원 폴더와 재시작 검사 컨테이너는 정리했다. #32 전용 checkout의 `.local` 및 `output`과 배포 원문은 비공개 보존 대상으로 지정했다. checkout 삭제 및 수동 종료 영수증은 [Issue #32](https://github.com/planner77/bm_webeditor/issues/32)를 따른다. |

배포 문서 기준 main은 `eed88f188657c1f09047514ed03c817cd6e3355c`다. 제품 변경이 없어 제공물의 exact FULL `20261207234521-43f72f266b5c`를 그대로 연결했고, 문서 링크·회귀 및 실제 Compose를 별도로 검증했다. #24의 실제 Excel/OS IME는 NOT TESTED이며 #23 전체 인수 및 #26~#28 편입 조건은 해당 Issue에서 추적한다.
