# Issue #61 — Docker Compose 설치·실행 구성

- 최초 상태: PLAN / OPEN · 2026-12-22 Owner 상세 설계 승인 범위 · 기준 main `b6d388399f895ca1eaf087b4bc04bda6a70e4f40`.
- 원격 이슈: [#61](https://github.com/planner77/bm_webeditor/issues/61) · 위험 HIGH · 선행/연계: #34, #51, #59, #60; 독립 착수.
- 관리: workflow_mode=LOCAL_ONLY, execution_mode=SINGLE. 담당은 로컬 Codex 단일 writer. 분리 검토가 필요한 경우에만 실제 모델·effort·범위·호출 수·근거 기록. HIGH 경계 및 최종 통합은 독립 read-only 전문 검토 필요성을 기록하고 수행한다.
- [공통 설계·통합 검증](../../architecture/SOLO_61_65_P0.md) · [AGENTS](../../../AGENTS.md) · [DESIGN](../../../DESIGN.md) · [회귀 인덱스](../../REGRESSION_INDEX.md) · [실패/미검증 원장](../../ISSUE_61_FAILURE_ANALYSIS.md).
- 이번 작업은 계획만, 제품 검사 NOT TESTED. 실제 시작/종료, source·lock·fixture·환경 지문, 명령/exit/case 수, elapsed, raw/summary 크기, 호출/토큰(미측정 UNKNOWN), 실패/미실행, 승인 상태를 착수·완료 시 갱신한다.

## 현재 확인 및 설계

- [Compose](../../../solo/compose.yaml)는 image 필수, linux/amd64, pull_policy never, 127.0.0.1 포트, non-root 1000:1000, 읽기 전용 root, tmpfs, named data/backups, 로그 rotate를 이미 정의한다. [환경 예제](../../../solo/.env.example)는 개발/Compose 공용이며 bm-solo:local 기본값은 존재하는 이미지인 경우에만 동작한다. PUBLIC_ORIGIN과 브라우저 주소가 일치해야 한다.
- [Docker 검증기](../../../solo/check-docker.py)는 정적 검사, 격리 프로젝트의 config/up/wait/인증/기존 Markdown↔rich/AI/복원 및 --image 실행을 제공한다. 무조건 새 Compose 또는 DB를 만드는 대신 문제 재현(이미지 부재/잘못된 실행 위치/설정 누락/포트/볼륨 충돌) 후 기존 절차를 단순화한다.
- 신규 설치: 사용자에게 solo/compose.yaml, .env.example, 이미지 참조 또는 반입 tar를 준비하도록 안내. .env 복사 후 SOLO_PROJECT, SOLO_IMAGE(정식 digest 또는 검증된 로컬 태그), SOLO_DATA_VOLUME, SOLO_BACKUP_VOLUME, PORT, PUBLIC_ORIGIN, OWNER_PASSWORD를 명시. 프로젝트/볼륨명은 신규·기존 시나리오를 구별해 사용자 선택, 검증용 고유 이름 사용. 예제의 실제 비밀번호/키는 비워 둔다. 기본 localhost 유지; 외부 접속은 승인된 Windows nginx/프록시를 사용, 임의 0.0.0.0 노출 금지.
- 기존 설치: 실제 Compose 제어 파일과 image digest/OCI label, 소유권, 두 볼륨, DB generation 및 기존 .env 식별. 운영 제어 파일이 있으면 우선 사용. 신규 설치 예제로 기존 볼륨을 덮지 않는다. v0 연결 금지. 0.4.0은 최소 16자, #60 빌드는 12자, 긴 무작위 값 권장. 이미지 선택은 0.4.0/#60 절차에 따라 별도 확인.
- 폐쇄망: 신뢰된 반입 원본과 checksum/manifest/digest 대조, docker load 이후 image ID/OCI revision 및 플랫폼 일치 검사. tag를 쓰는 오프라인 이미지의 검증 ID와 registry digest를 혼동하지 않는다. 자동 pull/build 금지. 인증은 EXISTING_ONLY.
- 배포 절차 예시(신규 격리 폴더, 실제 .env 작성/이미지 확보 후): `docker compose --env-file .env -f compose.yaml config --quiet`, `docker compose --env-file .env -f compose.yaml up -d --pull never --no-build --wait solo`, ps/logs(민감 원문 공개 금지), stop/start/recreate. 실행 경로와 명령 매칭 확인. 설정 공개 출력 금지. volume 삭제 명령은 운영 문서 기본 절차에서 제외. 충돌 또는 알려지지 않은 볼륨이면 기동 중단·확인.
- 담당: solo/compose.yaml, .env.example, check-docker.py, tests/ai/compose.py(영향 시), solo README/OPERATIONS; 기존 운영 자산 제외. 공통 정책/DB/버전/LLM 계약 변경 없음.

## AC별 로컬 검증

| case | AC | 절차 및 합격 기준 |
|---|---|---|
| I61-V01 | AC1 | 실제 새 설치용 파일만 별도 폴더에 두고 합성 .env + 로컬 검증 이미지로 config/up/wait; 프로젝트와 지정 포트/볼륨, API readyz 200/정상 인증. repo root Compose 미사용. |
| I61-V02 | AC2 | 누락/잘못된 변수, 미존재 이미지, 중복 볼륨·포트 및 서로 다른 프로젝트를 합성으로 검사. 안전하게 거부 또는 명확히 경고 및 시작 중단, 기존 볼륨 무변경. |
| I61-V03 | AC2 | 문서 생성·저장/재시작/recreate 뒤 전수 비교; 별도 복원용 볼륨에 기존 CLI 백업 복원·내용/이력 대조; 검증용 자산만 정리. |
| I61-V04 | AC3 | `python3 check-docker.py`와 `python3 check-docker.py --run` 또는 동일 검증 이미지 `--run --image ...` 실제 실행. pull 없는 반입, 비루트·read_only·cap_drop·Origin, AI 설정 및 두 비밀번호 하한 이미지별 확인. |
| I61-V05 | AC3 | 사용자 가이드의 실제 신규 설치 명령을 깨끗한 임시 디렉터리에서 실행하고 실행/복구 로그 요약·정적/런타임 증거 구분. |

REUSE_DECISION: 기존 Compose와 검사 확대, 신규 오케스트레이터 금지. TEST_LIFECYCLE_REVIEW: 기존 #34/#48/#51/#59/#60 및 백업/인증 검사를 보존하고 추가 케이스를 기존 runner에 연결. UI_POLICY_RESULT: 화면 변경 없으면 N/A. 실제 Docker 불가 시 BLOCKED, 문서 검사 PASS와 구분.

## 완료 경계

로컬 격리 검증 및 문서 갱신까지. 운영 Compose/데이터 변경, 릴리스/태그/latest/GHCR, 이슈 종료 제외. 통합 최종 검증은 #65 이후 수행.

## 0.5.0 실행 기록

2026-12-22 Owner 승인으로 위 종료 경계를 확장한다. 기준 main `0a2f70345fbdf8a17d45986c2450f3b47c603fe3`, #61 주관, #62 → #63 → #65 순차, LOCAL_ONLY. 기존 구현·검증 결과가 없어 위 REUSE_DECISION과 TEST_LIFECYCLE_REVIEW에 따라 Solo 기존 코드와 회귀를 확장한다. SINGLE 구현 후 고위험 설치·데이터·UI 경계는 독립 read-only QA로 분리한다. 검증 후에만 FF main, GHCR SHA·0.5.0·latest, v0.5.0 Release, 백업·격리 복원 후 운영 전환 및 AC별 수동 종료가 허용된다. #60과 비교 Gate는 유지한다.

### Owner FINAL · AC별 인수 결과

[정식 0.5.0](https://github.com/planner77/bm_webeditor/releases/tag/v0.5.0) · [비공개 GHCR](https://github.com/users/planner77/packages/container/bm_webeditor-solo/1814431617) · linux/amd64 · `sha-b46f479533eb0a94cd60f562c188cee4f4ca7f67` · `ghcr.io/planner77/bm_webeditor-solo@sha256:77c0cccd754fbe0869b2bde2efc6efa0609155b4a1c5a3fdb2e494795a2f5a5d`

- AC1 · I61-V01/V05. 별도 폴더에 Compose와 예제만 복사했다. 신규 v1 프로젝트, loopback 포트, 전용 데이터와 백업 볼륨, config --quiet, up --pull never --no-build --wait, ps와 logs, readyz와 인증을 확인했다.
- AC2 · I61-V02/V03. 설정 누락, 이미지 부재, 동일 볼륨, Origin 불일치, 점유 포트, 다른 프로젝트의 기존 볼륨 및 프로젝트 재사용을 격리 사전 점검에서 모두 거부했다. 운영자는 기동 전에 같은 항목을 확인한다. Compose 자체의 자동 충돌 차단 기능으로 간주하지 않는다. stop/start와 재생성 후 원문·이력을 대조하고 별도 볼륨 복원과 링크 회수, 복원 후 재저장을 확인했다.
- AC3 · I61-V04. 반입 tar SHA256 0509e3f591eda61459023ee81810c74023f2b96a1efc7530b9fae6e0e7c52aa3. 임시 태그 제거 후 load, ID·revision·platform 확인과 pull 없는 기동에 27,154ms. 0.4.0은 15자 거부·16자 허용, #60 및 후보는 11자 거부·12자 허용. 오인증 거부, Origin·비루트·read_only·cap_drop, AI 구성 26건 및 CA 대조. UI_POLICY_RESULT N/A(설치).

[공통 검증 및 전환 기록](ISSUE_61.md#통합-검증과-운영-전환) · [실패·재검사](../../ISSUE_61_FAILURE_ANALYSIS.md). UI_POLICY_RESULT는 N/A(설치). Owner의 이번 명시적 위임 범위에서 AC1~3 수용. 이슈 종료는 GitHub에서 수동 처리한다.

## 통합 검증과 운영 전환

2026-12-22 KST · #61 주관 · [#62](ISSUE_62.md) · [#63](ISSUE_63.md) · [#65](ISSUE_65.md). 82328e5 → b8f06bb → c80d0e9 → d7bc1d4 → d4b0123 → [최종 코드 b46f479533eb0a94cd60f562c188cee4f4ca7f67](https://github.com/planner77/bm_webeditor/commit/b46f479533eb0a94cd60f562c188cee4f4ca7f67). 신규 19개 직접 케이스와 5개 통합 케이스를 대조했다. 과거 PASS 재사용 0건. 이전 설계·회귀를 유지하고 연계된 실제 Windows IME 및 Excel은 [#24 수동 절차](../../../tests/manual/windows-excel.md)로 별도 추적한다. 사내 모델·CA는 실제 시험하지 않았다.

- WSL2 Linux x64, Node 24.22.3, npm 11.19.1, Python 3.12.11, Playwright 1.66.1, Chromium 159.0.8154.6, Docker 29.8.0, Compose 5.5.1. runner SHA256 `f6dee9c2aa419f7f89b1e933a1bfa1e41cacf21ddf55b8247f32032331c846bf`, lock `5ae3fdc2a4c7d4f41ca306f3ce8ab9da0a5d7bdaec05730583223413f1e1ef4b`, solo/tests Git tree `9f60ffc7381b47508be506d97f95d4f513de993c`.
- 로컬 빌드 5,477ms, 이미지 ID `sha256:99225cdaf2b0a3b52554e9b4e4f46567696bf6f59232150e1616412000a1dd55`. solo/에서 BM_VERIFY_IMAGE를 이 이미지의 로컬 태그로 설정하고 `node verify.mjs --check-schema --v12 --windows` 실행. exit 0, 507173 ms, stdout/stderr 50393B, SHA256 `6e808aba550c405cf98cfd5c16dbdc4fa12145c7a683e7e98ccbc4c3de8fc9f5`. 원문은 비공개. Node 181건 제외 0, Python 이전 20건, schema·offline ci·build·브라우저·Docker·V12 통과.
- INT01/02 · [설치 검사](../../../solo/tests/integration/install.py)에서 인증 → 부모·하위 서식 → 셀과 후행 본문 → 전체 화면 → Ctrl+S → 재시작·재생성 → 재인증·원본 일치. 0.4.0/#60과의 별도 v1 호환·인증 검사 27,500ms.
- INT03 · [직접 브라우저](../../../solo/tests/integration/p0.py), 기존 검색·파일·공유·AI 모의 서버 및 React·Custom Element 회귀. 추가 초안 복제·양방향 버전 복원·고정 공유·탐색 27,227ms. V12에서 v0 보존 및 읽기 전용 거부 12건.
- INT04 · `python3 check-docker.py --run --v12 --image … --windows`를 runner에서 실행했다. 이미지 22개 파일 일치, 네트워크 차단·용량 부족, AI 설정 26건, 격리 복원과 링크 회수, 최신 기록과 호환 롤백을 확인했다. 의존성 변경 없음. npm audit 전체·운영과 Grype 0.124.0(DB 2026-12-20) 일치 0건. MIT 123, ISC 1, 런타임 고지 대조. npm CycloneDX 124개 SHA256 `dd776b24a46ecb2577b5569af45dc05d4770960769f0c1231c3e71cc1b6892cc`, Syft 이미지 5개 `3f062d8269bd485bbfeed24513493a689e1b33d0e2431d5c686d01b1c2c69595`. 공급망 검사 13,361ms.
- INT05 · Windows Chrome 159.0.8154.108 및 Edge 159.0.4402.72 headless 격리 프로필로 5개 폭·서식·표·전체 화면·R1 검사 69,568ms, 전후 화면 픽셀 36,800ms. 별도 Linux Xvfb IBus Hangul에서 BM_IME=1로 tests/editor/browser.py 11,597ms 및 tests/editor/host.py 8,061ms. 실제 Windows IME나 Excel을 대체하지 않는다.
- SINGLE 구현 후 MULTI 읽기 전용 QA 1명 3회. 초기 길이 제한·undo·입력 경로 지적을 수정하고 최종 diff와 합성 직접 증거를 재검토했다. 잔여 필수 결함 없음. Manager가 통합·성능을 검산하고 독립 QA가 최종 확인했다. 모델 세부 설정·effort·토큰은 미노출로 UNKNOWN. AGENTS.md는 기존 단일 writer·독립 QA·원격 정책 변경이 없어 N/A. 비교 영역 영향 없음.

### V12 성능

동일 실행의 6그룹 각 예열 3회와 본 측정 30회. 총 198회, 지표 18개, 변화율 6개 재계산. 아래 단위는 ms, retained_bytes는 바이트다. 각 배열은 중앙값·P95·최댓값. 입력 P95 50ms 및 공통 경로 P95 증가 10% 초과 없음. 요약 611B.

~~~text
v1-M1 display old 186.0 new [156.2, 170.0, 172.7] -8.6 %
v1-M1 input old 25.4 new [23.95, 26.3, 26.5] 3.54 %
v1-M1 save old 95.8 new [77.55, 94.3, 95.0] -1.57 %
v1-S1 display old 229.4 new [186.85, 218.0, 223.8] -4.97 %
v1-S1 input old 31.1 new [17.15, 19.8, 21.7] -36.33 %
v1-S1 save old 126.5 new [93.2, 108.8, 110.1] -13.99 %
rich display [162.2, 174.2, 178.2]
rich convert [77.3, 92.3, 93.6]
rich input [26.6, 27.3, 27.3]
rich paste [43.5, 45.3, 45.6]
rich save [97.45, 114.7, 114.7]
R1-100 retained_bytes [2264.0, 17764.0, 107192.0]
PASS rechecked 198 samples, 18 metrics, 6 common deltas. Investigate: []
~~~

### 게시와 운영

- push/admin, main classic 비보호, 태그 포함 상속 ruleset 0건, Actions 비활성·실행 0건 재조회. 코드 일반 FF 및 원격 SHA 대조 후 GHCR SHA 게시, digest pull·인증·서식 표 저장·재열기 확인, 동일 0.5.0과 latest 대조, v0.5.0 태그와 정식 Release 확인. 구판 0.4.0 및 불변 SHA 보존.
- Owner 미저장 내용 보호 확인. 기존 전용 Compose, .env, loopback 포트, 인증·LLM과 두 볼륨 유지. 온라인 및 쓰기 정지 시점 백업을 두 위치에 암호화하고 격리된 양쪽 이미지에서 9개 테이블을 전수 비교했다. 0.5.0 digest로 재생성 후 기존 데이터 동일, readyz·로그인·이력 확인. 합성 검증 문서 한 건을 저장하고 추가된 rev 1~2·영수증·정리된 초안 레코드 외 원본 불변을 확인했다. 재생성 후 재열기와 최신 백업의 양쪽 복원 검증 통과. 장애 시 쓰기 중지 후 최신 데이터를 보존하고 검증된 호환 경로만 사용한다. 과거 동결본으로 자동 복귀하지 않는다.

- GHCR SHA push 7,895ms, digest pull 2,345ms, 격리 브라우저 smoke 7,374ms, 0.5.0 push/pull 2,646/1,400ms, latest push/pull 2,537/1,402ms. 운영 전환 및 재생성 검증 33,920ms. 모두 exit 0. 데이터 변경 후 호환 이미지에 최신 복원본을 연결해 검증했으며 실제 운영 롤백은 실행하지 않았다.
- 사용자 승인으로 운영에 합성 문서 1건과 두 버전을 남겼다. 이전 문서의 모든 저장 버전을 인증 API로 다시 조회했다. 실제 운영 구성·문서·화면·백업·검사 원문은 공개하지 않는다. 이 기록과 후속 문서 전용 커밋은 제품 태그를 이동하지 않는다.
