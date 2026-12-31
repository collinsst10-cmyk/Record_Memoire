# 심야 승강기 · 주민을 덮쳐 무는 장면과 달려오는 떼 (캐릭터팀 7)
- 켜는 곳은 `data.js` 의 `bite` · `horde`(지금 둘 다 false). 층 줄은 무는 장면 `"B:mover"`, 떼 `"Z:"`. 둘 다 그 층에 이 줄 하나만 둠. 한 판에 하나씩이면 충분하고, 같은 판의 `H:mover` · `M:echo:tail` 과는 겹치지 않게.
- 때와 자리는 `js/bite.js` · `js/horde.js`, 장면은 `game.js` 의 `bite()` · `horde()` · `swarm()`. 못 닫으면 `caught("bite")` · `caught("horde")`.
- 그림 `img/who/bite-0~5` · `z-glass` · `z-girl(-b)` · `z-check(-b)` · `z-old` 는 163-4 · 164-1 · 165-1 · 166-2 · 167-2 를 `python3 scripts/elevator/bite.py 그림폴더 assets/elevator/img/who` 로 구움. 옛 z-dad 등 여덟 장과 horde.py 는 지움. 이미 어둡게 구운 그림이라 haze 로 다시 굽지 말 것.
- 좀비 몰래 구하기(sneak.js)도 bite-0~5 를 씀. 너비/높이 bite-0 2.85 · 1 .662 · 2 · 3 .995 · 4 · 5 .672, 높이는 `EV.bite.H`.
- `f.wide` 덮친 순간 버튼 판까지 덮음(stage.js), `sheer` 토한 피 사이로 얼굴이 보임(marks.js), 손자국 `pale` 옅게. 소리 hrun · hglass · hcue · p_horde · retch 를 `sound.js` 의 OFF 에서 뺌.
- 바탕은 화면팀 1 의 1ded84ff(108판). 390x844 에서 닫기 · 못 닫기 확인. 휴대폰에서는 해 보지 않음. 생명력 · 함께 하기 판과는 아직 합치지 않음.
