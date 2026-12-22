# BM Web Editor

> **BM Solo 0.7.0** · [로컬 운영 전환 완료](docs/exec-plans/active/ISSUE_66.md#070-운영-전환) · [표 도구와 편집 명령](solo/README.md#070-서식-편집-명령) · [첨자와 미주](solo/README.md#첨자와-미주) · [검증·게시·운영 상태](docs/exec-plans/active/ISSUE_66.md#070-통합-결과). 문서 v2를 기록한 DB는 0.6.0으로 직접 되돌릴 수 없다.

> [정식 0.7.0](https://github.com/planner77/bm_webeditor/releases/tag/v0.7.0) · [비공개 GHCR](https://github.com/users/planner77/packages/container/bm_webeditor-solo/1817282970) · linux/amd64 · `sha-7ab7ad6bde74a6fafd09c59988f1a80a37c75be3` · `ghcr.io/planner77/bm_webeditor-solo@sha256:551764618e1f6de5a82529c0e39c6b6153b806a289812859bc4264e279b4ae31` · [설치와 반입](solo/OPERATIONS.md#070-신규-설치와-폐쇄망-반입)

> [정식 0.6.0](https://github.com/planner77/bm_webeditor/releases/tag/v0.6.0) · [비공개 GHCR](https://github.com/users/planner77/packages/container/bm_webeditor-solo/1816581018) · linux/amd64 · `sha-6c7f7fe6a76db2e8cbcdc0bb8fa4dad07b29f288` · `ghcr.io/planner77/bm_webeditor-solo@sha256:e4c89bb10ae4387c62e8df6869d741a3d551ba5d4aa469ee987e80737d1f2cdb` · [설치와 반입](solo/OPERATIONS.md#060-신규-설치와-폐쇄망-반입) · [인수와 운영 전환](docs/exec-plans/active/ISSUE_64.md#060-검증과-운영-전환)

> **BM Solo 0.6.0** · [문서 트리와 경계선](docs/exec-plans/active/ISSUE_64.md), [간결한 제목과 서식 메뉴](docs/exec-plans/active/ISSUE_66.md), [개인 이미지와 캡션](docs/exec-plans/active/ISSUE_67.md). [사용법](solo/README.md#문서와-이미지-관리하기)과 [이미지 포함 백업](solo/OPERATIONS.md#동일-세대-백업복원롤백)을 참고한다.

> **기존 BM Solo 0.5.0** · [P0 설계](docs/architecture/SOLO_61_65_P0.md) 및 [검증·게시 기록](docs/exec-plans/active/ISSUE_61.md). [Compose 설치](solo/OPERATIONS.md#050-신규-설치와-폐쇄망-반입), [새 서식 문서와 명시적 Markdown, 표 아래 문단, 편집 폭 및 전체 화면](solo/README.md)을 지원한다. 기존 문서의 원본과 저장 계약은 유지한다. 비교 평가는 별도 Owner 요청까지 중단하며 #24 및 #26~28 Gate를 유지한다.

> [BM Solo AI #50~58 · 구현과 검증](docs/exec-plans/active/ISSUE_50.md) · [P0 검증](docs/architecture/SOLO_50_AI_VALIDATION.md). 통합 소스는 #51~54의 모델 선택·문맥·입력 예산과 [#55~58의 편집 제안·버전별 근거·관련 문서 검색](solo/README.md#편집-제안과-근거-확인), [호스트 서비스 및 MCP](solo/hosts/README.md#서버-내부-mcp-어댑터)를 지원한다. [사용법](solo/README.md#040에서-ai-제안-받기)과 [운영자 설정](solo/OPERATIONS.md#040-모델-연결)을 확인한다. [AI 통합판의 최초 전환 결과](docs/exec-plans/active/ISSUE_50.md#owner-수용과-로컬-전환)도 확인할 수 있다.

> [#37 서식 편집기와 호환 범위](docs/architecture/SOLO_37_EDITOR.md) · [사용 순서](solo/README.md#서식-편집기-사용-순서). [0.3.0 운영 전환 결과](docs/exec-plans/active/ISSUE_48.md#030-운영-전환) · [0.4.0 Owner FINAL과 미검증 항목](docs/exec-plans/active/ISSUE_59.md#2026-12-21-인수-검토).

> **문서 모델과 이력 보존** · [공통 문서 모델과 서식 편집 설계](docs/architecture/ADR-0037-document-model.md) · [이력 보존 절차](docs/architecture/SOLO_37_MIGRATION.md) · [구현 이슈와 순서](docs/exec-plans/active/ISSUE_37.md). [#38 JSON v1 독립 모듈](docs/architecture/SOLO_38_MODEL.md) · [#38 검증](docs/exec-plans/active/ISSUE_38.md) · [#39 Markdown 변환·원문 유지](docs/architecture/SOLO_39_MARKDOWN.md). 이전한 Markdown 버전은 원문을 보존하고 새 서식 버전은 JSON을 원본으로 저장한다.

> **이전 버전** · [정식 0.5.0](https://github.com/planner77/bm_webeditor/releases/tag/v0.5.0) · [비공개 GHCR](https://github.com/users/planner77/packages/container/bm_webeditor-solo/1814431617) · linux/amd64 · `sha-b46f479533eb0a94cd60f562c188cee4f4ca7f67` · `ghcr.io/planner77/bm_webeditor-solo@sha256:77c0cccd754fbe0869b2bde2efc6efa0609155b4a1c5a3fdb2e494795a2f5a5d`. [설치·반입](solo/OPERATIONS.md#050-신규-설치와-폐쇄망-반입) · [사용법](solo/README.md) · [검증과 운영 전환](docs/exec-plans/active/ISSUE_61.md). 0.5.0과 0.6.0의 비밀번호 하한은 12자이며 [0.4.0](docs/exec-plans/active/ISSUE_59.md)은 16자다.

[#41 격리 이전·복귀 실습](solo/OPERATIONS.md#41--합성-v0-백업으로-이전과-복귀-연습하기) · [BM Solo Docker 운영과 인수 검사](solo/OPERATIONS.md) · [사이트와 DB 구조, AI 문맥 및 PostgreSQL 계획](docs/architecture/ADR-0034-storage-context.md)

## 기존 비교 프로젝트

> P1 Foundation 및 결정적 로컬 검증 Runner 구현·검증 수용 완료. [#3](https://github.com/planner77/bm_webeditor/issues/3), [#4](https://github.com/planner77/bm_webeditor/issues/4) CLOSED; [#5 Owner FINAL](https://github.com/planner77/bm_webeditor/issues/5#issuecomment-7303310411) 수용(2026-12-01). [#5 검증 결과](docs/architecture/VERIFICATION_RUNNER_VALIDATION.md) · [Work Packet](docs/exec-plans/active/ISSUE_5.md). #5 CLOSED. #6 로컬 피드백 큐와 #12 중립 Clipboard Adapter의 공통 기능 OWNER_FINAL 수용 완료(2026-12-01). [#6 Work Packet](docs/exec-plans/active/ISSUE_6.md) · [#12 Work Packet](docs/exec-plans/active/ISSUE_12.md). 실제 종료 상태는 [#6](https://github.com/planner77/bm_webeditor/issues/6) 및 [#12](https://github.com/planner77/bm_webeditor/issues/12) 원본을 따른다. #26~#28 OPEN/편입 Gate 유지. DOC-A의 NATIVE 및 EXTENDED 합성 동작·성능을 로컬에서 관측했다. 실제 Windows Excel·OS IME 및 제품 선정은 대기 중이다.

사내 업무 시스템에서 재사용할 오픈소스 웹 문서 편집기와 스프레드시트 엔진을 **동일한 조건으로 실제 구현하여 비교 평가**하는 프로젝트다. 기본 제공 기능, 추가 개발 용이성, Office 호환성, 품질, 유지보수 및 폐쇄망 운영성을 검증한 후 사내 공통 SDK로 발전시킬 후보를 선정한다.

## 1. 목표와 범위

- Windows 데스크톱 Microsoft Excel ↔ 웹 문서 표 및 스프레드시트의 양방향 복사/붙여넣기: 값, 행/열, 병합 셀 및 주요 서식 보존.
- 문서 표의 셀 병합/분할, 제목 H1~H6 기반 계층 구조 및 편집기 옆 문서 개요(TOC), 일반 글 서식.
- 문서 표와 구별되는 실제 스프레드시트: 수식, 셀 참조/재계산, 셀 서식, 다중 시트, 정렬/필터 등.
- 문서 내 스프레드시트 삽입/참조, 일반 표 ↔ 시트 범위 변환, 재사용 가능한 공통 Adapter.
- 평가 중 페이지 또는 구성 요소를 우클릭하여 개선점·문의점·오류를 기록하고, 로컬 Feedback Queue를 Codex가 처리하여 공개 안전 검토 후 GitHub Issue로 등록한다. 접수와 실제 Issue 생성은 구분하며 폐쇄망에서도 접수할 수 있다.
- 기능 미제공 시 오픈소스 확장 API를 이용한 개발 가능성 및 비용까지 비교. 유료 기능, 상용 SaaS, 무료 체험판은 평가·구현에서 제외한다.
- PDF/SVG, 페이지 구분·발표 기능은 후순위다. 완전한 Office 파일 호환, 매크로, 실시간 협업, 운영 업무 시스템 구축은 초기 검증 범위가 아니다.

## 2. 동일 조건으로 구현할 후보

| 영역 | 우선 검증 대상 | 비교 대상 |
| --- | --- | --- |
| 문서 편집 | [Tiptap](https://github.com/ueberdosis/tiptap) OSS (MIT) | [CKEditor 5](https://github.com/ckeditor/ckeditor5) OSS (GPL-2.0-or-later 조건 검토) |
| 스프레드시트 | [Univer Sheets](https://github.com/dream-num/univer) OSS (Apache-2.0) | [FortuneSheet](https://github.com/ruilisi/fortune-sheet) (MIT) |

우선 검증 대상은 사전 조사의 가설이며 최종 선정 결과가 아니다. 4개 후보 및 NATIVE/EXTENDED 비교 목표는 유지한다. D10 후보별 편입: 4개 후보·2×2 평가 목표는 유지하되, Foundation의 기본 설치·공유 lock·import·번들·정상 실행/평가에는 적합성이 확인된 scope만 포함한다. 최초 scope는 공통 도구와 DOC-A(Tiptap); #3에서 실제 exact lock과 전체 보안/라이선스/NOTICE·오프라인·build/runtime gate를 다시 검증한다. DOC-B(#28), SHEET-A(#27), SHEET-B(#26)는 엔진 없는 상태 안내 shell/중립 계약만 허용한다. 해당 gate 해소·Owner 수용 전에는 기본 lock, 정상 설치/import/mount/번들/실평가/공개 제공 금지; 승인된 비공개 격리 진단만 허용한다. 차단 후보의 실검사를 PASS/N/A/0점으로 바꾸지 않으며, 보안 FAIL은 그대로 유지한다.

D8: Owner가 직접 저작권과 MIT 공개 권한을 확인했다. 자체 공통·허용적 코드에 루트 MIT LICENSE를 적용하고 제3자 원문·고지 및 별도 라이선스 경계를 유지한다. D9: CKEditor는 공개 소스 기반 GPL 준수 독립 비교 앱으로만 허용한다. 독립 lock/build/origin과 명시적 중립 데이터 교환을 적용하고, 실제 결합 범위·GPL 버전/호환성·대응 소스·빌드 방법·제3자 고지·브랜딩을 #28 및 실제 제공물에서 확인한다. 기술 격리는 GPL 면제 아님. 운영 SDK 결합, 사내 운영 제공, 상용 기능, GHCR/운영 배포는 승인 범위 외. [LICENSE](LICENSE), [ADR-0001](docs/architecture/ADR-0001-technology-and-oss.md), [D8~D10 Owner 결정](https://github.com/planner77/bm_webeditor/issues/2#issuecomment-7293538266).

## 3. 관리 원본

| 자료 | 역할 |
| --- | --- |
| [README.md](README.md) | 목적, 범위, 현황, 설치 및 실행 안내 |
| [DESIGN.md](DESIGN.md) | 요구사항, 비교 설계, UX, 데이터 계약, 평가 기준, 단계별 계획 |
| [AGENTS.md](AGENTS.md) | 필수 작업 규칙, Issue lifecycle, Git/GHCR, Agent 운영 |
| [GitHub Issues](https://github.com/planner77/bm_webeditor/issues) | 요구·결정·구현·검증·진척·수용 관리 |
| [Epic #1](https://github.com/planner77/bm_webeditor/issues/1) / [전체 실행 계획](docs/exec-plans/active/PLAN.md) | 개발/편입 Issue #2~#28, 의존성·병행 그룹·요구사항 추적 |
| [Issue #2 Work Packet](docs/exec-plans/active/ISSUE_2.md) | Issue별 Work Packet / AC / 실행 기록 |
| [Issue #2 원장](docs/ISSUE_2_FAILURE_ANALYSIS.md) / [Regression Index](docs/REGRESSION_INDEX.md) | 실패·차단·미실행·회귀 누적 관리 |
| [ADR-0001](docs/architecture/ADR-0001-technology-and-oss.md) | 승인 기술·아키텍처·OSS 라이선스 경계 |
| [CRITERIA v1](docs/benchmark/CRITERIA.md) | 승인 평가 기준·gate·성능·동등 노력·실환경 계약; 후속 실제 결과는 docs/benchmark/에 보존 |

전체 실행 계획과 #2 결정/ADR/criteria/Work Packet/미실행 원장을 등록했다. 이후 주요 결정·설계·평가기준/실제 결과·실패 근거는 관련 Issue 및 버전 관리된 GitHub 문서/commit에 연결한다(채팅에만 기록하지 않음). 추가 경로는 실제 작업 시 생성한다.

## 4. 승인된 최초 검증 기술 구성

| 구성 | 최초 검증 기준 |
| --- | --- |
| 비교 앱 | Node 24.22.3 LTS, React/React DOM 19.3.1, TypeScript 7.0.2, Vite 8.4.0/plugin-react 6.3.0, npm workspaces; 독립 앱 |
| 편집 엔진 | Tiptap 3.35.1 / CKEditor 49.1.0 + React integration 12.0.0 / Univer 1.6.2 / FortuneSheet 1.0.4 |
| 테스트 | Vitest 5.1.2, Playwright 1.65.1, 실제 Windows 11 Excel + Edge/Chrome |
| 데이터 | 문서/워크북 고유 JSON snapshot, 합성 fixture, 중립 표 교환 모델 |
| 초기 저장 | 로컬 실험용 snapshot 저장/복원, JSON export; 운영 DB 미도입 |
| 평가 피드백 | 공통 context menu, 로컬 영속 Feedback Queue, Codex 등록 명령/스킬, 인증된 GitHub CLI 또는 API; 브라우저 토큰 금지 |
| 토큰 절감 검증 | 결정적 로컬 runner, 변경 영향 매핑, 구조화된 요약/실패 발췌, exact-source 결과 재사용 |
| 배포 | 실행 산출물 완성 후 Docker 및 승인된 수동 GHCR, 런타임 외부 접속 금지 |

Owner 승인 버전으로 Linux에서 격리 설치·빌드·lockfile 검증을 수행했다. npm `11.19.1`. 실제 Foundation의 제한된 lock과 Linux 설치·실행 결과는 [Foundation 검증](docs/architecture/FOUNDATION_VERIFICATION.md)을 따른다. 기존 네 후보 공유 lock은 FortuneSheet 보안 FAIL과 Univer/CKEditor 라이선스 미확정으로 채택 금지. [#26](https://github.com/planner77/bm_webeditor/issues/26) FortuneSheet 보안, [#27](https://github.com/planner77/bm_webeditor/issues/27) Univer 라이선스, [#28](https://github.com/planner77/bm_webeditor/issues/28) CKEditor GPL 실제 제공 경계. [검증 결과](docs/architecture/ISSUE_2_DEPENDENCY_VALIDATION.md), [ADR-0001](docs/architecture/ADR-0001-technology-and-oss.md), [CRITERIA v1](docs/benchmark/CRITERIA.md). 운영 DB/Object Storage/인증/협업/서비스 배포는 선정 이후 별도 결정한다.

### 4.1 로컬 설치 및 실행

Node **24.22.3**과 동봉 npm **11.19.1**을 사용한다. Git, Python 3.12, Playwright Chromium과 Poppler 도구(`pdftotext`, `pdffonts`, `pdfimages`, `pdftoppm`)가 로컬 검증에 필요하다. 연결 환경에서 다음 명령을 실행한다.

```sh
git clone https://github.com/planner77/bm_webeditor.git
cd bm_webeditor
node --version
npm --version
npm ci --strict-peer-deps --engine-strict
npm exec -- playwright install chromium
```

| 앱 | 개발 | 프로덕션 빌드 | 로컬 preview |
| --- | --- | --- | --- |
| Benchmark Hub | `npm run dev:hub` → `http://127.0.0.1:5173` | `npm run build:hub` | `npm run preview:hub` → `http://127.0.0.1:4173` |
| Tiptap | `npm run dev:doc-a` → `http://127.0.0.1:5174` | `npm run build:doc-a` | `npm run preview:doc-a` → `http://127.0.0.1:4174` |

Hub와 편집기를 각 터미널에서 실행한다. 포트가 이미 사용 중이면 명시적으로 실패한다. Hub에서 문서/시트/통합/결과를 탐색하고, Tiptap의 허용 시나리오에서 NATIVE 또는 EXTENDED를 연다. NATIVE 초안은 탭 세션 저장소에, EXTENDED 초안은 해당 탭에 귀속된 IndexedDB에 저장된다. 페이지 재진입 시 문단을 복원하며 선택 영역과 취소 이력은 초기화된다. 별도 탭과 브라우저 종료 이후의 초안 보존은 보장하지 않는다.

Hub와 Tiptap NATIVE/EXTENDED의 Linux/amd64 컨테이너는 비공개 GHCR의 `ghcr.io/planner77/bm_webeditor:latest`로 제공한다. 패키지 접근 권한이 필요하다. 고정 digest, 실행 명령 및 검증 근거는 [#32 게시와 버전 검증 영수증](docs/exec-plans/active/ISSUE_32.md#6-최종-검증과-게시-영수증)을 따른다.

Hub와 DOC-A의 상단 버전 버튼에서 제품 버전과 빌드 정보를 확인할 수 있다. 상세에는 빌드 모드, 소스 리비전 및 해당 앱의 엔진 패키지 버전이 나온다. `UNKNOWN`은 현재 실행본에서 값을 확인할 수 없다는 뜻이다. dev의 소스 리비전은 항상 `UNKNOWN`이다. 릴리스 이미지의 OCI 버전과 리비전은 화면 값과 함께 검증한다. [빌드 식별 계약](docs/architecture/BUILD_IDENTITY.md)

### 4.1.1 Docker Compose로 게시된 이미지 실행

[Docker Compose 설정](docker-compose.yml)은 Hub·Tiptap **NATIVE/EXTENDED**의 검증된 불변 digest를 [.env.example](.env.example)에 기본값으로 제공한다. Docker Compose v2와 신뢰된 로컬 Linux/WSL2 Docker Engine이 필요하며, 기존 승인 인증으로 비공개 GHCR에서 가져온다. 패키지는 DOC-A와 이미 허용된 비교 앱 범위를 제공한다. 현재 게시 digest와 로컬 운영 배포·복귀 근거는 [#23 게시 기록](docs/exec-plans/active/ISSUE_23.md#32-연계)에서 확인한다.

```bash
# 저장소 루트에서 실행. 기존 .env를 덮어쓰지 않는다.
cp -n .env.example .env
# .env가 이미 있으면 예제와 비교하여 누락된 키를 추가한다.
docker compose -f docker-compose.yml config --quiet
docker compose -f docker-compose.yml pull
docker compose -f docker-compose.yml up -d
docker compose -f docker-compose.yml ps
docker compose -f docker-compose.yml logs -f bm-webeditor
# 종료(피드백 볼륨 보존)
docker compose -f docker-compose.yml down
```

| .env 변수 | 기본값 / 설명 |
| --- | --- |
| `BM_WEBEDITOR_PROJECT_NAME` | `bm-webeditor` — Compose 프로젝트 식별 |
| `BM_WEBEDITOR_CONTAINER_NAME` | `bm-webeditor` — 컨테이너 식별 |
| `BM_WEBEDITOR_IMAGE` | 예제의 승인된 exact digest — 다른 승인 이미지/로컬 태그로 변경 가능 |
| `BM_WEBEDITOR_PULL_POLICY` | `missing` — 로컬 이미지가 없을 때만 자동 pull. 폐쇄망은 `never` |
| `BM_WEBEDITOR_VOLUME_NAME` | `bm-webeditor-feedback` — SQLite 및 .local 영속 볼륨 |

- 다섯 변수는 필수이며 빈 값도 허용하지 않는다. 루트의 실제 `.env`만 수정한다. Compose는 루트에서 자동으로 읽고 셸의 동일 환경변수가 우선한다. 실제 `.env`는 Git에서 제외하며 공개용 `.env.example`만 추적한다. 신규 이미지 게시 시 승인된 digest를 예제에 갱신한다. #32 로컬 운영에서는 기존 `.env`를 보존하고 자동으로 함께 읽는 `docker-compose.override.yml`의 `image`에 승인된 digest를 고정했다. [실행 및 복귀 영수증](docs/exec-plans/active/ISSUE_32.md#7-로컬-운영-배포-및-owner-final)
- Hub: http://127.0.0.1:4173 / Tiptap: http://127.0.0.1:4174. WSL2에서 Windows 브라우저로 접속할 때는 호스트의 localhost 전달 환경을 확인한다. `network_mode: host`는 기존 loopback·Origin 계약을 유지하기 위한 것이며 임의의 호스트 포트 매핑, LAN 공개 또는 운영 리버스 프록시 구성은 지원 범위 밖이다. host 모드는 네트워크 격리 수단이 아니므로 폐쇄망 통제는 별도로 유지한다.
- 기존 실행 중인 프로젝트와 데이터를 유지하려면 프로젝트·컨테이너·볼륨 이름을 그대로 사용한다. 기존 `docker run` 컨테이너/다른 인스턴스가 같은 두 포트를 사용 중이면 중지 후 실행한다. 기존 볼륨은 재사용 전 백업 및 소유권(UID/GID 65532)을 확인한다. `down -v`는 데이터를 삭제하므로 사용하지 않는다.
- 폐쇄망에서는 승인된 이미지의 무결성을 반입 전에 확인하고 로컬에 적재한 실제 이미지 참조를 `BM_WEBEDITOR_IMAGE`로 지정하며 `BM_WEBEDITOR_PULL_POLICY=never`를 설정한다. 명시적인 pull 명령은 생략하고 `docker compose -f docker-compose.yml up -d --pull never`를 실행한다. 자격 증명은 YAML, .env 예제 또는 저장소에 저장하지 않는다.
- 비루트 UID/GID, 읽기 전용 root, cap-drop, no-new-privileges, 플랫폼, 고정 포트 및 수동 기동 정책은 기존 검증 계약대로 유지한다. 이전 Compose 실행과 복귀 및 검증 근거는 [#23 영수증](docs/exec-plans/active/ISSUE_23.md#doc-a-게시-및-로컬-실행-영수증)을 따른다. 변수 분리 후 새 Compose CLI 및 runtime 확인은 [후속 검증](docs/exec-plans/active/ISSUE_23.md#compose-환경변수-분리-2026-12-04)을 참조한다.

### 4.2 로컬 검증과 폐쇄망

```sh
npm run lint
npm run typecheck
npm run test:unit
npm run fixtures:validate
npm run build:hub
npm run build:doc-a
npm run verify:admission
npm run test:e2e
BM_E2E_DEV=1 npm run test:e2e
```

`test:contracts`와 `test:fixtures`로 계약 및 oracle 회귀를 각각 실행할 수 있다. npm 전체·production audit와 CycloneDX SBOM 검증, 실제 Linux 네트워크 격리 절차는 [Foundation 검증](docs/architecture/FOUNDATION_VERIFICATION.md)에 있다. Linux 반입에는 exact Node/npm, lock 기반 npm tarball cache, 해당 플랫폼의 native binary, Playwright 브라우저 및 호스트 시스템 글꼴이 필요하다. 별도 loopback 전용 네임스페이스에서 `npm ci --offline --strict-peer-deps --engine-strict --no-audit` 후 빌드와 브라우저를 재검증한다. audit는 승인된 연결 환경에서 별도로 수행한다. 실행 앱의 외부 API·토큰 설정은 없다.

[공통 계약·fixture 안내](docs/benchmark/FIXTURES.md) · [Windows Excel 수동 절차](tests/manual/windows-excel.md) · [런타임 제3자 고지](THIRD_PARTY_NOTICES.txt).

### 4.3 Issue 기반 검증 Runner

Linux에서 위의 고정 Node/npm 및 Chromium 반입 절차를 준비하고, 작업 시작 시점의 전체 main SHA를 전달한다. `gh auth status`로 공개 편입 Issue 조회가 가능한 계정을 확인한다. `PLAYWRIGHT_BROWSERS_PATH`를 반입한 Chromium 경로로 지정한다.

```sh
BASE=$(git rev-parse origin/main)
npm --silent run verify -- --mode QUICK --issue 5 --base "$BASE" --plan
npm --silent run verify -- --mode QUICK --issue 5 --base "$BASE"
npm --silent run verify -- --mode FULL --issue 5 --base "$BASE" --no-reuse
npm --silent run verify -- --mode FULL --issue 5 --base "$BASE" --resume <run-id>
npm --silent run verify -- --summary <run-id>
npm --silent run verify -- --summary <run-id> --failure <signature> --offset 0 --limit 2048
```

- QUICK은 변경 경로와 소비자·회귀에 맞춰 검사한다. 공통, 정책, 불명확한 영향은 FULL 범위로 확대하며 QUICK 영수증의 증거 범위는 SCOPED다. VERIFY는 필수 계획을 실행한다. #5/#6/#12의 최종 고위험 범위는 FULL이며 계약·브라우저·연결 및 격리 검사를 포함한다.
- `--plan`과 `--list`의 상태는 NOT_TESTED다. `--phase host|connected|offline`는 계획 열람 필터다. 다른 이슈는 공통 검사 결과를 사용할 수 있으며 exact 종료에는 해당 Issue의 등록된 AC 범위가 필요하다.
- 증거는 `.local/verify/runs/`에 보존한다. `--summary`는 원본 해시와 재사용 연결을 검증한 JSON을 반환한다. 재사용은 같은 입력에서 성공한 검사에 한정한다. 연결 편입 확인, 설치, audit, 라이선스 확인과 격리 build·Chromium·NetLog는 실행마다 수행한다.
- 종료 코드는 완료 0, 검사 실패 1, 차단·누락·drift 2, 인자·내부 오류 3, timeout 124, 취소 130이다. 결과의 gate와 scope를 함께 확인한다. `--help`와 [실행 계약](docs/architecture/VERIFICATION_RUNNER.md)을 참조한다.

### 4.4 로컬 피드백과 Clipboard 교환

Hub와 DOC-A의 페이지 피드백 또는 구성 요소 메뉴에서 작성한다. 공개 미리보기와 동의를 거친 등록 요청은 로컬 큐에 저장되며, 피드백 내역에서 초안을 수정하거나 요청을 취소할 수 있다. 두 앱은 `.local/feedback/queue.sqlite`를 사용한다. 디스크 경로는 Linux owner 전용이며 HTTP 접수의 경계는 신뢰된 로컬 머신이다. 실제 GitHub 등록은 #7 범위다. [#6 Work Packet](docs/exec-plans/active/ISSUE_6.md)

`@bm/exchange`는 EXTENDED 전용 HTML/TSV 및 중립 표 계약을 제공한다. DOC-A의 EXTENDED 연결은 #13에 기록했다. 다른 후보의 연결과 실제 Excel 검증은 해당 Issue에서 진행한다. [#12 Work Packet](docs/exec-plans/active/ISSUE_12.md)

피드백 공개 미리보기에서 title/body를 승인한 뒤 로컬 Codex가 `node scripts/feedback/cli.mjs`를 명시 실행한다. 명시적으로 승인된 등록에는 `register --id UUID --actor LOGIN --confirm`과 기존 `gh` 인증을 사용한다(`AUTH_POLICY=EXISTING_ONLY`). 등록 호스트 사전 확인, receipt, 폐쇄망 인계와 실제 검증은 [GitHub 등록 도구](docs/architecture/FEEDBACK_REGISTRATION.md#6-등록-도구와-승인-경계)에 정리한다.

## 5. 진행 단계

| 단계 | 결과물 | 상태 |
| --- | --- | --- |
| P0 | README / DESIGN / AGENTS 초기 기준 및 전체 backlog | 문서/Issue 등록 완료 |
| P1 | 공통 harness, fixture, license inventory, 허용 후보 독립 실행·차단 shell, 저토큰 runner | [#2](https://github.com/planner77/bm_webeditor/issues/2), [#3](https://github.com/planner77/bm_webeditor/issues/3), [#4](https://github.com/planner77/bm_webeditor/issues/4), [#5](https://github.com/planner77/bm_webeditor/issues/5) 수용 완료; [#5 Owner FINAL](https://github.com/planner77/bm_webeditor/issues/5#issuecomment-7303310411) |
| 후보 편입 | [#26](https://github.com/planner77/bm_webeditor/issues/26) FortuneSheet 보안, [#27](https://github.com/planner77/bm_webeditor/issues/27) Univer 라이선스, [#28](https://github.com/planner77/bm_webeditor/issues/28) CKEditor GPL 실제 제공 경계 | 후보별 gate OPEN |
| P1-F | 공통 화면 피드백·Queue·Codex Issue 등록 | [#6](https://github.com/planner77/bm_webeditor/issues/6), [#7](https://github.com/planner77/bm_webeditor/issues/7) 등록 |
| P2/P3 | 네 후보 NATIVE 및 EXTENDED, 공통 Clipboard | [#8](https://github.com/planner77/bm_webeditor/issues/8), [#9](https://github.com/planner77/bm_webeditor/issues/9), [#10](https://github.com/planner77/bm_webeditor/issues/10), [#11](https://github.com/planner77/bm_webeditor/issues/11), [#12](https://github.com/planner77/bm_webeditor/issues/12), [#13](https://github.com/planner77/bm_webeditor/issues/13), [#14](https://github.com/planner77/bm_webeditor/issues/14), [#15](https://github.com/planner77/bm_webeditor/issues/15), [#16](https://github.com/planner77/bm_webeditor/issues/16) 등록 |
| P4 | 문서/시트 교환·2×2 통합·출력/첨부·후순위 실증 | [#17](https://github.com/planner77/bm_webeditor/issues/17), [#18](https://github.com/planner77/bm_webeditor/issues/18), [#19](https://github.com/planner77/bm_webeditor/issues/19), [#20](https://github.com/planner77/bm_webeditor/issues/20), [#21](https://github.com/planner77/bm_webeditor/issues/21), [#22](https://github.com/planner77/bm_webeditor/issues/22) 등록 |
| P5 | 공통 검증·동일 환경 실측·평가·Owner 선정 | [#23](https://github.com/planner77/bm_webeditor/issues/23), [#24](https://github.com/planner77/bm_webeditor/issues/24), [#25](https://github.com/planner77/bm_webeditor/issues/25) 등록 |

기존 개발 Issue 24개와 편입 gate 3개 및 Epic을 관리한다. #2 CLOSED/D1~D10 유지, #3/#4 CLOSED/completed, #5 [Owner FINAL](https://github.com/planner77/bm_webeditor/issues/5#issuecomment-7303310411) 수용(2026-12-01). 실제 #5 종료 상태는 [Issue #5](https://github.com/planner77/bm_webeditor/issues/5)를 따른다. #5 CLOSED 확인 후 #6/#12 공통 구현 및 exact FULL 완료 보고, Owner FINAL 수용. #7/#17 등 후속 착수는 각 실제 CLOSED와 기존 선행 조건 확인 후. #26~#28 OPEN/후보별 편입 gate 유지. [Runner Work Packet](docs/exec-plans/active/ISSUE_5.md) · [실제 검증](docs/architecture/VERIFICATION_RUNNER_VALIDATION.md) · [전체 실행 계획](docs/exec-plans/active/PLAN.md). 제품 기능 완료·검증 PASS·게시·선정은 별개다.

## 6. 개발 운영 및 공개 보안

[masterGantt](https://github.com/planner77/masterGantt)의 2026-11-10 이후 Issue 중심 로컬 검증 정책과 선택적 ChatGPT→로컬 Codex 인계 방식을 참조한다. 이 프로젝트의 적용 기준은 [AGENTS.md](AGENTS.md)이며, 기존 프로젝트의 Gantt/DB/릴리스 종속 규칙과 대규모 검증 도구를 그대로 이식하지 않는다.

기본 경로는 로컬 Codex 단독, 필요한 경우 승인된 handoff. 기본 실행 모드는 SINGLE이며 분리 가능한 작업·독립 검토의 실익이 있을 때만 MULTI로 전환한다. 모델/effort는 실제 가용 목록과 난이도로 선택한다. 로컬 테스트는 LLM이 아닌 결정적 runner가 실행하고 Agent에는 요약·실패 발췌만 기본 제공한다. 필수 검증 축소 없이 작업 중 영향 기반 검사와 최종 gate를 구분하며 동일한 정확 source/fixture/env의 증거만 재사용한다. 상세 강제 규칙은 [AGENTS.md](AGENTS.md), 기능 및 runner 계약은 [DESIGN.md](DESIGN.md)를 따른다. 신규 PR, GitHub Actions/원격 CI, 자동 게시/종료를 사용하지 않는다. 실제 로컬 검증 후 일반 fast-forward main 반영, 승인된 수동 GHCR 게시 및 수동 Issue 종료를 적용한다. 초기 문서 bootstrap은 Owner의 직접 문서 작성 요청 범위로 한정한다.

피드백은 기본적으로 로컬 접수 → 사용자 공개용 내용 확인 → Codex 단일 등록 작업 → 실제 Issue 번호/URL 확인 순서다. 앱에 GitHub 자격 증명을 넣거나 브라우저에서 직접 Issue를 생성하지 않는다. 네트워크/권한 오류 시 대기·차단 상태를 표시하고 재등록 전 기존 Issue를 확인한다. 초기에는 Codex의 명시적 큐 처리 명령으로 동작하며 상주 자동 처리기는 별도 승인·구현·검증이 필요한 선택 기능이다. 피드백 등록만으로 구현/배포/종료를 자동 시작하지 않는다.

**이 저장소는 PUBLIC이다.** 실제 사내 문서, 고객/생산 정보, 내부 주소/접속 정보, 운영 DB, 토큰, 원시 로그·스크린샷·클립보드는 업로드하지 않는다. 합성 자료와 공개 가능한 정제 결과만 Git/Issue/이미지에 남긴다. 회사의 보안 및 DRM 정책을 준수하며 우회 기능을 개발하지 않는다.


## #6/#12 OWNER_FINAL 및 후속 Gate (2026-12-01)

[Issue #6](https://github.com/planner77/bm_webeditor/issues/6) 및 [Issue #12](https://github.com/planner77/bm_webeditor/issues/12)의 승인된 공통 기능 수용. 기존 구현 커밋 `a580d389bd305614ff77e155a5d6da4fe43ca44c` 및 각 Issue의 exact FULL 보고/Work Packet이 근거이며 수동 종료 상태와 문서 반영 영수증은 각 Issue 원본을 따른다. #6→#7 실제 등록, #7→#8~#11 NATIVE, #12→#13~#16 EXTENDED(각 NATIVE와 해당 편입 이후), #17 교환/참조 및 #24 실환경은 기존 선행 관계를 유지한다. #26 FortuneSheet 보안 FAIL/실행 BLOCKED, #27 Univer 라이선스 및 #28 CKEditor GPL 편입·실행 BLOCKED/OPEN 유지. #4 v1-rev1 51그룹/220단위/100점·anchor·분모 및 F01~F12 canonical fixture, NATIVE 기준 유지. 실제 Windows Excel·OS IME·후보별 제품 점수/성능 NOT TESTED; 미편입 shell은 실엔진 PASS 아님. GHCR/운영 배포/제품 선정 미승인(N/A).

### 중립 표 교환 계약

합성 소비자용 `@bm/exchange/table` API, 정확 revision·손실 보고와 Node SQLite 저장소 사용 범위는 [Table Exchange](docs/architecture/TABLE_EXCHANGE.md)에 있다. #7 반영 후 #17의 중립 계약 FULL 회귀가 통과했으며 2026-12-02 Owner 최종 수용을 기록했다. 실제 조합은 #18/#19와 해당 편입 Gate에서 확인한다. [#17 검증 Work Packet](docs/exec-plans/active/ISSUE_17.md#최종-회귀-검증-2026-12-02).

<!-- bm-final:F06:2026-12-02 -->
## #7 OWNER_FINAL 수용 (2026-12-02)

[Issue #7](https://github.com/planner77/bm_webeditor/issues/7)의 R16 공통 피드백 등록·중복 방지·receipt/UI 및 EXISTING_ONLY 정책 최종 수용. 검증된 main [ec0c57a](https://github.com/planner77/bm_webeditor/commit/ec0c57afb82883545b49ab66bff9958a859b08b0), [Codex LIVE 및 FULL 증거](https://github.com/planner77/bm_webeditor/issues/7#issuecomment-7337370845), [합성 테스트 #29](https://github.com/planner77/bm_webeditor/issues/29) CLOSED, 실제 등록 1건·추가 POST/생성 0건. #7의 실제 수동 종료는 Issue 원본을 따르며, #8 DOC-A(Tiptap) NATIVE 착수 전 기존 선행 CLOSED를 확인한다. #9/#10/#11은 각각 #28/#27/#26 편입 Gate 및 Owner 수용 전 차단. #26 FortuneSheet 보안 FAIL/실행 BLOCKED, #27 Univer 라이선스 및 #28 CKEditor GPL 편입·실행 BLOCKED/OPEN 유지. F01~F12 canonical fixture, v1-rev1 51그룹/220단위/100점 및 anchor·분모·NATIVE 기준 불변. 실제 Windows Excel·OS IME·후보 제품 기능/조합·성능·점수 NOT TESTED; 합성 shell/계약 및 #29의 성공은 해당 실측의 PASS가 아니다. GHCR/운영 배포/제품 선정 N/A(미승인). [Work Packet](docs/exec-plans/active/ISSUE_7.md) · [등록 도구](docs/architecture/FEEDBACK_REGISTRATION.md).

<!-- bm-final:EXCHANGE:2026-12-02 -->
## #17 OWNER_FINAL 수용 (2026-12-02)

[Issue #17](https://github.com/planner77/bm_webeditor/issues/17)의 R07/R10 중립 Table Exchange·Snapshot·Revision 공통 계약 및 최신 FULL 검증을 최종 수용했다. [검증된 main 3125f3d](https://github.com/planner77/bm_webeditor/commit/3125f3dae6c9762ee1181dd0e9e252045771e23a) · [Codex 최종 결과](https://github.com/planner77/bm_webeditor/issues/17#issuecomment-7339886454). I17-V01~V11 11/11, FULL 25/25, Vitest 103/103, Chromium dev/preview 각 13/13. #17의 실제 종료는 Issue 원본을 따른다. #18은 #17 및 #13과 해당 #15/#16, #19는 #17 및 #14와 해당 #15/#16의 완료·수용 및 각 후보 편입/법적 gate 이후 허용된 조합만 진행한다. #26 FortuneSheet 보안 FAIL/실행 BLOCKED, #27 Univer 라이선스 및 #28 CKEditor GPL 편입·실행 BLOCKED/OPEN 유지. 실제 엔진 조합 #18/#19는 NOT TESTED(해당 후보 편입·NATIVE/EXTENDED·법적 gate 유지). Windows Excel/OS IME #24 및 후보 제품 성능·채점 NOT TESTED. F01~F12 canonical fixture, v1-rev1 51그룹/220단위/100점, anchor·분모 및 NATIVE 기준 불변. GHCR/운영 배포/제품 선정 N/A(미승인). `AUTH_POLICY=EXISTING_ONLY` 유지, 새 자격 증명·GitHub LIVE 등록·자동화 없음. [Work Packet](docs/exec-plans/active/ISSUE_17.md) · [중립 교환 설계](docs/architecture/TABLE_EXCHANGE.md).

### Issue #8 Tiptap NATIVE 로컬 검증

Tiptap의 NATIVE 경로에서 F01~F06, F10, F11을 골라 **평가 원본 열기**로 합성 원본을 연다. F06 최초 화면에서는 기존 기본 문단과 같은 탭의 초안을 복원한다. 문서 표와 개요, 서식, 읽기 모드, 탭별 초안의 사용 범위와 관측 손실은 #8 Work Packet에서 확인할 수 있다. 실제 Excel 및 OS IME 증거는 별도 기록한다. [#8 Work Packet](docs/exec-plans/active/ISSUE_8.md) · [실환경 절차](tests/manual/windows-excel.md)

### Issue #13 Tiptap EXTENDED 로컬 평가

Hub의 문서 비교에서 Tiptap과 지원 시나리오를 선택한 뒤 **EXTENDED**로 전환한다. 붙여넣을 본문 위치에서 **Excel 표 붙여넣기**를 누르고 브라우저의 Ctrl+V를 사용한다. 로컬 보안 컨텍스트와 브라우저의 클립보드 읽기 권한이 필요하다. 기존 셀 교체는 셀 범위를 선택한 뒤 **Excel 표로 선택 셀 바꾸기**에서 확인한다. 표 안에 커서를 두면 표 전체를, 셀 범위를 드래그하거나 Shift로 선택하면 해당 범위를 복사할 수 있다.

EXTENDED 초안은 현재 탭과 시나리오에 귀속되며 IndexedDB 트랜잭션 완료 후 저장으로 표시된다. 초안 한도는 32MiB다. 모드 링크에서 독립된 NATIVE 초안을 열 수 있다. 브라우저 사이트 데이터 삭제 시 로컬 초안이 삭제된다. 적용/복사의 손실과 Windows Excel·OS IME의 수동 검증 상태는 #13 결과에 기록한다. [#13 Work Packet](docs/exec-plans/active/ISSUE_13.md) · [비교 관측](docs/benchmark/doc-tiptap-extended/RESULTS.md) · [수동 절차](tests/manual/windows-excel.md)

### Tiptap 문서 파일 비교 (#20)

DOC-A에서 현재 문서의 JSON snapshot과 HTML fragment를 내보내고, 파일을 미리 본 뒤 다시 불러올 수 있습니다. EXTENDED는 Markdown의 안전한 HTML 보완과 PNG 이미지·UTF-8 TXT 첨부의 로컬 저장을 제공합니다. 첨부 바이트는 탭과 시나리오의 IndexedDB 보관소에 저장됩니다. 다른 탭으로 파일을 옮길 때 JSON은 이 바이트를 포함하지 않으며, HTML과 Markdown은 파일이 필요한 위치를 표시합니다. [검증 범위와 형식별 결과](docs/benchmark/export/RESULTS.md) · [Issue #20](https://github.com/planner77/bm_webeditor/issues/20).

실제 Windows Excel 검증은 최종 구현 후 Owner가 [테스트 목록](tests/manual/windows-excel.md#owner-실행-목록)에 따라 진행하고 결과를 #24에 기록합니다.

DOC-A 출력·발표 실증의 형식별 관측, 사용 제약과 실제 Windows 수동 절차는 [#22 출력 결과](docs/benchmark/output/RESULTS.md)에서 확인할 수 있습니다.


## BM Solo 0.7.0 구현과 검증

[#66/#68 상세 설계와 검증](docs/architecture/SOLO_66_68_070.md) · [로컬 Codex 실행](docs/exec-plans/active/SOLO_070_CODEX_PROMPT.md). 서식 문서 v2와 표 명령을 구현했다. 게시와 배포 여부는 상단 통합 기록을 따른다. 비교 평가 중단 및 기존 Gate 유지.
