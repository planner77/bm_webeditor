# BM Solo [#67](https://github.com/planner77/bm_webeditor/issues/67) · 로컬 구현

2026-12-22 · OPEN · HIGH · 기준 main 25d2c01713bcff1ea6bbf368fc8421ccee701163. 주관 [#64](ISSUE_64.md), 연계 [#66](ISSUE_66.md), [#67](ISSUE_67.md). Owner가 설명 가능한 폴더형 문서와 로컬 볼륨의 별도 이미지 파일 및 백업을 선택했다. 로컬 구현과 검증까지 진행한다. 원격·릴리스·운영·Issue 종료는 제외한다.

## AC와 범위

서식 본문에 파일·클립보드 이미지와 캡션·대체 텍스트 편집을 추가한다. 기존 bm.document image, manifest와 공유 원본 비공개 정책을 재사용한다. 로컬 파일 백업·격리 복원과 접근 제어를 확인한다. 외부 스토리지와 AI 원본 전송은 제외한다.

REUSE_DECISION · #62~65 서식 생성·표·패널, 기존 adapter와 저장·백업 경로를 확장한다. DB 스키마, 공통 후보, 라이선스 변경 없음. TEST_LIFECYCLE_REVIEW · #37·40·48·61~65 회귀와 AI·호스트 검사 유지. 기존 slider 역할 검사를 실제 경계선 역할로 옮겨 같은 폭과 키보드 증감을 검증한다. UI_POLICY_RESULT · UX-01~09, [배치 계획](ISSUE_64.md#화면-계획), 다섯 폭·키보드·브라우저·파일 실패 경계 대조.

LOCAL_ONLY · SINGLE 담당이 solo/와 작업 문서 소유. 저장·이미지 보안 경계는 최종 독립 read-only QA. 합성 v1, Chromium, Node 24, Docker 격리, verify.mjs 사용. 원본 로그 비공개. Windows IME와 실제 Excel은 #24에서 추적한다. [회귀](../../REGRESSION_INDEX.md) · [실패](../../ISSUE_67_FAILURE_ANALYSIS.md).

## 로컬 결과

[검증과 source](ISSUE_64.md#통합-검증) · [사용법](../../../solo/README.md#개발판에서-문서와-이미지-관리하기) · [백업 절차](../../../solo/OPERATIONS.md#동일-세대-백업복원롤백).

- 서식 편집기에서 메뉴 파일 선택과 Linux Chromium의 합성 이미지 클립보드 Ctrl+V, 캡션·alt·미리보기·저장·재열기, 삭제·undo·redo, 공유 표시 비식별화 확인. PNG, JPEG, WebP를 PNG로 다시 인코딩한다. 외부 파일 가져오기는 로컬 참조를 분리한다. 업로드 파일을 직접 서빙하는 공개 경로는 없다. 파일 보관 및 미연결 자산 정책은 운영 절차에 기록했다.
- 잘못된 형식과 바이트, 경로 오류, 인증·Origin 오류, 손상 자산 이동과 복원, 백업 누락·변조·심볼릭 링크와 중복 대상 거부를 확인했다. 기존 버전만 참조하는 이미지와 초안만 참조하는 이미지의 복원 해시를 각각 확인했다. 공유 방문자는 캡션·파일 ID·바이트를 받지 않는다. 실제 AI 연결과 Windows Excel 붙여넣기는 미검증이다.
- README 오프라인 실행 목록만 압축·해제하고 같은 합성 통합 검사 실행, 8623ms. 별도 격리 Compose 환경에서 안내서의 백업, 전용 폴더 반출, 해시 확인, 외부 읽기 전용 마운트와 빈 볼륨 복원, 재로그인 후 캡션 및 PNG 바이트 대조, 15630ms. 모두 exit 0. 기존 운영 이미지·DB·설정 변경 없음.
