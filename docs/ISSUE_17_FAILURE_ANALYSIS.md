# Issue #17 실패·차단·미실행 원장

기준 main `ab3c548c00cbdd1b5482cb8d74d390e4c8d40d99`. [Work Packet](exec-plans/active/ISSUE_17.md) · [Regression Index](REGRESSION_INDEX.md).

### I17-F01 실제 후보 조합 미실행

I17-V09/V11, AC 3/4. F11/F12 canonical v1 / 합성 계약과 제품 조합 구분. 실제 세 차단 후보/실제 엔진 조합 및 Excel/OS IME는 본 이슈에서 실행하지 않는다. #26 보안 FAIL/실행 BLOCKED, #27/#28 BLOCKED. #18/#19 및 #24에서 각 원래 gate와 실제 환경에 따라 별도 검증한다.

### I17-F02 첫 QUICK 중 index/source 이벤트

I17-V11 / AC 4. QUICK run `20261201094151-20521676ed81`, exit 2, 24/25 task, Vitest 96/96 및 Chromium 12/12 두 환경. `run.integrity`는 `sourceEvents`만 DRIFT로 기록했다. `egress.dev`는 실행하지 않았다. 파일 내용·설치·환경 지문 불일치는 보고되지 않았다. 실행 중 원본 checkout Git 상태를 조회해 감시 중인 index 갱신을 일으켰을 가능성이 있다. 다음 실행 중 checkout status/index 조작을 중단하고 QUICK부터 재실행한다.

재검사 event: 동일 영향 범위를 index 갱신 없이 QUICK으로 검증했다. Run `20261201094907-6080785dd05f`, exit 0, 25/25, egress.dev PASS. 지문과 근거는 [Work Packet](exec-plans/active/ISSUE_17.md#quick-개발-근거)에 기록했다.

재검사 event (2026-12-01): 구현 SHA `a0a8938`의 QUICK `20261201111103-71f9b9210578` 및 FULL `20261201111152-7851608e47ed`에서 source drift 없이 25/25 작업과 두 egress 검사가 PASS였다. 신규 자동 검사 실패는 없었다. I17-F01의 실제 엔진 조합 및 실환경 미실행 상태를 유지한다. 명령과 실행 지문은 [Work Packet](exec-plans/active/ISSUE_17.md#원격-main-재검증-2026-12-01)을 참조한다.

재검사 event (2026-12-02): #7 반영 후 원격 main `af15711e16d9c29fb725638188f0c0a7e8afaa0a`에서 #17 FULL `--no-reuse` run `20261202084036-56d53a603fef`의 source 무결성과 egress.dev/preview가 PASS였다. Exit 0, 25/25 작업, I17-V01~V11 발견·실행 11/11, 신규 자동 검사 실패 0. I17-F02 최초 이력과 I17-F01 실제 엔진 조합·Windows Excel·OS IME 미실행은 유지한다. #26 보안 FAIL/실행 BLOCKED 및 #27/#28 BLOCKED/OPEN, 제품 성능·채점 NOT TESTED. 명령·지문·봉인은 [Work Packet](exec-plans/active/ISSUE_17.md#최종-회귀-검증-2026-12-02)에 기록했다.

<!-- bm-final:EXCHANGE:2026-12-02 -->
## OWNER_FINAL 수용 및 최종 회귀 연결 (2026-12-02; append-only)

I17-F02의 최초 QUICK `20261201094151-20521676ed81` exit 2, sourceEvents DRIFT 및 egress.dev 미실행을 보존한다. 이후 QUICK/FULL 및 #7 반영 후의 2회 exact FULL에서 해당 회귀와 source 무결성/egress를 통과한 증거를 최종 수용한다. I17-F01의 실제 엔진 조합·Windows Excel·OS IME·제품 성능 및 채점 미실행은 해결된 것으로 기록하지 않는다. 추가 실패를 확인하지 않았다는 판정은 기존 Codex 결과의 수용이지 새 실행 결과가 아니다.

[Codex 최종 검증](https://github.com/planner77/bm_webeditor/issues/17#issuecomment-7339886454) · [검증된 main](https://github.com/planner77/bm_webeditor/commit/3125f3dae6c9762ee1181dd0e9e252045771e23a). `npm --silent run verify -- --mode FULL --issue 17 --base af15711e16d9c29fb725638188f0c0a7e8afaa0a --no-reuse`. 원격 base `af15711` run `20261202084036-56d53a603fef` 55.941초, 최종 검증 main `3125f3d` run `20261202084331-ab244437c5fd` 52.152초; 양쪽 EXACT/ELIGIBLE, exit 0, 작업 25/25, Vitest 103/103, Chromium dev/preview 각 13/13, I17-V01~V11 발견·실행 11/11, 누락·skip·재사용 0, 전체/운영 audit 권고 0, 양 환경 NetLog 외부 앱 요청 0. 최종 검증 문서 링크 549개·회귀 매핑 33개, 각 실행 `--summary` exit 0, 봉인 및 artifact 각 269개 검산 보고.
[Work Packet](exec-plans/active/ISSUE_17.md) · [Regression Index](REGRESSION_INDEX.md). #26 FortuneSheet 보안 FAIL/실행 BLOCKED, #27 Univer 라이선스 및 #28 CKEditor GPL 편입·실행 BLOCKED/OPEN 유지. 실제 엔진 조합 #18/#19는 NOT TESTED(해당 후보 편입·NATIVE/EXTENDED·법적 gate 유지). Windows Excel/OS IME #24 및 후보 제품 성능·채점 NOT TESTED. F01~F12 canonical fixture, v1-rev1 51그룹/220단위/100점, anchor·분모 및 NATIVE 기준 불변. GHCR/운영 배포/제품 선정 N/A(미승인). `AUTH_POLICY=EXISTING_ONLY` 유지, 새 자격 증명·GitHub LIVE 등록·자동화 없음. 기존 실패·차단·DRIFT/미실행을 소급 변경하지 않으며 실제 종료 receipt는 [Issue #17](https://github.com/planner77/bm_webeditor/issues/17) 원본을 따른다.
