# #40 실패 및 미검증 기록

[Work Packet](exec-plans/active/ISSUE_40.md) · [상세 설계](architecture/SOLO_40_PERSISTENCE.md) · [회귀 인덱스](REGRESSION_INDEX.md)

2026-12-20 · 기준 main `6032fce93a536441547521fa723a840fddeadd95` · 문서 계획만. #40 제품 코드·fixture·DB·이미지의 실제 실행 실패는 아직 관측하지 않았다.

- I40-N01 · AC1~4 / V03-01~13 · NOT TESTED. 이번 작업에서 소스와 기존 보고를 대조했으나 새 API/DDL/트랜잭션·독립 검토·브라우저/Docker 및 로컬 실행은 Codex 구현 후 필수다. source/fixture/env/명령/exit/시간은 실행 전 미수집. [V03 세부](exec-plans/active/ISSUE_40.md) 참조. #38/#39 PASS는 이전 증거로 유지하고 #40 PASS로 전용하지 않는다.
- I40-B01 · 원격 설정 확인 · Actions permissions API 연결 도구의 허용 경로 제한(HTTP 400); 실제 활성화 설정 직접 재조회 불가. main 보호 없음, rulesets 0, admin/push, runs 0 및 #39 최신 로컬 비활성 기록 확인. Owner가 이번 문서만 해당 기록 사용 및 일반 FF를 명시 승인함. 후속 구현의 원격 설정 재확인 의무와 미승인 게시/종료 금지는 유지한다.

구현 중 실패/취소/차단은 새 ID와 source·환경·명령/exit·기대/실제·원인·수정·재검사를 append-only로 기록한다. #33/#34/#38/#39 원장과 #24~#28 미검증 조건은 변경하지 않는다.

## 2026-12-20 구현 중 관측과 정정

환경·lock·M1/M2/R1/D1/S1 및 최종 구현 SHA는 [Work Packet](exec-plans/active/ISSUE_40.md) 기준이다. 중간본은 base 815f50c 위의 미커밋 상태로 별도 Git SHA가 없다. 아래 짧은 지문은 당시 tests/persistence/v03.test.mjs SHA-256 앞 16자다. 직접 명령은 solo에서 `node --test`와 해당 파일, 부분 실행은 기재한 이름의 `--test-name-pattern`을 사용했다. 원문은 비공개로 보관했다.

