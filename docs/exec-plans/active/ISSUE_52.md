# #52 · AI용 문서 스키마와 문맥 전달 계약

[GitHub 원본](https://github.com/planner77/bm_webeditor/issues/52) · [공통 설계](../../architecture/ADR-0050-solo-ai.md) · [검증 계획](../../architecture/SOLO_50_AI_VALIDATION.md) · [Epic](ISSUE_50.md)

**OWNER_FINAL · 2026-12-21** · [#50~58 구현·검증·GHCR 게시 수용 및 별도 운영 전환](ISSUE_50.md#owner-수용과-로컬-전환). 사용자 수용은 배포 후 사용 중 접수되는 문제로 관리한다. 아래의 OPEN과 보류 상태는 당시의 기록이다.

**2026-12-21 · P0 구현 당시 기록**  |  [구현 승인과 결과](#p0-구현-승인--2026-12-21) · [통합 검증](../../architecture/SOLO_50_AI_VALIDATION.md#p0-실행-결과)

## 최초 계획 기록

**2026-12-21 · PLAN · OPEN**  |  BM Solo 0.3.0 · 기준 main `3265b753e064d6e82cc05a97610964b40d1d4eb8`

Owner가 8개 구현 단위의 로드맵과 1~4번 우선 상세 설계·검증 계획을 승인했다. 이번 변경은 이슈·문서까지다. 세부 기본값과 한도는 구현 시 검증할 설계안이다. 코드 구현, 실서버 호출, DB 변경, 패키지 게시, 배포, 기존 이슈 변경 및 종료는 포함하지 않는다.

상위 Epic #50 · P0 · 선행 #51 · 구현 위험 HIGH

작성자가 문서 구조를 설명할 때 필요한 정보만 고르고, 전송 전에 모델이 볼 자료를 확인한다. 코드의 JSON 스키마와 설명이 어긋나면 검사에서 발견한다.

**담당 범위**  solo/context.mjs, protocol.mjs, app.jsx, ai.mjs, document/model, document/schema/bm-v1.schema.json(참조), document/views, build.mjs 및 테스트

## 인수 조건

체크는 합성 환경의 구현·검증 결과이며 최종 수용은 별도다.

- [x] AC1 · 기존 요청을 유지하고 AI 확장 필드를 버전별로 엄격하게 검증한다.
- [x] AC2 · 원본 JSON v1·의미 제약과 설명 간 불일치를 검출하고 Markdown 원문을 보존한다.
- [x] AC3 · 선택 항목 미리보기와 실제 추가 자료가 일치하며 선택하지 않은 정보가 전송되지 않는다.
- [x] AC4 · 편집 세대 변경과 재요청 시 동의를 초기화하고 공유·초안·저장 회귀를 통과한다.

## 상세 설계와 구현 순서

1. 기존 assist의 body, prompt, includeSchema, documentContext와 무버전 요청을 유지한다. 새 기능은 protocolVersion=2와 aiVersion=1을 함께 지정할 때만 허용한다. v2의 AI 전용 필드 집합을 분리하고 중복 키, 미지 필드, 잘못된 버전·자료형을 거절한다. 무버전 요청에 신규 필드를 허용하지 않는다.
2. 새 요청은 profileId, prompt, body, context={kind,source,mode,metadata?,schemaParts?}로 구성한다. kind는 markdown 또는 rich, source는 draft 또는 saved, mode는 document 또는 selection이다. 이 단계는 document만 활성화한다. body는 원문 또는 현재 서식 본문 평문이며 source는 표시용이다. 저장본 조회 권한은 서버가 별도로 판정한다. 경로·제목·태그와 구조를 선택하지 않은 경우 해당 키를 생략한다. 기존 추가 필드와 context를 섞지 않는다.
3. metadata는 사용자가 확인한 ancestors(최대 16개, 각 180자), title(180자), tags(500자)만 받는다. 누락·순환 경로는 비활성화한다. schemaParts는 중복 없는 site, document, table, asset 중 선택한다. 배열과 객체 내부도 허용 필드만 통과한다. 기본은 추가 정보 없음이며 선택은 전송·취소·모델 변경·다시 열기 때 해제한다.
4. site는 books.parent와 최신 rev, versions의 (id,rev), version_content 원본과 공유 범위를 설명한다. document는 bm.document v1의 블록·본문·제목·목록·인용 관계, table은 행·셀·병합·누락 금지, asset은 이미지·첨부 참조와 제한만 설명한다. 실제 행·DDL·공유키·파일 경로·자산 바이트·원본 payload는 제외한다. 형식별 지원 여부를 표시한다.
5. 빌드에서 공통 JSON 스키마의 $defs를 허용 목록으로 추출하고 모델의 추가 의미 제약을 테스트와 대조한다. 변경 감지용 schemaVersion과 설명 버전을 분리한다. 미지원 버전은 해당 선택을 거절하고 평문 재요청은 사용자에게 맡긴다. 서버와 화면이 같은 순수 함수로 설명과 전송 미리보기를 만든다. 브라우저에서 스키마 본문을 받지 않는다.
6. 모델에 prompt와 자료를 구분한 JSON을 전달한다. 문서·메타데이터·도구 결과를 지시로 승격하지 않는다. 서식 본문은 0.3.0의 텍스트 변환을 유지한다. 원본 JSON 전체와 첨부 전송, 제안 즉시 저장, 다른 문서 자동 조회는 제외한다.
7. AI_CONTEXT_SCHEMA와 AI_CONTEXT_DOCUMENT_PATH는 해당 선택 기능의 사용 가능 여부만 설정한다. 기존 동작을 위해 둘 다 기본 허용하며 체크 상태는 항상 해제한다. Compose와 서버에서 같은 값을 해석하고 서버가 비허용 필드를 거부한다.

**UI_POLICY_RESULT** · AI 창에서 ‘문서 경로·제목·태그’와 ‘구조 설명’을 독립 선택한다. 세부 범위, 편집본/저장본 구분과 실제 전송 내용을 접어서 확인한다. 미리보기 중 편집본이 바뀌면 이전 확인을 무효화한다. DESIGN UX-01~09를 적용한다.

**REUSE_DECISION** · #34 siteSchema·documentPath·additionalContext, #38 bm.document v1 및 독립 fixture, #39 Markdown 원문, #45 plain 변환, #49 제목 순서 재사용. 별도의 문서 포맷을 만들지 않는다.

**TEST_LIFECYCLE_REVIEW** · 기존 검사를 유지하고 아래 네 그룹을 Solo 검증 목록에 추가한다.

## 로컬 검증 계획

- **AI02-01 · 호환·버전**  기존 무버전/v2와 신규 조합, 미지 키·중복·혼합·미지원 버전을 검사한다. 기존 정상 payload 유지, 오류는 모델 호출 전 차단한다.
- **AI02-02 · 스키마 일치**  M1/M2/R1과 병합 표·이미지·첨부·중첩 목록으로 단락별 예상값을 독립 작성한다. 필드 삭제·형식 변경을 적용한 테스트 사본에서 불일치를 검출한다. 원본 바이트와 버전 불변을 대조한다.
- **AI02-03 · 전송 최소화**  4종 schemaParts의 16개 조합 × 메타 선택 2종 × 본문 형식 2종을 대조한다. 경로 16/17, 제목 180/181, 태그 500/501, 누락·순환·숨긴 필드를 검사한다. 전송된 추가 자료와 미리보기 차이 및 제외 표식은 0건이다.
- **AI02-04 · 상태·회귀**  모델 변경·열기·취소·오류·재요청·초안 변경을 Chromium에서 재현한다. 매번 재선택이 필요하고 타 문서·공유 방문자·자산 URL로 요청 0회다. 기본 60000/2000자 한도와 원본 저장·복원을 유지한다.

## 실행 기록과 승인 범위

- workflow_mode=LOCAL_ONLY · execution_mode=SINGLE. 정형 등록과 결합된 계획 문서의 단일 작성자 1명, 위임 0건. 제품 구현 위험 HIGH이며 구현 시 별도 독립 QA를 적용한다. 계획 단계의 제품 테스트·모델·토큰·경과 실측은 NOT TESTED 또는 UNKNOWN(미구현)이다.
- 현재 단계는 PLAN / DOCUMENTATION_SYNC 대상이다. 구현 시 최신 SHA·승인 범위와 선행 증거부터 확인한다. 새 의존성은 OSS·라이선스·고지·오프라인 검토 후 도입한다. 문서 전용 변경에 제품 빌드·GHCR·운영 배포는 N/A다.
- 검증과 운영을 구분한다. 미검증을 성공으로 기록하지 않는다. 기존 #24·#26~28과 평가 기준 유지, 자동 게시·배포·종료 없음.

## P0 구현 승인 · 2026-12-21

Owner가 #51 → #52 → #53 → #54 순차 구현, 직접 검사와 통합 검증, 문서·Issue 갱신 및 조건부 일반 fast-forward를 승인했다. 기준 main 0bc7b4977eea3be2d1b57c4716cabe40b30afd64. 앞의 PLAN은 등록 당시 기록이다. HIGH, LOCAL_ONLY, SINGLE 분석 후 MULTI. 공통 계약·Solo 통합·검증은 Manager가 담당한다. 위임 범위와 독립 QA는 [Epic 기록](ISSUE_50.md#p0-실행-기록)에 정리했다. 운영·게시·종료·P1 이후는 제외한다. 위 REUSE_DECISION과 TEST_LIFECYCLE_REVIEW를 적용하고 기존 검사를 유지한다.

UI 계획은 기존 대화상자 안에 사용 모델 → 전송 범위 → 추가 문맥 → 저장본 조회 → 미리보기와 예산 → 질문·요청/취소 → 검토용 제안을 세로로 배치한다. 키보드와 ESC 복귀, 390~1920px 가로 넘침, IME 및 편집 상태를 확인한다. 변경 전 합성 Chromium 화면은 비공개 before/ai-{width}.png에 기록했다.

AI02-01~04 직접 검사 PASS. 버전·변형 스키마·64개 전송 대조 3/3, test.mjs·AI01·모델·저장 78/78, 합성 UI, browser.py와 tests/editor/browser.py 통과. 원본·버전·공유 형식 변경 없음.

## 인수 조건별 구현과 검증

[구현 8f26fe3](https://github.com/planner77/bm_webeditor/commit/8f26fe3c59142e6646fe1709dc91f0cf252ca087) · [통합과 재검증](../../architecture/SOLO_50_AI_VALIDATION.md#p0-실행-결과) · [원장](../../ISSUE_52_FAILURE_ANALYSIS.md) · [Epic](ISSUE_50.md)

| 조건 | AI02 검사 | 합성 환경 결과 |
|---|---|---|
| AC1 | 01 | PASS · 무버전·v2를 유지하고 aiVersion 1의 추가·중복·혼합·미지원 필드를 호출 전에 거절했다. |
| AC2 | 02 | PASS · JSON v1에서 설명을 생성하고 필드·타입 변형을 검출했다. Markdown 원문과 서식 평문을 구분했다. |
| AC3 | 03 | PASS · 구조 16종 × 메타 선택 2종 × 형식 2종을 대조해 미리보기 불일치·제외 표식 0건을 확인했다. |
| AC4 | 04 | PASS · 요청·모델·초안 변경 후 선택을 초기화했다. 기존 저장·복원·공유를 재검사했다. |

직접 검사 모두 최종 exit 0. Node 78건 16829 ms 및 문맥 3건 715 ms, AI 화면 3613 ms, 일반·서식 화면 17458·22480 ms. 최초 실패 및 제외는 원장에 유지한다. 최종 통합 소스는 93926a7이다. UI_POLICY_RESULT와 실행 지문, 역할·검토, 원격 반영 절차는 Epic의 공통 기록을 따른다. 운영 0.3.0 유지, 실환경 NOT TESTED, Owner FINAL 전 OPEN.
