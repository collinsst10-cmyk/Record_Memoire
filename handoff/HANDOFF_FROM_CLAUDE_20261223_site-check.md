# 사이트 전체 점검 (v6.14.1 · 2026-12-23 · Claude)

- 게임 JS · CSS 32개는 게임을 열 때만 받음: `lazy.js`, `index.html` 의 `data-lazy`, `router.js` 의 render. `.cap-alert`(대전 신청 알림) CSS 는 `capital.css` → 늘 받는 `capital-push.css` 로, 탭바 일곱 칸 맞춤은 `nav-menu.css` 로 옮김(게임 CSS 에 다른 메뉴용 규칙을 넣지 말 것).
- 조안코안 뜨개 스와치는 화면을 먼저 띄운 뒤 한가할 때 그림(`knit-art.js`).
- 줄 바꿈: `JJ.date.dot` 등 날짜에 끊기지 않는 빈칸, `text-wrap: pretty`(base.css), 「·」 줄은 `JJ.ui.midDots`.
- 정렬: `.pg-sec` 양옆 2px 여유(카드 선 잘림), 결혼준비 · 가족일기 · 마지(ChatGPT 화면 — 모양만) · 일정 주간 · 타임라인 · 맛집 · 카페 · 조안코안 휴대폰 배치.
- 확인: 69개 주소 × 휴대폰 두 크기 · 아이패드 가로 · PC 미리보기, 오류 0. 로그인 뒤 확인은 사용자.
