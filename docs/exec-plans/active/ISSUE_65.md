# Issue #65 — 작업면 폭 및 전체 화면 가독성

- 최초 상태: PLAN / OPEN · 2026-12-22 Owner 상세 설계 승인 범위 · 기준 main `b6d388399f895ca1eaf087b4bc04bda6a70e4f40`.
- 원격 이슈: [#65](https://github.com/planner77/bm_webeditor/issues/65) · 위험 MEDIUM · 선행/연계: #62/#63 구현 이후 통합; #49, #64 연계.
- 관리: workflow_mode=LOCAL_ONLY, execution_mode=SINGLE. 담당은 로컬 Codex 단일 writer. 분리 검토가 필요한 경우에만 실제 모델·effort·범위·호출 수·근거 기록. HIGH 경계 및 최종 통합은 독립 read-only 전문 검토 필요성을 기록하고 수행한다.
- [공통 설계·통합 검증](../../architecture/SOLO_61_65_P0.md) · [AGENTS](../../../AGENTS.md) · [DESIGN](../../../DESIGN.md) · [회귀 인덱스](../../REGRESSION_INDEX.md) · [실패/미검증 원장](../../ISSUE_65_FAILURE_ANALYSIS.md).
- 이번 작업은 계획만, 제품 검사 NOT TESTED. 실제 시작/종료, source·lock·fixture·환경 지문, 명령/exit/case 수, elapsed, raw/summary 크기, 호출/토큰(미측정 UNKNOWN), 실패/미실행, 승인 상태를 착수·완료 시 갱신한다.

## 현재 확인 및 설계

- [style.css](../../../solo/style.css): .paper,.public width:min(860px,92%), wide 최대 1320px; .shell 높이 100dvh, main overflow:auto, aside 268px, 좁은 화면 overlay. CSS root는 글자색만 지정, fullscreen element 배경/색상 명시 규칙 없음. [useScreen](../../../solo/editor/screen.jsx)은 wide/full, requestFullscreen/reconcile, Escape, anchor scroll/focus 복귀 처리. 흑백 반전은 UA fullscreen/상속 색상/forced colors/브라우저 테마 후보이며 아직 재현 원인 확정 아님.
- 목표 기본 디자인: 작성 화면 가용 main 너비를 거의 전부 사용(고정 860/1320 상한을 편집에서 제거); 좌우 desktop 16~24px, 좁은 화면 8~12px 정도의 여백 권장, 실제 레이아웃 측정 후 확정. 문서 읽기/공유는 읽기 가독성 폭 기존 정책 유지 가능; 집중 보기/전체 화면에서는 작업면 최대화. 별도 설정 가능한 폭조절은 기존 panel 구조를 재사용하고 추가 시 accessible keyboard resize 및 최소/최대 폭; 트리/개요 접기 유지. 390px에서는 overlay, 긴 제목/툴바 wrap/overflow, UI 과다 배치 금지. 편집기는 표 자체 horizontal scroll, main 하나의 주 vertical scroll, textarea 내부 편집 스크롤은 필요할 때 유지; Document body 가로 overflow 금지.
- 색상: shell/public/embed의 명시적 foreground/background/CSS token 적용, fullscreen 요소와 ::backdrop 대비 일치. 브라우저의 forced-colors/고대비를 지원하고 임의 filter/invert/전역 강제 반전 금지. 인라인 문서색/배경·병합 표·이미지 대체 문구는 원래 값 유지. 사용자 지정 색상은 변경하지 않는다. 기본 대비 목표 4.5:1(본문), 큰 글자 및 UI/포커스 3:1 적용 가능한 요소, 실제 계산 및 이미지 검사. OS 자체 강제 색상 정책과 앱이 일으킨 반전을 구분.
- useScreen의 기존 reconcile·빠른 진입 직후 종료, fullscreen 거부 fallback, Esc/모달/IME, scroll anchor 및 focus를 보존한다. fullscreen 이벤트·API는 Document/ShadowRoot 호스트별 범위 유지; 다른 editor 인스턴스에 영향 없음. selection/undo/초안 및 공유 원본 불변. 읽기 전용 공유 및 외부 호스트는 자체 계약 유지, 전역 CSS 누출 금지.
- 담당: solo/style.css, editor/screen.jsx, app.jsx, hosts/react.jsx/plain.jsx(필요 시), editor/browser.py 및 host.py. 페이지별 UI 시안 및 전후 스크린샷은 합성 fixture로 작성. 전체 UI 개편/다크모드 도입은 제외.

## AC별 로컬 검증

| case | AC | 합격 기준 |
|---|---|---|
| I65-V01 | AC1 | 390/768/1024/1440/1920px에서 트리 열린/닫힌 상태와 wide/editor main 실제 bounding box 비교. desktop 편집 폭은 가용 main에서 좌우 여백을 뺀 영역, 860/1320 hard cap 없음; 문서 전역 horizontal overflow 0, 표 자체 scroll 확인. |
| I65-V02 | AC2 | 기준 0.4.0/최신 main에서 전체 화면 반전 여부·computed styles/색상·OS/브라우저/테마 재현. 수정본에서 작성/보기/shared/집중/fullscreen 전후 UI 기본 대비 및 명시 문서색/표/이미지 placeholder 불변. screenshot 및 CSS 계산, forced-colors 존중. |
| I65-V03 | AC2 | full enter/exit/즉시 exit/거부/회전/Esc/모달 및 IME/키보드; scroll anchor 및 trigger focus 복원, 초안·selection·undo 보존, 두 호스트 독립 instance. |
| I65-V04 | AC3 | Chromium 5개 폭 screenshot 정렬/간격/버튼/접근성, Windows Chrome/Edge 실제 환경에서 fullscreen 보고 재현·수정 확인. 장문/표·한영베트남어, 화면 좁힘/확장·개요 이동. 미실행은 별도 NOT TESTED/BLOCKED. |

REUSE_DECISION: useScreen, outline, Surface, Host UI 및 v13 브라우저 회귀. TEST_LIFECYCLE_REVIEW: #49/#48 I48-F04 및 기존 화면 측정 유지. UI_POLICY_RESULT: UX-01~09, 실제 폭/색상/선택/scroll/focus 증거. 시스템 강제 색상 무시 및 문서 원문 변경 금지.

## 0.5.0 실행 기록

2026-12-22 Owner 승인으로 위 종료 경계를 확장한다. 기준 main `0a2f70345fbdf8a17d45986c2450f3b47c603fe3`, #61 주관, #62 → #63 → #65 순차, LOCAL_ONLY. 기존 구현·검증 결과가 없어 위 REUSE_DECISION과 TEST_LIFECYCLE_REVIEW에 따라 Solo 기존 코드와 회귀를 확장한다. SINGLE 구현 후 고위험 설치·데이터·UI 경계는 독립 read-only QA로 분리한다. 검증 후에만 FF main, GHCR SHA·0.5.0·latest, v0.5.0 Release, 백업·격리 복원 후 운영 전환 및 AC별 수동 종료가 허용된다. #60과 비교 Gate는 유지한다.

### Owner FINAL · AC별 인수 결과

[정식 0.5.0](https://github.com/planner77/bm_webeditor/releases/tag/v0.5.0) · [비공개 GHCR](https://github.com/users/planner77/packages/container/bm_webeditor-solo/1814431617) · linux/amd64 · `sha-b46f479533eb0a94cd60f562c188cee4f4ca7f67` · `ghcr.io/planner77/bm_webeditor-solo@sha256:77c0cccd754fbe0869b2bde2efc6efa0609155b4a1c5a3fdb2e494795a2f5a5d`

- AC1 · I65-V01. 390/768/1024/1440/1920px 각각 패널 열기·닫기·집중·전체 20개 상태를 Chromium과 Windows Chrome/Edge에서 대조했다. 패널 키보드 268→272→268px, 전역 가로 넘침 0, 26열 표의 내부 스크롤 확인. 1920px 작성 860→1608px, 전체 1320→1876px.
- AC2 · I65-V02/V03. Windows 두 브라우저에서 1440×900 전체 화면 (6,850) 배경 RGB 0/0/0→255/255/255를 확인했다. 본문 #202e36, 흰 배경, R1 글자·배경·병합 셀·대체 문구를 light/dark 작성·미리보기·공유 전후에 대조했다. 강제 색상 자동 처리, 모달·Esc·거부·즉시 종료, 포커스·선택·undo·회전, 긴 문서 기준점 391.671875px 복귀를 확인했다.
- AC3 · I65-V04. 합성 화면 증거는 비공개로 저장했다. 실제 Windows의 두 브라우저 헤드리스 검사와 별개로 수동 데스크톱·Windows IME·Excel은 #24 추적을 유지한다.

[공통 검증 및 전환 기록](ISSUE_61.md#통합-검증과-운영-전환) · [실패·재검사](../../ISSUE_65_FAILURE_ANALYSIS.md). UI_POLICY_RESULT는 UX-01~09 적용, 합성 UI·키보드 및 브라우저 결과 참조. Owner의 이번 명시적 위임 범위에서 AC1~3 수용. 이슈 종료는 GitHub에서 수동 처리한다.
