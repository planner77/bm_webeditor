# BM Web Editor — 전체 개발 실행 계획

**2026-12-22 Owner 결정:** 이후 별도 요청 전까지 Solo 제품 우선, 기존 비교 평가 일정은 중단/보류(기존 Issue 상태·Gate·증거 유지). [0.6.0 검증과 운영 전환](ISSUE_64.md#060-검증과-운영-전환)을 마쳤다. #66은 후속 표 명령과 메뉴를 위해 열어 둔다. 이전 [0.5.0 검증과 운영 전환](ISSUE_61.md#통합-검증과-운영-전환)을 완료했다. 실행 순서는 [#61](ISSUE_61.md) → [#62](ISSUE_62.md) → [#63](ISSUE_63.md) → [#65](ISSUE_65.md) → [통합 검증](../../architecture/SOLO_61_65_P0.md). [최초 Codex 인계](SOLO_P0_CODEX_PROMPT.md). 아래 비교 계획은 역사적 보존 자료이며 현재 착수 지시가 아니다.

BM Solo AI는 [별도 Epic #50](ISSUE_50.md)에서 관리한다. [모델 설정](ISSUE_51.md)부터 [P0 통합 검증](../../architecture/SOLO_50_AI_VALIDATION.md)까지 순차 진행한다.

BM Solo 제품 작업은 [#37의 의존성 및 검증 계획](ISSUE_37.md)에서 관리한다. 아래 비교 프로젝트의 기존 계획과 분리한다.

상태: #2 CLOSED/D1~D10 유지, #3/#4 Foundation CLOSED 및 #5 Runner Foundation [Owner FINAL](https://github.com/planner77/bm_webeditor/issues/5#issuecomment-7303310411) 수용 완료. #5의 실제 CLOSED 확인 후 #6·#12 기존 선행 조건에 따라 착수 가능. #26~#28 편입 gate OPEN 유지. 후보 제품 실측·최종 선정 전.
관리 원본: [#1](https://github.com/planner77/bm_webeditor/issues/1) (Epic) 및 각 Issue의 최신 본문/댓글/Owner 결정.
설계 기준: [DESIGN](../../../DESIGN.md), 실행 규칙: [AGENTS](../../../AGENTS.md), 프로젝트 진입: [README](../../../README.md).
기준 main: `87fc774c06c44859fc451327a77e31d72d70f2e9`. 이 문서는 등록 시점의 버전 관리된 의존성/범위 지도이며 실시간 상태 원본이 아니다. 실제 착수 전에 GitHub의 최신 상태·AC·의존성·실패 원장과 대조한다.

## 1. 개발 Issue 및 직접 선행 관계

| Issue | 범위 | 직접 선행 | 요구사항/Fixture 참조 |
| --- | --- | --- | --- |
| [#2](https://github.com/planner77/bm_webeditor/issues/2) | [P1-01] 기술·라이선스·벤치마크 판정 계약 확정 | 없음 | R01~R17, 특히 R07/R15 |
| [#3](https://github.com/planner77/bm_webeditor/issues/3) | [P1-02] Benchmark Hub와 허용 후보 독립 실행·빌드 기반 구축 | [#2](https://github.com/planner77/bm_webeditor/issues/2) | R07/R16/R17, DESIGN §3/5 |
| [#4](https://github.com/planner77/bm_webeditor/issues/4) | [P1-03] 중립 데이터 계약·합성 Fixture·독립 Oracle 및 결과 Schema | [#2](https://github.com/planner77/bm_webeditor/issues/2) | R01~R12/R15/R17, F01~F12 |
| [#5](https://github.com/planner77/bm_webeditor/issues/5) | [P1-04] 저토큰 로컬 검증 Runner·실패 원장·회귀 인덱스 구축 | [#3](https://github.com/planner77/bm_webeditor/issues/3), [#4](https://github.com/planner77/bm_webeditor/issues/4) | R17, AGENTS §2~5 / DESIGN §7.1 |
| [#6](https://github.com/planner77/bm_webeditor/issues/6) | [P1-F01] 공통 화면 피드백 UX·로컬 영속 Queue 구현 | [#3](https://github.com/planner77/bm_webeditor/issues/3), [#4](https://github.com/planner77/bm_webeditor/issues/4), [#5](https://github.com/planner77/bm_webeditor/issues/5) | R16, UX-09, DESIGN §5.3 |
| [#7](https://github.com/planner77/bm_webeditor/issues/7) | [P1-F02] Codex 피드백 일괄 처리·GitHub Issue 등록·Receipt | [#6](https://github.com/planner77/bm_webeditor/issues/6) | R16, AGENTS §5.1/6 |
| [#8](https://github.com/planner77/bm_webeditor/issues/8) | [P2-A] Tiptap OSS 문서 편집 NATIVE 구현 및 기준선 | [#3](https://github.com/planner77/bm_webeditor/issues/3), [#4](https://github.com/planner77/bm_webeditor/issues/4), [#5](https://github.com/planner77/bm_webeditor/issues/5), [#7](https://github.com/planner77/bm_webeditor/issues/7) | R01~R04/R07~R09/R12/R16, F01~F06/F10/F11 |
| [#9](https://github.com/planner77/bm_webeditor/issues/9) | [P2-B] CKEditor 5 OSS 문서 편집 NATIVE 구현 및 기준선 | [#3](https://github.com/planner77/bm_webeditor/issues/3), [#4](https://github.com/planner77/bm_webeditor/issues/4), [#5](https://github.com/planner77/bm_webeditor/issues/5), [#7](https://github.com/planner77/bm_webeditor/issues/7), [#28](https://github.com/planner77/bm_webeditor/issues/28) | R01~R04/R07~R09/R12/R16, F01~F06/F10/F11 |
| [#10](https://github.com/planner77/bm_webeditor/issues/10) | [P3-A] Univer Sheets OSS 스프레드시트 NATIVE 구현 및 기준선 | [#3](https://github.com/planner77/bm_webeditor/issues/3), [#4](https://github.com/planner77/bm_webeditor/issues/4), [#5](https://github.com/planner77/bm_webeditor/issues/5), [#7](https://github.com/planner77/bm_webeditor/issues/7), [#27](https://github.com/planner77/bm_webeditor/issues/27) | R05~R08/R11/R16, F01~F05/F07~F11 |
| [#11](https://github.com/planner77/bm_webeditor/issues/11) | [P3-B] FortuneSheet OSS 스프레드시트 NATIVE 구현 및 기준선 | [#3](https://github.com/planner77/bm_webeditor/issues/3), [#4](https://github.com/planner77/bm_webeditor/issues/4), [#5](https://github.com/planner77/bm_webeditor/issues/5), [#7](https://github.com/planner77/bm_webeditor/issues/7), [#26](https://github.com/planner77/bm_webeditor/issues/26) | R05~R08/R11/R16, F01~F05/F07~F11 |
| [#12](https://github.com/planner77/bm_webeditor/issues/12) | [P2/P3-C01] 공통 Excel Clipboard·중립 표 정규화/직렬화 Adapter | [#4](https://github.com/planner77/bm_webeditor/issues/4), [#5](https://github.com/planner77/bm_webeditor/issues/5) | R01/R02/R05/R08/R10, F01~F05/F11 |
| [#13](https://github.com/planner77/bm_webeditor/issues/13) | [P2-C02] Tiptap EXTENDED Excel 양방향 및 표/문서 구조 확장 | [#8](https://github.com/planner77/bm_webeditor/issues/8), [#12](https://github.com/planner77/bm_webeditor/issues/12) | R01~R04/R07~R09/R12/R16 |
| [#14](https://github.com/planner77/bm_webeditor/issues/14) | [P2-C03] CKEditor 5 EXTENDED Excel 양방향 및 표/문서 구조 확장 | [#9](https://github.com/planner77/bm_webeditor/issues/9), [#12](https://github.com/planner77/bm_webeditor/issues/12) | R01~R04/R07~R09/R12/R16 |
| [#15](https://github.com/planner77/bm_webeditor/issues/15) | [P3-C02] Univer Sheets EXTENDED Excel 호환·수식/시트 기능 보완 | [#10](https://github.com/planner77/bm_webeditor/issues/10), [#12](https://github.com/planner77/bm_webeditor/issues/12) | R05~R08/R11/R16 |
| [#16](https://github.com/planner77/bm_webeditor/issues/16) | [P3-C03] FortuneSheet EXTENDED Excel 호환·수식/시트 기능 보완 | [#11](https://github.com/planner77/bm_webeditor/issues/11), [#12](https://github.com/planner77/bm_webeditor/issues/12) | R05~R08/R11/R16 |
| [#17](https://github.com/planner77/bm_webeditor/issues/17) | [P4-01] 중립 Table Exchange·원본 Snapshot·참조 Revision 계약 구현 | [#4](https://github.com/planner77/bm_webeditor/issues/4), [#5](https://github.com/planner77/bm_webeditor/issues/5), [#12](https://github.com/planner77/bm_webeditor/issues/12) | R07/R10, F11/F12, DESIGN §4 |
| [#18](https://github.com/planner77/bm_webeditor/issues/18) | [P4-02] Tiptap × Univer/FortuneSheet 두 조합 통합 검증 | [#17](https://github.com/planner77/bm_webeditor/issues/17), [#13](https://github.com/planner77/bm_webeditor/issues/13), [#15](https://github.com/planner77/bm_webeditor/issues/15), [#16](https://github.com/planner77/bm_webeditor/issues/16) | R07/R10/R16, F12 및 영향 F01~F11 |
| [#19](https://github.com/planner77/bm_webeditor/issues/19) | [P4-03] CKEditor 5 × Univer/FortuneSheet 두 조합 통합 검증 | [#17](https://github.com/planner77/bm_webeditor/issues/17), [#14](https://github.com/planner77/bm_webeditor/issues/14), [#15](https://github.com/planner77/bm_webeditor/issues/15), [#16](https://github.com/planner77/bm_webeditor/issues/16) | R07/R10/R16, F12 및 영향 F01~F11 |
| [#20](https://github.com/planner77/bm_webeditor/issues/20) | [P4-04] 문서 HTML·Markdown·JSON 및 이미지/첨부 연계 비교 | [#13](https://github.com/planner77/bm_webeditor/issues/13), [#14](https://github.com/planner77/bm_webeditor/issues/14), [#17](https://github.com/planner77/bm_webeditor/issues/17) | R12, R07, F06/F12 |
| [#21](https://github.com/planner77/bm_webeditor/issues/21) | [P4-05] XLSX 가져오기·내보내기 OSS feasibility 비교 | [#15](https://github.com/planner77/bm_webeditor/issues/15), [#16](https://github.com/planner77/bm_webeditor/issues/16), [#17](https://github.com/planner77/bm_webeditor/issues/17) | R13(후순위), F01~F05/F07~F09/F11 |
| [#22](https://github.com/planner77/bm_webeditor/issues/22) | [P4-06] PDF·SVG·수동 페이지 구분 및 발표 View feasibility 비교 | [#13](https://github.com/planner77/bm_webeditor/issues/13), [#14](https://github.com/planner77/bm_webeditor/issues/14) | R14(후순위), F06/F12 |
| [#23](https://github.com/planner77/bm_webeditor/issues/23) | [P5-01] 전체 비교 앱 공통 UX·보안·오프라인 및 로컬 배포 검증 | [#18](https://github.com/planner77/bm_webeditor/issues/18), [#19](https://github.com/planner77/bm_webeditor/issues/19), [#20](https://github.com/planner77/bm_webeditor/issues/20) | R07/R16/R17, UX-01~09, F11/F12 |
| [#24](https://github.com/planner77/bm_webeditor/issues/24) | [P5-02] Windows Excel 실환경 왕복·성능·성숙도·비용 비교 및 결과 보고 | [#23](https://github.com/planner77/bm_webeditor/issues/23), [#21](https://github.com/planner77/bm_webeditor/issues/21), [#22](https://github.com/planner77/bm_webeditor/issues/22) | R01~R17, F01~F12, DESIGN §6 |
| [#25](https://github.com/planner77/bm_webeditor/issues/25) | [P5-03] 최종 후보 선정 ADR 및 사내 공통 SDK 전환 계획 | [#24](https://github.com/planner77/bm_webeditor/issues/24) | R01~R17, DESIGN §6.4/9 |

| [#26](https://github.com/planner77/bm_webeditor/issues/26) | FortuneSheet 전이 보안/편입 gate | #2 D10 결정 근거; 독립 조사 | R07/R15, I2-P02 |
| [#27](https://github.com/planner77/bm_webeditor/issues/27) | Univer 전이 라이선스/편입 gate | #2 D10 결정 근거; 독립 조사 | R07/R15, I2-P02 |
| [#28](https://github.com/planner77/bm_webeditor/issues/28) | CKEditor GPL 독립 비교 앱/편입 gate | #2 D8/D9 결정 근거; 독립 조사 | R07/R15, I2-P03 |

선행 Issue는 단순 코드 작성 완료가 아닌 해당 계약·필수 gate·수용 근거의 충족을 의미한다. 후보 미지원/실패 측정과 평가 기능 검증 성공은 구별한다. 실제 환경 차단이나 라이선스 불확실성으로 선행 gate를 충족하지 못하면 무단 우회하지 않는다. Owner가 범위를 조정한 경우에만 미실행/차단·후속 의존성을 명확히 기록해 재계획한다.

## 2. 병행 실행 지도

```mermaid
flowchart TD
  I2["#2 기술/OSS/평가 계약 + FINAL"] --> I3["#3 Hub/허용 앱"]
  I2 --> I4["#4 공통 계약/fixture"]
  I3 --> I5["#5 저토큰 runner"]
  I4 --> I5
  I5 --> I6["#6 피드백 UI/Queue"]
  I6 --> I7["#7 Codex Issue 등록"]
  I5 --> I12["#12 공통 Clipboard"]
  I7 --> I8["#8 Tiptap NATIVE"]
  I7 --> I9["#9 CKEditor NATIVE"]
  I7 --> I10["#10 Univer NATIVE"]
  I7 --> I11["#11 FortuneSheet NATIVE"]
  G28["#28 GPL gate"] --> I9
  G27["#27 Univer license gate"] --> I10
  G26["#26 FortuneSheet security gate"] --> I11
  I8 --> I13["#13 Tiptap EXTENDED"]
  I9 --> I14["#14 CKEditor EXTENDED"]
  I10 --> I15["#15 Univer EXTENDED"]
  I11 --> I16["#16 FortuneSheet EXTENDED"]
  I12 --> I13
  I12 --> I14
  I12 --> I15
  I12 --> I16
  I12 --> I17["#17 Table Exchange/Revision"]
  I13 --> I18["#18 Tiptap × 2 Sheets"]
  I14 --> I19["#19 CKEditor × 2 Sheets"]
  I15 --> I18
  I16 --> I18
  I15 --> I19
  I16 --> I19
  I17 --> I18
  I17 --> I19
  I13 --> I20["#20 문서 Export/첨부"]
  I14 --> I20
  I17 --> I20
  I15 --> I21["#21 XLSX feasibility"]
  I16 --> I21
  I17 --> I21
  I13 --> I22["#22 PDF/SVG/발표 feasibility"]
  I14 --> I22
  I18 --> I23["#23 UX/보안/오프라인"]
  I19 --> I23
  I20 --> I23
  I23 --> I24["#24 실환경 비교"]
  I21 --> I24
  I22 --> I24
  I24 --> I25["#25 Owner 선정/ADR"]
```

위 그림은 가독성을 위해 이미 포함되는 선행 링크를 축약했다. 정확한 직접 의존성은 §1과 실제 Issue 본문을 따른다.

| 그룹 | 병행 가능 작업 | 제한 |
| --- | --- | --- |
| W0 | #2; #26/#27/#28 독립 조사 | 기술/라이선스/rubric/확장 한도 및 후보별 편입 조건; gate 조사는 공통 Foundation 선행 아님 |
| W1 | #3 ∥ #4, 이후 #5 | root config/lockfile과 contracts/fixtures 소유권 분리 |
| W2 | #6 → #7; #12는 #4/#5 뒤 가능 | 피드백 경계·Clipboard 경계 분리, 공통 변경 단일 writer |
| W3 | #8 ∥ 허용된 #9/#10/#11 | #7 이후; #9는 #28, #10은 #27, #11은 #26 완료·Owner 수용 필수 |
| W4 | #13 ∥ #14 ∥ #15 ∥ #16; #17 별도 | 해당 NATIVE 보존 후 #12 연결; #17은 통합 공통 계약 |
| W5 | #18 ∥ #19; #20, #21, #22 | 파일/계약 충돌 방지; #21/#22 후순위 feasibility |
| W6 | #23 | #21/#22와 병행 가능; 합류한 영향 코드 재검증 |
| W7 | #24 → #25 | 동일 실제 Windows Excel 및 최종 exact source, Owner 결정 |

## 3. 구현 운영 및 검증

- **SINGLE 기본.** 병행 가능한 Issue 수는 Agent 수가 아니다. MULTI는 업무 분리/전문성/독립 QA의 실익이 명확할 때만 Manager+Worker 1~2 권장, 더 필요하면 Work Packet에 근거. 순차 처리 또는 2개씩 분리 wave 허용.
- 공통 lockfile/contracts/fixture/Clipboard/Exchange/Hub/feedback 변경은 단일 writer, 후보별 파일 소유권·포트·browser profile·fixture·clipboard/Excel 인스턴스 격리. main 반영은 한 번에 하나, exact-source 및 fast-forward gate 확인. PR/CI/자동 종료 금지.
- #5 결정적 runner를 사용하여 QUICK 개발 검사, VERIFY 최종, 공통/보안/UNKNOWN FULL. 성공 로그 반복 주입 금지, 실패 발췌 및 raw artifact 보존. 같은 exact source/fixture/env에서만 실제 검증 증거 재사용.
- NATIVE/EXTENDED는 독립 실행·결과/비용 보존. 공통 평가 환경 결함과 제품 미지원 분리, 임의 점수/실측/미검증 PASS 금지.
- 실제 Windows Excel 양방향·병합·제목/TOC·필수 수식·저장/복원·한국어 IME·OSS/폐쇄망 필수 gate를 검증. #24는 실제 비교 결과/coverage/미측정 가중치/제약과 정제한 증거만 공개, #25는 Owner가 선정/보류 결정.
- 각 Issue 착수 시 `docs/exec-plans/active/ISSUE_<N>.md` Work Packet 생성, 기존 재사용/실패 원장/회귀 검색, 영향 검사·실제 evidence 및 실패·차단 누적. 해당 파일은 실제 작업 시 생성하며 계획 등록만으로 테스트를 실행했다고 주장하지 않는다.
- 공개 보안 및 라이선스 확인: 실제 사내 문서/clipboard/log/secret 금지, CKEditor GPL 결합·제공 조건 미확정 시 관련 경로 BLOCKED. 로컬 설치/Docker 실증과 GHCR/운영 배포는 구분하고 게시/배포는 별도 명시 승인.

## 4. 요구사항 추적

| 요구 | 주요 책임 Issue |
| --- | --- |
| R01/R02 Excel ↔ 문서 표 | #8, #9, #12~#14, #24 |
| R03/R04 셀 병합·분할/제목·TOC | #8, #9, #13, #14, #24 |
| R05/R06 Excel ↔ 시트/수식/재계산 | #10~#12, #15, #16, #24 |
| R07 저장·IME·OSS·폐쇄망 | #2~#4, #8~#11, #13~#19, #23, #24 |
| R08/R09 셀/문서 서식 | #8~#16, #24 |
| R10 통합/변환 | #17~#19, #24 |
| R11 정렬·필터 등 시트 기능 | #10, #11, #15, #16, #24 |
| R12 문서 출력/첨부 | #20, #24 |
| R13 XLSX 후순위 | #21, #24 |
| R14 PDF/SVG/페이지 후순위 | #22, #24 |
| R15 성숙도/확장 비용 | #2, #8~#22, #24, #25 |
| R16 화면 feedback→Codex Issue | #6, #7, #8~#11, #13~#19, #23, #24 |
| R17 저토큰 검증 | #5 및 모든 구현 Issue, #24 |

## 5. 최초 착수 및 #2 승인 상태

[#2](https://github.com/planner77/bm_webeditor/issues/2) D1~D10 승인(최초 [D1~D6](https://github.com/planner77/bm_webeditor/issues/2#issuecomment-7282401533), [D8~D10 Owner 결정](https://github.com/planner77/bm_webeditor/issues/2#issuecomment-7293538266)). [ADR-0001](../../architecture/ADR-0001-technology-and-oss.md), [CRITERIA v1](../../benchmark/CRITERIA.md), [Work Packet](ISSUE_2.md). D10 후보별 편입: 4개 후보·2×2 평가 목표는 유지하되, Foundation의 기본 설치·공유 lock·import·번들·정상 실행/평가에는 적합성이 확인된 scope만 포함한다. 최초 scope는 공통 도구와 DOC-A(Tiptap); #3에서 실제 exact lock과 전체 보안/라이선스/NOTICE·오프라인·build/runtime gate를 다시 검증한다. DOC-B(#28), SHEET-A(#27), SHEET-B(#26)는 엔진 없는 상태 안내 shell/중립 계약만 허용한다. 해당 gate 해소·Owner 수용 전에는 기본 lock, 정상 설치/import/mount/번들/실평가/공개 제공 금지; 승인된 비공개 격리 진단만 허용한다. 차단 후보의 실검사를 PASS/N/A/0점으로 바꾸지 않으며, 보안 FAIL은 그대로 유지한다. [#26](https://github.com/planner77/bm_webeditor/issues/26) FortuneSheet 보안, [#27](https://github.com/planner77/bm_webeditor/issues/27) Univer 라이선스, [#28](https://github.com/planner77/bm_webeditor/issues/28) CKEditor GPL 실제 제공 경계. [Owner FINAL](https://github.com/planner77/bm_webeditor/issues/2#issuecomment-7293952152) 수용 완료. [#2](https://github.com/planner77/bm_webeditor/issues/2)의 CLOSED 확인 후 #3/#4 착수 가능; #26~#28 편입 gate 유지. #4 oracle/anchor와 #24 실제 환경/성능은 후속 범위. 최종 운영 SDK/DB/Object Storage/배포는 별도 승인.

## 6. D10 부분 착수/완료 분리

#18은 #17/#13과 해당 시트 #15 또는 #16, #19는 #17/#14와 해당 시트 #15 또는 #16(및 GPL 실제 경계) 충족된 조합부터 수행 가능. #20은 #17과 해당 문서 #13 또는 #14, #21은 #17과 해당 시트 #15 또는 #16, #22는 해당 문서 #13 또는 #14부터 부분 착수 가능. 표와 그래프의 기존 전체 완료 선행 집합은 유지하며 미편입 조합/후보의 AC는 미충족으로 남긴다. #23/#24는 허용된 부분 검증/측정은 가능하나 기존 전체 AC 및 최종 #25 gate는 변경하지 않는다. D10만으로 후보 제외/대체/선정/배포를 승인하지 않는다.

## 7. #3/#4 Codex 상세 설계 및 검증 계획 (2026-12-01)

#2 CLOSED 확인 및 D1~D10/후보별 편입 gate 유지. [#3 상세 이슈](https://github.com/planner77/bm_webeditor/issues/3)와 [#4 상세 이슈](https://github.com/planner77/bm_webeditor/issues/4) 본문을 구현/검증 계획 원본으로 하고 [#3 Work Packet](ISSUE_3.md), [#4 Work Packet](ISSUE_4.md)을 참조한다. #4의 최소 wire/공통 데이터 계약 합의와 #3 toolchain bootstrap을 먼저 진행한다. #3 root config/lock 단일 writer, #4 contracts/fixtures writer; #3/#4 종료 순서에 추가 선행 강제 없음. 교차 의존 시 합쳐진 검증 source에서 개별 AC를 검증한 후 일반 fast-forward. #26/#27/#28 OPEN 및 차단 엔진 미포함, 실제 제품 평가/선정 gate 유지. #3 I3-V01~09, #4 I4-V01~08은 예정 검사이며 미실행/미구현 상태. 다음 작업은 로컬 Codex, #5는 #3/#4 모두 완료 후 착수.


## 8. #3/#4 통합 실행

실제 착수 기준 main은 `27d566175c199b8e7eb5522d7caefee056682deb`다. #4 neutral wire 계약을 먼저 정의하고 #3의 앱과 실행 환경에서 소비했다. root package 및 lock은 #3 소유로 관리했다. 구현·검증·Owner 수용 추적은 [#4 Primary Work Packet](ISSUE_4.md), [#3 Foundation Work Packet](ISSUE_3.md)과 [통합 검증](../../architecture/FOUNDATION_VERIFICATION.md)에 있다. #5 정식 runner, #6 피드백, #8 이후의 후보 기능과 편입 gate #26~#28은 해당 Issue에서 관리한다.

## 9. #3/#4 OWNER_FINAL 및 후속 착수 (2026-12-01)

[#3 Owner FINAL](https://github.com/planner77/bm_webeditor/issues/3#issuecomment-7298570062), [#4 Owner FINAL](https://github.com/planner77/bm_webeditor/issues/4#issuecomment-7298570696) 수용 완료(2026-12-01). 실제 종료 상태는 [#3](https://github.com/planner77/bm_webeditor/issues/3), [#4](https://github.com/planner77/bm_webeditor/issues/4)의 원본을 따른다. 두 이슈 CLOSED 확인 후 #5 착수 가능. #26~#28 OPEN/후보별 편입 gate 유지. [#3 Work Packet](ISSUE_3.md) · [#4 Work Packet](ISSUE_4.md) · [검증 결과](../../architecture/FOUNDATION_VERIFICATION.md). 검증 source `8ca7e2486ce6dca30d576ddec8e85faeb00fba23` 및 기존 main `b6013549caf10447353dc61975e0d9eebedd729d`의 실행 증거를 수용했다. #3 I3-V01~09 Linux/Foundation 범위 PASS, #4 I4-V01~08 PASS, 51그룹/220단위·고정 분모 100점 수용. #5만 기존 선행 조건 충족 후 다음 공통 개발 대상이다. #6/#7/#8 이후 기존 선행 관계 유지. #26/#27/#28 편입 Gate 조사/해소는 독립 가능하나 실제 해당 후보의 의존성/번들/실행/제품 평가/제공은 gate 완료·Owner 수용 전 금지. 실제 Windows Excel/OS IME/제품 기능·성능 NOT TESTED, 게시/운영 배포/선정 미승인. 이 기록은 이전 계획/실행 이력과 구별된다.

## 10. #5 저토큰 Runner 최초 설계 및 인계 이력 (2026-12-01)

#3/#4 CLOSED 확인, #5 OPEN/PLAN. [Issue #5](https://github.com/planner77/bm_webeditor/issues/5) · [Runner 상세 설계](../../architecture/VERIFICATION_RUNNER.md) · [Work Packet](ISSUE_5.md). 기존 Foundation 테스트 및 명령, 원장/회귀 ID를 재사용하고 deterministic discovery/impact/DAG/phase/structured report/exact evidence/cache/실패 요약을 구현한다. Node 내장 기능과 기존 도구 우선, SINGLE/단일 writer, #5 자체 HIGH 및 no-reuse FULL·같은 scope의 재사용/효율 비교 검증 필수. I5-V01~12는 예정 검사, NOT TESTED. #26~#28 OPEN/편입 Gate 유지, v1-rev1 51그룹/220단위/100점 기준 유지. #6/#7 및 후보 구현은 기존 선행 조건 이후 진행. 실제 실행/검사 및 Owner FINAL 전 #5 종료 금지.

## 11. #5 OWNER_FINAL 및 후속 착수 (2026-12-01)

[#5](https://github.com/planner77/bm_webeditor/issues/5) [Owner FINAL](https://github.com/planner77/bm_webeditor/issues/5#issuecomment-7303310411) 수용 완료. [Work Packet](ISSUE_5.md) · [실제 검증](../../architecture/VERIFICATION_RUNNER_VALIDATION.md) · [실패 원장](../../ISSUE_5_FAILURE_ANALYSIS.md). 검증 source `789e30daf8e64ea625dece0522d6ae955ff89293`, Codex main `4c576f687cb127cc0b65cd296e2b8c359dcba00c`; I5-V01~11 PASS, I5-V12 Owner 수용 충족. 실제 종료 상태/최종 문서 커밋은 Issue 원본에 따른다. #5 CLOSED 확인 후 #6(공통 피드백 UX/Queue, #3/#4/#5) 및 #12(중립 Clipboard, #4/#5)의 직접 선행 충족; #7과 이후 후보/조합은 기존 선행/편입 gate를 유지한다. 각각 기존 AC 및 위험에 맞는 고유 검사 등록과 정확한 증거가 필요하고 #5 Foundation 영수증만으로 종료할 수 없다. #6·#12의 계획·구현 자체는 별도 Issue 범위. 허용 Linux/WSL2 Runner Foundation만 수용. #26 FortuneSheet 보안 FAIL/실행 BLOCKED, #27 Univer 및 #28 CKEditor GPL 편입·실행 BLOCKED/OPEN 유지. 실제 Windows Excel·OS IME·후보 제품 채점·성능 NOT TESTED. #4 v1-rev1 51그룹/220단위/100점 및 anchor·분모 유지. GHCR/운영 배포·제품 선정 미승인.

## #6/#12 최초 상세 PLAN 및 실행 순서 이력 (2026-12-01)

- #3/#4/#5 CLOSED 확인. [#6 Work Packet](ISSUE_6.md) 및 [상세 설계](../../architecture/FEEDBACK_QUEUE.md); [#12 Work Packet](ISSUE_12.md) 및 [상세 설계](../../architecture/CLIPBOARD_ADAPTER.md). 두 구현은 독립 병행 가능, 공통 registry/cases/docs 정책/lock 단일 writer. 기본 SINGLE, 필요한 독립 read-only 보안 검토 확보.
- #6 schema 먼저 확정→#7 CLI 계약 인계; #6 완료 이후 #7 실제 연동→#8~#11 NATIVE 기준선(후보별 #26~#28 gate). #12는 후보 없이 합성 중립 converter 구현→#13~#16의 각각 NATIVE baseline 및 gate 통과 후 EXTENDED 연결. #17 교환/참조 및 #24 실제 Excel 실측은 기존 선행 관계 그대로.
- 두 이슈는 아직 PLAN/REUSE_REVIEW, 검사/구현/종료 미실행. #4 고정 기준과 후보 편입 gate 유지. 상세 검증 ID I6-V01~10, I12-V01~12를 실제 registry/case에 반영하고 FULL exact 검사. 기존 실패/미검증을 PASS로 변경하지 않음.


## #6/#12 OWNER_FINAL 및 후속 Gate (2026-12-01)

[Issue #6](https://github.com/planner77/bm_webeditor/issues/6) 및 [Issue #12](https://github.com/planner77/bm_webeditor/issues/12)의 승인된 공통 기능 수용. 기존 구현 커밋 `a580d389bd305614ff77e155a5d6da4fe43ca44c` 및 각 Issue의 exact FULL 보고/Work Packet이 근거이며 수동 종료 상태와 문서 반영 영수증은 각 Issue 원본을 따른다. #6→#7 실제 등록, #7→#8~#11 NATIVE, #12→#13~#16 EXTENDED(각 NATIVE와 해당 편입 이후), #17 교환/참조 및 #24 실환경은 기존 선행 관계를 유지한다. #26 FortuneSheet 보안 FAIL/실행 BLOCKED, #27 Univer 라이선스 및 #28 CKEditor GPL 편입·실행 BLOCKED/OPEN 유지. #4 v1-rev1 51그룹/220단위/100점·anchor·분모 및 F01~F12 canonical fixture, NATIVE 기준 유지. 실제 Windows Excel·OS IME·후보별 제품 점수/성능 NOT TESTED; 미편입 shell은 실엔진 PASS 아님. GHCR/운영 배포/제품 선정 미승인(N/A).

[#6 Work Packet](ISSUE_6.md) · [#12 Work Packet](ISSUE_12.md). 기존 평가 단위 및 기존 AC 변경 없음. #7은 #6 CLOSED, #17은 #4/#5/#12 CLOSED 확인 후 착수 가능; #8은 #7 완료가 필요하며 #9~#11의 개별 gate는 그대로다.

<!-- bm-final:F06:2026-12-02 -->
## #7 OWNER_FINAL 수용 (2026-12-02)

[Issue #7](https://github.com/planner77/bm_webeditor/issues/7)의 R16 공통 피드백 등록·중복 방지·receipt/UI 및 EXISTING_ONLY 정책 최종 수용. 검증된 main [ec0c57a](https://github.com/planner77/bm_webeditor/commit/ec0c57afb82883545b49ab66bff9958a859b08b0), [Codex LIVE 및 FULL 증거](https://github.com/planner77/bm_webeditor/issues/7#issuecomment-7337370845), [합성 테스트 #29](https://github.com/planner77/bm_webeditor/issues/29) CLOSED, 실제 등록 1건·추가 POST/생성 0건. #7의 실제 수동 종료는 Issue 원본을 따르며, #8 DOC-A(Tiptap) NATIVE 착수 전 기존 선행 CLOSED를 확인한다. #9/#10/#11은 각각 #28/#27/#26 편입 Gate 및 Owner 수용 전 차단. #26 FortuneSheet 보안 FAIL/실행 BLOCKED, #27 Univer 라이선스 및 #28 CKEditor GPL 편입·실행 BLOCKED/OPEN 유지. F01~F12 canonical fixture, v1-rev1 51그룹/220단위/100점 및 anchor·분모·NATIVE 기준 불변. 실제 Windows Excel·OS IME·후보 제품 기능/조합·성능·점수 NOT TESTED; 합성 shell/계약 및 #29의 성공은 해당 실측의 PASS가 아니다. GHCR/운영 배포/제품 선정 N/A(미승인). [#7 Work Packet](ISSUE_7.md) · [실패 원장](../../ISSUE_7_FAILURE_ANALYSIS.md) · [회귀 Index](../../REGRESSION_INDEX.md). #17 및 다른 Issue의 실제 상태는 각각 원격 이슈 원본을 따르며 이번 수용은 #7에 한정한다.

<!-- bm-final:EXCHANGE:2026-12-02 -->
## #17 OWNER_FINAL 수용 (2026-12-02)

[Issue #17](https://github.com/planner77/bm_webeditor/issues/17)의 R07/R10 중립 Table Exchange·Snapshot·Revision 공통 계약 및 최신 FULL 검증을 최종 수용했다. [검증된 main 3125f3d](https://github.com/planner77/bm_webeditor/commit/3125f3dae6c9762ee1181dd0e9e252045771e23a) · [Codex 최종 결과](https://github.com/planner77/bm_webeditor/issues/17#issuecomment-7339886454). I17-V01~V11 11/11, FULL 25/25, Vitest 103/103, Chromium dev/preview 각 13/13. #17의 실제 종료는 Issue 원본을 따른다. #18은 #17 및 #13과 해당 #15/#16, #19는 #17 및 #14와 해당 #15/#16의 완료·수용 및 각 후보 편입/법적 gate 이후 허용된 조합만 진행한다. #26 FortuneSheet 보안 FAIL/실행 BLOCKED, #27 Univer 라이선스 및 #28 CKEditor GPL 편입·실행 BLOCKED/OPEN 유지. 실제 엔진 조합 #18/#19는 NOT TESTED(해당 후보 편입·NATIVE/EXTENDED·법적 gate 유지). Windows Excel/OS IME #24 및 후보 제품 성능·채점 NOT TESTED. F01~F12 canonical fixture, v1-rev1 51그룹/220단위/100점, anchor·분모 및 NATIVE 기준 불변. GHCR/운영 배포/제품 선정 N/A(미승인). `AUTH_POLICY=EXISTING_ONLY` 유지, 새 자격 증명·GitHub LIVE 등록·자동화 없음. [#17 Work Packet](ISSUE_17.md) · [실패 원장](../../ISSUE_17_FAILURE_ANALYSIS.md) · [회귀 Index](../../REGRESSION_INDEX.md). #18/#19 전체 AC 완료 또는 별도 Owner 범위 변경 전 종료 금지, #24 실환경 선행 관계 유지. 이번 결정은 #17에 한정한다.


## #8 DOC-A NATIVE 상세 설계 및 검증 계획 (2026-12-03)

[#8](https://github.com/planner77/bm_webeditor/issues/8) PLAN; [Work Packet/상세 설계 및 I8-V01~V15](ISSUE_8.md), [미검증 원장](../../ISSUE_8_FAILURE_ANALYSIS.md). 조사 base `eaebdb18359c989d16e8f683ba906193bdbccdbf`; #3/#4/#5/#7 CLOSED, #6/#12/#17 CLOSED 확인. 기존 DOC-A 3.35.1 앱 기반 공식 OSS extension 활성화(정확 설치/라이선스/보안 검증 전), NATIVE clipboard와 #12/#17 EXTENDED/중립 변환 경계, F01~F06/F10/F11 동결 fixture 및 v1-rev1 기준 유지. HIGH, SINGLE 기본, QUICK → exact FULL --no-reuse 및 실제 Windows Excel/OS IME 필수 별도 검증. #8 registry/cases는 구현 시 등록. #26~#28 OPEN/편입 차단, #13은 #8 완료 후, #20/#22/#24/#25 gate 유지. 구현/실측/Owner FINAL 전이며 AC 미체크. 미실측 종료는 별도 Owner 명시 승인 필요. GHCR/운영 배포/선정 미승인. `AUTH_POLICY=EXISTING_ONLY` 유지.


## #13 DOC-A EXTENDED 상세 설계 및 검증 계획 (2026-12-04)

[#13](https://github.com/planner77/bm_webeditor/issues/13) PLAN, [Work Packet I13-V01~V17](ISSUE_13.md), [비교 계획](../../benchmark/doc-tiptap-extended/PLAN.md), [미검증 원장](../../ISSUE_13_FAILURE_ANALYSIS.md). 조사 base `322d99c6d086112040dc24eae9bf134eb87017c2`; #8/#12/#17 CLOSED. #8 Owner 승인 NATIVE baseline/실제 손실 보존, 공식 공개 API와 #12 Clipboard Adapter·#17 계약 재사용. 별도 EXTENDED lazy entry/graph, typed cell/selection/atomic import/export/안전/별도 대형 draft, 8h 후보 특화 active effort/360분 점검/480분 중단. v1-rev1 동결·#26~#28 차단 및 #18/#19/#20/#22/#24/#25 gate 유지. HIGH/SINGLE 기본/QUICK→exact FULL --no-reuse, 실제 Excel/IME I13-V15/V16 필수, #8 이관 승인 자동 적용 금지. #23 게시 baseline은 기존 별도 승인 범위; 새 게시/운영 미승인. 원래 5개 AC 미체크, 구현/검증 전. AUTH_POLICY=EXISTING_ONLY.

### #13 로컬 검증 상태

코드 `8f3ef0921f76cda5ab87fe183e09f243d998bba0`, FULL `20261203155733-fd49338cbc59`, 자동 EXACT 25/25. [Work Packet](ISSUE_13.md) · [쌍대 관측 결과](../../benchmark/doc-tiptap-extended/RESULTS.md). Owner는 #13의 로컬 합성 검증·손실 기록 범위로 main 반영과 수동 종료를 승인했다. 실제 Windows Excel·OS IME는 NOT TESTED 및 #24 추적이며 제품 release gate는 BLOCKED다. #18/#19/#20/#22/#24/#25의 선행 조건, #26~#28 편입 상태와 #23 기존 게시 범위를 유지한다.


### #20 DOC-A 우선 착수 (2026-12-04)
[#20](https://github.com/planner77/bm_webeditor/issues/20) DRAFT_NOT_VERIFIED; [Work Packet](ISSUE_20.md) · [미검증 원장](../../ISSUE_20_FAILURE_ANALYSIS.md). #13/#17 CLOSED, DOC-B #14/#28 BLOCKED. DOC-A NATIVE baseline와 EXTENDED JSON/HTML/Markdown/asset 검증 분리, 8h 누적 한도 및 #24/#25 유지. 후보 probe만 작성, exact runner/브라우저 미실행; 원래 전체 AC 및 편입/종료 Gate 불변.

#20 handoff base rechecked: d1942b9668677d37b62b2090333aea79ef052e1e; #23 Docker Compose example preserved; no main merge.

- #20 DOC-A 로컬 인수 및 구현 기록은 [Work Packet](ISSUE_20.md) 및 [비교 결과](../../benchmark/export/RESULTS.md). DOC-B와 전체 #20 수용은 #14/#28 및 기존 AC에 따라 차단한다.
### 실제 Windows Excel 검증 인계

Owner는 최종 구현 후 [테스트 목록](../../../tests/manual/windows-excel.md#owner-실행-목록)을 실행하고 [#24](https://github.com/planner77/bm_webeditor/issues/24)에 피드백한다. Agent는 기존 합성 회귀를 적용하고 실제 Excel에 대해서는 목록을 작성한다. [#20](https://github.com/planner77/bm_webeditor/issues/20)의 이 문서 변경은 검증 담당과 인계 시점을 기록한다. OS IME·후보 편입·최종 선정 Gate의 적용 범위는 각 Issue와 DESIGN을 따른다.

[#20](https://github.com/planner77/bm_webeditor/issues/20)의 승인된 완료 범위는 DOC-A 자동 검증과 관측 손실 기록이다. DOC-B 문서 파일 비교는 [#30](https://github.com/planner77/bm_webeditor/issues/30)에서 #14/#28 편입 이후 착수한다. 실제 Excel 및 한국어 OS IME 실측은 #24에서 추적한다. [#20 Owner 승인 범위](ISSUE_20.md#owner-승인-범위).

## #22 DOC-A partial design / handoff (2026-12-04)
[Work Packet](ISSUE_22.md) · [Comparison plan](../../benchmark/output/PLAN.md) · [Ledger](../../ISSUE_22_FAILURE_ANALYSIS.md). #13 CLOSED, #14/#28 OPEN; DOC-A draft output-only projection, page boundary and presentation controls, SVG NOT TESTED. Existing #22 AC, W10 and cumulative effort unchanged. Candidate project build/browser/PDF/FULL NOT TESTED/BLOCKED, main/close not approved. #24/#25 and all admission gates retained.

- #22 DOC-A PDF·출력 전용 경계·발표 구현과 SVG feasibility는 [Work Packet](ISSUE_22.md#로컬-인수-및-구현) 및 [결과](../../benchmark/output/RESULTS.md)에 기록한다. DOC-B는 #14/#28 편입 Gate를 따른다.

- 2026-12-07 Owner는 #22의 DOC-A 자동 검증 범위를 수용했다. Windows PDF/IME는 #24, DOC-B 출력·발표는 [#31](https://github.com/planner77/bm_webeditor/issues/31)에서 추적한다. [#22 승인 범위](ISSUE_22.md#owner-승인-범위-및-최신-main-통합-2026-12-07).

- 최신 main을 기준으로 DOC-A FULL `20261206212346-89ce56600ca4` EXACT 25/25를 확인했다. [통합 판정·후속 검증](ISSUE_22.md#최신-main-기준-full-및-통합-판정).

## #32 독립 공통 개선 (2026-12-08)

[#32](https://github.com/planner77/bm_webeditor/issues/32) 인계 당시 OPEN/PLAN·REUSE_REVIEW, DRAFT_NOT_VERIFIED. [Work Packet](ISSUE_32.md) · [설계](../../architecture/BUILD_IDENTITY.md) · [실패 원장](../../ISSUE_32_FAILURE_ANALYSIS.md). 현재 base 9b8cff705bdf1998c8ebfdd654f3f07eda6f7da0; Hub/DOC-A NATIVE/EXTENDED 제품·실제 build 식별, #23 승인 범위의 검증 및 Owner 요청에 따른 수동 GHCR/latest. 후보 편입 의존 없음, #23 전체 AC와 #26~#28, #24 실환경/평가 조건 유지. 순수 helper/테스트 초안만 구현, 실제 UI/build/Docker/FULL/게시/종료 NOT TESTED/미수행. SINGLE, 공통 파일 writer 직렬화, #28 결합/제공 범위 미변경. 신규 SemVer tag/운영 배포 미승인.

- 2026-12-08 게시 시점의 #32는 GHCR_DIGEST_VERIFIED였다. FULL `20261207234521-43f72f266b5c` EXACT 25/25와 OCI version 0.1.0, exact SHA 태그 및 latest 동일 digest를 확인했다. [#32 검증·게시 영수증](ISSUE_32.md#6-최종-검증과-게시-영수증). #23 전체 조건, #24 실환경 평가 및 #26~#28 편입은 해당 계획을 따른다.

- 2026-12-09 Owner 승인으로 #32 로컬 운영 배포 및 검증을 완료했다. [배포·복귀 영수증](ISSUE_32.md#7-로컬-운영-배포-및-owner-final) · [수동 종료 상태](https://github.com/planner77/bm_webeditor/issues/32).
