# Regression Index — 회귀 및 차단·미실행 추적

실패/차단/미실행 ID는 Issue별 append-only 원장을 원본으로 한다. 임시 호환성 probe와 제품 회귀 검사를 구분한다. 제품 회귀 검사가 생성되면 case 및 경로를 연결한다.

| ID | 원본 | 계층/관련 Issue | 현재 실행 테스트/fixture |
| --- | --- | --- | --- |
| I2-P01 | [#2 원장](ISSUE_2_FAILURE_ANALYSIS.md) | dependency/build #2/#3 | [정확 설치·타입·브라우저 probe](architecture/ISSUE_2_DEPENDENCY_VALIDATION.md), 제품 회귀 runner는 미생성 |
| I2-P02 | [#2 원장](ISSUE_2_FAILURE_ANALYSIS.md) | license/security #2/#3/#23 | [lock/SBOM·tarball·audit 조사](architecture/ISSUE_2_DEPENDENCY_VALIDATION.md), 제품 회귀 runner는 미생성 |
| I2-P03 | [#2 원장](ISSUE_2_FAILURE_ANALYSIS.md) | GPL/권리 #2/#9/#14/#19/#23 | 확인 필요, 법적 검토는 자동 테스트 대체 불가 |
| I2-P04 | [#2 원장](ISSUE_2_FAILURE_ANALYSIS.md) | Excel/성능 #4/#8~#16/#24 | F01~F12 계획, 미생성 |
| I2-P05 | [#2 원장](ISSUE_2_FAILURE_ANALYSIS.md) | runtime/offline/IME #3/#5/#8~#19/#23/#24 | 미생성 |

초기 원장과 후속 임시 probe를 연결한다. #5에서 runner/실제 검사 매핑 및 구조 검증을 구축한다.
