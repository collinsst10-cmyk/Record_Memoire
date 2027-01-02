/**
 * CREW MARBLE — 공포맵에서 땅을 산 순간(사용자 2027-01-03 「공포맵에서 부동산 구입했을때의 연출도 개선해」). 모양은 css/claim.css, 부르는 곳은 buy.js(내 창) · app.js(다른 사람 · 실체)
 *   대표 느낌 하나 = 내 색 손자국이 카드에 「쾅」. 그 앞에 단계마다 다른 준비가 있고, 단계가 오를수록 길고 세짐
 *     빈 땅  카드가 가운데로 → 손자국          소문  「소문」이라는 글씨가 카드 둘레에 번짐 → 손자국
 *     목격담  손전등이 어둠을 더듬다 그것을 찾음 → 손자국   영상  지직거리는 촬영 화면이 두 번 다가감 → 손자국
 *     실체(real)  카드 그림이 단계대로 다가옴 → 불이 꺼지고 조용함 → 실체가 화면을 가득 채우며 쾅(유리가 갈라짐) → 손자국 → 이용료
 *   코앞으로 튀어나오는 얼굴 · 비명 · 흰 번쩍임은 넣지 않음(사용자 「너무 무섭게 연출하지마」). 손자국은 주인 색(art/casefile/hand.webp, scripts/marble/handprint.py)
 * play(o) o = { id, lv, was 앞 단계, seat, name, color, toll 글, rect 창의 카드 자리(없으면 칸에서), from, to 카드 더미, k 길이 배율, snd, buzz } · real(o) 도 같음. 누르면 넘어감
 */
