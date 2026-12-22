/**
 * PLAY › 조안이네 농장 (#farm) — 둘이 함께 가꾸는 힐링 농장 (사용자 요청 2026-12-22)
 * ---------------------------------------------------------
 * 규칙 farm-engine.js · 입체 화면 farm-scene.js · 두 휴대폰 잇기 farm-sync.js · 소리 farm-sound.js. 이 파일은 누르는 것과 글만 맡음
 * 화면 전체를 덮는 층(.fm)이라 사이트 머리 · 탭바 · 토스트 대신 여기 것을 씀. 모양은 farm.css
 * 분위기 원칙: 재촉 · 벌 · 비교하는 문구를 쓰지 않음(안 되는 일도 부드럽게)
 */
window.JJ = window.JJ || {};
JJ.views = JJ.views || {};
JJ.views.farm = (function () {
  const E = JJ.farmEngine, SOUND = JJ.farmSound, V = "?v=20261222-farm";
  const esc = (v) => JJ.esc(String(v == null ? "" : v));
  const store = { get(k) { try { return localStorage.getItem("jj.farm." + k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem("jj.farm." + k, v); } catch (e) {} } };
  const pic = (k, c) => `<img class="${c || "fm-i"}" src="assets/farm/icons/${k === "bee" ? "beehive" : k}.webp${V}" alt="" decoding="async" draggable="false">`;
  const nameOf = (k) => (E.item(k) || E.DECO[k] || E.SHOPS[k] || E.ANIMALS[k] || {}).name || k;
  const coin = (n) => `<span class="fm-n">${pic("coin")}${n.toLocaleString()}</span>`;
  const love = (n) => `<span class="fm-n">${pic("heart")}${n}</span>`;
  // 받침에 따라 을/를 · 이/가
  const jo = (w, a, b) => { const c = w.charCodeAt(w.length - 1) - 44032; return w + (c >= 0 && c % 28 ? a : b); };
  function left(ms) {
    const s = Math.max(0, Math.ceil(ms / 1000)); if (s < 60) return s + "초";
    const m = Math.ceil(s / 60); if (m < 60) return m + "분";
    return Math.floor(m / 60) + "시간" + (m % 60 ? " " + (m % 60) + "분" : "");
  }
  const dur = (min) => left(min * 60000);

  function seatOf() {
    const q = new URLSearchParams(location.search).get("as");
    if (JJ.farmSync.local && (q === "0" || q === "1")) return Number(q);
    const name = ((JJ.cloud.user() || {}).name || "").trim().toLowerCase();
    const i = [0, 1].find((n) => name && [JJ.config.people[n], (JJ.config.peopleEn || [])[n]].some((x) => x && name.includes(x.toLowerCase())));
    if (i != null) return i;
    const saved = localStorage.getItem("jj.game.seat"); // 놀이 공간 게임이 같이 쓰는 자리
    return saved === "0" || saved === "1" ? Number(saved) : null;
  }

  function mount(root) {
    const box = root.querySelector(".fm"), $ = (s) => box.querySelector(s);
    const names = JJ.config.people.slice(0, 2);
    let me = seatOf(), S = null, prev = null, scene = null, net = null, dead = false, online = false;
    let seed = "", mode = "", sheet = "", arg = null, pickItem = "", tab = "", fishT = 0, fishOn = 0, stroke = "", lvSeen = 0, told = false;
    document.documentElement.classList.add("is-farm");
    if (JJ.cloud.keepAlive) JJ.cloud.keepAlive(true);
    const now = () => (net ? net.now() : Date.now());

    /* ---------- 시작 ---------- */
    function start() {
      if (me == null) {
        box.innerHTML = `<div class="fm-gate"><div class="fm-gate__in">${pic("joan", "fm-gate__p")}${pic("junho", "fm-gate__p")}<h1>누구의 휴대폰인가요?</h1><div class="fm-row">${names.map((n, i) => `<button type="button" class="fm-b" data-seat="${i}">${esc(n)}</button>`).join("")}</div><a class="fm-link" href="#/playroom">놀이 공간으로</a></div></div>`;
        return;
      }
      if (!JJ.farmSync.ready) { fail("두 휴대폰을 잇는 설정이 아직 없어요."); return; }
      box.innerHTML = `<canvas class="fm-cv" aria-label="농장"></canvas>
        <div class="fm-top"><a class="fm-c fm-back" href="#/playroom" aria-label="놀이 공간으로 나가기"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></a>
          <button type="button" class="fm-c fm-lv" data-open="home"></button><span class="fm-gap"></span>
          <span class="fm-c fm-coin"></span><button type="button" class="fm-c fm-you" data-do="you"></button>
          <button type="button" class="fm-c fm-snd" data-do="sound" aria-label="소리"></button></div>
        <div class="fm-quest"></div>
        <div class="fm-low"><div class="fm-tip" role="status" aria-live="polite"></div><div class="fm-tray" hidden></div><nav class="fm-dock" aria-label="농장 메뉴"></nav></div>
        <dialog class="fm-sheet"></dialog><dialog class="fm-pop"></dialog>
        <div class="fm-gate fm-load"><div class="fm-gate__in">${pic("carrot", "fm-gate__c")}${pic("tomato", "fm-gate__c")}${pic("pea", "fm-gate__c")}<p>작물 친구들을 깨우는 중이에요</p></div></div>`;
      const cv = $(".fm-cv");
      const conn = JJ.farmSync.open({
        who: me,
        onState(s) { prev = S || s; S = s; if (scene) first(); },
        onRemote(w, m) { if (scene && prev) show(w, m, prev, S); },
        onOnline(v) { const was = online; online = v; if (scene && S) { scene.sync(S, online); hud(); if (v && !was) tip(`${jo(names[1 - me], "이", "가")} 농장에 왔어요`); } },
        onError(e) { if (!S) fail(e.message); else tip(e.message); },
      });
      net = conn;
      JJ.farmScene.create(cv, {
        me, now, hour: hourArg(), season: new URLSearchParams(location.search).get("season") || undefined, onTap: tap, canPaint, onPaint: paint, onPaintEnd() { stroke = ""; }, onGhost: ghostBar,
        onSky(c) { document.documentElement.style.setProperty("--jj-edge", c); box.style.setProperty("--fm-sky", c); },
      }).then((sc) => {
        if (dead) { sc.stop(); return; }
        scene = sc; box.fmScene = JJ.farmSync.local ? sc : null; if (S) first();
      }).catch((e) => { console.error(e); fail("농장 그림을 불러오지 못했어요. 인터넷 연결을 확인하고 다시 들어와 주세요."); });
    }
    function hourArg() { const h = new URLSearchParams(location.search).get("hour"); return JJ.farmSync.local && h ? Number(h) : undefined; }
    function fail(t) { if (!dead) box.innerHTML = `<div class="fm-gate"><div class="fm-gate__in">${pic("cat", "fm-gate__p")}<p>${esc(t)}</p><a class="fm-b" href="#/playroom">놀이 공간으로</a></div></div>`; }
    let ready = false;
    function first() {
      scene.sync(S, online); hud();
      if (sheet) paintSheet();
      if (ready) { levelUp(); return; }
      ready = true;
      const l = $(".fm-load"); l.classList.add("is-out"); setTimeout(() => l.remove(), 500);
      lvSeen = Number(store.get("lv" + me)) || E.level(S);
      if (S.seen[me] !== E.day(now())) quiet({ k: "visit" });
      levelUp(); away();
    }

    /* ---------- 수 두기 · 보여 주기 ---------- */
    function send(m) {
      const a = S;
      try { net.send(m); } catch (e) { tip(e.message); return false; }
      show(me, m, a, S); return true;
    }
    const quiet = (m) => { try { net.send(m); } catch (e) {} };
    // 누가 무엇을 했는지 농장에 그대로 보임(내가 한 일 · 상대가 한 일 모두)
    function show(w, m, a, b) {
      scene.act(w, m);
      const mine = w === me, p = m.p != null && a.plots[m.p];
      const snd = (k) => mine && SOUND.play(k);
      if (m.k === "plant") { snd("plant"); const q = scene.plotAt(m.p); scene.burst("dust", q[0], .25, q[1], 5, .3); }
      else if (m.k === "water") { scene.fx("drop", { plot: m.p }, 6); if (p && p.by !== w) scene.fx("heart", { plot: m.p }, 1); if (mine && p && Math.random() < .35) say({ plot: m.p }, ["시원해!", "고마워!", "꿀꺽꿀꺽", "더 클게요"][Math.floor(Math.random() * 4)]); }
      else if (m.k === "harvest" && p) {
        const y = E.yieldOf(p); snd("harvest"); scene.reap(m.p, p.c, y);
        if (y.big) { snd("order"); if (mine) tip(`왕${nameOf(p.c)}! ${y.n}개나 나왔어요`); }
        else if (mine && y.coins) tip(`팝콘이 팡! ${y.coins}코인이 튀어나왔어요`);
        else if (mine && y.gift) tip(`${jo(nameOf(p.c), "이", "가")} ${jo(nameOf(y.gift), "을", "를")} 놓고 갔어요`);
        const s0 = E.starsOf(a.book[p.c]), s1 = E.starsOf(b.book[p.c]);
        if (!a.book[p.c]) found(p.c); else if (s1 > s0) tip(`${nameOf(p.c)}와 더 친해졌어요 ${"★".repeat(s1)}`);
      }
      else if (m.k === "gift" || m.k === "pet") { const an = a.animals.find((x) => x.id === m.id); if (!an) return; if (m.k === "gift") { const it = E.ANIMALS[an.kind].item; scene.fx(it, { animal: m.id }, 1); snd("pop"); if (!a.book[it]) found(it); } scene.fx("heart", { animal: m.id }, m.k === "pet" ? 2 : 1); snd("heart"); }
      else if (m.k === "order") { scene.fx("coin", { x: scene.AT.board[0], z: scene.AT.board[1] }, 3); snd("coin"); }
      else if (m.k === "story") { scene.fx("heart", { animal: "v" }, 5); snd("order"); }
      else if (m.k === "claim" || m.k === "daily") snd("order");
      else if (m.k === "sell") snd("coin");
      else if (m.k === "build" || m.k === "expand" || m.k === "place" || m.k === "move") snd("wood");
      else if (m.k === "take") { snd("pop"); const at = scene.AT[m.b]; a.shops[m.b].q.filter((x) => !b.shops[m.b].q.some((z) => z.end === x.end)).forEach((x, i) => { setTimeout(() => !dead && scene.fx(x.r, { x: at[0] + .4, z: at[1] + 1.4 }, 1), i * 200); if (!a.book[x.r]) found(x.r); }); }
      else if (m.k === "make") snd("wood");
      else if (m.k === "five") { snd("heart"); if (!mine) tip(`${jo(names[w], "이", "가")} 하이파이브를 했어요`); }
      else if (m.k === "note" && !mine && m.t) { snd("note"); tip(`${names[w]}의 쪽지가 도착했어요`); }
      else if (m.k === "adopt") { snd("order"); const n = b.animals[b.animals.length - 1]; if (mine) tip(`${jo(nameOf(n.kind), "이", "가")} 새 식구가 되었어요`); }
      if (mine) hud();
    }
    const say = (w, t) => scene.say(w, t);
    const found = (k) => tip(`도감에 「${nameOf(k)}」 등록!`, k);
    let tipT = 0;
    function tip(t, icon) { const el = $(".fm-tip"); if (!el) return; el.innerHTML = (icon ? pic(icon) : "") + `<span>${esc(t)}</span>`; el.classList.add("is-on"); clearTimeout(tipT); tipT = setTimeout(() => el.classList.remove("is-on"), 2600); }

    /* ---------- 농장 누르기 ---------- */
    const can = (i) => { const p = S.plots[i]; if (!p) return seed ? "plant" : ""; if (now() >= E.readyAt(p)) return "harvest"; return p.w.includes(me) ? "" : "water"; };
    function canPaint(i) { return !!S && !mode && !!can(i); }
    function paint(i, start) { const k = can(i); if (start) stroke = k; if (k && k === stroke) work(i, k); }
    function work(i, k) {
      if (k === "plant") { if (!send({ k, p: i, c: seed })) stroke = ""; } else send({ k, p: i });
    }
    function tap(t) {
      SOUND.unlock();
      if (!S || fishOn) return;
      if (mode === "deco") { if (t && t.type === "deco") { const d = S.deco.find((x) => x.id === t.id); if (d) scene.setPlace({ kind: d.kind, x: d.x, z: d.z, r: d.r, id: d.id }); } return; }
      if (!t) return;
      if (t.type === "plot") {
        const k = can(t.i), p = S.plots[t.i];
        if (k) work(t.i, k);
        else if (!p) { tray("seed"); tip("심을 씨앗을 골라 주세요"); }
        else { const l = E.CROPS[p.c].say, more = left(E.readyAt(p) - now()); say({ plot: t.i }, Math.random() < .5 ? `${more} 뒤에 만나요` : l[Math.floor(Math.random() * l.length)]); }
      } else if (t.type === "animal") {
        const a = S.animals.find((x) => x.id === t.id); if (!a) return;
        if (now() >= E.giftAt(a)) send({ k: "gift", id: a.id });
        else if (a.kind !== "bee" && a.pet[me] !== E.day(now())) { send({ k: "pet", id: a.id }); say({ animal: a.id }, talkOf(a)); }
        else open("animal", a.id);
      } else if (t.type === "person") { if (t.who === me) say({ animal: "p" + me }, ["오늘도 느긋하게", "뭐부터 해 볼까?", "흙냄새 좋다"][Math.floor(Math.random() * 3)]); else you(); }
      else if (t.type === "house") open("home");
      else if (t.type === "coop") open("adopt");
      else if (t.type === "board") open("quest");
      else if (t.type === "mail") open("note");
      else if (t.type === "visitor") open("story", t.w);
      else if (t.type === "shop") open(S.shops[t.b] ? "shop" : "build", t.b);
      else if (t.type === "expand") open("expand");
      else if (t.type === "pond") fish();
    }
    const talkOf = (a) => ({ cat: ["야옹", "골골골", "츄르?"], hen: ["꼬꼬!", "꼬꼬댁"], puppy: ["멍!", "헥헥", "놀자!"], sheep: ["메에~", "폭신하지?"], cow: ["음머~", "우유 줄까?"] }[a.kind] || ["♪"])[Math.floor(Math.random() * 2)];
    function you() {
      const n = names[1 - me];
      if (!online) { const l = S.log.find((x) => x.who === 1 - me); tip(l ? `${jo(n, "은", "는")} ${ago(l.t)} 다녀갔어요` : `아직 ${jo(n, "이", "가")} 오지 않았어요`); return; }
      if (S.five === E.day(now())) { scene.act(me, { k: "five" }); return; }
      if (send({ k: "five" })) tip("짝! 오늘의 하이파이브 하트 3");
    }
    const ago = (t) => { const m = Math.floor((now() - t) / 60000); return m < 1 ? "방금" : m < 60 ? m + "분 전에" : m < 1440 ? Math.floor(m / 60) + "시간 전에" : Math.floor(m / 1440) + "일 전에"; };

    /* ---------- 위 · 아래 ---------- */
    let hudKey = "";
    function jobs() { // 지금 받을 수 있는 것
      const q = E.mainQuest(S); let n = q && E.count(S, q.k) >= q.n ? 1 : 0;
      [0, 1, 2].forEach((i) => { const x = E.dailyN(S, i); if (!x.done && x.n >= x.q.n) n++; });
      S.orders.forEach((o) => { if (E.has(S, o.need)) n++; });
      return n;
    }
    function hud() {
      const lv = E.level(S), nx = E.nextLevel(S), q = E.mainQuest(S), y = S.notes[1 - me];
      const fresh = y && String(y.at) !== store.get("note" + me), n = jobs(), done = q ? Math.min(q.n, E.count(S, q.k)) : 0;
      const key = [lv, S.hearts, S.coins, online, S.main, done, n, fresh, mode, SOUND.on()].join();
      if (key === hudKey) return; hudKey = key;
      $(".fm-lv").innerHTML = `${pic("heart")}<b>${lv}</b><span class="fm-bar"><i style="width:${Math.round((S.hearts - nx.from) / (nx.to - nx.from) * 100)}%"></i></span>`;
      $(".fm-lv").setAttribute("aria-label", `농장 ${lv}레벨, 다음 레벨까지 하트 ${nx.to - S.hearts}`);
      $(".fm-coin").innerHTML = pic("coin") + S.coins.toLocaleString();
      const u = $(".fm-you"); u.classList.toggle("is-on", online); u.innerHTML = pic(["junho", "joan"][1 - me]) + "<i></i>"; u.setAttribute("aria-label", `${names[1 - me]} ${online ? "함께 있음" : "지금은 없음"}`);
      $(".fm-snd").innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/>${SOUND.on() ? '<path d="M15.5 9a4 4 0 010 6M18 6.5a8 8 0 010 11"/>' : '<path d="M16 9.5l5 5M21 9.5l-5 5"/>'}</svg>`;
      const el = $(".fm-quest"); el.hidden = !!mode || !q;
      if (q) el.innerHTML = `<button type="button" class="fm-q${done >= q.n ? " is-done" : ""}" ${done >= q.n ? `data-send='${JSON.stringify({ k: "claim", i: S.main })}'` : 'data-do="guide"'}><b>${esc(q.t)}</b><span>${done >= q.n ? "다 했어요! 눌러서 받기" : esc(q.d)}</span><em>${done >= q.n ? pic("coin") + q.coins : done + "/" + q.n}</em></button>`;
      $(".fm-dock").innerHTML = [["seed", "strawberry", "씨앗"], ["barn", "egg", "창고"], ["quest", "board", "부탁", n], ["deco", "flowers", "꾸미기"], ["note", "mailbox", "쪽지", fresh ? "●" : 0]]
        .map(([k, i, t, b]) => `<button type="button" class="fm-d${mode === k || (k === "seed" && !$(".fm-tray").hidden && !mode) ? " is-on" : ""}" data-dock="${k}">${pic(i)}<span>${t}</span>${b ? `<i class="fm-dot">${b === "●" ? "" : b}</i>` : ""}</button>`).join("");
    }
    // 길잡이를 누르면 그 일을 하는 곳을 보여 줌
    function guide(k) {
      const A = scene.AT, [a, b] = k.split(":"), hop = (id) => { const x = scene.actors[id]; return x ? [x.x, x.z] : null; };
      const pet = S.animals.find((x) => x.kind !== "bee" && x.pet[me] !== E.day(now()));
      if (a === "place") { tray("deco"); return; }
      if (a === "order") { open("quest"); return; }
      if (a === "book" || a === "level") { open("home"); return; }
      if (a === "make") { const r = E.RECIPES[b]; open(S.shops[r.at] ? "shop" : "build", r.at); return; }
      if (a === "plant") tray("seed");
      const p = a === "shop" ? A[b] : a === "animal" ? A.coop : a === "fish" ? A.pond : a === "pet" ? (pet && hop(pet.id)) || A.coop : scene.plotAt(4);
      scene.center(p[0] * .9, p[1] * .9, .85);
      if (a === "shop" || a === "animal") tip(a === "shop" ? "표지판을 누르면 지을 수 있어요" : "동물 우리 집을 누르면 데려올 수 있어요");
      if (a === "fish") tip("연못을 눌러 찌를 던져 보세요");
    }
    // 씨앗 · 꾸미기 줄
    function tray(k) {
      const el = $(".fm-tray"), lv = E.level(S);
      mode = k === "deco" ? "deco" : ""; if (k !== "seed") seed = "";
      scene.setEdit(mode === "deco"); if (mode !== "deco") scene.setPlace(null);
      el.hidden = !k; hudKey = ""; hud();
      if (k === "seed") {
        const l = Object.keys(E.CROPS), open = l.filter((c) => E.CROPS[c].lv <= lv), nextLv = Math.min(...l.filter((c) => E.CROPS[c].lv > lv).map((c) => E.CROPS[c].lv));
        if (!seed || !open.includes(seed)) seed = open.includes(store.get("seed")) ? store.get("seed") : open[0];
        el.innerHTML = `<div class="fm-strip">${open.reverse().map((c) => `<button type="button" class="fm-s${c === seed ? " is-on" : ""}" data-seed="${c}">${pic(c)}<b>${E.CROPS[c].name}</b><span>${pic("coin")}${E.CROPS[c].seed} · ${dur(E.CROPS[c].min)}</span></button>`).join("")}${l.filter((c) => E.CROPS[c].lv === nextLv).map((c) => `<span class="fm-s is-lock">${pic(c)}<b>${E.CROPS[c].name}</b><span>${nextLv}레벨에 만나요</span></span>`).join("")}</div>${about()}`;
      } else if (k === "deco") {
        const m = E.month(now()), rank = (d) => (S.gifts[d] ? 0 : E.DECO[d].months ? 1 : 2);
        const l = Object.keys(E.DECO).filter((d) => (E.DECO[d].gift ? S.gifts[d] : E.DECO[d].lv <= lv + 2 && (!E.DECO[d].months || E.DECO[d].months.includes(m)))).sort((a, b) => rank(a) - rank(b));
        el.innerHTML = `<div class="fm-strip">${l.map((d) => { const x = E.DECO[d], lock = !x.gift && x.lv > lv; return `<${lock ? "span" : `button type="button" data-deco="${d}"`} class="fm-s${lock ? " is-lock" : ""}">${pic(d)}<b>${x.name}</b><span>${x.gift ? "선물 " + S.gifts[d] + "개" : lock ? x.lv + "레벨에 만나요" : pic("coin") + x.cost}</span></${lock ? "span" : "button"}>`; }).join("")}</div><p class="fm-about">놓인 장식을 누르면 옮기거나 치울 수 있어요</p>`;
      }
      if (k) { el.querySelector(".is-on")?.scrollIntoView({ inline: "center", block: "nearest" }); }
    }
    const about = () => `<p class="fm-about"><b>${esc(E.CROPS[seed].nick)}</b> ${esc(E.CROPS[seed].trait)}</p>`;
    function ghostBar(g) {
      const el = $(".fm-tray"), d = E.DECO[g.kind];
      el.innerHTML = `<div class="fm-ghost"><b>${d.name}</b><span>${g.ok ? "끌어서 옮길 수 있어요" : "여기에는 놓을 수 없어요"}</span><div class="fm-row"><button type="button" class="fm-b is-line" data-do="g-x">취소</button><button type="button" class="fm-b is-line" data-do="g-r">돌리기</button>${g.id ? `<button type="button" class="fm-b is-line" data-do="g-del">치우기</button>` : ""}<button type="button" class="fm-b" data-do="g-ok"${g.ok ? "" : " disabled"}>${g.id ? "여기로" : d.gift ? "놓기" : "놓기 " + coin(d.cost)}</button></div></div>`;
    }
    function ghostDo(k) {
      const g = scene.ghost(); if (!g) return;
      if (k === "g-r") { scene.rotateGhost(); return; }
      let again = null;
      if (k === "g-ok") { const r = (g.r || 0) & 3; if (!send(g.id ? { k: "move", id: g.id, x: g.x, z: g.z, r } : { k: "place", kind: g.kind, x: g.x, z: g.z, r })) return; if (!g.id && ["stone", "fence", "flowers", "bush"].includes(g.kind) && S.coins >= E.DECO[g.kind].cost) again = { kind: g.kind, x: null, r }; }
      if (k === "g-del" && send({ k: "remove", id: g.id })) tip(E.DECO[g.kind].gift ? "선물 상자에 넣어 뒀어요" : "값을 그대로 돌려받았어요");
      scene.setPlace(null); if (again) scene.setPlace(again); else tray("deco");
    }

    /* ---------- 낚시 ---------- */
    function fish() {
      if (E.level(S) < E.FISH_LV) { tip(`낚시는 ${E.FISH_LV}레벨에 열려요`); return; }
      const f = S.fish[me], used = f.d === E.day(now()) ? f.n : 0;
      if (used >= E.FISH_DAY) { tip("오늘은 물고기들도 쉬고 싶대요. 내일 또 만나요"); return; }
      tray(""); fishOn = 1; scene.fishing(1);
      const at = scene.AT.pond; scene.center(at[0] + 1.2, at[1], .8);
      bar("찌를 바라보며 기다려요", "", used);
      fishT = setTimeout(() => { fishOn = 2; scene.fishing(2); SOUND.play("tap"); if (navigator.vibrate) navigator.vibrate(60); bar("물었어요!", "당기기", used); }, 1800 + Math.random() * 3200);
    }
    function bar(t, b, used) { const el = $(".fm-tray"); el.hidden = false; el.innerHTML = `<div class="fm-ghost"><b>${t}</b><span>오늘 ${used}/${E.FISH_DAY}번</span><div class="fm-row"><button type="button" class="fm-b is-line" data-do="f-x">그만하기</button><button type="button" class="fm-b" data-do="f-pull"${b ? "" : " disabled"}>당기기</button></div></div>`; }
    function pull(ok) {
      clearTimeout(fishT); scene.fishing(0); fishOn = 0; $(".fm-tray").hidden = true;
      if (!ok) return;
      const r = Math.floor(Math.random() * 1e6) / 1e6, k = E.fishFor(r, now()), neu = !S.book[k];
      if (!send({ k: "fish", r })) return;
      SOUND.play("harvest"); const p = scene.AT.pond; scene.fx(k, { x: p[0] + .4, z: p[1] }, 1); scene.burst("wave", p[0] + .35, 0, p[1] + .1, 5, .5, .1);
      pop(`${pic(k, "fm-big")}<h2>${neu ? "처음 만난 " : ""}${nameOf(k)}!</h2><p>${{ fish_bung: "통통하고 순한 친구예요", fish_song: "물 맑은 곳을 좋아해요", fish_cat: "수염이 멋진 연못의 어른이에요", fish_koi: "좋은 일이 생길 것 같아요", fish_moon: "달밤에만 올라오는 귀한 손님이에요", boot: "누가 두고 갔을까요? 화분으로 써도 귀엽겠어요" }[k]}</p>`, [["다시 던지기", "f-again"], ["그만하기", ""]]);
    }

    /* ---------- 알림 창 ---------- */
    let queue = [];
    function pop(html, btns) { queue.push([html, btns]); if (!$(".fm-pop").open) nextPop(); }
    function nextPop() { const d = $(".fm-pop"), x = queue.shift(); if (!x) return; d.innerHTML = `<div class="fm-pop__in">${x[0]}<div class="fm-row">${x[1].map(([t, k], i) => `<button type="button" class="fm-b${i && x[1].length > 1 ? " is-line" : ""}" data-pop="${k}">${t}</button>`).join("")}</div></div>`; if (!d.open) d.showModal(); }
    function levelUp() {
      const lv = E.level(S); if (lv <= lvSeen) { store.set("lv" + me, lvSeen = lv); return; }
      const gets = []; for (let l = lvSeen + 1; l <= lv; l++) gets.push(...E.unlocks(l));
      lvSeen = lv; store.set("lv" + me, lv); SOUND.play("level");
      const c = scene.plotAt(4); scene.burst("spark", c[0], 1, c[1], 20, .4); scene.burst("heart", c[0], 1, c[1], 12, .4);
      setTimeout(() => { if (!dead) pop(`<p class="fm-pop__k">농장이 자랐어요</p><h2 class="fm-pop__lv">${pic("heart")}${lv}레벨</h2>${gets.length ? `<p>새로 할 수 있어요</p><ul class="fm-new">${gets.map((u) => `<li>${pic(u.icon)}<b>${esc(u.name)}</b><span>${u.kind}</span></li>`).join("")}</ul>` : "<p>둘이 함께 가꾼 덕분이에요</p>"}`, [["좋아요", ""]]); if (!$(".fm-tray").hidden && !mode) tray("seed"); }, 700);
    }
    const WORD = { water: "물 주기", harvest: "수확", plant: "씨앗 심기", make: "만들기", order: "주문", story: "이웃 부탁", gift: "동물 선물", pet: "쓰다듬기", fish: "낚시", place: "꾸미기", adopt: "새 식구", build: "건물 짓기", expand: "밭 넓히기" };
    function away() {
      const t = Number(store.get("at" + me)) || 0, sum = {}; store.set("at" + me, now());
      if (!t) { pop(`${pic("rabbit", "fm-big")}<h2>어서 오렴</h2><p>오늘부터 여기가 너희 둘의 농장이란다.<br>작물은 시들지 않고, 동물도 늘 기다려 주니<br>생각날 때 들러 천천히 가꾸면 돼.</p>`, [["시작하기", "hello"]]); return; }
      S.log.filter((x) => x.who === 1 - me && x.t > t && WORD[x.k]).forEach((x) => { sum[x.k] = (sum[x.k] || 0) + (["water", "plant", "pet", "order", "story", "fish"].includes(x.k) ? x.n : 1); });
      const l = Object.keys(sum); if (l.length) pop(`${pic(["junho", "joan"][1 - me], "fm-big")}<h2>${esc(jo(names[1 - me], "이", "가"))} 다녀갔어요</h2><ul class="fm-did">${l.slice(0, 5).map((k) => `<li>${WORD[k]} <b>${sum[k]}</b></li>`).join("")}</ul>`, [["고마워", ""]]);
    }

    /* ---------- 창 ---------- */
    function open(k, a) { SOUND.play("tap"); sheet = k; arg = a; pickItem = ""; if (k === "home") tab = tab || "book"; tray(""); paintSheet(true); const d = $(".fm-sheet"); if (!d.open) d.showModal(); d.querySelector(".fm-sheet__b").scrollTop = 0; }
    const needs = (n) => `<span class="fm-need">${Object.keys(n).map((k) => `<span class="${(S.items[k] || 0) >= n[k] ? "is-ok" : ""}">${pic(k)}<b>${Math.min(S.items[k] || 0, 999)}</b>/${n[k]}</span>`).join("")}</span>`;
    const btn = (m, t, ok) => `<button type="button" class="fm-b" data-send='${esc(JSON.stringify(m))}'${ok === false ? " disabled" : ""}>${t}</button>`;
    const until = (t) => `<span data-until="${t}">${left(t - now())}</span>`;
    const SHEET = {
      quest() {
        const q = E.mainQuest(S), c = q && Math.min(q.n, E.count(S, q.k)), lv = E.level(S);
        return ["부탁", `${q ? `<section class="fm-card is-main"><p class="fm-k">길잡이</p><h3>${esc(q.t)}</h3><p>${esc(q.d)}</p><div class="fm-line"><span class="fm-bar"><i style="width:${c / q.n * 100}%"></i></span><b>${c}/${q.n}</b>${btn({ k: "claim", i: S.main }, "받기 " + coin(q.coins), c >= q.n)}</div></section>` : ""}
          <h4 class="fm-h">주문 게시판</h4>${S.orders.map((o) => { const n = E.NEIGHBORS[o.who]; return `<section class="fm-card fm-order">${pic(n.id, "fm-face")}<div><b>${n.name}</b><p>${esc(n.lines[o.line])}</p>${needs(o.need)}</div><div class="fm-side"><span class="fm-pay">${coin(o.coins)}${love(o.hearts)}</span>${btn({ k: "order", id: o.id }, "전해 주기", E.has(S, o.need))}<button type="button" class="fm-link" data-send='${JSON.stringify({ k: "skip", id: o.id })}'>다른 주문</button></div></section>`; }).join("")}
          <h4 class="fm-h">오늘의 부탁 <span>날마다 새로 와요. 못 해도 괜찮아요</span></h4><section class="fm-card">${[0, 1, 2].map((i) => { const x = E.dailyN(S, i); return `<div class="fm-day${x.done ? " is-done" : ""}"><b>${x.q.t}</b><span>${x.n}/${x.q.n}</span>${x.done ? '<span class="fm-ok">완료</span>' : btn({ k: "daily", d: S.daily.d, i }, coin(10 + 5 * lv), x.n >= x.q.n)}</div>`; }).join("")}</section>
          <h4 class="fm-h">이웃 이야기</h4><div class="fm-folk">${E.NEIGHBORS.map((n, i) => { const st = E.storyStep(S, i), lock = st && st.lv > lv; return `<button type="button" class="fm-fk" data-story="${i}">${pic(n.id)}<b>${n.name}</b><span class="fm-dots">${E.STORY[i].map((_, j) => `<i class="${j < S.story[i] ? "is-on" : ""}"></i>`).join("")}</span><span>${!st ? "단짝이 되었어요" : lock ? st.lv + "레벨에 이어져요" : "부탁이 있어요"}</span></button>`; }).join("")}</div>`];
      },
      story() {
        const n = E.NEIGHBORS[arg], st = E.storyStep(S, arg), last = E.STORY[arg][S.story[arg] - 1], lock = st && st.lv > E.level(S);
        return [n.name, `<div class="fm-tell">${pic(n.id, "fm-big")}${last && !told ? "" : ""}${told && last ? `<blockquote>${esc(last.bye)}</blockquote>${last.gift ? `<p class="fm-gift">${pic(last.gift)}<span><b>${E.DECO[last.gift].name}</b> 선물을 받았어요. 「꾸미기」에서 놓아 보세요</span></p>` : ""}` : st && !lock ? `<blockquote>${esc(st.say)}</blockquote>${needs(st.need)}<p class="fm-pay">${coin(st.coins)}${love(st.hearts)}${st.gift ? pic(st.gift) + "선물" : ""}</p>${btn({ k: "story", w: arg, i: S.story[arg] }, "전해 주기", E.has(S, st.need))}` : `<blockquote>${st ? `${st.lv}레벨이 되면 다시 들를게요. 천천히 하세요.` : esc(last.bye)}</blockquote>`}</div>`];
      },
      barn() {
        const l = [E.CROPS, E.GOODS, E.RECIPES, E.FISH].flatMap((t) => Object.keys(t)).filter((k) => S.items[k]); if (!l.includes(pickItem)) pickItem = "";
        const it = pickItem && E.item(pickItem), n = S.items[pickItem];
        return ["창고", l.length ? `<div class="fm-grid">${l.map((k) => `<button type="button" class="fm-g${k === pickItem ? " is-on" : ""}" data-item="${k}">${pic(k)}<b>${nameOf(k)}</b><i>${S.items[k]}</i></button>`).join("")}</div>` : `<p class="fm-none">${pic("carrot")}<br>아직 비어 있어요. 작물을 거두면 여기에 모여요.</p>`,
          it ? `<div class="fm-sell"><span><b>${it.name}</b> 한 개 ${coin(it.sell)}</span><div class="fm-row">${[1, Math.floor(n / 2), n].filter((x, i, a) => x > 0 && a.indexOf(x) === i).map((x) => btn({ k: "sell", i: pickItem, n: x }, `${x === n && n > 1 ? "모두" : x + "개"} 팔기`)).join("")}</div></div>` : l.length ? '<p class="fm-sell">물건을 누르면 팔 수 있어요</p>' : ""];
      },
      shop() {
        const b = S.shops[arg], t = now(), lv = E.level(S), done = b.q.some((x) => x.end <= t);
        return [E.SHOPS[arg].name, `<div class="fm-slots">${Array.from({ length: E.slots(S) }, (_, i) => { const x = b.q[i]; return x ? `<span class="fm-slot${x.end <= t ? " is-done" : ""}">${pic(x.r)}<em>${x.end <= t ? "완성" : until(x.end)}</em></span>` : '<span class="fm-slot is-empty"></span>'; }).join("")}${btn({ k: "take", b: arg }, "꺼내기", done)}</div>
          ${Object.keys(E.RECIPES).filter((r) => E.RECIPES[r].at === arg).map((r) => { const x = E.RECIPES[r], lock = x.lv > lv; return `<section class="fm-card fm-order${lock ? " is-lock" : ""}">${pic(r, "fm-face")}<div><b>${x.name}</b>${lock ? `<p>${x.lv}레벨에 만들 수 있어요</p>` : `<p>${dur(x.min)} · 팔면 ${x.sell}코인</p>${needs(x.need)}`}</div>${lock ? "" : `<div class="fm-side">${btn({ k: "make", r }, "만들기", E.has(S, x.need) && b.q.length < E.slots(S))}</div>`}</section>`; }).join("")}`];
      },
      build() {
        const b = E.SHOPS[arg];
        return [b.name + " 짓기", `<div class="fm-tell">${pic(arg, "fm-big")}<p>${{ kitchen: "밀로 빵을 굽고 딸기로 잼을 만들 수 있어요", florist: "꽃다발과 양초를 만들 수 있어요", knithut: "양털로 목도리와 모자를 떠요. 조안이가 제일 좋아할 곳이에요" }[arg]}</p>${needs(b.need)}${btn({ k: "build", b: arg }, "짓기 " + coin(b.cost), E.has(S, b.need) && S.coins >= b.cost)}</div>`];
      },
      expand() {
        const f = E.expand(S); if (!f) return ["밭", '<p class="fm-none">밭을 다 넓혔어요</p>']; const lock = f.lv > E.level(S);
        return ["밭 넓히기", `<div class="fm-tell">${pic("tomato", "fm-big")}<p>${S.plots.length}칸에서 <b>${f.n}칸</b>으로 넓혀요</p>${lock ? `<p>${f.lv}레벨이 되면 할 수 있어요</p>` : btn({ k: "expand" }, "넓히기 " + coin(f.cost), S.coins >= f.cost)}</div>`];
      },
      adopt() {
        return ["동물 친구들", Object.keys(E.ANIMALS).filter((k) => E.ANIMALS[k].cost).map((k) => { const a = E.ANIMALS[k], n = S.animals.filter((x) => x.kind === k).length, lock = a.lv > E.level(S); return `<section class="fm-card fm-order${lock ? " is-lock" : ""}">${pic(k, "fm-face")}<div><b>${a.name}</b><p>${lock ? a.lv + "레벨에 만나요" : `${dur(a.min)}마다 ${jo(nameOf(a.item), "을", "를")} 줘요 · ${n}/${a.max}`}</p></div>${lock ? "" : `<div class="fm-side">${n >= a.max ? '<span class="fm-ok">모두 모였어요</span>' : btn({ k: "adopt", kind: k }, "데려오기 " + coin(a.cost), S.coins >= a.cost)}</div>`}</section>`; }).join("")];
      },
      animal() {
        const a = S.animals.find((x) => x.id === arg), k = E.ANIMALS[a.kind];
        return [a.name || k.name, `<div class="fm-tell">${pic(a.kind, "fm-big")}<p>${k.item ? `${until(E.giftAt(a))} 뒤에 ${jo(nameOf(k.item), "을", "를")} 줘요` : "햇볕 드는 자리를 찾아다니는 중이에요"}</p><form class="fm-name" data-form="name"><input class="fm-in" name="t" maxlength="${E.NAME_MAX}" placeholder="이름을 지어 주세요" value="${esc(a.name || "")}" aria-label="동물 이름"><button class="fm-b">저장</button></form></div>`];
      },
      note() {
        const y = S.notes[1 - me], m = S.notes[me]; if (y) store.set("note" + me, String(y.at));
        const L = { plant: "심기", water: "물 주기", harvest: "수확", sell: "팔기", gift: "받기", make: "만들기", fish: "낚시", order: "주문", story: "이야기", level: "", build: "짓기", adopt: "새 식구", place: "꾸미기", star: "단짝" };
        return ["쪽지", `<section class="fm-letter">${pic(["junho", "joan"][1 - me], "fm-face")}<div>${y ? `<p>${esc(y.t)}</p><span>${names[1 - me]} · ${ago(y.at).replace("에", "")}</span>` : `<p class="is-none">아직 ${names[1 - me]}의 쪽지가 없어요</p>`}</div></section>
          <form class="fm-write" data-form="note"><textarea class="fm-in" name="t" rows="3" maxlength="${E.NOTE_MAX}" placeholder="${names[1 - me]}에게 한마디 남겨 보세요" aria-label="내 쪽지">${esc(m ? m.t : "")}</textarea><button class="fm-b">붙여 두기</button></form>
          <h4 class="fm-h">요즘 농장</h4><ul class="fm-log">${S.log.map((x) => `<li>${x.k === "level" ? `${pic("heart")}<span>농장이 <b>${x.what}레벨</b>이 되었어요</span>` : `${pic(["junho", "joan"][x.who])}<span>${x.k === "both" ? "오늘 둘 다 다녀갔어요" : x.k === "five" ? "하이파이브!" : x.k === "quest" || x.k === "daily" ? `「${esc(x.what)}」 완료` : x.k === "expand" ? "밭을 넓혔어요" : x.k === "note" ? "쪽지를 남겼어요" : x.k === "name" ? `「${esc(x.what)}」 이름을 지었어요` : x.k === "pet" ? `${nameOf(x.what)} 쓰다듬기` : `${E.item(x.what) || E.DECO[x.what] || E.SHOPS[x.what] || E.ANIMALS[x.what] ? nameOf(x.what) : esc(x.what)} ${L[x.k] || ""}`}${x.n > 1 && !["pet", "place"].includes(x.k) ? " " + x.n : ""}</span>`}<time>${ago(x.t).replace("에", "")}</time></li>`).join("")}</ul>`];
      },
      home() {
        const lv = E.level(S), nx = E.nextLevel(S);
        const tabs = `<div class="fm-tabs">${[["book", "도감"], ["road", "농장 레벨"]].map(([k, t]) => `<button type="button" class="${tab === k ? "is-on" : ""}" data-tab="${k}">${t}</button>`).join("")}</div>`;
        if (tab === "road") return ["우리 농장", `${tabs}<section class="fm-card is-main"><h3>${lv}레벨</h3><div class="fm-line"><span class="fm-bar"><i style="width:${(S.hearts - nx.from) / (nx.to - nx.from) * 100}%"></i></span><b>${love(`${S.hearts - nx.from}/${nx.to - nx.from}`)}</b></div><p>작물을 거두고, 동물을 쓰다듬고, 서로의 밭에 물을 주면 하트가 모여요</p></section>${E.LEVELS.map((_, i) => i + 1).map((l) => `<section class="fm-road${l <= lv ? " is-on" : ""}"><b>${l}</b><div>${E.unlocks(l).map((u) => `<span>${pic(u.icon)}${esc(u.name)}</span>`).join("")}</div></section>`).join("")}`];
        const cell = (k, x) => `<span class="fm-bk${S.book[k] ? "" : " is-off"}">${pic(k)}<b>${S.book[k] ? x.name : "?"}</b>${S.book[k] ? `<em>${S.book[k]}</em>` : ""}</span>`, all = [E.CROPS, E.GOODS, E.RECIPES, E.FISH].flatMap(Object.keys);
        return ["우리 농장", `${tabs}<h4 class="fm-h">작물 친구들 <span>도감 ${Object.keys(S.book).length}/${all.length}</span></h4>${Object.keys(E.CROPS).map((k) => { const c = E.CROPS[k], n = S.book[k] || 0, st = E.starsOf(n), lock = c.lv > lv; return `<section class="fm-card fm-order fm-pal${n ? "" : " is-off"}">${pic(k, "fm-face")}<div><b>${n || !lock ? c.nick : "아직 만나지 못했어요"}</b><p>${lock && !n ? c.lv + "레벨에 만나요" : c.trait}</p></div><div class="fm-side"><span class="fm-star">${E.STARS.map((_, i) => `<i class="${i < st ? "is-on" : ""}">★</i>`).join("")}</span><span>${n ? (E.STARS[st] ? `${n}/${E.STARS[st]}` : n + "개") : ""}</span></div></section>`; }).join("")}
          ${[["동물 선물", E.GOODS], ["우리가 만든 것", E.RECIPES], ["연못 친구들", E.FISH]].map(([t, o]) => `<h4 class="fm-h">${t}</h4><div class="fm-grid">${Object.keys(o).map((k) => cell(k, o[k])).join("")}</div>`).join("")}`];
      },
    };
    function paintSheet(fresh) {
      const d = $(".fm-sheet"); if (!sheet) return;
      if (!fresh && d.contains(document.activeElement) && /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return; // 글을 쓰는 동안은 그대로
      const [title, body, foot] = SHEET[sheet](), top = fresh || !d.querySelector(".fm-sheet__b") ? 0 : d.querySelector(".fm-sheet__b").scrollTop;
      d.innerHTML = `<div class="fm-sheet__h"><h2>${esc(title)}</h2>${["barn", "adopt", "build", "expand"].includes(sheet) ? coin(S.coins) : ""}<button type="button" class="fm-x" data-do="close" aria-label="닫기"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div><div class="fm-sheet__b">${body}</div>${foot ? `<div class="fm-sheet__f">${foot}</div>` : ""}`;
      d.querySelector(".fm-sheet__b").scrollTop = top;
    }
    function close() { const d = $(".fm-sheet"); sheet = ""; told = false; if (d && d.open) d.close(); hudKey = ""; if (S) hud(); }

    /* ---------- 누르기 ---------- */
    function click(e) {
      const t = e.target.closest("button,a,dialog"); if (!t || !box.contains(t)) return;
      SOUND.unlock();
      if (t.matches("dialog.fm-sheet")) { if (e.target === t) close(); return; }
      const d = t.dataset;
      if (d.seat) { me = Number(d.seat); localStorage.setItem("jj.game.seat", d.seat); start(); }
      else if (d.open) open(d.open);
      else if (d.dock) { if (d.dock === "seed" || d.dock === "deco") { const on = d.dock === "deco" ? mode === "deco" : !$(".fm-tray").hidden && !mode; SOUND.play("tap"); tray(on || fishOn ? "" : d.dock); } else if (!fishOn) open(d.dock); }
      else if (d.seed) { seed = d.seed; store.set("seed", seed); SOUND.play("tap"); box.querySelectorAll(".fm-s").forEach((x) => x.classList.toggle("is-on", x.dataset.seed === seed)); $(".fm-about").outerHTML = about(); }
      else if (d.deco) scene.setPlace({ kind: d.deco, x: null, r: 0 });
      else if (d.item) { pickItem = d.item === pickItem ? "" : d.item; paintSheet(); }
      else if (d.tab) { tab = d.tab; paintSheet(true); }
      else if (d.story) open("story", Number(d.story));
      else if (d.send) {
        const m = JSON.parse(d.send); told = m.k === "story";
        if (!send(m)) { told = false; return; }
        if (m.k === "build" || m.k === "expand") { close(); const b = m.b && scene.AT[m.b]; if (b) scene.center(b[0] * .8, b[1] * .8, .8); tip(m.b ? `${jo(E.SHOPS[m.b].name, "을", "를")} 지었어요` : "밭이 넓어졌어요"); }
        else if (sheet) paintSheet();
      }
      else if (d.pop != null) { $(".fm-pop").close(); if (d.pop === "f-again") fish(); if (d.pop === "hello") tray("seed"); setTimeout(() => { if (!dead) nextPop(); }, 200); }
      else if (d.do === "close") close();
      else if (d.do === "you") you();
      else if (d.do === "guide") guide(E.mainQuest(S).k);
      else if (d.do === "sound") { SOUND.toggle(); hud(); }
      else if (d.do === "f-pull") { if (fishOn === 2) pull(true); }
      else if (d.do === "f-x") pull(false);
      else if (d.do && d.do.startsWith("g-")) ghostDo(d.do);
    }
    function submit(e) {
      const f = e.target.closest("form[data-form]"); if (!f) return; e.preventDefault();
      const t = f.elements.t.value; document.activeElement.blur();
      if (f.dataset.form === "note") { if (send({ k: "note", t })) { SOUND.play("note"); tip(t.trim() ? "쪽지를 붙여 뒀어요" : "쪽지를 뗐어요"); paintSheet(); } }
      else if (send({ k: "name", id: arg, t })) { close(); if (t.trim()) say({ animal: arg }, t.trim() + ", 마음에 들어!"); }
    }
    const cancel = (e) => { if (e.target.matches && e.target.matches(".fm-sheet")) { sheet = ""; told = false; if (S) { hudKey = ""; hud(); } } };
    box.addEventListener("click", click); box.addEventListener("submit", submit); box.addEventListener("close", cancel, true);
    const tick = setInterval(() => {
      if (!S || !scene || document.hidden) return;
      let turn = false; box.querySelectorAll("[data-until]").forEach((x) => { const r = Number(x.dataset.until) - now(); x.textContent = left(r); if (r <= 0) turn = true; });
      if (turn) paintSheet(); hud(); store.set("at" + me, now());
    }, 1000);
    SOUND.enter(); start();

    return () => {
      dead = true; clearInterval(tick); clearTimeout(fishT); clearTimeout(tipT);
      box.removeEventListener("click", click); box.removeEventListener("submit", submit); box.removeEventListener("close", cancel, true);
      if (scene) scene.stop(); if (net) net.close(); SOUND.leave();
      if (JJ.cloud.keepAlive) JJ.cloud.keepAlive(false);
      document.documentElement.classList.remove("is-farm"); document.documentElement.style.removeProperty("--jj-edge");
    };
  }
  return { title: "조안이네 농장", nav: "playroom", render: () => '<div class="fm"></div>', mount };
})();
