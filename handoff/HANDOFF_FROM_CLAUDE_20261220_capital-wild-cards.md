# HANDOFF · Claude · 2026-12-20 · CAPITAL 와일드 카드 새 디자인 (v6.3.2)

- 요청: 사용자 Wild-V2.zip(두 색 7종 9장 + 만능 1종 2장, manifest 가 엔진 WILDS 와 같음)을 앞면으로. 규칙 · 서버 · 다른 카드 그대로.
- 바꾼 곳: `assets/img/capital/wild/card/wild-*.webp`(600×900) · `wild/all-wild.webp`, `capital-cards.js`(`wild(c)` → card 주소, 파일 이름 = design key), `views/capital.js`(wildFace · allWildFace 에 통째 그림, 실패 시 onActionErr 가 `cap-wd--img`/`cap-aw--img` 를 떼고 코드 앞면), `capital.css` 맨 아래 블록.
- 회전: 첫 색이 위 0°, 놓인 색이 둘째면 `.is-flip` 으로 그림만 180°(손패 · 기록 · 크게 보기 · 고르기 창 모두 같은 face). 고르기 창에서 색 선택에 손 · 초점을 올리면 그 도시가 위로 돌아감(`wildPeek`) — 확정은 서버 값. 만능은 돌리지 않고 글자를 덧붙이지 않음. 메달은 예전처럼 지금 색 도시 그림 + 와일드 금테.
- 둘러보기 판(`#play--demo`) 손패에 와일드(서울 · 공항) · 만능 와일드를 넣고, 와일드(도쿄 · 파리)를 파리로 놓은 기록 한 줄 추가.
- 확인: check.sh · test-capital 30개 통과, 휴대폰 가로 캡처 `/mnt/project-files/capital/v6.3.2/`. 실제 두 휴대폰 확인은 사용자.
