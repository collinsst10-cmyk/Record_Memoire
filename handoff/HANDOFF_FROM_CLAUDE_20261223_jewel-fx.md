# 주얼 컬렉터 손맛 (v6.14.1) — Claude

- 요청: 사용자 「밤동안 작업해놓으면 좋은거 다 해놔」 → 컬렉터 효과음 · 연출 · 둘이 할 때 재미.
- 새 파일: `assets/js/jewel-fx.js`(JJ.jewelFx — 실제 녹음 겹치기 · fly/pop/bump/bubble/count), `assets/css/jewel-fx.css`.
- 고친 파일: `views/jewel.js`(grab → draw → animate, banner, say/openEmo, botChat, buyCls 「하나 더」, 끝 화면 전적 · 장면 · 보석비, 배경음악 창), `jewel-sync.js`(emote · onEmote, `memoire-game/jewel-emo` 한 칸).
- 판정 · 저장 구조는 그대로. 배경음악은 `JJ.capitalSound.bgm`(캐피탈과 켜고 끔 · 곡 공유).
- 확인: test-jewel · check.sh 통과, 미리보기 혼자 한 판 끝까지 · 두 탭 온라인(말풍선 · 내 차례 띠). 실제 두 휴대폰 · 소리는 준호 확인.
