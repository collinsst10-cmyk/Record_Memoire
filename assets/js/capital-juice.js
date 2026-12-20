/**
 * MÉMOIRE CAPITAL — 손맛 층 (사용자 요청 2026-12-20 v6.2 「게임적인 요소를 충분히 살려 · 재밌게 · UIUX 도 다듬고」)
 *
 * 판정 · 카드 · 방어 창 · 고르기 창은 건드리지 않고, 그 위에 얹는 연출과 작은 놀이만 모아 둔 파일.
 *  - 감정 표현: 상태 판의 내 이름을 누르면 말 여덟 개 → 상대 얼굴 옆 말풍선. 서버 명령 `emote`(판 · 버전은 그대로).
 *  - 순간 알림: 내 차례 · 세트 완성 · 승리까지 한 세트(띠 한 줄, 잠깐).
 *  - 돈의 움직임: 은행에 넣거나 지불하면 +$ · −$ 숫자가 떠오르고 동전이 건너감.
 *  - 승패 화면: VICTORY / DEFEAT · 완성한 세트 메달 · 이 판 숫자(계산만) · 연승 · 한 판 더.
 * 화면(views/capital.js)은 see(판) · overHtml(…) · bind(…) 만 부름. 저장하는 것 없음.
 */
(function () {
  const esc = (v) => JJ.esc(v == null ? "" : String(v));
  const K = () => CapitalCore;
  // 말 순서 = 서버로 가는 번호(k). 바꾸려면 뒤에 덧붙이고 capital-core.js 의 RULES.emotes 도 같이.
  const EMOTES = ["안녕!", "잘했어!", "너무해…", "한 번만 봐줘", "빨리빨리~", "고마워", "사랑해", "한 판 더!"];
  const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const sound = (n) => { if (JJ.capitalSound) JJ.capitalSound.play(n); };
  const buzz = (ms) => { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {} };

  let H = null;          // 화면이 넘겨준 것: { send(k), game() }
  let seen = null;       // 세트 비교용 { id, n: [내 자리별 완성 수] }
  let trayAt = 0;
  const banners = [];
  let bannerBusy = false;

  const play = () => document.querySelector(".cap-play");
  function layer() {
    const p = play();
    if (!p) return null;
    let el = p.querySelector(":scope > .cj");
    if (!el) { el = document.createElement("div"); el.className = "cj"; p.appendChild(el); }
    return el;
  }
  // 상태 판(이름 · 가진 돈 · 승리 진행) — 나는 판 아래, 상대는 판 위
  const side = (g, seat) => (seat === g.me ? ".cap-stat--me" : ".cap-stat--op");
  const rectOf = (sel) => { const p = play(), el = p && p.querySelector(sel); const r = el && el.getBoundingClientRect(); return r && r.width ? r : null; };
  function put(cls, html, ms, style) {
    const l = layer();
    if (!l) return null;
    const el = document.createElement("div");
    el.className = cls; el.innerHTML = html;
    if (style) el.setAttribute("style", style);
    l.appendChild(el);
    setTimeout(() => el.remove(), ms);
    return el;
  }

  /* ---------- 순간 알림 띠 (한 번에 하나, 줄 세움) ---------- */
  function banner(o) {
    if (banners.length > 2) banners.shift();
    banners.push(o);
    if (!bannerBusy) nextBanner();
  }
  function nextBanner() {
    const o = banners.shift();
    if (!o || !play()) { bannerBusy = false; banners.length = 0; return; }
    bannerBusy = true;
    const ms = o.ms || 1500;
    put(`cj-banner${o.cls ? " " + o.cls : ""}`, `<span class="cj-banner__in"${o.c ? ` data-c="${esc(o.c)}"` : ""}>${o.c ? "<i></i>" : ""}<b>${esc(o.t)}</b>${o.s ? `<em>${esc(o.s)}</em>` : ""}</span>`, ms, `--cj-ms:${ms}ms`);
    if (o.snd) sound(o.snd);
    setTimeout(nextBanner, ms - 150);
  }

  /* ---------- 돈: 떠오르는 숫자 · 건너가는 동전 ---------- */
  function float(sel, text, minus) {
    const r = rectOf(sel);
    if (!r) return;
    put(`cj-float${minus ? " is-minus" : ""}`, esc(text), 1300, `left:${r.left + r.width / 2}px;top:${r.top < 70 ? r.bottom + 46 : r.top}px`);   // 판 위쪽(상대 상태 판)에서는 아래로
  }
  function coins(fromSel, toSel, n) {
    const a = rectOf(fromSel), b = rectOf(toSel), l = layer();
    if (!a || !b || !l || calm()) return;
    const x0 = a.left + a.width / 2, y0 = a.top + a.height / 2, x1 = b.left + b.width / 2, y1 = b.top + b.height / 2;
    for (let i = 0; i < n; i++) {
      const c = document.createElement("i");
      c.className = "cj-coin";
      l.appendChild(c);
      const bend = (i % 2 ? 1 : -1) * (18 + i * 6);
      const an = c.animate([
        { transform: `translate(${x0}px, ${y0}px) scale(.6)`, opacity: 0 },
        { transform: `translate(${(x0 + x1) / 2 + bend}px, ${(y0 + y1) / 2}px) scale(1.1)`, opacity: 1, offset: 0.5 },
        { transform: `translate(${x1}px, ${y1}px) scale(.7)`, opacity: 0.2 },
      ], { duration: 620, delay: i * 70, easing: "cubic-bezier(0.3, 0, 0.3, 1)", fill: "both" });
      an.onfinish = () => c.remove();
    }
  }
  function rain() {
    const l = layer();
    if (!l || calm()) return;
    const w = innerWidth, h = innerHeight;
    for (let i = 0; i < 26; i++) {
      const c = document.createElement("i");
      c.className = "cj-coin cj-coin--rain";
      l.appendChild(c);
      const x = Math.random() * w, k = 0.7 + Math.random() * 0.8;
      const an = c.animate([
        { transform: `translate(${x}px, -30px) scale(${k})`, opacity: 1 },
        { transform: `translate(${x + (Math.random() - 0.5) * 80}px, ${h + 30}px) scale(${k})`, opacity: 1 },
      ], { duration: 1300 + Math.random() * 900, delay: Math.random() * 900, easing: "cubic-bezier(0.4, 0, 0.9, 0.6)", fill: "both" });
      an.onfinish = () => c.remove();
    }
  }

  /* ---------- 극적 순간 (v6.2 「극적 효과 더」): 선공 대결 · 큰 지불 흔들림 · 승부가 난 순간 ---------- */
  const BIG_PAY = 5;
  function shake() {
    const m = play() && play().querySelector(".cap-play__main");
    if (!m || calm()) return;
    m.animate([{ transform: "none" }, { transform: "translate(-5px, 2px)" }, { transform: "translate(4px, -2px)" }, { transform: "translate(-3px, 1px)" }, { transform: "translate(2px, 0)" }, { transform: "none" }], { duration: 360, easing: "ease-out" });
  }
  // 선공 카드 공개: 두 사람 얼굴이 마주 서고 금액이 뜬 뒤 선공 쪽에 불이 켜짐
  function versus(g, e) {
    if (!e.values || !e.picks) return;
    const one = (s) => `<span class="cj-vs__p${e.first === s ? " is-first" : ""}${s === g.me ? " is-me" : ""}"><i>${esc((g.players[s] ? g.players[s].name : "").slice(-2))}</i><b>$${esc(e.values[e.picks[s]])}</b>${e.first === s ? "<em>선공</em>" : ""}</span>`;
    put("cj-vs", `<span class="cj-vs__in">${one(g.me)}<strong>VS</strong>${one(1 - g.me)}</span>`, 2200);
  }
  // 승부가 난 순간: 화면이 번쩍 → 완성한 세트 색 세 개가 가운데 모임 → (조금 뒤) 승패 화면
  let freshWin = null;
  function finish(g, e) {
    freshWin = g.id;
    const mine = e.seat === g.me, cs = (e.colors || []).slice(0, K().RULES.setsToWin);
    put(`cj-finish${mine ? " is-win" : " is-lose"}`, `<span class="cj-finish__in">${cs.length && !e.byResign ? `<span class="cj-finish__sets">${cs.map((c, i) => `<i data-c="${esc(c)}" style="--i:${i}"></i>`).join("")}</span>` : ""}<b>${e.byResign ? "기권" : `${cs.length} SETS`}</b></span>`, 1500);
    if (mine) setTimeout(rain, 500);
    buzz(mine ? [60, 40, 60, 40, 120] : 120);
  }

  /* ---------- 감정 표현 ---------- */
  function bubble(g, seat, k) {
    const text = EMOTES[k];
    const r = rectOf(side(g, seat));
    if (!text || !r) return;
    const mine = seat === g.me;
    const l = layer();
    l.querySelectorAll(`.cj-say[data-seat="${seat}"]`).forEach((x) => x.remove());
    const el = put("cj-say" + (mine ? " is-me" : ""), esc(text), 2600, mine ? `left:${r.left + 8}px;bottom:${innerHeight - r.top + 8}px` : `left:${r.left + 8}px;top:${r.bottom + 8}px`);
    if (el) el.dataset.seat = seat;
    sound("pop");
  }
  function closeTray() { const l = play() && play().querySelector(".cj-tray"); if (l) l.remove(); }
  function openTray() {
    const g = H && H.game(), l = layer();
    if (!g || !l || g.phase === "over") return;
    if (l.querySelector(".cj-tray")) { closeTray(); return; }
    const r = rectOf(".cap-stat--me");
    if (!r) return;
    const el = document.createElement("div");
    el.className = "cj-tray"; el.setAttribute("role", "menu"); el.setAttribute("aria-label", "감정 표현");
    el.innerHTML = EMOTES.map((t, i) => `<button type="button" role="menuitem" data-emote="${i}" style="--i:${i}">${esc(t)}</button>`).join("");
    l.appendChild(el);
    el.style.left = `${Math.max(8, Math.min(innerWidth - el.offsetWidth - 8, r.left))}px`; el.style.top = `${Math.max(8, r.top - el.offsetHeight - 8)}px`;
    sound("pick");
  }
  function onDocClick(e) {
    if (!play()) return;
    const b = e.target.closest && e.target.closest("[data-emote]");
    if (b) {
      e.stopPropagation();
      closeTray();
      const g = H && H.game(), k = Number(b.dataset.emote);
      if (!g || Date.now() - trayAt < K().RULES.emoteGapMs) return;
      trayAt = Date.now();
      bubble(g, g.me, k);          // 내 말은 바로 보이고, 상대에게는 서버를 거쳐
      H.send(k);
      return;
    }
    if (e.target.closest && e.target.closest("[data-emote-open]")) { e.stopPropagation(); openTray(); return; }
    closeTray();
  }
  document.addEventListener("click", onDocClick, true);
  document.addEventListener("keydown", (e) => {
    const t = e.target;
    if ((e.key === "Enter" || e.key === " ") && t && t.matches && t.matches("[data-emote-open]")) { e.preventDefault(); openTray(); }
    if (e.key === "Escape") closeTray();
  });

  /* ---------- 연출 이벤트 → 손맛 ---------- */
  function onFx(ev) {
    const d = ev.detail || {}, e = d.event || {}, g = d.view, late = d.meta && d.meta.late;
    if (!g || late || !play()) return;
    const me = g.me;
    switch (e.type) {
      case "firstReveal": versus(g, e); break;
      case "turn":
        if (e.seat === me) { banner({ t: "내 차례", s: `${e.n}번째 턴`, cls: "is-turn", ms: 1100 }); buzz(30); }
        break;
      case "nothingToPay":
        banner({ t: "낼 자산이 없어요", s: g.players[e.seat] ? g.players[e.seat].name : "", ms: 1300 });
        break;
      case "emote":
        if (e.seat !== me) bubble(g, e.seat, e.k);
        break;
      case "bank":
        float(`${side(g, e.seat)} [data-bank]`, `+$${K().CARDS[e.card].value}`);
        break;
      case "attack":
        if (e.target === me) buzz([40, 40, 60]);
        break;
      case "pay": {
        // 정산 띠: 누가 → 누구에게 얼마 · 더 낸 만큼은 잔돈 없음 (사용자 2026-12-20 「지불 양이 헷갈린다 · 게임처럼 명확히」)
        const who = (s) => (s === me ? "나" : g.players[s] ? g.players[s].name : "");
        const over = e.total - (e.amount || e.total);
        banner({ t: e.from === me ? `−$${e.total} 냈어요` : e.to === me ? `+$${e.total} 받았어요` : `$${e.total} 지불`, s: `${who(e.from)} → ${who(e.to)}${over > 0 ? ` · 청구 $${e.amount} · 잔돈 없음` : ""}`, cls: `is-pay${e.from === me ? " is-op" : ""}`, ms: 1700 });
        coins(`${side(g, e.from)} [data-bank]`, `${side(g, e.to)} [data-bank]`, Math.max(3, Math.min(12, e.total)));
        if (e.total >= BIG_PAY) { shake(); if (e.from === me) buzz([50, 30, 80]); }
        setTimeout(() => { float(`${side(g, e.to)} [data-bank]`, `+$${e.total}`); float(`${side(g, e.from)} [data-bank]`, `−$${e.total}`, true); }, calm() ? 0 : 420);
        break;
      }
      case "win":
        finish(g, e);
        break;
      default:
    }
  }
  window.addEventListener("capital:fx", onFx);

  /* ---------- 세트 완성 알아채기 (화면이 판을 그릴 때마다) ---------- */
  function see(g) {
    if (!g || !g.sets) { seen = null; return; }
    const now = [g.sets[0].slice(), g.sets[1].slice()];
    const pl = play(), near = K().RULES.setsToWin - 1, live = g.phase === "play";
    if (pl) { layer(); pl.classList.toggle("is-mp-me", live && now[g.me].length === near); pl.classList.toggle("is-mp-op", live && now[1 - g.me].length === near); }
    const prev = seen && seen.id === g.id && seen.me === g.me ? seen.sets : null;
    seen = { id: g.id, me: g.me, sets: now };
    if (!prev || g.phase === "over") return;
    const need = K().RULES.setsToWin;
    [g.me, 1 - g.me].forEach((s) => {
      const fresh = now[s].filter((c) => prev[s].indexOf(c) < 0);
      if (!fresh.length) return;
      const mine = s === g.me, name = K().COLORS[fresh[0]].name, left = need - now[s].length;
      const who = g.players[s] ? g.players[s].name : "";
      banner({
        c: fresh[0], cls: mine ? "is-set" : "is-set is-op", snd: mine ? "" : "warn", ms: 1700,
        t: left === 1 ? "MATCH POINT" : mine ? `${name} 세트 완성` : `${who} · ${name} 세트 완성`,
        s: left === 1 ? (mine ? `${name} 완성 · 승리까지 한 세트!` : `${who} ${name} 완성 · 한 세트 남았어요`) : "",
      });
      if (!mine && left === 1) buzz([30, 60, 30]);
    });
  }

  /* ---------- 승패 화면 ---------- */
  const sumOf = (ids) => ids.reduce((a, id) => a + K().CARDS[id].value, 0);
  function medal(gr) {
    const id = gr.cards.find((x) => K().CARDS[x].kind === "prop");
    const p = id != null && JJ.capitalCards ? JJ.capitalCards.of(K(), id) : null;
    return `<span class="cj-medal" data-c="${esc(gr.color)}" style="--i:${medal.i++}" title="${esc(K().COLORS[gr.color].name)}">${p ? `<img src="${esc(p.img)}" alt="" loading="lazy" decoding="async">` : ""}</span>`;
  }
  // rv: 방 화면(past · stats), rec: { me:{w,l}, other:{w,l}, any }
  function overHtml(g, rv, rec) {
    const me = g.me, op = 1 - me, w = g.winner, won = w === me;
    const name = (s) => (g.players[s] ? g.players[s].name : "");
    const winEv = g.log.slice().reverse().find((e) => e.type === "win");
    const resign = !!(winEv && winEv.byResign);
    const full = g.field[w].filter((x) => x.complete);
    const seenC = {}, medals = full.filter((x) => (seenC[x.color] ? false : (seenC[x.color] = 1)));
    medal.i = 0;
    // 연승: 지난 경기(최근 다섯 판)에서 같은 사람이 이어서 이긴 수 + 이번 판
    const email = g.players[w] && g.players[w].email;
    let streak = 1;
    const past = (rv && rv.past) || [];
    for (let i = past.length - 1; i >= 0; i--) { if (past[i].result === "win" && past[i].winner === email) streak++; else if (past[i].result === "win") break; }
    const row = (label, a, b) => `<div><dt>${label}</dt><dd class="${a > b ? "is-top" : ""}">${a}</dd><dd class="${b > a ? "is-top" : ""}">${b}</dd></div>`;
    const props = (s) => g.field[s].reduce((n, x) => n + x.cards.length, 0);
    const money = (s) => sumOf(g.bank[s]);
    return `<div class="cap-over cj-over ${won ? "is-win" : "is-lose"}${freshWin === g.id ? " is-fresh" : ""}"><div class="cj-over__box">
      <p class="cj-over__k">MÉMOIRE CAPITAL</p>
      <h2 class="cj-over__t">${won ? "VICTORY" : "DEFEAT"}</h2>
      <p class="cj-over__s">${esc(name(w))} 승리${resign ? " · 상대 기권" : ""}${streak >= 2 ? `<b class="cj-over__streak">${streak}연승</b>` : ""}</p>
      ${medals.length ? `<p class="cj-over__medals">${medals.map(medal).join("")}</p>` : ""}
      <dl class="cj-over__stats" aria-label="이 판 숫자">
        <div class="cj-over__head"><dt>${g.turn ? `${g.turn.n}턴` : ""}</dt><dd>나</dd><dd>${esc(name(op))}</dd></div>
        ${row("세트", g.sets[me].length, g.sets[op].length)}${row("부동산", props(me), props(op))}${row("은행 $", money(me), money(op))}
      </dl>
      ${rec && rec.any ? `<p class="cj-over__rec"><span>나</span><b>${rec.me.w}</b><em>:</em><b>${rec.other.w}</b><span>${esc(name(op))}</span></p>` : ""}
      <p class="cj-over__btns"><button class="btn btn--primary" type="button" data-again-play>한 판 더</button><button class="btn btn--ghost" type="button" data-close-play>로비로</button></p>
    </div></div>`;
  }

  JJ.capitalJuice = {
    EMOTES,
    bind(h) { H = h; seen = null; banners.length = 0; bannerBusy = false; },
    unbind() { H = null; seen = null; banners.length = 0; },
    see, overHtml,
    avatarAttr: ' data-emote-open role="button" tabindex="0" aria-label="감정 표현 보내기"',
  };
})();
