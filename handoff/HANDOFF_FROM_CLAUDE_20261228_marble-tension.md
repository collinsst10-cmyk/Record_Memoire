# CREW MARBLE 긴장감 올리기 (v8.0.19)
- 숫자는 모두 `assets/marble/js/economy.js`: `tollBase`(앞 · 뒤 면 차이), `pair.toll`, `nature.toll` · `premium.toll`, `macau.stake · least`, `early`(초반 제한), `luck`(역전 찬스), `acquire.rate`.
- 새 규칙: 초반 제한(engine.js `early`, 창의 `pend.max`)과 역전 찬스(`lucky`, `pend.up`, 통행료 효과 `luck`, chance-fx.js `take`). 마카오는 맞힌 뒤 「받고 끝내기 / 4배 도전!」 두 단추. 배수 2 · 4 · 8 은 글자 그림이 있어 그대로 둠.
- 규칙 시험의 고정 숫자에 새 항목을 더함(`scripts/marble/fixed-numbers.js`). 서버 복사본은 `sync-marble.mjs`.
- 남은 것: 실제 휴대폰 · 두 사람 온라인 확인은 안 함.
