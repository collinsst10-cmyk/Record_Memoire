/**
 * CREW MARBLE — 팀 역전 연출(사용자 2027-01-01 「극적인 연출」 → 「역전을 이런 컷신하지말고 그냥 연출해줘」: 화면을 덮는 장면으로 되돌리지 말 것)
 *   게임판은 그대로. 총자산 명판이 움츠렸다가 → 이긴 색이 줄을 밀어붙이며 쾅(판이 한 번 흔들림 · 팀 색 빛과 불꽃) → 명판 위에 「역전!」. 앞선 팀 말도 같은 순간 빛남
 * 규칙 · 상태는 모름. 부르는 것은 app.js 의 cm:rank(upset), 모양은 css/flip.css, 길이 · 부딪히는 순간은 tempo.js 의 flip
 */
(function (root) {
  const CM = root.CM, D = document; let off = 0;
  /** o = { win: 0 BLUE | 1 RED, snd, hit: 부딪히는 순간에 부를 것(판 위 말의 빛) }. 명판이 없으면 false */
  CM.flip = (o) => {
    const sc = D.querySelector("#sea .sco"), T = CM.tempo.flip; if (!sc) return false;
    clearTimeout(off); sc.querySelectorAll(".flp").forEach((x) => x.remove()); sc.classList.remove("is-flip"); void sc.offsetWidth; sc.dataset.win = o.win; sc.style.setProperty("--hit", T.hit + "ms");
    const back = D.createElement("i"), front = D.createElement("i"); back.className = "flp flp--back"; front.className = "flp flp--front";
    back.innerHTML = `<i class="flp__ray"></i><i class="flp__glow"></i><i class="flp__hit"></i>`;
    front.innerHTML = `${Array.from({ length: 22 }, (_, i) => `<i class="flp__sp${i % 3 ? "" : " is-gold"}" style="--a:${Math.round(i * 16.4 + (i * 37) % 13)}deg;--r:${(4.5 + (i * 29) % 40 / 8).toFixed(1)}em;--z:${(.6 + (i * 13) % 8 / 9).toFixed(2)}"></i>`).join("")}<img class="flp__word" src="${CM.assets.art("first")}" alt="역전!">`;
    sc.prepend(back); sc.append(front); sc.classList.add("is-flip");
    const at = parseFloat(sc.style.getPropertyValue("--at")) || 50, way = o.win ? -1 : 1, to = (d) => ({ "--at": Math.min(96, Math.max(4, at + way * d)) + "%" }), h = T.hit / T.ms; // 이긴 쪽이 밀렸다가 한 번에 밀어붙이고 제자리로
    sc.animate([{ ...to(0), offset: 0 }, { ...to(-16), offset: h * .8, easing: "cubic-bezier(.7, 0, 1, .5)" }, { ...to(26), offset: h, easing: "ease-out" }, { ...to(-4), offset: h + .2 }, { ...to(0), offset: h + .36 }, { ...to(0), offset: 1 }], { duration: T.ms });
    o.snd("fly", .3, 1.1); setTimeout(() => { o.snd("slam", .6); CM.stage.shake(9); if (navigator.vibrate) try { navigator.vibrate([40, 30, 60]); } catch (e) { /* 진동 없는 기기 */ } if (o.hit) o.hit(); }, T.hit);
    off = setTimeout(() => { sc.classList.remove("is-flip"); back.remove(); front.remove(); }, T.ms); return true;
  };
})(globalThis);
