# BM Solo [#66](https://github.com/planner77/bm_webeditor/issues/66) · 로컬 구현

2026-12-22 · OPEN · HIGH · 기준 main 25d2c01713bcff1ea6bbf368fc8421ccee701163. 주관 [#64](ISSUE_64.md), 연계 [#66](ISSUE_66.md), [#67](ISSUE_67.md). Owner가 설명 가능한 폴더형 문서와 로컬 볼륨의 별도 이미지 파일 및 백업을 선택했다. 로컬 구현과 검증까지 진행한다. 원격·릴리스·운영·Issue 종료는 제외한다.

## AC와 범위

작성 제목을 낮추고 글자·셀을 본문 위에 띄운다. 기존 명령·키보드·호스트를 재사용한다. 전체 우클릭 메뉴와 미지원 표 명령은 별도다.

REUSE_DECISION · #62~65 서식 생성·표·패널, 기존 adapter와 저장·백업 경로를 확장한다. DB 스키마, 공통 후보, 라이선스 변경 없음. TEST_LIFECYCLE_REVIEW · #37·40·48·61~65 회귀와 AI·호스트 검사 유지. 기존 slider 역할 검사를 실제 경계선 역할로 옮겨 같은 폭과 키보드 증감을 검증한다. UI_POLICY_RESULT · UX-01~09, [배치 계획](ISSUE_64.md#화면-계획), 다섯 폭·키보드·브라우저·파일 실패 경계 대조.

LOCAL_ONLY · SINGLE 담당이 solo/와 작업 문서 소유. 저장·이미지 보안 경계는 최종 독립 read-only QA. 합성 v1, Chromium, Node 24, Docker 격리, verify.mjs 사용. 원본 로그 비공개. Windows IME와 실제 Excel은 #24에서 추적한다. [회귀](../../REGRESSION_INDEX.md) · [실패](../../ISSUE_66_FAILURE_ANALYSIS.md).

## 로컬 결과

[검증과 source](ISSUE_64.md#통합-검증) · 서식 및 Markdown 작성 제목을 18~22px, 상하 여백 각 5px로 줄였다. 글자·셀은 화면 안에 고정되는 팝오버로 열어 본문 좌표를 유지한다. Esc와 바깥 클릭으로 닫는다. 상세 서식 대화상자와 분할·병합 명령 및 호스트의 집중 보기 종료 순서를 기존 브라우저 검사로 확인했다. 등록된 통합 검사와 Windows 헤드리스 두 브라우저에서 높이·경계·Esc 확인. 보류 중인 나머지 표 명령과 메뉴는 이 기록의 수용 범위 밖이다.
