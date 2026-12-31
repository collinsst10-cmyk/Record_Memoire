# 심야 승강기 · 주민을 덮쳐 무는 장면 (캐릭터팀 7)
- 층 줄 `"B:mover"`, 켜는 곳 `data.js` 의 `bite`(지금 false). 때와 자리는 `js/bite.js`, 장면은 `game.js` 의 `bite()`.
- 그림 `img/who/bite-0~5.webp` 는 163-4 · 164-1 · 165-1 을 `python3 scripts/elevator/bite.py 그림폴더 assets/elevator/img/who` 로 구움. 좀비 몰래 구하기(sneak.js)도 같은 이름을 쓰므로 너비 비율이 바뀐 것을 맞출 것: bite-0 2.85 · bite-1 .662 · bite-2 · 3 .995 · bite-4 · 5 .672, 높이는 `EV.bite.H`.
- 확인(390x844): 일찍 닫기 · 달려올 때 닫기(유리에 부딪혀 피) · 못 닫기 모두 정상. 소리와 실제 휴대폰은 확인하지 않음.
- 생명력 · 함께 하기 판과는 아직 합치지 않음. 못 닫으면 caught("bite").
