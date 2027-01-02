/**
 * 심야 승강기 — 함께 하기(기획팀 5). 콜린스 2026-12-31 「협동모드는 둘다 닫힘버튼을 눌러야 닫혀지고. 터치해야할것도 혼자모드보다 더 많아쟈야함」 「각자 폰에 같은 화면」
 * 두 휴대폰이 같은 씨앗 · 같은 시계로 같은 판을 돌림(그림은 보내지 않고 누른 것만 주고받음). 한 칸(tick) = 1/60초
 *   누른 것은 delay 칸 뒤로 도장을 찍어 보내고, 상대가 「u 칸까지는 더 누른 것이 없음」이라고 알려 온 칸까지만 나아감 → 둘의 화면이 어긋나지 않음. 상대가 멈추면 이쪽도 기다림
 *   한 칸 동안의 Math.random 은 씨앗에서 나옴. 소리 · 자국은 원래의 것을 씀(기기마다 소리가 켜진 정도가 달라도 판이 안 갈림)
 *   2초마다 판의 모습(지문)을 맞춰 보고, 다르면 방장이 그 층부터 다시 시작시킴. 같은 층에서 또 다르면 그 층을 빈 층으로 바꾸고, 그래도 다르면 그냥 이어 감(끝없이 되풀이되지 않게. 콜린스 2026-12-31)
 *   화면 비율이 달라서 생기는 차이는 stage.js 의 lens 가 막음: 판을 계산하는 동안은 둘 다 방장의 문 너비 · 벽을 씀
 * 규칙(둘이 눌러야 닫힘 · 손 떼기)은 game.js 의 「함께 하기」, 값은 data.js 의 EASY.duo
 * 잇는 길 link: { me 내 이름표, send(상태) 늘 지금 상태 전체, onPeer(f) f({ id, s }) 또는 f(null) 나감, close(), invite? } — 테스트판은 아티팩트의 room, 로컬은 BroadcastChannel, 사이트는 js/net.js 의 us()(준호 · 조안, 누르면 바로) 또는 link()(초대 링크). invite 친구에게 보낼 주소가 있으면 기다리는 방에 「초대 링크 보내기」
 */
