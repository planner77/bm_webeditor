# Issue #61 — Docker Compose 설치·실행 구성

- 상태: PLAN / OPEN · 2026-12-22 Owner 상세 설계 승인 범위 · 기준 main `b6d388399f895ca1eaf087b4bc04bda6a70e4f40`.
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
