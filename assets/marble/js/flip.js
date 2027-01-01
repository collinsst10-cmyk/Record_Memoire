/**
 * CREW MARBLE — 팀전 역전 장면(사용자 2027-01-01 「극적인 연출 가능하나」 「효과나 연출도 넣어줘」). 영상 아님: 있는 그림(캐릭터 기쁨 · 좌절, 충격 빛, 빛살, 「역전!」 글자) + 움직임
 *   두 팀이 화면을 반씩 차지하고 맞섬(지던 팀이 좁음) → 뒤집은 팀이 경계를 밀어붙여 쾅, 밀린 팀은 빛을 잃고 주저앉음 → 「역전!」 → 두 팀 총자산
 * 자주 나오면 지루하므로 한 장면 뒤 GAP 라운드 동안은 작은 「역전!」 글자만. 규칙 · 상태는 모름. 부르는 것은 app.js 의 cm:rank, 모양은 css/flip.css, 길이는 tempo.js 의 cut.flip. 누르면 넘어감(stage.js)
 */
(function (root) {
  const CM = root.CM, D = document, LEN = 2400, HIT = 720, GAP = 4; let last = null; // css/flip.css 가 LEN 에 맞춰 적혀 있음. HIT = 경계가 부딪히는 순간
  /** 이 라운드에 큰 장면을 써도 되는지(쓴다고 보고 적어 둠) */
  const due = (id, round) => { if (last && last.id === id && round >= last.round && round - last.round < GAP) return false; last = { id, round }; return true; };
  /** o = { win: 0|1, teams: [{ name, worth, who: [{ joy, sad }] }] (왼쪽 BLUE · 오른쪽 RED), ms, snd } */
  async function flip(o) {
    const ST = CM.stage; if (D.hidden) return ST.wait(300); if (matchMedia("(prefers-reduced-motion: reduce)").matches) return CM.pop.shout("역전!", { sub: `${o.teams[o.win].name} 팀 1위`, ms: 1200 });
    const el = D.createElement("div"), rate = LEN / o.ms, blast = `<i class="flp__hit"><img src="effects/impact.webp" alt=""></i>`;
    el.className = `flp is-${o.win ? "r" : "b"}`; el.setAttribute("role", "img"); el.setAttribute("aria-label", `${o.teams[o.win].name} 팀 역전`);
    el.innerHTML = `<div class="flp__s">${o.teams.map((t, k) => `<section class="flp__t ${k ? "flp__t--r" : "flp__t--b"}${k === o.win ? " is-win" : " is-lose"}"><i class="flp__ray"></i><i class="flp__run"></i><div class="flp__w">${t.who.map((w) => `<span><img src="${w.joy}" alt="">${k === o.win ? "" : `<img class="is-sad" src="${w.sad}" alt="">`}</span>`).join("")}</div></section>`).join("")}<i class="flp__cut"></i>${blast}${Array.from({ length: 16 }, (_, i) => `<i class="flp__sp" style="--a:${i * 22.5 + (i * 37) % 17}deg;--r:${30 + (i * 29) % 34}vh;--z:${.5 + (i * 13) % 8 / 8}"></i>`).join("")}</div>`
      + `<div class="flp__m"><img class="flp__word" src="${CM.assets.art("first")}" alt="역전!"><p>${o.teams.map((t, k) => `<span class="${k ? "is-r" : "is-b"}${k === o.win ? " is-win" : ""}"><small>${t.name}</small><b>${t.worth}</b></span>`).join("")}</p></div><i class="flp__flash"></i>`;
    await Promise.race([Promise.all([...el.querySelectorAll("img")].map((m) => m.decode().catch(() => {}))), new Promise((r) => setTimeout(r, 600))]);
    D.querySelectorAll(".flp").forEach((x) => x.remove()); D.body.append(el); el.getAnimations({ subtree: true }).forEach((a) => { a.playbackRate = rate; });
    const at = (t, f) => setTimeout(f, t / rate), jobs = [at(60, () => o.snd("fly", .4, .8)), at(HIT, () => { o.snd("slam", .65); if (navigator.vibrate) try { navigator.vibrate([40, 30, 70]); } catch (e) { /* 진동 없는 기기 */ } }), at(HIT + 300, () => o.snd("stamp", .55)), at(HIT + 420, () => o.snd("firework", .4))];
    await ST.wait(o.ms); jobs.forEach(clearTimeout); el.classList.add("is-out"); setTimeout(() => el.remove(), 340); await ST.wait(240);
  }
  CM.flip = Object.assign(flip, { due, LEN, HIT });
})(globalThis);