window.EV = window.EV || {};
EV.duo = (function () {
  const DT = 1 / 60, NAT = Math.random, $ = (s) => document.querySelector(s);
  let G = null, link = null, on = false, me = 0, peer = null, mine = {}, T = 0, upTo = 0, delay = 9, acc = 0, out = [], got = new Map(), ackd = 0, prints = {}, busy = false, slow = 0, stalls = 0, stallAt = 0, run = 0, open = false, gone = false, over = false;
  const rng = (a) => () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  let dice = NAT, sim = false; const seed = (n) => { dice = rng(n | 0); if (sim) Math.random = dice; };
  /** 소리 · 자국처럼 판과 상관없는 것은 씨앗을 쓰지 않게 감쌈 */
  function plain(o) { for (const k of Object.keys(o || {})) { const f = o[k], d = Object.getOwnPropertyDescriptor(o, k); if (typeof f !== "function" || !d.writable) continue; const w = function (...a) { if (!sim) return f.apply(this, a); const r = Math.random; Math.random = NAT; try { return f.apply(this, a); } finally { Math.random = r; } }; Object.defineProperty(w, "length", { value: f.length }); o[k] = Object.assign(w, f); } }

  /* ---------- 길 ---------- */
  function local() {                                                        // 같은 컴퓨터의 두 창(?duo)
    const id = Math.random().toString(36).slice(2, 8), c = new BroadcastChannel("ev-duo"); let cb = null, s = null, seen = 0, at = 0; const lag = +new URLSearchParams(location.search).get("lag") || 0;
    const say = (m) => lag ? setTimeout(() => { try { c.postMessage(m); } catch (e) {} }, lag * (.7 + NAT() * .6)) : c.postMessage(m); c.onmessage = (e) => { const m = e.data; if (m.id === id) return; if (seen && m.id !== seen) return; if (m.bye) { seen = 0; return cb && cb(null); } if (!seen && s) say({ id, s }); seen = m.id; at = Date.now(); cb && cb({ id: m.id, s: m.s }); };
    const beat = setInterval(() => s && say({ id, s }), 700); addEventListener("pagehide", () => c.postMessage({ id, bye: 1 }));
    return { me: id, send(v) { s = JSON.parse(JSON.stringify(v)); say({ id, s }); }, onPeer(f) { cb = f; }, close() { c.postMessage({ id, bye: 1 }); clearInterval(beat); c.close(); } };
  }
  async function room() {                                                   // 테스트판(아티팩트): 지금 이 페이지를 열고 있는 다른 휴대폰
    const r = window.claude && await Promise.race([claude.use("room"), new Promise((ok) => setTimeout(ok, 15000, null))]); if (!r) return null; let cb = null, who = null, last = null;
    for (let i = 0; i < 60 && !(r.connected() && r.peers().some((p) => p.sameTab)); i++) await new Promise((ok) => setTimeout(ok, 100)); const self = r.peers().find((p) => p.sameTab); if (!self) return null;
    const look = ({ peers }) => { const l = peers.filter((p) => !p.sameTab && p.kind === "viewer" && p.presence.duo), p = l.find((p) => p.peer === who) || (who && on ? null : l.filter((p) => !p.presence.duo.w || p.presence.duo.w === self.peer).sort((a, b) => a.updatedAt - b.updatedAt)[0]); if (!p) { if (last) { last = null; if (!on) who = null; cb && cb(null); } return; } if (p.presence.duo === last) return; who = p.peer; last = p.presence.duo; cb && cb({ id: who, s: last }); };
    const off = r.onPeers(look); return { me: self.peer, send(v) { r.presence({ duo: Object.assign({}, v, who ? { w: who } : {}) }).catch(() => {}); }, onPeer(f) { cb = f; look({ peers: r.peers() }); }, close() { off(); r.presence({ duo: null }).catch(() => {}); } };
  }
  const here = /^(localhost|127\.)/.test(location.hostname), site = () => EV.net && (here ? /[?&]net/.test(location.search) : !window.claude);
  const connect = async () => { if (site()) return EV.net.link(); return here ? local() : room(); };          // 사이트는 js/net.js(배포팀 1). 로컬에서 시험할 때는 ?net

  /* ---------- 주고받기 ---------- */
  /** 판의 설정(go, 약 1KB)은 상대가 그 판을 시작할 때까지만 실음 — 그 뒤에도 실으면 1초 20번씩 같은 글을 보내 Firebase 사용량이 몇 배가 됨 */
  const post = () => { if (link) link.send(Object.assign({ r: run }, mine, peer && peer.s.r === run ? { go: undefined } : {}, { o: open ? 1 : 0 }, on ? { u: upTo, a: ackd, i: out, h: prints.mine } : over ? { u: 1e9, a: ackd, i: out } : {})); };
  /** 상대의 상태를 받음. 늘 전체 상태라 중간에 하나 빠져도 됨 */
  function heard(p) {
    if (!p) { peer = null; gone = true; if (open) draw(); return; } const s = p.s || {}; peer = { id: p.id, s }; gone = false;
    if (on && s.r === run) {
      for (const [n, t, k, v] of s.i || []) if (n === ackd + 1) { ackd = n; if (!got.has(t)) got.set(t, []); got.get(t).push([k, v]); }
      out = out.filter(([n]) => n > (s.a || 0)); check(s.h);
    }
    if (s.go && s.go.run > run && me !== 0 && (open || on)) start(s.go); if (open) draw();
  }
  const far = () => (peer && peer.s.r === run ? peer.s.u || 0 : 0); let num = 0;
  /** 내가 누른 것. 약속한 칸(upTo) 다음 칸에 일어남 */
  function send(k, v) { if (!on) return G.act(0, k, v); out.push([++num, upTo + 1, k, v]); mineAt.push([upTo + 1, k, v]); post(); }
  let mineAt = [];
  function print() { const n = G.print(); prints.all = prints.all || []; prints.all.push([T, n]); if (prints.all.length > 12) prints.all.shift(); prints.mine = [T, n]; }
  function check(h) { if (!h || !on) return; const q = (prints.all || []).find((x) => x[0] === h[0]); if (q && q[1] !== h[1]) { api.splits++; if (/^(localhost|127\.)/.test(location.hostname)) console.warn("duo split", q, h); if (me === 0 && !G.stuck()) launch(G.keep()); } }

  /* ---------- 시계 ---------- */
  /** 화면 한 장마다. 갈 수 있는 만큼만 나아감 */
  async function pump(dt) {
    if (busy) return false; busy = true; const r = run; acc = Math.min(acc + dt, DT * 6); let moved = false;
    try {
      while (on && r === run && acc >= DT) {
        if (T + 1 > far()) { acc = Math.min(acc, DT * 2); slow += dt; break; }
        acc -= DT; T++; moved = true; sim = true; EV.stage.lens = G.lens(); Math.random = dice;
        try { const a = mineAt.filter((x) => x[0] === T).map((x) => [me, x[1], x[2]]), b = (got.get(T) || []).map((x) => [1 - me, x[0], x[1]]); mineAt = mineAt.filter((x) => x[0] > T); got.delete(T); for (const x of me ? b.concat(a) : a.concat(b)) G.act(...x); G.tick(DT); for (let i = 0; i < 64; i++) await null; }          // 이 칸에서 풀린 기다림이 다 이어질 때까지
        finally { dice = Math.random === NAT ? dice : Math.random; Math.random = NAT; sim = false; EV.stage.lens = null; }
        if (r !== run) break; upTo = Math.max(upTo, T + delay); if (T % 120 === 0) print();
      }
    } finally { busy = false; }
    if (!on || r !== run) return true; if (moved) { if (slow > .05 && ++stalls % 4 === 0) delay = Math.min(30, delay + 3); slow = 0; stallAt = 0; wait(""); } else if (T + 1 > far()) { stallAt += dt; if (stallAt > .8) wait(reason()); }
    post(); return true;
  }
  const name = (w) => (w === me ? mine.n : peer && peer.s.n || names[w]) || "상대"; let names = [];
  const reason = () => gone || !peer ? `${name(1 - me)} 님과 연결이 끊겼어요` : peer.s.p ? `${name(1 - me)} 님이 멈췄어요` : `${name(1 - me)} 님을 기다리는 중`;
  let told = "", toldAt = 0; function wait(t) {
    const b = $("#duo-wait"); if (t === told && !(t && !b.dataset.alone && stallAt > 6)) return; if (!t || !told) G.hush(!!t); told = t; b.hidden = !t; if (!t) { b.dataset.alone = ""; return; }
    b.querySelector("p").textContent = t; if (stallAt > 6) b.dataset.alone = "1"; b.querySelector("div").hidden = !b.dataset.alone;
  }

  /* ---------- 시작 · 끝 ---------- */
  /** 방장: 새 판의 씨앗과 설정을 정해 알림. k 이어서 할 층(어긋났을 때) */
  function launch(k) { const go = Object.assign({ seed: (NAT() * 2 ** 31) | 0, clock: Math.max(G.clock(), peer && peer.s.c || 0) + 2, soft: mine.soft || peer && peer.s.soft ? 1 : 0, calm: mine.calm || peer && peer.s.calm ? 1 : 0, n: [mine.n, peer ? peer.s.n : "상대"] }, G.make(), k || {}, { run: Math.max(run, peer && peer.s.r || 0) + 1 }); mine.go = go; start(go); }
  function start(go) { run = go.run; names = go.n; on = true; over = false; open = false; $("#modal").hidden = true; T = 0; upTo = 9; delay = 9; acc = 0; out = []; mineAt = []; num = 0; got = new Map(); ackd = 0; prints = {}; stallAt = slow = stalls = 0; wait(""); mine.p = 0; seed(go.seed); sim = true; EV.stage.lens = G.lens(); Math.random = dice; try { G.begin(go); } finally { Math.random = NAT; sim = false; EV.stage.lens = null; } post(); faces(); }
  /** 결과 화면까지 옴: 상대가 끝까지 볼 수 있게 풀어 둠 */
  function finish() { if (!on) return; on = false; wait(""); faces(); over = true; post(); }
  function leave() { on = open = false; run = 0; wait(""); faces(); mine.go = null; if (link) link.close(); link = peer = null; }
  function alone() { on = false; wait(""); G.solo(); faces(); if (link) link.close(); link = peer = null; if (G.paused()) G.hush(true); }

  /* ---------- 단추 옆의 두 등 · 상대가 누른 자리 ---------- */
  function faces() { const b = $("#duo"); b.hidden = !on; if (on) b.classList.toggle("is-long", [0, 1].some((w) => name(w).length > 2)); if (on) b.replaceChildren(...[0, 1].map((w) => { const p = document.createElement("p"), i = document.createElement("i"), s = document.createElement("span"); s.textContent = name(w); if (w === me) p.className = "me"; p.append(i, s); return p; })); }
  const lamp = (w, v) => { const p = $("#duo").children[w]; if (p) p.classList.toggle("on", !!v); };
  /** 상대가 CLOSE 를 누름 */
  const press = () => { const r = $("#close").getBoundingClientRect(); mark(r.left + r.width / 2, r.top + r.height / 2); };
  function mark(x, y) { const e = document.createElement("i"); e.className = "duo-mark"; e.style.left = x + "px"; e.style.top = y + "px"; document.body.append(e); setTimeout(() => e.remove(), 650); }

  /* ---------- 기다리는 방 ---------- */
  let turn = 0, auto = 0;
  /** 사이트의 준호 · 조안: 적을 것 없이 바로 이어지고, 둘 다 누르면 저절로 시작 */
  async function together() {
    const m = $("#modal"), my = ++turn, plate = (t, more = "") => { m.innerHTML = `<div class="plate" role="dialog" aria-label="함께 하기"><p class="plate__k">함께 하기</p><p class="duo-t" aria-live="polite">${t}</p>${more}<button class="bt bt--t" data-x>닫기</button></div>`; m.hidden = false; m.querySelector("[data-x]").onclick = () => { open = false; turn++; m.hidden = true; }; };
    open = true; G.unlock(); plate("잇는 중"); const l = await EV.net.us().catch(() => null); if (my !== turn || !open) return l && l.close();
    if (l) { link = l; run = 0; mine = { n: l.name }; if (!G.name()) G.name(l.name); link.onPeer(heard); status(); draw(true); return; }
    const w = EV.net.why; plate({ login: "사이트에 로그인하면 둘이 바로 이어져요.", who: "준호와 조안만 바로 이어져요. 로그인한 계정을 확인해 주세요.", full: "이미 둘이 들어와 있어요." }[w] || "지금은 두 휴대폰을 이을 수 없어요. 인터넷 연결을 확인해 주세요.", (w === "login" || w === "who" ? `<button class="bt bt--go" data-login>로그인하러 가기</button>` : `<button class="bt bt--go" data-again>다시 잇기</button>`) + OTHER);
    const a = m.querySelector("[data-login]"), b = m.querySelector("[data-again]"); if (a) a.onclick = () => { location.href = "../../index.html#playroom"; }; if (b) b.onclick = () => together(); m.querySelector("[data-other]").onclick = others;
  }
  const OTHER = `<button class="bt bt--t" data-other>다른 사람 초대하기</button>`;
  /** 다른 사람과: 초대 링크 방으로 옮김 */
  function others() { leave(); lobby(true); const b = G.name() && $("#modal [data-in]"); if (b) b.click(); }
  async function lobby(invite) {
    if (!link && site() && !EV.net.invited && invite !== true) return together();
    const m = $("#modal"); turn++; open = true; if (!link) { m.innerHTML = `<div class="plate" role="dialog" aria-label="함께 하기"><p class="plate__k">함께 하기</p><label class="duo-n"><span>별명</span><input id="duo-n" maxlength="4" autocomplete="off" enterkeyhint="done"></label><p class="duo-t" id="duo-t">각자 휴대폰에 같은 화면이 나와요.</p><button class="bt bt--go" data-in>들어가기</button><button class="bt bt--t" data-x>닫기</button></div>`; m.hidden = false; const n = m.querySelector("#duo-n"); n.value = G.name(); m.querySelector("[data-x]").onclick = () => { open = false; m.hidden = true; };
      n.onkeydown = (e) => { e.stopPropagation(); if (e.key === "Enter") m.querySelector("[data-in]").click(); }; m.querySelector("[data-in]").onclick = async (e) => { const b = e.currentTarget; if (b.disabled) return; G.unlock(); G.name(n.value.trim() || "기사"); b.disabled = true; b.textContent = "잇는 중"; const l = await connect().catch(() => null); if (!open) return l && l.close(); if (!l) { b.disabled = false; b.textContent = "들어가기"; m.querySelector("#duo-t").textContent = "지금은 두 휴대폰을 이을 수 없어요. 로그인했는지 확인해 주세요."; return; } link = l; run = 0; mine = { n: G.name() }; link.onPeer(heard); status(); draw(true); }; return; }
    status(); draw(true);
  }
  function status() { if (!link) return; Object.assign(mine, G.status()); mine.go = null; post(); }
  let shown = ""; function draw(force) {
    if (!link || !open) return; const m = $("#modal"), ok = !!peer && !!peer.s.o, host = ok && link.me < peer.id; if (ok) me = host ? 0 : 1; const ready = ok && G.full() && peer.s.f, key = [ok, host, ready, ok && peer.s.n].join(); if (key === shown && !force) return; shown = key;
    m.innerHTML = `<div class="plate" role="dialog" aria-label="함께 하기"><p class="plate__k">함께 하기</p><p class="duo-s on"><i></i><b></b></p><p class="duo-s${ok ? " on" : ""}"><i></i><b></b></p><p class="duo-t" aria-live="polite">${ok ? "문은 둘 다 눌러야 닫혀요." : link.invite ? "링크로 들어온 사람과 함께 해요." : "상대 휴대폰에서도 「함께 하기」를 눌러 주세요."}</p>${!ok && link.us ? OTHER : ""}${!ok && link.invite ? `<button class="bt bt--go" data-invite>초대 링크 보내기</button>` : ""}${ok && link.us ? `<p class="duo-t">${ready ? "곧 문이 열려요." : "그림을 받는 중"}</p>` : ok && host ? `<button class="bt bt--go" data-start${ready ? "" : " disabled"}>${ready ? "시작하기" : "그림을 받는 중"}</button>` : ok ? `<p class="duo-t">${ready ? "상대가 시작하면 문이 열려요." : "그림을 받는 중"}</p>` : ""}<button class="bt bt--t" data-x>나가기</button></div>`; m.hidden = false;
    const b = m.querySelectorAll(".duo-s b"); b[0].textContent = mine.n; b[1].textContent = ok ? peer.s.n : "기다리는 중"; const v = m.querySelector("[data-invite]"); if (v) v.onclick = () => invite(v); const s = m.querySelector("[data-start]"); if (s) s.onclick = () => { G.unlock(); launch(); }; m.querySelector("[data-x]").onclick = () => { leave(); m.hidden = true; }; const o = m.querySelector("[data-other]"); if (o) o.onclick = others;
    clearTimeout(auto); if (link.us && host && ready) auto = setTimeout(() => { if (open && !on && link && link.us && peer && peer.s.o && peer.s.f && G.full()) launch(); }, 1400);
  }
  async function invite(b) {
    const url = link.invite; if (navigator.share) { try { await navigator.share({ title: "심야 승강기", text: `${mine.n} 님이 심야 승강기에 초대했어요`, url }); return; } catch (e) { if (e.name === "AbortError") return; } }
    let ok = false; try { await navigator.clipboard.writeText(url); ok = true; } catch (e) {} b.textContent = ok ? "링크를 복사했어요" : "복사하지 못했어요"; setTimeout(() => { if (b.isConnected) b.textContent = "초대 링크 보내기"; }, 1800);
  }
  setInterval(() => { if (open && link && !on) { const f = G.status(); if (f.f !== mine.f) { Object.assign(mine, f); post(); draw(); } } }, 400);

  const api = { splits: 0, bind(o) { G = o; [EV.sound, EV.music, EV.marks, EV.glass].forEach(plain); $("#duo-wait [data-alone]").onclick = alone; $("#duo-wait [data-quit]").onclick = () => G.quit(); }, pump, send, seed, lobby, finish, leave, lamp, mark, press, pause(v) { if (on) { mine.p = v ? 1 : 0; post(); } },
    get on() { return on; }, get me() { return me; }, get other() { return 1 - me; }, get tick() { return T; }, get delay() { return delay; }, get linked() { return !!link; } };
  return api;
})();
