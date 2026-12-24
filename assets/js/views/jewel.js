/**
 * PLAY › 주얼 컬렉터 (#jewel) — 보석을 모아 카드를 사고, 산 카드가 다음 구매를 싸게 해 주는 2~4명 카드 게임
 * (사용자 요청 2026-12-22 「스플렌더 게임 규칙을 기반으로 게임성 있게 모두 바꿔 · 조안이랑 재밌게 · 3~4명까지」)
 * ---------------------------------------------------------
 * 규칙 jewel-engine.js · 컴퓨터 jewel-bot.js · 저장/잇기 jewel-sync.js. 이 파일은 그리기와 누르기만.
 * 화면 전체를 덮는 층(.jw — 농장과 같은 방식). 배치는 jewel.css · 연출 jewel-fx.css · 그림과 마감은 jewel-lux.css(그림 assets/jewel/lux/)
 * 하는 방법: ① 둘이서 각자 휴대폰(준호 · 조안 + 컴퓨터 0~2) ② 한 기기로 함께(2~4명 · 사람/컴퓨터 섞어서) ③ 혼자 연습(컴퓨터 1~3)
 */
window.JJ = window.JJ || {};
JJ.views = JJ.views || {};
JJ.views.jewel = (function () {
  const E = JJ.jewelEngine, BOT = JJ.jewelBot, V = "?v=20261222-jewel2";
  const esc = (v) => JJ.esc(String(v == null ? "" : v));
  const IMG = "assets/jewel/img/", LUX = "assets/jewel/lux/";
  // 카드 그림: 단계 · 색마다 두 장(같은 색이 나란히 있어도 덜 겹치게 카드 번호로 번갈아)
  const artOf = (id) => `${LUX}art-${E.CARDS[id].t}-${E.CARDS[id].c}-${Number(id.slice(-1)) % 2}.webp`;
  const gemImg = (c, cls) => `<img class="${cls || "jw-gi"}" src="${IMG}gem-${c}.webp${V}" alt="" draggable="false">`;
  const NAMES = E.COLORS;
  const FACES = { rabbit: "assets/img/capital/faces/rabbit.webp", raccoon: "assets/img/capital/faces/raccoon.webp", owl: "assets/img/capital/faces/owl.webp" };
  // 받침에 따라 이/가 · 을/를
  const jo = (w, a, b) => { const c = String(w).charCodeAt(String(w).length - 1) - 44032; return w + (c >= 0 && c % 28 ? a : b); };

  function seatOf() {
    const q = new URLSearchParams(location.search).get("as");
    if (JJ.jewelSync.local && (q === "0" || q === "1")) return Number(q);
    const name = ((JJ.cloud.user() || {}).name || "").trim().toLowerCase();
    const i = [0, 1].find((n) => name && [JJ.config.people[n], (JJ.config.peopleEn || [])[n]].some((x) => x && name.includes(x.toLowerCase())));
    if (i != null) return i;
    const saved = localStorage.getItem("jj.game.seat");
    return saved === "0" || saved === "1" ? Number(saved) : null;
  }

  /* ---------- 소리 · 연출(jewel-fx.js) · 배경음악(캐피탈 딜의 곡 목록 · 고른 곡을 같이 씀) ---------- */
  const FX = JJ.jewelFx;
  const sound = { get on() { return FX.on(); }, play: (k, o) => FX.play(k, o) };
  const BGM = () => (JJ.capitalSound && JJ.capitalSound.bgm) || null;
  const GLOW = ["#EAF3FF", "#6FA2FF", "#5FE3A1", "#FF7B80", "#C9CEDA", "#FFE08A"]; // 보석 색 빛 알갱이
  // 컴퓨터가 가끔 하는 말(고정 — 판을 보는 기기에서만 보임)
  const BOT_SAY = { nice: ["오, 멋진데요!", "그 카드 노렸는데…", "흠흠, 잘하시네요"], self: ["모셔 왔어요!", "제 차례 잘 썼죠?", "후후"], end: ["한 판 더 해요!", "재밌었어요"] };
  const pickOne = (a) => a[Math.floor(Math.random() * a.length)];

  /* ---------- 카드 · 귀빈 그림 ---------- */
  function cardHtml(id, o) {
    o = o || {};
    if (!id) return `<span class="jw-card is-empty" aria-hidden="true"></span>`;
    const c = E.CARDS[id];
    const cost = c.cost.map((v, k) => (v ? `<i class="jw-cost g${k}"><b>${v}</b></i>` : "")).join("");
    const tag = o.tag || "button";
    return `<${tag} ${tag === "button" ? 'type="button"' : ""} class="jw-card t${c.t} g${c.c}${c.cost.filter(Boolean).length > 3 ? " is-c4" : ""}${o.cls ? " " + o.cls : ""}" data-card="${id}" aria-label="${NAMES[c.c]} 카드 ${c.p}점">
      <span class="jw-card__art" style="background-image:url(${artOf(id)})"></span><span class="jw-card__frame" aria-hidden="true"></span>
      <span class="jw-card__top"><b class="jw-card__pt">${c.p || ""}</b>${gemImg(c.c, "jw-card__gem")}</span>
      <span class="jw-card__cost">${cost}</span></${tag}>`;
  }
  const backHtml = (t, n, o) => `<button type="button" class="jw-back t${t}${(o && o.cls) || ""}" data-deck="${t}" aria-label="${t}단계 카드 더미 ${n}장"${n ? "" : " disabled"}><span class="jw-back__in"><b>${"Ⅰ Ⅱ Ⅲ".split(" ")[t - 1]}</b><small>${n}</small></span></button>`;
  const hiddenHtml = (id) => `<span class="jw-back t${E.CARDS[id].t} is-mini" aria-label="몰래 찜한 카드"><span class="jw-back__in"><b>${"Ⅰ Ⅱ Ⅲ".split(" ")[E.CARDS[id].t - 1]}</b></span></span>`;
  function patHtml(id, o) {
    const p = E.PAT[id];
    const need = p.need.map((v, k) => (v ? `<i class="jw-need g${k}"><b>${v}</b></i>` : "")).join("");
    return `<${o && o.btn ? 'button type="button"' : "span"} class="jw-pat${o && o.cls ? " " + o.cls : ""}" data-pat="${id}" aria-label="${esc(p.name)} 3점">
      <span class="jw-pat__face" style="background-image:url(${LUX}pat-${id.slice(1)}.webp)"></span><span class="jw-pat__frame" aria-hidden="true"></span>
      <b class="jw-pat__pt">3</b><span class="jw-pat__need">${need}</span></${o && o.btn ? "button" : "span"}>`;
  }
  function face(p, cls) {
    if (p.kind === "bot") { const L = BOT.LEVELS[p.level] || BOT.LEVELS[2]; return `<img class="${cls}" src="${FACES[L.face]}" alt="">`; }
    const k = p.who === 1 || /조안|joan/i.test(p.name) ? "joan" : p.who === 0 || /준호|junho/i.test(p.name) ? "junho" : "";
    return k ? `<img class="${cls}" src="assets/img/capital/faces/${k}.webp" alt="" onerror="this.replaceWith(document.createTextNode('${esc(p.name.slice(0, 1))}'))">` : `<span class="${cls} is-letter">${esc((p.name || "?").slice(0, 1))}</span>`;
  }

  function mount(root) {
    const box = root.querySelector(".jw"), $ = (s) => box.querySelector(s);
    const people = JJ.config.people.slice(0, 2);
    let me = seatOf(), net = null, S = null, H = [], mode = "", online = false, dead = false;
    let fresh = [], sel = [], view = "home", setup = null, curtain = null, lastSeen = null, banT = 0, endShown = "";
    document.documentElement.classList.add("is-jewel");
    document.documentElement.style.setProperty("--jj-edge", "#1A1210"); // 아이폰 맨 위 막대를 판 테두리(호두나무) 색으로
    if (JJ.cloud.keepAlive) JJ.cloud.keepAlive(true);

    /* ===== 첫 화면 ===== */
    function home() {
      view = "home"; closeNet(); { const B = BGM(); if (B) B.want(false); }
      const saved = JJ.jewelSync.localSaved();
      const ppl = [0, 1].map((k) => face({ kind: "human", who: k, name: people[k] }, "jw-face")).join("");
      const lights = [[12, 62], [22, 78], [31, 66], [38, 74], [17, 72], [27, 58], [8, 80]].map(([x, y], k) => `<i style="--x:${x};--y:${y};--d:${k * 0.55}s"></i>`).join("");
      box.innerHTML = `<div class="jw-home">
        <a class="jw-x jw-home__back" href="#/playroom" aria-label="놀이 공간으로"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></a>
        <div class="jw-home__lights" aria-hidden="true">${lights}</div>
        <h1 class="jw-home__logo"><img src="${LUX}logo.webp" width="1000" height="394" alt="주얼 컬렉터"></h1>
        <div class="jw-home__modes">
          <button type="button" class="jw-mode is-main" data-go="online"><span class="jw-mode__ic">${ppl}</span><b>둘이서 · 각자 휴대폰</b><span>컴퓨터를 더해 3~4명도</span></button>
          <button type="button" class="jw-mode" data-go="table"><span class="jw-mode__ic is-gem">${gemImg(1)}${gemImg(3)}</span><b>한 기기로 함께</b><span>${saved && saved.phase !== "end" ? "하던 판 이어 하기" : "2~4명이 돌려 가며"}</span></button>
          <button type="button" class="jw-mode" data-go="solo"><span class="jw-mode__ic">${[FACES.rabbit, FACES.owl].map((f) => `<img class="jw-face" src="${f}" alt="">`).join("")}</span><b>혼자 연습</b><span>토끼 · 너구리 · 부엉이와 한 판</span></button>
        </div>
        <div class="jw-home__foot"><button type="button" class="jw-link" data-go="rules">규칙 보기</button></div>
      </div>`;
    }

    /* ===== 판 고르기 ===== */
    function openSetup(kind) {
      const bots = (n) => Array.from({ length: n }, (_, k) => ({ kind: "bot", level: [2, 3, 1][k] }));
      if (kind === "solo") setup = { kind, target: 15, seats: [{ kind: "human", name: people[me == null ? 0 : me] || "나" }].concat(bots(1)) };
      else if (kind === "table") setup = { kind, target: 15, seats: [{ kind: "human", name: people[0] }, { kind: "human", name: people[1] }] };
      else setup = { kind, target: 15, seats: [{ kind: "human", who: 0, name: people[0] }, { kind: "human", who: 1, name: people[1] }] };
      drawSetup();
    }
    function drawSetup() {
      view = "setup";
      const st = setup, fixed = (i) => st.kind === "online" ? i < 2 : st.kind === "solo" ? i === 0 : false;
      const row = (p, i) => {
        const kinds = st.kind === "online" || st.kind === "solo" ? (fixed(i) ? [] : [1, 2, 3]) : ["human", 1, 2, 3];
        const seg = kinds.map((k) => {
          const on = k === "human" ? p.kind === "human" : p.kind === "bot" && p.level === k;
          const lab = k === "human" ? "사람" : BOT.LEVELS[k].name;
          return `<button type="button" class="jw-seg${on ? " is-on" : ""}" aria-pressed="${on}" data-seat="${i}" data-kind="${k}">${lab}</button>`;
        }).join("");
        const name = p.kind === "human" && !fixed(i) ? `<input class="jw-in" data-name="${i}" maxlength="8" value="${esc(p.name || "")}" placeholder="이름" aria-label="${i + 1}번 이름">` : `<b class="jw-setup__nm">${esc(p.kind === "bot" ? BOT.LEVELS[p.level].name : p.name)}</b>`;
        return `<li class="jw-setup__row">${face(p.kind === "bot" ? p : Object.assign({}, p), "jw-face")}${name}<span class="jw-setup__seg">${seg}</span>${fixed(i) || st.seats.length <= 2 ? "" : `<button type="button" class="jw-x is-sm" data-drop="${i}" aria-label="빼기">×</button>`}</li>`;
      };
      const title = { online: "둘이서 · 각자 휴대폰", table: "한 기기로 함께", solo: "혼자 연습" }[st.kind];
      const note = st.kind === "online" ? "새 판을 열면 상대 휴대폰에도 같은 판이 보여요. 컴퓨터 차례는 판을 보고 있는 휴대폰이 대신 둬요." : st.kind === "table" ? "차례가 바뀌면 기기를 다음 사람에게 건네요. 몰래 찜한 카드는 그 사람 차례에만 보여요." : "";
      box.innerHTML = `<div class="jw-setup"><div class="jw-setup__in">
        <header class="jw-setup__h"><button type="button" class="jw-x" data-go="home" aria-label="뒤로"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button><h2>${title}</h2></header>
        <ul class="jw-setup__list">${st.seats.map(row).join("")}</ul>
        ${st.seats.length < 4 ? `<button type="button" class="jw-add" data-addseat>+ ${st.kind === "table" ? "한 명 더" : "컴퓨터 더하기"}</button>` : ""}
        <div class="jw-setup__opt"><span>목표 점수</span><span class="jw-setup__seg">${[15, 10].map((t) => `<button type="button" class="jw-seg${st.target === t ? " is-on" : ""}" aria-pressed="${st.target === t}" data-target="${t}">${t}점${t === 10 ? " · 짧은 판" : ""}</button>`).join("")}</span></div>
        ${note ? `<p class="jw-setup__note">${note}</p>` : ""}
        <button type="button" class="jw-go" data-begin>게임 시작</button>
      </div></div>`;
    }

    /* ===== 판 열기 ===== */
    function closeNet() { if (net) { net.close(); net = null; } S = null; sel = []; clearTimeout(banT); }
    function enter(m, fresh) {
      closeNet(); mode = m; view = "play"; S = null; lastSeen = null; endShown = "";
      if (m === "online" && me == null) { pickMe(); return; }
      if (m === "online" && !JJ.jewelSync.ready) { msg("두 휴대폰을 잇는 설정이 아직 없어요."); return; }
      box.innerHTML = `<div class="jw-load"><div>${[1, 3, 2].map((c) => gemImg(c)).join("")}</div><p>판을 펼치는 중이에요</p></div>`;
      const B = BGM(); if (B) B.want(true);   // 판에 있는 동안 배경음악(캐피탈 딜과 같은 켜고 끔)
      let firstState = true;
      net = JJ.jewelSync.open({
        mode: m === "online" ? "online" : "local", who: me == null ? 0 : me,
        onState(s, mv, hist) {
          H = hist || [];
          if (firstState && fresh) { firstState = false; net.start(fresh).catch(err); return; }
          firstState = false;
          const prev = S; S = s;
          if (!S) { if (m === "online") emptyOnline(); else home(); return; }
          let snap = null;
          if (mv && prev) { snap = grab(mv, prev); show(mv, prev); }
          draw();
          if (snap) animate(snap, mv, prev);
          if (prev && S && S.phase !== "end" && prev.turn !== S.turn && myTurn() && mode !== "table") setTimeout(() => banner("내 차례예요"), 380);
        },
        onOnline(v) { online = v; const d = $(".jw-on"); if (d) d.classList.toggle("is-on", v); },
        onEmote(by, i) { if (S && by !== mySeat()) say(by, FX.EMOTES[i] || ""); },
        onError: err,
      });
    }
    function err(e) { if (!S) msg(e.message || "판을 불러오지 못했어요."); else toast(e.message || "잠시 뒤 다시 해 주세요.", true); }
    function msg(t) { box.innerHTML = `<div class="jw-load"><p>${esc(t)}</p><button type="button" class="jw-go" data-go="home">처음으로</button></div>`; }
    function pickMe() {
      box.innerHTML = `<div class="jw-load"><p>누구의 휴대폰인가요?</p><div class="jw-row">${people.map((n, i) => `<button type="button" class="jw-go" data-me="${i}">${esc(n)}</button>`).join("")}</div></div>`;
    }
    function emptyOnline() {
      box.innerHTML = `<div class="jw-load"><p>아직 열린 판이 없어요</p><button type="button" class="jw-go" data-new="online">새 판 열기</button><button type="button" class="jw-link" data-go="home">처음으로</button></div>`;
    }

    // 지금 이 화면을 보는 사람의 자리(한 기기면 지금 차례의 사람, 컴퓨터 차례면 마지막 사람)
    function mySeat() {
      if (!S) return -1;
      if (mode === "online") return S.players.findIndex((p) => p.kind === "human" && p.who === me);
      const t = S.players[S.turn];
      if (t.kind === "human") return S.turn;
      if (lastSeen != null && S.players[lastSeen] && S.players[lastSeen].kind === "human") return lastSeen;
      return S.players.findIndex((p) => p.kind === "human");
    }
    const myTurn = () => S && S.phase !== "end" && S.turn === mySeat() && S.players[S.turn].kind === "human";

    /* ===== 경기판 ===== */
    function draw() {
      if (!S || view !== "play") return;
      const i = mySeat(), mine = S.players[i] || S.players[0];
      // 한 기기: 다른 사람에게 건넬 때 가림막
      if (mode === "table" && S.phase !== "end" && S.players[S.turn].kind === "human" && lastSeen != null && lastSeen !== S.turn && S.players.filter((p) => p.kind === "human").length > 1) {
        curtain = S.turn;
      }
      if (curtain != null && curtain === S.turn && mode === "table" && S.phase !== "end") {
        const p = S.players[S.turn];
        box.innerHTML = `<div class="jw-load jw-curtain">${face(p, "jw-face is-big")}<p><b>${esc(p.name)}</b> 차례예요</p><p class="jw-sub">기기를 ${esc(jo(p.name, "이", "가"))}에게 건네 주세요</p><button type="button" class="jw-go" data-reveal>내 판 보기</button></div>`;
        return;
      }
      lastSeen = S.players[S.turn].kind === "human" ? S.turn : lastSeen;
      const others = S.players.map((p, k) => k).filter((k) => k !== i);
      const turnP = S.players[S.turn];
      const tLine = S.phase === "end" ? "판이 끝났어요" : myTurn() ? (S.phase === "discard" ? "보석을 10개로 맞춰 주세요" : S.phase === "patron" ? "찾아온 귀빈을 골라 주세요" : "내 차례예요") : turnP.kind === "bot" ? `${esc(jo(who(S.turn), "이", "가"))} 고르는 중` : `${esc(turnP.name)} 차례`;
      const bank = [0, 1, 2, 3, 4, 5].map((c) => {
        const n = S.bank[c], picked = sel.filter((x) => x === c).length;
        return `<button type="button" class="jw-tok g${c}${picked ? " is-pick" : ""}${n ? "" : " is-out"}" data-gem="${c}" style="--n:${Math.min(n, 5)}" aria-label="${NAMES[c]} ${n}개"${c === 5 ? " data-goldtip" : ""}>
          ${gemImg(c)}<b class="jw-tok__n">${n}</b>${picked ? `<i class="jw-tok__p">${picked}</i>` : ""}</button>`;
      }).join("");
      const rows = [2, 1, 0].map((t) => `<div class="jw-row3" data-tier="${t + 1}">${backHtml(t + 1, S.decks[t].length)}${S.market[t].map((id) => cardHtml(id, { cls: buyCls(mine, id) + (fresh.indexOf(id) >= 0 ? " is-fresh" : "") })).join("")}</div>`).join("");
      const pats = S.pats.map((id) => patHtml(id, { btn: true, cls: nearPat(mine, id) })).join("");
      box.innerHTML = `<div class="jw-play${myTurn() ? " is-mine" : ""}" data-n="${S.players.length}">
        <header class="jw-top">
          <button type="button" class="jw-x" data-menu aria-label="메뉴"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button>
          <div class="jw-opps">${others.map((k) => oppHtml(k)).join("")}</div>
          <div class="jw-turn${myTurn() ? " is-mine" : ""}" role="status" aria-live="polite">${S.last && S.phase !== "end" ? '<i class="jw-last">마지막 바퀴</i>' : ""}<span>${tLine}</span></div>
        </header>
        <section class="jw-bank" aria-label="보석 은행">${bank}</section>
        <section class="jw-market" aria-label="카드">${rows}</section>
        <section class="jw-pats" aria-label="귀빈">${pats}</section>
        <section class="jw-me" aria-label="내 자리">${meHtml(i)}</section>
        <div class="jw-act">${actHtml()}</div>
        <div class="jw-toast" role="status" aria-live="polite"></div>
        <div class="jw-fxl" aria-hidden="true"></div>
        <dialog class="jw-dlg"></dialog>
      </div>`;
      fit();
      if (myTurn() && S.phase === "discard") openDiscard();
      if (myTurn() && S.phase === "patron") openPatron();
      if (S.phase === "end" && endShown !== S.id) { endShown = S.id; setTimeout(() => { if (S && S.phase === "end") openEnd(); }, 900); }
    }
    // 카드 크기: 세 줄 · 다섯 칸 · 은행 · 귀빈 · 내 자리가 한 화면에 들어가는 가장 큰 크기
    function fit() {
      const pl = $(".jw-play"); if (!pl) return;
      const cs = getComputedStyle(pl), num = (k) => parseFloat(cs[k]) || 0;
      const W = pl.clientWidth - num("paddingLeft") - num("paddingRight"), Hh = pl.clientHeight - num("paddingTop") - num("paddingBottom");
      const gap = Math.min(W, Hh) > 600 ? 9 : 6, top = $(".jw-top").offsetHeight || 44;
      let cw;
      if (W > Hh * 1.1) {
        const meW = Math.min(360, Math.max(206, W * 0.27));
        const avail = Hh - top - gap;
        cw = Math.min((avail - 2 * gap) / 3 / 1.39, (W - meW - 4 * gap - 3 * 1.6 * gap) / (4.55 + 0.62 + 0.86), (avail - 4 * gap) / (5 * 0.86), 170);
        pl.style.gridTemplateColumns = `auto auto auto ${Math.floor(meW)}px`;
        box.style.setProperty("--mew", Math.floor(meW) + "px");
        box.style.setProperty("--tok", Math.floor(Math.min(cw * 0.62, (avail - 5 * 0.8 * gap) / 6, 76)) + "px");
        box.style.setProperty("--rw", Math.floor(Math.min((meW - (Hh > 660 && W > 940 ? 50 : 36) - 12) / 3, cw * 0.95)) + "px");
      } else {
        cw = Math.min((W - 4 * gap) / 4.55, 130);
        const fixed = top + $(".jw-pats").offsetHeight + $(".jw-me").offsetHeight + 6 * gap; // 위 · 귀빈 · 내 자리(실제 높이)
        cw = Math.min(cw, (Hh - fixed) / (3 * 1.39 + 0.62));
        pl.style.gridTemplateColumns = "";
        box.style.setProperty("--tok", Math.floor(Math.min(cw * 0.62, (W - 5 * gap) / 6)) + "px");
        box.style.setProperty("--rw", Math.floor(Math.min(cw * 0.75, 64)) + "px");
      }
      cw = Math.max(40, Math.floor(cw));
      box.style.setProperty("--cw", cw + "px"); box.style.setProperty("--ch", Math.round(cw * 1.39) + "px"); box.style.setProperty("--gap", gap + "px");
    }
    // 살 수 있음(내 차례) · 하나만 더 있으면 삼(늘 — 다음 수를 그려 보게)
    function buyCls(p, id) {
      if (!id || !p) return "";
      if (E.price(p, id)) return myTurn() ? "can-buy" : "";
      const short = E.lack(p, id).reduce((a, v) => a + v, 0) - p.gems[5];
      return short === 1 ? "is-close" : "";
    }
    function nearPat(p, id) { const b = E.bonus(p), left = E.PAT[id].need.reduce((s, v, k) => s + Math.max(0, v - b[k]), 0); return left <= 2 ? "is-near" : ""; }
    function bonusRow(p) {
      const b = E.bonus(p);
      return [0, 1, 2, 3, 4, 5].map((c) => `<span class="jw-hold g${c}${(c < 5 ? b[c] : 0) + p.gems[c] ? "" : " is-none"}"><span class="jw-hold__card">${c < 5 ? b[c] : ""}</span>${gemImg(c, "jw-hold__gem")}<b>${p.gems[c]}</b></span>`).join("");
    }
    function oppHtml(k) {
      const p = S.players[k];
      const b = E.bonus(p);
      return `<button type="button" class="jw-opp${S.turn === k && S.phase !== "end" ? " is-turn" : ""}" data-who="${k}">
        ${face(p, "jw-face")}<span class="jw-opp__nm">${esc(who(k))}${mode === "online" && p.kind === "human" ? '<i class="jw-on' + (online ? " is-on" : "") + '"></i>' : ""}</span>
        <b class="jw-opp__pt">${E.points(p)}</b>
        <span class="jw-opp__mini">${[0, 1, 2, 3, 4].map((c) => `<i class="g${c}" title="${NAMES[c]}">${b[c]}<small>${p.gems[c]}</small></i>`).join("")}<i class="g5"><small>${p.gems[5]}</small></i></span>
        ${p.res.length ? `<span class="jw-opp__res">찜 ${p.res.length}</span>` : ""}</button>`;
    }
    function meHtml(i) {
      const p = S.players[i]; if (!p) return "";
      const res = p.res.map((id) => cardHtml(id, { cls: "is-res " + buyCls(p, id) })).join("") + Array.from({ length: E.RES - p.res.length }, () => '<span class="jw-res-empty" aria-hidden="true"></span>').join("");
      return `<div class="jw-me__head"><button type="button" class="jw-me__emo" data-emo aria-label="말 걸기">${face(p, "jw-face")}<i aria-hidden="true">…</i></button><span class="jw-me__nm">${esc(p.name)}</span><b class="jw-me__pt">${E.points(p)}<small>/${S.target}</small></b></div>
        <div class="jw-me__hold">${bonusRow(p)}</div>
        <div class="jw-me__sub"><span class="jw-me__cnt">보석 ${E.sum(p.gems)}/10 · 카드 ${p.cards.length} · 귀빈 ${p.pats.length}</span></div>
        <p class="jw-me__label">찜한 카드</p>
        <div class="jw-me__res" aria-label="찜한 카드">${res}</div>`;
    }
    function actHtml() {
      if (!myTurn() || S.phase !== "play" || !sel.length) return "";
      const why = E.canTake(S, sel);
      return `<div class="jw-pick">${sel.map((c) => gemImg(c)).join("")}<button type="button" class="jw-go is-sm" data-take${why ? " disabled" : ""}>가져오기</button><button type="button" class="jw-link" data-clear>취소</button>${why && sel.length ? `<small>${esc(why)}</small>` : ""}</div>`;
    }

    /* ===== 연출 ===== */
    function toast(t, bad) {
      const el = $(".jw-toast"); if (!el) return;
      el.innerHTML = t; el.classList.toggle("is-bad", !!bad); el.classList.add("is-on");
      clearTimeout(banT); banT = setTimeout(() => el.classList.remove("is-on"), bad ? 2600 : 2200);
      if (bad) sound.play("no");
    }
    function who(k) { const p = S.players[k]; return p.kind === "bot" ? p.name || BOT.LEVELS[p.level].name : p.name; }
    function show(mv, prev) {
      const m = mv.m || {}, k = mv.by;
      // 판에 새로 깔린 카드는 잠깐 반짝 · 뒤집히며 나옴
      const was = [].concat(...prev.market); fresh = [].concat(...(S ? S.market : [])).filter((id) => id && was.indexOf(id) < 0);
      if (!S || k == null || k < 0) { if (m.k === "start") sound.play("start"); return; }
      const nm = esc(who(k)), farO = { far: k !== mySeat() && mode === "online" };
      const P0 = prev.players[k], P1 = S.players[k];
      const paid = [0, 1, 2, 3, 4, 5].map((c) => Math.max(0, P0.gems[c] - P1.gems[c]));
      let t = "";
      if (m.k === "take") { t = `${nm} ${m.g.map((c) => gemImg(c, "jw-ti")).join("")}`; sound.play(m.g.length === 2 && m.g[0] === m.g[1] ? "pair" : "take", Object.assign({ n: m.g.length }, farO)); }
      else if (m.k === "buy") {
        const c = E.CARDS[m.id], free = !E.sum(paid);
        t = `${nm} ${gemImg(c.c, "jw-ti")} 카드${c.p ? ` +${c.p}점` : ""}${free ? " · 공짜!" : ""}`;
        sound.play("buy", Object.assign({ t: c.t, p: c.p, free }, farO)); setTimeout(() => sound.play("pay", Object.assign({ n: E.sum(paid) }, farO)), 260);
        flash(m.id);
      }
      else if (m.k === "reserve") { const gold = P1.gems[5] > P0.gems[5]; t = `${nm} 찜 ${m.tier && !m.id ? "(더미에서)" : ""}${gold ? gemImg(5, "jw-ti") : ""}`; sound.play("reserve", Object.assign({ gold }, farO)); }
      else if (m.k === "discard") { t = `${nm} 보석 돌려줌`; sound.play("discard", farO); }
      else if (m.k === "quit") { t = `${nm} 판을 끝냈어요`; }
      if (fresh.length && m.k !== "start") setTimeout(() => sound.play("deal", farO), 420);
      // 귀빈이 찾아왔는지
      const before = P0.pats.length, after = P1.pats.length;
      if (after > before) { const pid = P1.pats[after - 1]; setTimeout(() => { patronPop(k, pid); }, 650); }
      else if (k === mySeat() && m.k === "buy") {
        // 귀빈이 두 장 앞까지 왔으면 살짝 알려 줌(처음 그렇게 된 순간만)
        const near = (p) => S.pats.filter((id) => { const b = E.bonus(p); return E.PAT[id].need.reduce((a, v, c) => a + Math.max(0, v - b[c]), 0) <= 2; }).length;
        if (near(P1) > near(P0)) setTimeout(() => { sound.play("near"); toast("귀빈이 곧 찾아올 것 같아요 · 카드 두 장 남음"); }, 900);
      }
      if (!prev.last && S.last && S.phase !== "end") setTimeout(() => { banner(`${esc(who(k))} ${S.target}점! 마지막 바퀴`, "is-warn"); sound.play("last"); }, 1000);
      if (t) toast(t);
      if (S.phase !== "end" && myTurn() && prev.turn !== S.turn && mode !== "table") setTimeout(() => sound.play("turn"), 500);
      botChat(k, m, prev);
    }
    // 컴퓨터의 한마디: 사람이 큰 카드를 사거나 귀빈을 모시면 가끔 · 자기가 귀빈을 모시면 가끔
    function botChat(k, m, prev) {
      const bots = S.players.map((p, i) => i).filter((i) => S.players[i].kind === "bot" && i !== k);
      const P = S.players[k], gotPat = P.pats.length > prev.players[k].pats.length;
      if (P.kind === "human" && bots.length && ((m.k === "buy" && E.CARDS[m.id].p >= 3) || gotPat) && Math.random() < 0.45) setTimeout(() => say(pickOne(bots), pickOne(BOT_SAY.nice)), 1400);
      else if (P.kind === "bot" && gotPat && Math.random() < 0.6) setTimeout(() => say(k, pickOne(BOT_SAY.self)), 2600);
    }

    /* ----- 날아가는 보석 · 카드 (그리기 전 자리 → 그린 뒤 자리) ----- */
    const rectOf = (sel) => { const el = box.querySelector(sel); return el ? el.getBoundingClientRect() : null; };
    function grab(mv, prev) {
      const m = mv.m || {}, g = { tok: {}, card: null, back: null, pts: {} };
      if (!$(".jw-play")) return null;
      [0, 1, 2, 3, 4, 5].forEach((c) => { g.tok[c] = rectOf(`.jw-tok[data-gem="${c}"]`); });
      if (m.id) { g.card = rectOf(`.jw-play [data-card="${m.id}"]`); g.cardHtml = cardHtml(m.id, { tag: "span" }); }
      if (m.k === "reserve" && m.tier && !m.id) g.back = rectOf(`.jw-back[data-deck="${m.tier}"]`);
      prev.players.forEach((p, k) => { g.pts[k] = E.points(p); });
      return g;
    }
    // 그 사람의 자리(나면 내 자리의 색 칸, 아니면 위쪽 이름표)
    function spot(k, c) {
      if (k === mySeat()) return box.querySelector(c == null ? ".jw-me__head" : `.jw-me .jw-hold.g${c}`) || box.querySelector(".jw-me");
      return box.querySelector(`.jw-opp[data-who="${k}"]`);
    }
    function animate(g, mv, prev) {
      const m = mv.m || {}, k = mv.by, L = $(".jw-fxl");
      if (!L || !S || k == null || k < 0 || !$(".jw-play")) return;
      const P0 = prev.players[k], P1 = S.players[k];
      const gemFly = (c, from, to, i, back) => { if (!from || !to) return; FX.fly(L, gemImg(c, "jw-fly__gem"), from, to.getBoundingClientRect ? to.getBoundingClientRect() : to, { w: 34, h: 34, s2: back ? 0.9 : 0.8, delay: i * 85, dur: 480, done: () => { if (to.getBoundingClientRect) FX.bump(to); } }); };
      const bankEl = (c) => box.querySelector(`.jw-tok[data-gem="${c}"]`);
      if (m.k === "take") m.g.forEach((c, i) => gemFly(c, g.tok[c], spot(k, c), i));
      if (m.k === "buy" && g.card) {
        const c = E.CARDS[m.id].c, to = spot(k, c), big = E.CARDS[m.id].p >= 3;
        if (to) FX.fly(L, g.cardHtml, g.card, to.getBoundingClientRect(), big ? { cls: "is-card is-hero", lift: 40, pop: 2.1, dur: 980, done: () => { FX.bump(to); FX.burst(L, to, GLOW[c], 16); } } : { cls: "is-card", lift: 50, pop: 1.12, dur: 560, done: () => { FX.bump(to); FX.burst(L, to, GLOW[c], 7); } });
        // 낸 보석은 은행으로
        let i = 0;
        [0, 1, 2, 3, 4, 5].forEach((cc) => { for (let n = Math.max(0, P0.gems[cc] - P1.gems[cc]); n > 0 && i < 8; n--, i++) { const from = spot(k, cc); if (from) gemFly(cc, from.getBoundingClientRect(), bankEl(cc), i + 2, true); } });
      }
      if (m.k === "reserve") {
        const from = g.card || g.back, to = k === mySeat() ? box.querySelector(".jw-me__res") : spot(k);
        if (from && to) FX.fly(L, g.card ? g.cardHtml : backHtml(m.tier, 0), from, to.getBoundingClientRect(), { cls: "is-card", lift: 40, dur: 540, s2: 0.5, done: () => FX.bump(to) });
        if (P1.gems[5] > P0.gems[5]) gemFly(5, g.tok[5], spot(k, 5), 3);
      }
      if (m.k === "discard") { let i = 0; [0, 1, 2, 3, 4, 5].forEach((c) => { for (let n = Math.max(0, P0.gems[c] - P1.gems[c]); n > 0; n--, i++) { const from = spot(k, c); if (from) gemFly(c, from.getBoundingClientRect(), bankEl(c), i, true); } }); }
      // 점수 · 공짜 표시
      const gain = E.points(P1) - (g.pts[k] || 0);
      const head = k === mySeat() ? box.querySelector(".jw-me__pt") : box.querySelector(`.jw-opp[data-who="${k}"] .jw-opp__pt`);
      if (gain > 0 && head) {
        FX.pop(L, head, `+${gain}`, { delay: 520, cls: gain >= 3 ? "is-big" : "" });
        if (k === mySeat()) { const small = head.querySelector("small"), keep = small ? small.outerHTML : ""; const num = document.createTextNode(String(g.pts[k] || 0)); head.textContent = ""; head.appendChild(num); if (keep) head.insertAdjacentHTML("beforeend", keep); setTimeout(() => FX.count(num, g.pts[k] || 0, E.points(P1), 600), 520); }
      }
      if (m.k === "buy" && !E.sum([0, 1, 2, 3, 4, 5].map((c) => Math.max(0, P0.gems[c] - P1.gems[c])))) { const to = spot(k, E.CARDS[m.id].c); if (to) FX.pop(L, to, "공짜!", { delay: 560, cls: "is-free" }); }
    }
    // 가운데 띠(내 차례 · 마지막 바퀴)
    function banner(html, cls) {
      const L = $(".jw-fxl"); if (!L) return;
      const el = document.createElement("div"); el.className = "jw-ban" + (cls ? " " + cls : ""); el.innerHTML = `<span>${html}</span>`;
      L.appendChild(el); setTimeout(() => el.classList.add("is-out"), 1300); setTimeout(() => el.remove(), 1800);
    }
    // 말풍선(감정 표현 · 컴퓨터의 한마디)
    function say(k, text) {
      const L = $(".jw-fxl"); if (!L || !text) return;
      const me = k === mySeat(), tgt = me ? box.querySelector(".jw-me__head .jw-face") : box.querySelector(`.jw-opp[data-who="${k}"]`);
      if (!tgt) return;
      FX.bubble(L, tgt, text, !me); sound.play("emote");
    }
    function openEmo() {
      dlg(`<div class="jw-emo"><p class="jw-sub">한마디 하기</p><div class="jw-emo__grid">${FX.EMOTES.map((t, i) => `<button type="button" class="jw-emo__b" data-say="${i}">${esc(t)}</button>`).join("")}</div></div>`, "is-emo");
    }
    function flash(id) { requestAnimationFrame(() => { const el = box.querySelector(`.jw-me [data-card="${id}"]`); if (el) el.classList.add("is-new"); }); }
    function patronPop(k, pid) {
      const p = E.PAT[pid];
      const el = document.createElement("div"); el.className = "jw-visit";
      el.innerHTML = `<span class="jw-rays" aria-hidden="true"></span><div class="jw-visit__in">${patHtml(pid, { cls: "is-big" })}<p class="jw-visit__nm"><b>${esc(p.name)}</b></p><p class="jw-sub">${esc(jo(who(k), "을", "를"))} 찾아왔어요 · +3점</p></div>`;
      box.appendChild(el); sound.play("patron");
      setTimeout(() => el.classList.add("is-out"), 1900); setTimeout(() => el.remove(), 2400);
    }

    /* ===== 창 ===== */
    function dlg(html, cls) {
      const d = $(".jw-dlg"); if (!d) return null;
      d.className = "jw-dlg" + (cls ? " " + cls : ""); d.innerHTML = html;
      if (!d.open) d.showModal();
      return d;
    }
    function closeDlg() { const d = $(".jw-dlg"); if (d && d.open) d.close(); }
    function openCard(id) {
      const i = mySeat(), p = S.players[i], c = E.CARDS[id];
      const isRes = p && p.res.indexOf(id) >= 0;
      const pay = p ? E.price(p, id) : null, lack = p ? E.lack(p, id) : [0, 0, 0, 0, 0], b = p ? E.bonus(p) : [0, 0, 0, 0, 0];
      const can = myTurn() && S.phase === "play";
      const costRows = c.cost.map((v, k) => v ? `<li class="g${k}">${gemImg(k)}<span>${NAMES[k]} ${v}</span><span class="jw-dim">${b[k] ? `카드 −${Math.min(v, b[k])}` : ""}</span><b>${Math.max(0, v - b[k])}</b>${lack[k] ? `<em>${lack[k]} 모자람</em>` : ""}</li>` : "").join("");
      const goldNeed = lack.reduce((s, v) => s + v, 0);
      const payLine = pay ? `<p class="jw-pay">낼 보석 ${pay.map((v, k) => v ? `<span>${gemImg(k, "jw-ti")}${v}</span>` : "").join("") || "없음 · 공짜!"}</p>` : `<p class="jw-pay is-no">${goldNeed - (p ? p.gems[5] : 0)}개 더 있으면 살 수 있어요</p>`;
      const canRes = can && !isRes && p.res.length < E.RES;
      dlg(`<div class="jw-zoom">${cardHtml(id, { tag: "span", cls: "is-big" })}
        <div class="jw-zoom__side"><h3>${NAMES[c.c]} 카드 <small>${c.t}단계</small></h3>
          <p class="jw-sub">사면 ${NAMES[c.c]} 할인 1 · ${c.p ? `${c.p}점` : "점수 없음"}</p>
          <ul class="jw-costs">${costRows}</ul>${payLine}
          <div class="jw-zoom__btns">
            ${can ? `<button type="button" class="jw-go" data-buy="${id}"${pay ? "" : " disabled"}>사기</button>` : ""}
            ${canRes ? `<button type="button" class="jw-go is-ghost" data-reserve="${id}">찜하기${S.bank[5] ? " · 황금 +1" : ""}</button>` : ""}
            <button type="button" class="jw-link" data-close>닫기</button></div>
          ${can && !canRes && !isRes ? `<p class="jw-sub">찜은 3장까지예요</p>` : ""}</div></div>`, "is-card");
    }
    function openDeck(t) {
      const p = S.players[mySeat()];
      if (!myTurn() || S.phase !== "play") { toast(`${t}단계 카드 ${S.decks[t - 1].length}장 남았어요`); return; }
      const ok = p.res.length < E.RES && S.decks[t - 1].length;
      dlg(`<div class="jw-ask">${backHtml(t, S.decks[t - 1].length, { cls: " is-big" })}<div><h3>${t}단계 더미에서 몰래 찜</h3><p class="jw-sub">어떤 카드인지는 나만 봐요${S.bank[5] ? " · 황금 +1" : ""}</p>
        <div class="jw-zoom__btns"><button type="button" class="jw-go" data-blind="${t}"${ok ? "" : " disabled"}>찜하기</button><button type="button" class="jw-link" data-close>닫기</button></div>${p.res.length >= E.RES ? '<p class="jw-sub">찜은 3장까지예요</p>' : ""}</div></div>`);
    }
    function openWho(k) {
      const p = S.players[k];
      const cards = p.cards.slice().sort((a, b) => E.CARDS[a].c - E.CARDS[b].c || E.CARDS[b].p - E.CARDS[a].p);
      const res = p.res.map((id) => (E.seen(S, mySeat(), id) || mode === "table" && k === mySeat() ? cardHtml(id, { tag: "span", cls: "is-mini" }) : hiddenHtml(id))).join("");
      dlg(`<div class="jw-who"><header>${face(p, "jw-face")}<h3>${esc(who(k))}</h3><b class="jw-me__pt">${E.points(p)}<small>점</small></b></header>
        <div class="jw-me__hold">${bonusRow(p)}</div>
        ${p.pats.length ? `<div class="jw-who__pats">${p.pats.map((id) => patHtml(id)).join("")}</div>` : ""}
        ${res ? `<p class="jw-sub">찜한 카드</p><div class="jw-who__res">${res}</div>` : ""}
        ${cards.length ? `<p class="jw-sub">산 카드 ${cards.length}장</p><div class="jw-who__cards">${cards.map((id) => cardHtml(id, { tag: "span", cls: "is-mini" })).join("")}</div>` : ""}
        <div class="jw-zoom__btns"><button type="button" class="jw-link" data-close>닫기</button></div></div>`, "is-who");
    }
    let drop = null;
    function openDiscard() {
      const p = S.players[mySeat()]; drop = drop || [0, 0, 0, 0, 0, 0];
      const over = E.sum(p.gems) - E.HAND, left = over - E.sum(drop);
      dlg(`<div class="jw-disc"><h3>보석이 ${E.sum(p.gems)}개예요</h3><p class="jw-sub">${left > 0 ? `${left}개를 더 골라 돌려주세요` : "이대로 돌려줄까요?"}</p>
        <div class="jw-disc__row">${[0, 1, 2, 3, 4, 5].filter((c) => p.gems[c]).map((c) => `<span class="jw-disc__g">${gemImg(c)}<b>${p.gems[c] - drop[c]}</b>
          <span><button type="button" class="jw-x is-sm" data-dm="${c}" aria-label="${NAMES[c]} 하나 덜"${drop[c] ? "" : " disabled"}>−</button><button type="button" class="jw-x is-sm" data-dp="${c}" aria-label="${NAMES[c]} 하나 돌려주기"${left > 0 && drop[c] < p.gems[c] ? "" : " disabled"}>＋</button></span>
          <small>${drop[c] ? `${drop[c]}개 돌려줌` : ""}</small></span>`).join("")}</div>
        <div class="jw-zoom__btns"><button type="button" class="jw-go" data-dropgo${left === 0 ? "" : " disabled"}>돌려주기</button></div></div>`, "is-fixed");
    }
    function openPatron() {
      const p = S.players[mySeat()];
      dlg(`<div class="jw-disc"><h3>귀빈이 둘 이상 찾아왔어요</h3><p class="jw-sub">한 분만 모실 수 있어요</p>
        <div class="jw-disc__row">${E.visiting(S, p).map((id) => `<span class="jw-disc__g">${patHtml(id, { btn: true, cls: "is-pickme" })}<small>${esc(E.PAT[id].name)}</small></span>`).join("")}</div></div>`, "is-fixed");
    }
    function openMenu() {
      const quitTxt = mode === "online" ? "판 끝내기(두 사람 모두)" : "판 끝내기";
      dlg(`<div class="jw-menu"><h3>주얼 컬렉터</h3>
        <button type="button" class="jw-go is-ghost" data-go="rules">규칙 보기</button>
        <span class="jw-menu__two"><button type="button" class="jw-go is-ghost" data-snd>${sound.on ? "효과음 끄기" : "효과음 켜기"}</button>${BGM() ? `<button type="button" class="jw-go is-ghost" data-music>배경음악</button>` : ""}</span>
        <button type="button" class="jw-go is-ghost" data-hist>전적</button>
        ${S && S.phase !== "end" ? `<button type="button" class="jw-go is-ghost is-warn" data-quit>${quitTxt}</button>` : ""}
        <button type="button" class="jw-go is-ghost" data-go="home">처음 화면</button>
        <a class="jw-link" href="#/playroom">놀이 공간으로</a>
        <button type="button" class="jw-link" data-close>닫기</button></div>`);
    }
    function openEnd() {
      const ranks = S.players.map((p, k) => ({ k, p, pt: E.points(p), n: p.cards.length })).sort((a, b) => b.pt - a.pt || a.n - b.n);
      const winTxt = S.quit != null ? "판을 중간에 끝냈어요" : S.winners.length > 1 ? "공동 우승!" : `${esc(who(S.winners[0]))} 우승!`;
      const iWon = S.winners.indexOf(mySeat()) >= 0;
      sound.play(S.quit != null ? "tap" : iWon || mode === "table" ? "win" : "lose");
      // 두 사람 전적(온라인 · 이번 판 포함) · 이 판의 장면
      let vs = "";
      if (mode === "online") { const w = [0, 0]; H.forEach((h) => { if (h.quit) return; h.w.forEach((x) => { const p = h.p[x]; if (p && p.kind === "human" && (p.who === 0 || p.who === 1)) w[p.who]++; }); }); vs = `<p class="jw-end__vs"><span>${esc(people[0])}</span><b>${w[0]}</b><i>:</i><b>${w[1]}</b><span>${esc(people[1])}</span></p>`; }
      const best = S.players.map((p, k) => ({ k, id: p.cards.slice().sort((a, b) => E.CARDS[b].p - E.CARDS[a].p)[0] })).filter((x) => x.id && E.CARDS[x.id].p).sort((a, b) => E.CARDS[b.id].p - E.CARDS[a.id].p)[0];
      const patTop = S.players.map((p, k) => ({ k, n: p.pats.length })).sort((a, b) => b.n - a.n)[0];
      const scenes = [best ? `가장 큰 카드 <b>${esc(who(best.k))}</b> ${gemImg(E.CARDS[best.id].c, "jw-ti")}${E.CARDS[best.id].p}점` : "", patTop && patTop.n ? `귀빈을 가장 많이 <b>${esc(who(patTop.k))}</b> ${patTop.n}분` : ""].filter(Boolean);
      dlg(`<div class="jw-end${iWon ? " is-win" : ""}">${iWon && S.quit == null ? '<span class="jw-end__rays" aria-hidden="true"></span>' : ""}<div class="jw-end__crest${S.quit != null ? " is-quiet" : ""}">${S.quit == null ? `<img src="${LUX}crest.webp" width="800" height="584" alt="">` : ""}<h3>${winTxt}</h3></div>${vs}
        <ol class="jw-end__list">${ranks.map((r, n) => `<li class="${S.winners.indexOf(r.k) >= 0 ? "is-win" : ""}"><span class="jw-end__no">${n + 1}</span>${face(r.p, "jw-face")}<span class="jw-end__nm">${esc(who(r.k))}</span>
          <span class="jw-end__bar">${[0, 1, 2, 3, 4].map((c) => `<i class="g${c}">${E.bonus(r.p)[c]}</i>`).join("")}</span><span class="jw-sub">카드 ${r.n} · 귀빈 ${r.p.pats.length}</span><b><span data-cnt="${r.pt}">0</span><small>점</small></b></li>`).join("")}</ol>
        ${scenes.length ? `<p class="jw-end__scene">${scenes.join("<i>·</i>")}</p>` : ""}
        <p class="jw-sub">${S.n > 1 ? `${Math.ceil(S.n / S.players.length)}바퀴` : ""}${S.quit == null && S.winners.length === 1 && ranks[1] && ranks[1].pt === ranks[0].pt ? " · 점수가 같아 산 카드가 적은 쪽이 이겼어요" : ""}</p>
        <div class="jw-zoom__btns"><button type="button" class="jw-go" data-again>한 판 더</button><button type="button" class="jw-link" data-close>판 보기</button><button type="button" class="jw-link" data-go="home">처음으로</button></div></div>`, "is-end");
      const d = $(".jw-dlg");
      if (d) d.querySelectorAll("[data-cnt]").forEach((el, n) => setTimeout(() => FX.count(el, 0, Number(el.dataset.cnt), 800), 250 + n * 120));
      if (iWon && S.quit == null) confetti();
      const bot = S.players.findIndex((p) => p.kind === "bot");
      if (bot >= 0 && S.quit == null && Math.random() < 0.5) setTimeout(() => say(bot, pickOne(BOT_SAY.end)), 1600);
    }
    // 이긴 사람 화면에 보석이 쏟아짐(움직임 줄이기면 없음)
    function confetti() {
      const L = $(".jw-fxl"); if (!L || FX.calm()) return;
      const W = L.clientWidth, Hh = L.clientHeight;
      for (let i = 0; i < 26; i++) {
        const el = document.createElement("div"); el.className = "jw-conf"; el.innerHTML = gemImg(i % 6, "jw-fly__gem");
        el.style.left = Math.random() * W + "px"; el.style.top = "-40px"; L.appendChild(el);
        const a = el.animate([{ transform: `translateY(0) rotate(0deg)`, opacity: 1 }, { transform: `translate(${(Math.random() - 0.5) * 120}px, ${Hh + 80}px) rotate(${(Math.random() - 0.5) * 720}deg)`, opacity: 0.9 }],
          { duration: 1600 + Math.random() * 1200, delay: Math.random() * 700, easing: "cubic-bezier(.3,.1,.6,1)", fill: "both" });
        a.onfinish = () => el.remove();
      }
    }
    function openHist() {
      const mineK = (h) => h.p.findIndex((x) => mode === "online" ? x.kind === "human" && x.who === me : x.kind === "human");
      const rows = H.slice().reverse().slice(0, 12).map((h) => {
        const names = h.p.map((x, k) => `<span class="${h.w.indexOf(k) >= 0 ? "is-win" : ""}">${esc(x.kind === "bot" ? BOT.LEVELS[x.level].name : x.name)} ${x.pt}</span>`).join(" · ");
        const d = new Date(h.at || 0);
        return `<li><small>${d.getMonth() + 1}/${d.getDate()}</small><span>${names}</span>${h.quit ? '<em class="jw-sub">중단</em>' : ""}</li>`;
      }).join("");
      let wins = [0, 0];
      if (mode === "online") H.forEach((h) => { if (h.quit) return; h.w.forEach((k) => { const x = h.p[k]; if (x && x.kind === "human" && (x.who === 0 || x.who === 1)) wins[x.who]++; }); });
      dlg(`<div class="jw-menu jw-hist"><h3>전적</h3>${mode === "online" ? `<p class="jw-hist__vs"><span>${esc(people[0])} <b>${wins[0]}</b></span><span>${esc(people[1])} <b>${wins[1]}</b></span></p>` : ""}
        ${rows ? `<ul>${rows}</ul>` : '<p class="jw-sub">아직 끝난 판이 없어요</p>'}<button type="button" class="jw-link" data-close>닫기</button></div>`);
      void mineK;
    }
    // 배경음악: 캐피탈 딜과 같은 곡 목록(고른 곡 · 켜고 끔이 두 게임에 같이 적용)
    function openMusic() {
      const B = BGM(); if (!B) return;
      const list = B.tracks().map((t) => `<button type="button" class="jw-tune${B.on() && B.track() === t.id ? " is-on" : ""}" data-tune="${esc(t.id)}"><b>${esc(t.name)}</b><small>${esc(t.by || "")}</small></button>`).join("");
      dlg(`<div class="jw-menu jw-music"><h3>배경음악</h3>
        <button type="button" class="jw-go${B.on() ? " is-ghost is-warn" : ""}" data-bgm>${B.on() ? "음악 끄기" : "음악 켜기"}</button>
        <div class="jw-music__list">${list}</div><button type="button" class="jw-link" data-close>닫기</button></div>`);
    }
    function openRules() {
      const g = (c) => gemImg(c, "jw-ti");
      const html = `<div class="jw-rules"><h3>주얼 컬렉터 규칙</h3><div class="jw-rules__pages"><section>
        <p><b>목표</b> 먼저 <b>${S ? S.target : 15}점</b>. 누군가 닿으면 그 바퀴를 끝까지 하고, 점수가 같으면 산 카드가 적은 사람이 이겨요.</p>
        <p><b>내 차례에는 하나만</b></p>
        <ol><li>서로 다른 색 보석 <b>3개</b> 가져오기 ${g(0)}${g(1)}${g(3)}</li>
          <li>같은 색 <b>2개</b> 가져오기 — 그 색이 4개 이상 남았을 때 ${g(2)}${g(2)}</li>
          <li>카드 <b>찜하기</b> — 내 앞에 두고 나중에 사요. 황금 ${g(5)} 1개를 받아요(아무 색 대신). 3장까지, 더미에서 몰래 찜해도 돼요</li>
          <li>카드 <b>사기</b> — 판 위나 찜한 카드</li></ol></section><section>
        <p><b>할인</b> 산 카드의 보석 그림만큼 다음 카드가 영원히 1씩 싸져요. 카드를 모을수록 공짜로 사는 카드가 늘어요.</p>
        <p><b>귀빈</b> 위쪽 귀빈이 원하는 색 카드를 모으면 차례 끝에 저절로 찾아와요(+3점, 한 차례 한 분).</p>
        <p><b>보석은 10개까지</b> 넘으면 골라서 돌려줘요.</p>
        <p class="jw-sub">컴퓨터 — 토끼(쉬움) · 너구리(보통) · 부엉이(어려움, 남이 사려는 큰 카드를 가로채기도 해요)</p></section></div>
        <div class="jw-rules__foot"><span class="jw-rules__dots" aria-hidden="true"><i class="is-on"></i><i></i></span><button type="button" class="jw-go" data-close>알겠어요</button></div></div>`;
      if (view === "play" && $(".jw-dlg")) dlg(html, "is-rules");
      else { box.insertAdjacentHTML("beforeend", `<dialog class="jw-dlg is-rules is-free">${html}</dialog>`); const d = box.querySelector(".is-free"); d.showModal(); d.addEventListener("close", () => d.remove()); }
      // 휴대폰: 규칙을 두 쪽으로 나눠 옆으로 한 쪽씩 넘김(jewel.css). 마지막 쪽 전에는 단추가 「다음」
      const pages = box.querySelector("dialog[open] .jw-rules__pages"); if (!pages) return;
      const btn = pages.parentElement.querySelector(".jw-go"), dots = [...pages.parentElement.querySelectorAll(".jw-rules__dots i")];
      const sync = () => {
        const k = Math.round(pages.scrollLeft / (pages.clientWidth || 1)), more = pages.scrollWidth > pages.clientWidth + 2 && k < dots.length - 1;
        dots.forEach((x, n) => x.classList.toggle("is-on", n === k));
        btn.textContent = more ? "다음" : "알겠어요"; btn.toggleAttribute("data-next", more); btn.toggleAttribute("data-close", !more);
      };
      pages.addEventListener("scroll", sync, { passive: true });
      const ro = new ResizeObserver(sync); ro.observe(pages); sync();
    }

    /* ===== 누르기 ===== */
    async function act(m, after) {
      const i = mySeat();
      try { closeDlg(); sel = []; drop = null; await net.send(i, Object.assign(m, { n: S.n })); if (after) after(); }
      catch (e) { toast(esc(e.message || "다시 해 주세요."), true); draw(); }
    }
    function newGame(kind, seats, target) {
      const seed = (Math.random() * 4294967295) >>> 0;
      const s = E.create(seats, { seed, target, mode: kind, now: Date.now(), id: "j" + Date.now().toString(36) });
      // 첫 사람은 무작위(한 기기 · 온라인 모두 같은 방식) — 자리를 돌려서 맞춤
      enter(kind === "online" ? "online" : "table", s);
    }
    function click(e) {
      const t = e.target.closest("button, a, [data-card], [data-pat]"); if (!t || !box.contains(t)) return;
      const d = t.dataset;
      if (d.go === "home") { closeDlg(); home(); return; }
      if (d.go === "rules") { openRules(); return; }
      if (d.go === "online") { if (me == null) { mode = "online"; pickMe(); return; } enter("online"); return; }
      if (d.go === "table") { const saved = JJ.jewelSync.localSaved(); if (saved && saved.phase !== "end") { enter("table"); return; } openSetup("table"); return; }
      if (d.go === "solo") { openSetup("solo"); return; }
      if (d.me != null) { me = Number(d.me); localStorage.setItem("jj.game.seat", String(me)); enter("online"); return; }
      if (d.new === "online") { openSetup("online"); return; }
      if (d.next != null) { const pg = t.closest(".jw-rules").querySelector(".jw-rules__pages"); pg.scrollBy({ left: pg.clientWidth, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); return; }
      if (d.close != null) { closeDlg(); const fr = t.closest(".is-free"); if (fr) fr.close(); return; }
      if (d.reveal != null) { curtain = null; lastSeen = S.turn; draw(); return; }
      // 판 고르기
      if (view === "setup") {
        if (d.seat != null) { const p = setup.seats[d.seat]; if (d.kind === "human") { p.kind = "human"; p.name = p.name || ""; } else { p.kind = "bot"; p.level = Number(d.kind); } drawSetup(); return; }
        if (d.target) { setup.target = Number(d.target); drawSetup(); return; }
        if (d.drop != null) { setup.seats.splice(Number(d.drop), 1); drawSetup(); return; }
        if (d.addseat != null) {
          const used = setup.seats.filter((x) => x.kind === "bot").map((x) => x.level);
          setup.seats.push(setup.kind === "table" ? { kind: "human", name: "" } : { kind: "bot", level: [2, 3, 1].find((l) => used.indexOf(l) < 0) || 2 });
          drawSetup(); return;
        }
        if (d.begin != null) {
          const seen = {};
          const seats = setup.seats.map((p, k) => {
            if (p.kind !== "bot") return { kind: "human", who: p.who, name: (p.name || "").trim() || `${k + 1}번` };
            const nm = BOT.LEVELS[p.level].name; seen[nm] = (seen[nm] || 0) + 1;
            return { kind: "bot", level: p.level, name: seen[nm] > 1 ? nm + " " + seen[nm] : nm };
          });
          // 자리 순서 섞기(누가 먼저 할지)
          const order = seats.map((x, k) => ({ x, r: Math.random() })).sort((a, b) => a.r - b.r).map((o) => o.x);
          newGame(setup.kind === "online" ? "online" : "table", order, setup.target); mode = setup.kind === "online" ? "online" : "table"; return;
        }
        return;
      }
      if (!S) return;
      if (d.menu != null) { openMenu(); return; }
      if (d.snd != null) { FX.toggle(); openMenu(); return; }
      if (d.music != null) { openMusic(); return; }
      if (d.bgm != null) { const B = BGM(); if (B) { B.toggle(); B.want(true); } openMusic(); return; }
      if (d.tune) { const B = BGM(); if (B) { B.pick(d.tune); B.want(true); } openMusic(); return; }
      if (d.emo != null) { openEmo(); return; }
      if (d.say != null) { closeDlg(); const k = mySeat(); say(k, FX.EMOTES[d.say]); if (net && net.emote) net.emote(k, Number(d.say)); return; }
      if (d.hist != null) { openHist(); return; }
      if (d.quit != null) { if (t.dataset.armed) act({ k: "quit" }); else { t.dataset.armed = "1"; t.textContent = "한 번 더 누르면 끝내요"; } return; }
      if (d.again != null) {
        closeDlg();
        const seats = S.players.map((p) => ({ kind: p.kind, who: p.who, level: p.level, name: p.name }));
        const order = seats.slice(1).concat(seats.slice(0, 1)); // 다음 판은 다음 사람부터
        newGame(mode === "online" ? "online" : "table", order, S.target); return;
      }
      if (d.who != null) { openWho(Number(d.who)); return; }
      if (d.gem != null) {
        const c = Number(d.gem);
        if (!myTurn() || S.phase !== "play") { toast(`${NAMES[c]} ${S.bank[c]}개 남았어요`); return; }
        if (c === 5) { toast("황금은 카드를 찜할 때 받아요"); return; }
        if (!S.bank[c]) { toast(`${NAMES[c]}이 다 떨어졌어요`, true); return; }
        const has = sel.filter((x) => x === c).length;
        if (has === 2) sel = sel.filter((x) => x !== c);
        else if (has === 1 && sel.length === 1) sel = S.bank[c] >= 4 ? [c, c] : (toast("같은 색 두 개는 4개 이상 남았을 때만", true), sel);
        else if (has === 1) sel = sel.filter((x) => x !== c);
        else if (sel.length === 2 && sel[0] === sel[1]) sel = [sel[0], c];
        else if (sel.length < 3) sel = sel.concat(c);
        else { toast("세 개까지 골라요", true); }
        sound.play(sel.filter((x) => x === c).length > has ? "sel" : "unsel", { n: sel.length }); redrawAct(); return;
      }
      if (d.take != null) { act({ k: "take", g: sel.slice() }); return; }
      if (d.clear != null) { sel = []; redrawAct(); return; }
      if (d.buy) { act({ k: "buy", id: d.buy }); return; }
      if (d.reserve) { act({ k: "reserve", id: d.reserve }); return; }
      if (d.blind) { act({ k: "reserve", tier: Number(d.blind) }); return; }
      if (d.deck) { openDeck(Number(d.deck)); return; }
      if (d.dm != null) { drop[d.dm]--; openDiscard(); return; }
      if (d.dp != null) { drop[d.dp]++; openDiscard(); return; }
      if (d.dropgo != null) { const g = drop.slice(); act({ k: "discard", g }); return; }
      if (d.pat) {
        if (myTurn() && S.phase === "patron" && t.classList.contains("is-pickme")) { act({ k: "patron", id: d.pat }); return; }
        const p = E.PAT[d.pat], b = E.bonus(S.players[mySeat()] || S.players[0]);
        toast(`<b>${esc(p.name)}</b> · ${p.need.map((v, k) => v ? `${gemImg(k, "jw-ti")}${Math.min(b[k], v)}/${v}` : "").join(" ")} 카드를 모으면 +3점`); return;
      }
      if (d.card) { sound.play("open"); openCard(d.card); return; }
    }
    function redrawAct() {
      const a = $(".jw-act"); if (a) a.innerHTML = actHtml();
      box.querySelectorAll(".jw-tok").forEach((el) => { const c = Number(el.dataset.gem), n = sel.filter((x) => x === c).length; el.classList.toggle("is-pick", n > 0); let i = el.querySelector(".jw-tok__p"); if (n && !i) { i = document.createElement("i"); i.className = "jw-tok__p"; el.appendChild(i); } if (i) { if (n) i.textContent = n; else i.remove(); } });
    }
    function input(e) { const t = e.target; if (view === "setup" && t.dataset.name != null) setup.seats[t.dataset.name].name = t.value; }
    function cancel(e) { if (e.target.classList && e.target.classList.contains("jw-dlg") && S && myTurn() && (S.phase === "discard" || S.phase === "patron")) e.preventDefault(); }

    box.addEventListener("click", click); box.addEventListener("input", input); box.addEventListener("cancel", cancel, true);
    let rz = 0; const onResize = () => { cancelAnimationFrame(rz); rz = requestAnimationFrame(fit); };
    window.addEventListener("resize", onResize);
    const q = new URLSearchParams(location.search);
    if (JJ.jewelSync.local && q.get("jw") === "demo") { mode = "table"; demo(); } else home();

    // 미리보기용: 몇 수 진행된 판(캡처 · 확인용, ?preview&jw=demo)
    function demo() {
      const n = Number(q.get("jn") || 2);
      const seats = [{ kind: "human", who: 0, name: people[0] }, { kind: "human", who: 1, name: people[1] }, { kind: "bot", level: 3, name: "부엉이" }, { kind: "bot", level: 1, name: "토끼" }].slice(0, n);
      let s = E.create(seats, { seed: Number(q.get("seed") || 11), now: Date.now() });
      const steps = Number(q.get("steps") || 18);
      for (let k = 0; k < steps && s.phase !== "end"; k++) s = E.apply(s, s.turn, BOT.choose(Object.assign({}, s, { players: s.players.map((p) => Object.assign({}, p, { level: 3 })) }), s.turn));
      while (s.turn !== 0 && s.phase !== "end") s = E.apply(s, s.turn, BOT.choose(s, s.turn));
      s.players.forEach((p) => { if (p.kind === "human") p.level = 2; });
      try { localStorage.setItem("jj.jewel.local", JSON.stringify({ rev: 1, s: JSON.stringify(s), by: -1, m: "null", at: Date.now(), hist: "[]" })); } catch (e) {}
      lastSeen = 0; enter("table");
    }

    return () => {
      dead = true; closeNet();
      box.removeEventListener("click", click); box.removeEventListener("input", input); box.removeEventListener("cancel", cancel, true);
      window.removeEventListener("resize", onResize);
      if (JJ.cloud.keepAlive) JJ.cloud.keepAlive(false); { const B = BGM(); if (B) B.want(false); }
      document.documentElement.classList.remove("is-jewel"); document.documentElement.style.removeProperty("--jj-edge");
    };
  }
  return { title: "주얼 컬렉터", nav: "playroom", render: () => '<div class="jw"></div>', mount };
})();
