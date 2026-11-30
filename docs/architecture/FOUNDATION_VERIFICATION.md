# #3·#4 Foundation 검증

[#3 Work Packet](../exec-plans/active/ISSUE_3.md) · [#4 Primary Work Packet](../exec-plans/active/ISSUE_4.md) · [ADR-0001](ADR-0001-technology-and-oss.md) · [공통 회귀 Index](../REGRESSION_INDEX.md).

## 실행 명령

```sh
npm ci --strict-peer-deps --engine-strict
npm ls --all
npm audit --json --audit-level=low
npm audit --omit=dev --json --audit-level=low
npm sbom --sbom-format cyclonedx
npm sbom --omit=dev --sbom-format cyclonedx
node scripts/inspect-foundation-licenses.mjs
npm run lint
npm run typecheck
npm run test:unit
npm run test:contracts
npm run test:fixtures
npm run fixtures:validate
npm run build:hub
npm run build:doc-a
npm run verify:admission
```

연결 환경에서 확보한 cache와 브라우저를 가져온 후, clean clone에서 아래 순서로 폐쇄망과 브라우저를 재현한다. 외부 인터페이스나 default route가 없는 실제 Linux network namespace에서 실행한다. Chrome NetLog를 통계로만 수록하며 테스트 artifact는 ignored 경로에 둔다.

```sh
unshare -Urn bash -ec '
  ip link set lo up
  ip -brief addr
  test "$(ip route show default | wc -l)" = 0
  npm ci --offline --strict-peer-deps --engine-strict --no-audit
  npm run build:hub
  npm run build:doc-a
  npm run verify:admission
  npm run test:e2e
  node scripts/check-runtime-netlog.mjs output/playwright/net-preview.json 4173
  BM_E2E_DEV=1 npm run test:e2e
  node scripts/check-runtime-netlog.mjs output/playwright/net-dev.json 5173
'
```

브라우저 반입 시 `PLAYWRIGHT_BROWSERS_PATH`에 검증된 Chromium cache의 절대 경로를 지정한다. 공통 글꼴은 OS에 설치된 시스템 글꼴을 사용한다. 토큰을 앱 빌드에 주입하지 않도록 Vite의 환경 파일 로딩과 사용자 변수 expose를 껐다.

## UI와 적용 범위

문서/시트/통합/결과는 상단 탐색, 후보는 문서·시트 좌측 선택, 실행 상태와 조작은 본문에 두는 Issue #3의 목업을 구현했다. 모바일에서는 후보 선택과 본문을 세로로 쌓는다. 색은 밝은 배경·짙은 본문·청록 focus와 행동을 사용하며 한글과 베트남어는 시스템 글꼴로 표시한다.

| UX | Foundation 확인 |
| --- | --- |
| UX-01 | 표시명과 진단 영역 내부 ID |
| UX-02 | 기본 36 CSS px 및 coarse 44 CSS px 토큰 |
| UX-03 | 페이지/영역 heading의 의미 구조 |
| UX-04 | 편집 작업 면적과 모바일 세로 배치 |
| UX-05~06 | Tab/focus/Escape, 합성 조합 입력, 확인 후 초기화, 초안과 저장 실패 원본 보존 |
| UX-07 | 390/768/1024/1440/1920 CSS px의 줄바꿈, 전역 넘침 및 긴 한·영·베트남어 |
| UX-08~09 | 차단·미지원·빈·오류·읽기 전용 상태, 편집영역의 기본 컨텍스트 메뉴 보존 |
| 후속 | 실제 표·heading outline·편집 명령·피드백, 실제 Windows IME와 Excel, 후보 기능 및 성능 실측 |

실행 근거와 exact fingerprint는 검증 후 이 문서 하단에 추가한다.
