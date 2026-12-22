# Regression Index — 회귀 및 차단·미실행 추적

## 2026-12-22 Solo P0 0.5.0 검증

| 기존 항목 및 추가 사건 | 원장 | 검증 경로 |
|---|---|---|
| I61-N01, I61-F01/F02 | [#61](ISSUE_61_FAILURE_ANALYSIS.md) | [신규 설치](../solo/tests/integration/install.py) · [통합](../solo/verify.mjs) |
| I62-N01, I62-F01 | [#62](ISSUE_62_FAILURE_ANALYSIS.md) | [초안과 생성](../solo/tests/integration/p0.py) · [원본](../solo/tests/persistence/v03.test.mjs) |
| I63-N01, I63-F01/F02 | [#63](ISSUE_63_FAILURE_ANALYSIS.md) | [표 탈출](../solo/tests/integration/p0.py) · [한도](../solo/tests/editor/contract.mjs) |
| I65-N01, I65-F01 | [#65](ISSUE_65_FAILURE_ANALYSIS.md) | [실측](../solo/tests/integration/p0.py) · [두 호스트](../solo/tests/editor/host.py) |

[공통 환경과 결과](exec-plans/active/ISSUE_61.md). Windows IME·실제 Excel 및 #26~28 Gate 유지.

### 최초 계획과 미검증 추적

아래는 계획 연결이며 실제 실행/검사 생성 결과가 아니다. 기존 실패 및 #24/#26~28 Gate 보존.

| ID | 원장 | 검증 계획 / 현재 재사용 경로 |
|---|---|---|
| I61-N01 | [#61](ISSUE_61_FAILURE_ANALYSIS.md) | [I61-V01~05](exec-plans/active/ISSUE_61.md) · [Docker](../solo/check-docker.py) |
| I62-N01 | [#62](ISSUE_62_FAILURE_ANALYSIS.md) | [I62-V01~05](exec-plans/active/ISSUE_62.md) · [editor contracts](../solo/tests/editor/contracts.test.mjs) · [persistence](../solo/tests/persistence/v03.test.mjs) |
| I63-N01 | [#63](ISSUE_63_FAILURE_ANALYSIS.md) | [I63-V01~05](exec-plans/active/ISSUE_63.md) · [editor browser](../solo/tests/editor/browser.py) |
| I65-N01 | [#65](ISSUE_65_FAILURE_ANALYSIS.md) | [I65-V01~04](exec-plans/active/ISSUE_65.md) · [editor browser](../solo/tests/editor/browser.py) · [hosts](../solo/tests/editor/host.py) |

[통합 I61-65-INT01~05](architecture/SOLO_61_65_P0.md) · [Solo runner](../solo/verify.mjs). 실제 신규 케이스는 구현 시 registry와 실패 기록에 연결한다.

[BM Solo #37 검증 계획](architecture/SOLO_37_VALIDATION.md)은 V01~V13을 정의한다. [#38 V01](exec-plans/active/ISSUE_38.md)과 [#39 V02](exec-plans/active/ISSUE_39.md)는 독립 모듈에서 검증했다. 정식 이미지의 배포와 복원 검사는 기존 Markdown 서비스를 대상으로 한다. 검증 계획 번호를 통과한 제품 회귀 검사 수에 합산하지 않는다.

실패/차단/미실행 ID는 Issue별 append-only 원장을 원본으로 한다. 임시 호환성 probe와 제품 회귀 검사를 구분한다. 제품 회귀 검사가 생성되면 case 및 경로를 연결한다.

| ID | 원본 | 현재 실행 테스트 |
| --- | --- | --- |
| I60-F01 | [#60 원장](ISSUE_60_FAILURE_ANALYSIS.md) | [소유자 인증 경계](../solo/test.mjs) |
| I39-B01 | [#39 원장](ISSUE_39_FAILURE_ANALYSIS.md) | [고정 lock](../solo/package-lock.json) · [오프라인 설치와 의존성](../solo/verify.mjs) |
| I39-F01 / I39-F02 | [#39 원장](ISSUE_39_FAILURE_ANALYSIS.md) | [V02](../solo/tests/codec/v02.test.mjs) · [원문](../solo/tests/codec/originals.json) · [M2](../solo/tests/model/m2.json) · [R1](../solo/tests/model/r1.json) · [다운로드](../solo/tests/codec/downloads.py) · [작업 기록](exec-plans/active/ISSUE_39.md) |
| I38-F03 | [#38 원장](ISSUE_38_FAILURE_ANALYSIS.md) | [링크 오류 자료](../solo/tests/model/invalid.json) · [V01 의미 검사](../solo/tests/model/v01.test.mjs) · [Draft 2020-12](../solo/tests/model/check-schema.py) |
| I38-B03 / I38-B04 | [#38 원장](ISSUE_38_FAILURE_ANALYSIS.md) | [인수 환경 및 실행 결과](exec-plans/active/ISSUE_38.md#로컬-검증-결과) · [브라우저](../solo/browser.py) |
| I38-F01 / I38-F02 / I38-B01 / I38-B02 | [#38 원장](ISSUE_38_FAILURE_ANALYSIS.md) | [V01](../solo/tests/model/v01.test.mjs) · [독립 스키마 대조](../solo/tests/model/check-schema.py) · [Solo 검증](../solo/verify.mjs) · [컨테이너](../solo/check-docker.py) · [작업 기록](exec-plans/active/ISSUE_38.md) |
| I34-B01 / I34-N01 / I34-F01~05 | [#34 원장](ISSUE_34_FAILURE_ANALYSIS.md) | [Docker 실기동](../solo/check-docker.py) · [키보드·AI](../solo/browser.py) · [번들](../solo/build.mjs) · [제품 회귀](../solo/verify.mjs) · [작업 기록](exec-plans/active/ISSUE_34.md) |
| I33-F01~05 / I33-N01 | [#33 원장](ISSUE_33_FAILURE_ANALYSIS.md) | [제품 검증](../solo/verify.mjs) · [복원·권한](../solo/test.mjs) · [브라우저](../solo/browser.py) · [현장 확인](exec-plans/active/ISSUE_33.md) |
| I23-F01 | [#23 원장](ISSUE_23_FAILURE_ANALYSIS.md) | [비루트 컨테이너 Feedback 저장·재시작 smoke](../scripts/container-smoke.mjs), 기존 SQLite 및 Chromium preview 회귀 |
| I23-F02 | [#23 원장](ISSUE_23_FAILURE_ANALYSIS.md) | [이미지 SBOM 및 취약점 검사](exec-plans/active/ISSUE_23.md), 기존 npm audit 및 SBOM |
| I23-F03 | [#23 원장](ISSUE_23_FAILURE_ANALYSIS.md) | [실제 FULL --no-reuse 결과 봉인](architecture/VERIFICATION_RUNNER.md) |
| I23-F04 | [#23 원장](ISSUE_23_FAILURE_ANALYSIS.md) | [기존 I17-V10 실행](../tests/unit/exchange/revision.test.mjs) |
| I23-F05 | [#23 원장](ISSUE_23_FAILURE_ANALYSIS.md) | [이미지 SBOM](exec-plans/active/ISSUE_23.md), 기존 라이선스 목록 및 bundle 편입 검사 |

| ID | 원본 | 계층/관련 Issue | 현재 실행 테스트/fixture |
| --- | --- | --- | --- |
| I2-P01 | [#2 원장](ISSUE_2_FAILURE_ANALYSIS.md) | dependency/build #2/#3 | [정확 설치·타입·브라우저 probe](architecture/ISSUE_2_DEPENDENCY_VALIDATION.md), [#3 검사](architecture/FOUNDATION_VERIFICATION.md), #5 정식 runner 후속 |
| I2-P02 | [#2 원장](ISSUE_2_FAILURE_ANALYSIS.md) | license/security #2/#3/#23/#26/#27 | [lock/SBOM·tarball·audit 조사](architecture/ISSUE_2_DEPENDENCY_VALIDATION.md), [#3 검사](architecture/FOUNDATION_VERIFICATION.md), #5 정식 runner 후속 |
| I2-P03 | [#2 원장](ISSUE_2_FAILURE_ANALYSIS.md) | GPL/권리 #2/#9/#14/#19/#23/#28 | D8/D9 권리·범위 확인, #28 실제 제공물 경계 미검증; 법적 검토는 자동 테스트 대체 불가 |
| I2-P04 | [#2 원장](ISSUE_2_FAILURE_ANALYSIS.md) | Excel/성능 #4/#8~#16/#24 | [F01~F12 및 수동 검증](benchmark/FIXTURES.md) |
| I2-P05 | [#2 원장](ISSUE_2_FAILURE_ANALYSIS.md) | runtime/offline/IME #3/#5/#8~#19/#23/#24 | [Linux 격리·Chromium 검사](architecture/FOUNDATION_VERIFICATION.md) |

초기 원장과 후속 임시 probe를 연결한다. #5에서 runner/실제 검사 매핑 및 구조 검증을 구축한다.

D10 분리(2026-12-01): I2-P02의 FortuneSheet [#26](https://github.com/planner77/bm_webeditor/issues/26), Univer [#27](https://github.com/planner77/bm_webeditor/issues/27), I2-P03의 CKEditor [#28](https://github.com/planner77/bm_webeditor/issues/28)에서 해당 후보 편입 전용 gate를 관리한다. 초기 실패 기록은 #2 원장에 보존하며 신규 사건은 관련 후속 원장에 연결한다. #3/#4/#5 공통 테스트에서 차단 후보의 미실행을 제품 PASS로 바꾸지 않는다.

## #3/#4 Foundation 회귀

| ID | 원본 | 계층/관련 Issue | 현재 실행 테스트/fixture |
| --- | --- | --- | --- |
| I3-F01 / I4-F01 | [#3](ISSUE_3_FAILURE_ANALYSIS.md) · [#4](ISSUE_4_FAILURE_ANALYSIS.md) | #3/#4 type·계약 | [TypeScript 설정](../tsconfig.json) · [fixture schema](../tests/unit/fixtures/oracles.test.ts) |
| I3-F02 | [#3](ISSUE_3_FAILURE_ANALYSIS.md) | #3/#4 native 임포트·runtime | [Chromium 회귀](../tests/e2e/foundation.spec.ts) |
| I3-F03 / I2-P05 | [#3](ISSUE_3_FAILURE_ANALYSIS.md) | #3/#5/#23 egress/offline | [Chrome NetLog 검사](../scripts/check-runtime-netlog.mjs) · [격리 검증](architecture/FOUNDATION_VERIFICATION.md) |
| I3-F04 | [#3](ISSUE_3_FAILURE_ANALYSIS.md) | #3/#4 소스 개행·fixture drift | [fixture byte 검산](../scripts/fixtures.mjs) |
| I3-F05 / I4-F03 / I2-P02/P03 | [#3](ISSUE_3_FAILURE_ANALYSIS.md) · [#4](ISSUE_4_FAILURE_ANALYSIS.md) | #26~#28 편입 | [승인 scope 그래프](../scripts/check-foundation.mjs) · [합성 contract harness](../tests/unit/contracts/adapters.test.ts) |
| I3-F06 / I4-F02 / I2-P04 | [#3](ISSUE_3_FAILURE_ANALYSIS.md) · [#4](ISSUE_4_FAILURE_ANALYSIS.md) | #8~#16/#23/#24 실제 Excel·IME | [수동 템플릿](../tests/manual/windows-excel.md) · [합성 fixture](../packages/fixtures/data/v1/manifest.json) |
| I3-F07 | [#3](ISSUE_3_FAILURE_ANALYSIS.md) | #3 개발 경로의 에디터 모듈 경계 | [Chromium 회귀](../tests/e2e/foundation.spec.ts) |
| I4-F04 | [#4](ISSUE_4_FAILURE_ANALYSIS.md) | #4 F06 합성 asset 무결성 | [fixture 검사](../scripts/fixtures.mjs) |
| I3-F08 | [#3](ISSUE_3_FAILURE_ANALYSIS.md) | #3 HMR browser egress 증거 | [Chrome NetLog 검사](../scripts/check-runtime-netlog.mjs) |
| I3-F09 | [#3](ISSUE_3_FAILURE_ANALYSIS.md) | #3 ignored evidence 경계 | [.gitignore](../.gitignore) |
| I3-F10 | [#3](ISSUE_3_FAILURE_ANALYSIS.md) | #3 저장 실패·캐시 복귀 | [Chromium 회귀](../tests/e2e/foundation.spec.ts) |

## #5 Runner 최초 매핑 계획 이력 (2026-12-01)

[상세 설계 §8.2](architecture/VERIFICATION_RUNNER.md#82-회귀-매핑-기존-원장-재사용-구현-시-실제-registry로-연결)에서 I2-P01~P05, I3-F01~F10, I4-F01~F04를 기존 실제 suite와 Runner의 누락/지문/격리/원장 검산에 연결할 예정이다. [#5 Work Packet](exec-plans/active/ISSUE_5.md). 구현 시 실제 registry/selector 및 신규 실패 이력을 추가하고 경로/ID·회귀 연결을 검증한다. 현재 계획 기록만, 기존 실패 해결 판정/테스트 결과 변경 없음.

## #5 Runner 회귀

| ID | 원본 | 현재 검사 |
| --- | --- | --- |
| I5-F01 | [#5 원장](ISSUE_5_FAILURE_ANALYSIS.md#i5-f01-npm-설정-경로-충돌) | [install.strict / offline.install](../scripts/verify/registry.mjs) |
| I5-F02 | [#5 원장](ISSUE_5_FAILURE_ANALYSIS.md#i5-f02-vite-생성-디렉터리의-설치-지문-오검출) | [I5-V04 설치 지문 회귀](../tests/unit/verify/runner.test.mjs) |
| I5-F03 | [#5 원장](ISSUE_5_FAILURE_ANALYSIS.md#i5-f03-독립-검토에서-발견한-증거-및-스냅샷-검산-누락) | [I5-V04/V05/V08 Runner 회귀](../tests/unit/verify/runner.test.mjs) |
| I5-F07 | [#5 원장](ISSUE_5_FAILURE_ANALYSIS.md#i5-f07-자체-선언한-exact-범위를-영수증이-수용) | [I5-V05 계획·원본 증거 회귀](../tests/unit/verify/runner.test.mjs) |
| I5-F06 | [#5 원장](ISSUE_5_FAILURE_ANALYSIS.md#i5-f06-강제-종료-후-결과-대기-정체) | [I5-V06 timeout 및 PID 네임스페이스 회귀](../tests/unit/verify/runner.test.mjs) |
| I5-F05 | [#5 원장](ISSUE_5_FAILURE_ANALYSIS.md#i5-f05-vitest-변환-캐시의-설치-지문-변경) | [unit.discovery 및 unit.all](../scripts/verify/registry.mjs) · [설치 지문 회귀](../tests/unit/verify/runner.test.mjs) |
| I5-F04 | [#5 원장](ISSUE_5_FAILURE_ANALYSIS.md#i5-f04-실제-제품과-owner-수용-미실측) | [편입 검사 및 별도 실환경 항목](../scripts/verify/registry.mjs) · [Windows Excel 절차](../tests/manual/windows-excel.md) |

[Runner registry](../scripts/verify/registry.mjs)의 회귀 매핑은 위 원장 ID와 등록 명령을 검산한다.

#5 [Owner FINAL](https://github.com/planner77/bm_webeditor/issues/5#issuecomment-7303310411) 수용(2026-12-01). [실제 검증](architecture/VERIFICATION_RUNNER_VALIDATION.md) I5-V09/V10 및 [실패 원장](ISSUE_5_FAILURE_ANALYSIS.md)의 최종 재검사·I5-F04 계측 정정에 연결한다. 기존 ID와 테스트/수동 경로는 유지하며 I5-F04 제품 미실측과 #26~#28 편입 차단은 해소된 것으로 처리하지 않는다.

## #6/#12 회귀 계획 (2026-12-01)

[#6 I6-V01~10](architecture/FEEDBACK_QUEUE.md), [#12 I12-V01~12](architecture/CLIPBOARD_ADAPTER.md). #6은 I3-F02/F03/F05/F07/F08/F09/F10, I4-F01/F03, I5-F03/F04/F07 및 I2-P05의 관련 보안/저장/브라우저/증거 경계; #12는 I2-P02/P03/P04/P05, I3-F03/F04/F05/F06/F09, I4-F01/F02/F03, I5-F03/F04/F07의 관련 계약/fixture/편입/실측/증거 경계를 재사용한다. 실제 신규 case 및 관련 failure ID/원장 링크를 각 구현 시 registry와 docs integrity에 반영. 기존 원장 ID와 결과 유지, 신규 실행/실패 해소를 주장하지 않음.

## #6 및 #12 구현 중 관찰

| ID | 원본 | 현재 검증 |
| --- | --- | --- |
| I6-F01 | [#6 실패 원장](ISSUE_6_FAILURE_ANALYSIS.md) | SQLite/HTTP, Chromium preview/dev |
| I6-F02 | [#6 실패 원장](ISSUE_6_FAILURE_ANALYSIS.md) | build 출처 지문, 로컬 origin, receipt 구조 |
| I6-F03 | [#6 실패 원장](ISSUE_6_FAILURE_ANALYSIS.md) | 편입 Gate, 실제 OS IME와 #7 후속 검증 |
| I12-F01 | [#12 실패 원장](ISSUE_12_FAILURE_ANALYSIS.md) | 중립 표 병합·CR·두 MIME 계약 |
| I12-F02 | [#12 실패 원장](ISSUE_12_FAILURE_ANALYSIS.md) | 합성 ClipboardEvent, permission 및 NetLog |
| I12-F03 | [#12 실패 원장](ISSUE_12_FAILURE_ANALYSIS.md) | tarball inventory, NOTICE 및 audits |
| I12-F04 | [#12 실패 원장](ISSUE_12_FAILURE_ANALYSIS.md) | 편입 Gate, Windows Excel 및 제품 평가 후속 검증 |
| I6-F04 | [공통 Runner preflight 원장](ISSUE_6_FAILURE_ANALYSIS.md#i6-f04-최초-두-quick-preflight-차단) | strict manifest/lock, #6/#12 재검증 |

## #6/#12 최종 검증 연결 및 잔여 회귀 (2026-12-01)

기존 Failure ID/원장 및 과거 검사 결과 유지. [#6 Work Packet](exec-plans/active/ISSUE_6.md) · [#12 Work Packet](exec-plans/active/ISSUE_12.md) · [registry](../scripts/verify/registry.mjs) · [case 목록](../scripts/verify/cases.json). 검증·구현 main `a580d389bd305614ff77e155a5d6da4fe43ca44c`.

| 기존 Failure ID | 최종 연결 / 잔여 상태 |
| --- | --- |
| I6-F01/F02/F04 | [#6 exact FULL](https://github.com/planner77/bm_webeditor/issues/6#issuecomment-7305402375) / [#12 공통 검사](https://github.com/planner77/bm_webeditor/issues/12#issuecomment-7305402243); 수정 뒤 등록된 자동 검사 성공 보고, 과거 실패·DRIFT 보존 |
| I12-F01/F02/F03 | [#12 exact FULL](https://github.com/planner77/bm_webeditor/issues/12#issuecomment-7305402243); 수정 뒤 등록된 자동 검사 성공 보고, 최초 실패 보존 |
| I6-F03 | 실제 OS IME/#7 GitHub 등록 NOT TESTED 및 후보별 #8~#11 후속, 미편입 BLOCKED |
| I12-F04 | Windows Excel/OS IME/제품 성능·점수 NOT TESTED, #13~#16/#24 후속 및 미편입 BLOCKED |

두 exact FULL은 각 25/25 task, 86/86 unit, dev/preview 각각 12/12 browser, exit 0, reuse 0. Owner 수용은 공통 범위만, 새 실행 아님. #26 FortuneSheet 보안 FAIL/실행 BLOCKED, #27 Univer 라이선스 및 #28 CKEditor GPL 편입·실행 BLOCKED/OPEN 유지. #4 v1-rev1 51그룹/220단위/100점·anchor·분모 및 F01~F12 canonical fixture, NATIVE 기준 유지. 실제 Windows Excel·OS IME·후보별 제품 점수/성능 NOT TESTED; 미편입 shell은 실엔진 PASS 아님. GHCR/운영 배포/제품 선정 미승인(N/A).


### #7/#17 상세 계획 회귀 연결 (2026-12-01, 실행 전)

[#7 I7-V01~10](architecture/FEEDBACK_REGISTRATION.md) · [Work Packet](exec-plans/active/ISSUE_7.md): #6 I6-F01/F02/F03/F04, #5 I5-F03/F04/F06/F07, #2 I2-P05, #3 I3-F03/F05/F09/F10 관련 저장/보안/접근·원격 미실측. [queue unit](../tests/unit/feedback/queue.test.mjs) 및 [feedback E2E](../tests/e2e/feedback.spec.ts) 재사용. I6-F03의 #7 실제 GitHub 등록 미실측은 Owner 승인 합성 live 근거 전 해소 아님.

[#17 I17-V01~11](architecture/TABLE_EXCHANGE.md) · [Work Packet](exec-plans/active/ISSUE_17.md): #12 I12-F01/F02/F03, #4 I4-F01/F02/F03/F04, #3 I3-F03/F04/F05/F06/F09, #5 I5-F03/F04/F07 계약/fixture/편입/증거. [contract tests](../tests/unit/contracts/adapters.test.ts) · [F11 expected](../packages/fixtures/data/v1/F11/expected.json) · [F12 expected](../packages/fixtures/data/v1/F12/expected.json) · [registry](../scripts/verify/registry.mjs). 기존 원장/ID·결과 보존. 구현 시 실제 발견 case/신규 실패 원장/영향을 연결하고 exact FULL 재검증; 지금은 계획만, 실패 해결·제품 PASS 주장 없음.

### #17 교환 계약 회귀

원격 구현 SHA `a0a8938`의 [QUICK 및 exact FULL 재검증](exec-plans/active/ISSUE_17.md#원격-main-재검증-2026-12-01)에서 기존 회귀가 통과했다. 실제 조합과 실환경은 기존 후속 Issue에서 추적한다.

#7 반영 후 `af15711`의 [#17 최종 회귀](exec-plans/active/ISSUE_17.md#최종-회귀-검증-2026-12-02)에서 FULL `--no-reuse` 25/25 통과, I17-V01~V11 발견·실행 11/11. [등록 case](../scripts/verify/cases.json)와 [공통 Runner 회귀](../tests/unit/verify/runner.test.mjs)를 대조했다. I17-F02는 source drift 없이 두 egress 검사 PASS를 추가했고 I17-F01의 실환경·실제 조합 미실행과 #26~#28 편입 Gate를 유지한다.

| ID | 원장 | 실제 검사 |
| --- | --- | --- |
| I17-F01 | [#17 실패 원장](ISSUE_17_FAILURE_ANALYSIS.md) | [합성 계약](../tests/unit/exchange/revision.test.mjs) · [Runner 및 편입 확인](../scripts/verify/registry.mjs) · 실제 조합은 #18/#19 |
| I17-F02 | [#17 실패 원장](ISSUE_17_FAILURE_ANALYSIS.md) | [Runner source event 회귀](../tests/unit/verify/runner.test.mjs) · egress.dev |

### #7 GitHub 등록 회귀

최신 main 기준 [재검증](exec-plans/active/ISSUE_7.md#최신-원격-main-기준-재검증-2026-12-01)은 기존 queue·Chromium 및 합성 등록 회귀를 추적한다. Owner는 후속 LIVE와 `AUTH_POLICY=EXISTING_ONLY`를 승인했다. I7-F01에 전용 자격 증명 부재의 과거 차단을 보존하고 I7-V09 실제 등록 PASS를 [Work Packet](exec-plans/active/ISSUE_7.md#i7-v09-live-결과-및-최종-gate)과 [합성 Issue #29](https://github.com/planner77/bm_webeditor/issues/29)에 연결한다. [#6 I6-F03 후속](ISSUE_6_FAILURE_ANALYSIS.md#i6-f03-실제-github-등록-후속-기록).

| ID | 원장 | 실제 검사 |
| --- | --- | --- |
| I7-F01 | [#7 실패 원장](ISSUE_7_FAILURE_ANALYSIS.md) | [I7-V09 수동 등록 gate](architecture/FEEDBACK_REGISTRATION.md#i7-v09-실행-상태) · [과거 차단 event](ISSUE_7_FAILURE_ANALYSIS.md#i7-v09-전용-자격-증명-착수-차단) · [해소/Owner 수용](ISSUE_7_FAILURE_ANALYSIS.md#owner_final-수용-및-재검증-연결-2026-12-02-append-only) |
| I7-F02 | [#7 실패 원장](ISSUE_7_FAILURE_ANALYSIS.md) | [기존 Queue 검사](../tests/unit/feedback/queue.test.mjs) · [실제 Chromium](../tests/e2e/feedback.spec.ts) |
| I7-F03 | [#7 실패 원장](ISSUE_7_FAILURE_ANALYSIS.md) | [정확 승인·권한·오프라인 회귀](../tests/unit/feedback/registration.test.mjs) · I7-V09 후속 |
| I7-F04 | [#7 실패 원장](ISSUE_7_FAILURE_ANALYSIS.md) | [기존 #6 privacy/receipt 및 #7 Browser 회귀](../tests/e2e/feedback.spec.ts) |

<!-- bm-final:F06:2026-12-02 -->
### #7 OWNER_FINAL 및 실패 이력 연결 (2026-12-02)

[Owner 수용 및 종료 기록](https://github.com/planner77/bm_webeditor/issues/7) · [#7 검증 결과](https://github.com/planner77/bm_webeditor/issues/7#issuecomment-7337370845) · [Work Packet](exec-plans/active/ISSUE_7.md#최종-owner_final-수용-및-종료-근거-2026-12-02). 검증된 main `ec0c57afb82883545b49ab66bff9958a859b08b0`, FULL `20261202064301-37e95626d3cb` 25/25, unit 103/103, dev/preview 각 13/13, exit 0, reuse 0. I7-F01: 과거 전용 인증 차단 이후 [실제 합성 #29](https://github.com/planner77/bm_webeditor/issues/29) CLOSED·동일 UUID 추가 생성 0으로 해소. I7-F02/F03/F04: 기존 회귀 매핑·실패 이력 유지, 최종 exact FULL 및 인증 표적 검사 16/16 연결. I6-F03의 #7 실제 합성 등록 후속은 해소되었으나 OS IME·Excel·후보별 제품 검증은 미실행 유지. [#7 원장](ISSUE_7_FAILURE_ANALYSIS.md) · [#6 후속](ISSUE_6_FAILURE_ANALYSIS.md#i6-f03-실제-github-등록-후속-기록) · [registry](../scripts/verify/registry.mjs) · [cases](../scripts/verify/cases.json). #26 FortuneSheet 보안 FAIL/실행 BLOCKED, #27 Univer 라이선스 및 #28 CKEditor GPL 편입·실행 BLOCKED/OPEN 유지. F01~F12 canonical fixture, v1-rev1 51그룹/220단위/100점 및 anchor·분모·NATIVE 기준 불변. 실제 Windows Excel·OS IME·후보 제품 기능/조합·성능·점수 NOT TESTED; 합성 shell/계약 및 #29의 성공은 해당 실측의 PASS가 아니다. GHCR/운영 배포/제품 선정 N/A(미승인).

<!-- bm-final:EXCHANGE:2026-12-02 -->
### #17 OWNER_FINAL 및 실패 이력 연결 (2026-12-02)

[Owner 수용 및 종료 기록](https://github.com/planner77/bm_webeditor/issues/17) · [최종 FULL 검증](https://github.com/planner77/bm_webeditor/issues/17#issuecomment-7339886454) · [Work Packet](exec-plans/active/ISSUE_17.md). 검증된 main `3125f3dae6c9762ee1181dd0e9e252045771e23a`, FULL `20261202084331-ab244437c5fd` EXACT/ELIGIBLE, 25/25 작업, I17-V01~V11 11/11, Vitest 103/103, dev/preview 각 13/13, exit 0, reuse 0. I17-F02의 source/index drift·egress 최초 실패 기록과 후속 재검증 연결을 유지한다. I17-F01은 실제 엔진 조합과 실환경 후속 검증 미실행 상태이며 합성 계약 성공으로 해소하지 않는다. [#17 실패 원장](ISSUE_17_FAILURE_ANALYSIS.md) · [중립 계약 검사](../tests/unit/exchange/revision.test.mjs) · [공통 Runner 검사](../tests/unit/verify/runner.test.mjs) · [registry](../scripts/verify/registry.mjs) · [cases](../scripts/verify/cases.json). #26 FortuneSheet 보안 FAIL/실행 BLOCKED, #27 Univer 라이선스 및 #28 CKEditor GPL 편입·실행 BLOCKED/OPEN 유지. 실제 엔진 조합 #18/#19는 NOT TESTED(해당 후보 편입·NATIVE/EXTENDED·법적 gate 유지). Windows Excel/OS IME #24 및 후보 제품 성능·채점 NOT TESTED. F01~F12 canonical fixture, v1-rev1 51그룹/220단위/100점, anchor·분모 및 NATIVE 기준 불변. GHCR/운영 배포/제품 선정 N/A(미승인). `AUTH_POLICY=EXISTING_ONLY` 유지, 새 자격 증명·GitHub LIVE 등록·자동화 없음.


### #8 DOC-A NATIVE 계획 회귀 연결 (2026-12-03, 실행 전)

[Work Packet/I8-V01~V15](exec-plans/active/ISSUE_8.md) · [#8 미검증 원장](ISSUE_8_FAILURE_ANALYSIS.md). 기존 I3-F03/F05/F06/F07/F08/F10, I4-F01/F02/F03/F04, I5-F03/F04/F07, I6-F01~F04, I7-F01~F04, I12-F01~F04, I17-F01/F02 재사용/영향 검토. [Foundation E2E](../tests/e2e/foundation.spec.ts), [Feedback E2E](../tests/e2e/feedback.spec.ts), [Clipboard E2E](../tests/e2e/clipboard.spec.ts), [registry](../scripts/verify/registry.mjs), [cases](../scripts/verify/cases.json), [Windows 절차](../tests/manual/windows-excel.md). 신규 ID는 계획 미실행 추적이며 실제 발견 실패/테스트 경로 및 registry는 Codex 구현 시 연결한다. I8-F01→V13/V14 (실제 Excel/IME NOT TESTED), I8-F02→V01~V12/V15 (실제 후보 기능·성능 NOT TESTED), I8-F03→V01/V11/V15 (기존 #26~#28 편입 차단). 기존 실패 및 gate 그대로, fixture/criteria/anchor/분모 불변. 실제 후보·실환경·선정 PASS 주장 없음.

### #8 구현 및 관측 회귀

| ID | 원장 | 검사와 후속 |
| --- | --- | --- |
| I8-F01 | [#8 원장](ISSUE_8_FAILURE_ANALYSIS.md) | V13/V14, [Windows Excel 및 OS IME 절차](../tests/manual/windows-excel.md), #24 |
| I8-F02 | [#8 원장](ISSUE_8_FAILURE_ANALYSIS.md) | [실제 DOC-A Chromium 검사](../tests/e2e/doc-tiptap-native.spec.ts), [Runner](../scripts/verify/registry.mjs) |
| I8-F03 | [#8 원장](ISSUE_8_FAILURE_ANALYSIS.md) | 기존 편입 검사, 번들 검사, dev/preview NetLog, #26~#28 |
| I8-F04 | [#8 개발 이벤트](ISSUE_8_FAILURE_ANALYSIS.md#개발-검증-이벤트) | strict 설치, 고지 inventory, typecheck 및 실제 테스트 discovery |
| I8-F05 | [#8 개발 이벤트](ISSUE_8_FAILURE_ANALYSIS.md#개발-검증-이벤트) | 실제 선택·history 경계/V04/V07, 피드백/V02/V10, F04 경계/V06 |
| I8-F06 | [#8 개발 이벤트](ISSUE_8_FAILURE_ANALYSIS.md#개발-검증-이벤트) | F01/F03/F04/F05, V03/V05/V06의 손실 관측, #13 및 #24 |

- I8-F07 · [QUICK 최초 실패](ISSUE_8_FAILURE_ANALYSIS.md#quick-최초-회귀-및-대형-원본-저장-한도) · [Foundation cancel](../tests/e2e/foundation.spec.ts) 및 [V04/V10](../tests/e2e/doc-tiptap-native.spec.ts).
- I8-F08 · [대형 초안 한도](ISSUE_8_FAILURE_ANALYSIS.md#quick-최초-회귀-및-대형-원본-저장-한도) · [V12 브라우저 계측·복구](../tests/e2e/doc-tiptap-native.spec.ts).
- I8-F09 · [FULL 중 Git index 감시 이벤트](ISSUE_8_FAILURE_ANALYSIS.md) · [Runner source/index 감시 회귀](../tests/unit/verify/runner.test.mjs).

[최종 #8 결과](benchmark/doc-tiptap-native/RESULTS.md) · FULL `20261202154933-d7d3d49dd12f` EXACT 25/25. I8-F06 및 I8-F08 후보 손실과 I8-F01 수동 미검증을 유지한다. 자동 결과의 근거와 fixture 지문은 [Work Packet](exec-plans/active/ISSUE_8.md#최종-full-및-owner-검토)에 연결한다.

[Owner 기준선 수용](exec-plans/active/ISSUE_8.md#owner-결정--로컬-native-기준선-수용-2026-12-03) · I8-F06/I8-F08 관측 손실과 I8-F01 수동 미검증을 유지한다. 원격 반영·Issue 종료 보류.

[I8-F01 실환경 재확인 및 인계](ISSUE_8_FAILURE_ANALYSIS.md#i8-f01-실환경-전제조건-재확인-2026-12-03) · [별도 Windows PC 실행 범위](exec-plans/active/ISSUE_8.md#재검증-및-별도-windows-pc-인계). V13/V14 NOT TESTED.

[Owner 승인된 #8 반영 범위](exec-plans/active/ISSUE_8.md#10-owner-승인-기준선-범위로-반영-및-종료). I8-F01 실제 Excel·IME NOT TESTED → [#24](https://github.com/planner77/bm_webeditor/issues/24). I8-F06/I8-F08 및 제품 선정 Gate 유지.


### #13 DOC-A EXTENDED 상세 계획 회귀 연결 (2026-12-04, 실행 전)

[Work Packet/I13-V01~V17](exec-plans/active/ISSUE_13.md) · [미검증 원장](ISSUE_13_FAILURE_ANALYSIS.md) · [비교 계획](benchmark/doc-tiptap-extended/PLAN.md). #8 I8-F01~F09 원래 손실/실패·기준선, #12 I12-F01~F04, #17 I17-F01/F02, #6/#7·#3/#4/#5·#23 기존 회귀 보존. [NATIVE E2E](../tests/e2e/doc-tiptap-native.spec.ts) · [Clipboard E2E](../tests/e2e/clipboard.spec.ts) · [Feedback E2E](../tests/e2e/feedback.spec.ts) · [Runner](../scripts/verify/registry.mjs) · [cases](../scripts/verify/cases.json) · [수동 절차](../tests/manual/windows-excel.md). I13-F01→V03~09/V13, I13-F02→V11/V14, I13-F03→V15/V16, I13-F04→V01/V02/V12/V13/V17, I13-F05→V10/V17. 신규 registry/cases/docs checker 및 실제 test/발견 실패 매핑은 구현 시 등록; 지금은 NOT TESTED. #8 승인과 #13 manualRequired 분리; #26~#28 기존 상태, fixture/criteria/분모/8h 한도 유지. 후보 실측·선정·게시 성공 주장 없음.

### #13 DOC-A EXTENDED 구현 회귀

| ID | 원장 | 실제 연결 |
| --- | --- | --- |
| I13-F01 | [#13 원장](ISSUE_13_FAILURE_ANALYSIS.md) | V03~V09/V13 [EXTENDED Chromium](../tests/e2e/doc-tiptap-extended.spec.ts), #12 및 #17 계약 |
| I13-F02 | [#13 원장](ISSUE_13_FAILURE_ANALYSIS.md) | V11/V14 탭 초안과 F10 쌍대 측정, [#8 기준선](benchmark/doc-tiptap-native/RESULTS.md) |
| I13-F03 | [#13 원장](ISSUE_13_FAILURE_ANALYSIS.md) | V15/V16 [Windows 수동 절차](../tests/manual/windows-excel.md), #24 |
| I13-F04 | [#13 원장](ISSUE_13_FAILURE_ANALYSIS.md) | V01/V02/V12/V13/V17 [모드 격리](../scripts/check-foundation.mjs), [피드백](../tests/unit/feedback/queue.test.mjs), egress dev/preview |
| I13-F05 | [#13 원장](ISSUE_13_FAILURE_ANALYSIS.md) | V10/V17 문서 구조·개요, [Runner 계약](../tests/unit/verify/runner.test.mjs), [검증 등록](../scripts/verify/registry.mjs) |

[#13 FULL 실제 검증](exec-plans/active/ISSUE_13.md#10-full-검증-개발-노력-및-owner-결정) `20261203155733-fd49338cbc59` EXACT 25/25. 권한 및 합성 조합 저장 경합의 최초 실패와 재검증 근거를 원장에 보존한다. V15/V16은 별도 NOT TESTED로 추적한다. [모드별 결과](benchmark/doc-tiptap-extended/RESULTS.md)


### #20 DOC-A 부분 착수 DRAFT (2026-12-04)
[Work Packet](exec-plans/active/ISSUE_20.md) · [미검증 원장](ISSUE_20_FAILURE_ANALYSIS.md). I20-F01/F02→V01~V12; I20-F03→#14/#28 admission; I20-F04→V10/V12/#24; I20-F05→V11 cumulative effort. [초기 파일 byte probe 테스트](../tests/unit/document-export-asset-probe.test.ts) V07 제안, Vitest/actual discovery/registry 미실행. 기존 회귀 유지, 구현 시 mapping 등록. DRAFT_NOT_VERIFIED; 전체 AC 및 main/close gate 미충족.

I20-F06 → base drift check, exact runner/source integrity (V12); #23 documentation-only non-overlap reconciliation, no actual project PASS.

- [I20-F01](ISSUE_20_FAILURE_ANALYSIS.md), [I20-F02](ISSUE_20_FAILURE_ANALYSIS.md), [I20-F06](ISSUE_20_FAILURE_ANALYSIS.md) → [정확 실행 및 등록](exec-plans/active/ISSUE_20.md) · [Runner 계약 테스트](../tests/unit/verify/runner.test.mjs).
- [I20-F03](ISSUE_20_FAILURE_ANALYSIS.md) → #14/#28 편입 차단, [bundle과 원격 Gate](../scripts/verify/registry.mjs).
- [I20-F04](ISSUE_20_FAILURE_ANALYSIS.md) → [파일 작업의 합성 IME 검사](../tests/e2e/document-export.spec.ts)와 [#24 실환경 절차](../tests/manual/windows-excel.md).
- [I20-F05](ISSUE_20_FAILURE_ANALYSIS.md) → [DOC-A 누적 노력 기록](exec-plans/active/ISSUE_20.md).
- [I20-F07](ISSUE_20_FAILURE_ANALYSIS.md), [I20-F08](ISSUE_20_FAILURE_ANALYSIS.md) → [PNG 헤더 검사](../tests/unit/document-export-asset-probe.test.ts), [F02/F06/F12 및 파일 UX 브라우저 회귀](../tests/e2e/document-export.spec.ts), [#20 비교 결과](benchmark/export/RESULTS.md).
- [I20-F09](ISSUE_20_FAILURE_ANALYSIS.md#i20-f09--첫-quick에서-source-이벤트-검출) → [runner source watch·seal 회귀](../tests/unit/verify/runner.test.mjs), [#20 후속 실행](exec-plans/active/ISSUE_20.md).
- [I20-F10](ISSUE_20_FAILURE_ANALYSIS.md) → [브라우저 등록 목록](../scripts/verify/cases.json), [등록·discovery 오류 회귀](../tests/unit/verify/runner.test.mjs).
- [#20 최종 자동 검증](exec-plans/active/ISSUE_20.md#최종-로컬-검증-및-반영-판정)에서 등록된 기존 및 신규 회귀를 모두 실행했다. I20-F03/F04/F05와 실제 OS 디스크 quota 결과는 [원장](ISSUE_20_FAILURE_ANALYSIS.md#재검사-및-미검증-상태)에 남긴다.

- [I23-F06](ISSUE_23_FAILURE_ANALYSIS.md#i23-f06-compose-환경변수-분리-후-docker-실검증-미실행-2026-12-04) → [Compose 환경변수 계약](exec-plans/active/ISSUE_23.md#compose-환경변수-분리-2026-12-04), 기존 [컨테이너 smoke](../scripts/container-smoke.mjs). 정적 계약 동등성/Git 제외 PASS, 실제 Compose config·실행·재시작/보존 NOT TESTED. 기존 검증 삭제·대체 없음.
- [I23-F06 Docker 재검증](ISSUE_23_FAILURE_ANALYSIS.md#i23-f06-22-이미지-및-compose-재검증) → [#22 릴리스 및 Compose 검증](exec-plans/active/ISSUE_23.md#22-doc-a-게시-및-로컬-운영-반영), [컨테이너 smoke](../scripts/container-smoke.mjs). 다섯 필수 환경변수, 격리 저장·재생성 복원 및 운영 digest를 확인했다.
## #22 DRAFT_NOT_VERIFIED
[Work Packet](exec-plans/active/ISSUE_22.md) · [Ledger](ISSUE_22_FAILURE_ANALYSIS.md) · [Comparison](benchmark/output/PLAN.md). I22-F01→V08 runner; F02→V04/V06/V07 browser; F03→V05 SVG; F04→#14/#28; F05→V03/V06/V07/V08; F06→V08 cumulative effort. [Proposed unit test](../tests/unit/document-export-page-plan.test.ts) V02 (Vitest NOT TESTED). Preserve I8/I13/I17/I20 and existing regressions; actual registry/case mapping and exact runner pending. No PASS for candidate output.

I22-F07 → V08 latest main drift/ancestry/exact verification; [Work Packet](exec-plans/active/ISSUE_22.md#base-drift-reconciliation).

- [I22-F01](ISSUE_22_FAILURE_ANALYSIS.md), [I22-F07](ISSUE_22_FAILURE_ANALYSIS.md) → [exact 소스·Runner](exec-plans/active/ISSUE_22.md).
- [I22-F02](ISSUE_22_FAILURE_ANALYSIS.md), [I22-F03](ISSUE_22_FAILURE_ANALYSIS.md), [I22-F05](ISSUE_22_FAILURE_ANALYSIS.md), [I22-F08](ISSUE_22_FAILURE_ANALYSIS.md) → [PDF/SVG/발표 브라우저](../tests/e2e/document-output.spec.ts), [출력 페이지 plan](../tests/unit/document-export-page-plan.test.ts), [수동 PDF/IME](../tests/manual/document-output.md).
- [I22-F04](ISSUE_22_FAILURE_ANALYSIS.md), [I22-F06](ISSUE_22_FAILURE_ANALYSIS.md) → [편입 상태·누적 노력](exec-plans/active/ISSUE_22.md).
- [#22 최종 FULL](exec-plans/active/ISSUE_22.md#실제-quick-및-최종-full)에서 #20, NATIVE/EXTENDED, 피드백 및 Clipboard 회귀를 포함해 새 PDF/SVG/발표 검사를 실행했다. [관측 결과](benchmark/output/RESULTS.md)와 [미실행 원장](ISSUE_22_FAILURE_ANALYSIS.md#로컬-재검사-결과)을 연결한다.

- [I22-F07 최신 main 재검사](ISSUE_22_FAILURE_ANALYSIS.md) → [DOC-A FULL 및 통합 판정](exec-plans/active/ISSUE_22.md#최신-main-기준-full-및-통합-판정). I22-F02/F05 실제 Windows PDF·IME는 [#24](https://github.com/planner77/bm_webeditor/issues/24#issuecomment-7465176396), I22-F04 DOC-B는 [#31](https://github.com/planner77/bm_webeditor/issues/31)로 이관했다.

## #32 제품/빌드 식별 (2026-12-08, DRAFT_NOT_VERIFIED)

[원장 I32-F01~F05](ISSUE_32_FAILURE_ANALYSIS.md) · [Work Packet I32-V01~V12](exec-plans/active/ISSUE_32.md). I32-F01 → V01/V09 [순수 검증기](../scripts/build-info.mjs), [Vitest 초안](../tests/unit/build-info/metadata.test.mjs), pinned actual runner. I32-F02 → V02~07/V09 기존 build marker, feedback, admission, E2E/egress. I32-F03 및 I32-F05 → V08~10 실제 Docker/OCI/registry/admission/negative checks. I32-F04 → V10/V12 권한·source·worktree 안전 검증. 위 항목은 인계 당시 기록이다. 실제 registry/cases/docs checker 매핑과 최종 FULL은 아래 연결을 따른다. 기존 원장 및 #26~#28/#24 gate 유지.

- I32-F06 → [원장](ISSUE_32_FAILURE_ANALYSIS.md#로컬-구현-중-최초-실패), [Chromium 빌드 정보 회귀](../tests/e2e/build-version.spec.ts), `static.types`, `e2e.dev`, `e2e.preview`.
- I32-F07 → [원장](ISSUE_32_FAILURE_ANALYSIS.md#로컬-구현-중-최초-실패), [Vitest 설정](../vitest.config.ts), `unit.all`.
- I32-F08 → [원장](ISSUE_32_FAILURE_ANALYSIS.md#로컬-구현-중-최초-실패), [Chromium 빌드 정보 회귀](../tests/e2e/build-version.spec.ts), `e2e.dev`, `e2e.preview`.
- I32-F09 → [원장](ISSUE_32_FAILURE_ANALYSIS.md#로컬-구현-중-최초-실패), [Chromium 빌드 정보 회귀](../tests/e2e/build-version.spec.ts), `e2e.dev`, `e2e.preview`.
- I32-F10 → [원장](ISSUE_32_FAILURE_ANALYSIS.md#로컬-구현-중-최초-실패), `docs.integrity`, `admission.gates`. #26~#28의 OPEN 및 차단 판정은 유지하고 갱신된 원격 본문을 정확 해시로 대조한다.
- I32-F11 → [원장](ISSUE_32_FAILURE_ANALYSIS.md#로컬-구현-중-최초-실패), `license.inventory`, `unit.all`의 기존 I17-V10, dev/preview 및 격리 Runner 감시. 검사 타임아웃과 라이선스 조건을 유지한다.

#32의 `20261207234521-43f72f266b5c` FULL EXACT에서 관련 자동 회귀를 재실행했다. Docker/OCI 음성 검사는 [#32 별도 제공물 검증](exec-plans/active/ISSUE_32.md#6-최종-검증과-게시-영수증)에 연결한다. #26~#28 원래 편입 판정과 #24 실환경 미실행을 보존한다.

- #32 운영 재검사에서 실제 Compose 설정·백업 복원·Chromium 운영 smoke를 확인했다. SQLite 영속 회귀는 별도 합성 볼륨에서 실행했다. [#32 운영 배포 영수증](exec-plans/active/ISSUE_32.md#7-로컬-운영-배포-및-owner-final)

## #40 V03 저장 계약 (2026-12-20)

- [I40-N01](ISSUE_40_FAILURE_ANALYSIS.md) → [V03-01~13 / AC1~4](exec-plans/active/ISSUE_40.md), [저장 상세](architecture/SOLO_40_PERSISTENCE.md), 기존 [Solo registry](../solo/verify.mjs), [저장 회귀](../solo/test.mjs), [Docker](../solo/check-docker.py). [V03 저장 검사](../solo/tests/persistence/v03.test.mjs)와 [브라우저](../solo/tests/persistence/browser.py)를 등록했다. 로컬 실행 결과는 작업 기록 참조.
- [I40-B01](ISSUE_40_FAILURE_ANALYSIS.md) → [Work Packet](exec-plans/active/ISSUE_40.md) 원격 설정/Owner 승인 범위. 이전 설정 확인 기록을 이번 문서에 한해 사용한다.
- [I40-F01 · I40-F02 · I40-F03 · I40-F04](ISSUE_40_FAILURE_ANALYSIS.md) → [V03 Node](../solo/tests/persistence/v03.test.mjs). F01은 03/04 R1·S1, F02는 04/10 태그·재해 복원·영수증, F03은 04 rich 크기, F04는 01/05/07 중단 저널·잠금. [실제 4 KiB Docker 검사](../solo/check-docker.py)와 [초안·재로그인](../solo/tests/persistence/browser.py) 포함.
- [I40-F05](ISSUE_40_FAILURE_ANALYSIS.md) → [V03-12](exec-plans/active/ISSUE_40.md) Syft CycloneDX 유형별 대조와 Grype 재스캔.
- [I40-N02](ISSUE_40_FAILURE_ANALYSIS.md) → [DB 세대와 운영 이미지 선택](../solo/OPERATIONS.md), [V03-01 v0 기동 거부](../solo/tests/persistence/v03.test.mjs). [#41 격리 리허설](exec-plans/active/ISSUE_41.md) 이후 [#48 실제 이전](exec-plans/active/ISSUE_48.md#030-운영-전환) 완료. [#40 Owner FINAL](exec-plans/active/ISSUE_40.md).


## #41 V04/V05 이전·복귀 (2026-12-20)
- [I41-N01](ISSUE_41_FAILURE_ANALYSIS.md) → [V04-01~07/V05-01~07](exec-plans/active/ISSUE_41.md), [상세 계약](architecture/SOLO_41_MIGRATION_TOOL.md). [Solo 검사 목록](../solo/verify.mjs)과 [Docker 검사](../solo/check-docker.py)에 등록했다.
- I40-F02/F03 → V04-02/03 태그/원본 타입 및 한도, V05-03/05 링크 폐기·receipt 보존; I40-F04 → V04-04/05,V05-01/02 실제 kill/잠금/hot v0/저널; I40-F05 → V05-06 공급망. I38-F01~03/B01~04, I39-B01/F01~02, I33-F04/I34-B01 → V04-02/06/07, V05-03/06 기존 oracle/codec/backup 및 브라우저/오프라인 회귀. [#40 원장](ISSUE_40_FAILURE_ANALYSIS.md) 변경 없음.
- [I41-B01](ISSUE_41_FAILURE_ANALYSIS.md) → #36 실제 호출 선행 및 V05-07 [독립 QA](exec-plans/active/ISSUE_36.md); [I41-B02](ISSUE_41_FAILURE_ANALYSIS.md) → 문서 원격 게이트/후속 local 확인. [I41-N02](ISSUE_41_FAILURE_ANALYSIS.md) → [운영 가이드](../solo/OPERATIONS.md) 및 [#48 운영 전환 완료](exec-plans/active/ISSUE_48.md#030-운영-전환). 기존 #24 및 #26~28 유효.
- [I41-F01](ISSUE_41_FAILURE_ANALYSIS.md) → [V04-01~07](../solo/tests/migration/v04.py), [독립 검증](../solo/migration/oracle.mjs), [D1/M1/M2/S1](../solo/tests/migration/fixture.py).
- [I41-F02 · I41-F03](ISSUE_41_FAILURE_ANALYSIS.md) → [V05-01/02](../solo/tests/migration/v05.py), [tmpfs](../solo/tests/migration/space.py), [SIGKILL](../solo/tests/migration/worker.py).
- [I41-F04 · I41-F05](ISSUE_41_FAILURE_ANALYSIS.md) → [V05-02~05](../solo/tests/migration/v05.py), [공유·영수증](../solo/tests/migration/continuity.mjs), [고정 이미지](../solo/tests/migration/images.py), [이전 후 브라우저](../solo/tests/migration/browser_check.py).
- [I41-F06](ISSUE_41_FAILURE_ANALYSIS.md) → [실습 절차](../solo/OPERATIONS.md), [V05-06](../solo/verify.mjs) 동일 소스 독립 checkout 재검사.
- [I41-F07](ISSUE_41_FAILURE_ANALYSIS.md) → [단계별 오류 대응](../solo/OPERATIONS.md), [V05-01/02/05](../solo/tests/migration/v05.py) 대상 충돌·기록 누락·출력 변경.

## #37 서식 편집기와 소비자

[실패·재검사 원장](ISSUE_37_FAILURE_ANALYSIS.md) · [상위 기록](exec-plans/active/ISSUE_37.md)

| ID | 범위 | 현재 검사 |
|---|---|---|
| I37-B01 / I37-F03 | #42 / #46 | [V06 계약과 역순 셀](../solo/tests/editor/contract.mjs) · [lock 및 등록](../solo/verify.mjs) |
| I37-F01 / I37-F07 | #44 | [V08 영수증·초안 경합](../solo/tests/editor/contracts.test.mjs) · [확장 DB 복귀](../solo/tests/migration/v05.py) |
| I37-F02 / I37-B02 / I37-F04 | #43 / #47 | [재로그인·IME](../solo/tests/editor/browser.py) · [서비스 분리·해제](../solo/tests/editor/host.py) |
| I37-F05 / I37-F09 / I37-N01 | #45 / #46 | [V09·V10 표와 공개](../solo/tests/editor/browser.py) · [셀 좌표](../solo/tests/editor/contract.mjs) · [#24 실측](../tests/manual/windows-excel.md) |
| I37-F06 / I37-F08 / I37-F10 | #44 / #45 / #49 | [응답 지연·M2·공유 스크롤](../solo/tests/editor/browser.py) · [M2](../solo/tests/model/m2.json) |

## #48 통합 인수

[실패 원장](ISSUE_48_FAILURE_ANALYSIS.md) · [실행과 재검사](exec-plans/active/ISSUE_48.md)

| ID | 범위 | 현재 검사 |
|---|---|---|
| I48-F01 | D1 봉인·쓰기 전후 복귀 | [전환과 대조](../solo/tests/integration/v12.py) |
| I48-F02 / I48-N01 | Windows 공개 표시와 실환경 경계 | [임시 프로필](../solo/tests/integration/windows.py) · [#24](../tests/manual/windows-excel.md) |
| I48-F03 | WAL·저널 및 API 경계 | [검사 모드](../solo/tests/integration/readonly.test.mjs) · [호스트](../solo/tests/migration/images.py) · [마운트와 거부](../solo/tests/integration/v12.py) |
| I48-P01 | S1 장문 지연 | [M1·S1·서식·힙](../solo/tests/integration/perf.py) · [판정표](exec-plans/active/ISSUE_48.md#성능-측정-방법) |
| I48-P01 후속 | 최초 조회·검색·입력·재로그인 | [권한·압축](../solo/tests/integration/workspace.test.mjs) · [10만 자·초안](../solo/tests/integration/long_text.py) · [IME](../solo/tests/editor/browser.py) |
| I48-B01 | A안 실행 중단·재검증 | [전체 등록부](../solo/verify.mjs) · [실행 기록](exec-plans/active/ISSUE_48.md#ac4-a안--장문-성능-개선-계획) |
| I48-F04 | V13 전체 화면 진입 직후 종료와 포커스 복귀 | [실제 Chromium](../solo/tests/editor/browser.py) · [호스트 격리](../solo/tests/editor/host.py) |
| I48-F05 / I48-P01 추가 | 소유자·공유 탭 분리와 저장 재시도 | [#48 원장](ISSUE_48_FAILURE_ANALYSIS.md#i48-f05--ac2-공유-탭-회귀-검사-준비) · [탭별 요청·이동 취소](../solo/tests/integration/long_text.py) · [목록 실패·영수증](../solo/tests/integration/workspace.test.mjs) |
| I48-P01 정밀 진단 | S1 키 이벤트·레이아웃·프레임 간격 | [#48 원장](ISSUE_48_FAILURE_ANALYSIS.md) · [계측](../solo/diagnostics/input_trace.py) · [경계 검사](../solo/diagnostics/test_input_trace.py) |
| I48-F06 | S1 첫 포커스에서 본문 맨 아래 이동 | [#48 원장](ISSUE_48_FAILURE_ANALYSIS.md#i48-f06--ac4-장문-최초-포커스-시-끝으로-이동) · [포커스 전후와 재인증 선택](../solo/tests/integration/long_text.py) |
| I48-F07 / I48-P01 | 초기 로그인 포커스와 M1 본문 위치 | [#48 원장](ISSUE_48_FAILURE_ANALYSIS.md#i48-f07--ac4-최초-인증-화면과-첫-글자-입력-시-위치-변경) · [대기·실패·좁은 화면·접근성](../solo/tests/integration/long_text.py) |
| I48-F08 | 최초 표시 계측과 다중 스레드 합성 | [#48 원장](ISSUE_48_FAILURE_ANALYSIS.md#i48-f08--시작-구간-단위-검사-데이터-생성-오류) · [시작 구간 검사](../solo/diagnostics/test_input_trace.py) |
| I48-F09 / I48-P01 | 첫 표시 지역화·파싱과 부하 진단 | [#48 원장](ISSUE_48_FAILURE_ANALYSIS.md#i48-f09--a안-예비-계측-도구의-인자-및-모듈-충돌) · [계측](../solo/diagnostics/test_input_trace.py) · [지역화](../solo/tests/integration/workspace.test.mjs) · [입력 전후](../solo/tests/integration/long_text.py) |
| I48-F10 | 보관본 복호화 및 복귀 이미지별 읽기 경계 | [실패와 재검사](ISSUE_48_FAILURE_ANALYSIS.md#i48-f10--운영-전환-사전-보관과-복귀-점검) · [운영 대조](exec-plans/active/ISSUE_48.md#030-운영-전환) · [격리 V12](../solo/tests/integration/v12.py) |

## #50 BM Solo AI P0

| 원장 | 검사·fixture와 Issue |
|---|---|
| [I51-F01~03](ISSUE_51_FAILURE_ANALYSIS.md) | [#51](exec-plans/active/ISSUE_51.md) · [모델과 전송](../solo/tests/ai/profiles.test.mjs) · [키보드](../solo/tests/ai/browser.py) · [Compose와 CA](../solo/tests/ai/compose.py) |
| [I52-N01](ISSUE_52_FAILURE_ANALYSIS.md) | [#52](exec-plans/active/ISSUE_52.md) · [버전·문맥 64조합과 스키마 변형](../solo/tests/ai/context.test.mjs) |
| [I53-F01~02](ISSUE_53_FAILURE_ANALYSIS.md) | [#53](exec-plans/active/ISSUE_53.md) · [저장본·세션 경합](../solo/tests/ai/tools.test.mjs) · [호출·결과 한도](../solo/tests/ai/negative.test.mjs) |
| [I54-F01~09](ISSUE_54_FAILURE_ANALYSIS.md) | [#54](exec-plans/active/ISSUE_54.md) · [범위와 적용](../solo/tests/ai/selection.py) · [한도](../solo/tests/ai/budget.test.mjs) · [비용](../solo/tests/ai/perf.py) |
| [I50-N01](ISSUE_50_FAILURE_ANALYSIS.md) | [Epic](exec-plans/active/ISSUE_50.md) · [통합](../solo/tests/ai/integration.py) · [검증 매트릭스](architecture/SOLO_50_AI_VALIDATION.md) |
| [I50-D01~04](ISSUE_50_FAILURE_ANALYSIS.md) | [#50 운영 전환](exec-plans/active/ISSUE_50.md#owner-수용과-로컬-전환) · [v1 스키마](../solo/schema.mjs) · [복원](../solo/backup.mjs) · [Docker 회귀](../solo/check-docker.py) |

## Solo AI 후속 회귀

| 원장 | 검사와 Issue |
|---|---|
| [I55-F01~03](ISSUE_55_FAILURE_ANALYSIS.md) | [#55](exec-plans/active/ISSUE_55.md) · [제안](../solo/tests/ai/proposal.test.mjs) · [편집 이력](../solo/tests/ai/proposal.py) |
| [I56-F01~04](ISSUE_56_FAILURE_ANALYSIS.md) | [#56](exec-plans/active/ISSUE_56.md) · [버전·근거](../solo/tests/ai/evidence.test.mjs) · [UI](../solo/tests/ai/integration.py) |
| [I57-F01~02·N01](ISSUE_57_FAILURE_ANALYSIS.md) | [#57](exec-plans/active/ISSUE_57.md) · [검색 품질](../solo/tests/ai/related.test.mjs) · [승인](../solo/tests/ai/evidence.test.mjs) |
| [I58-F01~02](ISSUE_58_FAILURE_ANALYSIS.md) | [#58](exec-plans/active/ISSUE_58.md) · [MCP](../solo/tests/ai/host-mcp.test.mjs) · [호스트](../solo/tests/ai/host-browser.py) |

## BM Solo 0.4.0 릴리스

[15건 Owner FINAL · 2026-12-21](exec-plans/active/ISSUE_59.md#2026-12-21-인수-검토) · I33-N01과 I59-N01의 실제 사내 연결, I37-N01과 I48-N01의 Windows Excel·한글 IME는 미검증이다. [현장 확인 절차](../tests/manual/windows-excel.md#48-solo-운영-환경-피드백)를 따른다. #36의 사용자 PC 자동 적용, 별도 장비 복구, 운영 장애 주입과 현장 UAT도 미검증이다. #24·#26~28의 판정과 편입 제한은 유지한다.

| 원장 | 검사와 Issue |
|---|---|
| [I59-F01~05·R01·N01](ISSUE_59_FAILURE_ANALYSIS.md) | [#59 릴리스 및 로컬 전환](exec-plans/active/ISSUE_59.md) · [화면 버전](../solo/browser.py) · [격리 Docker](../solo/check-docker.py) · [전체 회귀](../solo/verify.mjs) · [운영 지침](../solo/OPERATIONS.md#040-받기와-실행-검증) |

## 2026-12-22 Solo 후속 로컬 개발판

| 원장 | 검사와 Issue |
|---|---|
| [I64-N01·F01~02](ISSUE_64_FAILURE_ANALYSIS.md) | [#64](exec-plans/active/ISSUE_64.md) · [계층과 이동](../solo/tests/integration/organize.py) · [다섯 폭과 경계선](../solo/tests/integration/p0.py) |
| [I66-N01](ISSUE_66_FAILURE_ANALYSIS.md) | [#66](exec-plans/active/ISSUE_66.md) · [제목과 팝오버](../solo/tests/integration/organize.py) · [표](../solo/tests/editor/browser.py) · [호스트](../solo/tests/editor/host.py) |
| [I67-N01·F01~04](ISSUE_67_FAILURE_ANALYSIS.md) | [#67](exec-plans/active/ISSUE_67.md) · [파일·공유·복원](../solo/tests/integration/organize.py) · [격리 Compose](../solo/check-docker.py) · [오프라인 반입](../solo/README.md) |

## 0.6.0 정식 전환

[I64-R01](ISSUE_64_FAILURE_ANALYSIS.md) · [I66-F01](ISSUE_66_FAILURE_ANALYSIS.md) · [I67-R01](ISSUE_67_FAILURE_ANALYSIS.md) · [결과 및 잔여 범위](exec-plans/active/ISSUE_64.md#060-검증과-운영-전환). [IBus 검사](../solo/tests/editor/browser.py)는 다른 편집기 검사와 포트를 분리한다. [그림·트리 검사](../solo/tests/integration/organize.py), [상태·복원](../solo/check-docker.py), [통합 검사](../solo/verify.mjs).


## 0.7.0 Solo 후속 검증 계획

[공통 계획](architecture/SOLO_66_68_070.md) · [#66 I66-V01~06](exec-plans/active/ISSUE_66.md) · [#68 I68-V01~06](exec-plans/active/ISSUE_68.md) · [#68 신규 원장](ISSUE_68_FAILURE_ANALYSIS.md). I60-F01 기존 [Owner FINAL 수용 근거](exec-plans/active/ISSUE_60.md), I66-N01/F01 보존. 신규 검증은 NOT TESTED. 실제 #24 및 #26~28 미검증 유지.

### 0.7.0 회귀 연결

- [I66-F02~04](ISSUE_66_FAILURE_ANALYSIS.md) → [#66](exec-plans/active/ISSUE_66.md#070-통합-결과) · [메뉴와 IME](../solo/tests/editor/browser.py) · [호스트](../solo/tests/editor/host.py).
- [I68-F01~04](ISSUE_68_FAILURE_ANALYSIS.md) → [#68](exec-plans/active/ISSUE_68.md#070-통합-결과) · [v2](../solo/tests/model/notes.json) · [미주·선택](../solo/tests/integration/notes.py) · [이미지 복구](../solo/tests/integration/organize.py) · [버전 복원](../solo/tests/integration/upgrade.py).
