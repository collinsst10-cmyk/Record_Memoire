# CREW MARBLE 말풍선 (v8.7.2)

- 요청: 음성대화를 못 할 때도 간단히 의사소통 — 내 얼굴을 누르면 짧은 말이 뜨고, 누르면 말풍선. 이모티콘은 빼고 일반 · 놀리기 · 응원하기로 나눔(사용자).
- 구조: `assets/marble/js/talk.js` 머리말. 말을 바꾸려면 `SETS` 만. 보내기는 `net.js` 의 `talk`(`marble/talk/{방}/{사람}`), 규칙은 `database.rules.json`, 방을 지울 때 함께 지움(`functions/marble/index.js`).
- 확인: 에뮬레이터에서 `scripts/marble/talk-check.cjs` 통과(1:1 · 손님 · 방 밖 사람 막힘 · 잦은 보내기 막힘 · 새로고침).
- 남은 일: 실제 휴대폰 두 대 확인은 준호.
