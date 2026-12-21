# Issue #63 — 표 다음 문단 접근 오류

- 최초 상태: PLAN / OPEN · 2026-12-22 Owner 상세 설계 승인 범위 · 기준 main `b6d388399f895ca1eaf087b4bc04bda6a70e4f40`.
- 원격 이슈: [#63](https://github.com/planner77/bm_webeditor/issues/63) · 위험 MEDIUM · 선행/연계: #62 이후 구현; 기준 0.4.0에서 사전 재현 가능.
- 관리: workflow_mode=LOCAL_ONLY, execution_mode=SINGLE. 담당은 로컬 Codex 단일 writer. 분리 검토가 필요한 경우에만 실제 모델·effort·범위·호출 수·근거 기록. HIGH 경계 및 최종 통합은 독립 read-only 전문 검토 필요성을 기록하고 수행한다.
- [공통 설계·통합 검증](../../architecture/SOLO_61_65_P0.md) · [AGENTS](../../../AGENTS.md) · [DESIGN](../../../DESIGN.md) · [회귀 인덱스](../../REGRESSION_INDEX.md) · [실패/미검증 원장](../../ISSUE_63_FAILURE_ANALYSIS.md).
- 이번 작업은 계획만, 제품 검사 NOT TESTED. 실제 시작/종료, source·lock·fixture·환경 지문, 명령/exit/case 수, elapsed, raw/summary 크기, 호출/토큰(미측정 UNKNOWN), 실패/미실행, 승인 상태를 착수·완료 시 갱신한다.

## 현재 확인 및 설계

- Owner 보고: 새 문서에서 표 삽입 뒤 표 아래로 탈출 불가. 실제 오류 재현은 NOT TESTED.
- [adapter](../../../solo/editor/adapter.mjs) Node schema doc block+, table/cell isolating; table command와 HTML/TSV paste 경로는 replaceSelectionWith(table)만 호출한다. table이 마지막 block이 되어 후행 textblock이 없는 것이 유력 가설이다. 현재 keymap은 bold/italic/undo/Shift-Enter/baseKeymap으로 표 탈출 명령이 별도 정의되어 있지 않다. Tab의 기존 실제 동작은 먼저 측정; 아직 원인 확정 아님.
- 기존 [paragraph()/uid()](../../../solo/editor/table.mjs) 및 transaction을 재사용. 표 삽입·붙여넣기 시 새 최상위 마지막 table이 되고 다음 editable textblock이 없다면 같은 transaction에서 필요한 빈 단락 한 개를 추가; 기존 후행 문단은 재사용, 중복 빈 문단 금지. 커서는 표 삽입 직후 기존 작동 위치를 비교해 첫 셀 등 편집 가능한 위치를 유지; 테이블 아래 클릭/방향키 또는 명시적인 '표 아래 문단' 버튼으로 다음 단락으로 이동 가능하도록 한다.
- 저장되어 있던 table-only/마지막 표는 load만으로 원본 변경하지 않는다. 사용자가 탈출/문단 생성할 때만 위 조건과 selection mapping으로 top-level table 다음 문단을 생성하고 단일 undo 단위로 유지. 중간 표의 다음 textblock과 문단 사이의 다른 block 보존. 중첩 table/비표준 selection은 ancestor 및 안전한 깊이 검증 후 기존 제한 유지; 필요 없는 구조 재작성 금지. ArrowDown 등은 마지막 셀 마지막 편집 위치 등 경계에서만 처리하고 셀 내부 이동·브라우저 기본 키보드·IME composition 중 가로채지 않는다. readOnly/lock·view.composing 거부. 표 아래 버튼은 toolbar에서 문맥에 맞게 노출; #66 전체 표/컨텍스트 메뉴 설계는 제외.
- 삽입/탈출마다 tr.doc.check 및 모델 검증, 고유 ID·병합 grid·내용/서식 보존, undo/redo 재실행 확인. 이미 보존된 문서에서 열람/preview/공유만으로 rev/hash 변화 0. 자동 load normalize·모든 문서 끝 blank append 금지.
- 담당: solo/editor/adapter.mjs, surface.jsx, table.mjs(필요 시), tests/editor/browser.py, contracts.test.mjs 및 host.py. #62로 바뀐 생성 UX 기반 통합 검증.

## AC별 로컬 검증

| case | AC | 합격 기준 |
|---|---|---|
| I63-V01 | AC1 | 0.4.0/기준 main에서 빈/끝/중간 일반 2×2 및 병합 표를 UI 삽입·붙여넣기, 클릭/방향키·입력 실패 재현 및 원장(재현 안 될 때 환경 명시). |
| I63-V02 | AC1 | 수정본 신규 rich·명시 Markdown→rich에서 표 뒤 클릭, 키보드 및 버튼으로 실제 단락 입력; 표 앞/사이도 입력 가능; 후행 단락 중복 0. 기존 table-only import/restore는 사용자의 명시적 편집 전 내용 불변. |
| I63-V03 | AC2 | 일반/병합/다중 문단 셀의 Tab/Shift+Tab·방향키 실제 기존 동작 보존, IME composition 중 명령 0, undo/redo 1개 사용자 편집 단위(삽입과 동시 추가/기존 문서 명시 탈출은 각각 별개). |
| I63-V04 | AC3 | 저장/재열기/초안·복원/공유에 후행 내용 및 원래 셀 값·rowspan/colspan·서식/ID 보존. table-only 문서 읽기/공유/로드 무변경. |
| I63-V05 | AC1~3 | Chromium 및 React/Custom Element 양 호스트, 가능하면 실제 Windows Chrome/Edge와 한글 IME. 합성 clipboard와 실제 Excel #24 분리. |

REUSE_DECISION: 기존 ProseMirror transaction, schema, paragraph factory, model/selection/history. TEST_LIFECYCLE_REVIEW: #43/#46/#49 회귀 및 V07/V10/V13 포함, 실제 입력으로 판정. UI_POLICY_RESULT: 명령/선택/focus, IME·read-only·키보드 접근. 미재현 시 원장에 최초 환경과 사실 기록, 추정만으로 PASS 처리 금지.

## 0.5.0 실행 기록

2026-12-22 Owner 승인으로 위 종료 경계를 확장한다. 기준 main `0a2f70345fbdf8a17d45986c2450f3b47c603fe3`, #61 주관, #62 → #63 → #65 순차, LOCAL_ONLY. 기존 구현·검증 결과가 없어 위 REUSE_DECISION과 TEST_LIFECYCLE_REVIEW에 따라 Solo 기존 코드와 회귀를 확장한다. SINGLE 구현 후 고위험 설치·데이터·UI 경계는 독립 read-only QA로 분리한다. 검증 후에만 FF main, GHCR SHA·0.5.0·latest, v0.5.0 Release, 백업·격리 복원 후 운영 전환 및 AC별 수동 종료가 허용된다. #60과 비교 Gate는 유지한다.

### Owner FINAL · AC별 인수 결과

[정식 0.5.0](https://github.com/planner77/bm_webeditor/releases/tag/v0.5.0) · [비공개 GHCR](https://github.com/users/planner77/packages/container/bm_webeditor-solo/1814431617) · linux/amd64 · `sha-b46f479533eb0a94cd60f562c188cee4f4ca7f67` · `ghcr.io/planner77/bm_webeditor-solo@sha256:77c0cccd754fbe0869b2bde2efc6efa0609155b4a1c5a3fdb2e494795a2f5a5d`

- AC1 · I63-V01/V02. 0.4.0과 기준 main과 같은 UI의 #60에서 빈 문서/끝/중간 × 일반 삽입/병합 붙여넣기 각 6개를 비교했다. 수정 후 새 서식 및 변환 문서에서 위·사이·아래 입력, 클릭·버튼·마지막 셀 끝 ↓, 중복 단락 없음, 표만 있는 원본 로드 시 무변경을 확인했다.
- AC2 · I63-V03. 병합 표 다중 문단 셀의 Tab·Shift+Tab 및 방향키를 세 이미지에서 대조했다. 기존 Tab은 셀 이동이 아닌 브라우저 포커스 순회를 유지한다. 조합 중 명령 차단, 삽입 단위와 탈출 직후의 텍스트 입력을 분리한 undo/redo, 검색 본문 한도 초과 시 무변경 검사를 추가했다.
- AC3 · I63-V04/V05. 저장·재열기·초안 복구, 표 전용 버전 복원 및 고정 공유에서 내용·병합·표시 색상과 원본 ID를 대조했다. React와 Custom Element 별도 인스턴스에서 표 탈출과 격리를 확인했다. 최종 수정 직접 P0 9,875ms, 호스트 7,375ms.

[공통 검증 및 전환 기록](ISSUE_61.md#통합-검증과-운영-전환) · [실패·재검사](../../ISSUE_63_FAILURE_ANALYSIS.md). UI_POLICY_RESULT는 UX-01~09 적용, 합성 UI·키보드 및 브라우저 결과 참조. Owner의 이번 명시적 위임 범위에서 AC1~3 수용. 이슈 종료는 GitHub에서 수동 처리한다.
