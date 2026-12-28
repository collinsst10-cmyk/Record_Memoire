# CREW MARBLE 긴장감 올리기 (v8.0.19)
- 숫자는 모두 `assets/marble/js/economy.js`: `tollBase`(앞 · 뒤 면 차이), `pair.toll`, `nature.toll` · `premium.toll`, `macau.stake · least`, `early`(초반 제한), `luck`(역전 찬스), `acquire.rate`.
- 새 규칙: 초반 제한(engine.js `early`, 창의 `pend.max`)과 역전 찬스(`lucky`, `pend.up`, 통행료 효과 `luck`, chance-fx.js `take`). 마카오는 맞힌 뒤 「받고 끝내기 / 4배 도전!」 두 단추. 배수 2 · 4 · 8 은 글자 그림이 있어 그대로 둠.
- 규칙 시험의 고정 숫자에 새 항목을 더함(`scripts/marble/fixed-numbers.js`). 서버 복사본은 `sync-marble.mjs`.
- 남은 것: 실제 휴대폰 · 두 사람 온라인 확인은 안 함.
- **v8.0.22 에서 바뀜**: 위의 역전 찬스(`luck` · `lucky` · `pend.up`)는 없앰(사용자 「너무 대놓고 편드는거 아니가?」). 대신 모두에게 같은 후반전 `late`(황금카드부터 · 마카오 올인). 뒤진 사람만 돕는 규칙을 다시 넣지 말 것.
- v8.0.23: 3 · 4명 경기만 돈을 늘림(「4명 게임할때 돈이 너무 부족하다」). 1:1 은 `pair` 라 그대로. 숫자 비교는 RULES.md 「자동 대전 12」.
