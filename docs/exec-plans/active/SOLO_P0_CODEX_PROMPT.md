# 로컬 Codex 실행 프롬프트 — BM Solo P0

다음 내용을 로컬 Codex에 전달한다. 대상은 planner77/bm_webeditor 최신 main. Owner 지시: 별도 요청이 없는 한 solo/에 집중하고 이전 비교 평가 작업 중단. 비교 영역의 기존 코드·점수·실패·이슈·#24/#26~28 Gate는 보존하고 신규 평가/후보 편입은 하지 않는다.

1. 기존 로컬 작업/브랜치·환경을 보존하고 최신 origin/main, AGENTS.md, DESIGN.md, 실제 #61/#62/#63/#65 본문 및 [통합 설계](../../architecture/SOLO_61_65_P0.md), [#61](ISSUE_61.md), [#62](ISSUE_62.md), [#63](ISSUE_63.md), [#65](ISSUE_65.md), 회귀/실패 원장을 읽어 실제 source·환경·의존성을 확정하라. EXISTING_ONLY 인증, SINGLE 우선. 필요한 경우에만 분리 근거·범위·실제 모델/effort 기록, 독립 read-only QA 검토.
2. #61 → #62 → #63 → #65 순서로 구현하라. #63·#65 기준 재현은 수정 전 기록. 기존 코드, 계약, 검사 우선 재사용. 새 문서 rich 기본과 명시 Markdown, 기존 모든 rev 보존; 표 끝 문단을 실제 UI에서 탈출 가능하게 하고 읽기 자체로 원본을 바꾸지 말 것. 편집 폭/전체 화면의 의도치 않은 반전 및 포커스/초안 회귀를 해결. Compose는 기존 설정·볼륨·오프라인·보안 정책을 재사용하고 신규 설치와 운영 전환을 분리. 스키마/DB/새 의존성·라이선스 변경 필요 시 Owner에게 먼저 요청.
3. 각 Work Packet의 AC별 케이스를 실제 실행하고 기존 검사 삭제/skip 없이 실패 원장 및 Regression Index 연결. Solo verify.mjs에 신규 검사를 등록하고 최종 exact source로 `cd solo && node verify.mjs --check-schema --v12 --windows`를 지원 환경에서 실행. Windows 불가 시 --windows 제외한 실제 실행과 Windows BLOCKED/NOT TESTED를 명시, Docker 실제 기동/복원과 합성 UI/AI/호스트·기존 성능 검사를 구분. 통합 설계 INT01~05까지 확인. 원문/자격증명/운영 데이터 비공개. 기준과 실제 결과 혼동 금지.
4. README/DESIGN/AGENTS 및 solo/README.md·OPERATIONS.md, 4개 Work Packet, 실패/회귀 원장·필요 ADR을 실제 결과에 맞게 갱신하거나 N/A 사유 기록. 이슈별 완료/미완료 AC와 source/lock/env/fixture/command/exit/증거/elapsed·잔여 위험, Agent·토큰 측정(UNKNOWN 사유)을 기록하라. 로컬 커밋은 이슈별 분리하고 통합 검증 결과를 보고하라.
5. 이번 상세 설계 승인과 Actions 예외는 문서 main 반영 및 4개 이슈 본문 갱신에 한정이다. 구현 후 원격 main 코드 반영/이슈 변경, GHCR/태그/latest/운영 DB 변경·배포·이슈 종료는 별도 Owner 승인 및 AGENTS 원격 쓰기 gate 전에는 실행하지 말라. PR/Actions/원격 CI/자동 Finalizer/force push 금지. 만약 문제나 미검증이 남으면 실제 상태와 다음 작업을 보고하며 중단 지점을 구분하라.
