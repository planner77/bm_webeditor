# Issue #5 Runner 실제 검증

[Work Packet](../exec-plans/active/ISSUE_5.md) · [실행 계약](VERIFICATION_RUNNER.md) · [실패 원장](../ISSUE_5_FAILURE_ANALYSIS.md) · [회귀 인덱스](../REGRESSION_INDEX.md).

## 검증 대상

기준 main `e9d551426f0dcdccf068f11c629e4b2169915842`, 검증 소스 `789e30daf8e64ea625dece0522d6ae955ff89293`. Linux x86_64 Ubuntu 24.04/WSL2, Node 24.22.3, npm 11.19.1, Vitest 5.1.2, Playwright 1.65.1 Chromium r1255. clean source와 분리된 연결·격리 설치를 사용했다. 고정 lock, 합성 fixture, 평가 기준 및 현행 후보 편입을 적용했다.

| 검산 입력 | SHA-256 |
| --- | --- |
| 실제 source | `74cd1db85b597372ce0accefd49bdc82d8df4c8017276b3d838054ad2a0656a8` |
| lockfile | `6b1207df450882820eb066137bc3175f34bd27795ad0700f3a7d4ab50af32d0e` |
| fixture 파일 집합 | `f64cd1bef1dcaa4ea5b084d601f4206f3ca0672d6bff75eb3b80a7795cc700a9` |
| 동결 criteria v1-rev1 | `fe4f838fe83736857d8a90ec1b0e8d57a7d24e7930873526b87aad8d2d92b6b9` |
| Runner registry 및 코드 | `bae7cb623b4e68a7c24baaa329d854ebfde74681f32b7c345a5670c015614095` |
| 연결·격리 공통 환경 | `6d70ad90b0dae479a5c58d2dee026f0ae688b9859ad323fe88bc4a8c62e2b3f7` |
| 연결 phase | `3e9482e349b61296c73fe48a5ea4d35310efe3ebae3b1437726f6ead351b003d` |
| 격리 phase | `226b07079524fb8ec767324189943529581670f2445b51c936d826358ec2e6e1` |
| cold 원본 seal | `6274acc3b5800ed195ca684182ed8b8ba04a1b6bc88561eb4cc24b327dc53e2d` |

## I5-V01~12

