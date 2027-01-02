/**
 * CREW MARBLE — 등급(인형뽑기의 인형 · 캡슐이 함께 씀, 사용자 2027-01-03 「인형 뽑히고 나면 등급 공개하자」 「캡슐 등급도 나누고」 「등급 높은 애들은 나올 확률 낮게해」)
 *   네 등급 n 일반 · r 희귀 · e 영웅 · l 전설. 무엇이 어느 등급인지는 economy.js, 색과 모양은 css/grade.css
 *   CM.grade.of("r") → { name, stars } · badge("r", small) 이름표 HTML · stamp(놓을 자리, "r", { snd, mine }) 도장처럼 쾅 찍힘(다 찍히면 끝나는 Promise)
 */
(function (root) {
  const CM = root.CM, LIST = { n: "일반", r: "희귀", e: "영웅", l: "전설" }, KEYS = Object.keys(LIST);
  const star = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.8l3.1 6.5 7.1.9-5.2 4.9 1.3 7.1L12 17.7l-6.3 3.5L7 14.1 1.8 9.2l7.1-.9z"/></svg>`;
  const of = (g) => (LIST[g] ? { name: LIST[g], stars: KEYS.indexOf(g) + 1 } : null);
  const badge = (g, small) => (LIST[g] ? `<strong class="gr gr-${g}${small ? " is-small" : ""}"><i>${star.repeat(of(g).stars)}</i>${LIST[g]}</strong>` : "");
  const TIME = { n: 260, r: 300, e: 360, l: 460 }; // 찍히기 직전의 조용한 틈까지. 높은 등급일수록 뜸을 들임
  function stamp(host, g, o = {}) {
    if (!host || !LIST[g]) return Promise.resolve(); const at = of(g).stars;
    return new Promise((done) => setTimeout(() => {
      if (!host.isConnected) return done(); host.insertAdjacentHTML("beforeend", badge(g)); const b = host.lastElementChild; b.classList.add("is-stamp");
      setTimeout(() => { if (o.snd) { o.snd("stamp", .4 + at * .08); if (at >= 3) o.snd("gold", .3 + at * .07); } if (o.mine) try { navigator.vibrate && navigator.vibrate(at >= 3 ? [45, 30, 30] : 22); } catch (e) {} b.classList.add("is-hit"); done(); }, 130);
    }, TIME[g]));
  }
  CM.grade = { KEYS, of, badge, stamp };
})(globalThis);