- I40-F01 · AC1/3 V03-03/04 · ba114c2c62fb2a1e. 5건 중 2건 실패(exit 1, 2.256초). 코드 블록에 language가 없어 projection 한도 전에 REQUIRED 422, 한글 HTTP 길이를 문자 수로 계산해 한도 이내 기대가 413이었다. 필수 필드와 Buffer.byteLength로 fixture 수정. 03/04 직접 2/2 exit 0, 1.416초. 확대 13/13 exit 0, 13.649초.
- I40-F02 · AC1~3 V03-04/10 · b5131cac82b59135. 독립 QA 지적과 추가 손상 검사 3/3 실패(exit 1, 1.427초). 489자 태그가 정리 후 638자로 저장돼 이후 갱신 불가, 재해 복원 중 링크 삭제 전 대상 노출, valid FK를 유지한 영수증 대상 변경을 검출하지 못했다. 정리 후 길이와 저장 태그 검증, 비공개 임시 경로와 배타적 linkSync, receipt_sha256을 추가했다. 후속 5건 중 원래 3건 통과. 대상 경쟁·오류·SIGKILL까지 확대했다. 강제 종료 후 임시 폴더는 자동 공개하지 않으며 [취급 절차](../solo/OPERATIONS.md)를 따른다.
- I40-F03 · AC3 V03-04 · b05996b1ea433337. 5건 중 1건 실패(exit 1, 1.701초). 500001단위 단일 rich 본문은 #38 LENGTH가 합계 TEXT보다 먼저 발생해 HTTP 422였다. 본문 초과만 413으로 매핑했다. 비정규 과거 메타데이터·UTF-16 DB·rich 링크 차단 포함 직접 7/7 exit 0, 3.294초. 확대 23/23 exit 0, 17.460초. Chromium 직접 2회 exit 0(14.655초, 재로그인 추가 후 12.554초).
- I40-F04 · AC1/3 V03-01/05/07 · 2368e9ff231dc57a. 같은 프로세스의 파일 잠금 해제 가능성 때문에 일반 fd 검사를 SQLite readOnly로 변경했다. QA 재검토에서 지적한 cache_size=2, 50만 자 저장 중 commit 직전 SIGKILL을 재현했다. hot v1 0/1 exit 1, 0.474초. 저널 롤백이 필요한데 쓰기 가능한 연결 전 조회가 실패해 재기동 503이었다. 고정 DB 세대만 immutable URI로 읽고 실제 복구와 검증은 일반 연결로 분리했다. hot v1 복구, hot v0 DB·저널 불변, 외부 프로세스 잠금 유지 3/3 exit 0, 0.781초. QA 재확인 완료.
- I40-F05 · AC4 V03-12 · 구현 211cc1a, 로컬 이미지와 DB 버전은 Work Packet과 동일. Syft/Grype 실행 후 집계에서 파일 6개에도 version을 요구해 KeyError(exit 1, 32.010초). 최초 SBOM SHA-256 `bb8435b64571f39b14b2d20d87b6db0ec675265c04007ada230587e853b28978`. OS·파일·앱·라이브러리를 구분해 원본 대조 exit 0, 0.056초. 동일 이미지 재스캔과 수량·버전·취약점 대조 exit 0, 17.211초. 제품 파일 변경 없음.
- I40-N01 후속 · 211cc1a에서 직접 26/26, Solo 전체 Node 104/104, 독립 schema, Chromium, Docker 및 QA 결과를 [실행 기록](exec-plans/active/ISSUE_40.md)에 연결했다. 실제 Docker 임시 4 KiB에서 SQLITE_FULL(13)→ENOSPC를 직접 확인(exit 0, 1.023초)하고 전체 격리 검사를 수행했다. 기존 v0 이전·실환경·배포 및 Owner FINAL은 이 결과에 포함하지 않는다.
- I40-B01 후속 · 이번 로컬 GitHub API 조회는 직접 성공했다. 착수 시 actor admin/push, main 비보호, rulesets·적용 규칙 0, Actions enabled=false, runs 0이었다. 이전 Owner 예외를 재사용하지 않는다. 반영 직전·직후 재확인 결과는 Issue 원본에 남긴다.

- I40-N02 · 2026-12-20 · 후속 릴리스 운영 전환 NOT TESTED / Owner 보류. 0.2.0(c13406c)은 v0 기동을 거부한다. #39의 고정 digest와 설정을 그대로 유지하고 기존 볼륨에 신규 이미지를 연결하지 않았다. v0→v1 실제 이전, 교체 후 운영 smoke 및 수동 종료는 보류했다. 격리 기동과 운영 교체는 별개다. [#41 복제본 검증](exec-plans/active/ISSUE_41.md) 및 [#48 전환 판정](exec-plans/active/ISSUE_48.md) 후 재평가한다. [GHCR 및 기존 서비스 유지 확인](exec-plans/active/ISSUE_40.md).

### I40-N02 후속 · 2026-12-21 운영 전환 대조

0.2.0의 v0 기동 거부와 당시 미배포 기록은 유지한다. 기존 데이터 이전 대기 사유는 해소됐고 #40 최종 수용이 남았다. [#48의 0.3.0 실제 전환](exec-plans/active/ISSUE_48.md#030-운영-전환)에서 원문·관계·링크 차이 0건을 확인했고, [#59의 0.4.0 적용](exec-plans/active/ISSUE_59.md)에서 v1을 유지했다. 동결 v0는 보존하며 쓰기 후 또는 변경 여부 불명 시 재가동하지 않는다. 별도 장비 복구와 #24 실측은 미검증이다.

### Owner FINAL · 2026-12-21

I40-N02의 이전 보류 사유 해소와 V03 결과를 최종 수용했다. 기존 v0 기동 거부와 쓰기 후 복귀 제한을 유지한다. [최종 판단 및 잔여 항목](exec-plans/active/ISSUE_59.md#2026-12-21-인수-검토)에서 #24와 #26~28의 기존 조건을 유지한다.