| ID | 판정 | 실행 근거 |
| --- | --- | --- |
| I5-V01 | PASS | QUICK `20261201060429-a50ab7b57beb` SCOPED exit 0, VERIFY `20261201060655-9c89b349280c` EXACT exit 0, FULL `20261201060430-e49ab1ad069e` EXACT exit 0. offline 목록 조회는 NOT_TESTED. 실제 Vitest 66/66과 Chromium preview/dev 각 6/6의 수집 및 실행 집합을 검산했다. 기존 Vitest 42개를 유지하고 Runner 24개를 추가했다. focus-only, 누락, skip, 중복 및 비어 있는 목록을 거부했다. |
| I5-V02 | PASS | 직접 DOC-A 및 hub 소비자, 공통/정책/unknown, staged rename·삭제·untracked, 필요한 suite/회귀의 확대 및 SCOPED 경계를 확인했다. |
| I5-V03 | PASS | 네 ID, 네 pair, NATIVE/EXTENDED. #26 보안 FAIL, #27/#28 BLOCKED, 세 엔진 실행 BLOCKED. 잘못된 게이트/lock/기준·차단 import 음성을 검출했다. 제품 선정 및 채점은 NOT TESTED다. |
| I5-V04 | PASS | Git index 및 실제 source bytes, fixture·criteria·toolchain·설치본 지문을 검사했다. 변경 후 원복된 추적 파일과 스냅샷 추가 파일 및 설치 바이트 변경을 검출했다. |
| I5-V05 | PASS | warm `20261201060614-b4ff6948f06e`은 승인된 동일 원본만 재사용했다. 잘못된 explicit resume `20261201060429-1b6a65f51aaf`는 exit 2와 실행 0건을 기록했다. 자체 선언 축소 EXACT, 이질 scope/명령, 유실·변조/미완료 원본, warm 원본 삭제를 거부했다. audit는 매번 실행했다. |
| I5-V06 | PASS | 실제 subprocess의 timeout/cancel/exit, SIGKILL 종료, 분리된 하위 프로세스 정리, lease 충돌, 선행 검사 차단을 확인했다. host의 4173/4174/5173/5174를 실제 점유한 VERIFY에서도 별도 loopback의 Chromium 6+6이 통과했다. |
| I5-V07 | PASS | Vitest와 Playwright 구조화 보고서, 발견/실행/기대 case 수, 부정합/누락/실패를 판정했다. 가짜 또는 불완전 audit 응답과 실제 취약점 상태 분기, 제품 NOT TESTED 표기를 검산했다. |
| I5-V08 | PASS | stdout/stderr byte·line·hash, artifact·원본 연결·atomic seal, 서명 그룹, 정제 발췌 40줄/8 KiB와 offset 및 잘림을 검산했다. 비교 요약은 실행당 2 KiB 미만이었다. |
| I5-V09 | PASS | 기존 실패 ID 19개, #5 초기 사건 7개, ignored 경로 4개 및 Markdown 상대 경로를 검사했다. 최초 사건, 정정/재검사 및 중복·부분 기록 검출을 보존했다. |
| I5-V10 | PASS | cold: FULL 25/25, 연결 audit 전체·production 권고 0, CycloneDX 전체 94 / production 50 components, 135개 exact package LICENSE/NOTICE. F01~F12 hash·합성 XLSX·PNG 검사, 두 build, source/bundle admission, loopback Chromium 및 NetLog가 통과했다. 실제 NetLog 외부 앱 요청은 두 모드 모두 0이었다. |
| I5-V11 | PASS | 동일 계획·환경·phase·설치 지문·case 집합으로 baseline, cold, warm의 범위와 실행량을 대조했다. 아래 비교를 따른다. |
| I5-V12 | 충족 (OWNER_FINAL) | AC 증거 및 결과 문서 ↔ 검증 소스 비교, MAIN_PUSHED 원격 확인 및 [Owner FINAL](https://github.com/planner77/bm_webeditor/issues/5#issuecomment-7303310411) 수용. 종료 문서 정합화의 최종 원격 SHA는 [Issue #5](https://github.com/planner77/bm_webeditor/issues/5)의 수동 receipt를 따른다. 새 실행 PASS가 아닌 기존 검증 증거의 수용이다. |

## 동일 범위 효율 비교

세 실행 모두 FULL 25개 의무, Vitest 66개와 Chromium preview/dev 각 6개, 같은 source·환경·설치 지문이다. 각 조건 1회, 순차 실행이며 npm tarball 및 Chromium 입력은 먼저 반입했다. cold는 Runner 영수증 재사용을 비활성화한 실행이다. baseline은 같은 명령을 재사용 없이 실행하고 출력과 종료를 비공개 direct transcript에 기록했다. warm은 cold 원본을 명시적으로 재사용했다.

| 조건 / 비공개 run ID | 검사 실행 / 재사용 | 외부 명령 | wall 초 | stdout/stderr bytes | 전체 raw bytes | 요약 bytes |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 직접 출력 기준 · `20261201060520-288d1914823b` | 25 / 0 | 24 | 53.75 | 305,595 | 400,032,772 | 764 |
| FULL --no-reuse · `20261201060430-e49ab1ad069e` | 25 / 0 | 24 | 49.56 | 305,602 | 399,736,371 | 765 |
| FULL --resume · `20261201060614-b4ff6948f06e` | 12 / 13 | 12 | 40.24 | 27,539 | 399,322,054 | 765 |

Baseline transcript는 308,247 bytes였다. warm은 cold 대비 외부 명령 50.0% 및 wall 18.8% 감소를 기록했다. 명령 수는 Runner가 직접 시작한 suite subprocess를 기준으로 한다. baseline의 내부 도구 자손 수나 모델 비용으로 환산하지 않았다. audit, 허용 범위 검증, 양쪽 설치, 라이선스, build, 실제 Chromium 및 NetLog는 warm에서도 다시 실행했다. 수치는 단회 관측이다.

Runner LLM 호출은 각 실행 0회다. Runner 요약과 원문 소비량의 byte 차이는 직접 기록했다. Codex 모델 사용량은 Suite 실행 시간과 분리해, 로컬 세션 토큰 기록의 2026-12-01T06:07:27.092Z UTC 스냅샷으로 보고한다.

| 작업자 | 모델 및 effort | 입력 | 캐시 입력 | 출력 | 총계 |
| --- | --- | ---: | ---: | ---: | ---: |
| Manager | gpt-6.2-sol high | 11,516,573 | 11,327,104 | 82,246 | 11,598,819 |
| Independent QA | gpt-6.2-sol high | 1,495,265 | 1,446,016 | 5,437 | 1,500,702 |

Agent 토큰은 작업 및 검토 세션 누계다. suite별 비교에 귀속할 수 있는 agent 토큰은 UNKNOWN이며 작업 원문을 요약에서 추정하지 않았다.

## 잔여 범위

#5 Runner Foundation은 [Owner FINAL](https://github.com/planner77/bm_webeditor/issues/5#issuecomment-7303310411)로 수용했다. #26~#28 각각의 독립 편입 및 해당 Owner 수용, 실제 Windows Excel·OS IME·후보 제품 채점·성능은 후속 근거로 남는다. #5 검증 당시 정확 종료 프로필은 #5 Foundation이었다. 현재 #6/#12 고유 AC도 registry에 등록되어 각 exact FULL 보고 및 Owner 수용은 [#6 Work Packet](../exec-plans/active/ISSUE_6.md) 및 [#12 Work Packet](../exec-plans/active/ISSUE_12.md)을 따른다. 이후 Issue도 고유 AC 등록 및 exact gate를 적용한다. workspace lock은 checkout 단위이고 공유 npm tarball cache는 npm의 SRI 기반 content-addressed 동작을 사용한다. 원문·NetLog·screenshots·소스 검증 영수증은 비공개 로컬에 보존한다.

## 최종 수용 및 증거 경계 (2026-12-01)

[Owner FINAL](https://github.com/planner77/bm_webeditor/issues/5#issuecomment-7303310411). 검증 소스 `789e30daf8e64ea625dece0522d6ae955ff89293`와 기존 main `4c576f687cb127cc0b65cd296e2b8c359dcba00c` 사이 변경은 검증 결과 문서 3개뿐이다. 종료 시 수정은 문서 정합화에 한정하며 테스트를 재실행하거나 후속 문서 SHA에 대한 새로운 exact 영수증을 주장하지 않는다. 비공개 원문 및 런타임 환경은 종료 검토에서 직접 확인하지 않았다. AC 6개 수용은 기존 실제 #5 Foundation 증거의 범위에 한한다. 허용 Linux/WSL2 Runner Foundation만 수용. #26 FortuneSheet 보안 FAIL/실행 BLOCKED, #27 Univer 및 #28 CKEditor GPL 편입·실행 BLOCKED/OPEN 유지. 실제 Windows Excel·OS IME·후보 제품 채점·성능 NOT TESTED. #4 v1-rev1 51그룹/220단위/100점 및 anchor·분모 유지. GHCR/운영 배포·제품 선정 미승인.
