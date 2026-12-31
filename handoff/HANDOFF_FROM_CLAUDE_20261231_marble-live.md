# CREW MARBLE 상대 화면 같이 보기 (v9.3.0)

- 요청: 「상대방 화면도 볼수있게해줘 예를들어 주사위 누르는거랑 마카오 화면이랑」(사용자 2026-12-31).
- 보이는 것: 주사위 막대(누름 · 밖으로 빼기 · 놓은 자리), 땅 사기 · 짓기 · 인수에서 고른 것, 마카오 판돈 · 도전 · 덮개, 비행기 · 올림픽 · START · 찬스 대상 · 팔 땅에서 가리킨 칸.
- 안 보이는 것(미리 보이면 불공평): 다 함께 홀짝 · 방어카드 · 점술가 카드 · 팀 부탁. 예전처럼 「고민 중」.
- 구조: `assets/marble/js/live.js` 머리말. `marble/live/{방}/{사람}` 에 마지막 하나, 규칙은 `database.rules.json`, 방을 지울 때 함께 지움(`functions/marble/index.js`). 게임 판정과는 무관.
- 확인: 에뮬레이터에서 `scripts/marble/live-check.cjs` · `talk-check.cjs` 통과, `alpha-check.cjs` 로 한 판. 실제 휴대폰 두 대 확인은 준호.
