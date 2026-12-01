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
