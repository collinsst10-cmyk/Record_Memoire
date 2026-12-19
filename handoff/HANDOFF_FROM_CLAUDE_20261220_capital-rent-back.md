# HANDOFF · Claude · 2026-12-20 · CAPITAL 임대료 6종 · 카드 뒷면 (v6.3.4)

- 요청: 사용자 Memoire-Rent-Back.zip — 임대료 두 색 5종(각 2장) · 만능 임대료(3장) 앞면 통째 + 모든 비공개 카드 공통 뒷면. 규칙 · 서버 · 다른 카드 그대로.
- 바꾼 곳: `assets/img/capital/rent/card/rent-*.webp`(600×900, 파일 이름 = design key) · `card-back.webp`, `capital-cards.js`(`rent(c)` · BACK = webp/final), `views/capital.js`(rentFace 에 통째 그림, 실패 시 onActionErr 가 `cap-rt--img` 를 떼고 코드 앞면), `capital.css`(`.cap-back` · 뽑기 연출 주소, 맨 아래 블록). 예전 `card-back.svg` 는 보관만.
- 확인: check.sh · test-capital 30개 통과, `#play--demo` 휴대폰 가로 · 아이패드 가로 캡처 `/mnt/project-files/capital/v6.3.5/`(손패 · 크게 보기 · 기록 · 선공 고르기 뒷면). 실제 두 휴대폰 확인은 사용자.
