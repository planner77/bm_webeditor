# BM Web Editor

> 상태: 초기 설계 및 비교 검증 계획. 제품 구현, 실제 테스트, 최종 선정 및 이미지 게시 전이다.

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

우선 검증 대상은 사전 조사의 가설이며 최종 선정 결과가 아니다. 네 후보 모두 실행 가능한 비교 환경을 제공하고, 기본 제공 기능(NATIVE)과 추가 개발 기능(EXTENDED)의 결과를 분리한다. 정확한 설치 패키지/버전/전이 의존성 라이선스를 확인하기 전에는 라이선스 적합성을 확정하지 않는다. GPL 후보는 별도 빌드/배포 경계를 두고, 결합·제공·재배포 조건을 검토한다. 기술적 분리가 법적 적합성을 자동 보장하지는 않는다. 본 저장소 자체의 라이선스는 Owner 별도 결정 사항이다.

## 3. 관리 원본

| 자료 | 역할 |
| --- | --- |
| [README.md](README.md) | 목적, 범위, 현황, 설치 및 실행 안내 |
| [DESIGN.md](DESIGN.md) | 요구사항, 비교 설계, UX, 데이터 계약, 평가 기준, 단계별 계획 |
| [AGENTS.md](AGENTS.md) | 필수 작업 규칙, Issue lifecycle, Git/GHCR, Agent 운영 |
| [GitHub Issues](https://github.com/planner77/bm_webeditor/issues) | 요구·결정·구현·검증·진척·수용 관리 |
| [Epic #1](https://github.com/planner77/bm_webeditor/issues/1) / [전체 실행 계획](docs/exec-plans/active/PLAN.md) | 개발 Issue #2~#25, 의존성·병행 그룹·요구사항 추적 |
| `docs/exec-plans/active/ISSUE_<N>.md` (예정) | Issue별 Work Packet / AC / 실행 기록 |
| `docs/ISSUE_<N>_FAILURE_ANALYSIS.md` (예정) | 실패·차단·미실행·회귀 누적 원장 |
| `docs/REGRESSION_INDEX.md` (예정) | 교차 회귀 인덱스 |
| `docs/benchmark/` (예정) | 비교 방법, 공개 가능 결과, 최종 선정 근거 |

예정 경로는 실제 작업 시 생성한다. 전체 실행 계획은 등록되었으며, 첫 구현 Issue에서 필요한 Work Packet/검증·원장 경로를 생성하고 문서와 링크를 동기화한다. 결정 및 변경은 GitHub Issue와 Git commit으로 추적한다.

## 4. 초기 기술 구성 제안

| 구성 | 제안 |
| --- | --- |
| 비교 앱 | React + TypeScript, Vite, npm workspaces; 별도 후보 실행 경로 |
| 편집 엔진 | Tiptap / CKEditor 5 / Univer Sheets / FortuneSheet |
| 테스트 | Vitest, Playwright Chromium, 실제 Windows Excel + Edge/Chrome |
| 데이터 | 문서/워크북 고유 JSON snapshot, 합성 fixture, 중립 표 교환 모델 |
| 초기 저장 | 로컬 실험용 snapshot 저장/복원, JSON export; 운영 DB 미도입 |
| 평가 피드백 | 공통 context menu, 로컬 영속 Feedback Queue, Codex 등록 명령/스킬, 인증된 GitHub CLI 또는 API; 브라우저 토큰 금지 |
| 토큰 절감 검증 | 결정적 로컬 runner, 변경 영향 매핑, 구조화된 요약/실패 발췌, exact-source 결과 재사용 |
| 배포 | 실행 산출물 완성 후 Docker 및 승인된 수동 GHCR, 런타임 외부 접속 금지 |

정확한 Node/npm/엔진 버전은 Foundation Issue에서 공식 문서, 호환성, 실제 패키지 라이선스를 검토하고 lockfile로 고정한다. 운영 DB, Object Storage, 인증/협업 및 서비스 배포 방식은 선정 이후 필요한 범위에서 결정한다.

현재는 문서만 존재한다. 아래는 원격 저장소 초기 반영 후 clone하는 명령이며, 아직 설치·실행할 애플리케이션은 없다.

```sh
git clone https://github.com/planner77/bm_webeditor.git
cd bm_webeditor
```

Foundation 구현 후 실제 확인한 Node/npm 버전, 설치, 실행, 재설치, 테스트, 폐쇄망 배포 방법을 갱신한다.

## 5. 진행 단계

| 단계 | 결과물 | 상태 |
| --- | --- | --- |
| P0 | README / DESIGN / AGENTS 초기 기준 및 전체 backlog | 문서/Issue 등록 완료 |
| P1 | 공통 harness, fixture, license inventory, 네 후보 독립 실행, 저토큰 runner | [#2](https://github.com/planner77/bm_webeditor/issues/2), [#3](https://github.com/planner77/bm_webeditor/issues/3), [#4](https://github.com/planner77/bm_webeditor/issues/4), [#5](https://github.com/planner77/bm_webeditor/issues/5) 등록 |
| P1-F | 공통 화면 피드백·Queue·Codex Issue 등록 | [#6](https://github.com/planner77/bm_webeditor/issues/6), [#7](https://github.com/planner77/bm_webeditor/issues/7) 등록 |
| P2/P3 | 네 후보 NATIVE 및 EXTENDED, 공통 Clipboard | [#8](https://github.com/planner77/bm_webeditor/issues/8), [#9](https://github.com/planner77/bm_webeditor/issues/9), [#10](https://github.com/planner77/bm_webeditor/issues/10), [#11](https://github.com/planner77/bm_webeditor/issues/11), [#12](https://github.com/planner77/bm_webeditor/issues/12), [#13](https://github.com/planner77/bm_webeditor/issues/13), [#14](https://github.com/planner77/bm_webeditor/issues/14), [#15](https://github.com/planner77/bm_webeditor/issues/15), [#16](https://github.com/planner77/bm_webeditor/issues/16) 등록 |
| P4 | 문서/시트 교환·2×2 통합·출력/첨부·후순위 실증 | [#17](https://github.com/planner77/bm_webeditor/issues/17), [#18](https://github.com/planner77/bm_webeditor/issues/18), [#19](https://github.com/planner77/bm_webeditor/issues/19), [#20](https://github.com/planner77/bm_webeditor/issues/20), [#21](https://github.com/planner77/bm_webeditor/issues/21), [#22](https://github.com/planner77/bm_webeditor/issues/22) 등록 |
| P5 | 공통 검증·동일 환경 실측·평가·Owner 선정 | [#23](https://github.com/planner77/bm_webeditor/issues/23), [#24](https://github.com/planner77/bm_webeditor/issues/24), [#25](https://github.com/planner77/bm_webeditor/issues/25) 등록 |

전체 개발 Issue 24개와 총괄 Epic을 등록했으며 실제 진행 상태는 GitHub Issue에서 확인한다. 최초 착수는 [#2](https://github.com/planner77/bm_webeditor/issues/2)이며 세부 선행 관계/병행 그룹은 [전체 실행 계획](docs/exec-plans/active/PLAN.md)을 따른다. P1-F는 P1의 공통 화면/계약 확정 직후 진행하며, P2/P3 평가 화면에서 공통 피드백을 사용할 수 있게 한다. P2/P3은 공통 계약 확정 후 병행할 수 있다. 개별 후보의 적합성이 통합 조합의 적합성을 보장하지 않으므로 P4에서 교차 연계를 별도 검증한다. 기능 구현 완료, 검증 PASS, 공개 산출물, 선정 결정을 구분한다.

## 6. 개발 운영 및 공개 보안

[masterGantt](https://github.com/planner77/masterGantt)의 2026-11-10 이후 Issue 중심 로컬 검증 정책과 선택적 ChatGPT→로컬 Codex 인계 방식을 참조한다. 이 프로젝트의 적용 기준은 [AGENTS.md](AGENTS.md)이며, 기존 프로젝트의 Gantt/DB/릴리스 종속 규칙과 대규모 검증 도구를 그대로 이식하지 않는다.

기본 경로는 로컬 Codex 단독, 필요한 경우 승인된 handoff. 기본 실행 모드는 SINGLE이며 분리 가능한 작업·독립 검토의 실익이 있을 때만 MULTI로 전환한다. 모델/effort는 실제 가용 목록과 난이도로 선택한다. 로컬 테스트는 LLM이 아닌 결정적 runner가 실행하고 Agent에는 요약·실패 발췌만 기본 제공한다. 필수 검증 축소 없이 작업 중 영향 기반 검사와 최종 gate를 구분하며 동일한 정확 source/fixture/env의 증거만 재사용한다. 상세 강제 규칙은 [AGENTS.md](AGENTS.md), 기능 및 runner 계약은 [DESIGN.md](DESIGN.md)를 따른다. 신규 PR, GitHub Actions/원격 CI, 자동 게시/종료를 사용하지 않는다. 실제 로컬 검증 후 일반 fast-forward main 반영, 승인된 수동 GHCR 게시 및 수동 Issue 종료를 적용한다. 초기 문서 bootstrap은 Owner의 직접 문서 작성 요청 범위로 한정한다.

피드백은 기본적으로 로컬 접수 → 사용자 공개용 내용 확인 → Codex 단일 등록 작업 → 실제 Issue 번호/URL 확인 순서다. 앱에 GitHub 자격 증명을 넣거나 브라우저에서 직접 Issue를 생성하지 않는다. 네트워크/권한 오류 시 대기·차단 상태를 표시하고 재등록 전 기존 Issue를 확인한다. 초기에는 Codex의 명시적 큐 처리 명령으로 동작하며 상주 자동 처리기는 별도 승인·구현·검증이 필요한 선택 기능이다. 피드백 등록만으로 구현/배포/종료를 자동 시작하지 않는다.

**이 저장소는 PUBLIC이다.** 실제 사내 문서, 고객/생산 정보, 내부 주소/접속 정보, 운영 DB, 토큰, 원시 로그·스크린샷·클립보드는 업로드하지 않는다. 합성 자료와 공개 가능한 정제 결과만 Git/Issue/이미지에 남긴다. 회사의 보안 및 DRM 정책을 준수하며 우회 기능을 개발하지 않는다.
