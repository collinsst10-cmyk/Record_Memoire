/**
 * CREW MARBLE — 가진 부동산을 소유권 카드로 보여 주기
 *  got   땅을 산 · 인수한 순간: 카드 + 주인 색 도장 → 그 사람 현황판으로 날아감(누르면 바로 넘어감)
 *  toll  통행료를 내는 동안: 그 도시 카드 + 금액(진행을 기다리게 하지 않음)
 *  book  현황판을 누르면: 색 그룹마다 가진 카드 · 모자란 카드
 * 보여 주기만 함 — 상태를 바꾸지 않고, 합계 · 완성 여부는 engine.js 로 계산. 부르는 곳은 app.js
 */
(function (root) {
  const CM = root.CM, G = CM.engine, P = CM.places, E = CM.economy, A = CM.assets, C = CM.cards, M = CM.money, D = document, esc = C.esc;
  const still = matchMedia("(prefers-reduced-motion: reduce)"), EASE = "cubic-bezier(.2, 1.2, .4, 1)";
  const color = (k) => A.SEATS[k].color, tilesIn = (g) => G.TILES.map((t) => t.i).filter((i) => G.place(i).group === g);
  const title = (g, city) => esc(P.GROUPS[g].name) + (city ? " 그룹" : "");
  // 그룹 현황: 완성은 엔진의 독점 판정 그대로
  function count(s, g, seat) {
    const all = tilesIn(g), mine = all.filter((i) => s.own[i] && s.own[i].o === seat), city = G.place(all[0]).type === "city";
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
      await card.animate([{ transform: "rotate(-3deg)", opacity: 1 }, { transform: `translate(${x}px, ${y}px) rotate(8deg) scale(.12)`, opacity: .5 }], { duration: 320 * k, easing: "cubic-bezier(.5, 0, .8, .5)", fill: "both" }).finished.catch(() => {});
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
  function item(s, i, seat) {
    const o = s.own[i], id = G.idOf(i), mine = o && o.o === seat, city = G.place(i).type === "city", name = esc(G.place(i).name);
    const pic = mine && city && o.lv ? `<img src="${o.lv === 4 ? A.mini(id).src : A.building(id, o.lv, seat)}" data-lv="${o.lv}" alt="">` : "";
    const line = mine ? `<span>${city ? esc(E.levels[o.lv]) : name}</span><b>${M(G.toll(s, i))}</b>` : o ? `<span class="is-who" style="--c:${color(o.o)}">${esc(s.players[o.o].name)}</span>` : `<span>주인 없음</span>`;
    return `<button class="bk__i${mine ? "" : " is-no"}" data-tile="${i}" aria-label="${name}">${C.poster(id)}<span class="bk__n">${pic}<span>${line}</span></span></button>`;
  }
  function book(s, seat) {
    const p = s.players[seat], own = G.tilesOf(s, seat), gs = Object.keys(P.GROUPS).map((g) => [g, count(s, g, seat)]).filter(([, c]) => c.mine.length);
    gs.sort((a, b) => b[1].full - a[1].full || b[1].mine.length / b[1].all.length - a[1].mine.length / a[1].all.length); // 완성 · 완성에 가까운 순
    const full = gs.filter(([, c]) => c.full).length;
    return `<article class="bk" style="--c:${color(seat)}"><header><i><img src="${A.token(seat, false)}" alt=""></i><h2>${esc(p.name)}의 부동산</h2><p>${own.length}곳${full ? ` · 완성 ${full}` : ""}</p><button class="bt" data-x>닫기</button></header>${gs.length
      ? `<div class="bk__g">${gs.map(([g, c]) => `<section class="${c.full ? "is-full" : ""}" style="--g:${P.GROUPS[g].color}"><h3>${title(g, c.city)}<b>${c.full ? "완성!" : `${c.mine.length}/${c.all.length}`}</b></h3><div>${c.all.map((i) => item(s, i, seat)).join("")}</div></section>`).join("")}</div>`
      : `<p class="bk__e">아직 가진 부동산이 없어요</p>`}</article>`;
  }
  // 한 화면에 다 들어가는 가장 큰 카드 너비. 너무 작아지면(96px 아래) 큰 카드 한 줄로 두고 옆으로 밀어 봄
  function fit() {
    const g = D.querySelector(".bk__g"); if (!g) return; const top = innerHeight > 520 ? 168 : 124, set = (w) => { g.style.setProperty("--w", w + "px"); return g.scrollHeight <= g.clientHeight + 1 && g.scrollWidth <= g.clientWidth + 1; };
    g.classList.remove("is-row"); for (let w = top; w >= 96; w -= 4) if (set(w)) return;
    g.classList.add("is-row"); for (let w = top; w >= 84; w -= 4) { set(w); if (g.scrollHeight <= g.clientHeight + 1) return; }
  }
  addEventListener("resize", fit);

  // 현황판을 단추처럼: 키보드 · 화면 읽기
  const plates = D.getElementById("plates");
  const mark = () => plates.querySelectorAll(".pl:not([role])").forEach((e) => { e.setAttribute("role", "button"); e.tabIndex = 0; e.setAttribute("aria-label", e.textContent.trim() + " · 부동산 보기"); });
  if (plates) { new MutationObserver(mark).observe(plates, { childList: true }); plates.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); e.target.click(); } }); }

  CM.holdings = { got, toll, book, fit };
})(typeof self !== "undefined" ? self : this);
