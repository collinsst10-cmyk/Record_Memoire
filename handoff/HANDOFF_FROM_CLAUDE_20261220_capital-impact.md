# CAPITAL 필드 가운데 정렬 · 타격감 (v6.1.9)

- 요청(사용자 2026-12-20): 「게임 카드들 가운데 정렬 · 카드 꺼낼 때 타격감 · 2,3장 쌓이면 팍 파팍 · 완성 성취감」.
- 바꾼 파일: `views/capital.js`(groups: `is-hit` · `data-hit` 1~3 · `is-new` · 불꽃/빛살 조각), `capital.css` 맨 아래 블록, `capital-sound.js`(pak · papak · set 보강).
- 가운데 정렬은 필드 양 끝 auto 여백 — 넘치면 0 이라 fitFields 폭 맞춤은 그대로.
- 확인: check.sh, 미리보기 `?preview#play--demo` 휴대폰 가로 · 아이패드 가로. 실제 두 기기 소리 · 느낌은 준호 확인.
