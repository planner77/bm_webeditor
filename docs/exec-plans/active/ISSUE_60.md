# [#60](https://github.com/planner77/bm_webeditor/issues/60) BM Solo 소유자 비밀번호 하한

## 계획 및 결정

- 기준 main `c2b6490cd76b9084e43fd92362eb8fe93d97c0cb`, 선행 [#59](ISSUE_59.md). Owner가 최소 12자와 로컬 운영 교체를 요청했다. 기존 0.4.0 배포본은 16자 미만이면 기동을 중단한다. GHCR·버전 발행·종료는 승인 범위 밖이다.
- HIGH. 하한 완화로 추측 위험이 커진다. 긴 무작위 값 권고, Origin과 로그인 횟수 제한, 쿠키 정책을 유지한다. 운영 인증값은 로컬 보호 설정에만 둔다. 로컬 이미지로 재생성하면 이전 세션이 종료된다. 기존 이미지로 복귀 시 해당 이미지가 수용하는 비밀번호도 함께 복원해야 한다.
- workflow_mode=LOCAL_ONLY, execution_mode=SINGLE. Codex(GPT-6, effort 미표시)가 solo 서버·테스트·문서와 로컬 운영 설정 담당. 단일 검증 조건 변경이라 단일 작성자로 진행한다. UI_POLICY_RESULT=N/A, 화면 변경 없음. 비교 후보·모드, 실 Excel, IME 및 벤치마크에 영향 없음.
- REUSE_DECISION · 서버의 기존 기동 조건과 환경 변수, Compose 제어 파일을 재사용한다. 설정 우회나 별도 인증 경로를 추가하지 않는다.
- TEST_LIFECYCLE_REVIEW · [회귀 목록](../../REGRESSION_INDEX.md)과 #33·34·59 이력 확인. 기존 긴 값 인증·로그아웃·권한·복구 검사를 유지하고 [서버 테스트](../../../solo/test.mjs)에 합성 경계값만 추가한다.
- AC1 누락·빈 값·11자 거부, 12자 허용. AC2 기존 긴 값과 인증 보호 확인, 정적·오프라인 빌드·회귀·Chromium 및 격리 Docker 복원 검사. AC3 일반 fast-forward 이후 백업·복구 확인, 동일 이미지로 로컬 전환, 이전 인증 거부와 새 로그인·준비 상태 확인. 데이터·스키마·버전·의존성 변경 없음.
