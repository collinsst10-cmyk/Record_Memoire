# 심야 승강기 · 좀비 몰래 주민 구하기 (Claude, 기획팀 7)
- 바꾼 것: `assets/elevator/js/sneak.js`(새로), `game.js`(N 층 · 문 닫을 때 빼기), `stage.js`(주민 그림 이름), `data.js`(`sneak: false` · 실패 문구), `index.html`, 그림 `img/who/sn-*` · `bite-4 · 5`, 굽는 코드 `scripts/elevator/sneak.py`
- 확인: 휴대폰 세로 크기 로컬에서 태움 · 들켜서 간신히 태움 · 두고 닫음 · 노말 몰아내기 · 하드코어 끝. 새 그림체 판(5b2yn8)의 stage.js · 주민 그림과 섞어서도 돌아감. 실제 아이폰 · 소리 · 두 사람이 같이 하기는 확인 못 함
- 남은 것: 씹는 소리(`A.chew(y, x)` 가 있으면 저절로 씀), 층 자리, 5b2yn8 과 합치기(생명력과 겹치는 곳이 많아 화면팀 1이 함)
