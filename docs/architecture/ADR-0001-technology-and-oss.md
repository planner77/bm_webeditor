# ADR-0001 — 공통 기술 스택, 독립 후보 앱 및 OSS 라이선스 경계

- 상태: **Owner 승인 기준 D1~D3/D8~D10 및 DOC-B D11~D13; 후보별 편입 분리**. Linux exact 설치·최소 빌드/실행 검증 이력은 유지. 자체 코드 권한 확정, 후보별 실제 편입 gate OPEN. [D8~D10 Owner 결정](https://github.com/planner77/bm_webeditor/issues/2#issuecomment-7293538266). [실행 결과](ISSUE_2_DEPENDENCY_VALIDATION.md).
- 관련: [Issue #2](https://github.com/planner77/bm_webeditor/issues/2), [조사·제안](https://github.com/planner77/bm_webeditor/issues/2#issuecomment-7282212407), [Owner 결정](https://github.com/planner77/bm_webeditor/issues/2#issuecomment-7282401533), [Work Packet](../exec-plans/active/ISSUE_2.md).
- 상위 계약: [DESIGN.md](../../DESIGN.md), [AGENTS.md](../../AGENTS.md).
- 적용 기준: 2026-11-30 조사 버전. 이후 변경은 별도 근거/승인 및 영향 재검증.

## 1. 배경과 결정
비교 프로젝트의 목표는 특정 제품 채택이 아니라 4개 OSS 후보의 독립 실행·동일 평가다. 서버 렌더링/운영 DB/인증·협업 플랫폼의 초기 도입을 피한다.

| 대안 | 판단 |
| --- | --- |
| React + TypeScript + Vite, npm workspaces, 후보별 독립 앱 | 채택: 공통 UI와 후보별 의존성·빌드·실행 경계를 분리하기 유리 |
| Next.js 통합 앱 | 초기 비교의 SSR/서버 프레임워크 복잡도가 불필요하여 미채택 |
| 4개 완전 별도 저장소 | 공통 fixture/계약·결과 관리 부담으로 기본 미채택; 법적/기술적 필요 시 별도 승인 |

### 1.1 최초 검증 버전 (D1)
다음은 Owner가 승인한 최초 검증 대상이며 설치 확인된 버전 목록이 아니다. npm release/실제 tarball integrity/peer/engines/보안 수정 여부를 다시 확인하고 lockfile 생성. 부재·충돌·보안 문제 시 임의 우회하지 않고 Issue에 근거와 조정안을 기록한다.

| 구성 | 최초 검증 버전 |
| --- | --- |
| Node.js | 24.22.3 LTS |
| npm | 공식 Node `24.22.3` Linux x64 실제 동봉 `11.19.1` |
| React / React DOM | 19.3.1 / 19.3.1 |
| React 타입 (격리 진단으로 검증) | @types/react 19.3.3 / @types/react-dom 19.3.0, #3 exact devDependency로 명시 후 재검증 |
| TypeScript | 7.0.2 |
| Vite / @vitejs/plugin-react | 8.4.0 / 6.3.0 |
| Vitest / @playwright/test | 5.1.2 / 1.65.1 |
| GitHub CLI | 인증된 로컬 실제 설치 버전 기록; 웹 앱 의존성 아님 |

| ID | 최초 검증 패키지 | upstream 라이선스/peer 조사 |
| --- | --- | --- |
| DOC-A | @tiptap/react, core, pm, starter-kit, extension-table, extension-table-of-contents 및 필요한 OSS 확장 3.35.1 계열 | MIT; React 17/18/19; TOC 태그 MIT |
| DOC-B | ckeditor5 49.2.0, @ckeditor/ckeditor5-react 12.0.0 (D11 B 설계 승인; 최초 #2 검증 49.1.0은 이력) | GPL-2.0-or-later 경로; integration peer CKEditor >=49.0.0, React 16.13.1~19. upstream React integration repo engines Node >=24.11.0은 배포 패키지에서 재확인 |
| SHEET-A | @univerjs/presets, preset-sheets-core/filter/sort/data-validation/conditional-formatting 1.6.2; rxjs 7.8.2 | Apache-2.0 OSS, core preset React/ReactDOM 16.9~19, rxjs >=7 |
| SHEET-B | @fortune-sheet/react, @fortune-sheet/core 1.0.4 | MIT, React/ReactDOM >=18.2; formula-parser 등 전이 의존성·React 19 runtime 집중 확인 |

- 모든 direct 의존성 exact 고정 및 package-lock 추적, 실제 Node/npm/OS/arch/integrity 기록. upstream 선언은 실제 install/build/browser 성공의 대체 증거 아님. --force/--legacy-peer-deps 또는 임의 override로 충돌 은폐 금지.
- 동일 계열 패키지 버전을 맞추고 후보 앱을 독립 mount/dispose/build. 공통 기준 변경 또는 후보별 다른 React 버전 필요 시 호환성/공정성 근거·결정 및 재검증 기록.
- ExcelJS 4.4.0 MIT는 #21의 후순위 XLSX feasibility에서 검토하는 후보, 초기 의존성 아님. exact 설치·전이 라이선스/취약점 재검증 필요.

## 2. 아키텍처

```mermaid
flowchart TD
  H["Benchmark Hub / SPA"] --> D1["Tiptap 독립 앱"]
  H -. "#28 편입 gate" .-> D2["CKEditor 독립 GPL 앱"]
  H -. "#27 편입 gate" .-> S1["Univer 독립 앱"]
  H -. "#26 편입 gate" .-> S2["FortuneSheet 독립 앱"]
  D1 --> C["중립 JSON / Adapter 계약"]
  D2 --> C
  S1 --> C
  S2 --> C
  C --> F["합성 Fixture / 독립 Oracle / 비교 결과"]
  C --> P["엔진별 원본 Snapshot / Revision"]
  H --> Q["제한된 로컬 Feedback Queue"]
  Q --> L["인증된 로컬 Codex / gh"]
  L --> G["GitHub Issue / Receipt"]
```

- apps/benchmark, doc-tiptap, doc-ckeditor, sheet-univer, sheet-fortune의 독립 entry/build/runtime. 공통 contracts/fixtures/exchange/UI는 법적 경계 확인 후 재사용. 후보 고유 모델이 canonical이며 중립 변환은 LossReport와 함께 제공.
- NATIVE/EXTENDED 분리. 기본 경로에서 추가 알고리즘을 실행하지 않으며 기준선 및 추가 비용을 보존. 페이지/시트 전환은 후보별 snapshot/selection 보존 계약을 따른다.
- 별도 origin/독립 앱 간 neutral JSON/명시적 API가 우선. iframe은 clipboard permission, focus, Origin, IME와 법적 경계 확인 후 결정. 기술적 격리는 라이선스 의무 면제 아님.
- 초기 Vite SPA, native snapshot(문서는 엔진별 JSON/HTML 등, 시트는 workbook snapshot), IndexedDB 또는 로컬 파일의 정확 저장 방식은 #3/#4/#6에서 확정. 참조 revision 보존 및 원본 불변은 필수. 제한된 loopback 브리지 또는 명시적 파일 교환, 인증/Origin 검증. 브라우저에 GitHub credential 금지. 운영 PostgreSQL/Object Storage/협업/SSO는 #25 이후 별도 결정.

## 3. 라이선스 결정 (D2/D3/D8/D9)

**승인 방향**: 권리자가 승인할 수 있는 자체 공통·허용적 코드 MIT, CKEditor 결합 산출물은 별도 GPL 적용 범위를 검토한다. CKEditor는 GPL을 준수하는 독립 비교 대상으로 유지하고, 운영 제공/결합/재배포는 실제 라이선스 적합성 확인 후에만 수행한다. 전체 benchmark GPL 전환이나 별도 repo 분리는 기본안이 아니다.

| 경계 | 방향/제약 |
| --- | --- |
| 공통 contracts/fixtures/UI/exchange 및 허용적 앱 자체 코드 | D8 직접 권리 확인; 루트 MIT LICENSE/SPDX 적용(자체 허용 코드만) |
| Tiptap/FortuneSheet upstream | MIT 고지/원문 유지 |
| Univer OSS upstream | Apache-2.0 LICENSE/NOTICE 등 적용 의무 유지 |
| CKEditor OSS 및 해당 결합 코드 | 독립 앱/빌드/제공 경계; GPL-2.0-or-later에 해당 시 GPLv3 선택 경로 검토. Apache-2.0은 GPLv2-only와 비호환, GPLv3 결합 가능성은 실제 전이·결합·고지 조건 확인 필요 |
| 회사 운영 SDK 및 계열사/외주/외부 제공 | 독립 앱이라는 사실만으로 면제되지 않음. 동일 법인 내부 이용, 브라우저 번들 제공, 공개 repo/GHCR 배포, 수정 소스 제공 의무 각각 검토 |

- D8: Owner가 직접 저작권과 MIT 공개 권한을 확인했다. 자체 공통·허용적 코드에 루트 MIT LICENSE를 적용하고 제3자 원문·고지 및 별도 라이선스 경계를 유지한다. D9: CKEditor는 공개 소스 기반 GPL 준수 독립 비교 앱으로만 허용한다. 독립 lock/build/origin과 명시적 중립 데이터 교환을 적용하고, 실제 결합 범위·GPL 버전/호환성·대응 소스·빌드 방법·제3자 고지·브랜딩을 #28 및 실제 제공물에서 확인한다. 기술 격리는 GPL 면제 아님. 운영 SDK 결합, 사내 운영 제공, 상용 기능, GHCR/운영 배포는 승인 범위 외. 루트 [LICENSE](../../LICENSE)는 Owner의 자체 코드만 적용하며, future CKEditor 디렉터리의 해당 결합 소스는 실제 적용 GPL LICENSE/SPDX/NOTICE·대응 소스 제공을 명시해야 한다. 제3자 라이선스를 변경하지 않는다. D8은 제3자 권리/회사 코드/제공물 전체의 법무 승인 아님.
- CKEditor는 self-host OSS, 해당 조건에서 `licenseKey: 'GPL'`, Powered by CKEditor 표시 유지. 무료 상용 플랜과 GPL 배포 구별.
- Tiptap 상용 Pages/고급 Office, CKEditor premium/상용 LTS/무료 상용/Cloud, Univer Pro import/export/chart/pivot/print/collaboration, paid/trial/상용 SaaS 기능 제외. 실제 버전의 분류는 설치본과 공식 문서로 다시 검산.
- #9/#14/#19의 CKEditor 해당 결합/제공 조건이 불명확하면 BLOCKED. 권리자/회사 정책 및 필요 시 법무 검토를 요청하고 승인된 비교 범위만 진행. 법적 적합성을 확정한 문서가 아니다.
- 후보별 package/license inventory: exact package/version, integrity/upstream tag/commit, direct/transitive, LICENSE/NOTICE, SPDX, modified/conveyed/네트워크 제공 조건, premium 제외 목록, SBOM, 검토일·결과·미확정 사유. 실제 lockfile에 기반하며 제품군 수준 표와 구분한다.

## 4. 폐쇄망 및 공개 보안
승인된 연결 환경에서 npm tarball/integrity, target OS/arch optional/native 바이너리, Playwright 브라우저, 폰트/locale/worker 및 NOTICE/SBOM 확보 후 승인된 registry 또는 오프라인 cache로 반입. 깨끗한 오프라인 설치/빌드/실행과 runtime 외부 egress 0 검증. 취약점/라이선스 scan은 승인 환경 또는 최신 offline DB로 수행. localhost/HTTPS Clipboard API 및 사내 HTTP 제약 확인, DRM/보안 우회 금지. PUBLIC GitHub에는 합성 fixture 및 허용된 정제 결과만 보존.

## 5. 검증 및 후속
#2: 최초 검증 기준과 Owner 결정/출처 기록, 공통/DOC-A 격리 기술·OSS 검증 근거 및 분리된 후보 gate 확정. #26/#27/#28의 실제 편입 AC는 면제하지 않는다. #3에서 실제 허용 root lock과 공급/고지 및 폐쇄망 검증; [Owner FINAL](https://github.com/planner77/bm_webeditor/issues/2#issuecomment-7293952152) 수용 완료. [#2](https://github.com/planner77/bm_webeditor/issues/2)의 CLOSED 확인 후 #3/#4 착수 가능; #26~#28 편입 gate 유지.
### 5.1 최초 검증 결과

- 승인된 exact 버전으로 Linux/WSL2 strict peer·engines 설치, lock 무결성 및 4후보 최소 Vite/Chrome 실행을 확인했다. 공통·DOC-B·SHEET-B의 격리 타입 검사에는 exact React 타입 devDependency 보완이 필요하다. 별도 진단에서 `@types/react@19.3.3`와 `@types/react-dom@19.3.0`를 명시해 통과했다. D1 최초 기준은 유지한다.
- FortuneSheet가 요구하는 `uuid@^8.3.2`에 수정 릴리스가 없고 npm audit가 보안 권고를 보고했다. Univer의 `ot-text-unicode@4.0.0`는 ISC/MIT 원문 불일치, `react-remove-scroll-bar@2.3.8`는 exact 고지 미확정이다. CKEditor 62개 tarball의 GPL 2 이상 선택 경로를 확인했으며 실제 결합·제공 범위와 회사 공개·라이선스 권한은 확인 대기다. [전이 검증 보고서](ISSUE_2_DEPENDENCY_VALIDATION.md).

#3: 독립 app/build/mount/dispose, #4: 계약/fixture, #5: 저토큰 runner. 후보별 실동작/성능 및 실제 Excel은 후속 Issue에 연결한다. 주요 설계 변경은 새 ADR 또는 superseding 기록 및 관련 Issue/commit 링크로 보존.

## 6. 공식 조사 근거
2026-11-30 제안의 공개 근거(설치 검증 아님):
- [Node 24.22.3](https://nodejs.org/en/blog/release/v24.22.3), [Vite npm](https://www.npmjs.com/package/vite?activeTab=versions), [plugin-react](https://www.npmjs.com/package/@vitejs/plugin-react?activeTab=versions), [React](https://www.npmjs.com/package/react?activeTab=versions), [TypeScript](https://www.npmjs.com/package/typescript?activeTab=versions), [Vitest](https://www.npmjs.com/package/vitest), [Playwright](https://www.npmjs.com/package/@playwright/test).
- [Tiptap tag React](https://github.com/ueberdosis/tiptap/blob/v3.35.1/packages/react/package.json), [TOC](https://github.com/ueberdosis/tiptap/blob/v3.35.1/packages/extension-table-of-contents/package.json).
- [CKEditor 최초 검증 tag](https://github.com/ckeditor/ckeditor5/blob/v49.1.0/packages/ckeditor5/package.json), [D11 B 기준 tag](https://github.com/ckeditor/ckeditor5/blob/v49.2.0/packages/ckeditor5/package.json), [integration](https://github.com/ckeditor/ckeditor5-react/blob/v12.0.0/package.json), [licensing](https://ckeditor.com/docs/ckeditor5/latest/getting-started/licensing/license-and-legal.html), [activation](https://ckeditor.com/docs/ckeditor5/latest/getting-started/licensing/license-key-and-activation.html).
- [Univer preset tag](https://github.com/dream-num/univer/blob/v1.6.2/presets/packages/preset-sheets-core/package.json), [scope](https://www.univer.ai/pricing/), [RxJS](https://www.npmjs.com/package/rxjs).
- [FortuneSheet React](https://github.com/ruilisi/fortune-sheet/blob/v1.0.4/packages/react/package.json), [Core](https://github.com/ruilisi/fortune-sheet/blob/v1.0.4/packages/core/package.json).
- [GNU GPL FAQ](https://www.gnu.org/licenses/gpl-faq.html), [Apache GPL compatibility](https://www.apache.org/licenses/GPL-compatibility.html), [GitHub licensing](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/licensing-a-repository).

## 7. D8~D10 변경 결정 — 후보별 admission (2026-12-01)

[D8~D10 Owner 결정](https://github.com/planner77/bm_webeditor/issues/2#issuecomment-7293538266). 이전 D1~D7/최초 검증 결과의 이력 보존. D10 후보별 편입: 4개 후보·2×2 평가 목표는 유지하되, Foundation의 기본 설치·공유 lock·import·번들·정상 실행/평가에는 적합성이 확인된 scope만 포함한다. 최초 scope는 공통 도구와 DOC-A(Tiptap); #3에서 실제 exact lock과 전체 보안/라이선스/NOTICE·오프라인·build/runtime gate를 다시 검증한다. DOC-B(#28), SHEET-A(#27), SHEET-B(#26)는 엔진 없는 상태 안내 shell/중립 계약만 허용한다. 해당 gate 해소·Owner 수용 전에는 기본 lock, 정상 설치/import/mount/번들/실평가/공개 제공 금지; 승인된 비공개 격리 진단만 허용한다. 차단 후보의 실검사를 PASS/N/A/0점으로 바꾸지 않으며, 보안 FAIL은 그대로 유지한다.

| 범위 | Foundation admission | 실제 편입 증거/선행 |
| --- | --- | --- |
| 공통/DOC-A | 승인된 초기 구현 범위; 기존 probe PASS, 제품 lock NOT TESTED | #3 실제 exact lock/strict peer·engines/audit/license/SBOM/NOTICE/clean offline/build/egress/mount 검증 |
| DOC-B CKEditor | BLOCKED (실제 GPL 경계/고지) | [#28](https://github.com/planner77/bm_webeditor/issues/28) 완료·Owner 수용; 독립 lock/build/origin 및 실제 제공물 재검증 |
| SHEET-A Univer | BLOCKED (라이선스 2건) | [#27](https://github.com/planner77/bm_webeditor/issues/27) 완료·Owner 수용 |
| SHEET-B FortuneSheet | FAIL (보안), admission BLOCKED | [#26](https://github.com/planner77/bm_webeditor/issues/26) 완료·Owner 수용 |

#3 Hub/공통 shell, #4 neutral fixture/schema, #5 runner는 미편입 엔진을 참조하지 않는다. #9/#10/#11 및 그 소비자·조합의 실제 엔진 기능은 해당 편입과 기존 선행 gate 이후만 가능. #18~#22는 승인된 부분 범위만 병행; 전체 AC 완료 또는 추가 Owner 승인 전 종료 금지. 최종 #23/#24/#25 및 2×2 선정 gate 유지. 임의 fork/override, audit 제외, GPL 의무 면제, 후보 영구 제외/대체 또는 미측정 점수 변경은 이 결정으로 승인되지 않았다. 기술 조사·상태/문서 반영은 운영 제공이나 배포가 아니다. [실행 계획](../exec-plans/active/PLAN.md).


## 8. #3/#4 Foundation 실제 구현 범위

D1 승인 버전과 D10 편입 범위에서 공통 도구와 DOC-A를 구현했다. 현재 DOC-A 최소 문단은 React 화면에서 Tiptap OSS core, pm, StarterKit의 공개 API를 사용한다. 편집기에 필요한 범위의 exact lock을 별도로 검증했다. 나머지 세 후보에는 Hub의 편입 조건 안내가 있다. #2의 진단 이력은 별도로 유지한다. [실제 #3/#4 검증](FOUNDATION_VERIFICATION.md) · [runtime 고지](../../THIRD_PARTY_NOTICES.txt).

### 8.1 Foundation Owner FINAL

[#3 Owner FINAL](https://github.com/planner77/bm_webeditor/issues/3#issuecomment-7298570062), [#4 Owner FINAL](https://github.com/planner77/bm_webeditor/issues/4#issuecomment-7298570696) 수용 완료(2026-12-01). 실제 종료 상태는 [#3](https://github.com/planner77/bm_webeditor/issues/3), [#4](https://github.com/planner77/bm_webeditor/issues/4)의 원본을 따른다. 두 이슈 CLOSED 확인 후 #5 착수 가능. #26~#28 OPEN/후보별 편입 gate 유지. [검증 결과](FOUNDATION_VERIFICATION.md). 공통/DOC-A의 실제 Linux lock 및 최소 구현·검증은 수용되었으나 제품 비교/제공 적합성과 다른 후보의 보안·라이선스 의무는 별도다. GPL 독립 lock/build/origin/대응 소스·고지 및 후보별 편입 AC 유지. 운영 SDK·GHCR/운영 배포 미승인.


## #28 독립 GPL 앱 제공 경계 재검토 (2026-12-07, 승인 전 제안 이력)
[CKEditor GPL admission 설계·증거](CKEDITOR_GPL_ADMISSION.md) · [Work Packet](../exec-plans/active/ISSUE_28.md). 49.2.0 stable 및 React 12.0.0 source 확인; 49.1/49.2 grant 동일. D1 49.1.0 유지, 49.2.0 별도 승인 후보. GPL-3.0-or-later 결합 앱 제안, 독립 comparators/doc-ckeditor/ lock/build/origin, root closure 금지, neutral JSON 파일 교환, 실제 대응 소스/고지/recipient/rebuild 확인. Root MIT 및 제3자 원문 유지, 기술 분리만으로 GPL 면제 주장 금지. Owner/권리/실제 graph·제공 검증 전 DOC-B BLOCKED. #26/#27과 평가 기준 유지.

<!-- bm-issue-28-owner-design-D11-D13 -->
## Owner DECISION — D11 B / D12 A / D13 A (2026-12-07)
[Issue #28](https://github.com/planner77/bm_webeditor/issues/28) Owner가 다음 설계 방향을 승인했다. **DESIGN_APPROVED / ADMISSION_BLOCKED / DRAFT_NOT_VERIFIED**, OWNER_FINAL 또는 라이선스 적합성·정상 앱 제공 승인이 아니다.
- D11 B: DOC-B의 #28 이후 기준을 ckeditor5@49.2.0 + @ckeditor/ckeditor5-react@12.0.0으로 변경한다. 모든 CKEditor 엔진 계열 패키지는 호환되는 해당 exact version, 별도 버전 체계의 React/integrations-common 등은 실제 exact lock으로 확인한다. 이전 D1의 49.1.0은 #2 실제 조사/실패 이력으로만 보존; 현행 DOC-B 실행·검증 명령에 사용하지 않는다. 49.2.0의 TableRowResize/새 행·열 서식 개선을 F03 NATIVE 비교에 공식 OSS 기능으로 검증한다. 기능 지원/점수 미확정; 동결 fixture/criteria/anchor/분모, NATIVE/EXTENDED 분리, 480분 누적 한도 유지.
- D12 A: 자체 DOC-B 결합 앱의 GPL-3.0-or-later 적용 경로를 검증한다. CKSource의 GPL-2.0-or-later 원문·COPYING.GPL 및 각 제3자 고지 보존, 자체 결합 코드의 실제 범위·권리·호환성과 GPLv3 전문/SPDX/NOTICE/대응 소스 제공 절차를 검증한다. Root MIT 유지; 제3자 라이선스 재부여/법률 적합성 확정/상용 키·premium/운영 SDK 승인 아님.
- D13 A: 동일 저장소의 독립 패키지 comparators/doc-ckeditor/ (root workspaces apps/*, packages/* 밖), 독립 lock/build/Origin/저장소 및 명시적 중립 JSON 파일 교환. 기존 apps/doc-ckeditor/ 예정 경로를 대체한다. #9/#14/#19의 native/extended/integration 파일 소유 경계는 이 경로로 이전한다. Private isolated probe는 gate 전 root 밖에서만, 실제 패키지 생성/정상 runtime 및 공개 제공은 별도 수용 후. Root lock/import/bundle/Docker context 및 runtime 미편입, 공유 DOM·RPC·상태·직접 import 금지. 기술 격리는 GPL 의무 면제 아님.
- 실제 I28-V01~V11 및 AC 4개, D8~D10/#26/#27/#28 Gate, #9/#14/#19/#30/#31/#23/#24/#25 해당 선행, AUTH_POLICY=EXISTING_ONLY 유지. GPL key, 브랜딩, actual exact license/SBOM/NOTICE/SRI/전체+prod audit/offline/build/egress, 대응 소스·수령자 접근·재현 검증, 필요 권리자/법무 검토 및 별도 Owner FINAL 필수. 운영/GHCR/새 라이선스 부여/후보 선정 미승인.

실행 원본: [#28 GPL 설계](CKEDITOR_GPL_ADMISSION.md) · [Work Packet](../exec-plans/active/ISSUE_28.md). D11은 DOC-B의 D1 버전만 변경하며 다른 후보/툴체인/평가 계약은 그대로다. #2 최초 49.1.0 증거를 새 49.2.0 결과로 수정하지 않는다.
