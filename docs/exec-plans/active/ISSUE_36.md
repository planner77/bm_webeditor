# [#36](https://github.com/planner77/bm_webeditor/issues/36) · Codex 설정 적용

- 기준 b277eabb856d861d08a3a4a54f95976ea369a6c9 · Owner 승인으로 #35의 [역할 가이드](../../AGENT_MODELS.md)를 프로젝트 TOML에 적용한다. 원격 반영까지 진행한다. 전역 설정, 제품, 배포, 종료는 제외한다.
- HIGH 실행 설정. SINGLE로 Manager가 전체 설정을 관리한다. 기존 정책을 그대로 사용하고 설정 간 의존성이 높아 위임 0건이다. 세션 모델·추론·토큰 실측 UNKNOWN. UI·제품 검사는 N/A.
- 로컬 Codex 0.172.0-alpha.2 별도 테스트 홈에서 TOML 8개 파싱, 현재 모델 목록 대조, config/read로 기본 모델과 medium, 동시 2, 깊이 1 확인. 내장 목록만으로는 Astra 6.3 확인 불가. 현재 목록에서는 확인됨.
- prompt-input은 샌드박스의 bwrap 네트워크 초기화 제한으로 BLOCKED. 역할별 실호출과 사용자 PC 검증은 NOT TESTED. 원격 확인은 #36에 기록한다.

## #41 선행 호출 증거

[현재 모델·역할 및 후속 독립 검토 기록](ISSUE_41.md)에서 격리 신뢰 설정으로 config/read, model/list와 실제 bm_qa 합성 누락 검사를 수행했다. 역할 지침과 모델을 명시해 호출했다. 사용자 전역 설정이나 자동 역할 적용을 변경하지 않았고 #36 종료는 별도 판단이다.
