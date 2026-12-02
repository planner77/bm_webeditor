# Issue #6 실패 및 미실행 원장

합성 자료로만 검증했다. 개발 초기 source는 `2cfb4508123bd107452284455ae68c8d18592e51` 기반 dirty 상태로 개별 지문 미수집(UNKNOWN). Node 24.22.3 / npm 11.19.1 / Linux WSL2, 브라우저는 Playwright 1.65.1 Chromium r1255. 후속 증거는 [Work Packet](exec-plans/active/ISSUE_6.md)을 따른다.

### I6-F01 초기 로컬 검사 실패

- I6-V03/V04, `npm run test:unit -- tests/unit/feedback tests/unit/clipboard`, exit 1. 초기에 Vitest glob이 feedback MJS를 찾지 않았다. 등록한 다음 HTTP 음성 검사에서 테스트 HTTP client가 encoded 경로를 먼저 정규화해 404를 반환했다. ENOSPC harness 템플릿의 정규식 escape가 child 파싱을 실패시킨 별도 사건도 발생했다.
- I6-V05, `npm run test:e2e -- feedback.spec.ts clipboard.spec.ts` preview, exit 1. 내역 상태 라벨과 필터 option이 동일하여 Playwright strict locator가 두 개를 찾았다.
- 수정 및 직접 재검사. MJS discovery, raw HTTP path, child 정규식, 정확한 내역 행 locator 적용. feedback 단독 Vitest 8건 PASS, preview 피드백 5건 PASS. 합성 queue 계약 및 UI 증거는 최종 Runner 결과의 scope를 따른다.

### I6-F02 독립 검토 발견

- I6-V01/V04/V09, read-only 소스 검토. 시작 시점 HEAD로 stale preview/HMR 출처를 표시할 수 있었고, 내역 링크가 복원된 receipt URL을 직접 사용했다. 범위는 두 로컬 origin과 #7 인계 계약.
- preview 산출물의 HTML/asset SHA-256을 검산하고 dev 및 출처를 확정할 수 없는 build는 UNKNOWN으로 표시한다. 내역 링크는 수용 상태 및 정확한 저장소/Issue 번호 URL을 확인한다. 브라우저 레이어는 loopback origin 검사이며 로컬 프로세스 사이의 인증 경계는 아니다. [검사](../tests/unit/feedback/queue.test.mjs).

### I6-F03 실환경 후속 미실행

- I6-V06/V09. 실제 Windows OS IME 및 #7 GitHub 원격 등록 NOT TESTED. 실제 엔진 세부 동작은 #8, #9, #10, #11에서 확인하며 #26~#28 후보 앱 실행은 BLOCKED. Linux Chromium 합성 composition과 네 논리 shell을 실환경 엔진 결과로 해석하지 않는다. [Windows 절차](../tests/manual/windows-excel.md).

### I6-F04 최초 두 QUICK preflight 차단

- I6-V10 및 #12 I12-V12. QUICK #6 `20261201082035-6658ddfcb2ab`, QUICK #12 `20261201082035-d569f6a75f42`, 각각 exit 2. 신규 workspace manifest의 두 의존성 키 순서와 npm lock의 순서가 달라 strict preflight에서 차단됐다. 등록된 25개 검사 모두 NOT TESTED. 기존 검사 비교는 그대로 유지하고 manifest 의존성 순서를 lock에 일치시켰다.

- 동일 I6-F04 재검사 event. QUICK #6 `20261201082134-fec14c362957`, QUICK #12 `20261201082153-7a19da8871ec`, 각각 exit 2. 공통 source `44b154218fc7e5a5a008f241a629ada8f8ebbbbcb23eb6d9d4d5e6c59b2ec56f`, lock `1f1bda757c2e930eaa733b929488820afc9855b983c72b710d4619e97ce52b50`, fixture `f64cd1bef1dcaa4ea5b084d601f4206f3ca0672d6bff75eb3b80a7795cc700a9`. strict install 및 Vitest 85/85까지 통과. 격리 build가 상위 checkout의 Git을 검색하면서 index 이벤트가 발생해 Runner가 후속 검사에 DRIFT를 기록했다. 실제 Git 경계가 있는 경우만 SHA를 읽고 optional lock을 사용하지 않도록 수정했다. [출처 회귀](../tests/unit/feedback/queue.test.mjs).

