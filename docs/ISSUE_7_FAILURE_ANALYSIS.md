# Issue #7 실패·차단·미실행 원장

기준 main `ab3c548c00cbdd1b5482cb8d74d390e4c8d40d99`. [Work Packet](exec-plans/active/ISSUE_7.md) · [Regression Index](REGRESSION_INDEX.md).

### I7-F01 실제 GitHub 합성 등록 미실행

I7-V09, AC 1~4. 별도 Owner 승인 대상·합성 내용·개수·정리 범위가 없으므로 NOT TESTED. 결정적 API 모의와 합성 Browser receipt는 실제 GitHub 등록·상태를 입증하지 않는다. 승인된 건의 실제 create/GET, 반복 처리 및 receipt 표시를 연결 PC에서 수행해야 한다.

### I7-F02 #6 Queue 초기화 회귀

I7-V01/V06/V08, AC 1/2. Node 24.22.3, npm 11.19.1, 합성 feedback 단위 검사. 최초 `npm run test:unit -- tests/unit/feedback` exit 1, #6 회귀 5건 실패/4건 성공. 새 registration store의 callback 전달 시 `get`이 초기화되지 않아 DB open이 실패했다. 함수 선언으로 변경하고 동일 #6 회귀와 등록 검사를 재실행한다.

재검사 event: callback 초기화 수정 뒤 `npm run test:unit -- tests/unit/feedback` exit 0, 기존 #6 9/9 및 #7 신규 검사 연결. 이후 정확 통합 결과는 Work Packet 및 #7 검증 댓글로 추적한다.

### I7-F03 별도 읽기 전용 검토

I7-V01/V03/V06/V07/V08, AC 1~4. Node 24.22.3의 임시 SQLite와 실제 Ed25519 키, 합성 원격 port. 첫 연결 실패 시 IN 전송이 BLOCKED로 고착했고, 정상 receipt 저장 뒤 같은 payload의 잘못된 origin revision을 신뢰 peer가 다시 서명하면 수용했다. 리뷰에서 출발 preview의 렌더링 지문 불일치 가능성과 토큰 scope 확인 경계도 확인했다.

수정 event: 브라우저 승인 요청에 공개 title/body 지문을 추가하고 DB 승인과 비교한다. 연결된 worker의 의도 기록 전 연결 실패만 명시 재접수를 허용한다. transfer 예약과 승인 payload를 같은 transaction에서 읽고, signed envelope revision 결합 및 intent의 feedbackId UNIQUE를 적용한다. 쓰기 자격 증명은 Owner가 검토한 private enrollment와 같은 fine-grained GH_TOKEN이어야 한다. 실패 경로를 #7 단위 회귀에 등록했다. GitHub 쓰기 토큰 권한의 실제 사용 및 I7-V09는 승인 및 실제 검사 전 NOT TESTED.

독립 재검사 event: Node 24.22.3 임시 SQLite/Ed25519/합성 원격으로 누락·오래된 공개 지문, 자격 증명 지문 불일치, 연결 회복 뒤 명시 접수 및 POST 최대 1회, 잘못된 revision의 유효 서명을 다시 검증했다. 로컬 차단 결함 미발견. 실제 등록은 계속 NOT TESTED.

### I7-F04 첫 QUICK의 기존 Browser locator 회귀

I7-V08/V10 및 기존 I6-V05/V08. QUICK `20261201095942-689ddce2a9f6`, source `a6e4066cb9402f1690dc38124293bef061498e0ce28e08fd2d030f93eb6db608`, env `96ddd2bdfdb757d2daa2aa7de68a07ff3e532a407895628d31baeff20109f43b`, Runner exit 1(호출 wrapper 143), Vitest 103/103, preview 12/13, dev 11/13. 기존 privacy locator가 새 공개 원문과 canonical 두 영역에 걸려 strict mode 실패. dev는 preview에서 저장한 합성 receipt를 같은 DB에서 다시 조회하므로 기존 전체 dialog 링크 부재 assertion도 실패했다. 두 egress task는 browser prerequisite으로 미실행.

