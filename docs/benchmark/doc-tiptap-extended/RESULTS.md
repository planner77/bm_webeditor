# Issue #13 DOC-A EXTENDED 관측

[Work Packet](../../exec-plans/active/ISSUE_13.md) · [계획](PLAN.md) · [#8 NATIVE 기준선](../doc-tiptap-native/RESULTS.md) · [#13 실패 원장](../../ISSUE_13_FAILURE_ANALYSIS.md) · [실제 Chromium 검사](../../../tests/e2e/doc-tiptap-extended.spec.ts)

Tiptap 3.35.1, 동결 v1-rev1. FULL `20261203155733-fd49338cbc59`에서 자동 검증 25/25, exit 0, 재사용 0. 합성 엔진에서 관측한 현행 NATIVE와 EXTENDED의 차이를 별도 기록한다. 실제 Windows Excel과 OS IME는 NOT TESTED이며 release gate는 BLOCKED다. 제품 점수·순위·채택은 미측정이다.

- 코드 소스 `8f3ef0921f76cda5ab87fe183e09f243d998bba0` · 출발 원격 main `d237c3fc96ff7bd910121bc5801f8c308aae3b44` · 봉인 `f03c270aedb3838fb02f7a4fc6fa8ab47f8918ca5ca503efe8485daf34845b84`.
- source 지문 `fbae3ac6647ede6b98ce6a695ad11ef5ba173f45d5fad5c50a5f68e4b25b4a60` · lock SHA-256 `6722878df0fcba0d607bd7c3377dcaad5d02b5ea42b4bbae253ab50c3a9ce531` · fixture tree `f64cd1bef1dcaa4ea5b084d601f4206f3ca0672d6bff75eb3b80a7795cc700a9` · criteria SHA-256 `fe4f838fe83736857d8a90ec1b0e8d57a7d24e7930873526b87aad8d2d92b6b9`.
- WSL2 Ubuntu 24.04 / Linux x64, Intel(R) Core(TM) Ultra 7 255H 16 논리 CPU, RAM 15.33GiB, Node 24.22.3/npm 11.19.1 및 Chromium r1255. 동일 환경 지문 `b6e5ae3f6a21baa1c0ecf7d085da92bb03d49e4186e435d55590b75ddc5ea6f2`에서 모드별로 측정했다. [정제된 결과 레코드](RESULTS.json)

## 값·구조·서식과 안전성

| 검증 | 기준선 NATIVE | EXTENDED 합성 관측 |
| --- | --- | --- |
| F01/V03 | 현재 재실행도 24/25 표시값. D2 공백이 빈 값으로 바뀐다. | 25/25 표시값 및 5×5 위치. HTML 유형 표식에 따라 빈 셀·빈 문자열을 구분하고, 공백을 clipboard→화면→HTML 복사→초안 재열기까지 보존했다. |
| F02/V04·V09 | #8의 25 위치/18 anchor 및 구조 편집 관측을 유지했다. | 동일 25 위치/18 anchor, clipboard import 및 3개 span의 HTML 복사, 부분 병합을 가르는 범위 차단, 완전 범위 잘라내기·undo/redo, 로컬 복원 및 분할·행 추가 후 undo를 검증했다. 헤더 의미는 #12 NeutralTable/Excel 출력에서 일반 셀로 전달돼 손실을 표시한다. |
| F03/V05 | 글꼴·굵기·색·밑줄·정렬과 일부 열 너비를 보존했다. 채움·4면 테두리·세로 정렬·wrap·행 높이·숫자 서식 손실은 #8에 기록돼 있다. | DOM에서 채움·4면 테두리·세로 정렬·wrap를 확인했다. 행 높이 28/20px, 열 너비 112/84px가 동결 값을 충족했다. 두 숫자 서식 문자열을 HTML로 전달했다. A2 서식과 Excel에서의 서식 적용은 각각 UNKNOWN과 NOT TESTED다. |
| F04/V06·V09 | 전체 합성 입력은 수식처럼 보이는 리터럴을 안전 차단했고, 안전한 부분에서 자릿수와 표시값을 보존했다. | 전체 15개 표시값, 선행 0·20자리 문자와 1900/1904/UNKNOWN serial을 확인했다. 보호된 리터럴 네 개를 복사했고, 검증된 수식은 캐시 표시값과 손실로만 남겼다. 직접 편집에서 stale metadata를 지우고 undo에서 원래 유형을 복원했다. |
| F05/V07 | CRLF·LF·탭 포함 3칸이 바뀌고 TSV 단독 붙여넣기는 문단을 만든다. | TSV 단독과 일치하는 HTML+TSV에서 8개 표시값과 CRLF·LF·탭·따옴표·Unicode가 일치했다. 충돌한 MIME은 원본 변경 없이 거부했다. |
| V08 | #8의 일반 paste·cut 안전 경계를 유지했다. | 명시 Excel 동작을 거친 trusted paste, 불일치 교체·취소·위조 이벤트 거부, 같은 범위의 교체/undo, 읽기 모드에서 사용 제한을 확인했다. 브라우저 권한 확인 후 붙여넣기 준비 상태를 표시한다. |
| F06/V10 | 의미 제목·개요·일반 서식이 동작했고 일반 cut은 빈 제목을 남겼다. | H1~H6·개요·고유 anchor를 유지하며 제목만 이동하고 빈 제목을 정리하는 명령과 undo를 검증했다. 첨부 관리와 고정 머리글은 미지원이다. |
| V11·V12 | 탭별 NATIVE 1MiB 저장 모형과 기존 회귀를 유지했다. | 32MiB IndexedDB, 별도 탭 namespace·중복 탭 분기·CAS·commit 완료·원본 훼손 방지·정상 초기화를 확인했다. 트랜잭션 중단을 유도했고 quota와 BFCache lifecycle을 합성했다. 5개 viewport, 키보드, Chromium 합성 IME 문자열의 실제 커밋·다시 열기, EXTENDED 피드백 미리보기와 위조 대상 차단을 검증했다. |
| F11/V13 | 5개 위험 HTML·4개 수식 케이스, 과대 입력 및 위험한 기본 복사를 차단한 #8 회귀를 유지했다. | 5개 위험 HTML·4개 수식 metadata와 위험한 기본 복사를 차단했다. Chromium dev/preview NetLog에서 외부 앱 요청 0을 확인했다. |
| V15·V16 | 실제 Windows Excel 양방향·OS IME NOT TESTED. | 실제 Windows Excel 양방향·OS IME NOT TESTED. [수동 절차](../../../tests/manual/windows-excel.md) |

## F10 동일 환경 쌍대 성능

동결 coordinate fixture, 크기·모드별 warm-up 3회. 로드·paste·편집·undo는 Playwright 동작부터 실제 DOM 일치까지, 저장은 로드 시작부터 앱의 commit 완료 안내까지, 복원은 reload 시작부터 나타난 표의 일치까지다. #8 역사 결과의 sessionStorage 호출 시간과 저장 완료 시간은 측정 경계가 다르다. 아래 시간 단위는 ms이며 n=30은 중앙값/p95, n=5는 중앙값/최대다.

| 환경 | 모드 | 크기 | n | 로드 | 붙여넣기 | 편집 | undo | 저장 완료 | 복원 | 새 저장 | 복원 일치 |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| preview | NATIVE | 50×20 | 30 | 81.13 / 111.20 | 103.61 / 168.13 | 25.16 / 37.19 | 29.12 / 46.54 | 88.51 / 120.56 | 220.05 / 344.19 | 30/30 | 30/30 |
| preview | NATIVE | 500×20 | 5 | 347.52 / 430.08 | 1387.35 / 1738.47 | 101.91 / 116.00 | 101.15 / 122.06 | NOT TESTED | NOT TESTED | 0/5 | 0/5 |
| preview | EXTENDED | 50×20 | 30 | 114.24 / 146.57 | 102.74 / 169.27 | 35.14 / 44.04 | 48.28 / 59.12 | 124.97 / 165.66 | 213.88 / 292.96 | 30/30 | 30/30 |
| preview | EXTENDED | 500×20 | 5 | 495.97 / 818.02 | 677.50 / 887.23 | 235.07 / 291.29 | 269.67 / 305.38 | 537.50 / 859.33 | 2007.81 / 2449.13 | 5/5 | 5/5 |
| dev | NATIVE | 50×20 | 30 | 86.31 / 163.41 | 102.44 / 204.82 | 28.15 / 52.23 | 33.30 / 78.62 | 93.19 / 174.96 | 206.70 / 385.96 | 30/30 | 30/30 |
| dev | NATIVE | 500×20 | 5 | 362.98 / 449.50 | 1376.09 / 1960.99 | 106.86 / 134.06 | 113.14 / 161.48 | NOT TESTED | NOT TESTED | 0/5 | 0/5 |
| dev | EXTENDED | 50×20 | 30 | 132.19 / 198.56 | 94.02 / 152.07 | 37.33 / 71.25 | 58.02 / 95.32 | 141.11 / 220.27 | 247.84 / 418.71 | 30/30 | 30/30 |
| dev | EXTENDED | 500×20 | 5 | 464.73 / 563.03 | 579.07 / 661.60 | 220.65 / 274.59 | 246.56 / 293.83 | 511.42 / 615.66 | 2149.94 / 2804.18 | 5/5 | 5/5 |

50×20 paired 편집 p95는 두 모드 및 두 실행 환경에서 모두 100ms 이하였다. 500×20 NATIVE는 1MiB 제한으로 dev/preview 각각 새 저장 0/5, 새 복원 시간은 NOT TESTED다. EXTENDED는 두 실행 환경 모두 새 저장과 새로 열린 표의 일치 복원 각각 5/5였다. preview NATIVE 최대 JS heap 115,426,440B · preview EXTENDED 최대 JS heap 167,659,096B, 복원한 초안 최대 3,203,201B · dev NATIVE 최대 JS heap 117,870,656B · dev EXTENDED 최대 JS heap 187,259,964B, 복원한 초안 최대 3,203,201B.

## OSS 및 로드 경계

`@bm/exchange@1.0.0` workspace edge 한 줄을 추가했다. 기존 parse5 8.1.1(MIT)과 entities 9.0.0(BSD-2-Clause)을 사용한다. 신규 제3자 패키지는 0이며, 설치·SBOM·고지 검사와 전이 라이선스 인벤토리 144개(프로덕션 54개, 미해결 0개), all/prod advisory 0 건을 확인했다.

| 모드 | JS chunk 수 | 모듈 수 | 정적 JS closure(비압축 B) |
| --- | ---: | ---: | ---: |
| HUB | 1 | 33 | 313,759 |
| NATIVE | 3 | 96 | 808,792 |
| EXTENDED | 3 | 129 | 1,027,577 |

Hub/NATIVE closure 및 실제 로드 요청에서 EXTENDED converter는 0이다. 로컬 정확 이미지 `sha256:f4a26a4518fc6083e63c207c2ed40bd4bd320adba90288b992385248908209c9`의 `--network none` smoke에서 CSP, 두 모드 URL 및 asset, non-root queue, Origin/세션 경계를 확인했다. #23의 기존 게시 이미지/태그가 현재 GHCR 원본이다.

## 브라우저 화면 지문

| preview 합성 캡처 | SHA-256 |
| --- | --- |
| `extended-1024.png` | `80fee9c2ff28a4399a82f7ac631808ac6a5348b5b434703163190822d006f483` |
| `extended-1440.png` | `354d2ab971e55045de61cb5c7c88ee8c748a0c47c375b7e9826c358bed00896f` |
| `extended-1920.png` | `c00e7034d0023cbcaa110cfbae04c312f2026192cbc5457cdc647b1f5b160ed8` |
| `extended-390.png` | `70faf26edb15b2ea36d08515002a72abf8f617362ab769bb2f7f9b8bf2df689c` |
| `extended-768.png` | `cc87f94f233846803098b990681daeb38e864126605fdeaf5d1567743184b77d` |
| `extended-f03.png` | `7f8bd4c94e99ec8717f285cd4b8c6aec84f5436b10de21057a6264b77705e671` |

원본 화면·NetLog과 sample별 수치는 비공개 Runner 봉인에 보관한다. 예상 속성 대조·범위·샘플 집계는 [정제된 결과 레코드](RESULTS.json)에서 재확인할 수 있다.

## Owner FINAL 범위 승인

2026-12-04 Owner는 합성 검증과 관측 손실 기록을 #13 반영·종료 범위로 수용했다. V15/V16은 각각 NOT TESTED이며 [#24](https://github.com/planner77/bm_webeditor/issues/24)에서 추적한다. 제품 release gate는 BLOCKED이고 후보 선정은 [#25](https://github.com/planner77/bm_webeditor/issues/25)의 기존 기준을 적용한다. [승인 범위와 영수증](../../exec-plans/active/ISSUE_13.md#11-owner-final-승인--2026-12-04)