- 후속 I6-F01 재검사 event. QUICK #6 `20261201082254-f16d708d8a9b` 및 QUICK #12 `20261201082340-cd2169f54aff` 각각 exit 1, Vitest 86/86, Chromium 각 11/12. I6-V08의 테스트가 큐 경로 404를 기대했지만 Vite dev/preview의 SPA fallback이 HTML 200을 반환했다. DB 자체를 반환한 증거는 없었다. 큐와 backup 경로는 인코딩 변형과 Vite 파일 경로에서도 정적 라우팅 전에 명시적 404를 반환한다. 두 NetLog 검사는 E2E 선행 FAIL로 BLOCKED였으며 준수 여부는 재검사한다.

## 최종 재검증 연결 및 Owner 수용 event (2026-12-01; append-only)

[Codex MAIN_PUSHED 보고](https://github.com/planner77/bm_webeditor/issues/6#issuecomment-7305402375), [검증·구현 커밋](https://github.com/planner77/bm_webeditor/commit/a580d389bd305614ff77e155a5d6da4fe43ca44c). `npm run verify -- --mode FULL --issue 6 --base 2cfb4508123bd107452284455ae68c8d18592e51 --no-reuse`, run `20261201082713-e5826380dd88`, EXACT/ELIGIBLE, exit 0, 25/25 task, Vitest 86/86, Chromium preview/dev 각각 12/12, reuse 0, audit 전체/production 권고 0, 양 환경 NetLog 외부 앱 요청 0, elapsed 47.368초. 봉인 SHA-256 `ba06934b077ea850e6e18ae368bf82c0e0da905f4d037a9da94f07d23310eb58`.

I6-F01/F02/F04: 이전 discovery/HTTP/locator, build 출처/receipt, manifest/lock·Git drift·queue 경로 fallback 실패/차단 이력 보존. 해당 수정 이후 최종 전체 등록 검사 성공 보고를 연결한다. I6-F04의 공통 #12 재검증은 [#12 원장](ISSUE_12_FAILURE_ANALYSIS.md) 참조. 이전 exit 1/2, BLOCKED 및 DRIFT를 PASS로 소급 변경하지 않는다.

I6-F03: Windows OS IME 및 #7 실제 GitHub 등록 NOT TESTED; #8~#11의 후보별 실엔진 동작은 후속 검증, #26~#28 미편입 엔진 실행 BLOCKED. #26 FortuneSheet 보안 FAIL/실행 BLOCKED, #27 Univer 라이선스 및 #28 CKEditor GPL 편입·실행 BLOCKED/OPEN 유지. #4 v1-rev1 51그룹/220단위/100점·anchor·분모 및 F01~F12 canonical fixture, NATIVE 기준 유지. 실제 Windows Excel·OS IME·후보별 제품 점수/성능 NOT TESTED; 미편입 shell은 실엔진 PASS 아님. GHCR/운영 배포/제품 선정 미승인(N/A). Owner의 공통 범위 수용이며 새 테스트 실행·private raw 확인·후속 제품 검증의 PASS 전환이 아니다. 실제 종료 receipt는 [Issue #6](https://github.com/planner77/bm_webeditor/issues/6) 참조.

### I6-F03 실제 GitHub 등록 후속 기록

2026-12-01 #7의 합성 LIVE 시험에 Owner 승인이 부여됐다. 전용 자격 증명과 enrollment 부재로 [I7-V09는 쓰기 전에 BLOCKED](ISSUE_7_FAILURE_ANALYSIS.md#i7-v09-전용-자격-증명-착수-차단)되어 I6-F03의 후속 실제 GitHub 등록은 NOT TESTED다.

I6-F03 후속 검증 event (2026-12-02): #7 I7-V09가 기존 인증으로 [실제 합성 #29](https://github.com/planner77/bm_webeditor/issues/29) 등록·receipt·Chromium 링크와 동일 UUID 무추가 POST를 검증했다. 해당 합성 Issue는 수동 종료 후 실제 CLOSED를 확인했다. 실제 Windows OS IME와 후보 엔진 범위는 기존 후속 검증에 남는다. [#7 Work Packet](exec-plans/active/ISSUE_7.md#i7-v09-live-결과-및-최종-gate).
