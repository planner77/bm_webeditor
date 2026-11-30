# Issue #2 Work Packet — 기술·라이선스·평가 계약

- Issue: [#2](https://github.com/planner77/bm_webeditor/issues/2), Epic #1; base SHA `54820e1b8aea7933de5cd2217155d830cb73997e`.
- 상태: **D1~D10 OWNER_FINAL 수용 완료 / 수동 종료 승인**. 실제 종료 상태는 [Issue #2](https://github.com/planner77/bm_webeditor/issues/2) 원본. 최신 상태 §9; 이전 섹션은 이력.
- 근거: [조사](https://github.com/planner77/bm_webeditor/issues/2#issuecomment-7282212407), [Owner 승인](https://github.com/planner77/bm_webeditor/issues/2#issuecomment-7282401533).
- 원본: [ADR-0001](../../architecture/ADR-0001-technology-and-oss.md), [CRITERIA v1](../../benchmark/CRITERIA.md), [DESIGN](../../../DESIGN.md), [AGENTS](../../../AGENTS.md), [README](../../../README.md), [PLAN](PLAN.md).
- workflow_mode: 기본 LOCAL_ONLY 후속 실행; 이번에는 Owner 요청에 따른 ChatGPT의 GitHub 문서 갱신. handoff branch 없음. execution_mode=SINGLE(계약/문서 단일 writer, 하위 agent 0). 실제 모델/effort/토큰/elapsed/요약량 계측 UNKNOWN(런타임 계측 수단 없음). 별도 Agent 호출 없음.
- 위험 HIGH(라이선스·평가 계약·지침). UI_POLICY_RESULT=N/A(문서만, 앱 미존재).
- REUSE_DECISION: 기존 R01~R17/F01~F12/UX-01~09/100점·AGENTS·PLAN 재사용; 별도 경쟁 평가 원본이나 중복 정책 생성 금지. ADR·criteria는 승인 세부 원본, 루트 문서는 요약·링크. 기존 제품 코드/lockfile/fixture/test/회귀 원장 없음(기준 tree).
- TEST_LIFECYCLE_REVIEW: 기존 문서/Issue 계약 및 링크/합계/정책 정합성 검사부터 수행. 실행 코드/테스트 harness 없음; 실제 설치, 전이 의존성·보안, Excel/성능 미실행을 테스트 통과로 표시하지 않는다. #5에서 정식 runner 구성.

## 1. 결정
| ID | 승인 |
| --- | --- |
| D1 | 제안 exact 기술·엔진 버전 최초 검증 |
| D2 | 자체 공통 코드 MIT 방향, CKEditor 결합 경계 별도 GPL 검토 |
| D3 | GPL 준수 독립 비교, 운영 제공/통합은 라이선스 확인 후 |
| D4 | 제안 100점·필수 gate·수식/tolerance; 90% 스타일은 목표/감점 |
| D5 | 제안 성능 목표·동일 노력 한도 |
| D6 | Windows 11 실제 사내 Excel + Edge/Chrome 환경 제공 가능 |
| D7 (추가 요구 기록; 별도 옵션 아님) | 주요 결정/아키텍처/평가기준/실제 평가 결과를 GitHub에 지속 보존; AGENTS §1/3 준수 |

D2/D3는 권리자/법무 승인이나 LICENSE 발급이 아니다. D6은 장비 제공 가능 확인이며 정확한 환경 또는 테스트 PASS 아님. 기존 AGENTS 검증/보안/원격 쓰기 정책 유지.

## 2. Scope / non-scope / 소유권
이번 요청: 승인된 결정 기록, ADR/criteria, README/DESIGN/AGENTS/PLAN, Issue Work Packet 및 미검증/회귀 인덱스 갱신. 단일 writer. 문서 내 근거, 버전 제안, 100점/세부 배분, 검증 상태의 정합성 확인. #2의 실제 패키지 설치/전이 라이선스/보안 점검은 별도 잔여 작업, 후보 최소 앱 구현 #3 및 실제 기능/실환경 평가 후속 Issue 범위. 운영 DB/제품 구현·최종 선정·GHCR/운영 배포·Issue 종료·LICENSE 발급은 이번 요청 범위 외.

## 3. AC와 검증 상태
| Issue AC | 이번 근거 | 상태/잔여 |
| --- | --- | --- |
| 1 패키지/버전/license/출처/제외/폐쇄망/차단 | ADR-0001 및 조사 댓글 | 제안/승인 기록; npm exact install/peer/build/lock/SBOM 및 전이 license/security NOT TESTED |
| 2 rubric/분모/gate/UNKNOWN/예산/환경 | CRITERIA v1, Owner D4~D6 | 승인된 상위 계약 기록; #4에서 observable anchor/case/분모 고정, 실제 장비 상세 UNKNOWN |
| 3 확정/미확정 및 결합 차단 | ADR/Owner 기록 | 결정 기록; 권리자/회사 정책 및 필요 법무 확인 BLOCKED |
| 4 lifecycle/검증/반영/FINAL | AGENTS 및 이번 문서 범위 검산 | 문서 변경만; 전체 Issue LOCAL_VERIFIED/FINAL 아님, 종료 승인 없음 |
| 5 Work Packet/원장/검증 출처/비용 | 본 문서·[원장](../../ISSUE_2_FAILURE_ANALYSIS.md)·[회귀 인덱스](../../REGRESSION_INDEX.md) | 초기 기록; 실제 tool/환경/명령/exit 등 미실행 항목 UNKNOWN/NOT TESTED |

## 4. 이번 문서 검증 계획 및 증거
검사 모드: SCOPED 문서 정합성(전체 제품 VERIFY/FULL 대체 불가). 실제 GitHub baseline/Issue/Owner 승인 재조회, 대상 파일/relative link 및 요구·결정 ID 확인, W01~W10 합계·세부 분해·AGENTS 32KiB 이하·상태 정합성, tree 및 원격 exact SHA 재조회. 검산 결과/commit 및 원격 Actions 관측은 해당 Issue 후속 receipt에 기록한다. 제품 코드·lockfile·runner 미존재로 이번 문서 변경에 대한 제품 build/E2E/GHCR=N/A(제품 산출물 없음). #2 잔여 제품/설치·법적 확인을 N/A로 변경하지 않는다. Token/elapsed 실측 UNKNOWN. 관리자 Actions/protection 상세 API 독립 확인 제한은 이전 Owner 확인과 현재 관측에 근거하고 실제 반영 후 기록.

## 5. 다음 작업 / 차단
- [원장](../../ISSUE_2_FAILURE_ANALYSIS.md)의 설치/lock/peer/license·권리·실환경 잔여 상태를 처리. 승인된 최초 버전을 실제 registry 및 target OS/arch에서 검증하고 결과/명령/exit/source/lock/env, 라이선스 inventory 및 보안 검토 근거 보존. 회사 소스 공개 권한/CKEditor GPL 해당 경계는 필요한 검토 후 확정. 아직 없는 제품 테스트를 성공으로 표시하지 않는다.
- #2 잔여 필수 gate 및 Owner 수용 전까지 #3/#4 착수 조건 유지. #4의 case/anchor 구체화, #24 실측은 계획된 후속 범위; #2에서 완성된 결과를 주장하지 않는다.
- 실제 제품/비교 데이터 결과는 이후 Issue에 연결. 현재 선정/게시/배포/종료 없음.

## 6. 2026-12-01 KST 잔여 기술 검증과 증거

- 최신 main 기준 `5b243a4cbc079207ae1a77f6e716d19b6d0a0c29`. 이전 [Registry DNS 차단](https://github.com/planner77/bm_webeditor/issues/2#issuecomment-7283027049)을 [append-only 원장](../../ISSUE_2_FAILURE_ANALYSIS.md)에 보존했다.
- PLAN/REUSE_REVIEW: 기존 D1~D6/ADR/CRITERIA·원장·회귀 인덱스를 재사용했다. 영향은 AC 1/3/4/5와 기술·권리 경계. 제품 또는 fixture/테스트 runner가 없는 baseline에서 비공개 npm probe를 준비했다. LOCAL_ONLY, SINGLE, 단일 writer, 위임 0. 위험 HIGH. UI_POLICY_RESULT=N/A(제품 UI 변경 없이 임시 합성 기술 probe). D4/D5/D6과 CRITERIA 배점은 변경 사항 없음.
- LOCAL_IMPLEMENTED / 부분 LOCAL_VERIFIED: 네 후보와 공통 도구의 의존성 그래프를 격리했고 workspace hoisting을 별도 검사했다. QUICK preflight 뒤 VERIFY와 HIGH 영향에 대한 전체 lock/license/security 검사를 수행했다. 명령·exit·후보·fixture/lock SHA·환경은 [실제 결과](../../architecture/ISSUE_2_DEPENDENCY_VALIDATION.md)에 기록했다. 기존 PASS 재사용 0. 임시 호환성 근거는 동일 lock/source/fixture/env에서만 활용한다. 제품 빌드·테스트·GHCR·운영 배포 산출물은 이번 실행의 대상이 아니며 제품 범위의 미검증은 원장에 유지했다.
- 비용 및 검증 계측: 로컬 runner 서브명령 270개(브라우저 CLI 단계, 재시도 및 보안 FAIL 포함, nonzero 26개), 기록 구간 717초, 명령별 경과 합계 2,060초(도구 병행 포함), 로그 파일 2,185,462 bytes 대비 요약 JSON 969 bytes. 요약 SHA-256 `36406405e5d3f5d9dd4197cc86ac810b7d223c5168a9b5909641cc563e5210bc`. Agent 전체 시간·토큰·effort 실측 UNKNOWN(계측원 미노출), Agent 위임 없음. 담당 범위는 본 문서·실행 결과·원장/인덱스 및 README/DESIGN/ADR/PLAN 상태 동기화.
- DOCUMENTATION_SYNC: 기술/라이선스 차단을 원장과 ADR에 기록했다. CRITERIA 및 AGENTS 내용은 기존 계약을 적용했다. 문서 diff/링크/기준과 원격 반영 receipt는 Issue 댓글과 연결한다.

| AC | 최신 상태 |
| --- | --- |
| 1 패키지/라이선스/폐쇄망/차단 | 24 exact와 전체 463개 tarball 검산, Linux 설치/빌드/최소 실행 기록. SHEET-B 보안 FAIL, SHEET-A/공유 lock 고지 미확정, 실제 배포용 NOTICE·반입 절차 BLOCKED 또는 미검증 |
| 2 평가 기준 | 승인 CRITERIA v1 유지. 실제 Windows 환경 상세 UNKNOWN, #4 case/oracle 및 #24 성능은 계획된 후속 측정 |
| 3 결정 및 권리/공개 | D1~D6 승인 유지. 회사 및 실제 CKEditor GPL 결합·제공 권한 BLOCKED |
| 4 lifecycle | 기술 검증 문서 범위 기록. 전체 LOCAL_VERIFIED/Owner FINAL 미충족, OPEN, #3/#4 착수 보류 |
| 5 증거·비용 | 결과·원장·인덱스·명령·source/fixture/lock 지문·측정 범위 연결 |

## 7. 차단 해소 재검증

- 기준 main `9d1ed130b6f1a57f6cd5dc9210f8ce223b2243cc`, LOCAL_ONLY/SINGLE, 단일 writer 및 위임 0. 같은 exact tarball·SHEET-B lock을 재사용하고 변동 가능한 npm Registry 및 upstream 상태를 새로 검증했다. Registry 대상 6개, SHEET-B audit 전체/production 각 1회, 두 라이선스 대상의 원문/배포본 교차검사 각 1건. 전체 elapsed/Agent 토큰·effort 실측 UNKNOWN. 공개 근거는 [후속 검증 결과](../../architecture/ISSUE_2_DEPENDENCY_VALIDATION.md#2026-12-01-kst-차단-해소-재검증)와 [원장](../../ISSUE_2_FAILURE_ANALYSIS.md)에 연결한다.
- 기술 해소 조건은 FortuneSheet의 지원 범위에 보안 수정이 포함된 새 그래프와 재검증이다. D1 버전 검증 기준과 D4~D6 평가 계약은 유지한다. Univer 둘의 exact 라이선스·고지 출처는 기존 upstream 질의에 대한 권한 있는 답변이 남았다.
- 권한 확인: Owner는 이번 요청에서 저장소 자체 코드 공개·MIT 및 CKEditor 독립 GPL 비교 앱 제공에 대해 승인했다. 해당 코드의 직접 권리 보유 또는 회사 위임 여부와 CKEditor의 제공 대상은 구체화 요청 상태다. 적용 범위 확정 시 자체 코드와 제3자 코드 경계를 기록하고, CKEditor 실제 제공 산출물의 GPL 적용 범위·대응 소스·빌드 자료·고지 제공 절차를 확인한다. Owner 승인 기록과 실제 제공 검증은 별도 증거로 관리한다.
- #2 근거와 상태를 동기화했다. 현재 보안 FAIL/라이선스 BLOCKED 및 Owner FINAL 미충족으로 OPEN이며 #3/#4는 선행 gate를 유지한다.

## 8. D8~D10 Owner 결정 / 개정 AC (2026-12-01)

- 기준 main 03825beff17fcd520ba9ce1fa2ab3e725fe13efa. [D8~D10 Owner 결정](https://github.com/planner77/bm_webeditor/issues/2#issuecomment-7293538266). D8 직접 저작권/MIT 권한 확인, D9 공개 소스 GPL 독립 비교 앱 제한, D10 후보별 편입 gate 분리. D1~D7/평가 배점/필수 보안 및 법적 gate 유지. [#26](https://github.com/planner77/bm_webeditor/issues/26) FortuneSheet 보안, [#27](https://github.com/planner77/bm_webeditor/issues/27) Univer 라이선스, [#28](https://github.com/planner77/bm_webeditor/issues/28) CKEditor GPL 실제 제공 경계. 공통/DOC-A는 기존 격리 근거에 기반한 초기 scope이며 #3 실제 lock 검사 필요. D10 후보별 편입: 4개 후보·2×2 평가 목표는 유지하되, Foundation의 기본 설치·공유 lock·import·번들·정상 실행/평가에는 적합성이 확인된 scope만 포함한다. 최초 scope는 공통 도구와 DOC-A(Tiptap); #3에서 실제 exact lock과 전체 보안/라이선스/NOTICE·오프라인·build/runtime gate를 다시 검증한다. DOC-B(#28), SHEET-A(#27), SHEET-B(#26)는 엔진 없는 상태 안내 shell/중립 계약만 허용한다. 해당 gate 해소·Owner 수용 전에는 기본 lock, 정상 설치/import/mount/번들/실평가/공개 제공 금지; 승인된 비공개 격리 진단만 허용한다. 차단 후보의 실검사를 PASS/N/A/0점으로 바꾸지 않으며, 보안 FAIL은 그대로 유지한다.
- PLAN/REUSE_REVIEW: 기존 ADR, CRITERIA, 실패 원장 I2-P01~P05, 후보 및 의존성 표 재사용. Docs-only, HIGH(계약/라이선스/의존성), UI_POLICY_RESULT=N/A(제품 UI 미변경), SINGLE 단일 writer/위임 0, 토큰·elapsed·effort 실측 UNKNOWN. 제품 source/lock/fixture 미존재; 새로운 npm/브라우저/실제 Excel 실행은 NOT TESTED, #3/#4 및 후보 이슈 범위. 기존 검증은 당시 exact probe에 한정한 증거로 사용하며 다른 lock의 PASS로 승계하지 않는다.
- D8에 따라 자체 코드 루트 MIT LICENSE 작성. 공개 GitHub 계정명 planner77을 저작권 표시명으로 사용(Owner의 직접 권리 확인에 근거). 제3자·GPL 해당 코드 예외와 LICENSE/SPDX/NOTICE·대응 소스 제공 의무를 ADR에 명시. D9 실제 GPL 제공물은 #28 및 해당 소비자에서 재검증. 회사 운영 제공/SDK 결합/GHCR/배포 승인 아님.
- 기존 #2 AC 1/3 개정: 최초 네 후보의 실제 검증/차단 표와 승인된 공통/DOC-A 범위 및 후보별 입장 조건을 확정. 후보 자체 보안 FAIL/라이선스 BLOCKED는 #26/#27/#28에서 해소할 조건으로 계속 관리. AC 2(100점/고정 기준)·4(lifecycle/FINAL)·5(추적)는 유지. #3/#4 착수 전 #2 문서 검증·main 반영·Owner FINAL 필요. #9는 #28, #10은 #27, #11은 #26을 추가 선행. #18~#22 부분 착수 조건, #23~#25 원래 전체 완료/선정 gate 유지.

| AC | 개정 범위 및 종료 판단 |
| --- | --- |
| 1 | 기존 exact/peer/build/license/security 조사와 차단 이력 확인; 개별 편입 gate 분리. 실제 신규 root lock은 #3에서 필수 재검증 |
| 2 | D4~D6/CRITERIA v1 고정. #4 세부 oracle/anchor, #24 실제 환경·성능 유지 |
| 3 | D8/D9/D10 권리/제공 범위 및 admission 정책 확정; 실제 제3자 의무의 해소 주장 아님 |
| 4 | 문서 정합성 검증 및 main receipt, Owner FINAL 필요. 제품/GHCR/운영 배포 N/A(문서-only) |
| 5 | Work Packet/원장/회귀/결정/편입 이슈 연결, 새 기술 미실행 명시 |

최종 수용/수동 종료는 별도 Owner FINAL. 이 단계에서 #2 CLOSED 또는 #3/#4 구현 착수를 주장하지 않는다.

### 문서 검산 (SCOPED)

실제 후보 문서 11개, 상대 링크 87개 검사(누락 0), W01~W10 10개 합계 100점·기존 값 동일, AGENTS 24390 bytes(32 KiB 이내), 원장 기존 본문 유지, #26~#28 참조와 MIT LICENSE 확인. 제품 빌드/테스트·GHCR/운영 배포 N/A(이번 변경은 문서/라이선스/범위 계약). 원격 관리자 Actions permission API 직접 조회 제한; 앞서 Owner가 확인한 설정과 현재 main protected=false, rulesets=[], Actions run 0, repo push 권한의 관측을 근거로 일반 fast-forward만 허용. 원격 SHA·Issue 정합성 확인 receipt는 #2 댓글에 기록한다.

## 9. OWNER_FINAL (2026-12-01 KST)

- [Owner FINAL](https://github.com/planner77/bm_webeditor/issues/2#issuecomment-7293952152): Owner가 D8~D10 및 개정 범위 검증을 최종 수용하고 #2 수동 종료를 명시 승인했다. [검증 receipt](https://github.com/planner77/bm_webeditor/issues/2#issuecomment-7293671332), exact source `98488bbec0e0f0d0cb478fb4e96c47b52487ed73`의 근거를 유지한다.
- 원격 재조회: 기존 main 일치, 보호 false, rulesets=[], Actions Run 0, push 권한 true. #2 개정 AC 1/2/3/5 완료, AC 4 FINAL 수용. #3/#4 및 #26/#27/#28 OPEN 확인. 문서 상태 동기화 및 수동 종료만 수행; SINGLE/위임 0, 제품 코드/lock/fixture 변경 없음, 신규 npm/Windows Excel/성능 검사 미실행(후속 scope), 비용 실측 UNKNOWN. 관리자 Actions 설정 직접 조회 제한은 기존 Owner 확인과 현재 관측에 근거.
- #26 보안 FAIL, #27/#28 라이선스/실제 GPL 제공 경계 BLOCKED 및 후보별 편입 gate 유지. 실제 후보 설치/import/mount/번들/평가/제공 금지 범위, 4후보/2×2/100점 및 제품 선정 gate 유지. GHCR/운영 배포/최종 선정 승인 아님. #3의 실제 공통/DOC-A exact lock 및 #4의 후보 독립 fixture/oracle 검증은 후속 필수 범위.
- #2 종료 및 최종 원격 상태 receipt는 Issue 원본에 기록한다. CLOSED 확인 후 #3/#4 착수 가능.
