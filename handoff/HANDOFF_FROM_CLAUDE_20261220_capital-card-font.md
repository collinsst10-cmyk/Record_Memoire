# HANDOFF · Claude · 2026-12-20 · CAPITAL 카드 앞면 글꼴 (v6.1.7)

- 요청: 「카드에 글꼴 이쁘게 · 글자도 조금 커도 될 듯 · 어울리는 걸로 다 바꿔」.
- 바뀐 것: 카드 앞면(부동산 · 액션 · 임대료 · 와일드 · 지폐) 글자만 — 한글 Gowun Batang(이름 700), 영문 · 숫자 Cormorant Garamond 600, 10~20% 크게. 배치 · 색 · 그림 · JS 그대로. `capital.css` 맨 아래 블록 하나.
- 확인: 로컬 `?preview#play--demo` 휴대폰 가로 전후 캡처(`/mnt/project-files/capital/card-font/`), check.sh 통과.
- 추가(같은 PR): 상대 손패 = 판 오른쪽 위 카드 뒷면 부채꼴 + 장 수(`.cap-ohand`), 턴 끝 = 황동 테 타원 메달(`.cap-end`, 상대 차례는 네이비 「상대 차례」), 바탕 = 호두나무 탁자 + 나무 틀 · 초록 펠트 판(`capital.css` 맨 아래 블록들, `views/capital.js` 두 줄).
