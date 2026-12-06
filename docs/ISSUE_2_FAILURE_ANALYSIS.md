# Issue #2 — 실패·차단·미실행 원장

[Issue #2](https://github.com/planner77/bm_webeditor/issues/2) / [Work Packet](exec-plans/active/ISSUE_2.md) / [Regression Index](REGRESSION_INDEX.md)
기준 source: `54820e1b8aea7933de5cd2217155d830cb73997e`. Owner 승인 문서 작업 시점 초기 원장. 실제 테스트 실패를 관측한 것은 아님. 아래 미실행/차단/미확인 상태를 보존하고 후속 event를 append한다. 최초 기록 삭제/덮어쓰기 금지.

| ID | 상태 | 대상/기대 | 실제/원인 | 후속 조치 |
| --- | --- | --- | --- | --- |
| I2-P01 | NOT TESTED | D1 exact npm 설치, peer/engines, lockfile, build 호환 | 공개 release/manifest 조사만, 설치/명령/exit/lock/env 미수집 | 승인 대상 실제 registry·OS/arch에서 검증; 명령/exit/hash와 조정 근거 기록 |
| I2-P02 | NOT TESTED | OSS inventory/SBOM/전이 라이선스·취약점 | lockfile 및 설치본 없음 | 실제 resolved dependency/license/NOTICE 및 security 검사, 공개 정제 근거 |
| I2-P03 | BLOCKED | 권리자/회사 MIT 부여·공개 권한 및 CKEditor GPL 결합/제공/재배포 조건 | Owner 방향 승인; 해당 권리·법적 의무의 최종 확인 없음 | 권리자/회사 정책 및 필요 법무 확인, 승인 범위 전까지 LICENSE/해당 결합·배포 보류 |
| I2-P04 | NOT TESTED | D6 실제 Windows Excel/Edge 또는 Chrome 양방향 및 성능 | 환경 제공 가능 확인; 정확 build/PC/locale 및 실측 없음 | #4에서 fixture/절차와 환경 수집 계획, 후보 기준선/확장과 #24 실제 테스트 |
| I2-P05 | NOT TESTED | runtime offline/clipboard/IME/독립 앱 실행 및 데이터 복원 | 앱/runner 없음, 후속 범위 | #3/#5 및 후보/통합/#23/#24의 실제 검사 증거 연결 |

공통: candidate/mode/fixtureHash/env/command/exit는 현재 해당 실행 미수집(UNKNOWN); PASS 없음. 잔여 위험은 package drift/peer 충돌, 전이 license, 권한/법적 결합, 실제 Excel/성능 호환. 이후 실제 결과에 source SHA/fixture/env, actual/expected, command/exit, 실패 원인/수정·재검사·잔여 위험과 정제한 evidence를 append한다. 제품 build/GHCR이 이번 문서 갱신에 N/A인 사실과 위 후속 미실행은 구분한다.

## 2026-12-01 KST 후속 이벤트

공통 기준은 main `5b243a4cbc079207ae1a77f6e716d19b6d0a0c29`, LOCAL_ONLY/SINGLE, WSL2 Ubuntu 24.04.4 x86_64, Node 24.22.3/npm 11.19.1이다. 합성 probe의 fixture·lock SHA와 실제 절차/exit는 [검증 보고서](architecture/ISSUE_2_DEPENDENCY_VALIDATION.md)에 연결한다. 비공개 원시 근거는 `I2-20261201-LOCAL`이다.

| ID / 이벤트 | 검사 및 기대 | 실제 결과 / 원인 | 후속 및 잔여 |
| --- | --- | --- | --- |
| I2-P01/P02 · 기존 환경 차단 연결 | 정상 exact Registry 응답 | 2026-11-30 ChatGPT Linux의 `npm view @tiptap/react@3.35.1 …` exit 1, `EAI_AGAIN`. 패키지 결함 미확인. [이전 preflight](https://github.com/planner77/bm_webeditor/issues/2#issuecomment-7283027049) | 이번 WSL Registry preflight exit 0, 직접 24/24 HTTP 200. 최초 차단 보존 |
| I2-P01 · 설치·빌드 PASS | 4후보/공통 strict peer/engines, 동결 lock, Linux 생산 빌드 | 기본 6개 `npm ci`/`npm ls` 각 exit 0, integrity 차이 0, 10개 `vite build` exit 0. 온라인/오프라인 10개 산출물 쌍이 동일 | Windows 플랫폼 설치·빌드와 제품 앱 범위는 미실행. 기존 D1 유지 |
| I2-P01 · 타입 FAIL → 진단 변형 PASS | 후보별 `tsc --project tsconfig.json` | 공통/DOC-B/SHEET-B exit 1. `TS7016` 및 공통 `TS7026`, React 타입 선언 부재. DOC-A/SHEET-A 및 공유 5개는 exit 0 | 세 독립 변형에 `@types/react@19.3.3`, `@types/react-dom@19.3.0`를 명시하자 각각 exit 0. 기준 lock 미변경. 정확 타입 선언 명시는 Foundation 구현 시 반영·재검증할 진단 결과 |
| I2-P01 · 브라우저 검사 정정/재검사 PASS | 5개 진입점 초기화, DOC-B 포커스 후 GPL 로고 확인 | CLI wrapper 직접 실행 exit 126, bash로 해소. 캐시 chromium의 초기 snapshot 정규식과 CLI `network` 명령 검출 오류, SHEET-B 초기 ref 확인 시점에 status가 pending, DOM에는 합성 시트 탭 표시. DOC-B 로고 텍스트는 접근성 트리에서 링크와 별도 노드 | 실제 CLI `requests --static`으로 교체하고 SHEET-B는 합성 탭 mount, DOC-B는 포커스 후 로고 라벨과 링크를 확인. 정확 Chrome 159 및 네트워크 격리에서 5/5 및 브랜딩 exit 0. 포괄적 workbook API/브라우저 제품 기능은 후속 |
| I2-P02 · 전체 인벤토리 스캔 정정 | lock의 모든 tarball SRI/identity/원문 확인 | 최초 스크립트 exit 1, `@types/*` 15개의 tarball root가 `package/`라는 가정이 잘못됨 | archive root 판독 수정 후 463/463 SRI/identity 및 구조 확인 exit 0. 라이선스 승인과는 구분 |
| I2-P02 · 보안 FAIL | 전체/production에서 해결되지 않은 보안 권고 0 | SHEET-B/공유 lock의 `npm audit` 양쪽 exit 1. `uuid@8.3.2` moderate 1건과 FortuneSheet 전이 영향 2개, `fixAvailable=false`. 나머지 기본 4개 그래프는 각 exit 0 | 범위 내 보안 수정 없음. 보안 수정 upstream 릴리스와 새 lock의 strict 설치/build/보안/라이선스 재검증 필요 |
| I2-P02 · 라이선스 BLOCKED | 전체 lock의 라이선스와 원문·저작권 고지 확인 | SHEET-A/공유 lock의 `ot-text-unicode@4.0.0`는 npm manifest ISC와 README MIT 불일치. `react-remove-scroll-bar@2.3.8`는 MIT 선언은 있으나 동봉 원문과 exact upstream 고지 미확보. 해당 npm gitHead 조회 HTTP 422 | release provenance 및 적용 고지 확인, 최종 대상 NOTICE/SBOM 확정 필요. GPL/MIT/Apache/MPL 원문 관찰을 배포 승인으로 처리하지 않음 |
| I2-P03 · 권리 BLOCKED 유지 | 회사 코드 공개·라이선스 권한, GPL 결합·제공 조건 확인 | CKEditor 그룹 62개 GPL 2 이상/상용 dual 원문과 self-host GPL key 브랜딩 관찰. 권리 확인 및 법적 경계 증거 미제공 | Owner/회사 권리자와 필요 법무 확인 전 root LICENSE 및 해당 제공·결합·배포 보류 |
| I2-P04 · NOT TESTED 유지 | 실제 Excel 양방향/성능 및 Windows build/bitness/locale | 해당 PC/Excel 없음. Linux 합성 probe에서 Excel을 실행하지 않음 | D6·CRITERIA 절차로 후속 실측. 평가 값 미부여 |
| I2-P05 · probe PASS / 제품 NOT TESTED | 폐쇄망 및 제품 runtime/clipboard/IME/복원 | Linux 캐시 및 네트워크 없는 clean ci·빌드 PASS, 최소 runtime 요청 13건 모두 loopback | Windows 반입/실제품 clipboard/IME/복원과 runtime egress는 후속 검사. #3/#4 착수 gate 유지 |

## 2026-12-01 KST 차단 해소 재검증 이벤트

기준 main `9d1ed130b6f1a57f6cd5dc9210f8ce223b2243cc`, 같은 WSL2/Node 24.22.3/npm 11.19.1, LOCAL_ONLY/SINGLE. lock 및 명령은 [후속 검증 결과](architecture/ISSUE_2_DEPENDENCY_VALIDATION.md#2026-12-01-kst-차단-해소-재검증)에 연결한다. 비공개 근거 `I2-20261201-UNBLOCK`.

| ID / 이벤트 | 실제 확인 | 다음 처리 |
| --- | --- | --- |
| I2-P02 · FortuneSheet 보안 FAIL 유지 | Registry 및 upstream manifest 재조회 성공. `^8.3.2` 내 공개 버전 1개가 기존 취약 버전. 동일 lock 전체/production audit exit 1, moderate 3개(직접 권고 1건) | 수정된 지원 릴리스의 실제 새 lock을 검사할 때까지 보안 FAIL 유지 |
| I2-P02 · `ot-text-unicode` provenance 정정 | 올바른 upstream v4.0.0 태그와 npm gitHead 일치, tarball manifest/README 비교 exit 0. 동일 릴리스 ISC/MIT 불일치 확정. [기존 질의](https://github.com/ottypes/text-unicode/issues/11) 답변 미확보 | 원문 적용 조건 확인 전 BLOCKED |
| I2-P02 · `react-remove-scroll-bar` 근거 보강 | 2.3.7/2.3.8 SRI 비교 및 코드/README 동일 확인. MIT 원문 추가 PR 병합 확인, 2.3.8 exact gitHead HTTP 422 및 [exact 질의](https://github.com/theKashey/react-remove-scroll-bar/issues/96) 답변 미확보 | exact 배포본 고지 확인 전 BLOCKED |
| I2-P03 · Owner 승인 기록 | 저장소 자체 코드 공개·MIT 및 CKEditor 독립 GPL 비교 방향에 대한 Owner 승인 수신. 직접 권리 보유/회사 위임 여부와 CKEditor 제공 대상은 추가 확인 요청 | 권리 범위 및 제공 대상, 해당 GPL 대응 소스·고지 조건 확인까지 BLOCKED |

## 2026-12-01 KST Owner D8~D10 및 범위 개정 이벤트 (append-only)

기준 main 03825beff17fcd520ba9ce1fa2ab3e725fe13efa, [D8~D10 Owner 결정](https://github.com/planner77/bm_webeditor/issues/2#issuecomment-7293538266). 기존 probe/source/fixture/lock에 대한 FAIL/BLOCKED/NOT TESTED 이력 유지. 새로운 package audit/build/Windows 실측은 미실행. 문서/추적 계약 변경만 수행.

| ID / 이벤트 | 상태 및 근거 | 잔여 처리 |
| --- | --- | --- |
| I2-P02 / SHEET-B | 기존 security FAIL 유지, admission BLOCKED | [#26](https://github.com/planner77/bm_webeditor/issues/26)의 실제 새 secure lock 및 Owner FINAL 전 해당 엔진 제외 |
| I2-P02 / SHEET-A | 기존 라이선스 BLOCKED 유지 | [#27](https://github.com/planner77/bm_webeditor/issues/27) exact 고지/라이선스 및 Owner FINAL 전 해당 엔진 제외 |
| I2-P03 / 자체 권리·GPL | Owner 직접 저작권/MIT 공개 권한(D8) 및 공개 소스 GPL 독립 비교 범위(D9) 확인; 실제 GPL 결합/제공물 조건 BLOCKED | [#28](https://github.com/planner77/bm_webeditor/issues/28)의 실제 제공 경계·source/NOTICE/검증 및 Owner FINAL 전 DOC-B 제외. 운영 결합/제공 승인 없음 |
| I2-P01/P05 | 기존 격리 공통/DOC-A probe 근거 유지, 정식 Foundation lock/실제품 NOT TESTED | #3의 실제 허용 lock과 전체 의존성/보안/라이선스/오프라인/실행 gate; #4/후속 제품 검사 유지 |
| I2-P04 | 실제 Windows Excel/성능 미실행 유지 | #4 절차·#24 실측 |

D10은 차단 scope를 별도 gate로 이전하는 승인이지 실패를 PASS로 변환하거나 후보/배점/선정 gate를 축소하는 승인이 아니다. #2 개정 AC/문서 검증/main receipt 및 Owner FINAL 후 #3/#4 착수.


### I2-P03 / DOC-B — #28 재확인 (2026-12-07)
[공식 GPL 증거/제공 설계](architecture/CKEDITOR_GPL_ADMISSION.md) · [Work Packet](exec-plans/active/ISSUE_28.md) · [원장](ISSUE_28_FAILURE_ANALYSIS.md). 49.1/49.2 exact tag GPL 2 이상 원문 및 COPYING.GPL 동일, React 12.0.0 GPL 경로 및 49.2 TableRowResize 공개 export 확인. GPLv3 독립 앱·대응 소스·실제 제공 검증 제안, D1 변경 미승인. npm DNS 오류, 새 lock/audit/build/browser 및 권리 검토 미완료. DOC-B BLOCKED, D8–D10/#26/#27 유지.

### I2-P03 / DOC-B — D11~D13 설계 승인 후속 (2026-12-07)
[Owner 결정/실행 계획](exec-plans/active/ISSUE_28.md) · [GPL 경계](architecture/CKEDITOR_GPL_ADMISSION.md) · [#28 원장](ISSUE_28_FAILURE_ANALYSIS.md). D11 B: 49.2.0/12.0.0, D12 A: GPL-3.0-or-later 검증, D13 A: 동일 repo 독립 comparators/doc-ckeditor/. #2의 49.1.0 검증·실패 이력 유지. 실제 새 lock/권리/보안/제공 검증 및 Owner FINAL 미완료, DOC-B BLOCKED; #26/#27 유지.
