/**
 * MÉMOIRE CAPITAL — 손맛 층 (사용자 요청 2026-12-20 v6.2 「게임적인 요소를 충분히 살려 · 재밌게 · UIUX 도 다듬고」)
 *
 * 판정 · 카드 · 방어 창 · 고르기 창은 건드리지 않고, 그 위에 얹는 연출과 작은 놀이만 모아 둔 파일.
 *  - 감정 표현: 상태 판의 내 이름을 누르면 말 여덟 개 → 상대 얼굴 옆 말풍선. 서버 명령 `emote`(판 · 버전은 그대로).
 *  - 순간 알림: 내 차례 · 세트 완성 · 승리까지 한 세트(띠 한 줄, 잠깐).
 *  - 돈의 움직임: 은행에 넣거나 지불하면 +$ · −$ 숫자가 떠오르고 동전이 건너감.
 *  - 승패 화면: VICTORY / DEFEAT · 한 줄 요약 · 세트 경주(3세트 칸) · 이 판 숫자(계산만) · 지금까지 전적 · 연승 · 한 판 더.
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
      an.onfinish = () => { c.remove(); sound("coinTick"); };   // 손맛 v6.7.4: 동전이 닿을 때마다 짤랑
    }
  }
  /* 판 그림이 판의 일에 반응(사용자 2026-12-24 「배경하고 상호작용해야지」): 같은 판 그림을 그 자리만 밝게 겹쳐 번쩍 — vault = 금고 · city = 도시 */
  function amb(where, delay) {
    if (!calm()) setTimeout(() => put(`cap-amb is-${where} is-flash`, "", 1500), delay || 0);
  }
  // 중앙은행으로 나간 돈: 얼굴의 금화 → 금고 앞 금화 더미
  function toVault(g, seat, n) {
    coins(`${side(g, seat)} [data-bank]`, ".cap-amb-pile", Math.max(2, Math.min(8, n)));
    amb("vault", 480);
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
  function shake(k) {
    const m = play() && play().querySelector(".cap-play__main");
    if (!m || calm()) return;
    const a = k || 1, f = (x, y) => ({ transform: `translate(${(x * a).toFixed(1)}px, ${(y * a).toFixed(1)}px)` });
    m.animate([{ transform: "none" }, f(-7, 3), f(6, -3), f(-5, 2), f(4, -1), f(-2, 1), { transform: "none" }], { duration: 300 + 120 * a, easing: "ease-out" });
  }
  /* 한 방 강조 (사용자 2026-12-20 「1, 2, 3번 넣어줘」): 큰 청구 · 세트를 뺏기거나 부서질 때 — 화면 흔들림 + 가운데 큰 글자가 쾅
   * tone: hurt = 내가 잃음(붉은 테두리 번쩍) · gain = 내가 얻음(금빛) · "" = 남의 일. k = 세기(1~2.4), num = 금액 글꼴. */
  function slam(t, sub, tone, k, num) {
    if (!play()) return;
    put(`cj-slam${tone ? " is-" + tone : ""}${num ? " is-num" : ""}`, `<span class="cj-slam__in" style="--k:${(k || 1).toFixed(2)}"><b>${esc(t)}</b>${sub ? `<em>${esc(sub)}</em>` : ""}</span>`, 1700);
    if (tone === "hurt") put("cj-hurt", "", 800);
    if (tone === "gain") put("cj-gainfx", "", 800);
    setTimeout(() => shake(k || 1), calm() ? 0 : 140);
  }
  /* 차례 시작: 가운데 금빛 문장 「내 차례」 + 턴종료 명판이 한 번 빛남 */
  function myTurn(n) {
    put("cj-myturn", `<span class="cj-myturn__in"><span class="cj-myturn__plate"><b>내 차례</b><em>${esc(n)}번째 턴</em></span></span>`, 1500);
    buzz(30);
    const p = play(), end = p && p.querySelector(".cap-end");
    if (end && !calm()) end.animate([{ filter: "none" }, { filter: "brightness(1.6) drop-shadow(0 0 16px rgba(243,205,78,.95))", offset: 0.3 }, { filter: "brightness(1.25) drop-shadow(0 0 10px rgba(243,205,78,.7))", offset: 0.6 }, { filter: "none" }], { duration: 1400, delay: 500, easing: "ease-in-out" });
  }
  /* 턴 종료(사용자 2026-12-24 「턴이 끝났다는 느낌을 확실히 · 효과음」): 누르는 순간 명판에서 금빛이 터지고
   * 불씨가 상대 얼굴로 날아가 켜짐(차례가 건너감) + 가운데 「턴 종료」 문장. 내 손패가 어두워지는 것은 CSS(.cap-end.is-theirs) */
  let endAt = 0;
  function endTurn(g) {
    endAt = Date.now();
    const op = g.players[1 - g.me], ends = g.economy && (g.economy.last != null || g.economy.remaining != null);   // 이 턴으로 경기가 끝날 수도 있으면 다음 차례를 말하지 않음
    put("cj-myturn cj-endturn", `<span class="cj-myturn__in"><span class="cj-myturn__plate"><b>턴 종료</b>${op && !ends ? `<em>${esc(op.name)} 차례로</em>` : ""}</span></span>`, 1300);
    sound("endturn"); buzz([18, 40, 26]);
    const a = rectOf(".cap-end"), b = rectOf(".cap-stat--op .cap-hero__fr"), l = layer();
    if (!a || !b || !l || calm()) return;
    const lr = l.getBoundingClientRect(), ax = a.left - lr.left + a.width / 2, ay = a.top - lr.top + a.height / 2, bx = b.left - lr.left + b.width / 2, by = b.top - lr.top + b.height / 2;
    put("cj-endburst", Array.from({ length: 14 }, (_, i) => `<i style="--a:${(i / 14 * 360 + Math.random() * 16).toFixed(0)}deg;--d:${(a.height * (0.55 + Math.random() * 0.5)).toFixed(0)}px;--s:${(3 + Math.random() * 4).toFixed(1)}px"></i>`).join("") + "<s></s><s></s>", 900, `left:${ax}px;top:${ay}px;--w:${a.width}px;--h:${a.height}px`);
    shake(0.55);
    // 불씨 + 꼬리: 판 안쪽으로 휘어 상대 얼굴로
    const cx = (ax + bx) / 2 - (ax - bx) * 0.05, cy = Math.max(ay, by) + 10, F = [];
    for (let i = 0; i <= 12; i++) { const t = i / 12, u = 1 - t; F.push([u * u * ax + 2 * u * t * cx + t * t * bx, u * u * ay + 2 * u * t * cy + t * t * by]); }
    for (let k = 0; k < 9; k++) {
      const d = document.createElement("i");
      d.className = "cj-ember"; l.appendChild(d);
      const s = 1 - k * 0.09;
      d.animate(F.map(([x, y], i) => ({ transform: `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${s})`, opacity: i === 0 ? 0 : 1 - k * 0.1 })), { duration: 520, delay: 150 + k * 17, easing: "cubic-bezier(.5, 0, .6, 1)", fill: "both" }).onfinish = () => d.remove();
    }
    setTimeout(() => {
      put("cj-lit", "", 900, `left:${bx}px;top:${by}px;width:${b.width}px;height:${b.height}px`);
      const pic = play() && play().querySelector(".cap-stat--op .cap-stat__who");
      if (pic) pic.animate([{ filter: "none", scale: "1" }, { filter: "brightness(1.55)", scale: "1.07", offset: 0.25 }, { filter: "none", scale: "1" }], { duration: 560, easing: "ease-out" });
    }, 660);
  }
  /* 상대가 뽑을 때: 뒷면 카드가 덱 칸에서 나와 상대 얼굴 옆 큰 뒷면 줄 끝에 한 장씩 꽂힘 — 꽂힐 때까지 그 장은 비워 둠 */
  function oppDraw(n) {
    const p = play(), a = rectOf(".cap-deck__ico") || rectOf(".cap-deck"), l = layer();
    const all = p ? Array.from(p.querySelectorAll(".cap-stat--op .cap-stat__hand > i")) : [];
    const mine = all.slice(-Math.min(n, 5));
    if (!a || !mine.length || !l || calm()) return;
    const lr = l.getBoundingClientRect(), DUR = 760;
    mine.forEach((el, i) => {
      const w = el.offsetWidth, h = el.offsetHeight, r = el.getBoundingClientRect(), delay = 120 + i * 230;
      if (!w) return;
      const x0 = a.left - lr.left + a.width / 2 - w / 2, y0 = a.top - lr.top + a.height / 2 - h / 2;
      const x1 = r.left - lr.left + r.width / 2 - w / 2, y1 = r.top - lr.top + r.height / 2 - h / 2;
      let rot = 0; try { const m = new DOMMatrix(getComputedStyle(el).transform); rot = Math.atan2(m.b, m.a) * 180 / Math.PI; } catch (x) {}
      const c = document.createElement("i");
      c.className = "cj-oback"; c.style.width = w + "px"; c.style.height = h + "px";
      l.appendChild(c);
      const T = (x, y, s, z) => `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${s}) rotate(${z.toFixed(1)}deg)`, k0 = a.width / w;
      const xm = Math.min(x0, x1) + Math.abs(x0 - x1) * 0.25;   // 도시 · 턴종료 위가 아니라 판 안쪽으로 휘어 감
      c.animate([
        { transform: T(x0, y0, k0, 0), easing: "cubic-bezier(.4, 0, .7, .6)" },
        { transform: T(x0 - w * 0.7, y0 - h * 0.35, k0 * 1.25, -8), offset: 0.2, easing: "cubic-bezier(.3, .4, .5, 1)" },
        { transform: T(xm, (y0 + y1) / 2, 1.25, rot - 14), offset: 0.55, easing: "cubic-bezier(.4, 0, .6, 1)" },
        { transform: T(x1, y1 + 4, 0.96, rot + 2), offset: 0.92, easing: "ease-out" },
        { transform: T(x1, y1, 1, rot) },
      ], { duration: DUR, delay, fill: "both" }).onfinish = () => c.remove();
      c.animate([{ opacity: 0 }, { opacity: 0 }], { duration: delay });
      el.animate([{ opacity: 0 }, { opacity: 0 }], { duration: delay + DUR, fill: "backwards" });
      const deck = p.querySelector(".cap-deck");
      if (deck) deck.animate([{ translate: "0 0" }, { translate: "0 -3px", offset: 0.35 }, { translate: "0 0" }], { duration: 240, delay, easing: "ease-out" });
      setTimeout(() => sound("whoosh"), delay + DUR * 0.2);
    });
  }
  // 선공 카드 공개: 두 사람 얼굴이 마주 서고 금액이 뜬 뒤 선공 쪽에 불이 켜짐
  // 얼굴: 준호 · 조안 = 로비와 같은 그림, 컴퓨터 상대 = 그 동물 (없으면 이름만)
  function faceOf(name) {
    const ps = (JJ.config && JJ.config.people) || [], i = ps.findIndex((p) => p && name.includes(p));
    if (i === 0 || i === 1) return { src: `assets/img/capital/faces/${i ? "joan" : "junho"}.webp?v=2`, cls: "is-person" };
    const foe = JJ.capitalSolo && JJ.capitalSolo.levels().find((x) => x.name === name);
    return foe ? { src: foe.img, cls: "is-foe" } : null;
  }
  function versus(g, e) {
    if (!e.values || !e.picks) return;
    const one = (s) => { const n = g.players[s] ? g.players[s].name : "", f = faceOf(n); return `<span class="cj-vs__p${e.first === s ? " is-first" : ""}${s === g.me ? " is-me" : ""}"><i class="${f ? f.cls : ""}">${f ? `<img src="${esc(f.src)}" alt="">` : esc(n)}</i><u>${esc(n)}</u><b>$${esc(e.values[e.picks[s]])}</b>${e.first === s ? "<em>선공</em>" : ""}</span>`; };
    put("cj-vs", `<span class="cj-vs__in">${one(g.me)}<strong>VS</strong>${one(1 - g.me)}</span>`, 2200);
  }
  // 승부가 난 순간 (v6.5.1 사용자 「너무 툭 끝난다 · 게임판을 볼 시간도」): 판을 덮지 않고 한 번 번쩍 + (이기면) 동전 비.
  // 「GAME SET」 띠 · 판 둘러보기 · 「결과 보기」 단추는 overHtml 의 endHtml 이 그림(다시 그려도 이어지게).
  let freshWin = null;
  function finish(g, e) {
    freshWin = g.id;
    const mine = e.seat === g.me;
    put(`cj-blink${mine ? " is-win" : " is-lose"}`, "", 900);
    if (mine) setTimeout(rain, 700);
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
    const el = put("cj-say" + (mine ? " is-me" : ""), esc(text), 2600, `right:${innerWidth - r.left + 4}px;${mine ? `bottom:${innerHeight - r.top - r.height * .4}px` : `top:${r.top + r.height * .45}px`}`);   // 얼굴 왼쪽에서 말함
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
    el.style.left = `${Math.max(8, Math.min(innerWidth - el.offsetWidth - 8, r.left + r.width / 2 - el.offsetWidth / 2))}px`; el.style.top = `${Math.max(8, r.top - el.offsetHeight - 8)}px`;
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
    if (e.target.closest && e.target.closest("[data-over-show]")) {
      e.stopPropagation();
      if (endView) { endView.stage = "over"; endView.fresh = true; }
      sound("pick");
      if (H && H.draw) H.draw();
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
  /* ---------- 손맛 v6.7.4 (사용자 2026-12-21 「하스스톤의 장점 · 효과음이나 타격감 같은 이펙트들」) ----------
   * 무늬 · 입자를 늘어놓지 않고, 순간마다 빛 한 겹 + 작은 흔들림 + 소리로 「닿았다」를 느끼게. 움직임은 transform · opacity 만.
   *  - land(rect): 덱에서 온 카드가 손패에 앉을 때 바닥에 번지는 먼지 고리
   *  - ring(sel, tone): 판에 카드를 내려놓은 자리 · 세트 완성(gold)에 퍼지는 빛 고리 + 판이 아주 살짝 눌림
   *  - beam(from, to): 공격 카드 — 공격한 사람 명판에서 맞는 사람 명판으로 빛 줄기 → 맞는 순간 번쩍 · 명판 흔들림 · 쿵
   *  - roll(sel, from, to): 명판의 돈 숫자가 굴러감 */
  function land(r) {
    if (!r || !r.width || calm()) return;
    put("cj-land", "", 700, `left:${r.left + r.width / 2}px;top:${r.bottom - r.height * 0.08}px;width:${r.width * 1.5}px`);
  }
  function nudge(px) {
    const m = play() && play().querySelector(".cap-play__main");
    if (!m || calm()) return;
    m.animate([{ translate: "0 0" }, { translate: `0 ${px}px`, offset: 0.35 }, { translate: "0 0" }], { duration: 220, easing: "cubic-bezier(.3,.7,.4,1)" });
  }
  function ring(sel, tone) {
    const r = rectOf(sel);
    if (!r || calm()) return;
    const k = Math.max(r.width, r.height);
    put(`cj-ring${tone ? " is-" + tone : ""}`, "<i></i>", tone === "gold" ? 1300 : 800, `left:${r.left + r.width / 2}px;top:${r.top + r.height / 2}px;width:${k}px;height:${k}px`);
    nudge(tone === "gold" ? 3 : 1.5);
  }
  function beam(fromSel, toSel, hurt) {
    const a = rectOf(fromSel), b = rectOf(toSel), l = layer();
    if (!a || !b || !l || calm()) return;
    const x0 = a.left + a.width / 2, y0 = a.top + a.height / 2, x1 = b.left + b.width / 2, y1 = b.top + b.height / 2;
    const len = Math.hypot(x1 - x0, y1 - y0), ang = Math.atan2(y1 - y0, x1 - x0) * 180 / Math.PI;
    const el = document.createElement("i");
    el.className = "cj-beam";
    Object.assign(el.style, { left: x0 + "px", top: y0 + "px", width: len + "px", transform: `rotate(${ang}deg)` });
    l.appendChild(el);
    el.animate([{ scale: "0 1", opacity: 1 }, { scale: "1 1", opacity: 1, offset: 0.45 }, { scale: "1 0.3", opacity: 0 }], { duration: 420, easing: "cubic-bezier(.5,0,.2,1)" }).onfinish = () => el.remove();
    setTimeout(() => {
      put(`cj-impact${hurt ? " is-hurt" : ""}`, "<i></i>", 700, `left:${x1}px;top:${y1}px;width:${Math.max(b.width, b.height) * 1.1}px;height:${Math.max(b.width, b.height) * 1.1}px`);
      const p = play(), plate = p && p.querySelector(toSel);
      if (plate) plate.animate([{ translate: "0 0" }, { translate: "-6px 2px" }, { translate: "5px -2px" }, { translate: "-3px 1px" }, { translate: "0 0" }], { duration: 300, easing: "ease-out" });
      sound("impact");
    }, 190);
  }
  function roll(sel, from, to) {
    const p = play(), el = p && p.querySelector(sel);
    if (!el || calm() || from === to) return;
    const t0 = performance.now(), dur = 700;
    el.classList.add("cj-rolling");
    const step = (t) => {
      const k = Math.min(1, (t - t0) / dur), v = Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3)));
      const node = play() && play().querySelector(sel);
      if (!node) return;
      node.textContent = String(v);
      if (k < 1) requestAnimationFrame(step); else node.classList.remove("cj-rolling");
    };
    requestAnimationFrame(step);
  }
  const ATTACK_ACTS = ["rent", "debt", "bday", "steal", "swap", "buyout", "demolish"];

  /* ---------- 이 판의 활약 → 칭호 · 최고의 순간 (승패 화면, 2026-12-22 v6.8) ----------
   * 공개된 연출 이벤트만 세어 이 탭에 둠(판이 끝나면 쓰임이 끝나는 값이라 서버에 저장하지 않음). 중간에 다시 들어와 못 본 부분은 세지 않음 — 지어내지 않음. */
  let tally = null;
  const TKEY = "jj.capital.tally";
  const none = () => ({ got: 0, take: 0, block: 0, build: 0, cards: 0 });
  function count(g, e) {
    if (!tally || tally.id !== g.id) {
      try { tally = JSON.parse(sessionStorage.getItem(TKEY) || "null"); } catch (x) { tally = null; }
      if (!tally || tally.id !== g.id) tally = { id: g.id, seq: 0, s: [none(), none()], top: null };
    }
    if (e.seq <= tally.seq) return;
    tally.seq = e.seq;
    const s = tally.s, by = (i, k, n) => { if (s[i]) s[i][k] += n || 1; };
    if (e.type === "pay") { by(e.to, "got", e.total); if (!tally.top || e.total > tally.top.n) tally.top = { n: e.total, from: e.from, to: e.to }; }
    else if (e.type === "steal" || e.type === "swap" || e.type === "buyout") by(e.seat, "take");
    else if (e.type === "defenseResult" && e.answer === "no") by(e.by, "block");
    else if (e.type === "insured") by(e.seat, "block");
    else if (e.type === "build") by(e.seat, "build");
    else return;
    try { sessionStorage.setItem(TKEY, JSON.stringify(tally)); } catch (x) {}
  }
  // 칭호: 가장 두드러진 활약 하나 — [이름, 점수] 가운데 점수가 가장 큰 것(1 이상일 때만)
  const PLAIN = "도시 여행가";
  function title(i) {
    const s = tally && tally.s[i];
    if (!s) return "";
    const best = [["임대료 부자", s.got / 8], ["협상의 달인", s.take / 2], ["철벽 방어", s.block / 1.5], ["도시 건축가", s.build / 1.5]].sort((a, b) => b[1] - a[1])[0];
    return best[1] >= 1 ? best[0] : PLAIN;
  }

  const later = (ms, fn) => setTimeout(fn, calm() ? 0 : ms);
  const nm = (g, s) => (g.players[s] ? g.players[s].name : "");
  function onFx(ev) {
    const d = ev.detail || {}, e = d.event || {}, g = d.view, late = d.meta && d.meta.late;
    if (g && g.id) count(g, e);
    if (!g || late || !play()) return;
    const me = g.me;
    switch (e.type) {
      case "firstReveal": versus(g, e); break;
      case "turn":
        if (e.seat === me) myTurn(e.n);
        else if (Date.now() - endAt > 4000) endTurn(g);   // 시간이 다 돼 저절로 넘어감 — 단추를 눌렀으면 그때 이미 보여 줌
        break;
      case "draw":
        if (e.seat !== me) oppDraw(e.n || 1);
        break;
      case "nothingToPay":
        banner({ t: "낼 자산이 없어요", s: g.players[e.seat] ? g.players[e.seat].name : "", ms: 1300 });
        break;
      case "levy":
        toVault(g, e.seat, e.amount);
        break;
      case "fee":
        amb("vault");   // 금고 장면(showReserve)이 돈을 옮기므로 여기서는 빛만
        break;
      case "build":
        amb("city", 250);
        break;
      case "emote":
        if (e.seat !== me) bubble(g, e.seat, e.k);
        break;
      case "bank": {
        const v = K().CARDS[e.card].value, now = K().balance(g, e.seat);
        later(e.seat === me ? 0 : 1100, () => float(`${side(g, e.seat)} [data-bank]`, `+$${v}`));
        if (g.economy) roll(`${side(g, e.seat)} .cap-stat__cash b`, now - v, now);
        break;
      }
      case "attack":
        if (e.target === me) buzz([40, 40, 60]);
        if (ATTACK_ACTS.indexOf(e.act) >= 0) beam(side(g, e.seat), side(g, e.target), e.target === me);
        break;
      case "prop":
        if (e.group) setTimeout(() => ring(`[data-grp="${e.group}"] .cap-grp__cards, [data-grp="${e.group}"]`), 30);   // 새 묶음은 그려진 뒤에 자리를 잼
        break;
      case "buyout":   // 큰 글자는 사슬이 세트를 끌고 온 뒤에(capital-act.js)
        later(1150, () => slam(e.from === me ? "세트를 잃었어요" : e.seat === me ? "세트 인수!" : "세트 인수", e.color ? K().COLORS[e.color].name : "", e.from === me ? "hurt" : e.seat === me ? "gain" : "", 2));
        break;
      case "lastTurn":   // 장기전: 5세트를 채워도 상대 한 턴을 기다림(판이 끝나는 순간의 띠보다 먼저)
        later(SCENE_MS + 300, () => slam("마지막 턴", e.seat === me ? "이번만 지키면 승리" : "지금 뒤집어야 해요", e.seat === me ? "gain" : "hurt", 2.2));
        break;
      case "raze":
        slam("도시 파괴", e.color ? K().COLORS[e.color].name : "", "", 1.2);
        break;
      case "demolish":   // 철구가 부딪힌 다음에
        later(560, () => slam(e.building ? (e.building === "hotel" ? "호텔 철거!" : "주택 철거!") : "철거!", `${e.color ? K().COLORS[e.color].name + " · " : ""}${nm(g, e.seat)} → ${nm(g, e.from)}`, e.from === me ? "hurt" : e.seat === me ? "gain" : "", 1.5));
        break;
      case "steal":
        if (e.from === me) { shake(1); buzz([30, 30, 50]); }
        break;
      case "pay": {
        // 정산 띠: 누가 → 누구에게 얼마 · 더 낸 만큼은 잔돈 없음 (사용자 2026-12-20 「지불 양이 헷갈린다 · 게임처럼 명확히」)
        const who = (s) => (s === me ? "나" : g.players[s] ? g.players[s].name : "");
        const over = e.total - (e.amount || e.total);
        const big = e.total >= BIG_PAY;
        if (big) slam(e.from === me ? `−$${e.total}` : e.to === me ? `+$${e.total}` : `$${e.total}`, `${who(e.from)} → ${who(e.to)}${over > 0 ? ` · 청구 $${e.amount} · 잔돈 없음` : ""}`, e.from === me ? "hurt" : e.to === me ? "gain" : "", Math.min(2.4, 1 + (e.total - BIG_PAY) / 5), true);
        else banner({ t: e.from === me ? `−$${e.total} 냈어요` : e.to === me ? `+$${e.total} 받았어요` : `$${e.total} 지불`, s: `${who(e.from)} → ${who(e.to)}${over > 0 ? ` · 청구 $${e.amount} · 잔돈 없음` : ""}`, cls: `is-pay${e.from === me ? " is-op" : ""}`, ms: 1700 });
        coins(`${side(g, e.from)} [data-bank]`, `${side(g, e.to)} [data-bank]`, Math.max(3, Math.min(12, e.total)));
        if (big && e.from === me) buzz([50, 30, 80]);
        setTimeout(() => { float(`${side(g, e.to)} [data-bank]`, `+$${e.total}`); float(`${side(g, e.from)} [data-bank]`, `−$${e.total}`, true); }, calm() ? 0 : 420);
        if (g.economy && e.cash) { const a = K().balance(g, e.to), b = K().balance(g, e.from); roll(`${side(g, e.to)} .cap-stat__cash b`, a - e.total, a); roll(`${side(g, e.from)} .cap-stat__cash b`, b + e.total, b); }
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
  // 도시 완성 컷신 (사용자 2026-12-24 「도시 완성했을때 더 성취감 있게 · 컷신같은 느낌」):
  // 방금 완성한 메달 자리에서 그 도시의 풍경이 화면 가득 열림 → 천천히 뒤로 물러나며 도시 이름 → 모은 도시 줄에 새 메달이 쿵 · 금가루 → 진열 칸으로 빨려 들어가며 닫힘.
  // 누르면 바로 닫힘(기다리게 하지 않음). 그림 assets/img/capital/scene/ — 한 장 남은 도시가 생기면 미리 받아 둠.
  let answering = false;   // 막을지 고르는 동안(10초)에는 컷신이 화면을 가리지 않음
  const SCENE_MS = 3300, SCENE_OP = 2300;
  const sceneArt = (c) => `assets/img/capital/scene/${JJ.capitalCards.slug(c)}.webp`;
  const warm = {};
  function preload(g) {
    if (!JJ.capitalCards || !JJ.capitalCards.slug) return;
    g.field.forEach((f) => f.forEach((x) => { if (x.color && !x.complete && !warm[x.color]) { const im = warm[x.color] = new Image(); im.src = sceneArt(x.color); } }));
  }
  function scene(g, s, c, name, who, next) {
    const l = play();
    if (!l || !JJ.capitalCards.slug) return;
    amb("city", 200);
    const mine = s === g.me, ms = mine ? SCENE_MS : SCENE_OP, need = K().modeOf(g).setsToWin, cs = g.sets[s].slice(0, need);
    const L = l.getBoundingClientRect(), at = rectOf(`${mine ? ".cap-mine" : ".cap-opp"} .cap-grp[data-c="${c}"]`), to = rectOf(`${mine ? ".cap-stat--me" : ".cap-stat--op"} .cap-stat__bar i:nth-child(${Math.max(1, cs.indexOf(c) + 1)})`);
    const P = (r) => (r ? `${(r.left - L.left + r.width / 2).toFixed(0)}px ${(r.top - L.top + r.height / 2).toFixed(0)}px` : "50% 50%");
    l.querySelectorAll(":scope > .cj-scene").forEach((x) => x.remove());
    const el = document.createElement("div");
    el.className = `cj-scene${mine ? "" : " is-op"}`; el.setAttribute("role", "status");
    el.setAttribute("style", `--ms:${ms}ms;--at:${P(at)};--to:${P(to)}`);
    el.innerHTML = `<u><img src="${sceneArt(c)}" alt=""></u><i class="cj-scene__shade"></i><div class="cj-scene__in"><small>${mine ? "도시 완성" : `${esc(who)} · 도시 완성`}</small><b>${esc(name)}</b><span>${Array.from({ length: need }, (_, i) => cs[i] ? `<i class="is-on${cs[i] === c ? " is-new" : ""}"><img src="${esc(JJ.capitalCards.cover(cs[i]))}" alt=""></i>` : "<i></i>").join("")}</span></div>`;
    l.appendChild(el);
    sound(mine ? "scene" : "warn"); if (mine) buzz([20, 60, 20]);
    const end = () => { if (el.isConnected) { el.remove(); if (next) next(); } };
    if (calm()) { setTimeout(end, 1600); return; }
    if (mine) {
      if (JJ.capitalFx && JJ.capitalFx.burst) JJ.capitalFx.burst(el, "boom", { at: 1150, x: 0.5, y: 0.74, n: 120, rain: 60, life: ms - 100 });
      setTimeout(() => { if (el.isConnected) { shake(1); buzz([40, 30, 70]); } }, 1150);
    }
    const t = setTimeout(end, ms);
    el.addEventListener("click", (ev) => { ev.stopPropagation(); clearTimeout(t); el.style.pointerEvents = "none"; el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: "forwards" }).onfinish = end; });
  }
  // 매치포인트 (사용자 2026-12-24 「더 매치포인트 느낌 나게」): 북소리 두 번에 판이 어두워지고 문장이 내려꽂힘. 그 뒤로는 CSS(.is-mp-me · .is-mp-op)가 긴장감을 이어 감
  function matchPoint(g, s, who) {
    if (!play()) return;
    const mine = s === g.me;
    const el = put(`cj-match${mine ? "" : " is-op"}`, `<i></i><img src="assets/img/capital/lux/crest-mp.webp" alt=""><b>매치포인트</b><em>${mine ? "도시 하나만 더 완성하면 승리" : `${esc(who)}, 도시 하나만 남았어요`}</em>`, 2500);
    sound("match"); buzz([40, 260, 40, 280, 120]);
    if (calm() || !el) return;
    if (JJ.capitalFx && JJ.capitalFx.burst) JJ.capitalFx.burst(el, mine ? "boom" : "heat", { at: 640, x: 0.5, y: 0.4, n: 90, rain: 0, life: 2300 });
    setTimeout(() => shake(1.8), 640);
  }
  function see(g) {
    if (!g || !g.sets) { seen = null; return; }
    const now = [g.sets[0].slice(), g.sets[1].slice()];
    const pl = play(), near = K().modeOf(g).setsToWin - 1, live = g.phase === "play";
    if (live) preload(g);
    answering = !!(g.pending && g.pending.kind === "defense" && (g.pending.window ? g.pending.window.by : g.pending.to) === g.me);
    if (answering && pl) pl.querySelectorAll(".cj-scene, .cj-match").forEach((x) => x.remove());
    if (pl) { layer(); pl.classList.toggle("is-mp-me", live && now[g.me].length === near); pl.classList.toggle("is-mp-op", live && now[1 - g.me].length === near); }
    const look = !!(pl && g.phase === "over" && endView && endView.id === g.id && endView.stage === "board");
    if (pl) { pl.classList.toggle("is-gameset", look); pl.classList.toggle("is-gs-me", look && g.winner === g.me); pl.classList.toggle("is-gs-op", look && g.winner !== g.me); }
    const prev = seen && seen.id === g.id && seen.me === g.me ? seen.sets : null;
    seen = { id: g.id, me: g.me, sets: now };
    if (!prev || g.phase === "over") return;
    const need = K().modeOf(g).setsToWin;
    [g.me, 1 - g.me].forEach((s) => {
      const fresh = now[s].filter((c) => prev[s].indexOf(c) < 0);
      if (!fresh.length) return;
      const mine = s === g.me, name = K().COLORS[fresh[0]].name, left = need - now[s].length;
      fresh.forEach((c) => ring(`${mine ? ".cap-mine" : ".cap-opp"} .cap-grp.is-full[data-c="${c}"]`, "gold"));   // 손맛 v6.7.4: 세트 완성 금빛 고리
      const who = g.players[s] ? g.players[s].name : "";
      const wait = mine ? 420 : 1150;   // 카드가 자리에 앉은 다음에(상대 카드는 손에서 날아오는 시간만큼 더)
      setTimeout(() => { if (!answering) scene(g, s, fresh[0], name, who, left === 1 ? () => { if (!answering) matchPoint(g, s, who); } : null); }, calm() ? 0 : wait);
    });
  }

  /* ---------- 승패 화면 (v6.5.1 사용자 「완료 화면 개선 발전 시켜봐」) ----------
   * 왼쪽: 결과 · 한 줄 요약 · 세트 경주(승리 조건 3세트 — 두 사람 칸, 모자란 칸은 빈 자리)
   * 오른쪽: 이 판 숫자(턴 · 부동산 · 은행) · 「지금까지 전적」(이번 판 결과와 헷갈리지 않게 이름 붙임)
   * 승리 = 금빛 빛살 · 금 테 / 패배 = 차분한 회청색 종이 · 빛살 없음 */
  
  function medal(gr, i) {
    const id = gr && gr.cards.find((x) => K().CARDS[x].kind === "prop");
    const p = id != null && JJ.capitalCards ? JJ.capitalCards.of(K(), id) : null;
    return `<span class="cj-medal" data-c="${esc(gr.color)}" style="--i:${i}" title="${esc(K().COLORS[gr.color].name)}">${p ? `<img src="${esc(p.img)}" alt="" loading="lazy" decoding="async">` : ""}</span>`;
  }
  // 세트 경주 한 줄: 이름 · 칸 3개(완성 세트 메달 / 빈 자리) · n/3
  function raceRow(g, s, label, base) {
    const need = K().modeOf(g).setsToWin, cs = g.sets[s].slice(0, need);
    const grOf = (c) => g.field[s].find((x) => x.complete && x.color === c) || { color: c, cards: [] };
    const slots = Array.from({ length: need }, (_, i) => (cs[i] ? medal(grOf(cs[i]), base + i) : `<i class="cj-slot" style="--i:${base + i}" aria-hidden="true"></i>`)).join("");
    return `<div class="cj-race${s === g.winner ? " is-lead" : ""}" role="img" aria-label="${esc(label)} 완성 세트 ${cs.length}/${need}"><span class="cj-race__n">${esc(label)}</span><span class="cj-race__slots">${slots}</span><b class="cj-race__c">${cs.length}<small>/${need}</small></b></div>`;
  }
  // 게임 끝 → 판 둘러보기 단계: 가운데 「GAME SET」 띠가 쾅 → 위로 작게 물러남, 이긴 사람의 완성 세트가 빛나고, 아래 「결과 보기」
  // 막 끝난 판만(승리 기록이 20초 안, 또는 이 기기에서 승부 순간을 봄) — 다시 들어오면 바로 승패 화면.
  let endView = null;   // { id, stage: "board" | "over" }
  function endStage(g, winEv) {
    if (endView && endView.id === g.id) return endView.stage;
    const fresh = freshWin === g.id || (winEv && winEv.t && Date.now() - winEv.t < 20000);
    endView = { id: g.id, stage: fresh ? "board" : "over" };
    return endView.stage;
  }
  function endHtml(g, won, resign) {
    const w = g.winner, nm = g.players[w] ? g.players[w].name : "";
    const cs = g.sets[w].slice(0, K().modeOf(g).setsToWin);
    return `<div class="cj-end ${won ? "is-win" : "is-lose"}" role="status" aria-live="polite">
      <div class="cj-end__band"><span class="cj-end__in"><b>GAME SET</b><em>${esc(nm)} 승리${resign ? " · 기권" : ""}</em>${cs.length && !resign ? `<span class="cj-end__sets">${cs.map((c, i) => `<i data-c="${esc(c)}" style="--i:${i}"></i>`).join("")}</span>` : ""}</span></div>
      <button class="cj-end__go" type="button" data-over-show>결과 보기<i aria-hidden="true">›</i></button>
    </div>`;
  }
  // rv: 방 화면(past · stats), rec: { me:{w,l}, other:{w,l}, any }
  function overHtml(g, rv, rec) {
    const me = g.me, op = 1 - me, w = g.winner, won = w === me;
    const name = (s) => (g.players[s] ? g.players[s].name : "");
    const winEv = g.log.slice().reverse().find((e) => e.type === "win");
    const resign = !!(winEv && winEv.byResign);
    if (w != null && endStage(g, winEv) === "board") return endHtml(g, won, resign);
    const need = K().modeOf(g).setsToWin, mine = g.sets[me].length, turns = g.turn ? g.turn.n : 0;
    // 연승: 지난 경기(최근 다섯 판)에서 같은 사람이 이어서 이긴 수 + 이번 판
    const email = g.players[w] && g.players[w].email;
    let streak = 1;
    const past = (rv && rv.past) || [];
    for (let i = past.length - 1; i >= 0; i--) { if (past[i].result === "win" && past[i].winner === email) streak++; else if (past[i].result === "win") break; }
    // 판 요약 한 줄
    const left = Math.max(0, need - mine);
    const reason=g.economy?.reason;
    const sum = reason ? "최종 정산 · "+({sets:"완성 세트",cash:"은행 잔액",buildings:"주택·호텔",props:"부동산 장수",draw:"모든 항목 동점"})[reason] : resign ? (won ? "상대가 기권해서 이겼어요" : "기권으로 끝난 판이에요")
      : won ? `${turns ? turns + "턴 만에 " : ""}${need}세트를 먼저 모았어요`
      : left === 1 ? "한 세트 차이였어요. 아깝다!" : left === 0 ? "둘 다 채웠어요. 아깝다!" : `승리까지 ${left}세트가 모자랐어요`;
    const row = (label, a, b) => `<div><dt>${label}</dt><dd class="${a > b ? "is-top" : ""}">${a}</dd><dd class="${b > a ? "is-top" : ""}">${b}</dd></div>`;
    const props = (s) => g.field[s].reduce((n, x) => n + x.cards.length, 0);
    const money = (s) => K().balance(g,s);
    const mineT = tally && tally.id === g.id, top = mineT && tally.top && tally.top.n >= 3 ? tally.top : null;
    return `<div class="cap-over cj-over ${won ? "is-win" : "is-lose"}${endView && endView.id === g.id && endView.fresh ? " is-fresh" : ""}">${won ? '<i class="cj-over__rays" aria-hidden="true"></i>' : ""}<div class="cj-over__box">
      <div class="cj-over__main">
        <img class="cj-over__crest" src="assets/img/capital/lux/crest.webp" width="520" height="475" alt="" decoding="async">
        <h2 class="cj-over__t">${w==null?"DRAW":won ? "VICTORY" : "DEFEAT"}</h2>
        <p class="cj-over__s">${w==null?"무승부":esc(name(w))+" 승리"}${streak >= 2 ? `<b class="cj-over__streak">${streak}연승</b>` : ""}</p>
        <p class="cj-over__sum">${esc(sum)}</p>
        ${top ? `<p class="cj-over__top">가장 큰 한 방 <b>$${top.n}</b> <span>${esc(top.from === me ? "나" : name(top.from))} → ${esc(top.to === me ? "나" : name(top.to))}</span></p>` : ""}
        <div class="cj-over__race" aria-label="세트 경주 · ${need}세트를 먼저 모으면 승리">
          <p class="cj-over__goal">${need}세트 먼저 모으면 승리</p>
          ${raceRow(g, me, "나", 0)}${raceRow(g, op, name(op), need)}
        </div>
      </div>
      <div class="cj-over__side">
        <dl class="cj-over__stats" aria-label="이 판 숫자">
          <div class="cj-over__head"><dt>이번 판${turns ? ` · ${turns}턴` : ""}</dt><dd>나</dd><dd>${esc(name(op))}</dd></div>
          ${reason ? row("건물",K().score(g,me)[2],K().score(g,op)[2]) : ""}${row("부동산", props(me), props(op))}${row("은행 $", money(me), money(op))}
        </dl>
        ${mineT && (title(me) !== PLAIN || title(op) !== PLAIN) ? `<p class="cj-over__titles"><span><small>나</small>${esc(title(me))}</span><span><small>${esc(name(op))}</small>${esc(title(op))}</span></p>` : ""}
        ${rec && rec.any ? `<div class="cj-over__rec" aria-label="지금까지 전적 · 나 ${rec.me.w}승 · ${esc(name(op))} ${rec.other.w}승"><p class="cj-over__rk">지금까지 전적</p><p class="cj-over__rv"><span>나</span><b>${rec.me.w}</b><small>승</small><em>·</em><b>${rec.other.w}</b><small>승</small><span>${esc(name(op))}</span></p></div>` : ""}
      </div>
      <p class="cj-over__btns"><button class="btn btn--primary" type="button" data-again-play>한 판 더</button><button class="btn btn--ghost" type="button" data-close-play>로비로</button></p>
    </div></div>`;
  }

  JJ.capitalJuice = {
    EMOTES,
    bind(h) { H = h; seen = null; banners.length = 0; bannerBusy = false; endView = null; },
    unbind() { H = null; seen = null; banners.length = 0; },
    see, overHtml, land, endTurn,
    faceOf,
    avatarAttr: ' data-emote-open role="button" tabindex="0" aria-label="감정 표현 보내기"',
  };
})();

