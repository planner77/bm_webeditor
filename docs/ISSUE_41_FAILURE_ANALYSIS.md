# #41 실패·차단·미검증 기록

[Work Packet](exec-plans/active/ISSUE_41.md) · [이전 계약](architecture/SOLO_41_MIGRATION_TOOL.md) · [회귀 인덱스](REGRESSION_INDEX.md)

2026-12-20 · 문서 설계 기준 main `96375380b034bbcef24adff912d9786dbb76d379`. 구현/fixture/운영 데이터 실행 없음. 아래는 실제 고장 관측이 아닌 미실행/차단 기록이다.

- I41-N01 · AC1~4 V04-01~07/V05-01~07 · NOT TESTED. 실제 CLI, 독립 oracle, crash/space/lock/data mutation, v0/v1 복귀, 브라우저/Docker, 공급망 및 독립 QA는 로컬 구현 후 실행한다. source/fixture/env/명령/exit/elapsed는 실행 전 미수집. 기존 #38~40 증거를 V04/V05 성공으로 전용하지 않는다. v0 태그 정리 후 초과 등 비호환은 실제 fixture로 재현할 예정이며 운영 데이터에서 발생했다고 주장하지 않는다.
- I41-B01 · #36 역할 호출 / V05-07 · 선행 실호출 미검증. [#36 기록](exec-plans/active/ISSUE_36.md)에서 TOML/config/read PASS, prompt-input bwrap 제한 BLOCKED, 실제 role invocation NOT TESTED. 로컬 Codex에서 실제 지원 모델·설정 및 read-only QA 역할을 확인한다. 미확보시 독립 검토와 완료 gate BLOCKED. 이 문서 작업은 SINGLE(0 위임).
- I41-B02 · 원격 설정 · Actions permissions 및 적용 rules API는 연결 도구 제한으로 직접 조회 불가(HTTP 400). main protected=false, rulesets 0, admin/push true, runs 0 및 #40 최신 로컬 disabled 확인 기록을 대조했다. Owner가 이번 문서만 기존 #40 기록 사용 및 일반 FF를 승인했다. 실제 구현 후 원격 gate는 새로 직접 확인해야 한다.
- I41-N02 · 운영 전환 NOT TESTED/미승인. 0.1.0 고정 digest 유지, 0.2.0/latest v0 연결 금지, 운영 DB/볼륨/.env/이미지 미변경; #40 종료 보류, #48 및 별도 Owner 전환/쓰기 Gate 유지. #24 실제 Windows 및 #26~28 gate 유지.

실제 실패/취소/차단은 신규 ID에 AC/case, source/fixture/env, 명령/exit, 기대/실제/원인, 영향, 수정, 재검사/잔여 위험을 append-only 기록한다. 원장에 실제 데이터·key/hash·raw logs 금지.

## 2026-12-20 · 격리 구현 중 실제 관측

공통 환경·fixture·명령과 최종 수치는 [실행 기록](exec-plans/active/ISSUE_41.md)의 2026-12-20 결과를 참조한다. 이전 설계의 미실행 기록은 위에 보존한다.

