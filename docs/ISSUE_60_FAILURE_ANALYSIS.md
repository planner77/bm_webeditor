# [#60](exec-plans/active/ISSUE_60.md) 실패 기록

- I60-F01 · AC1, BM Solo, Linux x64 Node 24.22.3. 기준 c2b6490에 새 합성 경계 테스트만 추가해 solo에서 `node --test --test-name-pattern='owner password' test.mjs` 실행, exit 1. 12자 하한 안내를 기대했으나 첫 누락 입력에서 기존 16자 안내를 반환했다. 기존 하한이 새 계약의 기동을 차단한다. 운영 0.4.0에 짧은 값을 적용하지 않았다. [검사 코드](../solo/test.mjs).