(function (root) {
  const CM = root.CM, D = document, still = matchMedia("(prefers-reduced-motion: reduce)"), CF = CM.casefile;
  const HAND = (r, x, y) => `<i class="cl__h" style="--r:${r}deg;--hx:${x}%;--hy:${y}%"></i>`;
  const HIT = [330, 820, 960, 1060], END = [960, 1500, 1700, 1850]; // 손자국이 찍히는 때 · 카드가 떠나는 때(ms, 보통 빠르기)
  const WORDS = [[-16, 20, 2.1, -8], [104, 30, 2.7, 5], [-24, 46, 1.5, 4], [108, 8, 1.6, -4], [-27, 70, 2.9, -5], [102, 58, 1.8, 8], [30, -7, 1.7, -3], [-20, 2, 1.3, 9]];
  // 유리 금: 부딪힌 곳에서 뻗는 꺾인 줄. 한 번 만들어 씀
  const CRACK = (() => { const q = (n) => { const v = Math.sin(n * 91.7) * 4375.5; return v - Math.floor(v); }; let p = ""; const ring = [];
    for (let i = 0; i < 15; i++) { const a = (i / 15) * 6.283 + q(i) * .3; let x = 0, y = 0, d = "M0 0"; for (let j = 1; j < 7; j++) { const l = 26 + j * 24 * (.6 + q(i * 7 + j)), b = a + (q(i * 3 + j * 11) - .5) * .5; x += Math.cos(b) * l; y += Math.sin(b) * l; d += `L${x | 0} ${y | 0}`; if (j < 4) (ring[j] = ring[j] || []).push([x | 0, y | 0]); } p += `<path d="${d}" stroke-width="${1.2 + q(i + 40) * 2}"/>`; }
    ring.forEach((r, j) => r.forEach((a, i) => { if (q(i * 5 + j) > .38) { const b = r[(i + 1) % r.length]; p += `<path d="M${a}L${b}" stroke-width="1.1"/>`; } })); return `<svg class="cl__c" viewBox="-500 -400 1000 800" aria-hidden="true">${p}</svg>`; })();
  const FX = {
    0: "",
    1: `<div class="cl__w">${WORDS.map(([x, y, s, r], i) => `<b style="left:${x}%;top:${y}%;--s:${s};--r:${r}deg;--i:${i}">소문</b>`).join("")}</div>`,
    2: `<i class="cl__l"></i>`,
    3: `<i class="cl__n"></i><div class="cl__rec"><u>●</u> REC<span></span></div>`,
  };
  const text = (o, n) => `<div class="cl__t"><small>${o.name}</small>${o.lv ? `<b>${CM.economy.step("levels")[o.lv]}</b>` : `<b class="is-own">${n}</b>`}<span>이용료 <strong>${o.toll}</strong></span></div>`;
  const esc = (v) => String(v).replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");

  function run(el, k) { // 모든 움직임을 배율대로 · 누르면 넘어감
    D.body.append(el); el.getAnimations({ subtree: true }).forEach((a) => { a.playbackRate = 1 / k; });
    const jobs = []; let ok; const tap = new Promise((r) => { ok = r; }); el.addEventListener("pointerdown", () => ok(), { once: true });
    return { at: (ms, f) => jobs.push(setTimeout(f, ms * k)), wait: (ms) => Promise.race([new Promise((r) => jobs.push(setTimeout(r, ms * k))), tap]), stop: () => jobs.forEach(clearTimeout) };
  }

  // 그림을 먼저 받아 둠(늦으면 0.6초까지만 기다림): 빈 카드가 보이지 않게
  const src = (h) => { const t = D.createElement("template"); t.innerHTML = h; return [...t.content.querySelectorAll("img")].map((i) => i.getAttribute("src")); };
  const got = new Map(), load = (u) => { let i = got.get(u); if (!i) { i = new Image(); i.src = u; got.set(u, i); } return i.complete ? null : new Promise((k) => { i.addEventListener("load", k, { once: true }); i.addEventListener("error", k, { once: true }); }); };
  const warm = (h) => { const l = src(h).map(load).filter(Boolean); return l.length ? Promise.race([Promise.all(l), new Promise((k) => setTimeout(k, 600))]) : Promise.resolve(); };
  const ready = (id, lv) => warm((lv > 3 ? [0, 1, 2, 3, 4] : [Math.max(0, lv - 1), lv]).map((k) => CF.scene(id, k)).join("")); // 창이 열릴 때 · 단계를 고를 때 미리 부름

  async function play(o) {
    if (still.matches || D.hidden || !o.k) return; const lv = Math.min(3, o.lv), n = esc(CM.places.get(o.id).name), el = D.createElement("div"), was = Math.max(0, o.was == null ? 0 : o.was);
    el.className = `cl is-l${lv}`; el.style.cssText = `--c:${o.color};--hit:${HIT[lv]}ms`;
    el.innerHTML = `<i class="cl__d"></i><div class="cl__g"><div class="cl__b"><div class="cl__k">${CF.card(o.id, lv ? was : 0)}${lv ? `<div class="cl__up">${CF.card(o.id, lv)}</div>` : ""}${lv > 1 ? FX[lv] : ""}</div>${lv === 1 ? FX[1] : ""}${HAND(8 - lv * 4, 69, 62)}</div>${text(o, n)}</div>`;
    await warm(el.innerHTML); const r = run(el, o.k), card = el.querySelector(".cl__b"), b = card.getBoundingClientRect(), f = o.rect || (o.from && { left: o.from[0] - b.width * .06, top: o.from[1] - b.height * .06, width: b.width * .12, height: b.height * .12 });
    if (f) card.animate([{ transform: `translate(${f.left + f.width / 2 - b.left - b.width / 2}px, ${f.top + f.height / 2 - b.top - b.height / 2}px) scale(${f.height / b.height})` }, { transform: "none" }], { duration: 240 * o.k, easing: "cubic-bezier(.2, .8, .25, 1)" });
    o.snd("hz-behind", .25);
    if (lv === 1) r.at(200, () => o.snd("hz-whisper", .8)); if (lv === 2) { r.at(180, () => o.snd("hz-feet", .7)); r.at(660, () => o.snd("hz-breath", .6)); } if (lv === 3) { r.at(200, () => o.snd("hz-lamp", .7)); r.at(480, () => o.snd("hz-note", .45)); r.at(760, () => o.snd("hz-note", .6, .8)); }
    r.at(HIT[lv], () => { o.snd("hz-slam", .5 + lv * .12, 1.15 - lv * .08); o.snd("hz-knock", .5); o.buzz(20 + lv * 10); });
    await r.wait(END[lv]); r.stop();
    // 카드는 판 옆 더미로
    el.classList.add("is-out"); const c = card.getBoundingClientRect(), x = o.to[0] - c.left - c.width / 2, y = o.to[1] - c.top - c.height / 2, z = o.to[2] ? (o.to[2] * 1.1) / c.height : .1;
    await Promise.race([card.animate([{ transform: "none" }, { transform: `translate(${x * .35}px, ${y * .2 - 16}px) rotate(5deg) scale(.6)`, offset: .45 }, { transform: `translate(${x}px, ${y}px) rotate(10deg) scale(${z})`, opacity: .9 }], { duration: 340 * o.k, easing: "cubic-bezier(.45, 0, .7, .6)", fill: "both" }).finished.catch(() => {}), new Promise((k) => setTimeout(k, 900))]);
    el.remove();
  }

  // 실체(랜드마크): 단계 그림이 차례로 다가옴 → 정적 → 쾅
  async function real(o) {
    if (still.matches || D.hidden) return; const el = D.createElement("div"); el.className = "cl is-real"; el.style.cssText = `--c:${o.color};--hit:1500ms`;
    el.innerHTML = `<i class="cl__d"></i><div class="cl__q"><div class="cl__bg">${CF.scene(o.id, 4)}</div><div class="cl__g"><div class="cl__b"><div class="cl__k">${[0, 1, 2, 3].map((k) => `<div class="cl__s" style="--i:${k}">${CF.scene(o.id, k)}</div>`).join("")}<div class="cl__up">${CF.card(o.id, 4)}</div></div>${CRACK}${HAND(9, 97, 76)}</div>${text(o, "")}</div></div>`;
    await warm(el.innerHTML); const r = run(el, o.k); [0, 1, 2, 3].forEach((k) => r.at(120 + k * 270, () => { o.snd("hz-knock", .35 + k * .17, 1 - k * .07); }));
    r.at(1500, () => { o.snd("hz-slam", 1, .8); o.snd("hz-crack", .8); o.snd("landmark", .35, .7); o.buzz(60); }); r.at(1830, () => { o.snd("hz-slam", .6, 1.2); o.buzz(25); });
    await r.wait(3150); r.stop(); el.classList.add("is-out"); await new Promise((k) => setTimeout(k, 280)); el.remove();
  }

  // 판 위: 산 칸에 손자국이 눌리고 어둠이 번졌다 걷힘
  function tile(x, y, u, color) { if (still.matches || D.hidden) return; const e = D.createElement("i"); e.className = "cl-t"; e.style.cssText = `left:${x}px;top:${y}px;--u:${u}px;--c:${color}`; e.innerHTML = "<i></i>"; D.body.append(e); setTimeout(() => e.remove(), 1150); }
  const on = () => CM.maps.now === "horror"; new Image().src = "art/casefile/hand.webp?v=1";
  CM.claim = { on, play, real, tile, ready };
})(globalThis);