- I41-B01 후속 · Codex 0.179.0 기본 홈에서 config/read는 미신뢰 project, agents 비활성. 임시 홈에서 복제본만 trusted로 지정하고 config/read와 model/list를 재조회했다. 세션의 명시적 bm_qa 역할 호출로 누락 rev 검출, 이후 같은 검토자에게 독립 검토 요청. 사용자 전역 설정 변경 0.
- I41-F01 · AC1 V04-01. 기준 0b26236 작업 중 합성 v0 API 1행의 inspect가 HEADER(exit 2), 수정 후 INVALID_JOB(exit 3). DB 페이지 크기 두 바이트를 건너뛰지 않았고 이 Python 배포판에 F_OFD_SETLK 상수가 없었다. 첫 두 작업본 지문과 시간은 미수집이다. 헤더의 18·19번 바이트 및 Linux x86_64 UAPI를 확인해 수정했다. inspect→prepare→migrate→resume→verify→rehearsal exit 0, 재개 추가 0. a80d4d8의 V04-01/02와 V05-01 잠금·hot/WAL 검사에 고정했다.
- I41-F02 · AC2 V05-02. 최초 v05.py 7건 중 1건 오류(exit 1, 30.647초, 0b26236 작업 중). 24MiB tmpfs를 채우는 테스트 파일이 close에서 ENOSPC를 재발생시켜 SQLite FULL 검사에 도달하지 못했다. 테스트 파일만 무버퍼로 변경해 unshare -Urnm python3 tests/migration/space.py 2.646초 및 V05.test_02_io 7.499초 exit 0. 실제 준비·배치 SQLITE_FULL, 공간 회수 후 252건 처리. 수정 구현 a80d4d8.
- I41-F03 · AC2 V05-01/02. a80d4d8 독립 QA 첫 검토에서 hard link 생성 후 예외가 나면 성공처럼 보이는 파일이 남았다. phase만 verified로 변경할 때의 검증 증거 누락도 재현했다. tree 5e3425a25d0d4a492b2f92d236118b7396063801의 v05.py V05.test_02_publication_errors V05.test_01_verified_tamper exit 1, 4.780초, 4개 하위 판정 실패(디렉터리 동기화·임시 링크 삭제·후속 검사·표식). 후속 검사 주입점은 수정하면서 추가했다. 이번 호출이 생성한 inode만 예외 시 회수하고 별도 stage 지문을 확인한다. 위 두 검사와 test_02_kill_publication 3/3 exit 0, 16.081초. 수정 0651454.
- I41-F04 · AC3 V05-02/04/05. a80d4d8 정적 QA에서 기존 순차 기동만으로 동시 writer 거부, 권한 사전 검사만으로 쓰기 중 EACCES, 저장 시점 검사만으로 재기동 후 신규 폐기 키 404를 입증할 수 없었다. 실제 쓰기 경합, 공개 직전 권한 거부, 후보 지문과 쓰기 전후 복귀 명령, 복귀 후 신규 폐기·유지 링크와 rich receipt 재생을 추가했다. 0651454 직접 4/4 exit 0, 18.448초, 전체 결과는 작업 기록 참조.
- I41-F05 · AC2/3 V05-02/04/05. 0651454 재검토에서 SIGKILL 직후 active 파일이나 일부 복귀 파일만 남아도 기존 서버가 완료 기록을 알 수 없고 Docker가 별도 사본만 확인한다는 증거 공백을 확인했다. 89d0086에서 후보와 복귀 묶음별 지문·전수 비교와 --check를 추가했다. 기동 전 검사, 불완전 세트 차단, 실제 CLI 반환본의 고정 이미지 검사를 연결했다. 잔여 파일 자동 삭제·자동 재사용은 금지한다. 도구 밖에서 파일을 직접 열 때 이 검사를 강제하는 기능은 없다. 운영 접근 통제는 #48에서 재검증한다.
- I41-N02 유지 · 실제 DB·운영 쓰기·새 게시·배포·Windows Excel·실제 IME·사내 LLM 미실행. #40과 #41 OPEN, #48 별도 전환 판단.
- I41-F06 · AC4 사용자 예제. 89d0086에서 격리 예제 추출 경로를 잘못 지정해 최초 실행은 의도한 별도 checkout 대신 검증용 Solo에서 같은 lock과 빌드를 다시 생성했다. 비정규 임시 경로가 PATH로 거부됐다(exit 2, 2.384초). 빈 추출 폴더의 npm ci도 EUSAGE로 중단됐다(exit 1, 0.388초). 소스 변경 없음, dist 3개 지문 일치. 별도 clean clone과 정규 절대 경로에서 설치부터 가이드 전 명령·쓰기 후 복귀·원문 분류 대조까지 exit 0(9.576초). 동시 재빌드 영향을 배제하기 위해 같은 SHA의 독립 복제본에서 verify.mjs --check-schema 전체를 추가 실행했다.
- I41-F07 · AC4 89d0086 검토. 사용자 안내에서 기존 대상 오류를 2로 분류했으나 실제 EXISTS는 4다. 운영 가이드 표를 수정하고 합성 D1 후보로 rehearsal 대상 재사용 4, --check candidate 기록 부재 4, 기록 존재·링크 변경 OUTPUT 3을 개별 확인했다. 3/3, 검사 프로세스 exit 0, 2.158초. 코드·fixture 변경 없음.

### I41-N02 후속 · 2026-12-21 운영 전환 대조

#41의 합성 DB 검증은 2026-12-20 최종 수용됐다. 운영 이전은 별도 승인을 거쳤다. [#48의 0.3.0 실제 전환](exec-plans/active/ISSUE_48.md#030-운영-전환)에서 원문·관계·링크 차이 0건을 확인했고, [#59의 0.4.0 적용](exec-plans/active/ISSUE_59.md)에서 v1을 유지했다. 동결 v0는 보존하며 쓰기 후 또는 변경 여부 불명 시 재가동하지 않는다. 별도 장비 복구와 #24 실측은 미검증이다.

### Owner FINAL · 2026-12-21

I41-N02의 운영 전환은 #48에서 별도로 수용했다. #41은 합성 DB 이전·복귀에 대한 기존 승인 범위를 유지한다. [최종 판단 및 잔여 항목](exec-plans/active/ISSUE_59.md#2026-12-21-인수-검토)에서 #24와 #26~28의 기존 조건을 유지한다.
