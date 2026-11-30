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
