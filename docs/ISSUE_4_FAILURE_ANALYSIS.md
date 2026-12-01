# Issue #4 실패·차단·미실행 원장

누적 원장. [#4 Primary Work Packet](exec-plans/active/ISSUE_4.md) · [통합 검증](architecture/FOUNDATION_VERIFICATION.md) · [회귀 Index](REGRESSION_INDEX.md).

## 2026-12-01 KST 최초 구현·검사 사건

기준 main `27d566175c199b8e7eb5522d7caefee056682deb`, #3/#4 통합 작업 트리, Ubuntu 24.04/WSL2 x86_64, Node 24.22.3/npm 11.19.1. 개발 중 정확 dirty SHA는 미수집. 최종 재검사 source와 명령은 통합 검증에서 추적한다.

| Failure ID / 환경 | 최초 관찰 및 영향 | 수정·후속 |
| --- | --- | --- |
| I4-F01 · I4-V01/V08 | 최초 통합 typecheck exit 1에서 fixture 가변 파일 key의 TypeScript 추론 실패. 첫 브라우저 검사 실행 전 Node의 JSON import attribute 누락. | 명시 JSON import attribute와 공통 fixture manifest 런타임 검사를 적용했다. [통합 원장](ISSUE_3_FAILURE_ANALYSIS.md)의 I3-F01/F02 참조. |
| I4-F02 · I4-V03/V07 직접 실측 | 실제 Windows desktop Excel 개방/양방향 clipboard와 OS IME 및 후보 성능 NOT TESTED. | 합성 XLSX ZIP/XML 구조·독립 expected와 실환경 절차 문서화. #8~#16 및 #24에서 실측한다. [수동 템플릿](../tests/manual/windows-excel.md). |
| I4-F03 · I4-V05/V06 후보 전환 | #26 FortuneSheet 보안 FAIL/실행 BLOCKED, #27 Univer와 #28 CKEditor 라이선스·실제 실행 BLOCKED. 쌍별 채점·선정 NOT TESTED. | 4 ID·4 조합의 mock harness와 스키마만 검사한다. 실제 결과 생성·편입은 별도 Gate와 Owner 결정 이후다. [#2 원장](ISSUE_2_FAILURE_ANALYSIS.md). |

## 2026-12-01 KST F06 이미지 무결성 사건

- **I4-F04 / I4-V03**. 구현 commit `710e53ce0f81d9b3e331c4aa8276ed62ed4ce3ad`, Ubuntu/WSL2, Python 3.12.3. 추가 PNG 구조 검사 exit 1. 최초 F06 합성 PNG 헤더는 유효했으나 IDAT CRC가 원본과 달랐다. 16×16 합성 RGB PNG와 독립 크기 기대값을 만들고 fixture 검증에 CRC와 압축 해제 길이 검사를 추가했다. fixture byte/manifest hash를 고정한 후 통합 source의 실행을 다시 검증한다.
