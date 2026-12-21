# BM Solo [#64](https://github.com/planner77/bm_webeditor/issues/64) · 0.6.0

[0.6.0 Owner FINAL과 운영 결과](#060-검증과-운영-전환)

초기 계획 · 2026-12-22 · OPEN · HIGH · 기준 main 25d2c01713bcff1ea6bbf368fc8421ccee701163. 주관 [#64](ISSUE_64.md), 연계 [#66](ISSUE_66.md), [#67](ISSUE_67.md). Owner가 설명 가능한 폴더형 문서와 로컬 볼륨의 별도 이미지 파일 및 백업을 선택했다. 로컬 구현과 검증까지 진행한다. 원격·릴리스·운영·Issue 종료는 제외한다.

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

## 0.6.0 검증과 운영 전환

- Owner FINAL · 2026-12-22 · [릴리스](https://github.com/planner77/bm_webeditor/releases/tag/v0.6.0) · 제품 소스 `6c7f7fe6a76db2e8cbcdc0bb8fa4dad07b29f288`, Linux amd64, `ghcr.io/planner77/bm_webeditor-solo@sha256:e4c89bb10ae4387c62e8df6869d741a3d551ba5d4aa469ee987e80737d1f2cdb`, 이미지 ID `sha256:fdf6b9212dd08525a83061beecce6f77a2489c86e6739dbd38854bc8126df4ae`. 일반 FF 기준 main 25d2c01713bcff1ea6bbf368fc8421ccee701163. 릴리스 이후 증거 기록은 문서 전용 커밋으로 분리한다.
- AC1 · 기존 parent와 문서 버전, 폴더 태그를 채택했다. 별도 폴더 엔티티는 설명과 이력을 중복 관리하고 마이그레이션이 필요하므로 Owner가 선택한 문서형 폴더를 사용한다. 현재 위치는 선택 강조와 상위 경로로 표시한다. 트리에서 생성·접기·펼치기·이동을 지원한다. 이동은 자기 자신과 자손을 제외한 상위 위치 또는 최상위를 지정하고 하위 트리를 유지한다. 형제는 변경 시각 내림차순, 동률이면 ID 내림차순으로 정렬해 기존 최근 문서 열기와 목록을 일치시킨다. 사용자 지정 형제 순서 저장은 이번 승인 범위에서 제외한다.
- AC2·3 · [회귀 검사](../../../solo/tests/integration/organize.py), [기존 저장소 검사](../../../solo/test.mjs), 추가 격리 컨테이너 검사에서 동명 형제에 경로와 중복 순번을 표시해 실제 이동 대상을 확인했다. ID, 과거 버전과 고정 공유 링크 유지, 재기동 뒤 위치·검색·태그, 휴지통/복구, 미저장 이동 거부, 자기·순환·없는 부모 거부를 대조했다. AI 경로와 모의 연결 회귀를 통과했다. DB generation 1 유지. 별도 스키마 이전 없음.
- [#67 AC](ISSUE_67.md#060-인수)와 [#66 후속](ISSUE_66.md#060-후속)을 구분한다. SINGLE 구현 및 통합, HIGH 독립 검토에 MULTI로 전환했다. 읽기 전용 QA 1명이 릴리스 소스와 전환 절차를 재검토했다. 제어 경로 일치와 9개 테이블 확인을 강제했다. 예상 밖의 파일이나 쓰기가 생기면 쓰기를 중지하고 최신 볼륨과 백업을 보호하며 자동 복귀를 금한다. AGENTS.md는 정책 변경이 없어 N/A. 모델 세부 정보·effort·토큰 수는 노출되지 않아 UNKNOWN.

### 실행 증거

- FULL · 이전 점수 재사용 없음. 앞서 기록한 Linux x64 및 Windows 두 브라우저 환경. lock SHA256 `b97ec8da7fe1e2e80d2513cd6c3fc44207c1e927c06b8a77dbc3e3cfc49c8293`, 실행 소스·fixture SHA256 `cb3e0fde758737339e4fcdaf9a137b8ddc4f8186daa6e1a9a1783ce48d534d60`. 빌드 11093ms. BM_VERIFY_IMAGE에 이 소스의 로컬 태그를 지정하고 `node verify.mjs --check-schema --v12 --windows` 실행. 1회, exit 0, 529778ms, 29단계, Node 181건 실패·건너뜀 0건, Python 이전 7+12+1건. 정식 검증 원문 51029B, SHA256 `a7c7ba97fa6c9e991e3c450ae69d5a735f52326b5481bfc293efff8317d3c897`, 검사 요약 1796B. 원본과 화면 증거는 비공개.
- 추가 합성 AC 20959ms, 필터·파일 교환 3034ms, Windows 임시 헤드리스 Chrome 159.0.8154.108 및 Edge 159.0.4402.72 다섯 폭 29070ms, Linux IBus 본문 재검사 9095ms, 호스트 7876ms, 일반 편집기 분리 재검사 18324ms. 모두 exit 0. [최초 충돌](../../ISSUE_66_FAILURE_ANALYSIS.md). 합성 UI SHA256 `cb1672f1c395c1b36db53bb0c83b4cb0a4f56aaf958133e84996fb5b2f1e6aaf`. Windows 클립보드는 합성 이벤트, Linux Chromium은 합성 그림으로 Ctrl+V를 실행했다.
- npm audit 전체와 운영 의존성 0건, npm CycloneDX 124개 구성요소, Syft 런타임 5건, Grype DB 2026-12-20 탐지 0건. 보안·SBOM 34441ms. npm 및 이미지 SBOM SHA256 `6a4423f050ce3b9cf421f8c0732ad71ee2f775352271d8d8f269ab7f62208244`, `5e61e7912e3dcefed041d799998aed4301223ac3984b24920d53cc5d319277bd`. 오프라인 실행 목록만 반입 8782ms, 이미지 save·해시·load 및 격리 Compose 설치 25074ms. 정적 검사, 오프라인 설치, 호스트, V12 복구, 권한 거부와 데이터 대조 통과.
- 성능 198표본·18지표 재계산. 아래 수치는 중앙값·p95·최댓값이며 시간은 ms, 메모리는 byte다.

~~~text
v1-M1 display old 195.5 new [166.95, 186.4, 192.0] -4.65 %
v1-M1 input old 30.9 new [22.55, 24.8, 31.6] -19.74 %
v1-M1 save old 126.4 new [90.4, 125.0, 126.0] -1.11 %
v1-S1 display old 240.9 new [195.85, 209.4, 210.1] -13.08 %
v1-S1 input old 31.0 new [16.6, 20.3, 23.0] -34.52 %
v1-S1 save old 125.5 new [93.35, 111.0, 111.4] -11.55 %
rich display [161.6, 181.3, 203.1]
rich convert [76.9, 94.2, 97.4]
rich input [26.85, 27.2, 27.3]
rich paste [43.8, 46.8, 49.7]
rich save [97.75, 114.4, 131.3]
R1-100 retained_bytes [1912.0, 22212.0, 124680.0]
~~~

### 게시 및 운영

- 실제 권한 push/admin, main 보호 없음, 상속 포함 활성 ruleset 0건, Actions 비활성·실행 0건 확인. 검증한 동일 소스만 일반 FF 후 원격 SHA 대조. SHA 태그 게시 7432ms, digest pull 1351ms, 기동 검사 7467ms. 동일 이미지의 정식 0.6.0 게시 2663ms, latest 갱신 2716ms. 세 태그와 digest 일치. 기존 정식 버전과 SHA 태그 보존.
- Owner가 저장·별도 보관 및 편집 중단을 확인했다. 기존 제어 파일의 이미지 참조만 바꾸고 .env·인증·LLM 설정, 포트, 프로젝트, 데이터·백업 볼륨과 DB 세대를 유지했다. 온라인 및 정지 시점 백업을 두 위치에 암호화해 저장했다. 격리 복제와 공유 해제 복원을 양쪽 이미지에서 검사했다. 전환 직후 9개 테이블 전체 동일, 인증·readyz와 모든 기존 버전 조회 확인. 운영 smoke용 합성 문서 1건과 두 버전만 추가하고 수반된 영수증과 비워진 초안 기록을 대조했다. 표·전체 화면·메뉴, 재생성 후 재열기와 최신 백업을 확인했다. 운영 전환 35043ms. 실제 운영 롤백은 실행하지 않았다.
- #24 Windows 한글 IME·실제 Excel, 사내 LLM 실연결은 NOT TESTED. #26~28과 비교 평가 보류 유지. [운영 절차](../../../solo/OPERATIONS.md#동일-세대-백업복원롤백). 그림 사용 후에는 0.6.0 호환 도구와 파일 동반 백업이 필수다.


### 추가 검증 이력

직접 검사와 독립 검토의 최초 지적 사항을 유지한다. 전환 도구의 제어 경로 불일치와 이미지 보존 누락 위험을 확인하고, 별도 복구 분기에서 파일 목록과 내용을 함께 보관하도록 보완했다. 빈 이미지 폴더가 남는 경우도 포함해 DB만 있는 상태, 빈 폴더, 파일 포함 상태를 격리 검사했다. exit 0, 3430ms. 독립 QA 재검토에서 해당 차단이 해소됐다. 외부 보관본의 Compose 반출·해시 확인·읽기 전용 연결·복원도 exit 0, 15576ms. AC 추가 검사와 Windows 재검증 도구의 SHA256은 각각 `9f1886b9b46a48c5db03bef8ba74b01b905907ff6a29b6c162bc45b927b8e7a3`, `849423853f30f7d42b285a473b3d5cbe6cc7dbc02d94f7819e0033333f6a6459`다.
