# BM Web Editor · 모델 선택 가이드

2026-12-20 기준 · [AGENTS.md §5.1](../AGENTS.md)에서 실행 방식을 먼저 결정한다. 아래 표는 상시 팀 구성이나 성능 실측 결과가 아니다. 실행 환경에서 모델과 추론 강도 지원 여부를 확인하고, 없으면 같은 역할을 수행할 수 있는 가용 모델을 사용한다. 실제 선택과 변경 사유를 Work Packet에 기록한다.

## 역할별 권장 시작점

| 역할 | 모델 | 추론 강도 | 맡길 범위 |
| --- | --- | --- | --- |
| Manager | gpt-6.3-astra | medium | 요구사항 분석부터 설계·직접 구현·통합·최종 검증까지 담당 |
| 구현 지원 | gpt-6.2-sol | medium | 계약이 확정된 독립 모듈, 테스트 코드, 국소 리팩터링 |
| 설계 검토 | gpt-6.3-astra 또는 gpt-6.2-astra | high | 저장 구조, 확장성, 변경 영향과 대안 검토 |
| UI/UX 검증 | gpt-6.1-terra | medium | 브라우저에서 정렬·레이아웃·상호작용 비교 |
| 독립 QA | gpt-6.2-sol 또는 gpt-6.3-astra | medium 또는 high | 구현자가 놓친 AC·경계 조건·회귀 확인. 고위험은 Astra high 우선 |
| 보안 검토 | gpt-6.3-astra | high | 공유 권한, 접근 경계, 민감정보 노출 위험 검토 |
| 기술 조사 | gpt-6.2-sol | medium | 독립 조사가 유익할 때 대안과 출처 비교 |
| 정형 자료 정리 | gpt-6-luna | low | 도구로 처리하기 어려운 대량 분류에 한해 고려 |

같은 모델이라도 독립 검토는 구현에 참여하지 않은 별도 검토자가 수행한다. 이전 세대 모델은 가용성에 따라 대체할 수 있다.

## Manager의 추론 강도

| 강도 | 권장 상황 |
| --- | --- |
| low | 문구 수정, 상태 확인, 단순 문서 동기화 |
| medium | 일반 기능과 제한된 버그 수정의 기본값 |
| high | 결합도가 높은 설계, 복합 회귀, 스키마 변경 |
| xhigh | 여러 모듈에 걸친 데이터 정합성 문제 |
| max | 반복 실패하거나 설계 제약이 충돌하는 문제 |
| ultra | 기존 접근으로 해결되지 않는 예외적 난제 |
| persistent | 장시간 심층 분석이 필요한 특수 작업 |

모든 단계를 순서대로 거칠 필요는 없다. 단독 수행 중 어려움이 생기면 먼저 원인을 좁히고 필요할 때 강도를 높인다. 실행 환경 부족은 강도를 높여도 해결되지 않는다.

## BM Solo 적용 예

- 버튼 높이 수정은 Manager가 직접 구현하고 확인한다. 여러 화면의 시각적 회귀를 분리해 평가할 가치가 있으면 Terra를 검토한다.
- SQLite에서 PostgreSQL로 이전할 때 Manager가 스키마를 관리한다. 독립 QA는 데이터 누락과 복원 증거를 읽기 전용으로 확인한다.
- 정해진 Docker 검사는 도구로 실행한다. 실제 Docker·Windows Excel·IME 검사를 실행하지 못했다면 미검증 상태를 유지한다.

모델 교체 시 같은 유형의 작업에서 경과 시간, 토큰 실측 가능 여부, 중복 작업, 발견한 결함을 비교해 이 문서의 권장값을 조정한다.

## 프로젝트 설정 적용 (#36)

신뢰한 저장소에서 새 Codex 세션을 시작하고 /status에서 [기본 설정](../.codex/config.toml)의 Astra 6.3 medium 적용 여부를 확인한다. 계정별 가용 모델, 클라이언트 버전 및 명시적 실행 옵션을 확인한다. 기본 모델을 사용할 수 없으면 가용 모델을 명시적으로 선택하고 차이를 기록한다.

Manager 단독으로 시작한다. 동시 하위 작업은 최대 2개, 깊이는 1이다. 추가 검토는 순차 진행한다. 자동 위임이 발생하는 추론 모드는 단독 분석에 사용하지 않는다. [역할 파일](../.codex/agents)은 다음 순서로 위 표에 대응한다.

- [bm_implementation.toml](../.codex/agents/bm_implementation.toml)
- [bm_architecture.toml](../.codex/agents/bm_architecture.toml)
- [bm_security.toml](../.codex/agents/bm_security.toml)
- [bm_qa.toml](../.codex/agents/bm_qa.toml)
- [bm_visual.toml](../.codex/agents/bm_visual.toml)
- [bm_research.toml](../.codex/agents/bm_research.toml)
- [bm_classification.toml](../.codex/agents/bm_classification.toml)

일반 QA는 Sol medium, 고위험 검토는 적합한 Astra high 역할을 선택한다. 구현 외 역할의 읽기 전용은 행동 지침이다. 별도 권한 격리가 필요하면 읽기 전용 환경에서 검토한다. 공식 [Codex 역할 설정](https://developers.openai.com/codex/subagents)을 참고한다.
