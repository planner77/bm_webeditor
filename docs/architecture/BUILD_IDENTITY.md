# BUILD_IDENTITY — Issue #32 상세 설계 (DRAFT_NOT_VERIFIED)

[Issue #32](https://github.com/planner77/bm_webeditor/issues/32) · [Work Packet](../exec-plans/active/ISSUE_32.md) · [AGENTS](../../AGENTS.md) · [DESIGN](../../DESIGN.md)

## 1. 현재 상태와 결정

base 9b8cff705bdf1998c8ebfdd654f3f07eda6f7da0. 루트와 두 앱 package.json의 version 0.1.0, DOC-A @tiptap/core 3.35.1. 기존 Workspace topbar는 모든 FeedbackWorkspace와 DOC-A 로딩/오류 화면에 공통 적용된다. vite.foundation.mjs writeBundle에서 feedback-build.json의 build와 index/assets 해시를 저장한다. scripts/local-feedback/context.mjs verifiedBuild는 clean Git SHA 또는 UNKNOWN, previewBuild는 자산 검증 후 SHA 또는 UNKNOWN을 반환한다. 현재 Dockerfile은 COPY . . 및 BM_SOURCE_REVISION을 이용하며 빌드 후 marker.build를 다시 쓰고 OCI version을 0.1.0으로 하드코딩한다. #23의 digest/비루트/host network/영속 계약은 유지한다.

- D32-01: 제품 버전 원본 root package.json; 앱 manifest/lock의 실제 제품 version 정합성 확인, 내부 패키지 @bm/ui 등의 별도 version은 제품 버전과 다름. engineVersion은 DOC-A의 exact lock/실제 패키지 manifest와 비교. Hub는 null(화면에서 해당 없음); 미편입 엔진은 표시/로드하지 않음.
- D32-02: 기존 build marker+asset 검증을 확장하는 단일 metadata generator; buildInfo와 feedback build가 동일 SHA를 사용. 앱 버전/engine/SHA/buildMode 각각 독립 의미. 외부 조회·현재 원격 main/latest 추정·시간 기반 가짜 SHA 금지.
- D32-03: Workspace 상단 우측의 작은 버전 버튼 및 상세 팝오버; 공통 UI를 재사용하되 #28 GPL 독립 경계에 대한 결합 강제 금지. NATIVE/EXTENDED 구현 동일 UI; 본문·출력물에는 삽입하지 않음.
- D32-04: 현재 0.1.0 유지, exact SHA 및 latest만 연결 가능(Owner 정식 게시/latest 명시 요청); 별도 SemVer 번호/태그 변경은 추가 승인. 기존 immutable digest/rollback 보존. 제품 버전이 동일해도 SHA로 구분. 운영 배포 미승인.

## 2. 메타데이터 계약 (schemaVersion 1)

| 필드 | 의미/검증 |
| --- | --- |
| schemaVersion | 숫자 1 |
| app | HUB 또는 DOC-A; 미편입 후보 추가 금지 |
| productVersion | canonical SemVer(최대 128자), 루트 manifest 원본 |
| sourceRevision | 소문자 40 hex nonzero SHA 또는 UNKNOWN; clean source provenance가 필요 |
| buildMode | development 또는 production (preview는 production artifact의 serve 방식이지 새 build mode 아님) |
| engineVersion | HUB null / DOC-A exact SemVer 또는 UNKNOWN(로컬 진단만) |

[순수 검증기](../../scripts/build-info.mjs)는 형식과 expected equality만 검사하며 실제 provenance/asset 무결성을 증명하지 않는다. 공개 객체는 필드 allowlist, 임의 URL/경로/host/자격증명/환경 변수 원문/시간/사내 자료 금지. 런타임 I/O 및 실제 출처 확인은 아래 통합으로 검증한다.

## 3. 빌드/런타임 통합 권장 구조

1. build config 초기화 시 루트 productVersion을 읽어 workspace manifest/lock과 검증. DOC-A engineVersion은 pin 및 실제 lock과 설치 버전이 일치하는 경우만 사용. Hub에 engine import 금지. production local clean Git SHA 또는 UNKNOWN; release archive는 Git archive commit ID와 외부에서 검증한 BM_SOURCE_REVISION을 동일한 빌드 입력으로 전달, git 존재 시 clean SHA와 불일치 거부. BM_PRODUCT_VERSION은 OCI ARG 검증용으로 root version과 정확 일치; caller가 임의 version을 결정하지 않는다. Docker runtime stage에 동일 ARG 명시. .git이 없다는 사실만으로 임의 SHA를 신뢰하지 않으며 실제 archive provenance·CLI/label/digest 비교로 보강.
2. Vite가 동일 객체를 compile-time 기대값과 hashed asset(예: assets/bm-build-info.json)으로 생성. 기존 writeBundle의 assets hash 목록에 포함. feedback-build.json의 build도 같은 sourceRevision으로 한 번만 기록; Docker 후처리 덮어쓰기 제거. 기존 marker 형식·feedback payload 호환 유지. local dirty 빌드는 UNKNOWN으로 실행 가능하되 정식 release gate 실패. 생성 시 확장 metadata를 index/assets와 함께 검증. 본 경로는 후보안이며 기존 빌드 graph 경계와 checker 영향 검토 후 구현한다.
3. 기존 previewBuild/artifactHash를 재사용하거나 공통 검증 함수를 도출하여 marker.build, hashed build-info, app, package version/lock, asset 해시를 교차 확인. 파일 경로 allowlist, 중복/누락/변조/비정상 값 및 stale build 거부. 이전 marker에 새 metadata 없음은 이 기능에서 UNKNOWN/확인 불가; 이전 제품의 rollback 경로는 유지. 로컬 preview에서는 불확실 상태를 명시, 정식 container startup/smoke/게시 gate에서는 비정상 입력 즉시 실패. 무결성 검사는 서명/공급망 인증을 대체하지 않음.
4. same-origin read-only GET 전용 작은 JSON endpoint 후보(/api/build-info/v1), 기존 Vite feedback middleware의 host/origin/fetch-metadata 방어와 no-store/nosniff 재사용. GET 이외, query/path encoding, wrong origin/host, forwarding 등의 거부를 검사; 요청 입력/DB/session/credentials/외부 호출 없음. 기존 feedback session/queue/auth 보안 약화 금지. dev는 실행 source 변경 가능성을 고려해 확인되지 않은 revision UNKNOWN(현재 feedback 기본 UNKNOWN 유지); 실제 clean source를 증명하지 않으면 exact SHA 주장 금지. dev 제품/엔진도 확인 가능한 실제 manifest/lock만 사용.
5. Workspace는 compile-time 기대값과 same-origin 검증 응답을 대조해 현재 로드된 artifact와 다른 stale 응답을 정상 표기하지 않는다. pending/invalid/error/network failure 시 버전 확인 중/확인 불가, 불확실 SHA/engine UNKNOWN; 확인하지 못한 값을 이전 캐시로 대체 금지. 응답 실패는 편집·저장 동작을 방해하지 않는다. 실제 release 검증은 fail closed. UI는 한 번의 로컬 fetch(필요 시 팝오버 재확인)만 사용; polling·telemetry·원격 호출 없음.
6. 기존 feedback target.build/engineVersion은 현재 계약 유지(실제 DOC-A, Hub의 후보 선택이 엔진 실행을 의미하지 않음). preview의 정상 metadata SHA와 feedback 저장/등록 값 동등성 검증. dev UNKNOWN 및 기존 draft/receipt 스키마 변환 없음.

## 4. UI_POLICY_RESULT — 설계 목업, 실제 캡처 아님

변경 전: BM Web Editor | 문서 비교 | 시트 비교 | 통합 비교 | 결과 | 피드백

변경 후: BM Web Editor | 문서 비교 | 시트 비교 | 통합 비교 | 결과 | 피드백 | v0.1.0

상세 팝오버(예시): 제품 버전 0.1.0 / 앱 Benchmark Hub / 빌드 production / Revision 실제 40자 SHA / 엔진 해당 없음. DOC-A는 실제 Tiptap engineVersion 별도. 로딩, 잘못된 route, 편입 대기 shell에서도 제품 정보를 표시하고 실제 미실행 후보에 엔진 값을 부여하지 않는다. invalid metadata는 확인 불가.

UX-01: SHA 상세에만. UX-02: 기존 --control 36px, coarse 44px; 보조 글자 12~13px 제안, token과 contrast 유지. UX-03: heading 및 본문 불변. UX-04: topbar 기존 flex/grid와 gap token 정렬, 좁은 폭에서 wrap/재배치하여 global overflow 0. UX-05: button accessible name/expanded/controls, Enter/Space, Escape, focus 복원; 실제 UI에 맞는 nonmodal popover 또는 dialog 사용. UX-06/09: selection/IME/undo/draft/native menu·feedback 영역 비간섭. UX-07: 390/768/1024/1440/1920 및 long KO/EN/VI/40자 SHA wrapping. UX-08: 모든 허용 앱 동일 명칭. 실제 Chromium dev/preview와 fine/coarse pointer 검증 필수. 표준 DESIGN의 향후 변경을 다시 확인.

## 5. Release transaction / cleanup

현재 실제 배포 예제는 #23 승인 digest sha256:b1928ef9ea46501746f18076378e9fc7fb96d230def91a6dcd892776fe373e9d (base .env.example); 이것이 현재 registry latest라는 주장 아님. Codex가 실제 registry alias/digest/architecture와 prior receipt 확인. pinned Node/npm, strict lock, admission, license/NOTICE/SBOM, npm all/prod audit와 기존 image scan 기준, FULL exact 및 실제 Docker+negative smoke 통과 후 clean exact source 일반 FF main. 검증한 이미지에 ghcr.io/planner77/bm_webeditor:sha-<exact SHA> immutable tag 게시. 해당 태그가 존재하면 동일 digest인지 확인, 다르면 중단. digest로 실제 pull하여 OCI labels, image ID, version 화면/feedback, 비루트·read-only·영속/restart/offline smoke를 확인한다. 통과한 동일 digest만 latest alias로 연결 후 재조회/pull. 실패하면 latest 변경하지 않고 기존 digest 보존; alias 변경 뒤 검증 실패는 기존 검증 digest로 복구(동시 tag writer 없는지 확인) 및 사건 기록. 실제 운영 볼륨과 컨테이너 변경/삭제 금지. docs-only receipt 커밋은 코드 이미지 source SHA와 명시 구분; README/#23/#32/.env.example에 검증 digest와 source/OCI version, platform, receipt, rollback 명시. .env 실제 파일·volume 이름·고정 포트 보존; Compose config/isolated disposable volume 검증. GHCR 및 latest 승인 범위 Hub/DOC-A뿐. #26~#28 candidate files/dependencies/build context가 제공물로 유입되지 않도록 negative check; #28 실제 V07 실패 해결을 이 Issue의 PASS로 간주하지 말 것. 단일 writer로 필요한 변경을 별도 조율.

정리: git worktree list --porcelain, status --porcelain, untracked/ignored data·receipt·local branch commit·stash 및 ancestry 확인. 이슈 전용으로 직접 만든 clean temporary worktree/폴더, 정확히 식별된 임시 컨테이너·빌드 tag만 삭제. 검증 evidence, failure ledger, rollback digest/image, .env, .local, SQLite, named volume, 다른 Issue 작업 폴더, unmerged/dirty worktree 보존. git clean -xfd, docker system prune -a --volumes, down -v, 강제 worktree 삭제 금지. handoff branch 삭제는 검증 source 통합 및 명시적 필요 확인 후(기본 보존). 삭제 목록/미삭제 이유를 기록.
