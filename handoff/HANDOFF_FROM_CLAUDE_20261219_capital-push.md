# HANDOFF · Claude · 2026-12-19 · CAPITAL 대전 신청 푸시 알림 (v6.1.3)

- 무엇: 대전 신청(→ 받는 사람) · 수락(→ 신청한 사람) 때 사이트가 닫혀 있어도 휴대폰 알림. Firebase Cloud Messaging(무료) + Apps Script 가 보냄. RTDB 규칙 변경 없음.
- 파일: `assets/js/capital-push.js`(단추 · 안내 창 · 토큰), `assets/capital-push-sw.js`(서비스 워커, 범위 assets/ — 배포가 assets/ 만 올림), `assets/css/capital-push.css`, `Code.gs`(`capitalPush` 요청 · `capPushNotice_` · `capPushSend_`, `capital_` 은 잠금을 푼 뒤 보냄), `views/capital.js` 머리 1줄.
- 사용자 할 일: `CAPITAL_설정_안내.md` 4절(스크립트 속성 `CAPITAL_PUSH_KEY` · `CAPITAL_PUSH_SA`, 기기마다 켜기). 아이폰은 홈 화면 앱에서만.
- 미검증: 실제 푸시 도착(실기기 · 운영 로그인 필요 — 준호 담당). 미리보기는 안내 창만 확인.
