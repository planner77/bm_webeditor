# Issue #62 — 새 문서 기본 서식 원본

- 최초 상태: PLAN / OPEN · 2026-12-22 Owner 상세 설계 승인 범위 · 기준 main `b6d388399f895ca1eaf087b4bc04bda6a70e4f40`.
- 원격 이슈: [#62](https://github.com/planner77/bm_webeditor/issues/62) · 위험 HIGH · 선행/연계: #38~#45, #47; #63 후속.
- 관리: workflow_mode=LOCAL_ONLY, execution_mode=SINGLE. 담당은 로컬 Codex 단일 writer. 분리 검토가 필요한 경우에만 실제 모델·effort·범위·호출 수·근거 기록. HIGH 경계 및 최종 통합은 독립 read-only 전문 검토 필요성을 기록하고 수행한다.
- [공통 설계·통합 검증](../../architecture/SOLO_61_65_P0.md) · [AGENTS](../../../AGENTS.md) · [DESIGN](../../../DESIGN.md) · [회귀 인덱스](../../REGRESSION_INDEX.md) · [실패/미검증 원장](../../ISSUE_62_FAILURE_ANALYSIS.md).
- 이번 작업은 계획만, 제품 검사 NOT TESTED. 실제 시작/종료, source·lock·fixture·환경 지문, 명령/exit/case 수, elapsed, raw/summary 크기, 호출/토큰(미측정 UNKNOWN), 실패/미실행, 승인 상태를 착수·완료 시 갱신한다.

## 현재 확인 및 설계

- [app.jsx](../../../solo/app.jsx)의 fresh(parent)는 title/body/tags/parent를 반환, newDoc(parent)는 replace(fresh(parent)), 빈 workspace와 휴지통 이동 후에도 fresh 사용. rich 판정은 doc.content.kind, content()는 adapter.snapshot() 또는 Markdown body. replace는 새 work session/draftKey·selection/preview reset; recover와 import는 fresh에 실제 content를 합친다.
- [모델](../../architecture/ADR-0037-document-model.md), [adapter](../../../solo/editor/adapter.mjs), [표 유틸](../../../solo/editor/table.mjs)의 paragraph()/uid() 재사용. 신규 서식 초안은 {kind:'rich',document:{format:'bm.document',schemaVersion:1,blocks:[paragraph('')]}}; 유효한 빈 단락/고유 ID를 생성하고 validateDocument를 통과한다. 기존 body:''와 명시적 Markdown content/source를 필요 경로에서 정규화하되 스키마·API 버전·DB generation 변경 없음. UI 초기값 변경이지 서버 기본값/API 호환성 변경 아님.
- 기본 버튼 '새 문서'와 '하위 문서 만들기'는 rich 초안. 새 Markdown은 인접 메뉴 또는 명시적 선택(루트/하위 모두)으로 생성. 선택 UI는 DESIGN의 이름/키보드 기준; 기존 저장된 Markdown에는 서식 전환 비교/승인 유지. 신규 작성 전에만 형태 선택, 편집 중 모드 변경을 자동으로 실행하지 않는다.
- fresh를 모든 경로에 무조건 rich로 바꾸지 말고 createNew(parent,kind)와 fallback/초안·import·로그아웃 경로를 분리하거나 실제 content 우선순위를 명시한다. 초기 로그인/빈 workspace, 휴지통/복원, unsaved confirm, draft claim(clone 포함)·session ID, legacy source 빈 문자열/CRLF, unknown schema readOnly·asset 참조를 확인한다. 최초 진입에서 빈 문서 자동 저장/자동 draft 생성 금지. React lazy initializer로 렌더마다 ID 생성 회피. adapter 장착 전 snapshot 호출 방지. UI 명령은 adapter 준비/잠금/IME 상태에 맞춰 비활성화.
- 신규 rich create는 convert 없이 기존 `protocolVersion:2,content.kind:'rich'`로 저장/초안, rev=1. 기존 create/save/draft/restore, encode/snapshot(서버), 검색/AI/공유 projection, 파일 교환은 재사용. rich/Markdown 선택의 기존 API 호출·호스트 계약 변경 없음. standalone default만 변경, 외부 호스트는 전달된 원본 그대로.
- 담당: solo/app.jsx, 필요 시 editor 단일 factory/Surface, tests/editor, persistence, AI/browser, 사용자 설명. 스키마/lock/DB 변경 필요 발생 시 중단·설계 승인.

## AC별 로컬 검증

| case | AC | 합격 기준 |
|---|---|---|
| I62-V01 | AC1 | 빈 workspace/루트/하위 생성 각각 유효한 rich 빈 단락; 바로 문자·표 삽입, 부모 유지, 형식 확인; 선택적 Markdown 생성과 기존 전환 사용 가능. 생성만으로 rev/draft 증가 없음. |
| I62-V02 | AC2 | 제목만/본문만/둘 다, 저장·Ctrl+S·재로그인·reopen·draft 복구(새 rich 및 기존 Markdown clone 포함), 취소 및 충돌, undo/redo, 미저장 내용 보존. 독립 초안 ID 및 올바른 rev/token. |
| I62-V03 | AC2 | 기존 Markdown rev 복원, 이전 rich rev 복원, 공유 고정 버전/회수·검색·AI 선택 range·제안·React/Custom Element 호스트 회귀. |
| I62-V04 | AC3 | bmdoc JSON roundtrip 및 Markdown 사본 손실 경고. 0.4.0 합성 기존 데이터 모든 rev 원문 hash/내용 동일, 신규 rich의 JSON 의미/ID 보존. unknown schema readOnly 유지. |
| I62-V05 | AC1~3 | 기존 Markdown 전용 브라우저 테스트가 기본 생성 버튼에 의존하면 명시적 Markdown 메뉴를 호출하도록 정정하고 원 검사/기대값을 보존; 새 기본 rich 별도 fixture 추가. 실제 Chromium, IME 및 Windows 별도 기록. |

REUSE_DECISION: existing model/factory/API and draft contract. TEST_LIFECYCLE_REVIEW: #38~#49 및 AI 검사 범위/fixture 유지. 기존 Markdown 테스트를 rich 스냅샷으로 대체하여 원 회귀를 누락하지 않는다. UI_POLICY_RESULT: 기본/선택 버튼, focus, keyboard/IME, viewport 확인.

## 완료 경계

새 문서는 rich 기본. 기존 모든 rev 원문과 이미 저장된 Markdown 원형 유지. 일괄 변환/DB migration/새 format/운영 배포 금지.

## 0.5.0 실행 기록

2026-12-22 Owner 승인으로 위 종료 경계를 확장한다. 기준 main `0a2f70345fbdf8a17d45986c2450f3b47c603fe3`, #61 주관, #62 → #63 → #65 순차, LOCAL_ONLY. 기존 구현·검증 결과가 없어 위 REUSE_DECISION과 TEST_LIFECYCLE_REVIEW에 따라 Solo 기존 코드와 회귀를 확장한다. SINGLE 구현 후 고위험 설치·데이터·UI 경계는 독립 read-only QA로 분리한다. 검증 후에만 FF main, GHCR SHA·0.5.0·latest, v0.5.0 Release, 백업·격리 복원 후 운영 전환 및 AC별 수동 종료가 허용된다. #60과 비교 Gate는 유지한다.

### Owner FINAL · AC별 인수 결과

[정식 0.5.0](https://github.com/planner77/bm_webeditor/releases/tag/v0.5.0) · [비공개 GHCR](https://github.com/users/planner77/packages/container/bm_webeditor-solo/1814431617) · linux/amd64 · `sha-b46f479533eb0a94cd60f562c188cee4f4ca7f67` · `ghcr.io/planner77/bm_webeditor-solo@sha256:77c0cccd754fbe0869b2bde2efc6efa0609155b4a1c5a3fdb2e494795a2f5a5d`

- AC1 · I62-V01/V05. 빈 문서함과 루트·하위 서식 원본에 단락 하나와 서로 다른 ID를 확인했다. 빈 상태에서 초안·저장본 0건. 기존 Markdown 전용 검사는 명시적인 루트 및 하위 Markdown 생성을 사용한다.
- AC2 · I62-V02/V03. 제목만 저장, 제목 없는 본문 거부 및 입력 보존, 미저장 전환 취소, 새 하위 초안 claim·부모·rev 1, Markdown 초안 복제와 원본 불변, 변환 승인 후 양방향 버전 복원, 고정 공유·회수, 충돌과 강제종료 복구를 확인했다. 검색·모의 AI·호스트는 기존 runner를 유지했다. 직접 Node 63건 15,075ms, AI 브라우저 16,227ms.
- AC3 · I62-V04. 0.4.0 합성 v1 DB의 빈 원문·CRLF·다국어 3개 rev를 #60과 0.5.0에서 UTF-8 전수 대조하고 고정 공유를 확인했다. R1 원본·ID·첨부와 bmdoc 교환, Markdown 손실 경고·취소·승인 및 unknown read-only 회귀를 유지했다.

[공통 검증 및 전환 기록](ISSUE_61.md#통합-검증과-운영-전환) · [실패·재검사](../../ISSUE_62_FAILURE_ANALYSIS.md). UI_POLICY_RESULT는 UX-01~09 적용, 합성 UI·키보드 및 브라우저 결과 참조. Owner의 이번 명시적 위임 범위에서 AC1~3 수용. 이슈 종료는 GitHub에서 수동 처리한다.
