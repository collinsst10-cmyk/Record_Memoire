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
  const E = JJ.farmEngine, SOUND = JJ.farmSound, V = "?v=20261223-farm7";
  const esc = (v) => JJ.esc(String(v == null ? "" : v));
  const store = { get(k) { try { return localStorage.getItem("jj.farm." + k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem("jj.farm." + k, v); } catch (e) {} } };
  const pic = (k, c) => `<img class="${c || "fm-i"}" src="assets/farm/icons/${k === "bee" ? "beehive" : k}.webp${V}" alt="" decoding="async" draggable="false">`;
  const nameOf = (k) => (E.item(k) || E.DECO[k] || E.SHOPS[k] || E.ANIMALS[k] || E.DISHES[k] || E.GUESTS[k] || E.FURN[k] || E.TREES[k] || {}).name || k;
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
    let seed = "", mode = "", sheet = "", arg = null, pickItem = "", tab = "", fishT = 0, fishOn = 0, stroke = "", qty = 1, menu = null, inside = false, over = 0, askTab = "order", lookTab = "prop", bookPick = "", lvSeen = 0, told = false, paperTab = "wall", game = null, rained = 0;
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
        <div class="fm-top"><a class="fm-c fm-back" href="#/playroom" data-do="back" aria-label="나가기"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></a>
          <button type="button" class="fm-c fm-lv" data-open="home"></button><span class="fm-gap"></span>
          <span class="fm-c fm-coin"></span><button type="button" class="fm-c fm-you" data-open="note"></button>
          <button type="button" class="fm-c fm-snd" data-do="sound" aria-label="소리"></button></div>
        <div class="fm-quest"></div><div class="fm-tables"></div>
        <div class="fm-low"><div class="fm-tip" role="status" aria-live="polite"></div><div class="fm-all" hidden></div><div class="fm-tray" hidden></div><nav class="fm-dock" aria-label="농장 메뉴"></nav></div>
        <dialog class="fm-sheet"></dialog><dialog class="fm-pop"></dialog>
        <div class="fm-gate fm-load"><div class="fm-gate__in">${pic("carrot", "fm-gate__c")}${pic("tomato", "fm-gate__c")}${pic("pea", "fm-gate__c")}<p>작물 친구들을 깨우는 중이에요</p><div class="fm-ldbar" role="progressbar" aria-label="불러오는 중"><i></i></div></div></div>`;
      const cv = $(".fm-cv");
      const conn = JJ.farmSync.open({
        who: me,
        onState(s) { if (!s.trees) s.trees = []; prev = S || s; S = s; if (scene) first(); },
        onRemote(w, m) { if (scene && prev) show(w, m, prev, S); },
        onOnline(v) { const was = online; online = v; if (scene && S) { scene.sync(S, online); hud(); if (v && !was) tip(`${jo(names[1 - me], "이", "가")} 농장에 왔어요`); } },
        onError(e) { if (!S) fail(e.message); else tip(e.message); },
      });
      net = conn;
      JJ.farmScene.create(cv, {
        me, now, hour: hourArg(), weather: (JJ.farmSync.local && new URLSearchParams(location.search).get("wx")) || undefined, season: new URLSearchParams(location.search).get("season") || undefined, onTap: tap, canPaint, onPaint: paint, onPaintEnd() { stroke = ""; }, onGhost: ghostBar, onRoom: bubbles,
        onLoad(k) { const b = $(".fm-load .fm-ldbar i"); if (b) b.style.transform = `scaleX(${k})`; },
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
      else if (m.k === "open") { snd("order"); if (!mine) tip(`${jo(names[w], "이", "가")} 음식점을 열었어요`); over = 0; }
      else if (m.k === "cook") snd("plant");
      else if (m.k === "serve") { const q = b.cafe.run && b.cafe.run.tables[m.t]; if (mine && q) { snd(q.gold ? "harvest" : "pop"); float(m.t, q.gold ? (b.cafe.run.combo > 1 ? `${b.cafe.run.combo}번 연속!` : "딱 좋아요!") : "맛있게 드세요", q.gold); } }
      else if (m.k === "pay") { snd("coin"); const q = a.cafe.run.tables[m.t], g = q && q.g; if (g && E.regOf(b.cafe.reg[g]) > E.regOf(a.cafe.reg[g])) { snd("order"); tip(`${E.GUESTS[g].name} 단골 ${"★".repeat(E.regOf(b.cafe.reg[g]))}`, g); } }
      else if (m.k === "seats" || m.k === "pans" || m.k === "look") snd("wood");
      else if (m.k === "note" && !mine && m.t) { snd("note"); tip(`${names[w]}의 쪽지가 도착했어요`); }
      else if (m.k === "pick") { const f = a.find.list.find((x) => x.id === m.id); if (!f) return; snd("pop"); scene.fx(f.k, { x: m.at ? m.at[0] : f.x, z: m.at ? m.at[1] : f.z }, 1); if (mine && !a.book[f.k]) found(f.k); }
      else if (m.k === "balloon" || m.k === "box") { snd("order"); const w0 = b.won, at = m.k === "box" ? [-5, .5, -2.2] : m.at || [0, 3, 0]; scene.burst("spark", at[0], at[1], at[2], 16, .34); scene.burst("heart", at[0], at[1], at[2], 6, .3); if (mine) setTimeout(() => !dead && prize(w0, m.k), 500); else tip(`${jo(names[w], "이", "가")} ${m.k === "box" ? "오늘의 선물을" : "선물 풍선을"} 열었어요`, m.k === "box" ? "giftbox" : "gballoon"); }
      else if (m.k === "shake") { const t = a.trees.find((x) => x.id === m.id); if (!t) return; const x = E.TREES[t.kind]; snd("harvest"); scene.shake(m.id); scene.fx(x.fruit, { x: t.x, z: t.z + .4 }, x.n); if (mine && !a.book[x.fruit]) found(x.fruit); }
      else if (m.k === "tree") { snd("wood"); if (mine && !m.id) tip(`${jo(E.TREES[m.kind].name, "을", "를")} 심었어요`, m.kind); }
      else if (m.k === "ach") { snd("level"); const x = E.ACH.find((q) => q.k === m.a); if (!mine) tip(`도장 「${x.name}」`, x.icon); }
      else if (m.k === "furn" || m.k === "unfurn" || m.k === "paper") { snd("wood"); const rm = scene.room(); if (rm && rm.cheer && m.k !== "unfurn") rm.cheer(); }
      else if (m.k === "play" && !mine) tip(`${jo(names[w], "이", "가")} ${jo(E.GAMES[m.g].name, "을", "를")} 했어요`, E.GAMES[m.g].icon);
      else if (m.k === "adopt") { snd("order"); const n = b.animals[b.animals.length - 1]; if (mine) tip(`${jo(nameOf(n.kind), "이", "가")} 새 식구가 되었어요`); }
      if (mine) hud();
    }
    const say = (w, t) => scene.say(w, t);
    // 풍선 · 선물 상자에서 나온 것
    function prize(w, by) {
      if (!w) return; const what = w.k === "coin" ? `${w.n}코인` : w.k === "heart" ? `하트 ${w.n}` : `${nameOf(w.k)} ${w.n}개`;
      pop(`${pic(w.k === "coin" ? "coin" : w.k === "heart" ? "heart" : w.k, "fm-big")}<h2>${what}</h2><p>${by === "box" ? "오늘의 선물이에요. 내일 또 와요" : "풍선이 선물을 두고 갔어요"}</p>`, [["좋아요", ""]]);
    }
    // 놀이: 과일 받기 · 짝 맞추기 (하루에 코인 받는 판 수는 둘이 합쳐 셈)
    function playAsk() {
      const lv = E.level(S), l = Math.max(0, E.gamesLeft(S, me, now()));
      if (lv < E.GAMES.catch.lv) { tip(`${E.GAMES.catch.lv}레벨에 열려요`, "basket"); return; }
      pop(`<h2>놀이</h2><p>${l ? `받은 만큼 코인 · 오늘 ${l}판 남음` : "오늘 코인은 다 받았어요. 그냥 놀 수 있어요"}</p><div class="fm-plays">${Object.keys(E.GAMES).map((g) => { const x = E.GAMES[g]; return x.lv > lv ? `<span class="fm-g is-off">${pic(x.icon)}<b>Lv.${x.lv}</b></span>` : `<button type="button" class="fm-g" data-pop="play-${g}">${pic(x.icon)}<b>${x.name}</b><em>${pic("coin")}~${x.max}</em></button>`; }).join("")}</div>`, [["다음에", ""]]);
    }
    function playGo(g) {
      if (game) return; SOUND.play("tap");
      const o = { who: ["junho", "joan"][me], kinds: Object.keys(E.CROPS).filter((c) => E.CROPS[c].lv <= E.level(S) + 6).concat(["apple", "peach", "egg"]), src: (k) => `assets/farm/icons/${k}.webp${V}`, play: (k) => SOUND.play(k), onQuit() { game = null; }, onEnd(n, miss) {
        game = null; const paid = E.gamesLeft(S, me, now()) > 0, got = Math.min(n, E.GAMES[g].max);
        if (!send({ k: "play", g, n })) return; SOUND.play("level");
        pop(`${pic(E.GAMES[g].icon, "fm-big")}<h2>${g === "match" ? (miss ? `${miss + 8}번 만에 다 찾았어요` : "한 번도 안 틀렸어요!") : `${n}개 받았어요`}</h2><p class="fm-sum">${paid ? pic("coin") + got : ""}</p>${paid ? "" : "<p>오늘 코인은 다 받았어요</p>"}`, [["한 번 더", "play-" + g], ["그만하기", ""]]);
      } };
      game = JJ.farmPlay[g](box, o);
    }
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
      if (mode === "deco") { if (t && t.type === "deco") { const d = S.deco.find((x) => x.id === t.id), tr = !d && S.trees.find((x) => x.id === t.id); if (d) scene.setPlace({ kind: d.kind, x: d.x, z: d.z, r: d.r, id: d.id }); else if (tr) scene.setPlace({ kind: "tree_" + tr.kind, x: tr.x, z: tr.z, r: 0, id: tr.id }); } return; }
      if (t && t.type === "furn") { const f = E.homeOf(S).f.find((x) => x.id === t.id); if (f) { if (mode !== "furn") tray("furn"); scene.room().setGhost({ f: f.k, id: f.id, x: f.x, z: f.z, r: f.r }); } return; }
      if (!t) return;
      if (t.type === "table") { table(t.i); return; }
      if (t.type === "plot") {
        const k = can(t.i), p = S.plots[t.i];
        if (k) work(t.i, k);
        else if (!p) tray("seed");
        else { const l = E.CROPS[p.c].say, more = left(E.readyAt(p) - now()); say({ plot: t.i }, Math.random() < .7 ? `${more} 남았어요` : l[Math.floor(Math.random() * l.length)]); }
      } else if (t.type === "animal") {
        const a = S.animals.find((x) => x.id === t.id); if (!a) return;
        if (now() >= E.giftAt(a)) send({ k: "gift", id: a.id });
        else if (a.kind !== "bee" && a.pet[me] !== E.day(now())) { send({ k: "pet", id: a.id }); say({ animal: a.id }, talkOf(a)); }
        else open("animal", a.id);
      } else if (t.type === "person") { if (t.who === me) say({ animal: "p" + me }, ["오늘도 느긋하게", "뭐부터 해 볼까?", "흙냄새 좋다"][Math.floor(Math.random() * 3)]); else open("note"); }
      else if (t.type === "house") room("home");
      else if (t.type === "find") send({ k: "pick", id: t.id, at: [t.x, t.z] });
      else if (t.type === "balloon") send({ k: "balloon", at: scene.balloonAt() });
      else if (t.type === "box") send({ k: "box" });
      else if (t.type === "tree") { const tr = S.trees.find((x) => x.id === t.id); if (!tr) return; if (now() >= E.treeAt(tr)) send({ k: "shake", id: tr.id }); else { scene.shake(tr.id); say({ x: tr.x, z: tr.z }, `${left(E.treeAt(tr) - now())} 남았어요`); } }
      else if (t.type === "coop") open("adopt");
      else if (t.type === "board") open("quest");
      else if (t.type === "mail") open("note");
      else if (t.type === "visitor") open("story", t.w);
      else if (t.type === "shop") shopTap(t.b);
      else if (t.type === "expand") open("expand");
      else if (t.type === "pond") fish();
    }
    const talkOf = (a) => ({ cat: ["야옹", "골골골", "츄르?"], hen: ["꼬꼬!", "꼬꼬댁"], puppy: ["멍!", "헥헥", "놀자!"], sheep: ["메에~", "폭신하지?"], cow: ["음머~", "우유 줄까?"] }[a.kind] || ["♪"])[Math.floor(Math.random() * 2)];
    // 다 된 것이 있으면 한 번 눌러 바로 꺼냄
    function shopTap(b) {
      if (!S.shops[b]) open("build", b);
      else if (b === "bistro") room(true);
      else if (S.shops[b].q.some((x) => x.end <= now())) send({ k: "take", b });
      else open("shop", b);
    }
    function five() { if (S.five === E.day(now())) scene.act(me, { k: "five" }); else if (send({ k: "five" })) tip("짝! 하트 3", "heart"); close(); }
    const ago = (t) => { const m = Math.floor((now() - t) / 60000); return m < 1 ? "방금" : m < 60 ? m + "분 전에" : m < 1440 ? Math.floor(m / 60) + "시간 전에" : Math.floor(m / 1440) + "일 전에"; };

    /* ---------- 위 · 아래 ---------- */
    let hudKey = "";
    const dailyReady = () => [0, 1, 2].filter((i) => { const x = E.dailyN(S, i); return !x.done && x.n >= x.q.n; }).length;
    const orderReady = () => S.orders.filter((o) => E.has(S, o.need)).length;
    const storyReady = () => E.NEIGHBORS.filter((n, i) => { const q = E.storyStep(S, i); return q && q.lv <= E.level(S) && E.has(S, q.need); }).length;
    // 한 번에 하기: 거두기 · 물 주기 · 심기 가운데 지금 가장 앞선 것
    function bulk() {
      if (inside || mode || fishOn) return null;
      const l = { harvest: [], water: [], plant: [] }; S.plots.forEach((p, i) => { const k = p || seed ? can(i) : ""; if (k) l[k].push({ k, p: i }); });
      const g = S.animals.filter((a) => now() >= E.giftAt(a)).map((a) => ({ k: "gift", id: a.id }));
      if (l.harvest.length + g.length > 1) return ["모두 거두기", l.harvest.concat(g)];
      if (l.plant.length > 1) { const n = Math.min(l.plant.length, Math.floor(S.coins / E.CROPS[seed].seed)); if (n > 1) return ["모두 심기", l.plant.slice(0, n).map((x) => ({ k: "plant", p: x.p, c: seed }))]; }
      return l.water.length > 1 ? ["모두 물 주기", l.water] : null;
    }
    let busy = false;
    function runAll() {
      const b = bulk(); if (!b || busy) return; busy = true; hud();
      b[1].forEach((m, i) => setTimeout(() => { if (dead) return; try { net.send(m); show(me, m, S0(), S); } catch (e) {} if (i === b[1].length - 1) { busy = false; hudKey = ""; hud(); } }, i * 70));
    }
    let before = null; const S0 = () => before || S;
    function hud() {
      const lv = E.level(S), nx = E.nextLevel(S), q = E.mainQuest(S), y = S.notes[1 - me], run = S.cafe && S.cafe.run, all = bulk();
      const fresh = !!y && String(y.at) !== store.get("note" + me), n = orderReady() + dailyReady() + storyReady(), done = q ? Math.min(q.n, E.count(S, q.k)) : 0;
      const key = [lv, S.hearts, S.coins, online, S.main, done, n, fresh, mode, SOUND.on(), inside, run ? run.done + "/" + run.coins + "/" + run.tip : "", all && !busy ? all[0] + all[1].length : "", $(".fm-tray").hidden, E.achReady(S)].join();
      if (key === hudKey) return; hudKey = key;
      box.classList.toggle("is-in", !!inside); box.classList.toggle("is-home", inside === "home");
      $(".fm-lv").innerHTML = `${pic("heart")}<b>${lv}</b><span class="fm-bar"><i style="width:${Math.round((S.hearts - nx.from) / (nx.to - nx.from) * 100)}%"></i></span>${E.achReady(S) ? '<em class="fm-dot"></em>' : ""}`;
      $(".fm-lv").setAttribute("aria-label", `농장 ${lv}레벨, 다음 레벨까지 하트 ${nx.to - S.hearts}`);
      $(".fm-coin").innerHTML = pic("coin") + S.coins.toLocaleString();
      const u = $(".fm-you"); u.classList.toggle("is-on", online); u.innerHTML = pic(["junho", "joan"][1 - me]) + (fresh ? '<em class="fm-dot"></em>' : "<i></i>"); u.setAttribute("aria-label", `${names[1 - me]} 쪽지${fresh ? " 새로 옴" : ""}`);
      $(".fm-snd").innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/>${SOUND.on() ? '<path d="M15.5 9a4 4 0 010 6M18 6.5a8 8 0 010 11"/>' : '<path d="M16 9.5l5 5M21 9.5l-5 5"/>'}</svg>`;
      const el = $(".fm-quest"), ok = q && done >= q.n;
      el.hidden = !!mode || (inside === "cafe" ? !run : inside ? true : !q);
      if (inside === "cafe" && run) el.innerHTML = `<span class="fm-q"><b>손님 ${run.done}/${run.n}</b><em>${pic("coin")}${(run.coins + run.tip).toLocaleString()}</em></span>`;
      else if (q) el.innerHTML = `<button type="button" class="fm-q${ok ? " is-done" : ""}" ${ok ? `data-send='${JSON.stringify({ k: "claim", i: S.main })}'` : 'data-do="guide"'}><b>${esc(q.t)}</b><em>${ok ? `받기 ${pic("coin")}${q.coins}` : q.n > 1 ? `${done}/${q.n}` : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>'}</em></button>`;
      const a = $(".fm-all"); a.hidden = !all || busy; if (all) a.innerHTML = `<button type="button" class="fm-b is-gold" data-do="all">${all[0]} <b>${all[1].length}</b></button>`;
      const on = (k) => (k && mode === k) || (k === "seed" && !$(".fm-tray").hidden && !mode);
      const item = ([k, i, t, b, at]) => `<button type="button" class="fm-d${on(k) ? " is-on" : ""}" ${at || `data-dock="${k}"`}>${pic(i)}<span>${t}</span>${b ? `<i class="fm-dot">${b}</i>` : ""}</button>`;
      const dock = $(".fm-dock"); dock.hidden = inside === "cafe" && !!run;
      dock.innerHTML = inside === "home" ? [["furn", "f_sofa", "가구"], ["", "cf_garland", "벽 · 바닥", 0, 'data-open="paper"'], ["", "basket", "놀이", Math.max(0, E.gamesLeft(S, me, now())), 'data-do="play"']].map(item).join("")
        : inside ? [["", "cf_piano", "꾸미기", 0, 'data-open="look"'], ["", "frog", "단골", 0, 'data-open="regs"']].map(item).join("") + '<button type="button" class="fm-b fm-open" data-open="menu">영업 준비</button>'
        : [["seed", "strawberry", "씨앗"], ["barn", "egg", "창고"], ["quest", "board", "부탁", n], ["cafe", "bistro", "음식점"], ["house", "f_sofa", "우리 집"], ["deco", "flowers", "꾸미기"]].map(item).join("");
    }
    // 길잡이를 누르면 그 일을 하는 곳을 보여 줌
    function guide(k) {
      const A = scene.AT, [a, b] = k.split(":"), hop = (id) => { const x = scene.actors[id]; return x ? [x.x, x.z] : null; };
      const pet = S.animals.find((x) => x.kind !== "bee" && x.pet[me] !== E.day(now()));
      if (a === "place") { tray("deco"); return; }
      if (a === "order") { askTab = "order"; open("quest"); return; }
      if (a === "book" || a === "level") { tab = a === "level" ? "road" : "crop"; open("home"); return; }
      if (a === "guest" || a === "decor") { if (S.cafe) { room(true); if (a === "decor") open("look"); } return; }
      if (a === "make") { const r = E.RECIPES[b]; open(S.shops[r.at] ? "shop" : "build", r.at); return; }
      if (a === "plant") tray("seed");
      const p = a === "shop" ? A[b] : a === "animal" ? A.coop : a === "fish" ? A.pond : a === "pet" ? (pet && hop(pet.id)) || A.coop : scene.plotAt(4);
      scene.center(p[0] * .9, p[1] * .9, .85);
      if (a === "shop") { if (E.level(S) >= E.SHOPS[b].lv) open("build", b); else tip(`${E.SHOPS[b].lv}레벨에 지을 수 있어요`); }
      if (a === "animal") open("adopt");
      if (a === "fish") tip("연못을 누르면 낚시해요");
    }
    // 모자란 재료를 누르면 구하는 곳으로
    function seek(k) {
      if (E.CROPS[k]) { close(); room(false); if (E.CROPS[k].lv > E.level(S)) { tip(`${E.CROPS[k].lv}레벨에 만나요`); return; } seed = k; store.set("seed", k); tray("seed"); const p = scene.plotAt(4); scene.center(p[0], p[1]); }
      else if (E.RECIPES[k]) { const b = E.RECIPES[k].at; close(); room(false); open(S.shops[b] ? "shop" : "build", b); }
      else if (E.FISH[k]) { close(); room(false); const p = scene.AT.pond; scene.center(p[0], p[1], .85); tip("연못을 누르면 낚시해요"); }
      else { const kind = Object.keys(E.ANIMALS).find((a) => E.ANIMALS[a].item === k), a = S.animals.find((x) => x.kind === kind); close(); room(false); if (a) { scene.center(scene.actors[a.id].x, scene.actors[a.id].z, .85); tip(now() >= E.giftAt(a) ? `${jo(nameOf(kind), "을", "를")} 눌러 보세요` : `${left(E.giftAt(a) - now())} 남았어요`, k); } else open("adopt"); }
    }

    /* ---------- 음식점 안 ---------- */
    function room(on) {
      if (on && on !== "home" && !S.cafe) { const b = E.SHOPS.bistro, p = scene.AT.bistro; if (E.level(S) < b.lv) tip(`음식점은 ${b.lv}레벨에 열려요`, "bistro"); else { scene.center(p[0] * .8, p[1] * .8, .85); open("build", "bistro"); } return; }
      on = on === true ? "cafe" : on || false;
      if (inside === on) return;
      if (fishOn) pull(false); tray(""); inside = on; scene.enter(inside); $(".fm-tables").innerHTML = ""; hudKey = ""; hud();
      box.classList.add("is-cut"); setTimeout(() => box.classList.remove("is-cut"), 30);
    }
    const table = (i) => {
      const r = S.cafe.run, t = r && r.tables[i], at = now(); if (!t) return;
      if (t.st === 0) { if (at < t.at + 1500) return; send({ k: "cook", t: i }); }
      else if (t.st === 1) { if (at >= t.end) send({ k: "serve", t: i }); }
      else if (at >= t.at + E.EAT) send({ k: "pay", t: i });
    };
    // 식탁 위 풍선: 주문 → 굽는 고리 → 금빛 → 값. 매 장면 자리만 옮기고, 바뀔 때만 다시 그림
    function bubbles(r) {
      if (r.kind !== "cafe") return;
      const run = S && S.cafe && S.cafe.run, el = $(".fm-tables"), at = now(); if (!run) { if (el.firstChild) el.innerHTML = ""; return; }
      const full = run.tables.filter((t) => t && t.st === 1).length >= S.cafe.pans;
      run.tables.forEach((t, i) => {
        let b = el.querySelector(`[data-table="${i}"]`);
        const st = !t ? "" : t.st === 0 ? (at < t.at + 1500 ? "" : "ask") : t.st === 1 ? (at < t.end ? "cook" : at <= t.end + E.GOLD ? "gold" : "warm") : at < t.at + E.EAT ? "" : "coin", key = st + (t ? t.id : "") + (st === "ask" ? full : "");
        if (!b) { b = document.createElement("button"); b.type = "button"; b.dataset.table = i; el.appendChild(b); }
        if (b.dataset.key !== key) {
          b.dataset.key = key; b.className = "fm-tb is-" + (st || "none") + (st === "ask" && full ? " is-full" : ""); b.hidden = !st;
          b.setAttribute("aria-label", !t ? "" : `${E.GUESTS[t.g].name} ${E.DISHES[t.d].name} ${{ ask: "굽기", cook: "굽는 중", gold: "지금 내기", warm: "내기", coin: "값 받기" }[st] || ""}`);
          b.innerHTML = !st ? "" : st === "coin" ? `${pic("coin")}<b>${t.coins + t.tip}</b>` : `${pic(t.d)}${E.GUESTS[t.g].love === t.d ? pic("heart", "fm-tb__l") : ""}`;
        }
        if (st === "cook") b.style.setProperty("--p", (1 - (t.end - at) / (E.DISHES[t.d].cook * 1000)) * 100 + "%");
        const p = r.spot(i); b.style.transform = `translate(${Math.round(p[0])}px, ${Math.round(p[1])}px) translate(-50%, -100%)`;
      });
      if (run.done >= run.n && over !== run.at) { over = run.at; const x = Object.assign({}, run), best = x.coins + x.tip > S.cafe.best && S.cafe.best > 0; r.cheer(); SOUND.play("level"); setTimeout(() => { if (!dead) result(x, best); }, 900); }
    }
    function float(i, t, gold) { const r = scene.room(); if (!r) return; const p = r.spot(i), e = document.createElement("span"); e.className = "fm-fl" + (gold ? " is-gold" : ""); e.textContent = t; e.style.left = p[0] + "px"; e.style.top = p[1] + "px"; box.appendChild(e); setTimeout(() => e.remove(), 1100); }
    const result = (x, best) => pop(`<h2>${best ? "가장 많이 벌었어요!" : "오늘 영업 끝!"}</h2><p class="fm-sum">${pic("coin")}${(x.coins + x.tip).toLocaleString()}</p><dl class="fm-res"><div><dt>손님</dt><dd>${x.n}</dd></div><div><dt>딱 맞게</dt><dd>${x.gold}</dd></div><div><dt>팁</dt><dd>${x.tip}</dd></div><div><dt>하트</dt><dd>${x.hearts}</dd></div></dl>`, [["좋아요", "cafe-end"]]);

    // 씨앗 · 꾸미기 줄
    function tray(k) {
      const el = $(".fm-tray"), lv = E.level(S);
      mode = k === "deco" || k === "furn" ? k : ""; if (k !== "seed") seed = "";
      scene.setEdit(mode === "deco"); if (mode !== "deco") scene.setPlace(null);
      const rm = scene.room(); if (rm && rm.setGhost && rm.ghost()) rm.setGhost(null);
      el.hidden = !k; hudKey = ""; hud();
      if (k === "seed") {
        const l = Object.keys(E.CROPS), open = l.filter((c) => E.CROPS[c].lv <= lv), nextLv = Math.min(...l.filter((c) => E.CROPS[c].lv > lv).map((c) => E.CROPS[c].lv));
        if (!seed || !open.includes(seed)) seed = open.includes(store.get("seed")) ? store.get("seed") : open[0];
        el.innerHTML = `<div class="fm-strip">${open.map((c) => `<button type="button" class="fm-s${c === seed ? " is-on" : ""}" data-seed="${c}">${pic(c)}<b>${E.CROPS[c].name}</b><span>${pic("coin")}${E.CROPS[c].seed}<i></i>${dur(E.CROPS[c].min)}</span></button>`).join("")}${l.filter((c) => E.CROPS[c].lv === nextLv).map((c) => `<span class="fm-s is-lock">${pic(c)}<b>${E.CROPS[c].name}</b><span>Lv.${nextLv}</span></span>`).join("")}</div>${about()}`;
      } else if (k === "deco") {
        const m = E.month(now()), rank = (d) => (S.gifts[d] ? 0 : E.DECO[d].months ? 1 : 2);
        const l = Object.keys(E.DECO).filter((d) => (E.DECO[d].gift ? S.gifts[d] : E.DECO[d].lv <= lv + 2 && (!E.DECO[d].months || E.DECO[d].months.includes(m)))).sort((a, b) => rank(a) - rank(b));
        const trees = Object.keys(E.TREES).filter((t) => E.TREES[t].lv <= lv + 3).map((t) => { const x = E.TREES[t], n = S.trees.filter((q) => q.kind === t).length, lock = x.lv > lv, full = n >= x.max; return `<${lock || full ? "span" : `button type="button" data-deco="tree_${t}"`} class="fm-s${lock || full ? " is-lock" : ""}">${pic("tree_" + t)}<b>${x.name}</b><span>${lock ? "Lv." + x.lv : full ? `${n}/${x.max}` : pic("coin") + x.cost}</span></${lock || full ? "span" : "button"}>`; }).join("");
        el.innerHTML = `<div class="fm-strip">${trees}${l.map((d) => { const x = E.DECO[d], lock = !x.gift && x.lv > lv; return `<${lock ? "span" : `button type="button" data-deco="${d}"`} class="fm-s${lock ? " is-lock" : ""}">${pic(d)}<b>${x.name}</b><span>${x.gift ? "선물 " + S.gifts[d] : lock ? "Lv." + x.lv : pic("coin") + x.cost}</span></${lock ? "span" : "button"}>`; }).join("")}</div>`; if (!store.get("moved")) tip("놓은 장식은 눌러서 옮겨요");
      }
      else if (k === "furn") {
        const m = E.month(now()), h = E.homeOf(S), l = Object.keys(E.FURN).filter((f) => h.box[f] || (E.FURN[f].lv <= lv + 2 && (!E.FURN[f].months || E.FURN[f].months.includes(m)))).sort((a, b) => !!h.box[b] - !!h.box[a]);
        el.innerHTML = `<div class="fm-strip">${l.map((f) => { const x = E.FURN[f], lock = !h.box[f] && x.lv > lv; return `<${lock ? "span" : `button type="button" data-furn="${f}"`} class="fm-s${lock ? " is-lock" : ""}">${pic(f)}<b>${x.name}</b><span>${h.box[f] ? "보관 " + h.box[f] : lock ? "Lv." + x.lv : pic("coin") + x.cost}</span></${lock ? "span" : "button"}>`; }).join("")}</div>`; if (!store.get("furned")) tip("놓은 가구는 눌러서 옮겨요");
      }
      const sel = k && el.querySelector(".is-on"), row = k && el.querySelector(".fm-strip"); if (sel) row.scrollLeft = sel.offsetLeft - row.offsetLeft - (row.clientWidth - sel.offsetWidth) / 2;
    }
    const about = () => `<p class="fm-about">${esc(E.CROPS[seed].trait)}</p>`;
    function ghostBar(g) {
      const el = $(".fm-tray"), tr = !g.f && g.kind.startsWith("tree_") && E.TREES[g.kind.slice(5)], fu = g.f && E.FURN[g.f], d = fu ? { name: fu.name, cost: fu.cost, gift: !!E.homeOf(S).box[g.f] } : tr || E.DECO[g.kind];
      el.innerHTML = `<div class="fm-ghost"><b>${g.ok ? d.name : "여기에는 놓을 수 없어요"}</b><div class="fm-row"><button type="button" class="fm-b is-line" data-do="g-x">취소</button>${tr ? "" : '<button type="button" class="fm-b is-line" data-do="g-r">돌리기</button>'}${g.id && !tr ? `<button type="button" class="fm-b is-line" data-do="g-del">${fu ? "넣기" : "치우기"}</button>` : ""}<button type="button" class="fm-b" data-do="g-ok"${g.ok ? "" : " disabled"}>${g.id ? "여기로" : d.gift ? "놓기" : "놓기 " + coin(d.cost)}</button></div></div>`;
    }
    function ghostDo(k) {
      const rm = scene.room();
      if (rm && rm.setGhost) {   // 우리 집 가구
        const g = rm.ghost(); if (!g) return;
        if (k === "g-r") { rm.rotate(); return; }
        store.set("furned", 1);
        if (k === "g-ok" && !send(g.id ? { k: "furn", id: g.id, x: g.x, z: g.z, r: g.r } : { k: "furn", f: g.f, x: g.x, z: g.z, r: g.r })) return;
        if (k === "g-del" && send({ k: "unfurn", id: g.id })) tip("보관함에 넣어 뒀어요", g.f);
        rm.setGhost(null); tray("furn"); return;
      }
      const g = scene.ghost(); if (!g) return;
      if (k === "g-r") { scene.rotateGhost(); return; }
      if (g.kind.startsWith("tree_")) { if (k === "g-ok" && !send(g.id ? { k: "tree", id: g.id, x: g.x, z: g.z } : { k: "tree", kind: g.kind.slice(5), x: g.x, z: g.z })) return; scene.setPlace(null); tray("deco"); return; }
      store.set("moved", 1); let again = null;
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
      bar("기다리는 중", "", used);
      fishT = setTimeout(() => { fishOn = 2; scene.fishing(2); SOUND.play("tap"); if (navigator.vibrate) navigator.vibrate(60); bar("물었어요!", "당기기", used); }, 1800 + Math.random() * 3200);
    }
    function bar(t, b, used) { const el = $(".fm-tray"); el.hidden = false; el.innerHTML = `<div class="fm-ghost"><b>${t} <small>${used}/${E.FISH_DAY}</small></b><div class="fm-row"><button type="button" class="fm-b is-line" data-do="f-x">그만하기</button><button type="button" class="fm-b" data-do="f-pull"${b ? "" : " disabled"}>당기기</button></div></div>`; }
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
    function nextPop() { const d = $(".fm-pop"), x = queue.shift(); if (!x) return; d.innerHTML = `<div class="fm-pop__in" tabindex="-1" autofocus>${x[0]}<div class="fm-row">${x[1].map(([t, k], i) => `<button type="button" class="fm-b${i && x[1].length > 1 ? " is-line" : ""}" data-pop="${k}">${t}</button>`).join("")}</div></div>`; if (!d.open) d.showModal(); }
    function levelUp() {
      const lv = E.level(S); if (lv <= lvSeen) { store.set("lv" + me, lvSeen = lv); return; }
      const gets = []; for (let l = lvSeen + 1; l <= lv; l++) gets.push(...E.unlocks(l));
      lvSeen = lv; store.set("lv" + me, lv); SOUND.play("level");
      const c = scene.plotAt(4); scene.burst("spark", c[0], 1, c[1], 20, .4); scene.burst("heart", c[0], 1, c[1], 12, .4);
      setTimeout(() => { if (!dead) pop(`<h2 class="fm-pop__lv">${pic("heart")}${lv}레벨</h2>${gets.length ? `<ul class="fm-new">${gets.map((u) => `<li>${pic(u.icon)}<b>${esc(u.name)}</b></li>`).join("")}</ul>` : ""}`, [["좋아요", ""]]); if (!$(".fm-tray").hidden && !mode) tray("seed"); }, 700);
    }
    const WORD = { water: "물 주기", harvest: "수확", plant: "씨앗 심기", make: "만들기", order: "주문", story: "이웃 부탁", gift: "동물 선물", pet: "쓰다듬기", fish: "낚시", place: "꾸미기", adopt: "새 식구", build: "건물 짓기", expand: "밭 넓히기", open: "음식점 열기", find: "줍기", fruit: "과일 따기", furn: "가구 들이기", game: "과일 받기" };
    function away() {
      const t = Number(store.get("at" + me)) || 0, sum = {}; store.set("at" + me, now());
      if (!t) { pop(`${pic("rabbit", "fm-big")}<h2>어서 오렴</h2><p>여기는 이제 너희 둘의 농장이란다. 시들지 않으니 천천히 가꾸렴.</p>`, [["시작하기", "hello"]]); return; }
      S.log.filter((x) => x.who === 1 - me && x.t > t && WORD[x.k]).forEach((x) => { sum[x.k] = (sum[x.k] || 0) + (["water", "plant", "pet", "order", "story", "fish"].includes(x.k) ? x.n : 1); });
      const l = Object.keys(sum); if (l.length) pop(`${pic(["junho", "joan"][1 - me], "fm-big")}<h2>${esc(jo(names[1 - me], "이", "가"))} 다녀갔어요</h2><ul class="fm-did">${l.slice(0, 5).map((k) => `<li>${WORD[k]} <b>${sum[k]}</b></li>`).join("")}</ul>`, [["고마워", ""]]);
    }

    /* ---------- 창 ---------- */
    function open(k, a) { SOUND.play("tap"); sheet = k; arg = a; pickItem = bookPick = ""; if (k === "home") tab = tab || "crop"; if (k === "menu") menu = E.menuFor(S, E.cafeCap(S)); tray(""); paintSheet(true); const d = $(".fm-sheet"); if (!d.open) d.showModal(); d.querySelector(".fm-sheet__b").scrollTop = 0; }
    const needs = (n) => `<span class="fm-need">${Object.keys(n).map((k) => { const have = S.items[k] || 0; return have >= n[k] ? `<span class="is-ok">${pic(k)}<b>${n[k]}</b></span>` : `<button type="button" data-seek="${k}" aria-label="${nameOf(k)} 구하러 가기">${pic(k)}<b>${have}/${n[k]}</b></button>`; }).join("")}</span>`;
    const tabs = (now, l) => `<div class="fm-tabs">${l.map(([k, t, n]) => `<button type="button" class="${now === k ? "is-on" : ""}" data-tab="${k}">${t}${n ? `<i class="fm-dot">${n}</i>` : ""}</button>`).join("")}</div>`;
    const starRow = (n, max) => `<span class="fm-star">${Array.from({ length: max }, (_, i) => `<i class="${i < n ? "is-on" : ""}">★</i>`).join("")}</span>`;
    const step = (attr, n, max) => `<span class="fm-step"><button type="button" ${attr}="-1"${n > 0 ? "" : " disabled"} aria-label="줄이기">−</button><b>${n}</b><button type="button" ${attr}="1"${n < max ? "" : " disabled"} aria-label="늘리기">+</button></span>`;
    const btn = (m, t, ok) => `<button type="button" class="fm-b" data-send='${esc(JSON.stringify(m))}'${ok === false ? " disabled" : ""}>${t}</button>`;
    const until = (t) => `<span data-until="${t}">${left(t - now())}</span>`;
    const lockRow = (t, l) => (l.length ? `<h4 class="fm-h">${t}</h4><div class="fm-grid is-lock">${l.map(([k, name, lv]) => `<span class="fm-g">${pic(k)}<b>Lv.${lv}</b></span>`).join("")}</div>` : "");
    const SHEET = {
      quest() {
        const lv = E.level(S), head = tabs(askTab, [["order", "주문", orderReady()], ["day", "오늘", dailyReady()], ["folk", "이웃", storyReady()]]);
        if (askTab === "day") return ["부탁", head + [0, 1, 2].map((i) => { const x = E.dailyN(S, i); return `<section class="fm-card fm-line${x.done ? " is-off" : ""}"><div class="fm-grow"><b>${x.q.t}</b><span class="fm-prog"><span class="fm-bar"><i style="width:${x.n / x.q.n * 100}%"></i></span><em>${x.n}/${x.q.n}</em></span></div>${x.done ? '<span class="fm-end">받음</span>' : btn({ k: "daily", d: S.daily.d, i }, coin(10 + 5 * lv), x.n >= x.q.n)}</section>`; }).join("")];
        if (askTab === "folk") return ["부탁", head + E.NEIGHBORS.map((n, i) => { const st = E.storyStep(S, i), lock = st && st.lv > lv; return `<button type="button" class="fm-card fm-line" data-story="${i}">${pic(n.id, "fm-face")}<div class="fm-grow"><b>${n.name}</b><span class="fm-dots">${E.STORY[i].map((_, j) => `<i class="${j < S.story[i] ? "is-on" : ""}"></i>`).join("")}</span></div><span class="fm-end">${!st ? "단짝" : lock ? "Lv." + st.lv : E.has(S, st.need) ? '<i class="fm-dot">!</i>' : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>'}</span></button>`; }).join("")];
        return ["부탁", head + S.orders.map((o) => { const n = E.NEIGHBORS[o.who]; return `<section class="fm-card fm-ord">${pic(n.id, "fm-face")}<b>${n.name}</b><span class="fm-pay">${coin(o.coins)}${love(o.hearts)}<button type="button" class="fm-ic" data-send='${JSON.stringify({ k: "skip", id: o.id })}' aria-label="다른 주문으로 바꾸기"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11a8 8 0 10-2.3 6.3M20 5v6h-6"/></svg></button></span>${needs(o.need)}<span class="fm-acts">${btn({ k: "order", id: o.id }, "전하기", E.has(S, o.need))}</span></section>`; }).join("")];
      },
      story() {
        const n = E.NEIGHBORS[arg], st = E.storyStep(S, arg), last = E.STORY[arg][S.story[arg] - 1], lock = st && st.lv > E.level(S);
        // 대화 장면: 큰 그림이 서고 그 아래 대화창에 말이 한 글자씩 — 다 나오면 부탁 · 보답이 보임
        const line = told && last ? last.bye : st && !lock ? st.say : st ? `${st.lv}레벨이 되면 다시 들를게요.` : last.bye;
        const more = told && last ? (last.gift ? `<p class="fm-gift">${pic(last.gift)}<b>${E.DECO[last.gift].name}</b></p>` : "") : st && !lock ? `${needs(st.need)}<p class="fm-pay">${coin(st.coins)}${love(st.hearts)}${st.gift ? pic(st.gift) : ""}</p>` : "";
        return [n.name, `<div class="fm-tell" data-say="${arg}:${esc(line)}"><img class="fm-who" src="assets/farm/faces/${n.id}.webp${V}" alt="" draggable="false"><div class="fm-box"><b class="fm-tag">${n.name}</b><button type="button" class="fm-x" data-do="close" aria-label="닫기"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button><blockquote aria-label="${esc(line)}"><span class="fm-ty"></span><span class="fm-rest" aria-hidden="true">${esc(line)}</span></blockquote>${more ? `<div class="fm-more">${more}</div>` : ""}</div></div>`,
          st && !lock && !told ? btn({ k: "story", w: arg, i: S.story[arg] }, "전하기", E.has(S, st.need)) : told && last && last.gift ? '<button type="button" class="fm-b" data-dock="deco">놓으러 가기</button>' : '<button type="button" class="fm-b" data-do="close">또 올게요</button>'];
      },
      barn() {
        const l = [E.CROPS, E.FRUITS, E.GOODS, E.RECIPES, E.FISH, E.FINDS].flatMap((t) => Object.keys(t)).filter((k) => S.items[k]); if (!l.includes(pickItem)) pickItem = "";
        const it = pickItem && E.item(pickItem), n = S.items[pickItem]; qty = Math.max(1, Math.min(qty, n || 1));
        return ["창고", l.length ? `<div class="fm-grid">${l.map((k) => `<button type="button" class="fm-g${k === pickItem ? " is-on" : ""}" data-item="${k}">${pic(k)}<b>${nameOf(k)}</b><i>${S.items[k]}</i></button>`).join("")}</div>` : `<p class="fm-none">${pic("carrot")}아직 비어 있어요</p>`,
          it ? `<div class="fm-sell">${step("data-qty", qty, n)}<button type="button" class="fm-b is-line" data-qty="all"${qty === n ? " disabled" : ""}>모두</button>${btn({ k: "sell", i: pickItem, n: qty }, `팔기 ${coin(it.sell * qty)}`)}</div>` : ""];
      },
      shop() {
        const b = S.shops[arg], t = now(), lv = E.level(S), l = Object.keys(E.RECIPES).filter((r) => E.RECIPES[r].at === arg), full = b.q.length >= E.slots(S);
        return [E.SHOPS[arg].name, `<div class="fm-slots">${Array.from({ length: E.slots(S) }, (_, i) => { const x = b.q[i], ok = x && x.end <= t; return !x ? '<span class="fm-slot is-empty"></span>' : ok ? `<button type="button" class="fm-slot is-done" data-send='${JSON.stringify({ k: "take", b: arg })}'>${pic(x.r)}<em>꺼내기</em></button>` : `<span class="fm-slot">${pic(x.r)}<em>${until(x.end)}</em></span>`; }).join("")}</div>
          ${l.filter((r) => E.RECIPES[r].lv <= lv).map((r) => { const x = E.RECIPES[r]; return `<section class="fm-card fm-ord">${pic(r, "fm-face")}<b>${x.name}</b><span class="fm-time">${dur(x.min)}</span>${needs(x.need)}<span class="fm-acts">${btn({ k: "make", r }, "만들기", E.has(S, x.need) && !full)}</span></section>`; }).join("")}${lockRow("다음에 만나요", l.filter((r) => E.RECIPES[r].lv > lv).map((r) => [r, "", E.RECIPES[r].lv]))}`];
      },
      build() {
        const b = E.SHOPS[arg];
        return [b.name + " 짓기", `<div class="fm-tell">${pic(arg, "fm-big")}<p>${{ kitchen: "빵을 굽고 잼을 만들어요", florist: "꽃다발과 양초를 만들어요", knithut: "양털로 목도리와 모자를 떠요", bistro: "농장 재료로 요리해 손님을 맞아요" }[arg]}</p>${needs(b.need)}</div>`, btn({ k: "build", b: arg }, "짓기 " + coin(b.cost), E.has(S, b.need) && S.coins >= b.cost)];
      },
      expand() {
        const f = E.expand(S); if (!f) return ["밭", '<p class="fm-none">밭을 다 넓혔어요</p>']; const lock = f.lv > E.level(S);
        return ["밭 넓히기", `<div class="fm-tell">${pic("plot_sign", "fm-big")}<p class="fm-to"><b>${S.plots.length}칸</b><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg><b>${f.n}칸</b></p></div>`, lock ? `<button type="button" class="fm-b" disabled>${f.lv}레벨에 열려요</button>` : btn({ k: "expand" }, "넓히기 " + coin(f.cost), S.coins >= f.cost)];
      },
      adopt() {
        const lv = E.level(S), l = Object.keys(E.ANIMALS).filter((k) => E.ANIMALS[k].cost);
        return ["동물 친구들", l.filter((k) => E.ANIMALS[k].lv <= lv).map((k) => { const a = E.ANIMALS[k], n = S.animals.filter((x) => x.kind === k).length; return `<section class="fm-card fm-ord">${pic(k, "fm-face")}<b>${a.name}</b><span class="fm-time">${n}/${a.max}</span><span class="fm-need"><span class="is-ok">${pic(a.item)}<b>${dur(a.min)}</b></span></span><span class="fm-acts">${n >= a.max ? '<span class="fm-end">모두 모임</span>' : btn({ k: "adopt", kind: k }, coin(a.cost), S.coins >= a.cost)}</span></section>`; }).join("") + lockRow("다음에 만나요", l.filter((k) => E.ANIMALS[k].lv > lv).map((k) => [k, "", E.ANIMALS[k].lv]))];
      },
      animal() {
        const a = S.animals.find((x) => x.id === arg), k = E.ANIMALS[a.kind];
        return [a.name || k.name, `<div class="fm-tell">${pic(a.kind, "fm-big")}${k.item ? `<p class="fm-to">${pic(k.item)}<b>${until(E.giftAt(a))}</b></p>` : ""}<form class="fm-name" data-form="name"><input class="fm-in" name="t" maxlength="${E.NAME_MAX}" placeholder="이름 지어 주기" value="${esc(a.name || "")}" aria-label="동물 이름"><button class="fm-b">저장</button></form></div>`];
      },
      note() {
        const y = S.notes[1 - me], m = S.notes[me], n = names[1 - me], seen = S.log.find((x) => x.who === 1 - me); if (y) store.set("note" + me, String(y.at));
        const L = { plant: "심기", water: "물 주기", harvest: "수확", sell: "팔기", gift: "받기", make: "만들기", fish: "낚시", order: "주문", story: "부탁", build: "짓기", adopt: "데려오기", place: "놓기", find: "줍기", fruit: "따기", tree: "심기", furn: "들이기", game: "놀이", star: "더 친해짐", reg: "단골 됨", look: "놓기" };
        const text = (x) => (x.k === "level" ? `농장 ${x.what}레벨` : x.k === "both" ? "오늘 둘 다 다녀감" : x.k === "five" ? "하이파이브" : x.k === "quest" || x.k === "daily" ? esc(x.what) : x.k === "expand" ? "밭 넓히기" : x.k === "note" ? "쪽지 남기기" : x.k === "name" ? `이름 짓기 「${esc(x.what)}」` : x.k === "pet" ? `${nameOf(x.what)} 쓰다듬기` : x.k === "open" ? "음식점 열기" : x.k === "ach" ? `도장 「${esc(x.what)}」` : x.k === "close" ? `음식점 매출 ${x.n}` : x.k === "seats" ? "식탁 놓기" : x.k === "pans" ? "불판 놓기" : `${E.item(x.what) || E.DECO[x.what] || E.SHOPS[x.what] || E.ANIMALS[x.what] ? nameOf(x.what) : esc(x.what)} ${L[x.k] || ""}`) + (x.n > 1 && !["pet", "place", "close"].includes(x.k) ? ` <b>${x.n}</b>` : "");
        return ["쪽지", `<section class="fm-letter">${pic(["junho", "joan"][1 - me], "fm-face")}<div class="fm-grow"><span class="fm-who"><b>${n}</b><small>${online ? "함께 있어요" : seen ? ago(seen.t).replace("에", "") : ""}</small></span><p class="${y ? "" : "is-none"}">${y ? esc(y.t) : "아직 쪽지가 없어요"}</p></div></section>
          ${online ? `<button type="button" class="fm-b is-gold fm-wide" data-do="you">하이파이브</button>` : ""}
          <form class="fm-write" data-form="note"><textarea class="fm-in" name="t" rows="2" maxlength="${E.NOTE_MAX}" placeholder="${n}에게" aria-label="내 쪽지">${esc(m ? m.t : "")}</textarea><button class="fm-b">남기기</button></form>
          <h4 class="fm-h">요즘 농장</h4><ul class="fm-log">${S.log.slice(0, 12).map((x) => `<li>${pic(x.k === "level" ? "heart" : ["junho", "joan"][x.who])}<span>${text(x)}</span><time>${ago(x.t).replace("에", "")}</time></li>`).join("")}</ul>`];
      },
      home() {
        const lv = E.level(S), nx = E.nextLevel(S), head = tabs(tab, [["crop", "작물"], ["book", "모음"], ["road", "레벨"], ["stamp", "도장", E.achReady(S)]]);
        if (tab === "stamp") return ["우리 농장", head + E.ACH.map((a) => { const x = E.achOf(S, a), end = x.t >= a.n.length, pay = E.ACH_PAY[x.t]; return `<section class="fm-card fm-line fm-ach${end ? " is-off" : ""}">${pic(a.icon, "fm-face")}<div class="fm-grow"><b>${a.name}</b><span class="fm-prog">${starRow(x.t, a.n.length)}${end ? "" : `<span class="fm-bar"><i style="width:${Math.min(100, x.n / x.next * 100)}%"></i></span><em>${Math.min(x.n, x.next)}/${x.next}</em>`}</span></div>${end ? '<span class="fm-end">모두 찍음</span>' : btn({ k: "ach", a: a.k }, coin(pay.coins), x.ready)}</section>`; }).join("")];
        if (tab === "road") return ["우리 농장", `${head}<section class="fm-card is-main fm-line"><span class="fm-lvn">${lv}</span><div class="fm-grow"><span class="fm-prog"><span class="fm-bar"><i style="width:${(S.hearts - nx.from) / (nx.to - nx.from) * 100}%"></i></span><em>${S.hearts - nx.from}/${nx.to - nx.from}</em></span></div></section>
          ${E.LEVELS.map((_, i) => i + 1).map((l) => `<section class="fm-road${l <= lv ? " is-on" : ""}"><b>${l}</b><div>${E.unlocks(l).map((u) => `<button type="button" data-name="${esc(u.name)}" data-icon="${u.icon}" aria-label="${esc(u.name)}" class="${bookPick === u.name ? "is-on" : ""}">${pic(u.icon)}</button>`).join("")}</div></section>`).join("")}`, bookPick ? `<p class="fm-pick"><b>${esc(bookPick)}</b></p>` : ""];
        if (tab === "book") return ["우리 농장", head + [["과일", E.FRUITS], ["동물 선물", E.GOODS], ["만든 것", E.RECIPES], ["연못 친구", E.FISH], ["주운 것", E.FINDS]].map(([t, o]) => { const l = Object.keys(o); return `<h4 class="fm-h">${t}<span>${l.filter((k) => S.book[k]).length}/${l.length}</span></h4><div class="fm-grid${l.length % 4 && l.length % 5 === 0 ? " is-5" : ""}">${l.map((k) => `<span class="fm-g${S.book[k] ? "" : " is-off"}">${pic(k)}<b>${S.book[k] ? o[k].name : "?"}</b>${S.book[k] ? `<i>${S.book[k]}</i>` : ""}</span>`).join("")}</div>`; }).join("")];
        const c = E.CROPS[bookPick], n = S.book[bookPick] || 0, st = E.starsOf(n);
        return ["우리 농장", `${head}<div class="fm-grid">${Object.keys(E.CROPS).map((k) => { const m = S.book[k] || 0, lock = !m && E.CROPS[k].lv > lv; return `<button type="button" class="fm-g${m ? "" : " is-off"}${bookPick === k ? " is-on" : ""}" data-book="${k}">${pic(k)}<b>${lock ? "Lv." + E.CROPS[k].lv : E.CROPS[k].name}</b>${starRow(E.starsOf(m), E.STARS.length)}</button>`; }).join("")}</div>`,
          c ? `<div class="fm-info">${pic(bookPick, "fm-face")}<div><b>${esc(c.nick)}</b><p>${esc(c.trait)}</p></div><span class="fm-end">${E.STARS[st] ? `${n}/${E.STARS[st]}` : n}</span></div>` : ""];
      },
      // 우리 집 벽 · 바닥
      paper() {
        const h = E.homeOf(S), T = paperTab === "wall" ? E.WALLS : E.FLOORS;
        return ["벽 · 바닥", `${tabs(paperTab, [["wall", "벽"], ["floor", "바닥"]])}<div class="fm-grid is-${paperTab}">${Object.keys(T).map((k) => { const x = T[k], had = h.own.includes(k), on = h[paperTab] === k; return `<button type="button" class="fm-g${on ? " is-on" : ""}" ${on ? "disabled" : `data-send='${JSON.stringify({ k: "paper", w: paperTab, i: k })}'`}><span class="fm-sw" style="--a:${x.c[0]};--b:${x.c[1]}"></span><b>${x.name}</b><em>${on ? "쓰는 중" : had ? "바꾸기" : coin(x.cost)}</em></button>`; }).join("")}</div>`];
      },
      /* 음식점 */
      menu() {
        const lv = E.level(S), cap = E.cafeCap(S), l = Object.keys(E.DISHES).filter((d) => E.DISHES[d].lv <= lv), n = Object.values(menu).reduce((a, b) => a + b, 0);
        const rest = Object.assign({}, S.items); Object.keys(menu).forEach((d) => Object.keys(E.DISHES[d].need).forEach((k) => { rest[k] = (rest[k] || 0) - E.DISHES[d].need[k] * menu[d]; }));
        const more = (d) => (n < cap ? (menu[d] || 0) + Math.min(...Object.keys(E.DISHES[d].need).map((k) => Math.floor((rest[k] || 0) / E.DISHES[d].need[k]))) : menu[d] || 0);
        return ["오늘의 메뉴", l.slice().reverse().map((d) => [d, more(d)]).sort((a, b) => !!b[1] - !!a[1]).map(([d, m]) => { const x = E.DISHES[d]; return `<section class="fm-card fm-ord">${pic(d, "fm-face")}<b>${x.name}</b><span class="fm-pay">${coin(x.price)}</span>${needs(x.need)}<span class="fm-acts" data-dish="${d}">${step("data-menu", menu[d] || 0, m)}</span></section>`; }).join("") + lockRow("다음 요리", Object.keys(E.DISHES).filter((d) => E.DISHES[d].lv > lv).map((d) => [d, "", E.DISHES[d].lv])),
          `<div class="fm-sell"><span class="fm-grow">손님 <b>${n}</b>/${cap}</span>${btn({ k: "open", menu }, "문 열기", n > 0)}</div>`];
      },
      look() {
        const lv = E.level(S), c = S.cafe, st = E.seatsNext(S), pn = E.pansNext(S), head = tabs(lookTab, [["prop", "소품"], ["wall", "벽"], ["floor", "바닥"], ["size", "넓히기"]]);
        if (lookTab === "size") return ["가게 꾸미기", head + [["seats", "식탁", "cf_cake", c.seats, st], ["pans", "불판", "cornbutter", c.pans, pn]].map(([k, t, i, n, x]) => `<section class="fm-card fm-ord">${pic(i, "fm-face")}<b>${t}</b><span class="fm-time"></span><span class="fm-to"><b>${n}개</b>${x ? `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg><b>${x.n}개</b>` : ""}</span><span class="fm-acts">${!x ? '<span class="fm-end">다 놓음</span>' : x.lv > lv ? `<span class="fm-end">Lv.${x.lv}</span>` : btn({ k }, coin(x.cost), S.coins >= x.cost)}</span></section>`).join("")];
        const T = lookTab === "wall" ? E.WALLS : lookTab === "floor" ? E.FLOORS : E.LOOKS;
        return ["가게 꾸미기", `${head}<div class="fm-grid is-${lookTab}">${Object.keys(T).map((k) => { const x = T[k], prop = lookTab === "prop", had = prop ? c.looks.includes(k) : c.own.includes(k), on = prop ? had : c[lookTab] === k, lock = (x.lv || 1) > lv; return `<button type="button" class="fm-g${on ? " is-on" : ""}${lock ? " is-shut" : ""}" ${lock || on ? "disabled" : `data-send='${JSON.stringify({ k: "look", w: lookTab, i: k })}'`}>${prop ? pic(k) : `<span class="fm-sw" style="--a:${x.c[0]};--b:${x.c[1]}"></span>`}<b>${x.name}</b><em>${lock ? "Lv." + x.lv : on ? (prop ? "놓음" : "쓰는 중") : had ? "바꾸기" : coin(x.cost)}</em></button>`; }).join("")}</div>`, lookTab === "prop" ? `<p class="fm-pick">꾸밀수록 팁이 늘어요 <b>+${E.charm(S)}%</b></p>` : ""];
      },
      regs() {
        const lv = E.level(S);
        return ["단골손님", `<div class="fm-regs">${Object.keys(E.GUESTS).map((g) => { const x = E.GUESTS[g], n = S.cafe.reg[g] || 0, lock = x.lv > lv && !n; return `<span class="fm-g fm-reg${n ? "" : " is-off"}">${pic(g)}<span><b>${lock ? "Lv." + x.lv : x.name}</b>${starRow(E.regOf(n), E.REG.length)}</span>${n ? pic(x.love, "fm-love") : ""}</span>`; }).join("")}</div>`];
      },
    };
    function paintSheet(fresh) {
      const d = $(".fm-sheet"); if (!sheet) return;
      if (!fresh && d.contains(document.activeElement) && /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return; // 글을 쓰는 동안은 그대로
      const [title, body, foot] = SHEET[sheet](), top = fresh || !d.querySelector(".fm-sheet__b") ? 0 : d.querySelector(".fm-sheet__b").scrollTop;
      d.innerHTML = `<div class="fm-sheet__h" tabindex="-1" autofocus><h2>${esc(title)}</h2>${["barn", "adopt", "build", "expand", "look", "paper"].includes(sheet) ? coin(S.coins) : ""}<button type="button" class="fm-x" data-do="close" aria-label="닫기"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div><div class="fm-sheet__b">${body}</div>${foot ? `<div class="fm-sheet__f">${foot}</div>` : ""}`;
      d.querySelector(".fm-sheet__b").scrollTop = top;
      typeOut(d.querySelector(".fm-tell"));
    }
    // 대화창 글자: 새 말이면 한 글자씩(눌러서 바로 다 보기), 이미 본 말 · 움직임 줄이기면 바로
    let sayKey = "", sayT = 0;
    function typeOut(el, skip) {
      clearInterval(sayT); if (!el) { sayKey = ""; return; }
      const ty = el.querySelector(".fm-ty"), rest = el.querySelector(".fm-rest"), all = ty.textContent + rest.textContent, key = el.dataset.say;
      const done = () => { clearInterval(sayT); ty.textContent = all; rest.textContent = ""; el.classList.remove("is-typing"); };
      if (skip || key === sayKey || window.matchMedia("(prefers-reduced-motion: reduce)").matches) { sayKey = key; done(); return; }
      sayKey = key; el.classList.add("is-typing"); let n = 0; const t0 = performance.now();
      // 화면이 느려도 말하는 빠르기는 같게: 지난 시간으로 글자 수를 정함(1초에 약 30자)
      sayT = setInterval(() => { const k = Math.min(all.length, Math.floor((performance.now() - t0) / 32) + 1); if (k === n) return; if (Math.floor(k / 3) !== Math.floor(n / 3)) SOUND.play("tap"); n = k; ty.textContent = all.slice(0, n); rest.textContent = all.slice(n); if (n >= all.length) done(); }, 30);
    }
    function close() { const d = $(".fm-sheet"); sheet = ""; told = false; clearInterval(sayT); sayKey = ""; if (d && d.open) d.close(); hudKey = ""; if (S) hud(); }

    /* ---------- 누르기 ---------- */
    function click(e) {
      const t = e.target.closest("button,a,dialog"); if (!t || !box.contains(t)) return;
      SOUND.unlock();
      if (t.matches("dialog.fm-sheet")) { const tl = e.target.closest(".fm-tell"); if (tl && tl.classList.contains("is-typing")) typeOut(tl, true); else if (e.target === t) close(); return; }
      const d = t.dataset;
      if (d.table) table(Number(d.table));
      else if (d.seat) { me = Number(d.seat); localStorage.setItem("jj.game.seat", d.seat); start(); }
      else if (d.open) open(d.open);
      else if (d.dock === "cafe") room(true);
      else if (d.dock === "house") room("home");
      else if (d.dock === "furn") { SOUND.play("tap"); tray(mode === "furn" ? "" : "furn"); }
      else if (d.furn) scene.room().setGhost({ f: d.furn, x: null, r: 0 });
      else if (d.do === "play") playAsk();
      else if (d.dock) { if (sheet) close(); if (d.dock === "seed" || d.dock === "deco") { const on = d.dock === "deco" ? mode === "deco" : !$(".fm-tray").hidden && !mode; SOUND.play("tap"); tray(on || fishOn ? "" : d.dock); } else if (!fishOn) open(d.dock); }
      else if (d.seed) { seed = d.seed; store.set("seed", seed); SOUND.play("tap"); box.querySelectorAll(".fm-s").forEach((x) => x.classList.toggle("is-on", x.dataset.seed === seed)); $(".fm-about").outerHTML = about(); }
      else if (d.deco) scene.setPlace({ kind: d.deco, x: null, r: 0 });
      else if (d.item) { pickItem = d.item === pickItem ? "" : d.item; qty = 1; paintSheet(); }
      else if (d.qty) { qty = d.qty === "all" ? S.items[pickItem] : qty + Number(d.qty); paintSheet(); }
      else if (d.menu) { const k = t.closest("[data-dish]").dataset.dish; menu[k] = (menu[k] || 0) + Number(d.menu); if (!menu[k]) delete menu[k]; SOUND.play("tap"); paintSheet(); }
      else if (d.seek) seek(d.seek);
      else if (d.book) { bookPick = d.book === bookPick ? "" : d.book; paintSheet(); }
      else if (d.name) { bookPick = d.name === bookPick ? "" : d.name; paintSheet(); }
      else if (d.tab) { if (sheet === "quest") askTab = d.tab; else if (sheet === "look") lookTab = d.tab; else if (sheet === "paper") paperTab = d.tab; else tab = d.tab; bookPick = ""; paintSheet(true); }
      else if (d.story) open("story", Number(d.story));
      else if (d.send) {
        const m = JSON.parse(d.send); told = m.k === "story";
        if (!send(m)) { told = false; return; }
        if (m.k === "open") { close(); menu = null; if (!store.get("cooked")) { store.set("cooked", 1); setTimeout(() => tip("주문을 누르고, 금빛일 때 다시 누르세요"), 1200); } }
        else if (m.k === "build" || m.k === "expand") { close(); const b = m.b && scene.AT[m.b]; if (b) scene.center(b[0] * .8, b[1] * .8, .8); tip(m.b ? `${jo(E.SHOPS[m.b].name, "을", "를")} 지었어요` : "밭이 넓어졌어요"); }
        else if (sheet) paintSheet();
      }
      else if (d.pop != null) { $(".fm-pop").close(); if (d.pop === "f-again") fish(); if (d.pop.startsWith("play-")) playGo(d.pop.slice(5)); if (d.pop === "hello") tray("seed"); if (d.pop === "cafe-end" && S.cafe.run && S.cafe.run.done >= S.cafe.run.n) { quiet({ k: "close" }); hudKey = ""; hud(); } setTimeout(() => { if (!dead) nextPop(); }, 200); }
      else if (d.do === "close") close();
      else if (d.do === "you") five();
      else if (d.do === "all") runAll();
      else if (d.do === "back") { if (inside) { e.preventDefault(); room(false); } }
      else if (d.do === "guide") guide(E.mainQuest(S).k);
      else if (d.do === "sound") { SOUND.toggle(); hud(); }
      else if (d.do === "f-pull") { if (fishOn === 2) pull(true); }
      else if (d.do === "f-x") pull(false);
      else if (d.do === "g-x" && scene.room() && scene.room().setGhost) { scene.room().setGhost(null); tray("furn"); }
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
      // 비가 오면 자라는 작물이 저절로 물을 마심(한 번만 알림)
      if (E.weather(S, now()) === "rain" && S.plots.some((p) => p && now() < E.readyAt(p) && p.w.length < 2)) { quiet({ k: "rain" }); if (now() - rained > 600000) { rained = now(); tip("비가 와서 작물들이 물을 마셨어요", "drop"); } }
    }, 1000);
    SOUND.enter(); start();

    return () => {
      dead = true; if (game) game(); clearInterval(tick); clearInterval(sayT); clearTimeout(fishT); clearTimeout(tipT);
      box.removeEventListener("click", click); box.removeEventListener("submit", submit); box.removeEventListener("close", cancel, true);
      if (scene) scene.stop(); if (net) net.close(); SOUND.leave();
      if (JJ.cloud.keepAlive) JJ.cloud.keepAlive(false);
      document.documentElement.classList.remove("is-farm"); document.documentElement.style.removeProperty("--jj-edge");
    };
  }
  return { title: "조안이네 농장", nav: "playroom", render: () => '<div class="fm"></div>', mount };
})();
