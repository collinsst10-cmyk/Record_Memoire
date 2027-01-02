/**
 * CREW MARBLE — 가진 부동산을 소유권 카드로 보여 주기
 *  got   땅을 산 · 인수한 순간: 카드 + 주인 색 도장 → 그 사람 현황판으로 날아감(누르면 바로 넘어감)
 *  toll  통행료를 내는 동안: 그 도시 카드 + 금액(진행을 기다리게 하지 않음)
 *  book  현황판을 누르면: 그 사람이 가진 땅만 작은 칸으로 한 화면에(사용자 2026-12-28 「하나하나가 너무 크다」). 모자란 땅은 그룹 이름 옆 점으로만
 *  spot  현황판을 한 번 누르면 판에서 그 사람 땅만 밝게(5초 · 다른 곳을 누르면 끝), 같은 현황판을 한 번 더 누르면 peek
 *  peek  book 을 게임 창(#layer)과 따로 띄움 — 상대 차례 · 연출 중에도 바로 열리고 진행을 막지 않음
 * 보여 주기만 함 — 상태를 바꾸지 않고, 합계 · 완성 여부는 engine.js 로 계산. 부르는 곳은 app.js
 */
(function (root) {
  const CM = root.CM, G = CM.engine, P = CM.places, E = CM.economy, A = CM.assets, C = CM.cards, M = CM.money, D = document, esc = C.esc;
  const still = matchMedia("(prefers-reduced-motion: reduce)"), EASE = "cubic-bezier(.2, 1.2, .4, 1)";
  const color = (k) => A.SEATS[k].color, tilesIn = (g) => G.TILES.map((t) => t.i).filter((i) => G.place(i).group === g);
  const title = (g, city) => esc(P.GROUPS[g].name) + (city ? " 그룹" : "");
  // 그룹 현황: 완성은 엔진의 독점 판정 그대로
  function count(s, g, seat) {
    const all = tilesIn(g), mine = all.filter((i) => s.own[i] && s.own[i].o === seat), city = !!all.length && G.place(all[0]).type === "city"; // 용원에는 없는 그룹(관광지)이 있음
    return { all, mine, city, full: mine.length > 0 && (city ? G.monopoly(s, mine[0]) : mine.length === all.length) };
  }

  /* 산 순간 */
  async function got(s, e, o) { // o = { to: [x, y] 현황판, ms }
    const g = G.place(e.t).group, c = count(s, g, e.p), b = D.createElement("div");
    b.className = "got" + (c.full ? " is-full" : ""); b.style.setProperty("--c", color(e.p));
    b.innerHTML = `<div class="got__c">${C.poster(G.idOf(e.t))}<b class="got__s">${esc(s.players[e.p].name)} 소유</b></div><p>${title(g, c.city)} ${c.full ? "완성!" : `${c.mine.length}/${c.all.length}`}</p>`;
    D.body.append(b);
    const card = b.firstElementChild, k = o.ms / 1000; let skip; const tapped = new Promise((r) => { skip = r; }); b.addEventListener("click", skip, { once: true });
    if (!still.matches) {
      card.animate([{ transform: "translateY(40px) rotate(6deg) scale(.55)", opacity: 0 }, { transform: "rotate(-3deg)", opacity: 1 }], { duration: 340 * k, easing: EASE, fill: "both" });
      b.querySelector(".got__s").animate([{ transform: "rotate(12deg) scale(2.4)", opacity: 0 }, { transform: "rotate(12deg)", opacity: 1 }], { delay: 300 * k, duration: 200 * k, easing: "ease-in", fill: "both" });
    }
    await Promise.race([new Promise((r) => setTimeout(r, o.ms)), tapped]);
    b.classList.add("is-out");
    if (!still.matches) {
      const r = card.getBoundingClientRect(), x = o.to[0] - r.left - r.width / 2, y = o.to[1] - r.top - r.height / 2;
      await card.animate([{ transform: "rotate(-3deg)", opacity: 1 }, { transform: `translate(${x}px, ${y}px) rotate(8deg) scale(${o.to[2] ? (o.to[2] * 1.1) / r.height : .12})`, opacity: o.to[2] ? .95 : .5 }], { duration: 320 * k, easing: "cubic-bezier(.5, 0, .8, .5)", fill: "both" }).finished.catch(() => {});
    }
    b.remove();
  }

  /* 통행료 내는 동안 */
  function toll(s, e, ms) {
    if (!P.buyable(G.idOf(e.t))) return; const b = D.createElement("div"); b.className = "got got--toll"; b.style.setProperty("--c", color(e.to));
    b.innerHTML = `<div class="got__c">${C.poster(G.idOf(e.t))}<b class="got__s">통행료 ${M(e.amt)}</b></div>`; D.body.append(b);
    setTimeout(() => { b.classList.add("is-out"); setTimeout(() => b.remove(), 240); }, ms);
  }

  /* 부동산 모아 보기 */
  const ART = Object.keys(P.PLACES).filter((id) => P.buyable(id) && !P.PLACES[id].as); // 작은 그림의 차례(scripts/marble/landthumb.py)
  setTimeout(() => { new Image().src = "board/lands.webp?v=1"; }, 3000); // 처음 누를 때도 바로 보이게
  function item(s, i, seat) {
    const id = G.idOf(i), pl = G.place(i), lv = s.own[i].lv, city = pl.type === "city", name = esc(pl.name), pay = M(G.toll(s, i));
    const pic = city && lv ? `<img class="bk__b" src="${lv === 4 ? A.mini(id).src : A.piece(lv, seat, id)}" data-lv="${lv}" alt="">` : "";
    return `<button class="bk__i" data-tile="${i}" aria-label="${name}${city ? ` ${esc(E.step("levels")[lv])}` : ""} 통행료 ${pay}"><i class="bk__a${pic ? " is-built" : ""}" style="${pl.as ? "background:" + P.GROUPS[pl.group].color + "55" : `--at:${ART.indexOf(id)}`}">${pic || (pl.as ? `<img class="bk__b" src="${A.mini(id).src}" data-lv="4" alt="">` : "")}</i><span><b>${esc(pl.short || pl.name)}</b><em>${pay}</em></span></button>`;
  }
  // 그룹의 땅마다 점 하나: 가진 사람 색, 빈 동그라미 = 주인 없음
  const dots = (s, all) => `<i class="bk__d" aria-hidden="true">${all.map((i) => `<u${s.own[i] ? ` style="--o:${color(s.own[i].o)}"` : ""}></u>`).join("")}</i>`;
  function book(s, seat) {
    const p = s.players[seat], own = G.tilesOf(s, seat), gs = Object.keys(P.GROUPS).map((g) => [g, count(s, g, seat)]).filter(([, c]) => c.mine.length);
    gs.sort((a, b) => b[1].full - a[1].full || b[1].mine.length / b[1].all.length - a[1].mine.length / a[1].all.length); // 완성 · 완성에 가까운 순
    const full = gs.filter(([, c]) => c.full).length;
    return `<article class="bk" style="--c:${color(seat)}"><header><i>${A.face(seat, p.char)}</i><h2>${esc(p.name)}</h2><p>${own.length}곳${full ? ` · 완성 ${full}` : ""}</p>${CM.crewUI.plate(s, seat)}${p.card ? `<p class="bk__c">${CM.sees(seat) ? esc(CM.chance.get(p.card).title) : "덮어 둔 카드 1장"}</p>` : ""}${(p.items || []).map((id) => `<button class="bk__c" data-cap="${id}">${CM.stall.icon(id)}${CM.stall.name(id)}</button>`).join("")}<button class="bt" data-x>닫기</button></header>${((a) => (a.length ? `<ul class="bk__up" aria-label="책으로 오른 능력치">${a.map(([n, v]) => `<li>${n}<b>${v}</b></li>`).join("")}</ul>` : ""))(CM.town.gains(s, seat))}${gs.length
      ? `<div class="bk__g">${gs.map(([g, c]) => `<section class="${c.full ? "is-full" : ""}" style="--g:${P.GROUPS[g].color}"><h3>${esc(P.GROUPS[g].name)}${dots(s, c.all)}<b>${c.full ? "완성!" : `${c.mine.length}/${c.all.length}`}</b></h3><div>${c.mine.map((i) => item(s, i, seat)).join("")}</div></section>`).join("")}</div>`
      : `<p class="bk__e">아직 가진 부동산이 없어요</p>`}</article>`;
  }
  // 한 화면에 다 들어가는 가장 큰 칸 너비. 가장 작은 칸으로도 넘치면 위아래로 밀어 봄
  function fit() {
    D.querySelectorAll(".bk__g").forEach((g) => {
      g.style.width = ""; for (let w = innerHeight > 520 ? 132 : 120; w >= 92; w -= 4) { g.style.setProperty("--w", w + "px"); if (g.scrollHeight <= g.clientHeight + 1) break; }
      g.style.width = Math.max(...[...g.children].map((x) => x.offsetLeft + x.offsetWidth)) - g.offsetLeft + 4 + "px"; // 줄이 바뀌고 남는 오른쪽 빈자리 없이
    });
  }
  addEventListener("resize", fit);

  /* 판에서 보기(사용자 2026-12-28 「누구 땅인지 더 쉽게 볼 수 있는 방안은 없나」): 칸을 고르는 중이거나 가진 땅이 없으면 바로 목록 */
  let lit = null, off = 0;
  function dim() { if (!lit) return; clearTimeout(off); lit.scene.solo(null); lit.el.classList.remove("is-spot"); lit = null; }
  function spot(s, seat, scene) {
    const own = G.tilesOf(s, seat), el = D.querySelector(`#plates [data-k="${seat}"]`), again = lit && lit.el === el; dim(); if (again || !own.length || !el || scene.picking() || (box && !box.hidden)) return peek(s, seat);
    lit = { el, scene }; el.classList.add("is-spot"); scene.solo(own); off = setTimeout(dim, 5000);
  }
  D.addEventListener("pointerdown", (e) => { if (lit && !(e.target.closest && e.target.closest(".hp"))) dim(); }, true);

  /* 바로 보기: 현황판을 누르면 뜨는 창. 안의 땅 · 캐릭터를 누르면 자세히, 닫으면 목록으로, 한 번 더 닫으면 끝 */
  let box = null, who = null, state = null, last = "";
  const render = (html, cls) => { box.className = `peek ${cls}`; box.innerHTML = last = html; fit(); };
  function make() {
    if (!box) {
      box = D.createElement("div"); D.body.append(box);
      box.addEventListener("click", (e) => { // 게임의 단추 처리(app.js)로 넘기지 않음
        e.stopPropagation(); const list = box.classList.contains("is-list"), lone = list || box.classList.contains("is-cap"), cap = e.target.closest("[data-cap]"), t = e.target.closest("[data-tile]"), c = e.target.closest("[data-crew]");
        if (t && list) { CM.sound.play("card", .35); return render(CM.cards.deed(state, +t.dataset.tile, "info", null, who), "is-more"); }
        if (cap && list) { CM.sound.play("card", .35); return render(CM.stall.info(cap.dataset.cap), "is-more"); }
        if (c && list) return render(CM.crewUI.info(state, who), "is-more");
        if (e.target === box || e.target.closest("[data-x]")) return lone ? close() : render(book(state, who), "is-list");
      });
    }
  }
  function capsule(id) { make(); box.hidden = false; render(CM.stall.info(id), "is-cap"); } // 가진 캡슐이 무엇인지. 아무 때나 열림
  function show(html) { make(); box.hidden = false; render(html, "is-cap"); } // 보기만 하는 창 하나(학생자치회 정책)
  function peek(s, seat) {
    make(); state = s; who = seat; box.hidden = false; render(book(s, seat), "is-list");
  }
  function close() { dim(); if (box) { box.hidden = true; box.innerHTML = last = ""; } }
  // 보고 있는 동안 땅 주인이 바뀌면 다시 그림
  function refresh(s) { if (!box || box.hidden) return; state = s; if (box.classList.contains("is-list")) { const html = book(s, who); if (html !== last) render(html, "is-list is-still"); } }
  addEventListener("keydown", (e) => { if (e.key === "Escape" && box && !box.hidden) close(); });

  // 현황판을 단추처럼: 키보드
  const plates = D.getElementById("plates");
  if (plates) plates.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); e.target.click(); } });

  CM.holdings = { capsule, show, got, toll, book, fit, peek, spot, dim, close, refresh };
})(typeof self !== "undefined" ? self : this);
