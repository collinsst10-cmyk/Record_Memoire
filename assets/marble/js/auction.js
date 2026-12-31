/**
 * CREW MARBLE — 용원어시장 새벽 경매 창(규칙은 engine.js 의 auction). 모두가 같은 창을 보고, 부를 차례인 사람에게만 단추가 켜짐. 모양은 css/auction.css
 *   lot · bid · out · sold 는 일어난 일(app.js 의 EV)이 부르고, sync(s, 내 차례) 는 지금 상태에서 그대로 다시 그림(다시 들어왔을 때도)
 *   live 인 동안 app.js 는 창을 닫지 않음
 */
(function (root) {
  const CM = root.CM, A = CM.assets, C = CM.cards, P = CM.places, G = CM.engine, E = CM.economy, esc = C.esc, M = (n) => CM.money(n), layer = document.getElementById("layer");
  let st = null; // { t 땅, base 땅값, from 첫 값, high, by, out { 자리: 1 }, seat 부를 사람, opts 내가 부를 수 있는 값 }
  const box = () => layer.querySelector(".au"), hidden = () => layer.hidden || !box();
  const tens = (v) => Math.max(10, Math.round(v / 10) * 10);
  function html(s) {
    const id = G.idOf(st.t), p = P.get(id), g = P.GROUPS[p.group], w = st.by != null && s.players[st.by], lead = w ? `<i>${A.face(st.by, w.char)}</i><b>${esc(w.name)}</b>` : "<b>아직 없음</b>";
    const who = s.players.map((x, k) => (x.alive ? `<li class="${st.out[k] ? "is-out" : ""}${st.by === k ? " is-top" : ""}${st.seat === k && !st.done ? " is-at" : ""}" style="--c:${A.SEATS[k].color}"><i>${A.face(k, x.char)}</i><span>${esc(x.name)}</span><em>${st.out[k] ? "빠짐" : st.by === k ? M(st.high) : st.seat === k && !st.done ? "고민 중" : "기다림"}</em></li>` : "")).join("");
    const foot = st.done ? "" : st.opts ? `<button class="bt" data-bid="0">빠지기</button>${st.opts.map((v) => `<button class="bt bt--go" data-bid="${v}">${M(v)} 부르기</button>`).join("")}` : (st.wait ? "<p>다른 사람이 값을 부르는 중이에요</p>" : "");
    return `<article class="deed au" style="--g:${g.color}">${C.poster(id)}<span class="clk"></span><div class="au__r"><header><small>용원어시장 새벽 경매</small><h2>${esc(p.name)}<span>${esc(g.name)}</span></h2>${st.seat != null && !st.done ? `<b>${esc(s.players[st.seat].name)} <em>차례</em></b>` : ""}</header>
      <div class="au__p"><p><small>${st.high ? "지금 값" : "시작 값"}</small><strong>${M(st.high || st.from)}</strong><em>땅값 ${M(st.base)} · 통행료 ${M(G.toll(s, st.t, 0, 0))}</em></p><p class="au__l"><small>가장 높이 부른 사람</small>${lead}</p></div><ul>${who}</ul><footer>${foot}</footer></div>${st.done ? `<div class="au__s">낙찰!</div>` : ""}</article>`;
  }
  function draw(s, open) {
    if (!st || layer.querySelector(".set")) return; if (hidden()) return open(html(s), "is-au"); const t = document.createElement("template"); t.innerHTML = html(s); const a = box(), n = t.content.firstElementChild, was = a.querySelector(".au__p strong").textContent;
    a.querySelector(".au__r").replaceWith(n.querySelector(".au__r")); const stamp = n.querySelector(".au__s"); if (stamp) a.append(stamp); const b = a.querySelector(".au__p strong"); if (b.textContent !== was) b.classList.add("is-new");
  }
  const X = {
    get live() { return !!st; },
    lot(s, e, open) { st = { t: e.t, base: G.price(e.t), from: e.from, high: 0, by: null, out: {}, seat: e.p }; draw(s, open); },
    bid(s, e, open) { if (!st) return; st.high = e.amt; st.by = e.p; st.seat = null; st.opts = null; draw(s, open); },
    out(s, e, open) { if (!st) return; st.out[e.p] = 1; st.seat = null; st.opts = null; draw(s, open); },
    sold(s, e, open) { if (!st) return; Object.assign(st, { high: e.amt, by: e.p, done: true, opts: null }); draw(s, open); },
    sync(s, mine, open) {
      const q = s.pend, base = q.base; st = { t: q.t, base, from: tens(base * E.auction.start), high: q.high, by: q.by, seat: q.seat, wait: !mine, opts: mine ? q.opts : null, out: {} };
      s.players.forEach((p, k) => { if (p.alive && !q.in.includes(k)) st.out[k] = 1; }); draw(s, open);
    },
    hold() { if (!hidden()) box().querySelectorAll("footer button").forEach((b) => { b.disabled = true; }); },
    drop() { st = null; },
  };
  CM.auction = X;
})(globalThis);
