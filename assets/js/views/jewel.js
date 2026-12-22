/**
 * PLAY › 주얼 컬렉터 (#jewel) — 보석을 모아 카드를 사고, 산 카드가 다음 구매를 싸게 해 주는 2~4명 카드 게임
 * (사용자 요청 2026-12-22 「스플렌더 게임 규칙을 기반으로 게임성 있게 모두 바꿔 · 조안이랑 재밌게 · 3~4명까지」)
 * ---------------------------------------------------------
 * 규칙 jewel-engine.js · 컴퓨터 jewel-bot.js · 저장/잇기 jewel-sync.js. 이 파일은 그리기와 누르기만.
 * 화면 전체를 덮는 층(.jw — 농장과 같은 방식). 모양은 jewel.css
 * 하는 방법: ① 둘이서 각자 휴대폰(준호 · 조안 + 컴퓨터 0~2) ② 한 기기로 함께(2~4명 · 사람/컴퓨터 섞어서) ③ 혼자 연습(컴퓨터 1~3)
 */
window.JJ = window.JJ || {};
JJ.views = JJ.views || {};
JJ.views.jewel = (function () {
  const E = JJ.jewelEngine, BOT = JJ.jewelBot, V = "?v=20261222-jewel2";
  const esc = (v) => JJ.esc(String(v == null ? "" : v));
  const IMG = "assets/jewel/img/";
  const gemImg = (c, cls) => `<img class="${cls || "jw-gi"}" src="${IMG}gem-${c}.webp${V}" alt="" draggable="false">`;
  const NAMES = E.COLORS;
  const FACES = { rabbit: "assets/img/capital/faces/rabbit.webp", raccoon: "assets/img/capital/faces/raccoon.webp", owl: "assets/img/capital/faces/owl.webp" };
  const store = { get(k) { try { return localStorage.getItem("jj.jewel." + k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem("jj.jewel." + k, v); } catch (e) {} } };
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

  /* ---------- 소리(캐피탈 딜의 실제 녹음을 같이 씀) ---------- */
  const SFX = { take: "chips-2", pair: "chips-3", buy: "place-2", reserve: "paper", patron: "jingle-set", turn: "bell", win: "jingle-win", lose: "jingle-lose", start: "jingle-start", tap: "tick", no: "error", gold: "ching", discard: "coins-out", last: "jingle-warn" };
  const sound = {
    on: store.get("sound") !== "0", cache: {},
    play(k) {
      if (!this.on || !SFX[k]) return;
      try { let a = this.cache[k]; if (!a) { a = this.cache[k] = new Audio(`assets/audio/capital/sfx/${SFX[k]}.mp3`); a.preload = "auto"; } a.currentTime = 0; a.volume = k === "tap" ? 0.35 : 0.7; a.play().catch(() => {}); } catch (e) {}
    },
  };

  /* ---------- 카드 · 귀빈 그림 ---------- */
  function cardHtml(id, o) {
    o = o || {};
    if (!id) return `<span class="jw-card is-empty" aria-hidden="true"></span>`;
    const c = E.CARDS[id];
    const cost = c.cost.map((v, k) => (v ? `<i class="jw-cost g${k}"><b>${v}</b></i>` : "")).join("");
    const tag = o.tag || "button";
    return `<${tag} ${tag === "button" ? 'type="button"' : ""} class="jw-card t${c.t} g${c.c}${o.cls ? " " + o.cls : ""}" data-card="${id}" aria-label="${NAMES[c.c]} 카드 ${c.p}점">
      <span class="jw-card__art" style="background-image:url(${IMG}art-${c.t}-${c.c}.webp${V})"></span>
      <span class="jw-card__top"><b class="jw-card__pt">${c.p || ""}</b>${gemImg(c.c, "jw-card__gem")}</span>
      <span class="jw-card__cost">${cost}</span></${tag}>`;
  }
  const backHtml = (t, n, o) => `<button type="button" class="jw-back t${t}${(o && o.cls) || ""}" data-deck="${t}" aria-label="${t}단계 카드 더미 ${n}장"${n ? "" : " disabled"}><span class="jw-back__in"><b>${"Ⅰ Ⅱ Ⅲ".split(" ")[t - 1]}</b><small>${n}</small></span></button>`;
  const hiddenHtml = (id) => `<span class="jw-back t${E.CARDS[id].t} is-mini" aria-label="몰래 찜한 카드"><span class="jw-back__in"><b>${"Ⅰ Ⅱ Ⅲ".split(" ")[E.CARDS[id].t - 1]}</b></span></span>`;
  function patHtml(id, o) {
    const p = E.PAT[id];
    const need = p.need.map((v, k) => (v ? `<i class="jw-need g${k}"><b>${v}</b></i>` : "")).join("");
    return `<${o && o.btn ? 'button type="button"' : "span"} class="jw-pat${o && o.cls ? " " + o.cls : ""}" data-pat="${id}" aria-label="${esc(p.name)} 3점">
      <span class="jw-pat__face" style="background-image:url(${IMG}art-2-${p.face}.webp${V})"></span>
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
    document.documentElement.style.setProperty("--jj-edge", "#1E3457"); // 아이폰 맨 위 막대를 판 색으로
    if (JJ.cloud.keepAlive) JJ.cloud.keepAlive(true);

    /* ===== 첫 화면 ===== */
    function home() {
      view = "home"; closeNet();
      const saved = JJ.jewelSync.localSaved();
      const arts = [0, 1, 2, 3, 4].map((c) => `<span style="background-image:url(${IMG}art-3-${c}.webp${V})"></span>`).join("");
      box.innerHTML = `<div class="jw-home">
        <a class="jw-x jw-home__back" href="#/playroom" aria-label="놀이 공간으로"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></a>
        <div class="jw-home__hero"><div class="jw-home__arts" aria-hidden="true">${arts}</div>
          <p class="jw-home__k">MÉMOIRE · JEWEL COLLECTOR</p><h1 class="jw-home__t">주얼 컬렉터</h1>
          <div class="jw-home__gems" aria-hidden="true">${[0, 1, 2, 3, 4, 5].map((c) => gemImg(c)).join("")}</div></div>
        <div class="jw-home__modes">
          <button type="button" class="jw-mode is-main" data-go="online"><b>둘이서 · 각자 휴대폰</b><span>${esc(people.join(" · "))}${me == null ? "" : ""} · 컴퓨터를 더해 3~4명도</span></button>
          <button type="button" class="jw-mode" data-go="table"><b>한 기기로 함께</b><span>가족 · 친구 2~4명이 돌려 가며${saved && saved.phase !== "end" ? " · 이어 하기" : ""}</span></button>
          <button type="button" class="jw-mode" data-go="solo"><b>혼자 연습</b><span>토끼 · 너구리 · 부엉이와 한 판</span></button>
        </div>
        <div class="jw-home__foot"><button type="button" class="jw-link" data-go="rules">규칙 보기</button>${H.length ? "" : ""}</div>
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
      let firstState = true;
      net = JJ.jewelSync.open({
        mode: m === "online" ? "online" : "local", who: me == null ? 0 : me,
        onState(s, mv, hist) {
          H = hist || [];
          if (firstState && fresh) { firstState = false; net.start(fresh).catch(err); return; }
          firstState = false;
          const prev = S; S = s;
          if (!S) { if (m === "online") emptyOnline(); else home(); return; }
          if (mv && prev) show(mv, prev);
          draw();
        },
        onOnline(v) { online = v; const d = $(".jw-on"); if (d) d.classList.toggle("is-on", v); },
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
        return `<button type="button" class="jw-tok g${c}${picked ? " is-pick" : ""}${n ? "" : " is-out"}" data-gem="${c}" aria-label="${NAMES[c]} ${n}개"${c === 5 ? " data-goldtip" : ""}>
          ${gemImg(c)}<b class="jw-tok__n">${n}</b>${picked ? `<i class="jw-tok__p">${picked}</i>` : ""}</button>`;
      }).join("");
      const rows = [2, 1, 0].map((t) => `<div class="jw-row3" data-tier="${t + 1}">${backHtml(t + 1, S.decks[t].length)}${S.market[t].map((id) => cardHtml(id, { cls: (id && myTurn() && E.price(mine, id) ? "can-buy" : "") + (fresh.indexOf(id) >= 0 ? " is-fresh" : "") })).join("")}</div>`).join("");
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
        box.style.setProperty("--tok", Math.floor(Math.min(cw * 0.62, (avail - 5 * 0.8 * gap) / 6, 76)) + "px");
        box.style.setProperty("--rw", Math.floor(Math.min((meW - 24 - 12) / 3, cw * 0.95)) + "px");
      } else {
        cw = Math.min((W - 4 * gap) / 4.55, 130);
        const fixed = top + 70 + 170 + 5 * gap; // 위 · 귀빈 · 내 자리
        cw = Math.min(cw, (Hh - fixed) / (3 * 1.39 + 0.62));
        pl.style.gridTemplateColumns = "";
        box.style.setProperty("--tok", Math.floor(Math.min(cw * 0.62, (W - 5 * gap) / 6)) + "px");
        box.style.setProperty("--rw", Math.floor(Math.min(cw * 0.75, 64)) + "px");
      }
      cw = Math.max(40, Math.floor(cw));
      box.style.setProperty("--cw", cw + "px"); box.style.setProperty("--ch", Math.round(cw * 1.39) + "px"); box.style.setProperty("--gap", gap + "px");
    }
    function nearPat(p, id) { const b = E.bonus(p), left = E.PAT[id].need.reduce((s, v, k) => s + Math.max(0, v - b[k]), 0); return left <= 2 ? "is-near" : ""; }
    function bonusRow(p) {
      const b = E.bonus(p);
      return [0, 1, 2, 3, 4, 5].map((c) => `<span class="jw-hold g${c}"><span class="jw-hold__card">${c < 5 ? b[c] : ""}</span>${gemImg(c, "jw-hold__gem")}<b>${p.gems[c]}</b></span>`).join("");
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
      const res = p.res.map((id) => cardHtml(id, { cls: "is-res" + (myTurn() && E.price(p, id) ? " can-buy" : "") })).join("") + Array.from({ length: E.RES - p.res.length }, () => '<span class="jw-res-empty" aria-hidden="true"></span>').join("");
      return `<div class="jw-me__head">${face(p, "jw-face")}<span class="jw-me__nm">${esc(p.name)}</span><b class="jw-me__pt">${E.points(p)}<small>/${S.target}</small></b></div>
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
      // 판에 새로 깔린 카드는 잠깐 반짝
      const was = [].concat(...prev.market); fresh = [].concat(...(S ? S.market : [])).filter((id) => id && was.indexOf(id) < 0);
      if (!S || k == null || k < 0) { if (m.k === "start") sound.play("start"); return; }
      const nm = esc(who(k));
      let t = "";
      if (m.k === "take") { t = `${nm} ${m.g.map((c) => gemImg(c, "jw-ti")).join("")}`; sound.play(m.g.length === 2 && m.g[0] === m.g[1] ? "pair" : "take"); }
      else if (m.k === "buy") { const c = E.CARDS[m.id]; t = `${nm} ${gemImg(c.c, "jw-ti")} 카드${c.p ? ` +${c.p}점` : ""}`; sound.play("buy"); flash(m.id); }
      else if (m.k === "reserve") { t = `${nm} 찜 ${m.tier && !m.id ? "(더미에서)" : ""}${gemImg(5, "jw-ti")}`; sound.play("reserve"); }
      else if (m.k === "discard") { t = `${nm} 보석 돌려줌`; sound.play("discard"); }
      else if (m.k === "quit") { t = `${nm} 판을 끝냈어요`; }
      // 귀빈이 찾아왔는지
      const before = prev.players[k].pats.length, after = S.players[k].pats.length;
      if (after > before) { const pid = S.players[k].pats[after - 1]; setTimeout(() => { patronPop(k, pid); }, 450); }
      if (!prev.last && S.last && S.phase !== "end") setTimeout(() => { toast(`<b>${esc(who(k))}</b> ${S.target}점! 이번 바퀴가 마지막이에요`); sound.play("last"); }, 900);
      if (t) toast(t);
      if (S.phase !== "end" && myTurn() && prev.turn !== S.turn && mode === "online") setTimeout(() => sound.play("turn"), 500);
    }
    function flash(id) { requestAnimationFrame(() => { const el = box.querySelector(`.jw-me [data-card="${id}"]`); if (el) el.classList.add("is-new"); }); }
    function patronPop(k, pid) {
      const p = E.PAT[pid];
      const el = document.createElement("div"); el.className = "jw-visit";
      el.innerHTML = `<div class="jw-visit__in">${patHtml(pid, { cls: "is-big" })}<p><b>${esc(p.name)}</b></p><p class="jw-sub">${esc(jo(who(k), "을", "를"))} 찾아왔어요 · +3점</p></div>`;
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
        <button type="button" class="jw-go is-ghost" data-snd>${sound.on ? "소리 끄기" : "소리 켜기"}</button>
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
      dlg(`<div class="jw-end${iWon ? " is-win" : ""}"><p class="jw-home__k">GAME SET</p><h3>${winTxt}</h3>
        <ol class="jw-end__list">${ranks.map((r, n) => `<li class="${S.winners.indexOf(r.k) >= 0 ? "is-win" : ""}"><span class="jw-end__no">${n + 1}</span>${face(r.p, "jw-face")}<span class="jw-end__nm">${esc(who(r.k))}</span>
          <span class="jw-end__bar">${[0, 1, 2, 3, 4].map((c) => `<i class="g${c}">${E.bonus(r.p)[c]}</i>`).join("")}</span><span class="jw-sub">카드 ${r.n} · 귀빈 ${r.p.pats.length}</span><b>${r.pt}<small>점</small></b></li>`).join("")}</ol>
        <p class="jw-sub">${S.n > 1 ? `${Math.ceil(S.n / S.players.length)}바퀴` : ""}${S.quit == null && S.winners.length === 1 && ranks[1] && ranks[1].pt === ranks[0].pt ? " · 점수가 같아 산 카드가 적은 쪽이 이겼어요" : ""}</p>
        <div class="jw-zoom__btns"><button type="button" class="jw-go" data-again>한 판 더</button><button type="button" class="jw-link" data-close>판 보기</button><button type="button" class="jw-link" data-go="home">처음으로</button></div></div>`, "is-end");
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
    function openRules() {
      const g = (c) => gemImg(c, "jw-ti");
      const html = `<div class="jw-rules"><h3>주얼 컬렉터 규칙</h3>
        <p><b>목표</b> 먼저 <b>${S ? S.target : 15}점</b>. 누군가 닿으면 그 바퀴를 끝까지 하고, 점수가 같으면 산 카드가 적은 사람이 이겨요.</p>
        <p><b>내 차례에는 하나만</b></p>
        <ol><li>서로 다른 색 보석 <b>3개</b> 가져오기 ${g(0)}${g(1)}${g(3)}</li>
          <li>같은 색 <b>2개</b> 가져오기 — 그 색이 4개 이상 남았을 때 ${g(2)}${g(2)}</li>
          <li>카드 <b>찜하기</b> — 내 앞에 두고 나중에 사요. 황금 ${g(5)} 1개를 받아요(아무 색 대신). 3장까지, 더미에서 몰래 찜해도 돼요</li>
          <li>카드 <b>사기</b> — 판 위나 찜한 카드</li></ol>
        <p><b>할인</b> 산 카드의 보석 그림만큼 다음 카드가 영원히 1씩 싸져요. 카드를 모을수록 공짜로 사는 카드가 늘어요.</p>
        <p><b>귀빈</b> 위쪽 귀빈이 원하는 색 카드를 모으면 차례 끝에 저절로 찾아와요(+3점, 한 차례 한 분).</p>
        <p><b>보석은 10개까지</b> 넘으면 골라서 돌려줘요.</p>
        <p class="jw-sub">컴퓨터 — 토끼(쉬움) · 너구리(보통) · 부엉이(어려움, 남이 사려는 큰 카드를 가로채기도 해요)</p>
        <button type="button" class="jw-go" data-close>알겠어요</button></div>`;
      if (view === "play" && $(".jw-dlg")) dlg(html, "is-rules");
      else { box.insertAdjacentHTML("beforeend", `<dialog class="jw-dlg is-rules is-free">${html}</dialog>`); const d = box.querySelector(".is-free"); d.showModal(); d.addEventListener("close", () => d.remove()); }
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
      if (d.snd != null) { sound.on = !sound.on; store.set("sound", sound.on ? "1" : "0"); openMenu(); return; }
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
        sound.play("tap"); redrawAct(); return;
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
      if (d.card) { openCard(d.card); return; }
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
      if (JJ.cloud.keepAlive) JJ.cloud.keepAlive(false);
      document.documentElement.classList.remove("is-jewel"); document.documentElement.style.removeProperty("--jj-edge");
    };
  }
  return { title: "주얼 컬렉터", nav: "playroom", render: () => '<div class="jw"></div>', mount };
})();
