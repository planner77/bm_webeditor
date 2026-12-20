# #38 · 공통 JSON v1 스키마와 독립 검증 자료 확정

[GitHub 원본](https://github.com/planner77/bm_webeditor/issues/38) · [상위 계획과 공통 실행 조건](ISSUE_37.md) · [설계](../../architecture/ADR-0037-document-model.md) · [이전 절차](../../architecture/SOLO_37_MIGRATION.md)

**CHATGPT_HANDOFF · DRAFT_NOT_VERIFIED** · HIGH · 2026-12-20 · main 55353d7e009b536882eceaeaebe605011bf66b97 · 선행 없음. [계약과 오류 코드](../../architecture/SOLO_38_MODEL.md) · [실패 원장](../../ISSUE_38_FAILURE_ANALYSIS.md)

엔진·React·DB에 의존하지 않는 문서 계약과 실행 가능한 JSON Schema, 의미 검증기, 수작업 기대값을 작성한다. #17의 표와 문서 버전은 구분한다.

## 실행 범위

- 담당은 Solo 단일 작성자다. 구현 범위는 `solo/document/model, schema, tests/model`이다. 공통 파일 변경은 선행 결과를 병합한 뒤 한 명만 수행한다.
- REUSE_DECISION · #17 표 좌표 계약, #20 JSON 결과와 Solo의 기존 필드 한도.
- UI_POLICY_RESULT · 직접 화면 변경 없음. API 변화는 후속 소비자 검증에 연결한다.
- TEST_LIFECYCLE_REVIEW · 기존 회귀를 유지하고 [V01](../../architecture/SOLO_37_VALIDATION.md#v01)를 검증 목록에 등록한다. 스키마·예제 묶음·독립 기대값·오류 코드 표를 남긴다.

## 후보 자체 검사 결과

아래 표시는 후보의 부분 검증 결과다. 전체 제품 검증과 Owner 수용은 열려 있다.

- [x] 서식 원본 형식 `bm.document`와 교환 파일 `*.bmdoc.json`의 식별자·스키마 버전·메타데이터 및 자산 참조 한계를 고정한다.
- [x] 블록 ID·마크·스타일·표 점유 격자·자산 참조와 포맷 버전을 검증한다.
- [x] 알 수 없는 필드와 스키마, 중복 ID, 잘못된 병합, 외부 실행 속성, 한도 초과를 조용히 제거하지 않는다.
- [x] 정규 직렬화 재실행 결과가 같고 입력 객체가 바뀌지 않는다. 다른 엔진에 대한 import 0건을 확인한다.
- [x] 검사·실패·재검사·미실행 및 사용자 안내를 실제 결과로 갱신한다.

## 작업과 인계

- workflow_mode=CHATGPT_HANDOFF. Owner의 다음 단계 진행 및 필요 시 Codex 인계 요청에 따라 `handoff/issue-38`에 후보만 보관한다. 정확한 SHA와 대조 결과는 [#38](https://github.com/planner77/bm_webeditor/issues/38)에 남긴다. 기존 Owner 설정 확인과 [#34 기록](ISSUE_34.md), #37과 동일한 원격 설정 확인 범위를 적용한다.
- execution_mode=SINGLE로 요구사항과 선행 자료를 분석하고 작성했다. HIGH 공통 입력 계약의 경계값·재직렬화 독립 검토에만 MULTI로 전환해 읽기 전용 QA 1회, 작성자 1명으로 제한했다. 희소 배열, 파일 포장 시 한도, 이미지 참조를 보강했다. 파일 편집 중복 0. 모델·effort는 기본 상속, 정확한 모델·effort와 토큰은 계측 미제공으로 UNKNOWN이다.
- REUSE_DECISION · #17 좌상단·고정 리비전 의미와 Solo의 문자열·요청 한도, ADR 예제, 기존 Solo registry를 재사용한다. 엔진별 데이터를 정식 저장 형식으로 채택하지 않는다. 제품과 비교 후보에 새 패키지, 실행 의존성, lock 변경이 없다. Python jsonschema는 외부 검증 도구로만 사용했다.
- TEST_LIFECYCLE_REVIEW · 기존 검사 삭제 0. [Solo 실행 목록](../../../solo/verify.mjs)에 V01과 독립 검사를 등록하고 모델·스키마·fixture 하위 경로를 지문에 포함했다. #33·#34 실패 이력에 따라 저장·공유·AI·준비 상태·오프라인 빌드·브라우저·Docker를 구분한다. 제품 런타임, Docker 허용 목록, 비교 후보 계약과 평가 분모는 변경하지 않았다. 비교 앱 전체 Runner, 실제 Excel·IME 및 운영 데이터 전환은 범위 밖이다.
- UI_POLICY_RESULT=N/A. 화면, 제품 조작, 운영·권한 정책이 그대로여서 DESIGN과 AGENTS 변경도 N/A. README 두 곳과 설계·검증·회귀 문서를 갱신했다. #39 변환, #40 저장, #41 이전, #49 전체 화면·개요 구현은 시작하지 않았다.

## 실행 증거

Linux x64, Node 24.24.0, npm 11.21.3, Python 3.12.16, jsonschema 4.26.0. 원격 경로별 blob을 대조한 작업 사본에서 실행했다. 기존 결과 재사용 없이 대상 코드를 검사했다. Solo 입력 SHA-256 `71f4aac342ffc3624f4e44556adf91bbff26f2d8fb381a8ab29621fdad8f712e`, lock `859265de574b1e3cabeb68a84a862b5eb0d3f11dfb055094ff78a2dca0f2ee56`, 스키마 `c41919326f3562a47ebe7bfdf67a36a098a1ad358ca0e657292932a926fb6173`. 자료 묶음·최초 실패·재검사는 원장을 따른다.

| 범위 | 결과 |
| --- | --- |
| Node V01 | 전체 3회(35/38 → 38/38 → 38/38), 직접 재검사 1회 5/5. 최종 777ms. 미정의 속성·잘못된 참조 수용 0건. 모델 외부 의존 import 0건. |
| 경계값 | 깊이 32, 노드 100,000, 표 면적 50,000과 초과 검사 518ms. 이 지점까지 테스트 프로세스 최대 RSS 114,888 KiB로, 모듈 단독 메모리나 운영 용량 측정치는 아니다. 본문·바이트 경계 101ms. 제안 상한 유지. |
| Draft 2020-12 | 통합 최초 1회 실패 뒤 직접 1회 및 통합 1회 통과. 스키마 유효, 정상 3건 수용, 비정상 28건 거부. Node와 중복되는 입력이다. |
| 제품 전체 | `node verify.mjs --check-schema` 두 번째 실행 2.456초, exit 1 ENOTCACHED. 기존 검사 중 별도 6건 통과. 빌드가 필요한 2건과 브라우저는 미완료. 최종 통합·분리 실행 로그 합계 4,657바이트를 요약 1,029바이트로 집계했다. |
| Docker | 정적 1회 통과. 실기동 1회 차단. 이미지 빌드·운영 반영 없음. |

## 남은 조건

로컬 Codex가 단일 작성자를 승계한다. 후보와 최신 main의 조상 관계를 검증하고 [검증 명령](../../architecture/SOLO_38_MODEL.md#재현)을 새로 실행한다. [원장](../../ISSUE_38_FAILURE_ANALYSIS.md)에 이력과 미실행 해소 근거를 추가하고 이슈에 실제 결과를 남긴다. 모든 필수 검사와 권한·설정 확인 전 main 반영은 차단한다. NOT PUBLISHED / NOT DEPLOYED / OPEN. 별도 승인 없이 이슈 종료·배포·후속 구현은 진행하지 않는다.

## 로컬 인수 계획 · 2026-12-20

- [인계 지시](https://github.com/planner77/bm_webeditor/issues/38#issuecomment-7884663709)에 따라 후보 `7615e086f32db1bc6981d4533c4b221cc96db87f`와 단일 부모인 최신 main을 대조하고 분리된 깨끗한 worktree에서 기존 커밋을 승계했다. 기존 인증으로 planner77 admin/push, ruleset·main 보호 없음, Actions 비활성 및 실행 0건을 API로 확인했다.
- workflow_mode=CHATGPT_HANDOFF 수신, 로컬 작성자 1명. SINGLE로 분석하고 HIGH 공통 입력의 링크 판정 변경에 한해 독립 읽기 검토 1명으로 MULTI 전환. 실행·수정·최종 판정은 관리자가 담당한다.
- REUSE_DECISION / TEST_LIFECYCLE_REVIEW · #33·#34 원장과 #37 V01을 대조했다. 기존 R1·오류 표·Python 대조기를 확장하고 기존 8건과 브라우저·Docker 검사를 유지한다. lock과 런타임은 변경하지 않는다.
- AC2~4 링크 오류 재현 및 직접 재검사 후 AC1~5 전체 Solo 검사, 격리 Docker 실기동, 문서 및 회귀 매핑, 원격 설정 재확인 순으로 진행한다. Owner가 승인한 종료점은 조건 충족 시 일반 fast-forward와 #38 기록까지다.