수정 event: 두 공개 표현 모두에서 비공개 sentinel 부재를 확인하고, 해당 QUEUED 행에만 receipt/link 부재를 검증한다. 제품 표시나 원래 privacy/receipt 검사를 삭제하지 않았다.

재검사 event: 대상 Chromium dev 회귀 3/3, corrected QUICK `20261201100214-ae740b4ece35` exit 0, unit 103/103, dev/preview 각 13/13, 두 egress PASS. 정확 지문은 [Work Packet](exec-plans/active/ISSUE_7.md#quick-개발-결과-및-반영-gate)에 기록했다.

재확인 event (2026-12-01, I7-F01): main `f6cf6d3` 기준 QUICK `20261201111549-c0271fac94d7`의 자동 검사 25/25가 PASS였다. 실제 GitHub actor/repo·목록·#7/#17 GET은 읽기로 확인했다. I7-V09의 승인 및 전용 쓰기 자격 증명을 통한 POST와 receipt 왕복은 NOT TESTED, 실제 등록은 0건이다. [재검증 명령과 절차](exec-plans/active/ISSUE_7.md#최신-원격-main-기준-재검증-2026-12-01).

### I7-V09 전용 자격 증명 착수 차단

I7-F01 후속 event (2026-12-01, AC 1~4, 공통 피드백·합성 1건). Owner 승인 상태를 확보했으나, 검증 환경의 `GH_TOKEN` 및 `.local/feedback/transfers/credential.json` 유무를 값 출력 없이 검사했을 때 둘 다 없었다. 기대는 승인된 repo 한정 fine-grained 자격 증명과 등록 파일의 결합 확인이다. 실제 결과는 기존 인증으로 읽기 전용 actor·repo·Actions 조회만 가능하고 전용 자격 증명 preflight는 미실행이었다. 등록 CLI 호출 및 exit는 N/A, 원격 등록 POST 0건, UUID·receipt·테스트 Issue 미생성, I7-V09 및 MAIN_PUSHED BLOCKED. 기존 관리자 인증의 권한을 등록에 사용하지 않았다. source `bbc7bd7`, base `f6cf6d3`, 기존 lock·fixture·criteria와 환경 지문은 [이전 exact FULL](https://github.com/planner77/bm_webeditor/issues/7#issuecomment-7309468147)을 참조한다. 소스 수정 없이 전용 자격 증명과 private enrollment를 준비한 뒤 수동 LIVE를 재개한다. [Work Packet](exec-plans/active/ISSUE_7.md#i7-v09-owner-승인-후-착수-확인-2026-12-01).

I7-F01 자격 증명 재확인 event (2026-12-01): Owner가 알린 로컬 `.env`를 값 출력 없이 확인했다. 일반 GitHub 접근용 classic PAT가 있었으나, 기존 등록 CLI의 저장소 한정 fine-grained PAT와 private enrollment 요건을 충족하지 않았다. 확인은 로컬 형식 검사로 한정했다. I7-V09 및 MAIN_PUSHED BLOCKED, 실제 등록 POST 0건. [후속 Work Packet](exec-plans/active/ISSUE_7.md#dotenv-자격-증명-재확인).

### I7-F03 기존 인증원 정책 재검사 (2026-12-02)

I7-F01의 전용 자격 증명 부재·classic PAT 비적합 차단은 당시 정책의 결과다. Owner는 I7-V09의 기존 인증 사용을 승인했다. 인증 경계 변경 직후 I7-V03의 첫 표적 검사에서 제거된 옵션에 대해 Node `parseArgs`의 실제 `Unknown option`과 테스트의 기대 오류 문자열이 달라, `npm --silent run test:unit -- tests/unit/feedback`은 exit 1 및 15/16을 기록했다. 옵션 거부는 동작했다. 정정 재검사에서 정확 오류를 검산하고 인증원 교체·scope/권한 부족·대상 위조의 차단 검사까지 실행해 exit 0, 16/16이었다. 실제 등록 전 기존 계정으로 actor·repo·Actions의 읽기 preflight도 통과했다. [#7 Work Packet](exec-plans/active/ISSUE_7.md#auth_policyexisting_only-적용-2026-12-02).

I7-V09 수집 보조 도구 사건: 최초 후속 읽기 검산 도구가 CLI의 길이 1 배열 응답을 객체로 다뤄 assert에서 exit 1이었다. 등록 CLI는 #29 생성과 revision 4 receipt 저장을 마친 상태였다. 수집 도구에서 배열을 파싱해 실제 GET, DB, marker와 이벤트를 읽기로 재검산했다(exit 0). 추가 등록으로 복구하지 않았다. 브라우저 시작 로그의 localhost favicon 404는 접수·승인·receipt 동작과 별도로 관찰했다.

I7-F01 해소 event (2026-12-02): Owner의 기존 인증원 정책 적용 후 [#29](https://github.com/planner77/bm_webeditor/issues/29)를 실제 등록하고 CLOSED를 확인했다. 승인 내용·marker·hash·receipt·UI 합치, 동일 UUID의 추가 POST 및 생성 0건으로 I7-V09 PASS. I7-F01의 이전 미승인·자격 증명 차단 및 I7-F03의 합성/표적 검증 이력을 보존한다. [실제 검증 증거](exec-plans/active/ISSUE_7.md#i7-v09-live-결과-및-최종-gate).

<!-- bm-final:F06:2026-12-02 -->
## OWNER_FINAL 수용 및 재검증 연결 (2026-12-02; append-only)

I7-F01은 기존 인증원 정책으로 실제 LIVE가 성공하여 해소되었다. [#29](https://github.com/planner77/bm_webeditor/issues/29)를 원격 GET으로 CLOSED 및 단일 UUID/hash marker 확인, 전체 원격 Issue 목록에서 해당 UUID 1건. 기존 LIVE의 등록 1건·추가 POST/생성 0건·receipt/상태/UI 검증을 수용한다. I7-F02 초기 Queue 회귀, I7-F03 승인/인증/서명/보안 회귀 및 첫 15/16 표적 검사, I7-F04 locator 회귀, LIVE 보조 수집 도구의 exit 1/읽기 전용 정정과 favicon 404 관찰은 원래 기록 그대로 보존한다. 과거 BLOCKED/NOT TESTED/FAIL을 소급 PASS로 바꾸지 않으며 수용은 정정 검증 범위에 한정한다.

[Codex MAIN_PUSHED](https://github.com/planner77/bm_webeditor/issues/7#issuecomment-7337370845) · [검증된 main](https://github.com/planner77/bm_webeditor/commit/ec0c57afb82883545b49ab66bff9958a859b08b0). `npm --silent run verify -- --mode FULL --issue 7 --base f6cf6d3881230ac2281beaaf3b7fef16264f7e19 --no-reuse`, run `20261202064301-37e95626d3cb`, EXACT/ELIGIBLE, exit 0, 25/25 task, Vitest 103/103, Chromium dev/preview 각 13/13, 재사용 0, 전체/운영 audit 권고 0, 양쪽 NetLog 외부 앱 요청 0, 51.853초/요약 822B. 표적 인증 검사 16/16 및 QUICK `20261202063744-2482c38c4a55` exit 0/25개 작업 통과.
[Work Packet](exec-plans/active/ISSUE_7.md#최종-owner_final-수용-및-종료-근거-2026-12-02) · [Regression Index](REGRESSION_INDEX.md) · [#6 I6-F03 후속](ISSUE_6_FAILURE_ANALYSIS.md#i6-f03-실제-github-등록-후속-기록).
#26 FortuneSheet 보안 FAIL/실행 BLOCKED, #27 Univer 라이선스 및 #28 CKEditor GPL 편입·실행 BLOCKED/OPEN 유지. F01~F12 canonical fixture, v1-rev1 51그룹/220단위/100점 및 anchor·분모·NATIVE 기준 불변. 실제 Windows Excel·OS IME·후보 제품 기능/조합·성능·점수 NOT TESTED; 합성 shell/계약 및 #29의 성공은 해당 실측의 PASS가 아니다. GHCR/운영 배포/제품 선정 N/A(미승인). 기존 OAuth 권한 초과 위험과 private 증거/미수집 비용 기록 유지. 새 제품 검사나 LIVE 재등록 없음. 실제 종료 receipt는 [Issue #7](https://github.com/planner77/bm_webeditor/issues/7) 원본을 따른다.
