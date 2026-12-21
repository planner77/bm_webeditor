# #59 · BM Solo 0.4.0 정식 릴리스

[GitHub 원본](https://github.com/planner77/bm_webeditor/issues/59) · [AI 통합 및 운영 이력](ISSUE_50.md) · [검증 방법](../../architecture/SOLO_50_AI_VALIDATION.md) · [이전 정식 버전](ISSUE_48.md)

## 승인과 범위

2026-12-21 KST · 기준 b61548d0c8ee5e598ab99f67b7f94c72abe9341e. Owner가 #50~58을 포함한 0.4.0 버저닝, 비공개 GHCR 게시와 latest 변경, v0.4.0 Git 태그 및 정식 GitHub Release, 문서, 로컬 운영 배포 및 검증, 불필요한 워크트리와 임시 브랜치 정리를 승인했다. 기존 0.3.0과 SHA 태그, 운영 데이터·설정·백업·복귀 증거와 미병합 작업은 보존한다. 정식 이미지의 실행 코드는 운영 중인 2945d6a와 같다. 사용자 수용은 사용 중 발생한 문제를 별도 이슈로 처리한다. 비교 기준이나 후보에는 영향이 없다.

HIGH · LOCAL_ONLY · Manager GPT-6(세부 모델·강도 미제공)가 SINGLE로 분석한 뒤 §5.1에 따라 운영 데이터 보존과 게시 무결성을 독립 검토하기 위해 MULTI로 전환한다. 코드·문서 작성 및 운영은 Manager 단독, QA는 공개 소스와 정제된 절차만 읽는다. UI_POLICY_RESULT 해당 없음. 버전 메타데이터 외 제품 변경 없음.

## AC와 검사 계획

1. 패키지와 lock의 루트 버전만 변경한다. REUSE_DECISION · TEST_LIFECYCLE_REVIEW · #48·#50의 Solo 검증기, 모의 모델, 격리 Docker·Windows 회귀, 공급망 및 SBOM 검사를 재사용한다. linux/amd64 OCI 버전과 revision, 단일 이미지 ID를 확인한다.
2. 원격 권한·보호·ruleset·Actions를 확인하고 검증한 제품 커밋을 fast-forward로 반영한다. SHA 게시와 digest pull 후 격리 검사를 반복한다. 기존 태그 충돌이 없고 0.3.0의 digest가 보존되는지 확인한 뒤 0.4.0과 latest를 같은 manifest에 연결한다.
3. 동일한 제품 커밋에 Git 태그와 정식 Release를 등록한다. 사용·운영 안내, 실패 이력과 실제 실행 증거를 동기화한다.
4. 로컬 기존 v1의 온라인 백업·복호화·격리 복원과 호환성을 검증한다. 중지 후 동결 보관본을 대조하고 동일 볼륨에 고정 digest로 전환한다. 인증·정적 파일·준비 상태·데이터·브라우저·복귀 가능성을 확인한다.
5. 워크트리의 커밋·수정·ignored 자료·복귀 참조를 조사하고 증거를 독립 보관한 후 병합된 임시 작업만 정리한다. 이슈 종료는 별도 수용 단계로 둔다.
