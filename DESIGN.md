# BM Web Editor — Design & Benchmark Specification

> **BM Solo 0.7.0** · [로컬 운영 전환 완료](docs/exec-plans/active/ISSUE_66.md#070-운영-전환) · [표 도구와 편집 명령](solo/README.md#070-서식-편집-명령) · [첨자와 미주](solo/README.md#첨자와-미주) · [검증·게시·운영 상태](docs/exec-plans/active/ISSUE_66.md#070-통합-결과). 문서 v2를 기록한 DB는 0.6.0으로 직접 되돌릴 수 없다.

> [정식 0.7.0](https://github.com/planner77/bm_webeditor/releases/tag/v0.7.0) · [비공개 GHCR](https://github.com/users/planner77/packages/container/bm_webeditor-solo/1817282970) · linux/amd64 · `sha-7ab7ad6bde74a6fafd09c59988f1a80a37c75be3` · `ghcr.io/planner77/bm_webeditor-solo@sha256:551764618e1f6de5a82529c0e39c6b6153b806a289812859bc4264e279b4ae31` · [설치와 반입](solo/OPERATIONS.md#070-신규-설치와-폐쇄망-반입)

> [정식 0.6.0](https://github.com/planner77/bm_webeditor/releases/tag/v0.6.0) · [비공개 GHCR](https://github.com/users/planner77/packages/container/bm_webeditor-solo/1816581018) · linux/amd64 · `sha-6c7f7fe6a76db2e8cbcdc0bb8fa4dad07b29f288` · `ghcr.io/planner77/bm_webeditor-solo@sha256:e4c89bb10ae4387c62e8df6869d741a3d551ba5d4aa469ee987e80737d1f2cdb` · [설치와 반입](solo/OPERATIONS.md#060-신규-설치와-폐쇄망-반입) · [인수와 운영 전환](docs/exec-plans/active/ISSUE_64.md#060-검증과-운영-전환)

> **Solo 0.6.0** · [#64 화면 계획](docs/exec-plans/active/ISSUE_64.md#화면-계획)과 [#66 서식](docs/exec-plans/active/ISSUE_66.md). 폴더는 설명과 이력이 있는 문서다. parent 관계와 폴더 태그를 사용한다. 경계선과 서식 팝오버는 편집 상태와 선택을 보존한다. [#67 로컬 이미지](docs/exec-plans/active/ISSUE_67.md)는 저장본과 초안의 참조 목록으로 복원하고 공개 화면에서는 비공개 첨부로 표시한다. 호스트가 제공한 참조를 개인 파일 경로로 해석하지 않는다.

> **기존 BM Solo 0.5.0** · [P0 설계](docs/architecture/SOLO_61_65_P0.md) 및 [검증·게시 기록](docs/exec-plans/active/ISSUE_61.md). [Compose 설치](solo/OPERATIONS.md#050-신규-설치와-폐쇄망-반입), [새 서식 문서와 명시적 Markdown, 표 아래 문단, 편집 폭 및 전체 화면](solo/README.md)을 지원한다. 기존 문서의 원본과 저장 계약은 유지한다. 비교 평가는 별도 Owner 요청까지 중단하며 #24 및 #26~28 Gate를 유지한다.

> [BM Solo AI #50 화면 계획](docs/architecture/ADR-0050-solo-ai.md) · 전송 전 모델·편집 범위·조회할 저장본을 구분해 보여준다. 추가 문맥·검색은 요청별 선택이며 기한 초과와 취소 시 초안을 보존한다. [정식 0.4.0 이미지](solo/OPERATIONS.md#040-받기와-실행-검증)에서 LLM 연결이 설정된 경우에 사용한다. [후속 계약](docs/architecture/ADR-0050-solo-ai.md#p1과-p2-구현-계약)에 따라 변경 전후 검토, 이전 버전과 그림 설명의 별도 동의, 서버가 검증한 근거 버튼과 서비스 회수를 지원한다. 선택이 있으면 범위 확대에 동의해야 전체를 보낼 수 있다. 미리보기에서 작성 탭으로 돌아와 선택하고, 대화상자를 닫으면 선택을 보존한다. 도구 사용 시 결과를 읽기 자료로만 취급하고 답변은 사용자가 검토한 후 초안에 추가한다. 공유 화면과 점검 모드에 AI를 노출하지 않는다. 비교 앱의 UX-09 피드백·선정 Gate에는 변경이 없다.

> [#37 서식 편집기 검증판과 호환 범위](docs/architecture/SOLO_37_EDITOR.md) · [사용 순서](solo/README.md#서식-편집기-사용-순서). [0.3.0 운영 전환 기록](docs/exec-plans/active/ISSUE_48.md#030-운영-전환) · [0.4.0 Owner FINAL과 미검증 항목](docs/exec-plans/active/ISSUE_59.md#2026-12-21-인수-검토).

> **BM Solo #37 설계 기준** · [공통 모델과 편집기](docs/architecture/ADR-0037-document-model.md)에서 버전별 원본 형식, 서식 보존 파일, 제목 개요, 편집·보기 전체 화면 및 React·Custom Element 경계를 정한다. [이전 절차](docs/architecture/SOLO_37_MIGRATION.md)와 [검증 계획](docs/architecture/SOLO_37_VALIDATION.md)을 함께 적용한다. 기존 비교 점수와 엔진 선정 절차는 변경하지 않는다.

> [BM Solo #34](docs/architecture/ADR-0034-storage-context.md) · AI 추가 문맥은 매번 기본 해제하고 요청 전 확인할 수 있어야 한다. 문서 경로 및 태그와 스키마 설명을 독립적으로 선택한다.

> **제품 개발 우선순위 (#33)** · [BM Solo 설계](docs/architecture/ADR-0033-solo.md)에 따라 개인 문서 사이트를 우선하고 다중 사용자, React 및 Web Component 제공 순으로 확장한다. 아래 비교 기준과 점수는 그대로 유지한다.

- 초기 설계 기준: 2026-11-30
- 개정: 토큰 효율·평가 피드백, Issue #2 D1~D10 및 GitHub 설계/평가 기록 의무, #3/#4 Foundation/평가 단위 최종 수용 반영.
- 상태: #2 승인 계약 및 #3/#4 Foundation·#5 결정적 검증 Runner 구현·검증/Owner FINAL 수용. #5의 수용 범위는 [실제 결과](docs/architecture/VERIFICATION_RUNNER_VALIDATION.md) 참조. 실제 후보 기능/Windows Excel/OS IME/성능·선정 및 미편입 후보의 적합성은 미검증/차단.
- 관리: 이 문서는 제품 요구 및 비교 기준의 원본이다. 작업 규칙은 [AGENTS.md](AGENTS.md), 프로젝트 개요 및 현황은 [README.md](README.md)를 따른다.

## 1. 목표와 설계 원칙

### 1.1 목표

Word형 구조적 문서 작성, Excel형 일반 표 재사용 및 계산 가능한 스프레드시트 기능을 사내 웹 시스템에서 제공할 기반 엔진을 선정한다. 페이지 기반 발표 기능은 핵심 선정 기준이 아니다. 최종 목표는 Office 전체 복제가 아니라 업무 문서 작성과 표 재사용/분석의 비용을 낮추는 것이다.

### 1.2 필수 원칙

- Tiptap과 CKEditor 5, Univer Sheets와 FortuneSheet를 같은 비교 프로젝트의 동등한 목표로 유지한다. D10에 따라 편입 gate를 충족한 후보부터 실제 구현하며 차단 후보는 안내 shell만 허용한다. 후보별 평가 범위/기준/노력 축소 금지.
- 후보별 기본 지원 범위와 오픈소스 API를 이용한 개발 확장을 구분한다. 기능이 없다는 사실만으로 탈락시키지 않되, 확장 비용과 안정성을 별도 기록한다.
- 유료 라이브러리/플러그인, 상용 API, SaaS, 평가판 기능을 사용하지 않는다. 라이선스·네트워크 접근 확인을 하지 않은 패키지는 OSS 적합 판정을 보류한다.
- 같은 업무 요구, fixture, 사용자 흐름, 장비/브라우저/Excel 환경 및 결과 기준을 적용한다. 후보의 고유 장점을 없애거나 특정 후보에 맞추어 공통 기준을 바꾸지 않는다.
- 일반 문서 표와 스프레드시트는 독립 모델로 다룬다. 수식 엔진이나 편집 코어를 자체 구현하지 않는다.
- 제품 선정은 실측 및 Owner 수용 뒤 확정한다. 사전 조사상 우선 검증 대상은 결론이 아니다.

### 1.3 범위와 우선순위

| ID | 우선순위 | 요구사항 |
| --- | --- | --- |
| R01 | P0 | Excel → 문서 표: 셀 값, 행/열, 복합 병합, 줄바꿈 및 주요 서식 |
| R02 | P0 | 문서 표 → Excel: 동일 항목의 복사·붙여넣기, 왕복 손실 검출 |
| R03 | P0 | 일반 표 생성, 셀 병합/분할, 행·열 삽입/삭제, 열 너비, 실행 취소/재실행 |
| R04 | P0 | 의미론적 H1~H6, 문서 개요(TOC) 계층, 실시간 갱신, 개요 클릭 이동 |
| R05 | P0 | Excel ↔ 실제 스프레드시트: 값, 유형, 병합, 주요 서식 및 지원 범위의 수식 |
| R06 | P0 | 스프레드시트 수식·상대/절대 참조·재계산, 셀 병합/해제, 다중 시트 |
| R07 | P0 | 문서/시트 원본 저장·복원, 한국어 IME, 폐쇄망 및 OSS 적합성 |
| R08 | P1 | 셀 배경/글꼴/색상/테두리/정렬, 행 높이, 열 너비, 고정 헤더(가점) |
| R09 | P1 | 일반 글 서식: 볼드/이태릭/밑줄/취소선, 글꼴/크기/색, 문단·목록·인용·링크 |
| R10 | P1 | 문서 안의 시트 삽입/참조, 일반 표 ↔ 시트 변환, 선택 범위 복사 |
| R11 | P1 | 정렬/필터, 행열 고정, 자동 채우기, 데이터 검증, 조건부 서식 |
| R12 | P1 | HTML/Markdown/JSON 내보내기 및 이미지·첨부 연계 가능성 |
| R13 | P2 | XLSX 파일 가져오기/내보내기, 필요 시 오픈소스 변환 Adapter |
| R14 | P2 | PDF/SVG 출력, 수동 페이지 구분 및 발표 View |
| R15 | P1 | 커뮤니티/제품 성숙도, 확장 API 안정성, 개발 노력·유지보수 비용 |
| R16 | P1 | 비교 앱의 공통 평가 피드백: 페이지/구성 요소 우클릭, 개선점·문의점·오류 작성, 로컬 접수, Codex를 통한 GitHub Issue 등록 및 상태/링크 확인 |
| R17 | P1 | 결정적 로컬 검증 runner 및 영향 기반 검사, 구조화 요약, 실패 로그 제한, exact-source 검증 증거와 토큰 사용량(측정 가능 시) 관리 |

P0는 최종 선정 gate, P1은 비교 검증 및 평가, P2는 후순위 feasibility 검증이다. R16/R17은 공통 비교 환경의 필수 구현 요구이며 후보 제품 자체의 점수에는 포함하지 않는다. 공통 기능의 결함을 후보의 기능 점수에 혼입하지 않는다. 미지원 항목의 범위 변경 또는 허용 손실은 결과를 본 뒤 몰래 변경하지 않고 Owner가 명시 승인한다. 초기 PoC에서 이미지/첨부는 로컬 합성 파일로 검증하며 운영 Object Storage와 서버 권한 시스템은 후속 범위다.

## 2. 후보 및 라이선스 정책

[ADR-0001](docs/architecture/ADR-0001-technology-and-oss.md)은 Owner 승인 D1~D3/D8~D10의 세부 기술·라이선스 원본이다. Tiptap 3.35.1, CKEditor 49.1.0/React integration 12.0.0, Univer 1.6.2, FortuneSheet 1.0.4는 최초 검증 버전이며 최종 채택 결과가 아니다. D8: Owner가 직접 저작권과 MIT 공개 권한을 확인했다. 자체 공통·허용적 코드에 루트 MIT LICENSE를 적용하고 제3자 원문·고지 및 별도 라이선스 경계를 유지한다. D9: CKEditor는 공개 소스 기반 GPL 준수 독립 비교 앱으로만 허용한다. 독립 lock/build/origin과 명시적 중립 데이터 교환을 적용하고, 실제 결합 범위·GPL 버전/호환성·대응 소스·빌드 방법·제3자 고지·브랜딩을 #28 및 실제 제공물에서 확인한다. 기술 격리는 GPL 면제 아님. 운영 SDK 결합, 사내 운영 제공, 상용 기능, GHCR/운영 배포는 승인 범위 외.

D10 후보별 편입: 4개 후보·2×2 평가 목표는 유지하되, Foundation의 기본 설치·공유 lock·import·번들·정상 실행/평가에는 적합성이 확인된 scope만 포함한다. 최초 scope는 공통 도구와 DOC-A(Tiptap); #3에서 실제 exact lock과 전체 보안/라이선스/NOTICE·오프라인·build/runtime gate를 다시 검증한다. DOC-B(#28), SHEET-A(#27), SHEET-B(#26)는 엔진 없는 상태 안내 shell/중립 계약만 허용한다. 해당 gate 해소·Owner 수용 전에는 기본 lock, 정상 설치/import/mount/번들/실평가/공개 제공 금지; 승인된 비공개 격리 진단만 허용한다. 차단 후보의 실검사를 PASS/N/A/0점으로 바꾸지 않으며, 보안 FAIL은 그대로 유지한다. [D8~D10 Owner 결정](https://github.com/planner77/bm_webeditor/issues/2#issuecomment-7293538266); [#26](https://github.com/planner77/bm_webeditor/issues/26) FortuneSheet 보안, [#27](https://github.com/planner77/bm_webeditor/issues/27) Univer 라이선스, [#28](https://github.com/planner77/bm_webeditor/issues/28) CKEditor GPL 실제 제공 경계.

| ID | 엔진 | 초기 조사 기준 | 공식 원본 |
| --- | --- | --- | --- |
| DOC-A | Tiptap | ProseMirror / TypeScript, MIT core | [Docs](https://tiptap.dev/docs) · [Repo](https://github.com/ueberdosis/tiptap) |
| DOC-B | CKEditor 5 | 자체 Model / View / Conversion, GPL-2.0-or-later OSS 조건 | [Docs](https://ckeditor.com/docs/ckeditor5/latest/) · [Repo](https://github.com/ckeditor/ckeditor5) |
| SHEET-A | Univer Sheets | TypeScript 모듈형 Sheet/Formula Engine, Apache-2.0 OSS | [Docs](https://docs.univer.ai/) · [Repo](https://github.com/dream-num/univer) |
| SHEET-B | FortuneSheet | React / TypeScript, MIT | [Docs](https://ruilisi.github.io/fortune-sheet-docs/) · [Repo](https://github.com/ruilisi/fortune-sheet) |

위 내용은 제품군 수준의 잠정 정보다. 다음을 Foundation에서 실제 설치 버전 기준으로 기록한다: 패키지명, exact version, lockfile, upstream URL/tag/commit, 직접·전이 라이선스와 NOTICE, 배포/수정/네트워크 제공 조건, 사용 플러그인, 제외한 유료 패키지, 외부 서비스 호출, 확인일 및 검토자. 예: Tiptap의 유료 Pages/Office 기능, CKEditor의 프리미엄 기능, Univer Pro XLSX 변환/차트 등은 도입하지 않는다. 실제 OSS 기능 변화는 공식 자료와 설치본을 재확인한다.

GPL/AGPL 또는 라이선스 불명확 후보는 별도 빌드 entrypoint, 독립 앱 및 의존성 경계로 평가한다. 공통 쉘과 연결 시에는 중립 데이터/메시지 계약을 우선하며, 기술적 격리만으로 법적 의무를 해결했다고 주장하지 않는다. 사내 제공·브라우저 코드 배포·재배포 조건을 Owner 및 필요한 법무 검토 후 승인한다. 소스 공개 라이선스를 임의 결정하지 않고 공개 repo에 사내 proprietary 자료를 포함하지 않는다. 라이선스 불충족은 대체 경로 마련 전 배포/선정 차단 사유다.

## 3. 아키텍처 및 저장소 구조

### 3.1 비교 구조

```mermaid
flowchart TD
    H[Benchmark Hub / 공통 시나리오] --> Q[공통 Feedback UI / 로컬 Queue]
    Q --> L[로컬 Codex / 공개 안전 검토]
    L --> G[GitHub Issues / 실제 등록 확인]
    H --> A[DOC-A Tiptap]
    H --> B[DOC-B CKEditor 5]
    H --> C[SHEET-A Univer]
    H --> D[SHEET-B FortuneSheet]
    A --> X[중립 Table Exchange / Clipboard 계약]
    B --> X
    C --> X
    D --> X
    X --> F[합성 fixture / 독립 oracle]
    X --> R[측정 결과 및 비교 보고서]
```

Hub는 후보 선택, 같은 fixture 열기, 초기화, 평가 및 결과 조회를 제공한다. 4개 논리 후보의 상태·차단 사유·관련 gate 링크를 보존한다. 미편입 후보의 실행/평가 컨트롤은 비활성화하고 엔진 없는 안내 shell만 표시한다. 적합 후보의 독립 실행/build와 초기화/오류·영향 검증은 실제 수행한다. 이후 모든 입장 gate 충족 시 2×2 조합을 검증한다. 네 엔진을 하나의 번들에 포함하지 않는다.

### 3.2 Foundation 구현 경로 및 후속 계획

[#3](docs/exec-plans/active/ISSUE_3.md)과 [#4](docs/exec-plans/active/ISSUE_4.md)의 구현 경로는 `apps/benchmark`, `apps/doc-tiptap`, `packages/ui`, `packages/contracts`, `packages/fixtures`, `tests/unit`, `tests/e2e`, `tests/manual`이다. 앱마다 loopback origin과 빌드가 독립된다. 다른 세 후보는 Hub 내부의 편입 조건 안내가 제공되며 후보 앱 경로는 각 gate의 후속이다. 비교/평가할 candidate ID와 2×2 조합은 공통 계약에서 유지한다.

```text
apps/
  benchmark/           # 후보 선택, 시나리오, 결과 조회
  doc-tiptap/          # DOC-A 독립 앱
  doc-ckeditor/        # DOC-B 독립 앱
  sheet-univer/        # SHEET-A 독립 앱
  sheet-fortune/       # SHEET-B 독립 앱
packages/
  contracts/           # 중립 타입, 버전, capability 및 결과 schema
  exchange/            # HTML/TSV 정규화, 중립 표 교환 (OSS/법적 경계 확인)
  fixtures/            # 합성 fixture, 독립 expected 결과
  ui/                  # 공유 가능한 UI만; 라이선스 경계 검토 후 사용
  feedback-contracts/  # 공통 대상/접수/상태 schema (라이선스 경계 확인)
scripts/
  verify/              # 결정적 검사 runner, 영향 매핑, 결과 요약
  feedback/            # 로컬 큐 처리/Issue 등록/결과 검산; 이름은 P1에서 확정
tests/
  unit/                # 순수 변환, 오류, 데이터 보존
  integration/         # 엔진별 계약 및 저장 복원
  e2e/                 # Chromium 실제 사용자 흐름
  manual/              # Windows Excel 재현 절차 및 관측 템플릿
benchmarks/            # 실행 스크립트·결과 schema (정제된 결과만 commit)
docs/
  exec-plans/active/   # Issue Work Packet
  benchmark/           # 평가 방법/결과/최종 선정
  ISSUE_<N>_FAILURE_ANALYSIS.md
  REGRESSION_INDEX.md
```

React/TypeScript/Vite 및 npm workspace와 독립 앱은 D1에서 최초 검증 기준으로 승인되었다([ADR-0001](docs/architecture/ADR-0001-technology-and-oss.md)). P1에서 exact install/peer/engines/lockfile·번들 격리·오프라인 설치·실행 가능성을 실제 확인한다. 초기에는 최소 로컬 저장/파일 import/export 및 피드백 큐용 제한된 로컬 저장 경계를 구현하며 운영 DB/사용자 인증 플랫폼과 외부 런타임 서비스를 도입하지 않는다. 피드백 큐는 개발 PC에서만 동작하는 로컬 브리지(동일 origin 또는 인증·Origin 검증된 IPC/HTTP) 또는 명시적 파일 내보내기 방식으로 제공한다. GitHub 연결은 웹 앱 런타임이 아니라 별도 인증된 로컬 Codex/등록 도구의 개발 운영 작업이다. 사내 공통 SDK 추출은 검증 결과로 결정한다.

### 3.3 공통 인터페이스

후보 고유 모델을 범용 모델로 강제 치환하지 않는다. 각 엔진이 제공하는 native snapshot을 원본으로 보존하며, 교환 가능한 범위만 중립 계약으로 변환한다. 실제 타입·validator의 공개 진입점은 [packages/contracts](packages/contracts/src/index.ts)이며, [fixture 및 결과 인계](docs/benchmark/FIXTURES.md)에서 version과 경계를 설명한다.

| 경계 | 책임 |
| --- | --- |
| DocumentAdapter | mount/dispose, set/get native snapshot, command/capability, heading outline, table selection/import/export, read-only, undo/redo |
| SpreadsheetAdapter | mount/dispose, workbook snapshot, active sheet/range, value/formula read/write, merge/unmerge, range import/export, recalculation/capability |
| ClipboardAdapter | HTML/TSV payload 추출·검증, 엔진 native 경로와 extended 경로 분리, Excel 호환 HTML/TSV 직렬화 |
| TableExchangeAdapter | 문서 표 ↔ 시트 범위, 병합/서식/유형 매핑, 손실 목록, preview 및 명시적 적용 |
| BenchmarkAdapter | 동일 scenario 실행, source/fixture/환경 지문, 경과시간·실제 결과, 실패·미지원·미실행 분리 |
| FeedbackAdapter | page/component 의미 식별자, 후보/mode/fixture/build의 안전한 메타데이터, 로컬 enqueue/status 조회. GitHub 자격증명 및 원본 문서 접근 금지 |

지원 기능은 capability와 source(NATIVE/EXTENDED/UNSUPPORTED)를 반환한다. 별도 admission 상태(검증 대상/허용/BLOCKED/FAIL), 사유와 gate Issue를 표현하고 미편입 엔진의 실행 요청을 거부한다. Unsupported 기능이나 안내 shell을 무동작 성공으로 반환하지 않는다. UI/공통 API 사용 가능 여부를 엔진 내부 구현에 종속시키지 않는다. 서로 다른 후보의 snapshot은 직접 교환 불가하며 명시된 중립 변환만 수행한다. Adapter 공통화는 후보 고유 구현 및 라이선스 검토를 방해하지 않아야 한다.

### 3.4 NATIVE와 EXTENDED 구분

- NATIVE: 해당 버전의 공개 OSS 공식 패키지와 문서화된 설정만 사용. 공식 기능의 활성화와 공통 버튼 연결은 허용하며 알고리즘 수정은 하지 않는다.
- EXTENDED: 공개 API/Extension/Plugin/Adapter로 추가 구현. 추가 코드/패키지/개발 시간, 테스트, 손실 및 유지보수 위험을 명시한다.
- 실험 단계에서 두 경로를 독립 선택 가능하게 유지한다. NATIVE 결과를 EXTENDED 구현으로 덮어쓰지 않는다. native baseline을 먼저 측정/보존한 뒤 공통 목표 및 동일 노력 한도로 확장한다. 확장 한도는 D5에서 승인된 [CRITERIA v1](docs/benchmark/CRITERIA.md)을 적용한다. 후보별 8h, 공통 Clipboard 16h, 조합별 4h, #21/#22 각각 4h feasibility. 필수 검증을 축소하지 않는다. 후보마다 별도 예외를 주는 경우 이유를 남긴다.
- 기존 OSS API로 해결 가능하면 upstream fork나 private API를 우선 사용하지 않는다. 불가피하면 별도 Issue와 비용/유지 위험 평가가 필요하다.

## 4. 데이터 및 변환 계약

### 4.1 문서/워크북 원본

문서 native snapshot은 engineId, engineVersion, schemaVersion, revision, content, fixture provenance를 담는다. Workbook은 동일 메타데이터와 엔진 native workbook data를 갖는다. 저장 시 값을 검증하며 알 수 없는 버전은 명시적 migration/거부를 수행한다. 불명확한 필드를 조용히 버리지 않는다.

문서 내 시트는 workbookId, sheetId, range, revision 및 표시 방식의 참조를 원칙으로 한다. 원본 워크북의 수식과 유형은 독립 저장한다. 문서 revision 복원 시 참조 revision을 복원하거나 누락을 표시한다. P1 로컬 snapshot에서도 원본·참조·복사본을 구별한다. 나중에 DB/Object Storage를 연결할 때 계약을 유지한다.

### 4.2 중립 표 교환 모델

```ts
// 논리 계약 초안. 런타임 schema 및 구체 스타일은 P1에서 확정.
type CellValue =
  | { kind: 'blank' }
  | { kind: 'text'; value: string }
  | { kind: 'number'; value: number }
  | { kind: 'boolean'; value: boolean }
  | { kind: 'date'; iso: string; serial?: number }
  | { kind: 'error'; code: string }
  | { kind: 'formula'; expression: string; cached?: string | number | boolean | null };

type ExchangeCell = {
  row: number; col: number; // zero-based
  value: CellValue;
  displayText: string;
  rowSpan: number; colSpan: number;
  style?: CellStyle; // allowlist: font, fill, border, alignment, wrap, number format
};

type TableExchange = {
  schemaVersion: 1;
  rows: number; cols: number;
  cells: ExchangeCell[]; // anchor cells only; covered cells may not overlap
  rowHeights?: number[]; colWidths?: number[]; // CSS px; conversion rule recorded
  source: { engine: string; mode: 'NATIVE' | 'EXTENDED' | 'EXCEL'; range?: string };
};
```

`CellStyle`는 색상·테두리 각 변·font family/size/weight·정렬·wrap·숫자 형식의 명시 schema를 갖도록 구현한다. 빈 셀과 빈 문자열, 선행 0의 텍스트와 숫자, 날짜 serial/표시값을 구별한다. clipboard에서 원시 타입을 알 수 없는 값은 원문을 보존하고 UNKNOWN/type inference 기록을 남긴다. Excel 날짜 1900/1904 시스템 등은 정보가 없으면 임의 추정하지 않는다. 병합 anchor 좌표와 span은 유효 범위 안이어야 하고 중첩은 거부한다. 잘못된 구조는 원본을 수정하지 않고 오류/손실 정보를 반환한다.

### 4.3 Excel Clipboard

- 붙여넣기 event에서 제공되는 `text/html`, `text/plain` 등을 기록/해석한다. 일반적으로 Excel 표는 HTML table과 TSV로 제공될 수 있지만 실제 제공 MIME은 OS/Excel/브라우저/보안 설정에 따라 달라진다.
- NATIVE는 엔진의 기본 처리 경로로 실행. EXTENDED는 allowlist 기반 정규화: rowspan/colspan, inline styles, Excel 관련 mso 속성의 필요한 의미, CRLF/tab/quoted values 등을 처리한다.
- 복사 시 실제 사용자 동작의 clipboard event 또는 허용된 Clipboard API로 HTML 및 plain text를 제공한다. 브라우저 권한 또는 insecure origin 제약을 기록한다. clipboard 접근을 우회하지 않는다.
- 일반 표는 수식 실행 기능을 갖지 않는다. 기본 변환은 표시값을 보존하며, 수식이 손실되는 경우 명시한다. 스프레드시트는 지원 범위 안에서 수식/참조를 보존하고 재계산 검증한다. 임의 식 추론은 금지한다.
- formula injection, 외부 workbook link, macro, DDE, 원격 데이터 호출, `<script>`, event handler, 위험 URL, 파일/네트워크 접근을 포함하는 입력을 안전하게 처리한다. 값/수식의 안전 정책은 사용자가 예상한 텍스트와 승인된 내부 수식을 구분한다. DRM/보안 정책을 우회하지 않는다.
- Excel의 고급 서식, 수식, 차트, 매크로, 조건부 서식 등 clipboard 미제공 정보를 복원했다고 주장하지 않는다. 원본과 변환 결과의 차이는 LossReport(code, field, range, expected, actual, severity, action)로 반환한다.

### 4.4 일반 표 ↔ 스프레드시트

문서 표를 시트로 변환할 때 셀 값/병합/서식을 유지한다. 시트 → 일반 표는 기본적으로 계산 결과의 스냅샷을 생성하고 수식/필터/조건부 서식/데이터 검증의 손실 범위를 알린다. 별도 참조 삽입은 원본 Workbook을 유지한다. 사용자 선택 없이 원본을 삭제하거나 자동 치환하지 않는다. 변환 미리보기, 확인, 취소, undo, 원본 열기 및 revision을 검증한다.

## 5. UI/UX 설계

masterGantt의 DESIGN 및 UI/UX 지침에서 내부 식별자 기본 비노출, 화면 밀도, 컨트롤 일관성, viewport/keyboard/focus 기준을 가져와 비교 앱에 적용한다.

### 5.1 화면 구성

```text
┌ BM Web Editor   [문서 비교] [시트 비교] [통합 비교] [결과] ┐
│ 시나리오: 복합 병합 셀  |  NATIVE / EXTENDED  |  초기화    │
│ [Tiptap] [CKEditor 5]   | [나란히 비교] [fixture 열기]     │
├────────────┬─────────────────────────────────────────────┤
│ 문서 개요   │ 편집 도구: 제목 ▾  B I U  목록  표  삽입    │
│ H1 보고서   │                                             │
│  H2 현황    │ 제목 / 문단 / 일반 표 / 시트 참조            │
│  H2 분석    │                                             │
│             │ 실제 엔진 편집 영역                          │
├────────────┴─────────────────────────────────────────────┤
│ 상태: 수정됨 · 저장됨 | 실행/손실 확인 | 결과 기록          │
└──────────────────────────────────────────────────────────┘
```

- 문서 비교: Tiptap/CKEditor 후보 전환, 개별 full-width 작업면 및 선택적 side-by-side. 문서 개요는 편집기 옆 독립 pane, 본문 자동 목차 삽입은 별도 기능이다.
- 시트 비교: Univer/FortuneSheet 후보 전환, sheet tabs, formula bar, range selection, 실제 Excel형 작업면. 행/열 header, formula input, context menu는 엔진 고유 UI를 사용할 수 있다.
- 통합 비교: 문서 엔진/시트 엔진을 각각 선택하고 지원되는 조합을 실행한다. 선택 범위 미리보기와 독립 시트 편집 화면을 우선한다. 문서 내 완전한 live spreadsheet embedding은 비용·성능을 검증한 뒤 결정한다.
- 결과: scenario별 NATIVE/EXTENDED 결과, 값/병합/서식 차이, 시간 및 개발 노력, 증거 링크, 실패/미검증, 후보 버전 표시. 실제 미실행은 NOT TESTED로 표시한다.

### 5.2 지속 준수 UX 규칙

| ID | 규칙 |
| --- | --- |
| UX-01 | 사용자에게 문서명/시트명/제목/업무 정보를 우선 표시. 내부 UUID 등 기술 ID는 기본 화면에 숨기고 진단/상세/tooltip/context menu에서 필요 시 확인. 셀 주소 등 업무에 필요한 식별자는 예외. |
| UX-02 | desktop fine pointer 기준 일반 버튼 높이 36px, icon/compact toolbar 28~32px를 초기 기준으로 하고 coarse pointer hit target 44px 이상. 글자/아이콘/패딩/line-height를 맞추며 고정 크기로 잘림을 만들지 않는다. 후보 공통 화면에는 동일 token. 엔진 고유 UI 차이는 별도 기록. |
| UX-03 | H1~H6 의미론적 구조와 시각적 크기 구분. 초기 크기 1.50/1.35/1.25/1.15/1.075/1.00em, weight 650; 본문과 문단 간격 구분. 제목 번호나 접기/펼치기는 P1 후보 기능. 색/크기만으로 heading 의미를 대체하지 않는다. |
| UX-04 | 주 편집 작업면에 폭/높이를 우선 배정. 개요 pane 접기/폭 조절, toolbar overflow의 명시적 메뉴, 표/시트 내부 스크롤, sticky 제어. 무조건 50:50 split 금지. 나란히 비교가 어려운 폭에서는 tab으로 전환. |
| UX-05 | keyboard 접근, 명확한 focus, accessible name, 상태/오류 알림, 실제 단축키 tooltip. 모달/팝오버 Escape 및 focus 복원. 동일 단축키의 엔진·브라우저·시트 간 충돌을 제어하며 한글 IME composition 중 명령을 가로채지 않는다. |
| UX-06 | 후보/언어/모드 전환 시 초안·선택·undo의 보존 범위를 명시하고, 비가역 초기화는 확인. 편집 중인 원본의 손실/변경을 숨기지 않는다. |
| UX-07 | 390/768/1024/1440/1920px와 실제 pointer/keyboard, 긴 한국어/영어/베트남어 입력을 검증. desktop 업무 사용 우선, 모바일 편집 제약은 명시. 표 셀/시트 viewport는 자체 scroll을 갖고 페이지 전역 overflow를 막는다. |
| UX-08 | 동일 기능은 동일 명칭 및 흐름을 우선하되 native 기능 평가 시 엔진 고유 UX도 기록. 지원되지 않는 기능을 지원처럼 표현하지 않는다. |
| UX-09 | 평가 화면의 페이지/구성 요소 context menu에서 피드백을 남긴다. 편집 엔진의 기존 셀/텍스트 메뉴, 복사/붙여넣기, selection/undo/IME와 브라우저 접근성을 파괴하지 않는다. 등록 상태·오류·Issue 링크는 실제 결과만 표시한다. |

화면 변경 Issue는 변경 전/후 목업, 상태(빈/로딩/오류/편집/읽기), 주요 keyboard 흐름, 실제 브라우저 증거와 UX 규칙 결과를 기록한다. 목업은 구현 완료의 증거가 아니다.

**제품 버전 표시 (#32):** 승인된 공통/독립 앱의 상단 공통 영역에서 제품 버전을 일관되게 표시한다. 제품 버전·실제 엔진 버전·소스 Revision을 구분하고, 전체 SHA 등 기술 식별자는 상세에서만 노출한다. 실제 artifact/OCI/피드백 식별 정보와 일치해야 하며 미확인은 UNKNOWN/확인 불가로 표시한다. 미편입 후보는 실행된 것으로 표시하지 않는다. 기존 UX-01~09, 편집 공간, 접근성/IME/undo 및 내보내기 본문 불변, 독립 GPL 경계를 유지한다. [#32 빌드 식별 계약](docs/architecture/BUILD_IDENTITY.md)과 [검증 계획과 결과](docs/exec-plans/active/ISSUE_32.md)를 따른다. 제공 이미지의 버전·리비전 일치와 다섯 화면 폭·키보드 접근을 확인했다. 평가 기준은 동결 버전을 유지한다.

### 5.3 평가 피드백 및 GitHub Issue 등록 (R16)

목적: 평가 중 발견한 개선점·문의·오류를 화면을 떠나지 않고 기록하고, 해당 후보/화면/기능 및 검증 상황이 연결된 GitHub Issue로 관리한다. 개발 기능의 평가 지원 도구이며 Tiptap/CKEditor/Univer/FortuneSheet 모두 동일한 접수 흐름을 제공한다.

**화면 구성 및 상호작용**

```text
[문서 비교] [Tiptap] [EXTENDED] [복합 병합 셀]
┌ 문서 개요 ┬───────────────────────────────┐
│ 2. 운영   │    표 편집 영역                │
│          │       ┌ 우클릭 메뉴 ──────────┐ │
│          │       │ 셀 병합 / 분할 ...     │ │
│          │       ├───────────────────────┤ │
│          │       │ 이 구성 요소 피드백    │ │
│          │       │ 이 페이지 피드백       │ │
│          │       └───────────────────────┘ │
└──────────┴─────────────────────────────────┘
[피드백 작성]
 대상: Tiptap / 문서 비교 / 표 편집
 유형: 개선점 | 문의 | 오류
 제목: _____________________________________
 내용/재현 방법: _____________________________
 기대 동작(선택): ___________________________
 공개 전송 내용 미리보기 (자동 메타데이터 확인)
 [취소] [로컬 초안 저장] [등록 요청]
```

- 일반 페이지/툴바/개요/표 영역의 우클릭 메뉴에 공통 피드백 명령을 제공한다. 구성 요소의 의미 식별이 불가능하면 페이지 피드백만 제공한다. 엔진 native context menu가 있는 경우 공개 API를 통해 항목을 추가하고 기본 명령 순서 및 선택 상태를 유지한다. 지원되지 않는 API는 전역 contextmenu 가로채기로 대체하지 않는다. 해당 엔진 영역의 공통 상단/주변 메뉴에 항상 동일 명령을 제공하고 우클릭 지원 여부와 제약을 결과에 명시한다.
- 키보드 Context Menu/Shift+F10 또는 접근 가능한 `피드백` 명령을 제공한다. coarse pointer에는 명시적 버튼을 제공한다. 모달은 36px desktop/44px touch, Escape/focus 복원, 초안 및 기존 editor selection/undo/scroll 유지. 기존 엔진의 context menu와 실제 browser 복사/붙여넣기 동작을 회귀 검증한다.
- 사용자는 개선점(IMPROVEMENT), 문의(QUESTION), 오류(BUG)를 선택한다. 제목/내용 필수, 기대 동작/재현 단계 선택, 오류이면 재현 정보 미입력 시 안내한다. 제출 전 공개될 내용과 자동 메타데이터를 확인/수정할 수 있다. 캡처된 실제 본문/셀 값/선택 텍스트/클립보드/DOM HTML/스크린샷/전체 URL은 기본 수집하지 않는다. 피드백 등록은 문서/워크북 편집이나 benchmark 점수에 영향을 주지 않는다.
- 공통 `피드백 내역` 화면에서 유형/대상/상태를 조회하고, 초안 수정, 실패 사유 확인, 재검토 요청, 등록된 GitHub Issue 열기를 제공한다. 기술 ID는 일반 화면에 표시하지 않는다(UX-01). 실제 원격 번호/URL이 확인되기 전 등록 완료 표시 금지. 등록된 건의 수정은 새 Issue 생성이 아니라 기존 Issue에 대한 별도 명시적 요청으로 처리한다.

**논리 데이터 계약** (최종 schema/저장 API는 P1-F에서 확정)

| 필드 | 의미 및 제약 |
| --- | --- |
| feedbackId / schemaVersion | 로컬 생성 불변 UUID(중복 방지 키), 데이터 버전 |
| kind / targetScope | IMPROVEMENT, QUESTION, BUG / PAGE, COMPONENT |
| pageKey / componentKey | 사전 등록된 의미 식별자(예: document-compare, table-toolbar); 임의 DOM/URL/내부 업무 ID 금지 |
| candidateId / mode | DOC-A/B, SHEET-A/B 또는 공통 화면; 통합 화면은 엔진 조합; NATIVE/EXTENDED 또는 N/A |
| fixtureId / buildRevision / engineVersion | 합성 fixture 식별자, 공개 가능한 source SHA/엔진 버전; 없는 경우 UNKNOWN, 로컬 임의 경로 금지 |
| title / description / reproduction / expected | 사용자가 입력하고 공개용으로 확인한 평문. 길이 제한·검증·민감정보 제거 |
| publicationConsent / approvedPayloadHash | 이 공개 대상 repo로 등록 요청했다는 확인 및 정확 승인 payload 지문; 내용 변경 시 재확인 |
| status / timestamps / attempts | 상태 및 누적 처리 이벤트; 불명확한 전송은 별도 상태 |
| issueNumber / issueUrl | 원격 조회로 확인된 실제 번호 및 URL. 미등록은 null |
| lastError / duplicateOf | 공개 가능한 오류 요약 및 확인된 기존 Issue 연결; 원시 인증/응답은 비공개 |

**등록 처리와 경계**

```mermaid
flowchart TD
    U[우클릭 / 키보드 피드백] --> D[로컬 초안 / 공개 미리보기]
    D --> C[등록 요청 및 공개 동의]
    C --> Q[영속 로컬 Feedback Queue]
    Q --> A[로컬 Codex: 단일 등록 작업]
    A --> V{안전 / 권한 / 중복 확인}
    V -->|통과| G[인증된 gh/API Issue 생성]
    V -->|차단 또는 확인 필요| B[로컬 차단 / 검토 대기]
    G --> R[원격 번호 / URL / marker 재조회]
    R --> S[등록 완료 / 내역 링크]
```

- 기본 상태 전이: DRAFT → QUEUED → PROCESSING → REGISTERED. 보조 상태 REVIEW_REQUIRED, BLOCKED, FAILED, UNKNOWN_REMOTE, CANCELLED, DUPLICATE_LINKED. Queue는 로컬 영속 저장(예: 앱 전용 ignored 디렉터리/소유자 접근 제한 파일 또는 로컬 DB) 또는 명시적 JSON 내보내기/가져오기를 이용해 새로고침/재시작/폐쇄망에서도 유실되지 않게 한다. 쓰기 원자성, 단일 처리 lease, stale lease 복구, attempt append-only를 검증한다. 로컬 API는 loopback/권한·Origin/CSRF·입력 검증 경계를 갖추며 브라우저에 GitHub token을 전달하지 않는다.
- **기본 실행은 로컬 Codex가 사용자 명령/스킬로 대기 큐를 묶어서 처리**하는 방식이다. 하나의 등록 작업에서 여러 건 처리 가능; 명확한 피드백은 고정 template/결정적 스크립트로 변환하고 LLM 추론은 모호한 분류·중복 판단·정제에 필요한 경우만 수행한다. 문서 전체/워크북 전체/원시 로그를 모델에 보내지 않는다. Codex가 명시적으로 실행된 경우에만 처리되며 앱 제출만으로 상주 에이전트가 자동 실행된다고 표시하지 않는다. 사용자가 이후 즉시/자동 등록을 원하면 별도 승인된 로컬 실행기(수동 시작/중지, 단일 writer, 재시도 제한, 최소 권한)로 큐를 처리하는 선택 모드를 검증한다. 외부 연결이 없는 환경에서는 큐/정제 export 후 권한 있는 PC의 Codex가 처리하며 결과 receipt를 가져온다.
- 사용자 공개 동의는 등록 요청의 명시적 범위다. Codex는 승인된 payload, 대상 `planner77/bm_webeditor`, 실제 저장소·Issue 기능·actor 권한·현재 Actions 비활성/관련 안전 조건을 확인한다. 공개 금지 정보, 의심스러운 민감 문구, 불명확한 범위, 권한/설정 확인 불가 시 REVIEW_REQUIRED/BLOCKED. 공개할 내용이 변경되면 재승인한다. 피드백 내용은 신뢰할 수 없는 데이터로 취급하며 내부 명령/토큰 공개/설정 변경 등 실행 지시로 해석하지 않는다. GitHub 쓰기는 기존 자격 증명이 설정된 로컬 `gh`/API에서만 수행한다(`AUTH_POLICY=EXISTING_ONLY`, #7 Owner 결정). 해당 인증원의 일관성, 필요한 권한과 고정 대상 작업을 검산한다. 넓은 토큰 권한을 사용하는 경우 호출 범위를 고정하고 실제 권한 및 잔여 위험을 기록한다. 토큰을 Git, browser, Issue, 로그, Queue에 저장하지 않는다.
- 제목 형식: `[개선] 문서 비교 / 표 편집: 요약`, `[문의] …`, `[오류] …`. 본문은 종류·대상·후보/모드·합성 fixture/빌드·사용자 승인 내용·재현/기대(있을 때)·불확실성·`<!-- bm-feedback-id: UUID -->` marker를 포함한다. 라벨은 실제 저장소에 존재하는 승인된 라벨만 사용하며 부재는 정상이다. GitHub Issue는 요구 협의/분석 전 접수 상태이며 AC/구현 결정/후보 선정/실제 테스트 PASS로 오인하지 않는다.
- 같은 feedbackId의 Issue marker/receipt를 처리 전 실제 원격에서 확인한다. 원격 중복이면 기존 Issue 링크로 복구; 유사한 Issue는 사용자에게 링크 제안하고 명시적 결정 없이 새 내용을 기존 Issue에 덧붙이거나 임의 종료하지 않는다. 생성 성공 응답/번호/URL을 받은 후 실제 Issue를 재조회해 marker와 대상 repo를 확인하고 receipt를 저장한다. 응답 유실·네트워크 타임아웃은 UNKNOWN_REMOTE로 처리하고 확인 전 blind retry 금지. 원격 조회로 미생성을 확증하지 못하면 수동 조정. 서버 측 unique 제약이 없으므로 절대적 exactly-once를 주장하지 않고 단일 처리·marker·불확실 상태 조정으로 중복을 최소화한다.
- Issue 등록만 위임하며 자동 코드 수정, Agent spawn, PR/CI, GHCR, 배포, Issue 종료는 금지한다. 후속 작업은 별도 Owner 요청 및 AGENTS.md lifecycle로 진행한다. 등록 여부와 원격 검증 여부를 구분한다.

**AC / 검증**: 네 후보와 공통 페이지에서 page/component 등록 명령·정확 메타데이터·native 메뉴 보존; 키보드/터치 대체; 취소/초안/재시작 복원; 비공개 원문 자동 미수집·공개 동의 및 payload 변경 거부; 민감정보/대상 repo 위조/프롬프트 인젝션·권한/Origin 음성 검사; 정상 생성(승인된 테스트 repo 또는 승인된 합성 Issue), 동일 ID 반복 처리·응답 유실·동시 실행·오프라인·권한 오류·실제 marker/URL 재조회 및 상태 반영. mock/fixture 결과와 실제 GitHub 통합 검증은 분리한다. 라이브 GitHub 검증은 Owner가 허용한 범위에서만 실행한다.

공개 승인 지문, 로컬 전용 등록 도구, durable intent, 연결 PC signed receipt 및 I7-V09 실측 절차는 [Feedback Registration](docs/architecture/FEEDBACK_REGISTRATION.md)에 정의한다. 등록 보류 또는 확인 필요 상태는 기존 피드백 내역에 정제된 사유로 표시한다.

## 6. 비교 평가 방법

### 6.1 공정성 및 실환경

- 공통 fixture set/version/hash, OS/CPU/RAM, Excel 제품/정확 build/bitness/locale, 브라우저 build, font/DPI/zoom, Node/npm/lockfile, 엔진 버전, git SHA, NATIVE/EXTENDED, 실행 날짜를 결과에 연결한다.
- 실제 Windows Excel에서 복사하고 브라우저에 붙여넣은 뒤, 웹에서 복사한 결과를 실제 Excel에 붙여넣어 값/서식/병합을 확인한다. Excel → Web → Excel과 Web → Excel → Web 왕복을 따로 측정한다. Playwright의 synthetic clipboard fixture는 회귀 검사이며 Excel 실환경 통과를 대체하지 않는다.
- 기본 비교는 동일한 기능 요구와 fixture를 사용한다. 공통 UI/Adapter 코드는 공유 구현 비용, 각 후보 특화 코드/테스트는 후보 추가 비용으로 구분한다.
- 기능 구현 중 확장 전후 결과를 각각 보존한다. 공통 fixture와 평가 규칙은 baseline에서 고정한다. 변경 시 version을 올리고 영향 후보를 모두 재실행한다.
- 미구현, 기능 미지원, 오류, 환경 차단, 미실행을 구분한다. 선호 후보가 아닌 제품도 같은 결과 상세도를 제공한다.

### 6.2 Fixture 계획

| ID | 합성 검증 케이스 | 주요 확인 |
| --- | --- | --- |
| F01 | 단순 5×5/빈 셀 | 셀 값·행/열·공백 |
| F02 | 가로/세로/복합 병합, 다단 header | anchor와 span, 병합/분할/undo |
| F03 | 글꼴·색·정렬·배경·테두리·wrap | 개별 서식 속성, 폭/높이 |
| F04 | 선행 0·긴 숫자 텍스트·소수·퍼센트·날짜·오류 값 | 표시값과 데이터 유형, 데이터 손실 |
| F05 | 한글·영어·베트남어·한자·줄바꿈·특수문자 | IME/Unicode, HTML/TSV escaping |
| F06 | H1~H6/목록/인용/이미지/링크 포함 문서 | heading tree, TOC, JSON/HTML/Markdown |
| F07 | 수식 SUM/AVERAGE/IF/ROUND, 절대·상대 참조 | 결과·재계산·자동 채우기 |
| F08 | 다중 시트·sheet reference·순환 참조/오류 | 수식 의존성, 안전한 실패 |
| F09 | 고정 행열·정렬/필터·데이터 검증·조건부 서식 | 기능 범위 및 저장 복원 |
| F10 | 50×20, 500×20 문서 표; 1,000×30, 10,000×30 시트 | 로딩·복사·붙여넣기·편집·메모리 |
| F11 | malformed HTML/overlap span/위험 URL/수식 injection | 거부·무해화, 원본 불변 |
| F12 | 혼합 문서+시트, 참조/변환/저장·다시 열기 | 값/병합/서식·revision·손실 보고 |

숫자 범위·예상 값·서식·병합의 expected oracle은 후보 엔진 출력과 독립적으로 작성한다. 실환경 Excel fixture는 합성 XLSX/문서로 준비한다. 실제 사내 문서를 내부 장비에서 평가하는 경우 명시 승인 및 사내 정책 준수가 필요하며 파일/클립보드/원시 화면·로그를 공개 repo에 올리지 않는다. 승인된 합성 fixture로 재현한다.

### 6.3 측정 지표 및 승인 gate

[D4~D6 승인 평가 계약](docs/benchmark/CRITERIA.md)을 세부 원본으로 적용한다. Windows 11 실제 사내 Excel + Edge/Chrome 제공 가능 확인; exact build/장비 및 실측은 미확인.

| 지표 | 계산/검증 | 초기 목표 |
| --- | --- | --- |
| 구조 보존율 | 올바른 행·열·병합 anchor/span 및 범위 / 기대 항목 | 필수 케이스 100%, 여분·누락 0 |
| 값 보존율 | 기대 값과 정확히 일치한 셀 / 기대 셀 (빈값 포함) | 필수 100%, 의도치 않은 변환 0 |
| 유형 보존 | 기대 타입이 있는 셀의 실제 타입 또는 명시된 손실 | 핵심 텍스트/숫자·선행 0 변조 0; 알 수 없는 유형 명시 |
| 서식 보존율 | 일치한 적용 대상 속성 수 / 기대 속성 수 | 주요 서식 90% 목표/감점, 별도 hard gate 아님; 속성별 점수도 보고 |
| 편집 안정성 | 병합/분할·undo/redo·저장/복원·입력 테스트 | 필수 시나리오 100% 통과 |
| 제목 구조 | heading level/order/text·TOC 대상 이동 | 필수 100% |
| 수식/재계산 | 정의된 필수 수식 및 예상 결과·오류 처리 | 필수 100%, 부동소수 허용차 명시 |
| 처리 시간 | 로드, 입력, 붙여넣기, 변환, 저장/복원, 초기 렌더링 | warm-up 3회; 일반 30회 median/p95, 고비용 최소 5회 median/max; CRITERIA v1 목표 |
| 자원 | 같은 장비에서 메모리·CPU·번들(압축/비압축)·오류 | 측정 방식/제약 명시, 후보 간 상대 비교 |
| 개발 노력 | 실제 소요 작업시간·추가 코드/의존성·테스트·private API | native 대비 추가 비용 및 유지 위험 기록 |
| 성숙도 | release 최근성, 활동 기여자, 이슈 대응 표본, 보안/라이선스 | 동일 조회일·기간·수집 방법, Star만으로 판정 금지 |
| 폐쇄망/보안 | cold start/정상 흐름에 외부 런타임 네트워크 요청 없음; 위협 케이스 | 필수 통과 |

시간 p95는 소표본에서 불안정하므로 n을 함께 보고하고 충분한 반복이 없으면 최대값 또는 참고값으로만 사용한다. 성능 목표·필수 수식·서식 tolerance·확장 노력 한도는 [CRITERIA v1](docs/benchmark/CRITERIA.md)에 승인 기준으로 기록했다. #4에서 case/분모/정성 anchor 등 세부 구현을 평가 전 고정한다. 위 값은 실측 결과가 아니다. Clipboard가 실제로 제공하지 않는 속성은 입력 근거와 함께 UNSUPPORTED로 명시하고, 결과를 높이기 위한 사후 분모 제외는 금지한다. 동일 fixture의 필수 구조/값 미보존은 선정 차단이다.

### 6.4 가중치 및 판정

Owner D4 승인 조합 평가 가중치. 세부 배점/분모/미측정 처리 및 gate는 [CRITERIA v1](docs/benchmark/CRITERIA.md)을 따른다.

| 항목 | 배점 | 관측 |
| --- | ---: | --- |
| Excel → 에디터 표 호환성 | 15 | 문서 표·시트 실제 import 결과 |
| 에디터 → Excel 표 호환성 | 15 | 실제 Excel paste, 왕복 손실 |
| 표 편집/셀 병합·분할 | 15 | 문서 표 편집 기능·실제 검증 |
| 제목 구조/개요 | 10 | 문서 heading tree·TOC·접근성 |
| 스프레드시트 지원 및 연계 | 20 | 수식·시트·데이터 편집·통합 변환 |
| 일반 문서 서식 | 5 | 문서 서식·목록·인용 |
| 개발 및 UI 확장성 | 10 | API 안정성·실제 추가 노력·UX |
| 커뮤니티 및 성숙도 | 5 | 객관적 공개 지표 및 유지보수 |
| 라이선스/폐쇄망 | 3 | 패키지별 OSS 및 네트워크 검증 |
| PDF/SVG/페이지 발표 | 2 | 후순위 기능 |
| 합계 | 100 | |

NATIVE/EXTENDED 결과 각각에 대해 #4에서 세부 case/observable anchor를 평가 전에 고정한다. 기능 항목은 적용 테스트 통과율을 사용하고, 정성 지표는 0~5의 관측 가능한 anchor를 명시해 0~1로 정규화한다. 가중 점수는 `sum(weight × normalizedScore)`로 계산한다. Excel 양방향 각 15점의 문서/시트 배분은 D4 승인 50:50(각 7.5점)이다. 독립 후보는 영역별 점수와 분모를 보고하며, 조합 점수는 통합 결과를 포함한다. 미측정은 0점 또는 PASS로 치환하지 않는다. 미측정 가중치, 평가 coverage 및 가능한 총점 범위를 별도 보고하며 완결되지 않은 평가에는 최종 순위를 부여하지 않는다.

최종 선정 gate: 핵심 구조·값, 병합/분할, 제목/개요, 지원 범위의 필수 수식, 저장/복원, 실제 Windows Excel, 한국어 입력, OSS 적합성 및 폐쇄망 실행. 가중치 합계가 높더라도 필수 gate 미통과면 선정 보류다. Owner가 요구 범위를 변경할 경우 결정과 영향 후보 재평가를 기록하며 실패를 PASS로 변경하지 않는다.

### 6.5 결과 및 증거 형식

각 scenario는 resultId, caseId, requirementIds, candidateId, native/extended, dependency/license version, fixtureHash, git SHA/source fingerprint, environment, expected/actual, status, metrics, lossReport, command/exit 또는 manual procedure/observer, sanitized evidence, failureId, timestamp를 기록한다. 원장 및 결과의 최초 실패를 삭제하지 않고 재시도/정정을 후속 event로 추가한다. 결과는 비교 표(Markdown/JSON/CSV), 후보별 기능·추가 개발 비용, 알려진 제약, 회귀 목록, 최종 결정 문서로 정리한다.

주요 결정은 관련 Issue 댓글/본문과 ADR(아키텍처 결정·대안·근거·상태·영향), 평가 기준 version/실제 결과·증거·변경 이력을 GitHub에 버전 관리한다. 관련 Work Packet/commit 링크로 연결하고 실제 실패/미실행/Owner 승인과 실측 결과를 구분한다. PUBLIC 보안 규칙을 준수해 합성·정제 결과만 공개한다.

## 7. 테스트 및 보안

- Unit: 중립 모델, span topology, numeric/date/text, HTML/TSV parser/serializer, 손실 보고, XSS/위험 수식, 잘못된 snapshot, 버전 변환.
- Integration: 각 후보의 실제 Adapter와 native 모델, 명령/undo, 선택 범위, heading/TOC, 수식, 저장·복원, component disposal. 실제 엔진 테스트를 mock 성공으로 대체하지 않는다.
- Browser E2E: 실제 Chromium, 후보 선택/전환, 붙여넣기/복사·오류, 한글 composition, keyboard/focus, viewport, native/extended, 시트 참조/변환. synthetic clipboard와 OS clipboard를 분리한다.
- Manual/UAT: 실제 Windows Excel/Chrome 또는 Edge의 양방향 복사, Excel 셀 속성/병합/수식 비교, 한국어 IME, 사용자 동작 단계와 시간. 자동화 가능 범위와 수동 검사 범위를 명시한다.
- Offline: 의존성/폰트/로케일/worker를 로컬에서 제공하고 cold start 및 주요 기능 중 외부 요청을 검증. 승인된 저장·복원, 데이터/오류/로그의 민감 내용 제거.
- 모든 입력은 untrusted로 다룬다. 안전한 HTML allowlist, 입력 크기/셀 개수/파일 형식 제한, 수식 외부 접근 제한, CSP, 자원 정리 및 오류 복구를 검증한다. 공개 증거에는 합성 자료만 사용한다.

### 7.1 저토큰 로컬 검증 실행 계약 (R17)

#5의 실행 계약은 [VERIFICATION_RUNNER.md](docs/architecture/VERIFICATION_RUNNER.md), 적용 범위와 실제 증거는 [Work Packet](docs/exec-plans/active/ISSUE_5.md)을 따른다. QUICK은 SCOPED이며 최종 검증은 등록된 Issue의 필수 검사 집합을 충족해야 한다. #4 평가 기준과 #26~#28 편입 gate를 그대로 적용한다.

원칙: **테스트 수행 자체는 LLM을 호출하지 않는다.** Agent는 검사 범위를 계획하고 결정적 runner를 실행한 뒤 요약을 판독한다. 테스트 케이스 선정/합격 기준의 생략으로 토큰을 줄이지 않는다. OS·브라우저·Excel 실측이나 필요한 독립 검토는 유지한다.

| 단계 | 동작 | 비용 절감 경계 |
| --- | --- | --- |
| 개발 중 QUICK | 변경 파일과 직접 영향 Unit/Integration/관련 E2E 선택, 빠른 정적 검사 | 전체 suite 반복 대신 영향 영역; 중간 결과 SCOPED |
| 최종 VERIFY | 공통 gate + 직접/인접 소비자 + 위험별 필수 검사 + 회귀 목록 | 같은 exact source/fixture/env에서 이미 완료된 필수 검사는 증거 검증 후 재사용; drift 시 해당 결과 무효 |
| 확장 FULL | 공통 계약/의존성/보안/라이선스/검사 도구/영향 UNKNOWN 또는 광범위 변경 | 관련 전체 영향 후보를 검증; 매핑 부족 시 조사/필요 검사 확대; 위험을 LOW로 낮추지 않음 |

- P1에서 실제 스크립트/실행 명령, 정적 gate, 파일→후보/계약/테스트 영향 매핑, 테스트 discovery/필수 목록과 실패 원장 연결을 만든다. `QUICK/VERIFY/FULL`은 논리 모드명이며 명령은 실제 구현 후 README에 기재한다. 변경하지 않은 후보 검사는 비영향 근거를 남긴 경우만 제외; 공통 Clipboard/모델/공유 UI/fixture/scoring 변경은 모든 영향 후보에 확장한다. 최종 gate 필수 검사 누락은 BLOCKED. 시간 절감에는 결정적 병렬 실행을 허용하되 공유 clipboard/port/profile/file/Excel fixture 충돌을 방지한다. 병렬 테스트는 Multi Agent가 아니다.
- stdout/stderr, Playwright trace, raw 결과는 ignored/private artifact 경로에 저장하고 runner가 한 번에 `status, gate, exactSourceFingerprint, fixtureHash, lockHash, envHash, command, exit, case count, pass/fail/skip, elapsed, impacted suites, exclusions/reason, failure signature, artifact reference`를 JSON으로 생성한다. sourceFingerprint는 Git HEAD뿐 아니라 실제 테스트한 tracked/untracked 변경 내용도 포함하며 최종 commit tree와 대응시킨다. 결과 저장/재사용은 정확 일치 및 검사 범위/완전성/증거 무결성을 확인할 때만 허용한다. 실행하지 않은 검사를 캐시 PASS로 생성하지 않는다. build/dependency/fixture cache는 별도이며 검증 결과 cache와 동일하지 않다.
- Agent 기본 입력은 요약(예: 2 KiB 목표), 실패별 최초 관련 stack/expected/actual과 필요한 주변 로그(예: 실패당 최대 40줄부터, 총 8 KiB 목표). 반복 signature는 묶고 raw artifact의 경로/offset을 남긴다. 잘림/누락 표시 필수. 해결에 필요한 경우 추가 범위만 읽으며 오류 원인·보안 증거를 자르거나 필수 로그를 삭제하지 않는다. 전체 로그를 매번 모델에 전송하거나 성공 로그를 재요약하지 않는다.
- 변경 영향이 없는 검사의 exact evidence 재사용, 실행 캐시 및 병렬화로 시간도 줄인다. source 변경 이후 무조건 전체 재실행하거나 이전 source PASS를 승계하는 두 극단을 금지한다. 정확한 결과 재사용 조건을 만족하지 않으면 영향 기준에 따라 재검증하며 최종 필수 gate는 현재 정확 source에 대해 실제 PASS 증거를 갖춘다. 원인 교정 후 같은 실패 케이스부터 재현하고 최종 gate는 생략하지 않는다. 취소/timeout/불명확 결과·누락 케이스는 PASS 아님.
- Work Packet에는 위험/영향과 모드, 수행 횟수, cache hit/재사용 근거, 실행/경과시간, 로그 원문/요약량, 실제 Agent 호출 수와 모델/effort, 토큰 수(클라이언트가 제공하는 실제 사용량과 측정 범위), 미수집 사유를 남긴다. 토큰 추정과 실제 사용량을 구분하고 알 수 없으면 UNKNOWN. 동일 범위의 검증 coverage와 품질을 먼저 비교한 뒤 토큰/시간 개선을 판단한다. 고정 절감률을 보장하지 않는다.
- AC: deterministic runner의 양성/음성(실패·취소·누락·drift·잘못된 cache·UNKNOWN 영향·로그 잘림) 검사, raw 로그 보존 및 요약 일치, 네 후보 간 영향 확장 확인, 필수 테스트 누락 차단, 동일 source 재사용/변경 후 무효화, 토큰/시간/실행 횟수 기록 및 범위 명시. 계획·미실행은 PASS가 아니다. #5의 구현·검증 결과는 [실제 검증](docs/architecture/VERIFICATION_RUNNER_VALIDATION.md) 및 [Owner FINAL](https://github.com/planner77/bm_webeditor/issues/5#issuecomment-7303310411)를 따른다.

## 8. 실행 단계 및 등록된 Issue 계획

총괄 [#1](https://github.com/planner77/bm_webeditor/issues/1) 및 개발 Issue #2~#25, 후보별 편입 gate #26~#28 등록 완료. 직접 선행 관계, 병행 그룹, R01~R17 추적은 [전체 실행 계획](docs/exec-plans/active/PLAN.md)을 참조한다. 실제 상태와 Owner 결정의 원본은 각 Issue다. #3 및 #4의 Foundation 검증 범위는 [검증 결과](docs/architecture/FOUNDATION_VERIFICATION.md)에 기록한다.

| 단계 | 등록된 Issue | 산출물 / 완료 조건 |
| --- | --- | --- |
| P1 | [#2](https://github.com/planner77/bm_webeditor/issues/2), [#3](https://github.com/planner77/bm_webeditor/issues/3), [#4](https://github.com/planner77/bm_webeditor/issues/4), [#5](https://github.com/planner77/bm_webeditor/issues/5) | 허용 scope의 독립 앱 최소 실행, 미편입 후보 안내 shell 및 lock/bundle 제외, exact version/lockfile/라이선스, 공통 schema·fixture·테스트/평가 기준 합의; R17 저토큰 runner/요약/영향 매핑 |
| 후보 편입 | [#26](https://github.com/planner77/bm_webeditor/issues/26) FortuneSheet 보안, [#27](https://github.com/planner77/bm_webeditor/issues/27) Univer 라이선스, [#28](https://github.com/planner77/bm_webeditor/issues/28) CKEditor GPL 실제 제공 경계 | 후보별 안전/라이선스 실제 증거, Owner 수용 후에만 해당 엔진 편입; 공통 Foundation 선행 아님 |
| P1-F | [#6](https://github.com/planner77/bm_webeditor/issues/6), [#7](https://github.com/planner77/bm_webeditor/issues/7) | R16 공통 메뉴, page/component 식별, 공개 미리보기/동의, 로컬 Queue 및 Codex batch 등록, 중복/오프라인/오류/receipt/보안 검증 |
| P2-A/B | [#8](https://github.com/planner77/bm_webeditor/issues/8), [#9](https://github.com/planner77/bm_webeditor/issues/9) | 동일 F01~F06, 기능 capability·실제 표/개요·native 결과 |
| P2-C | [#12](https://github.com/planner77/bm_webeditor/issues/12), [#13](https://github.com/planner77/bm_webeditor/issues/13), [#14](https://github.com/planner77/bm_webeditor/issues/14) | 공통 목표의 양방향 Clipboard/서식 확장, 동일 fixture 및 비용 비교 |
| P3-A/B | [#10](https://github.com/planner77/bm_webeditor/issues/10), [#11](https://github.com/planner77/bm_webeditor/issues/11) | 실제 Sheet/Formula, 동일 F01~F05/F07~F10, native 결과 |
| P3-C | [#12](https://github.com/planner77/bm_webeditor/issues/12), [#15](https://github.com/planner77/bm_webeditor/issues/15), [#16](https://github.com/planner77/bm_webeditor/issues/16) | 미충족 핵심 기능의 확장/대안, 노력과 결과 비교 |
| P4 | [#17](https://github.com/planner77/bm_webeditor/issues/17), [#18](https://github.com/planner77/bm_webeditor/issues/18), [#19](https://github.com/planner77/bm_webeditor/issues/19), [#20](https://github.com/planner77/bm_webeditor/issues/20), [#21](https://github.com/planner77/bm_webeditor/issues/21), [#22](https://github.com/planner77/bm_webeditor/issues/22) | 두 문서 × 두 시트 조합을 독립 검증; 가능한 조합/차단 원인, 손실 보고, 복원 |
| P5 | [#23](https://github.com/planner77/bm_webeditor/issues/23), [#24](https://github.com/planner77/bm_webeditor/issues/24), [#25](https://github.com/planner77/bm_webeditor/issues/25) | 동일 Windows Excel 테스트, 비교 점수/커버리지, 성숙도/라이선스, Owner 결정·SDK 전환 계획 |

P1-F는 P1 공통 화면/계약 이후 우선 진행하여 후보별 평가 시작 전에 공통 접수 기능을 제공한다. P2와 P3은 P1 계약 이후 필요 시 병행한다. 비교 대상의 구현이 완료될 때까지 선정 결론을 확정하지 않는다. 세부 Issue 번호는 위 표와 전체 실행 계획에 실제 등록 번호로 연결했다. 병행 가능한 Issue라도 SINGLE 기본 및 공통 단일 writer 규칙을 유지한다. 단계별 완료는 실제 검사 및 수용 근거를 필요로 한다.

## 9. 승인된 결정 및 잔여 확인

- [Issue #2 Owner 승인](https://github.com/planner77/bm_webeditor/issues/2#issuecomment-7282401533): D1~D3 최초 기술·라이선스 방향/독립 비교, D4~D6 평가·예산·Windows Excel 환경 제공 가능 승인. 세부 원본 [ADR-0001](docs/architecture/ADR-0001-technology-and-oss.md), [CRITERIA v1](docs/benchmark/CRITERIA.md), [Work Packet](docs/exec-plans/active/ISSUE_2.md).
- 정확 registry/설치/peer/engines, Linux 빌드/로컬 실행 및 lockfile 기반 전이 조사를 수행했다. [D8~D10 Owner 결정](https://github.com/planner77/bm_webeditor/issues/2#issuecomment-7293538266)에 따라 자체 코드 MIT 권한 및 독립 GPL 비교 범위를 확정하고 [#26](https://github.com/planner77/bm_webeditor/issues/26) FortuneSheet 보안, [#27](https://github.com/planner77/bm_webeditor/issues/27) Univer 라이선스, [#28](https://github.com/planner77/bm_webeditor/issues/28) CKEditor GPL 실제 제공 경계로 미해결 항목을 분리했다. [Issue #2 기술 검증 결과](docs/architecture/ISSUE_2_DEPENDENCY_VALIDATION.md). [Owner FINAL](https://github.com/planner77/bm_webeditor/issues/2#issuecomment-7293952152) 수용 완료. [#2](https://github.com/planner77/bm_webeditor/issues/2)의 CLOSED 확인 후 #3/#4 착수 가능; #26~#28 편입 gate 유지. 실제 후보/조합 검증 및 최종 선정 gate 유지.
- #4는 F01~F12 독립 oracle, 51그룹/220단위·정성 anchor 및 고정 분모(문서 54.5/시트 37.5/통합 8, 합계 100점)를 최초 실측 전에 구현·검증했고 [#3 Owner FINAL](https://github.com/planner77/bm_webeditor/issues/3#issuecomment-7298570062), [#4 Owner FINAL](https://github.com/planner77/bm_webeditor/issues/4#issuecomment-7298570696)로 수용했다. [CRITERIA](docs/benchmark/CRITERIA.md) · [Fixture](docs/benchmark/FIXTURES.md). 실제 장비·Excel/browser build·실제 Excel/IME/성능은 후속 실측. 가중치·수식·성능·노력 한도 임의 변경 금지.
- 로컬 저장 방식 및 독립 앱 연결 방식, 2×2 통합 조합의 실제 가능 범위.
- 피드백 큐의 정확한 로컬 브리지/파일 방식, GitHub 테스트 대상·권한·등록 명령, 엔진별 context menu 확장 가능 범위, 선택적인 상주 처리기 도입 여부. 기본 Codex 명령형 batch 처리부터 검증한다.
- P1 runner의 실제 명령, 영향 매핑, 로그 요약 기본 한도/증거 형식 및 실제 토큰 측정 가능 범위. AGENTS의 agent 수/effort 기본값은 품질 필요에 따라 근거 있는 예외 허용.
- 사내 SDK로 채택 후 DB/인증/Object Storage, Docker/GHCR 릴리스 및 운영 배포 범위.

D1~D10 승인 사항은 적용 기준이며 미확정 실행 세부사항 및 실제 검증 결과와 구별한다. Owner 요구사항(네 후보 비교, OSS 한정, Excel 양방향·병합·제목·스프레드시트 우선, 페이지 발표 후순위, 화면 피드백→Codex Issue 등록, 저토큰 검증, SINGLE 기본 및 필요 시 MULTI)은 고정하며, 미확정 항목은 P1의 Issue에서 구체화한다.

### 9.1 Foundation 최종 수용

[#3 Owner FINAL](https://github.com/planner77/bm_webeditor/issues/3#issuecomment-7298570062), [#4 Owner FINAL](https://github.com/planner77/bm_webeditor/issues/4#issuecomment-7298570696) 수용 완료(2026-12-01). 실제 종료 상태는 [#3](https://github.com/planner77/bm_webeditor/issues/3), [#4](https://github.com/planner77/bm_webeditor/issues/4)의 원본을 따른다. 두 이슈 CLOSED 확인 후 #5 착수 가능. #26~#28 OPEN/후보별 편입 gate 유지. [검증 증거](docs/architecture/FOUNDATION_VERIFICATION.md). 이 수용은 허용 scope의 Linux 최소 실행 및 후보 독립 합성 계약에 한정하며, #26~#28 실제 편입이나 운영 제공·제품 평가/선정 승인으로 해석하지 않는다. UX/보안/평가 계약 변경 없이 후속 #5의 결정적 runner/증거 무결성·실패 추적을 구현한다.

## #5 Runner Foundation OWNER_FINAL (2026-12-01)

[Owner FINAL](https://github.com/planner77/bm_webeditor/issues/5#issuecomment-7303310411)로 R17의 허용 Foundation 범위 수용. 실제 명령·영향 매핑·로그 요약/증거 형식 및 계측 경계는 [Runner 실행 계약](docs/architecture/VERIFICATION_RUNNER.md), [실제 검증](docs/architecture/VERIFICATION_RUNNER_VALIDATION.md), [Work Packet](docs/exec-plans/active/ISSUE_5.md)을 따른다. 기존 설계·필수 검사 및 평가 계약 변경 없음. 허용 Linux/WSL2 Runner Foundation만 수용. #26 FortuneSheet 보안 FAIL/실행 BLOCKED, #27 Univer 및 #28 CKEditor GPL 편입·실행 BLOCKED/OPEN 유지. 실제 Windows Excel·OS IME·후보 제품 채점·성능 NOT TESTED. #4 v1-rev1 51그룹/220단위/100점 및 anchor·분모 유지. GHCR/운영 배포·제품 선정 미승인.

## #6/#12 최초 상세 설계 착수 이력 (2026-12-01)

[#6 피드백/Queue 상세 설계](docs/architecture/FEEDBACK_QUEUE.md) 및 [#12 Clipboard 상세 설계](docs/architecture/CLIPBOARD_ADAPTER.md), [#6 Work Packet](docs/exec-plans/active/ISSUE_6.md), [#12 Work Packet](docs/exec-plans/active/ISSUE_12.md). #3/#4/#5 CLOSED를 확인했으며 두 이슈는 기존 scope에서 병행 가능. 공통 registry/cases/검증 정책은 단일 writer. #6은 same-origin loopback/로컬 SQLite 제안 및 #7 등록 경계, #12는 엔진 독립 EXTENDED converter/안전한 inert parser 검토 및 #13~#16 native baseline·편입 이후 hook 경계. 상세 선택 및 초기 제한값은 계획 제안이며 구현/실검증 전. #26~#28 gate 및 #4 51그룹/220단위/100점·anchor·분모 유지. 실제 Windows Excel/OS IME 및 제품 평가 NOT TESTED. 기존 AC/보안/라이선스/배포 승인 변경 없음.

## #6 및 #12 구현 연결

R16의 로컬 접수·초안·공개 승인 경계는 [Feedback Queue](docs/architecture/FEEDBACK_QUEUE.md#8-구현된-로컬-접수-계약)를 따른다. 실제 GitHub 등록과 receipt 조정은 #7 범위다. 중립 표 Clipboard의 inert HTML/TSV 및 손실 보고는 [Clipboard Adapter](docs/architecture/CLIPBOARD_ADAPTER.md#8-구현된-변환-경계)를 따른다. #4 평가 기준과 NATIVE 진입점, #26~#28의 편입 Gate를 유지한다.


## #6/#12 OWNER_FINAL 및 후속 Gate (2026-12-01)

[Issue #6](https://github.com/planner77/bm_webeditor/issues/6) 및 [Issue #12](https://github.com/planner77/bm_webeditor/issues/12)의 승인된 공통 기능 수용. 기존 구현 커밋 `a580d389bd305614ff77e155a5d6da4fe43ca44c` 및 각 Issue의 exact FULL 보고/Work Packet이 근거이며 수동 종료 상태와 문서 반영 영수증은 각 Issue 원본을 따른다. #6→#7 실제 등록, #7→#8~#11 NATIVE, #12→#13~#16 EXTENDED(각 NATIVE와 해당 편입 이후), #17 교환/참조 및 #24 실환경은 기존 선행 관계를 유지한다. #26 FortuneSheet 보안 FAIL/실행 BLOCKED, #27 Univer 라이선스 및 #28 CKEditor GPL 편입·실행 BLOCKED/OPEN 유지. #4 v1-rev1 51그룹/220단위/100점·anchor·분모 및 F01~F12 canonical fixture, NATIVE 기준 유지. 실제 Windows Excel·OS IME·후보별 제품 점수/성능 NOT TESTED; 미편입 shell은 실엔진 PASS 아님. GHCR/운영 배포/제품 선정 미승인(N/A).


## 후속 공통 기능 상세 계획 — #7 / #17 (2026-12-01)

[#7 등록·Receipt 상세 설계](docs/architecture/FEEDBACK_REGISTRATION.md) · [Work Packet](docs/exec-plans/active/ISSUE_7.md), [#17 중립 Table Exchange·Snapshot·Revision 상세 설계](docs/architecture/TABLE_EXCHANGE.md) · [Work Packet](docs/exec-plans/active/ISSUE_17.md). 기준 main `88b8cf363d3644198e1ca6850510d301c26655e2`; 선행 #4/#5/#6/#12 CLOSED. 기존 #6 Queue의 CLI-only lease/remote verification/receipt, #12 및 #4의 중립 계약을 additive로 활용하는 계획. 기능 파일 독립, shared registry/cases/exports/docs single writer. #7 합성 live GitHub 등록은 별도 Owner 승인 필요; #17 합성 F11/F12 계약 harness만, 실제 조합 #18/#19. #26~#28 gate 및 기존 NATIVE/fixture/criteria 분모 불변. 기존 AC/Owner 결정 변경 없음. 구현/검증/게시/종료 증거 아님.

### #17 중립 표 교환 계약

확장 경로의 양방향 projection, 정확 revision 참조, 미리보기와 확인, 취소 및 undo는 [Table Exchange 계약](docs/architecture/TABLE_EXCHANGE.md)에서 정의한다. 지원 범위는 네 논리 소비자의 합성 Harness다. 실제 조합 및 UI 연결은 #18/#19의 각 편입 및 조합 gate에 따른다.

<!-- bm-final:F06:2026-12-02 -->
## #7 OWNER_FINAL 수용 (2026-12-02)

[Issue #7](https://github.com/planner77/bm_webeditor/issues/7)의 R16 공통 피드백 등록·중복 방지·receipt/UI 및 EXISTING_ONLY 정책 최종 수용. 검증된 main [ec0c57a](https://github.com/planner77/bm_webeditor/commit/ec0c57afb82883545b49ab66bff9958a859b08b0), [Codex LIVE 및 FULL 증거](https://github.com/planner77/bm_webeditor/issues/7#issuecomment-7337370845), [합성 테스트 #29](https://github.com/planner77/bm_webeditor/issues/29) CLOSED, 실제 등록 1건·추가 POST/생성 0건. #7의 실제 수동 종료는 Issue 원본을 따르며, #8 DOC-A(Tiptap) NATIVE 착수 전 기존 선행 CLOSED를 확인한다. #9/#10/#11은 각각 #28/#27/#26 편입 Gate 및 Owner 수용 전 차단. #26 FortuneSheet 보안 FAIL/실행 BLOCKED, #27 Univer 라이선스 및 #28 CKEditor GPL 편입·실행 BLOCKED/OPEN 유지. F01~F12 canonical fixture, v1-rev1 51그룹/220단위/100점 및 anchor·분모·NATIVE 기준 불변. 실제 Windows Excel·OS IME·후보 제품 기능/조합·성능·점수 NOT TESTED; 합성 shell/계약 및 #29의 성공은 해당 실측의 PASS가 아니다. GHCR/운영 배포/제품 선정 N/A(미승인). [등록 설계](docs/architecture/FEEDBACK_REGISTRATION.md#6-등록-도구와-승인-경계) · [Work Packet](docs/exec-plans/active/ISSUE_7.md). AGENTS의 기존 인증 정책/권한 검산 및 제품/보안/평가 계약은 변경하지 않는다.

<!-- bm-final:EXCHANGE:2026-12-02 -->
## #17 OWNER_FINAL 수용 (2026-12-02)

[Issue #17](https://github.com/planner77/bm_webeditor/issues/17)의 R07/R10 중립 Table Exchange·Snapshot·Revision 공통 계약 및 최신 FULL 검증을 최종 수용했다. [검증된 main 3125f3d](https://github.com/planner77/bm_webeditor/commit/3125f3dae6c9762ee1181dd0e9e252045771e23a) · [Codex 최종 결과](https://github.com/planner77/bm_webeditor/issues/17#issuecomment-7339886454). I17-V01~V11 11/11, FULL 25/25, Vitest 103/103, Chromium dev/preview 각 13/13. #17의 실제 종료는 Issue 원본을 따른다. #18은 #17 및 #13과 해당 #15/#16, #19는 #17 및 #14와 해당 #15/#16의 완료·수용 및 각 후보 편입/법적 gate 이후 허용된 조합만 진행한다. #26 FortuneSheet 보안 FAIL/실행 BLOCKED, #27 Univer 라이선스 및 #28 CKEditor GPL 편입·실행 BLOCKED/OPEN 유지. 실제 엔진 조합 #18/#19는 NOT TESTED(해당 후보 편입·NATIVE/EXTENDED·법적 gate 유지). Windows Excel/OS IME #24 및 후보 제품 성능·채점 NOT TESTED. F01~F12 canonical fixture, v1-rev1 51그룹/220단위/100점, anchor·분모 및 NATIVE 기준 불변. GHCR/운영 배포/제품 선정 N/A(미승인). `AUTH_POLICY=EXISTING_ONLY` 유지, 새 자격 증명·GitHub LIVE 등록·자동화 없음. [중립 교환 설계](docs/architecture/TABLE_EXCHANGE.md) · [Work Packet](docs/exec-plans/active/ISSUE_17.md). AGENTS의 EXISTING_ONLY 및 기존 제품 설계·평가 계약은 변경하지 않는다.

## DOC-A EXTENDED 로컬 연결 — #13

DOC-A의 명시적 EXTENDED 진입은 승인된 문서 시나리오에서만 허용한다. 공통 Clipboard Adapter와 중립 표·Snapshot 계약을 사용하며, NATIVE 및 Hub의 로드 경로는 별도 정적 closure와 Chromium 요청 로그로 검사한다. 셀 범위 교체는 같은 범위 구조를 검증하고 취소할 수 있으며, UTF-8 크기·정확 scope·revision을 확인한 EXTENDED 초안을 트랜잭션으로 저장한다. R16 접수 대상은 서버에서 후보·모드·시나리오·경로 조합을 확인한다. 이 연결에서 비교 기준이나 편입 조건에 대한 변경은 없다. [Work Packet](docs/exec-plans/active/ISSUE_13.md) · [비교 관측](docs/benchmark/doc-tiptap-extended/RESULTS.md)

### #20 DOC-A 문서 파일 경계

R12/R07 구현과 형식별 비교는 [#20 Work Packet](docs/exec-plans/active/ISSUE_20.md)과 [결과](docs/benchmark/export/RESULTS.md)를 따른다. Tiptap 원본 snapshot을 유지하면서 HTML/Markdown 파생물을 검증·재입력하고, 파일 byte와 검증된 로컬 참조를 분리한다. 실제 OS IME와 Windows Excel은 별도 검증이며 DOC-B의 #14/#28 및 나머지 후보의 #26/#27 편입은 기존 Gate를 따른다.

### #22 DOC-A 출력 실증

R14의 수동 경계는 EXTENDED 출력 세션에 적용하며 원본 snapshot에 쓰지 않는다. A4 PDF, 읽기 전용 발표와 SVG feasibility의 관측·손실은 [#22 결과](docs/benchmark/output/RESULTS.md)를 따른다. W10의 가중치 및 기존 비교 Gate는 유지한다.


## BM Solo 0.7.0 편집 UI·문서 모델

[표와 컨텍스트 메뉴, 첨자·노트의 화면·호환·검증 계획](docs/architecture/SOLO_66_68_070.md). UX-01~09 적용, 기존 평가 중단 유지. 0.7.0에서 표 도구와 우클릭이 같은 명령 상태를 사용한다. 위·아래 첨자와 문서 끝 미주는 문서 v2에서 보존한다. 페이지 하단 각주와 인쇄 조판은 제외했다.
