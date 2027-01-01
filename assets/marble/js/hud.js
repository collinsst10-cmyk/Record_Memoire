/**
 * CREW MARBLE — 플레이어 현황판. 화면만 그림: 상태를 바꾸지 않고, 값은 engine.js 로 계산(총자산 worth · 파산 위기 risk), 서버에 따로 읽고 쓰는 것 없음
 *  draw   지금 보이는 판(D)대로 고침 — 판을 새로 만들지 않고 바뀐 곳만 바꿔야 효과가 끊기지 않음
 *  cash   돈이 바뀜: 숫자가 이어서 올라가고 내려감 + 금액 이름표
 *  settle 한 거래가 다 끝난 뒤에만 순위를 다시 매김(가운데 계산에서 순위가 흔들리지 않게)
 *  time   남은 시간 막대(온라인만). 끝나는 시각만 받아 브라우저가 스스로 줄임
 * 모양은 css/plate.css. 순위 배지 그림은 assets.js 의 rank(n) — 그림을 못 받으면 여기의 코드 배지, 숫자는 늘 코드가 얹음
 */
(function (root) {
  const CM = root.CM, G = CM.engine, E = CM.economy, V = CM.victory, A = CM.assets, M = CM.money, CH = CM.characters, P = CM.places, D = document, esc = CM.cards.esc, box = D.getElementById("plates");
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches, calm = () => still || opt.calm;
  const svg = (d, c = "") => `<svg class="${c}" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const MONO = svg('<path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5-5.9-3.2-5.9 3.2 1.2-6.5L2.5 9.4l6.6-.9z"/>', "is-mono");
  // 그림을 못 받았을 때의 순위 배지: 1 금 왕관 · 2 은 · 3 동 · 4 회색. 가운데 남색 자리에 숫자
  const METAL = [["#fff2b8", "#f1b530", "#9a640c"], ["#ffffff", "#b9c5d3", "#66758a"], ["#ffd9b5", "#cd8347", "#77401a"], ["#c3ccd6", "#75818f", "#3b4552"]];
  const medal = (n) => { const [a, b, c] = METAL[n - 1], id = "rk" + n; return `<svg viewBox="0 0 48 48" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2=".5" y2="1"><stop stop-color="${a}"/><stop offset=".55" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient></defs>${n === 1 ? `<path d="M6 25 3.5 8.5l10.5 7L24 3l10 12.5 10.5-7L42 25z" fill="url(#${id})" stroke="${c}" stroke-width="1.6" stroke-linejoin="round"/><circle cx="24" cy="5" r="2.6" fill="${a}" stroke="${c}"/>` : ""}<circle cx="24" cy="29" r="16.5" fill="url(#${id})" stroke="${c}" stroke-width="1.6"/><circle cx="24" cy="29" r="11.5" fill="#132b50" stroke="${c}" stroke-width="1.2"/><path d="M12.5 22.5a13.5 13.5 0 0 1 10-7" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="2" stroke-linecap="round"/></svg>`; };
  const unit = (v) => M(v).replace(/([억만원])/g, "<small>$1</small>");
  const brief = (v) => (v >= 10000 && !CM.maps.won() && !CM.maps.sign() ? `${Math.floor(v / 100) / 100}억` : M(v)); // 좁은 줄의 총자산: 1억 2,340만 → 1.23억
  let key = "", view = [], s = null, opt = {};

  const at = (k) => view[k] && view[k].el, q = (k, c) => at(k).querySelector(c);
  const put = (e, h) => { if (e.dataset.v !== h) { e.dataset.v = h; e.innerHTML = h; } };
  // 잠깐 붙였다 떼는 효과. 같은 효과가 이어지면 처음부터 다시
  function flash(e, c, ms) { if (!e) return; e.classList.remove(c); void e.offsetWidth; e.classList.add(c); clearTimeout(e["t_" + c]); e["t_" + c] = setTimeout(() => e.classList.remove(c), ms); }

  /* ---------- 그리기 ---------- */
  function shell(p, k) {
    const c = CH.of(p.char), side = /l$/.test(opt.corners[k]) ? "l" : "r", job = p.kind === "com" && !s.opt.team && !CH.club() ? CM.rulesUI.levelName(p.level) : c ? c.name : ""; // 컴퓨터는 난이도만(직업은 얼굴로 보임. 둘 다 적으면 이름이 잘림)
    return `<div class="hp hp--${opt.corners[k]} is-${side}${s.opt.team ? CM.teamUI.side(p.team) : ""}" data-k="${k}" role="button" tabindex="0" style="--c:${A.SEATS[k].color}"><div class="hp__p"><div class="hp__n">${opt.me === k ? `<i class="hp__me">나</i>` : ""}<b>${esc(p.name)}</b>${p.name.length > 5 ? "" : `<span>${esc(job)}</span>`}</div><div class="hp__m" data-cash></div><div class="hp__x"></div>${CM.maps.now === "space" ? `<div class="hp__8" aria-hidden="true"></div>` : ""}<div class="hp__g" hidden><i></i></div></div><div class="hp__o"><span class="hp__f">${A.face(k, p.char)}</span><em class="hp__l"></em><span class="hp__r" hidden></span></div><div class="hp__s"></div></div>`;
  }
  // o: { corners 자리마다 모서리, mine 내 자리(한 기기면 null), off(k) 연결 끊김, voice(k) 음성 표시, calm 연출 끄기, rate 빠르기 }
  function draw(st, o) {
    s = st; if (o) opt = o; const now = [s.id, s.map || "", opt.me, opt.corners, s.players.map((p) => [p.name, p.char, p.kind])].map((x) => JSON.stringify(x)).join();
    if (now !== key) { key = now; box.innerHTML = s.players.map(shell).join(""); view = [...box.children].map((el, k) => ({ el, cash: s.players[k].cash, aim: s.players[k].cash, rank: 0 })); s.players.forEach((_, k) => money(k)); settle(s, true); }
    s.players.forEach((p, k) => {
      const el = at(k), v = view[k], tiles = G.tilesOf(s, k), on = s.turn === k && s.phase !== "end" && p.alive, mine = opt.mine == null ? p.kind !== "com" : opt.mine === k;
      el.classList.toggle("is-on", on); el.classList.toggle("is-long", CM.maps.won() > 0 && G.worth(s, k) * CM.maps.won() >= 1e6); el.classList.toggle("is-out", !p.alive); if (v.aim !== p.cash || !p.alive) { v.aim = v.cash = p.cash; cancelAnimationFrame(v.raf); money(k); }
      put(q(k, ".hp__l"), p.char && p.alive ? `Lv.${G.levelOf(s, k)}` : "");
      const full = new Set(tiles.filter((i) => G.monopoly(s, i)).map((i) => G.place(i).group)).size, card = p.card && (CM.sees(k) ? CM.chance.get(p.card) : { title: "덮어 둔 찬스카드" }), pic = card && A.chance(CM.sees(k) ? p.card : "back-normal");
      put(q(k, ".hp__x"), p.alive ? `<span class="hp__w">${brief(G.worth(s, k))}</span>${full ? `<span>${MONO}${full}</span>` : ""}${card ? `<span class="hp__c" title="${esc(card.title)}">${pic ? `<img src="${pic}" alt="${esc(card.title)}">` : esc(card.title)}</span>` : ""}` : "");
      const orb = q(k, ".hp__8"); if (orb) put(orb, G.sky.planets().map((i) => `<i class="o-${G.idOf(i)}${s.own[i] && (s.opt.team ? s.players[s.own[i].o].team === p.team : s.own[i].o === k) ? " is-on" : ""}"></i>`).join("")); // 우주맵: 모은 행성(제안 2027-01-02)
      const bad = p.alive && s.phase !== "end" && G.risk(s, k).out > E.danger.out; if (bad && !el.classList.contains("is-danger")) flash(el, "is-alarm", 2700); el.classList.toggle("is-danger", bad); const top = p.alive && s.phase !== "end" && G.hunted(s, k); el.classList.toggle("is-prey", top);
      const tag = [s.opt.team && ["tm tm--" + (p.team ? "tr" : "tb"), CM.teamUI.name(p.team)], on && ["turn", mine ? "내 차례" : "차례"], bad && ["bad", "파산 위기"], top && ["hunt", `현상금 ×${E.chase.toll}`], p.rest && ["", "리조트"], p.fly && ["", s.map ? "버스 대기" : "출국 대기"], s.gull && s.gull.on === k && ["bad", `갈매기 ${s.gull.left}`], p.web && ["bad", p.web === 2 ? "얼음길" : "거미줄"], ...(s.dim || []).filter((x) => x.p === k || x.to === k).sort((a, b) => a.until - b.until).slice(0, 1).map((x) => ["film", s.round >= x.until ? "태양 마지막" : `태양 ${x.until - s.round}라운드`]), p.stow && ["film", "탔을지도?"], p.alien != null && ["bad", `외계 생물 ${p.alien}/${E.space.film.wreck.eat.length}`], ...(p.mail || []).map((m) => ["", `답장 ${m.left}차례 뒤`]), p.nopay && ["bad", "다음 월급 없음"], p.nap && ["bad", p.ice ? "꽁꽁 얼음" : "다음 차례 쉼"], p.leech && ["bad", `돈 뺏기기 ${p.leech.left}`], (s.bans || []).some((x) => x.o === k) && ["bad", "건물 금지"], p.toxin && ["bad", `통행료 ${E.items.toxin}배`], p.dash && ["", "불꽃 돌파"], p.marbles && (E.play && p.marbles === E.play.goal - 1 && p.marbles === 6 ? ["turn", "럭키 7까지 1개"] : ["mbt", CM.play.marbles(p.marbles)]), p.items && p.items.length && k !== opt.bag && ["", `캡슐 ${p.items.length}`], k === opt.me && ((x) => x && ["", `통발 ${CM.places.get(CM.engine.idOf(x.t)).name}`])((s.traps || []).find((x) => x.o === k)), p.alive && p.away ? ["", "컴퓨터 대행"] : p.kind !== "com" && opt.off(k) && ["", "연결 끊김"]].filter(Boolean);
      put(q(k, ".hp__s"), tag.map(([c, t]) => `<i class="${c}">${t}</i>`).join(""));
      const vc = opt.voice(k), had = el.querySelector(".vc"); if (had && !vc) had.remove(); else if (vc && !had) el.insertAdjacentHTML("beforeend", vc);
      el.setAttribute("aria-label", `${p.name}${v.rank ? `, ${v.rank}위` : ""}, ${p.alive ? `현금 ${M(p.cash)}, 총자산 ${M(G.worth(s, k))}, ${tiles.length}곳` : "파산"} · 부동산 보기`);
    });
    D.dispatchEvent(new CustomEvent("cm:plates", { detail: { s, box } })); // 받는 곳: alert.js(승리 직전) · piles.js(쌓인 돈 · 땅 카드)
  }
  const money = (k) => put(q(k, ".hp__m"), s.players[k].alive ? unit(Math.round(view[k].cash)) : "파산");

  /* ---------- 돈 ---------- */
  function cash(st, k, n, label, dur = CM.tempo.count) {
    s = st; const v = view[k]; if (!v || !n) return; const p = s.players[k], from = v.cash, to = (v.aim = p.cash), el = at(k); draw(s);
    cancelAnimationFrame(v.raf); if (calm()) { v.cash = to; money(k); } else {
      const t0 = performance.now(), ms = dur / (opt.rate || 1); v.cash = from; money(k);
      const step = (t) => { const u = Math.min(1, Math.max(0, (t - t0) / ms)); v.cash = from + (to - from) * (1 - Math.pow(1 - u, 3)); money(k); if (u < 1) v.raf = requestAnimationFrame(step); }; v.raf = requestAnimationFrame(step);
      flash(el, n > 0 ? "is-gain" : "is-pay", 640);
    }
    pop(k, `${label ? `<small>${label}</small>` : ""}${n > 0 ? "+" : "−"}${M(Math.abs(n))}`, n > 0 ? "is-up" : "is-down");
  }
  function pop(k, html, c, ms = 1600) { const el = at(k); if (!el) return; el.querySelectorAll(".hp__u").forEach((x) => x.classList.contains("is-rank") === (c === "is-rank" || c === "is-first") && x.remove()); const u = D.createElement("u"); u.className = `hp__u ${c}${c === "is-first" ? " is-rank" : ""}`; u.innerHTML = html; el.append(u); setTimeout(() => u.remove(), ms); }

  /* ---------- 순위 ---------- */
  // 자리마다 순위(같으면 같은 순위 · 팀전은 두 사람을 합쳐 셈). 견주는 차례는 자산 승리 규칙(victory.js 의 asset)을 그대로 되풀이해 씀. 모두 같으면(시작 직후) 순위 없음
  function ranks(s) {
    const seats = (t) => s.players.map((p, i) => i).filter((i) => s.players[i].team === t && s.players[i].alive), sum = (f) => (t) => seats(t).reduce((a, i) => a + f(i), 0);
    const h = { worth: sum((i) => G.worth(s, i)), cash: sum((i) => s.players[i].cash), marks: sum((i) => G.tilesOf(s, i).filter((x) => s.own[x].lv === 4).length), tilesOf: sum((i) => G.tilesOf(s, i).length) };
    let left = [...new Set(s.players.filter((p) => p.alive).map((p) => p.team))], n = 1; const all = left.length, r = {};
    while (left.length) { const top = V.RULES.asset.check({ over: true }, Object.assign({ sides: left }, h)); if (n === 1 && top.length === all && all > 1) return s.players.map(() => 0); top.forEach((t) => { r[t] = n; }); n += top.length; left = left.filter((t) => !top.includes(t)); }
    return s.players.map((p) => r[p.team] || 0);
  }
  function settle(st, quiet) {
    s = st; let sound = "", first = null; const list = ranks(s);
    list.forEach((n, k) => {
      const v = view[k]; if (!v || v.rank === n) return; const was = v.rank, e = q(k, ".hp__r"); v.rank = n; e.hidden = !n; if (!n) return;
      e.className = `hp__r is-${n}`; e.innerHTML = `<img src="${A.rank(n)}" alt=""><b>${n}</b>`; e.firstChild.onerror = (x) => { x.target.outerHTML = medal(n); }; if (quiet || !was || calm()) return;
      if (n > was) return flash(e, "is-fall", 420);
      if (n === 1) { flash(e, "is-crown", 1100); flash(at(k), "is-top", 1300); pop(k, "1위 탈환", "is-first", 1900); sound = "crown"; first = first || { seat: k, from: was, to: n }; } else { flash(e, "is-rise", 620); pop(k, "순위 상승", "is-rank"); sound = sound || "rise"; }
    });
    if (sound) CM.sound.play(sound, sound === "crown" ? .55 : .4);
    if (first) root.dispatchEvent(new CustomEvent("cm:rank", { detail: first })); // 1위가 바뀜 — 현황판 밖의 연출이 받아 씀(팀전은 한 번만)
  }

  /* ---------- 레벨 · 방어카드 · 파산 ---------- */
  function level(k) { flash(at(k), "is-level", 1500); flash(q(k, ".hp__l"), "is-new", 900); pop(k, "레벨 업", "is-rank"); }
  function shield(k) { flash(at(k), "is-shield", 1300); }
  function card(k) { flash(q(k, ".hp__c"), "is-new", 700); }

  /* ---------- 남은 시간 ---------- */
  function time(o) { // { seat, left(ms), all(ms) } | null
    view.forEach((v, k) => {
      const g = q(k, ".hp__g"), on = !!o && o.seat === k && o.left > 0; if (v.run) { v.run.cancel(); v.run = null; } g.hidden = !on; if (!on) return;
      const a = Math.min(1, o.left / o.all), red = Math.max(0, 1 - 10000 / o.left), G1 = "#fff8e8", R = "#ff5a45";
      v.run = g.firstElementChild.animate([{ transform: `scaleX(${a})`, background: red ? G1 : R }, { background: red ? G1 : R, offset: red }, { background: R, offset: Math.min(1, red + .02) }, { transform: "scaleX(0)", background: R }], { duration: o.left, fill: "forwards" });
    });
  }
  const spot = (k) => { const r = q(k, ".hp__m").getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }; // 동전이 드나드는 자리
  CM.hud = { draw, cash, settle, ranks, level, shield, card, time, spot, reset() { key = ""; view = []; box.innerHTML = ""; } };
})(globalThis);
