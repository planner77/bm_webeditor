# #48 통합 검증 실패 원장

[작업 기록·환경과 명령](exec-plans/active/ISSUE_48.md) · [회귀 인덱스](REGRESSION_INDEX.md). 2026-12-20 KST, Solo 합성 실습. 기준 df7b74c6eebe54a07dc6594949ad5657bfec0d85, 첫 구현 A = 51412087578ba3fc34fca18a7d50f32c4e917b11, QA 보강 B = 26ab996f5b2d14deda2e7bd0d8099d8e3526c6f8. 커밋 전 실험은 기준 위 작업 중 사본이며 당시 단계별 별도 Git SHA는 없다. A의 런타임 ID는 sha256:2f2141d022796e174930bd25d5c28490d035689475d9a6b88d8e2c22007465e9다. 아래 명령은 solo 기준이다. 실험 파일·상세 출력은 비공개 보관한다.

### I48-F01 · AC3, 봉인 후보 지문

- D1, 커밋 전 `python3 tests/integration/v12.py 이미지ID` 9.756초 exit 1. 읽기 후 check가 성공해야 했지만 내부 OUTPUT(3)으로 중단했다. 마운트 전후 파일명 변경이 ctime을 바꿨다.
- 지문 조건을 유지하고 봉인 파일 자체를 읽기 전용으로 마운트했다. 첫 재검사 53.339초 exit 0. 쓰기 직전에도 다시 검사한다. 새 쓰기 후에는 같은 inode의 최신본과 양쪽 보관본을 검증한다. 새 검증 도구와 중간 결과의 혼용은 금지한다.

### I48-F02 · AC2, Windows 브라우저 실행기

- 커밋 전 `python3 tests/integration/windows.py 이미지ID` 14.885 / 13.858 / 13.766초 모두 exit 1. PowerShell Start-Process의 종료값 누락과 출력 파일 잠금으로 IOException이 발생했다. DOM 일부가 맞더라도 실패로 처리했다.
- ProcessStartInfo로 직접 실행해 두 스트림을 비동기로 읽고 종료값, 가시 제목·강조, 비공개 태그 부재와 임시 프로필 삭제를 확인했다. 29.500초 exit 0, 두 브라우저 × 두 이미지 4건. Windows IME와 Excel 판정은 제외한다.

### I48-F03 · AC3, SQLite 읽기 전용 사전 조건

- A의 독립 QA에서 HIGH 차단. SQLite readOnly만으로 WAL 보조 파일 생성을 배제할 수 없고 단일 파일 마운트가 보조 파일을 숨길 수 있다. 호스트의 세대 확인은 기본 쓰기 가능 연결이었다. 읽기 전용인데 편집 화면도 열렸다.
- 분리된 A 사본에서 신규 음성 검사를 추가했다. `node --test tests/integration/readonly.test.mjs` 최초 0.293초 exit 1은 빌드 전 codec 누락이었다. 네트워크 격리 설치·빌드 6.131초 exit 0 후 0.466초 exit 1, 2/3. 거부 위치가 SQLite를 연 뒤였다. 보강 후 0.370초 exit 1은 저장소가 내부 무결성 오류를 외부 503으로 변환하는 계약을 검사에서 구분하지 않은 탓이었다.
- B는 연결 전 일반 단일 파일, 저널·WAL·SHM 부재와 SQLite 헤더 1/1을 검사한다. 호스트는 기존 clean과 mode=ro를 사용한다. 점검 API에서 편집·공유·AI 기능 표시를 끄고 편집기 HTML·스크립트 요청을 거절한다. 내부 오류와 외부 503을 모두 검사해 3/3, 0.542초 exit 0. 실 WAL 헤더와 보조 파일 거부 후 내용·ctime을 대조했다. B의 Docker V12 54.237초 exit 0, 마운트 전 4종 거부·파일 불변, 쓰기 12건 거부, 9개 테이블 복귀 확인. 독립 재검토에서 구현 차단 해소. 외부 작성자가 접근할 수 있는 경로는 지원 범위 밖이다.

### I48-N01 · AC2, 실제 Windows 범위

- Windows 11 ko-KR에서 PowerShell 조회 0.987초 exit 0. Excel.Application COM 등록 없음. 실제 Windows Excel 왕복과 Windows 데스크톱 IME는 NOT TESTED다. [#24 Owner 절차](../tests/manual/windows-excel.md)를 유지한다. Windows Chrome·Edge headless 공개 화면, Linux IBus 입력, 합성 TSV는 각자 다른 근거다.

### I48-P01 · AC4·5, 장문 성능

- [동일 조건과 수치](exec-plans/active/ISSUE_48.md#성능-측정-방법). A와 B에서 `node verify.mjs --check-schema --v12 --windows` exit 0. 측정 경로는 작동했다. A의 병행 부하와 입력 위치 문제를 분리하고 B에서는 같은 시작 위치와 실제 글자 반영을 확인했다. 최초 수치를 보존했다. B의 S1 표시·입력·저장 P95 +30.6 / +82.9 / +21.2%, 입력 54.5ms로 사전 조사선을 넘었다. B에서 30회 중 3회가 입력 50ms를 초과했다.
- 부가 조사로 같은 trial에 Playwright requestfinished 관찰기를 붙였다(구판·B의 M1·S1 각 1회, 26.590초 exit 0). 구판은 status→list→get→save→list, 후보는 get 후 drafts 1회가 더 있었다. S1의 get 응답은 105,114→105,146바이트, 저장 요청은 105,113→105,265바이트였다. 앱 번들 358,922바이트 증가와 추가 조회는 초기 표시 비용의 조사 대상이다. 저장 요청은 152바이트만 증가했다. 키 입력 자체에 동기 네트워크 요청은 관측하지 못했다.
- 원인은 아직 확정하지 못했다. S1의 입력 지연은 대형 textarea의 선택·레이아웃·React 갱신을 분리해 프로파일링한다. 저장은 SQLite 행 검증·영수증과 목록 새로고침을 구분하고, 초기 표시는 번들 로딩과 초안 조회를 분리 측정한다. 브라우저·VM의 시점별 편차와 순차 실행 순서도 고려한다. 원문·초안·영수증 검사를 줄이지 않는다. 동일 fixture와 3+30 조건에서 영향 범위 및 통합 검증을 반복하고 Owner의 수용 전까지 운영 교체를 보류한다.
