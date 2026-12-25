# CREW MARBLE 건물 단계: 작은 건물이 하나씩 (v7.4.2)

- 사용자 요청: 단계마다 조그마한 건물이 하나씩 쌓이다가 랜드마크가 되면 사라지고 미니어처가 등장.
- `scene.js`: `SMALL` = 세 건물의 자리 · 크기, `smalls` = 그리기(새로 지은 것만 차례로 내려옴), `raze(i)` = 작은 건물이 사라짐(Promise). `landmark(i)` 첫 줄이 `await raze(i); delete razing[i];` — 랜드마크 연출을 바꿔도 이 순서를 지킬 것.
- `app.js`: `build` 에서 단계를 미리 올리지 않고 `raise` 에서 올림(창이 열린 동안 새 건물이 먼저 보이던 문제).
- 그림은 기존 `buildings/` 그대로. 실제 휴대폰 확인은 못 함.
