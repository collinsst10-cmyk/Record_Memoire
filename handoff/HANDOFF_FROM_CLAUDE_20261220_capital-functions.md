# CAPITAL 유료 판정 서버 (v6.1.8) — Claude · claude/capital-functions

- 사용자 「유료로 바꿔」「폰으로 설정할 수 있게」: Cloud Functions callable `capital`(functions/index.js · judge.js, 규칙은 capital-core 복사본 — sync-capital.mjs 가 같이 복사 · 확인).
- 꺼진 채로 들어감: `capital-config.js` `functions: false`. 사용자 설정(CAPITAL_유료_설정_안내.md 1~4) 뒤 함수 배포 확인 → true 로 바꾸는 작은 PR.
- Code.gs `capital` 에 op `handover`(넘기기 · back 되돌리기) · `notify`(푸시) · 넘긴 뒤 `moved` 거절. 스크립트 속성 `capital_moved`.
- deploy.yml 에 `functions` 작업 추가(비밀값 `FIREBASE_SERVICE_ACCOUNT` 없으면 건너뜀) — 배포 워크플로 변경이라 사용자 승인 필요.
- 검증: functions/test/judge.test.js 8개 · test-capital 29개 · check.sh. 실제 함수 배포 · 지연 시간은 미확인(사용자 설정 뒤).
