/**
 * CREW MARBLE — 등급(인형뽑기의 인형 · 캡슐이 함께 씀, 사용자 2027-01-03 「인형 뽑히고 나면 등급 공개하자」 「캡슐 등급도 나누고」 「등급 높은 애들은 나올 확률 낮게해」)
 *   네 등급 n 일반 · r 희귀 · e 영웅 · l 전설. 무엇이 어느 등급인지는 economy.js, 색과 모양은 css/grade.css
 *   CM.grade.of("r") → { name, stars } · badge("r", small) 이름표 HTML · stamp(놓을 자리, "r", { snd, mine, climb }) 빛이 한 칸씩 올라가다 등급 글자가 쾅 찍힘(다 찍히면 끝나는 Promise). 사용자 2027-01-03 「일반 희귀 영웅 전설 부분도 이미지 생성해서 세련되게 게임성있게 연출하자」
 */
(function (root) {
  const CM = root.CM, LIST = { n: "일반", r: "희귀", e: "영웅", l: "전설" }, KEYS = Object.keys(LIST);
  const star = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.8l3.1 6.5 7.1.9-5.2 4.9 1.3 7.1L12 17.7l-6.3 3.5L7 14.1 1.8 9.2l7.1-.9z"/></svg>`;
  const of = (g) => (LIST[g] ? { name: LIST[g], stars: KEYS.indexOf(g) + 1 } : null);
  const badge = (g, small) => (LIST[g] ? `<strong class="gr gr-${g}${small ? " is-small" : ""}"><i>${star.repeat(of(g).stars)}</i>${LIST[g]}</strong>` : "");
  const ART = KEYS.slice(); // ART: 글자 그림(effects/grade-등급.webp)이 있는 등급. 없으면 위의 이름표
  const face = (g) => (ART.includes(g) ? `<strong class="gr gr-${g} is-art" role="img" aria-label="${LIST[g]}"></strong>` : badge(g));
  const nap = (ms) => new Promise((r) => setTimeout(r, ms)), calm = () => root.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  // 등급마다 세기: hush 찍히기 직전의 조용한 틈 · hold 맞은 순간의 멈칫 · shake 흔들림 · bits 튀는 조각. 일반은 가볍게 톡, 전설은 화면이 어두워졌다가 쾅
  const HIT = { n: { hush: 60, hold: 30, shake: 0, bits: 0 }, r: { hush: 110, hold: 50, shake: 3, bits: 0 }, e: { hush: 170, hold: 90, shake: 7, bits: 10 }, l: { hush: 280, hold: 150, shake: 12, bits: 16 } };
  const bits = (n) => Array.from({ length: n }, (_, i) => { const a = (i + .3 + Math.random() * .5) / n * Math.PI * 2, d = 5 + Math.random() * 5.5; return `<s style="--x:${(Math.cos(a) * d).toFixed(1)}em;--y:${(Math.sin(a) * d * .62 - 1.5).toFixed(1)}em;--r:${Math.round(Math.random() * 500 - 250)}deg;--z:${(.55 + Math.random() * .7).toFixed(2)};background-position:${i % 4 * 100 / 3}% ${Math.floor(Math.random() * 4) * 100 / 3}%"></s>`; }).join("");
  // o.climb: 빛이 일반 → 희귀 → 영웅 → 전설로 한 칸씩 올라가다 제 등급에서 멈춤(캡슐은 떨리는 동안 이미 올라가므로 안 씀)
  async function stamp(host, g, o = {}) {
    if (!host || !LIST[g]) return; const at = of(g).stars, K = HIT[g], snd = o.snd || (() => {}), live = () => host.isConnected;
    if (calm()) { host.insertAdjacentHTML("beforeend", face(g)); snd("stamp", .4); return nap(200); }
    host.insertAdjacentHTML("beforeend", `<div class="gx" aria-hidden="true"><q></q></div>`); const x = host.lastElementChild;
    if (o.climb) for (let i = 0; i < at && live(); i++) { x.className = `gx gr-${KEYS[i]} is-up`; void x.offsetWidth; x.classList.add("is-go"); snd("tick", .45 + i * .1, 1 + i * .22); await nap(190 + i * 45); }
    if (!live()) return; x.className = `gx gr-${g}${at > 2 ? " is-dim" : ""}`; await nap(K.hush); if (!live()) return;
    host.insertAdjacentHTML("beforeend", face(g)); const b = host.lastElementChild; b.classList.add("is-stamp"); await nap(120); if (!live()) return;
    snd("stamp", .4 + at * .1); if (at > 1) snd("thud", .25 + at * .08, 1.25 - at * .1); if (at === 4) snd("slam", .5); if (o.mine) try { navigator.vibrate && navigator.vibrate(at > 2 ? [45, 30, 30] : 22); } catch (e) {}
    x.innerHTML = `<q></q><u></u>${at > 2 ? "<em></em>" : ""}${bits(K.bits)}`; x.classList.add("is-hit"); await nap(K.hold); if (!live()) return; // 멈칫: 번쩍인 채로 잠깐 멎었다가 터져 나감
    x.classList.add("is-burst"); b.classList.add("is-hit"); if (at > 2) snd("gold", .3 + at * .08, at === 3 ? 1.12 : 1);
    const far = host.closest(".sm, .kw__m"); if (far && K.shake) far.animate([0, 1, -.62, .34, -.16, 0].map((v, i) => ({ translate: `${i % 2 ? K.shake * .35 * v : 0}px ${K.shake * v}px` })), { duration: 270, easing: "ease-out" });
    setTimeout(() => x.remove(), 1500);
  }
  let got = false; const warm = () => { if (got) return; got = true; [...ART.map((g) => `grade-${g}`), "impact", "gold-glow", "gold-shards"].forEach((n) => { new Image().src = `effects/${n}.webp?v=1`; }); }; // 찍히는 순간에 늦지 않게 미리 받아 둠
  CM.grade = { KEYS, of, badge, stamp, warm };
})(globalThis);
