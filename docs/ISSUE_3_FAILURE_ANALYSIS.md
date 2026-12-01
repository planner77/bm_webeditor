# Issue #3 실패·차단·미실행 원장

누적 원장. [#3 Work Packet](exec-plans/active/ISSUE_3.md) · [통합 검증](architecture/FOUNDATION_VERIFICATION.md) · [회귀 Index](REGRESSION_INDEX.md).

## 2026-12-01 KST 최초 구현·검사 사건

기준 main `27d566175c199b8e7eb5522d7caefee056682deb`, #3/#4 통합 작업 트리, Ubuntu 24.04/WSL2 x86_64, Node 24.22.3/npm 11.19.1. 개발 중 정확 dirty SHA는 미수집. 최종 재검사 source와 명령은 통합 검증에서 추적한다.

| Failure ID / 환경 | 최초 관찰 및 영향 | 수정·재검사 |
| --- | --- | --- |
| I3-F01 · I3-V01 | 최초 `npm run typecheck` exit 1. Hub 경로 반환 타입 좁히기와 fixture 파일 record 추론이 실패했다. Node 도구의 외부 선언에서 선택 peer 타입이 누락됐다. | 라우트 구분 union과 실제 파일 record를 명시하고 Vite/Playwright 구성은 ESM JS로 유지했다. 자체 TS strict를 유지하며 외부 .d.ts 검사는 끈다. 신규 npm 패키지 추가 없이 typecheck 재검사 exit 0. |
| I3-F02 · I3-V05~07 | 첫 `npm run test:e2e` exit 1, 실행 전 Node JSON import attribute 누락으로 0개 발견. | 공통 fixture의 JSON import attribute를 명시한 뒤 첫 실제 Chromium 재검사 4개 exit 0. |
| I3-F03 · I3-V08 | 최초 NetLog 검사 exit 1. Chromium의 IPv6 reachability에서 no-route로 종료된 UDP connect를 외부 앱 요청으로 분류했다. | Chromium NetLog의 UDP client → TCP connect job → 로컬 origin 근거를 확인했다. 검사는 no-route 및 payload 0인 정확한 브라우저 probe만 따로 집계한다. URL/DNS/TCP/기타 외부 UDP는 실패 처리한다. 재검사와 외부 경계의 최종 수치는 통합 검증에 기록한다. |
| I3-F04 · I3-V09 | `git diff --cached --check`에서 F05의 의도된 CRLF를 끝 공백으로 검출했다. | 두 파일에 Git의 CRLF 해석과 checkout byte 보존 속성을 지정했다. raw SHA와 혼합 개행 fixture를 유지한다. |
| I3-F05 · 후보 편입 | DOC-B #28, SHEET-A #27 실제 실행 BLOCKED, SHEET-B #26 전이 보안 FAIL 및 실제 실행 BLOCKED. | 허용된 앱만 코드/설치/번들에 포함했다. 현재 scope에 대한 음성 검사를 Gate 자체의 해소로 기록하지 않는다. [#2 원장](ISSUE_2_FAILURE_ANALYSIS.md). |
| I3-F06 · 실제 환경 | Windows 반입/실제 한글 OS IME·Excel 및 후보 제품 기능·성능 NOT TESTED. | Linux Foundation 결과 및 Chromium CDP 합성 조합과 구분한다. 실제 장비와 동일 profile 절차는 [수동 템플릿](../tests/manual/windows-excel.md), 후속 #8~#16/#23/#24. |

## 2026-12-01 KST clean checkout 사건

- **I3-F07 / I3-V05**. 구현 commit `710e53ce0f81d9b3e331c4aa8276ed62ed4ce3ad`, 같은 Ubuntu/WSL2, loopback 전용 namespace, Node/npm/Chromium. `BM_E2E_DEV=1 npm run test:e2e` exit 1, 4/5. 차단 경로에서 dev 모듈 요청의 절대 경로에 포함된 체크아웃 폴더 이름 `editor-`를 에디터 모듈로 오검출했다. 검사를 실제 모듈 경로 segment로 좁히고 동일 production/dev 검사를 다시 실행한다. 최초 production E2E는 5/5 exit 0.
- **I3-F08 / I3-V08**. 구현 commit `6c1c8c1f4ad9a6902f404076ad848349d0440f63`, loopback 전용 namespace. `node scripts/check-runtime-netlog.mjs output/playwright/net-dev.json 5173` exit 1. dev HMR의 IPv6 probe는 no-route/payload 0과 로컬 TCP 목적지를 기록했으나 일부 TCP job에는 socket pool 그룹 필드가 없었다. 실제 connector의 목적지로 provenance를 확인하고 로컬 TCP만 검사 허용했다. 최초 dev 브라우저 회귀 자체는 5/5 exit 0.
- **I3-F09 / I3-V09**. 구현 commit `710e53ce0f81d9b3e331c4aa8276ed62ed4ce3ad`, clean 연결 checkout. 문서/ignore 확인 wrapper에서 `git check-ignore --quiet`에 경로를 복수 전달하여 exit 128. tarball inventory까지 exit 0. 후속 검사에서 경로별 호출로 적용한다.
- **I3-F10 / I3-V06**. `930bf37714755ea8017219d0608f7f323bae86fe`의 소스에 신규 browser lifecycle 회귀를 적용한 clean checkout, 실제 Chromium과 loopback 네임스페이스. `npm run test:e2e -- -g "cached page return"` exit 1. 저장 실패 후 캐시 복귀 시 저장본을 복구했지만 이전 편집의 확인 대화상자가 다시 나타났다. 후보 source `8ca7e2486ce6dca30d576ddec8e85faeb00fba23`에서 캐시 복귀 시 이전 pending 상태를 지우고 생성부터 다시 진행한다. 합성 pagehide/pageshow 이벤트로 해당 분기를 재검증했고 production/dev E2E 각 6/6 exit 0. 브라우저별 캐시 적격 조건은 제품 평가 후속이다.
