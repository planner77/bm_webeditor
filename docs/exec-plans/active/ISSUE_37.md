# #37 · BM Solo 문서 모델과 편집기 실행 계획

[상위 이슈](https://github.com/planner77/bm_webeditor/issues/37) · [설계](../../architecture/ADR-0037-document-model.md) · [이전](../../architecture/SOLO_37_MIGRATION.md) · [검증](../../architecture/SOLO_37_VALIDATION.md)

## 의존성과 착수 순서

[#38 종료](https://github.com/planner77/bm_webeditor/issues/38#issuecomment-7884859519) 후 [#39 독립 변환기와 V02 검증](ISSUE_39.md)을 마치고 기존 Markdown 서비스의 #39 이미지를 비공개 GHCR에 게시해 로컬 운영에 적용했다. 저장 API를 포함한 [#40 0.2.0](ISSUE_40.md)은 게시했고 서식 편집기는 후속 범위다. #41은 반드시 복제본에서 진행한다. #49는 추가 요구를 반영한 번호로 #47·#48의 선행 작업이다. 번호순으로 일괄 실행하지 않는다.

| Issue | 작업 기록 | 직접 선행 | 검사 |
|---|---|---|---|
| [#38](https://github.com/planner77/bm_webeditor/issues/38) | [공통 JSON v1 스키마와 독립 검증 자료 확정](ISSUE_38.md) | 없음 | V01 |
| [#39](https://github.com/planner77/bm_webeditor/issues/39) | [Markdown/GFM 변환과 원문 보존·손실 보고](ISSUE_39.md) | #38 | V02 |
| [#40](https://github.com/planner77/bm_webeditor/issues/40) | [버전별 원본 저장과 동시 편집·복원 API](ISSUE_40.md) | #38, #39 | V03 |
| [#42](https://github.com/planner77/bm_webeditor/issues/42) | [편집 엔진 어댑터와 입출력 계약 검증](ISSUE_42.md) | #38, #39 | V06 |
| [#41](https://github.com/planner77/bm_webeditor/issues/41) | [기존 전 버전 무손실 이전 도구 및 복귀 리허설](ISSUE_41.md) | #40 | V04 V05 |
| [#43](https://github.com/planner77/bm_webeditor/issues/43) | [React WYSIWYG 작업면과 안전한 모드 전환](ISSUE_43.md) | #40, #42 | V07 |
| [#45](https://github.com/planner77/bm_webeditor/issues/45) | [공유·검색·내보내기·AI의 버전별 렌더링](ISSUE_45.md) | #39, #40 | V09 |
| [#44](https://github.com/planner77/bm_webeditor/issues/44) | [자동 초안 보존·재시작 복구와 충돌 처리](ISSUE_44.md) | #40, #43 | V08 |
| [#46](https://github.com/planner77/bm_webeditor/issues/46) | [병합 표·Excel 클립보드와 이미지 참조 보존](ISSUE_46.md) | #42, #43, #45 | V10 |
| [#49](https://github.com/planner77/bm_webeditor/issues/49) | [제목 기반 문서 개요와 편집·보기 전체 화면](ISSUE_49.md) | #43, #45 | V13 |
| [#47](https://github.com/planner77/bm_webeditor/issues/47) | [React와 Web Component 재사용 계약 및 호스트 검증](ISSUE_47.md) | #42, #43, #44, #45, #46, #49 | V11 |
| [#48](https://github.com/planner77/bm_webeditor/issues/48) | [통합 회귀·이전 리허설 및 운영 전환 판정](ISSUE_48.md) | #41, #44, #45, #46, #47, #49 | V12 V13 |

[#40 상세 계획](ISSUE_40.md)과 [저장 API](../../architecture/SOLO_40_PERSISTENCE.md)에 V03 실행 근거를 연결했다. #40은 새 v1 DB에서만 원본 저장·재시도·복원을 구현했다. 0.2.0과 latest는 새 v1 전용이다. 기존 데이터 이전이 가능해질 때까지 운영 교체와 #40 종료를 보류한다. #41의 선행 저장 계약과 V03 검증 근거는 #40 기록에 남겼다.

## 결정과 범위

- 2026-12-20 Owner 요청에 따른 설계와 구현 단위 등록. 기준 [b935feb](https://github.com/planner77/bm_webeditor/commit/b935feb171c3830940c2df2e7e2db62c6c43310a). 추가 요구는 Markdown으로 표현할 수 없는 서식의 별도 포맷, 편집·보기 전체 화면, 제목 기반 개요다.
- 결정은 기존 Markdown 원문과 새 서식 JSON의 버전별 분리, 전용 교환 파일, 단일 편집 세션의 재사용이다. 사내 포털의 인증과 업무 데이터를 모델에서 제외한다. 구현·엔진 최종 채택·운영 DB 전환·공개 SDK 제공은 별도다.
- REUSE_DECISION · #13·#17·#20 관측, #33·#34의 최신 코드 및 원장 검토. [기존 실행 계획](PLAN.md)과 #24~#28의 비교 기준을 유지한다. #33의 종료 권한을 포함하지 않는다.
- UI_POLICY_RESULT · [설계](../../architecture/ADR-0037-document-model.md) 4·7절에 상태별 화면과 동작을 명시했다. 실제 UI 변경은 없으며 제품 구현 시 브라우저 증거를 추가한다.
- TEST_LIFECYCLE_REVIEW · 기존 테스트와 합성 자료를 보존한다. V01~V13은 후속 검증 계획이며 실행 PASS가 아니다. 실패 시 이슈별 append-only 원장과 [회귀 인덱스](../../REGRESSION_INDEX.md)를 함께 갱신한다.

## 실행 조건과 현재 증거

문서 작업은 SINGLE, 별도 위임 0. 모델·effort·토큰의 실측은 도구 미제공으로 UNKNOWN이다. 후속 코드는 LOCAL_ONLY, SINGLE로 요구사항을 분석하고 AGENTS §5.1을 적용한다. 원본 전환·공유·복귀는 HIGH로 독립 읽기 검토와 Owner 승인을 요구한다. 검증 완료 전 release·운영 변경은 허용하지 않는다. 공통 모델 작성은 #38 한 곳에서 시작하며 다른 모듈은 계약을 복제하지 않는다.

- 설계 점검으로 Node 24.24.0과 기존 Solo store/backup을 사용해 임시 SQLite에서 1회 시험했다. 문서 3개(부모·자식·휴지통), 저장본 4개, 과거 버전 링크 1개, BOM·CRLF·결합문자를 포함했다. 제안 DDL에 Markdown 메타데이터를 추가하고 기존 세 테이블 전체 행과 본문 바이트가 일치했다. 트랜잭션 취소 후 재처리, 재실행 추가 0건, 일반 복사 링크 1개·복원 모드 0개, 누락 payload 거부와 고의 훼손 탐지까지 확인했다. 실제 이전 도구·운영 DB·장애 복구 완료 증거로 사용하지 않는다.
- 문서 검증 범위는 상대 링크, 이슈와 작업 기록, 선행 그래프, 예제 JSON과 DDL, 원격 변경 경로·지문이다. 실행 요약은 [#37](https://github.com/planner77/bm_webeditor/issues/37)에 기록한다. 코드·lock·이미지·DB 변경 없음. 제품 테스트·실환경·게시·배포는 이 문서 변경에 해당하지 않는다.
- GitHub 기존 연결 planner77 push/admin, main 비보호, rulesets와 기존 Actions 실행 없음 확인. Actions permissions API는 직접 조회할 수 없어 [#34 동일 기준의 설정 검증](ISSUE_34.md)과 기존 Owner 설정 확인을 적용한다. 일반 fast-forward 후 SHA를 대조한다.


### #41 상세 설계 및 실행 조건 (2026-12-20)
[#41 Work Packet](ISSUE_41.md) · [이전 도구 상세](../../architecture/SOLO_41_MIGRATION_TOOL.md). #40 게시·검증된 저장 계약을 사용하되 #40 종료 보류 유지. #41은 #36 실제 역할 호출 확인 후 SINGLE 분석 및 독립 QA로 격리 복제본에서 전수 이전/복귀를 검증한다. #48 V12 전환 Gate는 별도이며 운영 DB·볼륨·digest는 변경하지 않는다. V04/V05 실행 결과와 실습의 한계는 [#41 결과](ISSUE_41.md)를 따른다.
