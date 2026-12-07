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

| ID | AC | 수행 및 기대 결과 | 현재 |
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
