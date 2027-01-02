# CREW MARBLE 휴대폰은 늘 가로 (v9.12.6)

- 작업 AI: Claude · 기준 커밋 cecb4d48 · 브랜치 claude/project-thread-1arax0
- 아이폰에는 웹이 화면 방향을 묶는 기능이 없어서, 휴대폰이면 `index.html` 이 `land.html`(틀)로 보내고 틀이 게임을 iframe 으로 담아 화면이 세로일 때 90도 돌려 그림(`js/land.js`). 게임 안에서는 늘 가로라 좌표 · 크기 셈을 고칠 필요 없음. 아이패드 · PC 는 예전 그대로
- 게임 CSS 에서 노치 여백은 `env()` 대신 `var(--sl · --sr · --st · --sb)` 를 쓸 것(돌린 화면에서 방향이 어긋남)
- 글자 칸을 누르면 돌린 동안에는 위에 똑바로 선 입력 칸이 뜸
- 자동 확인(playwright, `navigator.webdriver`)은 틀로 보내지 않음. 틀을 보려면 `land.html` 을 바로 열 것
- 확인 못 한 것: 실제 아이폰(누르기 · 소리 · 음성대화 · 온라인). 캐피탈 딜은 아직 예전 안내 그대로 — 아이폰에서 괜찮으면 같은 방식으로
