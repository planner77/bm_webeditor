# #66 실패 및 재검사 이력

I66-N01 · 2026-12-22 기준 25d2c01, 신규 범위 NOT TESTED. [Work Packet](exec-plans/active/ISSUE_66.md). 기존 회귀와 미실측 #24 유지.

## 2026-12-22 · I66-N01 후속

초기 25d2c01의 제목은 최대 34px에 상하 여백 각 16px이고 세부 도구는 본문을 아래로 밀었다. 개발판에서 제목 높이 38px 이하, 메뉴 전후 편집면 y 좌표 동일, Esc 닫힘, 기존 분할·병합과 상세 서식 대화상자를 검사했다. `python3 tests/integration/organize.py`와 `python3 tests/editor/browser.py` 직접 실행 exit 0. [공통 증거](exec-plans/active/ISSUE_64.md).

## 0.6.0 · 2026-12-22

I66-F01 · Linux X11 격리 한글 입력기 검사에서 일반 브라우저 검사와 기본 테스트 포트가 겹쳐 EADDRINUSE 및 잘못된 세션 로그인 401로 중단됐다. BM_IME=1 tests/editor/browser.py exit 1, 3106ms. 빈 loopback 포트를 BM_EDITOR_TEST_PORT로 지정해 한글 입력기와 일반 편집기 검사를 순차 실행했다. 각각 exit 0, 9095ms와 18324ms. 제품과 테스트 코드 변경 없음. Windows 한글 IME와 실제 Excel 미검증 유지. [공통 근거](exec-plans/active/ISSUE_64.md#060-검증과-운영-전환).

I66-F02 · 1be7aff 기반 로컬 작업본, I66-V03/04 Linux Chromium 합성 빈 문서. tests/editor/browser.py 최초 exit 1. 390px에서 열린 문서함이 셀 클릭을 가려 기존 좁은 폭 절차대로 접었다. 후속 실행과 별도 포트 추적은 지연 복사 mock 자체를 evaluate가 호출해 대기하여 중단했다. 콜백 등록만 수행하도록 고쳤다. BM_EDITOR_TEST_PORT=19457 python3 tests/editor/browser.py exit 0, 다섯 폭과 거부·지연 결과 무변경 확인. 실제 Excel 제외.

I66-F03 · 2ba923e Linux, BM_VERIFY_IMAGE 지정 verify.mjs --check-schema --v12 --windows 실행 중 독립 QA의 미주 손실 위험으로 중단(exit 143, 172599ms). 조합 중 비활성화한 버튼이 종료 직후 복원되지 않을 가능성도 확인했다. compositionend 뒤 상태를 동기화하고 실제 IBus 입력 직후 굵게 버튼 활성, clipboard 허용·미지원·지연·거부 검사 추가. [I68-F04](ISSUE_68_FAILURE_ANALYSIS.md) 연계. 후보 875f65d·2ba923e 검사와 최종 검사를 구분한다.

I66-F04 · 18af7eb, Chromium 153 강제 색상·전체 화면 종료 후 다른 셀 우클릭. 별도 합성 Playwright 검사에서 메뉴가 표시 직후 닫혀 행 선택 실패(exit 1, 5680ms). 추적·선택 동기화만으로는 해결되지 않았다(6081/5683/5709ms). 전체 runner를 중단했다(exit 143, 106325ms). 자동 popover 닫힘을 확인해 해당 메뉴만 수동 popover로 바꾸고 바깥 클릭·focusin 해제를 연결했다. 추가 검사 exit 0(2308ms), tests/editor/browser.py에 다른 셀 우클릭과 선택 안 우클릭, 강제 색상·전체 화면·스크롤을 편입했다. 18af7eb의 이미지·별도 검사 결과는 이후 소스의 gate로 재사용하지 않는다.

재검사 · 제품 7ab7ad6bde74a6fafd09c59988f1a80a37c75be3 통합 runner exit 0, 신규 직접 검사 포함. 최초 실패 및 중단 이력은 유지한다. [측정 범위](exec-plans/active/ISSUE_66.md#070-통합-결과). 초안 문서 검사는 별도 사본에 dist/codec.mjs가 없어 모듈 로드 실패 후 동일 제품의 빌드 결과를 연결해 통과했다.

I66-F04 후속 · 7ab7ad6에서 browser.py 및 host.py에 통합한 다른 셀 우클릭 및 두 호스트 간 pointer·focus 이탈 검사가 통과했다. 별도 고대비·전체 화면 검사는 exit 0, 2449ms. 우클릭 후 메뉴 유지, 범위 유지와 스크롤·resize 닫힘, 추가 키 입력 없는 합성 조합 종료와 커서 첨자 undo 확인.
