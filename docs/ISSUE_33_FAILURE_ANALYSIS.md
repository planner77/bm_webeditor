# #33 · 실패 및 미검증 원장

[작업 환경·검증 지문](exec-plans/active/ISSUE_33.md) · 2026-12-20 · BM Solo · 합성 입력

| ID | 조건 및 최초 관측 | 대응·재검사·잔여 위험 |
|---|---|---|
| I33-F01 | AC5 Git 직접 clone TLS 인증 경로 실패(128). 관리자 설정 페이지 비로그인 404 | GitHub 연결로 main과 파일·권한 확인. #2·#32 설정 확인 근거를 보존. 설정 실시간 독립 조회 불가 |
| I33-F02 | AC5 npm install --offline에서 레지스트리 메타데이터 누락, 임시 lock에서 unist 버전·플랫폼 선택 패키지 불일치 | 캐시의 정확한 tarball과 무결성 정보로 중첩 의존성과 Linux x64 도구를 고정. npm ci --offline 및 npm ls 성공. 타 플랫폼 빌드 미지원 |
| I33-F03 | AC5 시스템 Chromium 및 Playwright 기본 실행 파일 부재(1) | 별도 오프라인 Chromium을 CHROMIUM으로 지정. browser.py 5개 폭 통과. 실제 Windows IME·Excel은 #24와 별도 현장 검증 |
| I33-F04 | AC5 격리 작업 폴더에 루트 LICENSE가 없어 tar 생성 실패 | 원격 MIT 원문을 작업 폴더에 확보한 뒤 재생성, 독립 환경에서 실행 및 E2E 통과 |
| I33-N01 | AC4 실제 사내 모델·CA 및 Nginx HTTPS 연동 NOT TESTED | 합성 모델 검증만 완료. 운영 전 소유자가 비민감 문서로 실제 응답·연결과 외부 읽기 링크를 확인한다 |
| I33-F05 | AC5 Git 객체 생성 후 최초 commit API에서 Tree SHA does not exist(422) | ref 변경 전 중단. 트리 조회에서 solo 하위 트리가 로컬과 일치함을 확인하고 원본 tree SHA 기준으로 구성해 재검증한다. 결과는 #33 참조 |
