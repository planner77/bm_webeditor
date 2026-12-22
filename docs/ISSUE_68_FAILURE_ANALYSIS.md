# #68 실패 원장

2026-12-22 PLAN: 신규 테스트 미실행. 실패 발생 시 AGENTS.md에 따라 최초 기록과 재검사를 append한다. [Work Packet](exec-plans/active/ISSUE_68.md). 기존 #39 FOOTNOTE 원문 보존과 #24 실환경 미검증 추적 유지.

I68-F01 · 49df9ed 기반 Linux Node 24, tests/model/v01.test.mjs exit 1. 로컬 스키마 import 고정 목록에 v2를 명시하고 미래 버전 fixture는 3으로 이동했다. 기존 v1/v2 불일치 거부 유지. tests/editor/contracts.test.mjs exit 1, 신규 backup 검사가 비동기 완료 전에 종료된 것을 await로 교정. 직접 재검사 통과.

I68-F02 · tests/integration/notes.py Chromium exit 1. 저장 후 포커스와 팝오버, 문서 첫 위치 동기화를 명확히 했다. 390px에서 다시 그린 참조 번호가 모두 1로 보이고 다음 폭에서 번호 버튼을 찾지 못했다. PM decoration으로 원문 순서에서 번호를 파생하고 노드 갱신에 연결했다. 다섯 폭, 삽입·재번호·원참조 이동·삭제/undo·표·재열기·고정 공유 재검사 exit 0.

I68-F03 · #66/#68 통합. 053e68a 위에서 python3 check-docker.py exit 1 (PyYAML 없는 로컬 venv). 이전 Solo 검증용 Python 환경으로 전환, static exit 0. tests/integration/organize.py exit 1, 11973ms. 이미지와 표 미주를 함께 복구할 때 편집기 커서 구분자 img도 집계했다. 해당 구분자만 제외하고 기존 그림 개수·내용·자산 해시 검사를 유지했다. 재검사 exit 0, 10918ms.

I68-F04 · 053e68a~2ba923e 독립 QA 정적 검토. 같은 문단 참조 포함 cut이 정의를 소실할 수 있고 인접 미주에서 본문 복귀 후 뒤 참조를 지울 수 있었다. native와 메뉴 공통으로 텍스트만 잘라내고 복귀 지점 직전 참조를 우선한다. tests/integration/notes.py 확장 중 CSP에서 문자열 wait 평가 거부, Shift+End 범위가 예상과 달라 각각 exit 1 (2545/2519ms). 합성 문단 DOM Range로 선택해 잘라내기 비활성·Ctrl+X·undo 이력 보존과 인접 삭제를 직접 확인했다(exit 0). V06은 브라우저와 구분해 tests/integration/upgrade.py에서 0.6.0/후속 이미지로 실행한다.

재검사 · 제품 7ab7ad6bde74a6fafd09c59988f1a80a37c75be3 통합 runner exit 0, 신규 직접 검사 포함. 최초 실패 및 중단 이력은 유지한다. [측정 범위](exec-plans/active/ISSUE_66.md#070-통합-결과). 초안 문서 검사는 별도 사본에 dist/codec.mjs가 없어 모듈 로드 실패 후 동일 제품의 빌드 결과를 연결해 통과했다.
