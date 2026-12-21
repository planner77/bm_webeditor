# BM Solo [#64](https://github.com/planner77/bm_webeditor/issues/64) · 로컬 구현

2026-12-22 · OPEN · HIGH · 기준 main 25d2c01713bcff1ea6bbf368fc8421ccee701163. 주관 [#64](ISSUE_64.md), 연계 [#66](ISSUE_66.md), [#67](ISSUE_67.md). Owner가 설명 가능한 폴더형 문서와 로컬 볼륨의 별도 이미지 파일 및 백업을 선택했다. 로컬 구현과 검증까지 진행한다. 원격·릴리스·운영·Issue 종료는 제외한다.

## AC와 범위

폴더형 문서 생성, 계층 경로·이동·순환 거부 및 좌측 경계선 조절. 기존 parent, metadataOnly, 태그와 휴지통·공유를 유지한다. 같은 부모 안의 임의 정렬 순서 저장은 별도다.

REUSE_DECISION · #62~65 서식 생성·표·패널, 기존 adapter와 저장·백업 경로를 확장한다. DB 스키마, 공통 후보, 라이선스 변경 없음. TEST_LIFECYCLE_REVIEW · #37·40·48·61~65 회귀와 AI·호스트 검사 유지. 기존 slider 역할 검사를 실제 경계선 역할로 옮겨 같은 폭과 키보드 증감을 검증한다. UI_POLICY_RESULT · UX-01~09, [배치 계획](ISSUE_64.md#화면-계획), 다섯 폭·키보드·브라우저·파일 실패 경계 대조.

LOCAL_ONLY · SINGLE 담당이 solo/와 작업 문서 소유. 저장·이미지 보안 경계는 최종 독립 read-only QA. 합성 v1, Chromium, Node 24, Docker 격리, verify.mjs 사용. 원본 로그 비공개. Windows IME와 실제 Excel은 #24에서 추적한다. [회귀](../../REGRESSION_INDEX.md) · [실패](../../ISSUE_64_FAILURE_ANALYSIS.md).

## 화면 계획

기존 Malgun Gothic/system-ui, 본문 #202e36, 액션 #116b60, 선택 #dfeee9, 좌측 #f5f8f7, 작업면 #fff 유지. 제목은 좌측 정렬 20~22px, 본문·제목 계층은 유지한다. 경계선에만 폭 조절을 배치하고 세부 명령은 편집면을 밀지 않게 한다.

~~~text
문서함   개요      │ 상위 경로      태그
새 문서  새 폴더   │ 문서 제목
검색               │ 작성 … 이미지 … 글자·셀
⌄ 폴더     ⋯       │ 본문             ┌ 서식 팝오버 ┐
  └ 문서   ⋯       │ [그림]           └────────────┘
                   │ 그림 설명
~~~

## 요청 범위 검증

- #64 · 폴더 태그가 있는 서식 문서 생성과 설명 저장, 중첩·접기, 경로 표시, 드래그 및 이동 메뉴로 최상위와 다른 부모 간 이동, 순환 차단, 경계선 268→336px, 키보드 증감 확인. 미저장 문서 이동 차단, 검색·태그 필터 중 이동, 기존 Markdown CRLF 버전과 휴지통 복구도 확인했다. 같은 부모의 문서는 기존 최근 변경 순서로 정렬한다.
- [#66](ISSUE_66.md) · 제목 높이와 서식 메뉴 전후 본문 경계, Esc와 기존 명령. [#67](ISSUE_67.md) · 이미지, 캡션, 저장·재열기·복구 및 비공개 정책. 전체 Issue AC의 수용이나 종료 판정은 별도다.
- [제품 설계](../../../DESIGN.md), [실행 규칙](../../../AGENTS.md), [기존 P0](ISSUE_61.md), [표와 편집기](ISSUE_37.md), [저장](ISSUE_40.md), [운영 절차](../../../solo/OPERATIONS.md)를 참조했다. AGENTS.md는 실행 정책이 유지되어 변경할 필요가 없다. #24와 #26~28 및 비교 평가 보류 유지. 버전 변경·외부 게시·운영 배포·이슈 쓰기 없음.

## 통합 검증

2026-12-22 · FULL. 기준 main 25d2c01. 기존 성적 재사용 0. 런타임·클립보드·서식·저장과 배포 패키지에 영향이 있어 Solo 검증 범위 전체를 실행한다. 비교 앱과 후보 계약은 변경하지 않았다. SINGLE 분석·구현 후 HIGH 데이터와 보안 경계의 독립 검토에 한해 MULTI로 전환했다. 읽기 전용 QA 1명, 초회와 수정 후 재검토 2회. 관리자가 단독 writer로 통합했다. 모델 세부 설정·effort 및 토큰 실측은 도구에서 제공하지 않아 UNKNOWN.

- Linux x64, Node 24.22.3, npm 11.19.1, Python 3.12.11, Chrome for Testing 159.0.8154.6, Docker Engine 29.8.0, Compose 5.5.1. lock SHA256 `5ae3fdc2a4c7d4f41ca306f3ce8ab9da0a5d7bdaec05730583223413f1e1ef4b`. verify.mjs의 실행 소스·fixture 지문 `70854b46251614d79ade58701f835bc34168c70dea85ff56878f6020d7bfb0f3`.
- [합성 통합 검사](../../../solo/tests/integration/organize.py) SHA256 `7901655ac3465fa3780a691eae6c58696df58de6449c4f1791a22ab275197344`. 직접 실행 세 번, 최초 실패와 수정은 [원장](../../ISSUE_64_FAILURE_ANALYSIS.md)에 보존했다. 마지막 직접 검사 8098ms, 기존 editor/browser.py 18202ms. 합성 캡처 SHA256 `dbadc38a7b99f4c802e53f2bf02a8697d3a6067110698952ec2ee3fcf8f4bdc6` 및 `d373e4b7160f9e073bb0abdbce393e83d1f538dfde68c7b49e9934b573efcb8e`. 화면과 로그는 로컬 비공개.
- 추가 격리 검사 exit 0. Windows Chrome 159.0.8154.108 및 Edge 159.0.4402.72 임시 헤드리스 프로필에서 위 통합 검사의 트리·경계선·이미지·버전 고정 공개 보기와 합성 붙여넣기, 390/768/1024/1440/1920px 팝오버 경계 및 Esc 확인. 실행 스크립트 SHA256 `849423853f30f7d42b285a473b3d5cbe6cc7dbc02d94f7819e0033333f6a6459`, 29993ms. Markdown·필터·이미지 형식·내보내기 보충 검사 `ea32856388407e821015a6612a06ced5cad60bbed4aa84b80c449b90e397b28a`, 4316ms.
- 독립 X11/DBus 세션과 IBus Hangul에서 BM_IME=1로 tests/editor/browser.py와 tests/editor/host.py 실행, 9091/7374ms, exit 0. 실제 한글 조합·전환 방지·undo/redo·저장 및 React와 Web Component 표 셀 입력 확인. [Windows IME·Excel 현장 확인](../../../tests/manual/windows-excel.md#48-solo-운영-환경-피드백)은 Owner가 후속 확인하며 이번 검사로 대체하지 않는다.
- QA 초회에 발견한 접근성 범위, 세션 만료 시각, 참조 파일 검증, 표 우선순위와 패키지·백업 안내를 수정했다. 재검토에서 요청 범위의 차단 결함이 발견되지 않았다. 실제 제품 검증과 운영 환경 수용은 분리한다.

### 최종 로컬 판정

- 2026-12-22 · `node verify.mjs --check-schema --v12 --windows` 1회, exit 0. 29단계, 내부 510376ms, 외부 측정 510429ms. 원문 55226B, SHA256 `00c6e11d72ad4deab48404e78596e8581b2b239ed750708a56d9309b6ccd928e`. 로컬 집계 요약 1744B. 실행 전후 소스 지문 일치. Node 181건 실패·건너뜀 0건, Python 이전 7+12+1건, schema, offline ci, 허용 라이선스 검사, build, AI 모의 연결, 편집기·호스트, P0와 신규 통합 검사 통과. 새 의존성 없음.
- Docker linux/amd64 로컬 이미지 ID `sha256:891157064e2b405dc1817cd25b824819ac84dcb024091c9b2fbe91a5b047294d`. 로컬과 런타임 23개 파일 SHA256 일치, 네트워크 격리, 디스크 부족, 신규 설치·인증·재시작·재생성, 백업과 새 볼륨 복원 후 저장 및 PNG 바이트 대조 통과. V12의 재해 복원 및 링크 폐기, 호환 이미지 복귀는 합성 데이터 리허설이다. Windows Chrome/Edge 공유 보기 통과. 6그룹 198표본의 18지표를 재계산해 조사선 초과가 없었다. 서식 입력 p95 27.2ms, 붙여넣기 45.1ms.
- 직접 요청 항목 LOCAL_VERIFIED 및 DOCUMENTATION_SYNC. 승인 범위에서 로컬 작업 브랜치를 유지한다. #64·66·67은 OPEN, NOT PUBLISHED, NOT DEPLOYED. 전체 이슈에서 이번에 다루지 않은 항목과 실제 Windows IME·Excel은 후속 검토 대상이다.

## 0.6.0 릴리스 승인

2026-12-22 · 기존 구현 1b40f53, main 25d2c01. Owner가 현재 구현으로 정식 0.6.0과 latest 게시, 기존 운영 데이터와 설정을 보존한 전환, 관련 문서와 불필요한 워크트리 정리를 승인했다. [#64](ISSUE_64.md)가 통합 기록을 맡는다. #64와 #67은 개별 AC 충족과 운영 확인 뒤 수동 종료한다. #66은 표 명령과 컨텍스트 메뉴 잔여 범위로 OPEN 유지. 라이선스·SBOM·브라우저·Docker·복원과 독립 검토를 최종 버전 소스에서 확인한다. 기존 결과는 설계와 검사 재사용 근거로만 활용한다.
