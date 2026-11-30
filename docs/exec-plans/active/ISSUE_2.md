# Issue #2 Work Packet — 기술·라이선스·평가 계약

- Issue: [#2](https://github.com/planner77/bm_webeditor/issues/2), Epic #1; base SHA `54820e1b8aea7933de5cd2217155d830cb73997e`.
- 상태: **D1~D6 OWNER_DECISION_RECORDED / 기술·라이선스 검증 후 차단 기록**, 전체 LOCAL_VERIFIED/OWNER_FINAL 미충족. OPEN. 최신 결과는 §6.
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
