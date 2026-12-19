/**
 * 추억 부자 (#game) — 준호 · 조안 둘이서 각자 휴대폰으로 하는 카드 게임 (사용자 요청 2026-12-19, v5.0)
 * 규칙은 game-engine.js(JJ.gameEngine), 두 휴대폰 잇기는 game-sync.js(JJ.gameSync), 모양은 game.css
 * 화면은 영역 하나(한 화면): 상대 줄 · 상대 세트 → 가운데(차례 · 더미 · 기록) → 내 세트 → 내 손 카드
 * 손 카드를 누르면 아래 시트에서 「은행에 넣기 · 세트에 놓기 · 쓰기」를 고름. 상대 행동에 대한 대답 · 내기 · 버리기는 손 카드 위 판
 */
window.JJ = window.JJ || {};
JJ.views = JJ.views || {};

JJ.views.game = (function () {
  const E = JJ.gameEngine;
  const S = () => JJ.gameSync;
  const esc = (v) => JJ.esc(String(v == null ? "" : v));
  const C = E.CARDS, SETS = E.SETS;
  const SEAT_KEY = "jj.game.seat";

  /* ---------- 그림 (가는 선 아이콘) ---------- */
  const ICON = {
    cafe: '<path d="M5 9.5h11.5V14a5 5 0 0 1-5 5H10a5 5 0 0 1-5-5zM16.5 11H18a2.3 2.3 0 0 1 0 4.6h-1.8M8.5 3.5v3M13 3.5v3"/>',
    walk: '<path d="M12 21v-7M12 14c-4 0-6-2.6-6-5.5C6 5.5 8.7 3 12 3s6 2.5 6 5.5S16 14 12 14ZM9.5 10.5 12 13l2.5-2.5"/>',
    eats: '<path d="M7 3.5v6.5M4.5 3.5v4a2.5 2.5 0 0 0 5 0v-4M7 10v10.5M17 20.5V3.5c-2.2 1-3.5 3.5-3.5 7v3h3.5"/>',
    knit: '<circle cx="11" cy="12" r="7.5"/><path d="M5 8c4 .5 8 4 9.5 10.5M8.5 5c4.5 1 8 4.5 9.5 9.5M4 14.5c2.5 0 5 1.7 6 5"/>',
    trip: '<rect x="4" y="7.5" width="16" height="12" rx="2"/><path d="M9 7.5V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5v2M4 12.5h16"/>',
    sea: '<path d="M3 15c2 0 2-1.5 4.5-1.5S10 15 12 15s2-1.5 4.5-1.5S19 15 21 15M3 19c2 0 2-1.5 4.5-1.5S10 19 12 19s2-1.5 4.5-1.5S19 19 21 19M8 11V5l7 3-7 3"/>',
    date: '<path d="M4 8.5V6.5A1.5 1.5 0 0 1 5.5 5h13A1.5 1.5 0 0 1 20 6.5v2a2.5 2.5 0 0 0 0 5v2a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 15.5v-2a2.5 2.5 0 0 0 0-5ZM14 5v12"/>',
    home: '<path d="M4 11 12 4l8 7M6 9.5V20h12V9.5M10 20v-5h4v5"/>',
    money: '<rect x="3.5" y="6.5" width="17" height="11" rx="2"/><circle cx="12" cy="12" r="2.6"/>',
    action: '<path d="M13 3 5 13.5h6L10 21l8-10.5h-6z"/>',
    rent: '<path d="M4 11 12 4l8 7M6 9.5V20h12V9.5M12 11.5v6M10 13.2c0-1 .9-1.7 2-1.7s2 .6 2 1.4c0 1.8-4 1-4 2.8 0 .8.9 1.4 2 1.4s2-.7 2-1.7"/>',
    wild: '<path d="M12 3.5 14.4 9l5.6.5-4.3 3.7 1.3 5.6L12 15.9 7 18.8l1.3-5.6L4 9.5 9.6 9z"/>',
  };
  const icon = (k) => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${ICON[k] || ""}</svg>`;
  const colorsOf = (c) => (c.colors === "any" ? E.COLORS : c.colors);

  /* ---------- 카드 한 장 ---------- */
  function cardHTML(id, o) {
    const c = C[id];
    o = o || {};
    const sel = o.sel ? " is-selected" : "";
    const attr = `${o.tag === "div" ? "" : `type="button"`} data-card="${esc(id)}"${o.sel ? ' aria-pressed="true"' : ""}`;
    const tag = o.tag || "button";
    const val = c.v ? `<span class="gc__v">${c.v}만</span>` : "";
    let inner = "", cls = "gc--" + c.t;
    if (c.t === "money") {
      inner = `${val}<span class="gc__big">${c.v}<small>만</small></span><span class="gc__kind">돈</span>`;
    } else if (c.t === "prop") {
      const set = SETS[c.color];
      inner = `${val}<span class="gc__band" data-set="${c.color}">${icon(c.color)}${esc(set.name)}</span>
        <span class="gc__name">${esc(c.name)}</span>
        <span class="gc__rent">${set.rent.map((r, i) => `<span><i>${i + 1}${i + 1 === set.size ? "✓" : ""}</i>${r}만</span>`).join("")}</span>`;
    } else if (c.t === "wild") {
      const cs = colorsOf(c);
      inner = `${val}<span class="gc__band gc__band--multi">${cs.map((k) => `<span data-set="${k}"></span>`).join("")}</span>
        <span class="gc__icon">${icon("wild")}</span><span class="gc__name">${esc(c.name)}</span>
        <span class="gc__text">${c.colors === "any" ? "아무 세트에나 놓아요" : cs.map((k) => SETS[k].name).join(" · ")}</span>`;
    } else if (c.t === "rent") {
      const cs = colorsOf(c);
      inner = `${val}<span class="gc__band gc__band--multi">${cs.map((k) => `<span data-set="${k}"></span>`).join("")}</span>
        <span class="gc__icon">${icon("rent")}</span><span class="gc__name">임대료</span>
        <span class="gc__text">${c.colors === "any" ? "아무 세트" : cs.map((k) => SETS[k].name).join(" · ")}</span>`;
    } else {
      inner = `${val}<span class="gc__kind">행동</span><span class="gc__icon">${icon("action")}</span><span class="gc__name">${esc(c.name)}</span>`;
    }
    return `<${tag} class="gc ${cls}${sel}" ${attr} aria-label="${esc(label(id))}">${inner}</${tag}>`;
  }
  function label(id) {
    const c = C[id];
    if (c.t === "money") return `돈 ${c.v}만`;
    if (c.t === "prop") return `${SETS[c.color].name} 세트 장소 ${c.name}, ${c.v}만`;
    if (c.t === "wild") return `${c.name} (${colorsOf(c).map((k) => SETS[k].name).join(", ")})${c.v ? `, ${c.v}만` : ""}`;
    if (c.t === "rent") return `임대료 카드 (${c.colors === "any" ? "아무 세트" : colorsOf(c).map((k) => SETS[k].name).join(", ")}), ${c.v}만`;
    return `행동 카드 ${c.name}, ${c.v}만`;
  }
  const backs = (n) => `<span class="gm-backs" aria-label="손에 카드 ${n}장">${Array.from({ length: Math.min(n, 9) }, () => '<i></i>').join("")}<b>${n}</b></span>`;

  /* ---------- 세트 칩 ---------- */
  function setChips(p, side) {
    const ks = E.COLORS.filter((k) => (p.sets[k] || []).length);
    if (!ks.length) return `<p class="gm-empty">${side === "me" ? "장소 카드를 내면 여기에 세트가 생겨요" : "아직 놓은 장소가 없어요"}</p>`;
    return ks.map((k) => {
      const n = p.sets[k].length, set = SETS[k], full = E.isFull(p, k);
      const ex = (p.extra[k] || []).map((id) => (C[id].act === "hotel" ? "케이크" : "꽃다발"));
      return `<button type="button" class="gm-set${full ? " is-full" : ""}" data-set="${k}" data-side="${side}" aria-label="${esc(`${set.name} 세트 ${n}/${set.size}${full ? " 완성" : ""}, 임대료 ${E.rentOf(p, k)}만`)}">
        <span class="gm-set__band">${icon(k)}</span>
        <span class="gm-set__name">${esc(set.name)}</span>
        <span class="gm-set__dots">${Array.from({ length: Math.max(n, set.size) }, (_, i) => `<i class="${i < n ? "on" : ""}"></i>`).join("")}</span>
        <span class="gm-set__rent">${E.rentOf(p, k)}만${ex.length ? ` · ${ex.join("·")}` : ""}</span>
      </button>`;
    }).join("");
  }
  function stats(p) {
    return `은행 <b>${E.bankTotal(p)}만</b> · 세트 <b>${E.fullSets(p).length}/${E.WIN}</b>`;
  }

  /* ---------- 대기 · 대답 판 ---------- */
  function actText(s, pd) {
    const a = pd.act;
    if (a.kind === "rent") return `${SETS[a.color].name} 임대료 ${a.amount}만${a.double ? "(두 배)" : ""}`;
    if (a.kind === "pay") return `${a.amount}만`;
    if (a.kind === "sly") return `「${C[a.take].name}」 가져가기`;
    if (a.kind === "swap") return `「${C[a.give].name}」 ↔ 「${C[a.take].name}」 바꾸기`;
    if (a.kind === "break") return `${SETS[a.color].name} 세트 통째로 가져가기`;
    return "";
  }
  function panel(s, me, ui) {
    const them = 1 - me, N = s.names, pd = s.pending;
    if (s.phase === "over") {
      const win = s.winner === me;
      return `<div class="gm-panel gm-panel--over"><p class="gm-panel__big">${win ? "이겼어요!" : `${esc(N[s.winner])} 승리!`}</p>
        <p>${esc(E.josa(`${N[s.winner]}이(가) 추억 세트 ${E.WIN}개를 먼저 모았어요.`))}</p>
        <button type="button" class="btn btn--primary" data-do="new">한 판 더</button></div>`;
    }
    if (pd && pd.kind === "respond") {
      if (pd.wait !== me) return `<div class="gm-panel gm-panel--wait"><span class="gm-spin" aria-hidden="true"></span>${esc(N[pd.wait])}의 대답을 기다리는 중… <small>${esc(actText(s, pd))}</small></div>`;
      const nos = s.p[me].hand.filter((id) => C[id].act === "no");
      const first = !pd.chain.length;
      const head = first
        ? E.josa(`${N[pd.by]}이(가) 「${C[pd.card].name}」을(를) 냈어요`)
        : E.josa(pd.blocked ? `${N[them]}이(가) 「미안, 안 돼」로 막았어요` : `${N[them]}이(가) 막은 걸 되돌렸어요`);
      const yes = pd.blocked ? "그대로 두기" : first ? "받아들이기" : "받아들이기";
      return `<div class="gm-panel gm-panel--ask" role="alertdialog" aria-label="대답하기"><p class="gm-panel__big">${esc(head)}</p>
        <p class="gm-panel__sub">${esc(actText(s, pd))}</p>
        <div class="gm-panel__btns">
          <button type="button" class="btn btn--primary" data-do="accept">${yes}</button>
          ${nos.length ? `<button type="button" class="btn btn--secondary gm-no" data-do="no" data-id="${nos[0]}">${pd.blocked ? "다시 막기" : "미안, 안 돼"} <small>${nos.length}장</small></button>` : ""}
        </div></div>`;
    }
    if (pd && pd.kind === "pay") {
      if (pd.wait !== me) return `<div class="gm-panel gm-panel--wait"><span class="gm-spin" aria-hidden="true"></span>${esc(E.josa(N[pd.wait] + "이(가)"))} 낼 카드를 고르는 중… <small>${pd.amount}만</small></div>`;
      const p = s.p[me], all = E.assets(p);
      const sum = E.worth(ui.pay.filter((id) => all.includes(id)));
      const short = E.worth(all) < pd.amount;
      const ok = short ? ui.pay.length >= all.filter((id) => C[id].v > 0).length : sum >= pd.amount;
      return `<div class="gm-panel gm-panel--pay"><p class="gm-panel__big">${pd.amount}만을 내야 해요</p>
        <p class="gm-panel__sub">${short ? "가진 게 모자라요 — 값이 있는 카드를 모두 내요." : "은행 돈이나 세트의 장소를 골라 주세요. 거스름돈은 없어요."}</p>
        <div class="gm-pick">${all.map((id) => cardHTML(id, { sel: ui.pay.includes(id) })).join("")}</div>
        <div class="gm-panel__btns"><span class="gm-sum">고른 금액 <b>${sum}만</b></span><button type="button" class="btn btn--primary" data-do="pay" ${ok ? "" : "disabled"}>내기</button></div></div>`;
    }
    if (s.phase === "discard" && s.turn === me) {
      const need = s.p[me].hand.length - E.HAND_MAX;
      return `<div class="gm-panel gm-panel--pay"><p class="gm-panel__big">손에 ${E.HAND_MAX}장만 남겨요</p>
        <p class="gm-panel__sub">아래 손 카드에서 버릴 카드 ${need}장을 눌러 주세요.</p>
        <div class="gm-panel__btns"><span class="gm-sum">${ui.drop.length}/${need}장</span><button type="button" class="btn btn--primary" data-do="discard" ${ui.drop.length === need ? "" : "disabled"}>버리기</button></div></div>`;
    }
    return "";
  }

  /* ---------- 화면 전체 ---------- */
  function board(s, me, ui) {
    const them = 1 - me, N = s.names, P = s.p[me], O = s.p[them];
    const myTurn = s.turn === me && s.phase === "play" && !s.pending;
    const left = E.PLAYS - s.plays;
    const last = s.log.slice(-1)[0];
    let status;
    if (s.phase === "over") status = "게임 끝";
    else if (s.pending || s.phase === "discard") status = s.turn === me ? "내 차례" : `${N[them]}의 차례`;
    else if (myTurn) status = `내 차례 · 낼 수 있는 카드 ${left}장`;
    else status = `${N[them]}의 차례`;
    return `
      <div class="gm-side gm-side--them">
        <div class="gm-who"><span class="gm-dot${ui.online ? " is-on" : ""}" title="${ui.online ? "접속 중" : "접속 안 함"}"></span><b>${esc(N[them])}</b>${backs(O.hand.length)}</div>
        <div class="gm-stats">${stats(O)}</div>
      </div>
      <div class="gm-sets gm-sets--them">${setChips(O, "them")}</div>

      <div class="gm-mid${myTurn ? " is-mine" : ""}">
        <div class="gm-pile" aria-label="뽑을 카드 ${s.deck.length}장"><span class="gm-pile__deck">${s.deck.length}</span><span>더미</span></div>
        <div class="gm-turn">
          <p class="gm-turn__who">${esc(status)}${myTurn ? `<span class="gm-plays" aria-hidden="true">${Array.from({ length: E.PLAYS }, (_, i) => `<i class="${i < s.plays ? "used" : ""}"></i>`).join("")}</span>` : ""}</p>
          <button type="button" class="gm-turn__log" data-do="log">${last ? esc(last.text) : ""}</button>
        </div>
        ${myTurn ? `<button type="button" class="btn btn--primary gm-end" data-do="end">차례 끝</button>` : `<button type="button" class="icon-btn gm-menu" data-do="menu" aria-label="게임 메뉴"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="5.5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="18.5" cy="12" r="1.2"/></svg></button>`}
      </div>

      <div class="gm-sets gm-sets--me">${setChips(P, "me")}</div>
      <div class="gm-side gm-side--me">
        <div class="gm-who"><b>나 · ${esc(N[me])}</b></div>
        <div class="gm-stats">${stats(P)}</div>
        ${myTurn ? `<button type="button" class="gm-link" data-do="menu">게임 메뉴</button>` : ""}
      </div>
      ${panel(s, me, ui)}
      <div class="gm-hand${s.phase === "discard" && s.turn === me ? " is-dropping" : ""}" aria-label="내 손 카드 ${P.hand.length}장">
        ${P.hand.length ? P.hand.map((id) => cardHTML(id, { sel: ui.drop.includes(id) })).join("") : '<p class="gm-empty">손에 카드가 없어요 — 다음 차례에 5장을 뽑아요</p>'}
      </div>`;
  }

  function lobby(seatName, hasGame) {
    return `<div class="gm-lobby">
      <p class="gm-lobby__eyebrow">JUNHO &amp; JOAN · CARD GAME</p>
      <h1 class="gm-lobby__title">추억 부자</h1>
      <p class="gm-lobby__lead">우리가 다닌 곳을 장소 카드로 모아<br>서로 다른 추억 세트 ${E.WIN}개를 먼저 완성하면 이겨요.</p>
      <div class="gm-lobby__cards" aria-hidden="true">${["c16", "c9", "c56", "c87"].map((id) => C[id] ? cardHTML(id, { tag: "div" }) : "").join("")}</div>
      <div class="gm-lobby__btns">
        <button type="button" class="btn btn--primary" data-do="new">${hasGame ? "새 게임 시작" : "게임 시작"}</button>
        <button type="button" class="btn btn--secondary" data-do="rules">규칙 보기</button>
      </div>
      <p class="gm-lobby__me">나는 <b>${esc(seatName)}</b> · 상대가 이 메뉴를 열면 같은 판에서 만나요</p>
    </div>`;
  }

  function rulesHTML() {
    const sets = E.COLORS.map((k) => `<li><span class="gm-swatch" data-set="${k}">${icon(k)}</span><b>${esc(SETS[k].name)}</b> ${SETS[k].size}장 · 임대료 ${SETS[k].rent.join(" → ")}만<br><small>${SETS[k].places.map(esc).join(" · ")}</small></li>`).join("");
    const acts = [];
    Object.values(C).forEach((c) => { if (c.t === "action" && !acts.some((a) => a.name === c.name)) acts.push(c); });
    return `<h2 class="gm-sheet__title">추억 부자 규칙</h2>
      <ol class="gm-rules">
        <li>처음에 5장씩 받고, 내 차례가 오면 2장을 뽑아요(손이 비었으면 5장).</li>
        <li>한 차례에 카드를 <b>${E.PLAYS}장까지</b> 내요 — 돈 · 행동 카드는 은행에 넣거나, 장소 카드는 세트에 놓거나, 행동 카드를 써요.</li>
        <li>차례가 끝날 때 손에는 ${E.HAND_MAX}장까지만 남겨요.</li>
        <li>내야 할 때는 은행 돈이나 세트의 장소로 내요(손 카드 X). 거스름돈은 없어요.</li>
        <li>서로 다른 추억 세트 <b>${E.WIN}개</b>를 먼저 완성하면 이겨요.</li>
        <li>만능 장소는 내 차례에 세트를 눌러 다른 색으로 옮길 수 있어요(낸 카드로 세지 않음).</li>
      </ol>
      <h3 class="gm-sheet__sub">추억 세트</h3><ul class="gm-rules gm-rules--sets">${sets}</ul>
      <h3 class="gm-sheet__sub">행동 카드</h3><ul class="gm-rules">${acts.map((a) => `<li><b>${esc(a.name)}</b> (${a.v}만) — ${esc(a.text)}</li>`).join("")}
      <li><b>임대료</b> — ${esc(C[Object.keys(C).find((id) => C[id].t === "rent")].text)}</li></ul>`;
  }

  /* ---------- 카드 시트 (손 카드 · 세트를 눌렀을 때) ---------- */
  function cardSheet(s, me, id) {
    const c = C[id], P = s.p[me], O = s.p[1 - me];
    const myTurn = s.turn === me && s.phase === "play" && !s.pending;
    const left = E.PLAYS - s.plays;
    const can = myTurn && left > 0;
    const parts = [];
    const bankBtn = `<button type="submit" class="btn btn--secondary" data-do="bank">은행에 넣기 · ${c.v}만</button>`;
    const radio = (name, value, text, sub, checked) => `<label class="gm-opt"><input type="radio" name="${name}" value="${esc(value)}"${checked ? " checked" : ""} required><span class="gm-opt__box">${text}${sub ? `<small>${sub}</small>` : ""}</span></label>`;
    const propLabel = (pid, owner) => {
      const k = E.whereColor(owner, pid);
      return [`「${esc(C[pid].name)}」`, `${esc(SETS[k].name)} 세트 ${owner.sets[k].length}/${SETS[k].size}`];
    };
    const takeable = (owner) => E.COLORS.filter((k) => (owner.sets[k] || []).length && !E.isFull(owner, k)).flatMap((k) => owner.sets[k]);

    if (!myTurn) parts.push(`<p class="gm-note">${s.phase === "over" ? "게임이 끝났어요." : "내 차례에 낼 수 있어요."}</p>`);
    else if (!left) parts.push(`<p class="gm-note">이번 차례에 낼 수 있는 카드를 다 냈어요. 만능 장소 옮기기 · 차례 끝만 할 수 있어요.</p>`);

    if (c.t === "money") {
      if (can) parts.push(bankBtn);
    } else if (c.t === "prop") {
      if (can) parts.push(`<button type="submit" class="btn btn--primary" data-do="place" data-color="${c.color}">${esc(SETS[c.color].name)} 세트에 놓기</button>`);
      parts.push(`<p class="gm-note">장소 카드는 은행에 넣을 수 없어요. 돈으로 낼 때는 ${c.v}만으로 셈해요.</p>`);
    } else if (c.t === "wild") {
      if (can) parts.push(`<div class="gm-opts">${colorsOf(c).map((k, i) => radio("color", k, `<span class="gm-swatch" data-set="${k}">${icon(k)}</span>${esc(SETS[k].name)}`, `${(P.sets[k] || []).length}/${SETS[k].size}`, i === 0)).join("")}</div>
        <button type="submit" class="btn btn--primary" data-do="place">세트에 놓기</button>`);
      if (!c.v) parts.push(`<p class="gm-note">어디든 추억은 돈 가치가 없어 은행에 넣을 수 없어요.</p>`);
    } else if (c.t === "rent") {
      const ks = colorsOf(c).filter((k) => (P.sets[k] || []).length);
      const dbl = P.hand.find((x) => C[x].act === "double");
      if (can && ks.length) parts.push(`<div class="gm-opts">${ks.map((k, i) => radio("color", k, `<span class="gm-swatch" data-set="${k}">${icon(k)}</span>${esc(SETS[k].name)}`, `${E.rentOf(P, k)}만 받기`, i === 0)).join("")}</div>
        ${dbl && left >= 2 ? `<label class="gm-check"><input type="checkbox" name="double" value="${dbl}"> 「두 배로!」 함께 내기 <small>2장으로 셈</small></label>` : ""}
        <button type="submit" class="btn btn--primary" data-do="act">${esc(s.names[1 - me])}에게 임대료 받기</button>`);
      else if (can) parts.push(`<p class="gm-note">${colorsOf(c).map((k) => SETS[k].name).join(" · ")} 세트에 장소가 있어야 받을 수 있어요.</p>`);
      if (can) parts.push(bankBtn);
    } else {
      // 행동 카드
      let use = "";
      const a = c.act;
      if (a === "draw" || a === "bday" || a === "debt") use = `<button type="submit" class="btn btn--primary" data-do="act">쓰기</button>`;
      else if (a === "sly") {
        const list = takeable(O);
        use = list.length ? `<div class="gm-opts">${list.map((pid, i) => radio("take", pid, ...propLabel(pid, O), i === 0)).join("")}</div><button type="submit" class="btn btn--primary" data-do="act">가져오기</button>`
          : `<p class="gm-note">${esc(s.names[1 - me])}에게 가져올 수 있는 장소가 없어요(완성된 세트는 안 돼요).</p>`;
      } else if (a === "swap") {
        const mine = takeable(P), theirs = takeable(O);
        use = mine.length && theirs.length ? `<p class="gm-label">내가 줄 장소</p><div class="gm-opts">${mine.map((pid, i) => radio("give", pid, ...propLabel(pid, P), i === 0)).join("")}</div>
          <p class="gm-label">받을 장소</p><div class="gm-opts">${theirs.map((pid, i) => radio("take", pid, ...propLabel(pid, O), i === 0)).join("")}</div><button type="submit" class="btn btn--primary" data-do="act">바꾸기</button>`
          : `<p class="gm-note">서로 완성되지 않은 세트에 장소가 있어야 바꿀 수 있어요.</p>`;
      } else if (a === "break") {
        const ks = E.fullSets(O);
        use = ks.length ? `<div class="gm-opts">${ks.map((k, i) => radio("color", k, `<span class="gm-swatch" data-set="${k}">${icon(k)}</span>${esc(SETS[k].name)} 세트`, `${O.sets[k].length}장`, i === 0)).join("")}</div><button type="submit" class="btn btn--primary" data-do="act">통째로 가져오기</button>`
          : `<p class="gm-note">${esc(s.names[1 - me])}에게 완성한 세트가 없어요.</p>`;
      } else if (a === "house" || a === "hotel") {
        const ks = E.fullSets(P).filter((k) => !E.NO_EXTRA.includes(k)).filter((k) => {
          const ex = P.extra[k] || [], h = ex.some((x) => C[x].act === "house"), t = ex.some((x) => C[x].act === "hotel");
          return a === "house" ? !h : h && !t;
        });
        use = ks.length ? `<div class="gm-opts">${ks.map((k, i) => radio("color", k, `<span class="gm-swatch" data-set="${k}">${icon(k)}</span>${esc(SETS[k].name)} 세트`, `임대료 ${E.rentOf(P, k)} → ${E.rentOf(P, k) + (a === "hotel" ? 4 : 3)}만`, i === 0)).join("")}</div><button type="submit" class="btn btn--primary" data-do="act">올리기</button>`
          : `<p class="gm-note">${a === "house" ? "완성한 세트가 있어야 올릴 수 있어요." : "꽃다발을 올린 세트가 있어야 해요."}</p>`;
      } else if (a === "no") use = `<p class="gm-note">${esc(E.josa(s.names[1 - me] + "이(가)"))} 나에게 행동 카드를 쓰면 막을 수 있어요. 그때 저절로 물어봐요.</p>`;
      else if (a === "double") use = `<p class="gm-note">임대료 카드를 낼 때 함께 고를 수 있어요.</p>`;
      if (can) parts.push(use, bankBtn);
      else if (a === "no" || a === "double") parts.push(use);
    }
    return `<form class="gm-sheet__form" data-card="${esc(id)}" method="dialog">
      <div class="gm-sheet__card">${cardHTML(id, { tag: "div" })}<p class="gm-sheet__desc">${esc(c.text || (c.t === "prop" ? `${SETS[c.color].name} 세트 · ${SETS[c.color].size}장이면 완성` : c.t === "money" ? "은행에 넣어 두고 낼 때 써요." : c.t === "wild" ? "고른 세트의 장소로 셈해요." : ""))}</p></div>
      <div class="gm-sheet__acts">${parts.join("")}</div>
      <p class="gm-err" role="alert"></p>
    </form>`;
  }

  function setSheet(s, me, side, k) {
    const owner = s.p[side === "me" ? me : 1 - me];
    const myTurn = s.turn === me && s.phase === "play" && !s.pending;
    const ids = owner.sets[k] || [], ex = owner.extra[k] || [];
    const set = SETS[k];
    const wilds = side === "me" && myTurn ? ids.filter((id) => C[id].t === "wild" && colorsOf(C[id]).some((x) => x !== k)) : [];
    return `<div class="gm-sheet__form">
      <h2 class="gm-sheet__title"><span class="gm-swatch" data-set="${k}">${icon(k)}</span>${esc(side === "me" ? "내" : s.names[1 - me])} ${esc(set.name)} 세트 ${ids.length}/${set.size}${E.isFull(owner, k) ? " · 완성" : ""}</h2>
      <p class="gm-note">지금 임대료 ${E.rentOf(owner, k)}만 · 장수별 ${set.rent.join(" → ")}만</p>
      <div class="gm-pick gm-pick--view">${ids.concat(ex).map((id) => cardHTML(id, { tag: "div" })).join("")}</div>
      <p class="gm-err" role="alert"></p>
      ${wilds.map((id) => `<p class="gm-label">만능 장소 옮기기 <small>낸 카드로 세지 않아요</small></p><div class="gm-panel__btns">${colorsOf(C[id]).filter((x) => x !== k).map((x) => `<button type="button" class="btn btn--secondary" data-do="recolor" data-id="${id}" data-color="${x}"><span class="gm-swatch" data-set="${x}">${icon(x)}</span>${esc(SETS[x].name)}로</button>`).join("")}</div>`).join("")}
    </div>`;
  }

  /* ---------- 내 자리 (준호 0 · 조안 1) ---------- */
  function seatOf() {
    const q = new URLSearchParams(location.search).get("as");
    if (S().local && (q === "0" || q === "1")) return Number(q);
    const name = ((JJ.cloud.user() || {}).name || "").trim();
    const has = (i) => name && [JJ.config.people[i], (JJ.config.peopleEn || [])[i]].some((n) => n && name.toLowerCase().includes(n.toLowerCase()));
    if (has(0)) return 0;
    if (has(1)) return 1;
    const saved = localStorage.getItem(SEAT_KEY);
    return saved === "0" || saved === "1" ? Number(saved) : null;
  }

  return {
    title: "추억 부자",
    nav: "game",
    render() {
      return `<section class="gm pg-sec pg-sec--fill" data-pg-sec="추억 부자" aria-label="추억 부자 카드 게임">
          <div class="gm-root pg-fill" data-gm><p class="gm-loading">게임판을 펼치는 중…</p></div>
        </section>
        <dialog class="gm-sheet" data-gm-sheet aria-label="카드"><button type="button" class="icon-btn gm-sheet__close" data-close aria-label="닫기"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button><div data-gm-body></div></dialog>`;
    },
    mount(root) {
      const box = root.querySelector("[data-gm]");
      const sheet = root.querySelector("[data-gm-sheet]");
      const sheetBody = sheet.querySelector("[data-gm-body]");
      const html = document.documentElement;
      html.classList.add("is-game");
      let me = seatOf();
      let room = null;          // { rev, state }
      let ui = { pay: [], drop: [], online: false };
      let lastSeq = null, busy = false, armed = 0, sheetFor = null, offPresence = null;
      const names = () => JJ.config.people.slice(0, 2);

      function draw() {
        if (!S().ready) {
          box.innerHTML = `<div class="gm-lobby"><h1 class="gm-lobby__title">추억 부자</h1><p class="gm-lobby__lead">두 휴대폰을 잇는 게임 서버(Firebase) 설정이 아직 없어요.<br>설정을 마치면 바로 함께 할 수 있어요.</p><button type="button" class="btn btn--secondary" data-do="rules">규칙 미리 보기</button></div>`;
          return;
        }
        if (me == null) {
          box.innerHTML = `<div class="gm-lobby"><h1 class="gm-lobby__title">추억 부자</h1><p class="gm-lobby__lead">이 휴대폰은 누구의 자리인가요?</p><div class="gm-lobby__btns">${names().map((n, i) => `<button type="button" class="btn btn--secondary" data-do="seat" data-seat="${i}">${esc(n)}</button>`).join("")}</div></div>`;
          return;
        }
        const s = room && room.state;
        if (!s || !ui.board) { box.innerHTML = lobby(names()[me], !!s); return; }
        box.innerHTML = board(s, me, ui);
      }
      function redrawSheet() {
        if (!sheetFor || !room || !(sheetFor.card || sheetFor.set)) return;
        sheetBody.innerHTML = sheetFor.card ? cardSheet(room.state, me, sheetFor.card) : setSheet(room.state, me, sheetFor.side, sheetFor.set);
      }
      function openSheet(what) {
        sheetFor = what;
        sheetBody.innerHTML = what.rules ? rulesHTML() : what.menu ? menuHTML() : "";
        if (!what.rules && !what.menu) redrawSheet();
        if (!sheet.open) sheet.showModal();
      }
      function menuHTML() {
        const s = room && room.state;
        return `<div class="gm-sheet__form"><h2 class="gm-sheet__title">게임 메뉴</h2>
          <div class="gm-menu-list">
            <button type="button" class="btn btn--secondary" data-do="rules">규칙 보기</button>
            <button type="button" class="btn btn--secondary" data-do="log-full">지난 기록 보기</button>
            ${s ? `<button type="button" class="btn btn--secondary gm-danger" data-do="new">이 판 그만두고 새 게임 <small>두 번 눌러 확인</small></button>` : ""}
          </div></div>`;
      }
      function logHTML() {
        const s = room.state;
        return `<div class="gm-sheet__form"><h2 class="gm-sheet__title">지난 기록</h2><ol class="gm-log">${s.log.slice().reverse().map((l) => `<li class="${l.who === me ? "is-me" : l.who === 1 - me ? "is-them" : ""}">${esc(l.text)}</li>`).join("")}</ol></div>`;
      }

      async function send(mv) {
        if (busy) return;
        busy = true;
        try {
          await S().move(me, mv);
          if (sheet.open) sheet.close();
        } catch (e) {
          const msg = e.message || "할 수 없는 수예요.";
          const err = sheet.open && sheetBody.querySelector(".gm-err");
          if (err) err.textContent = msg; else JJ.toast(msg);
        } finally { busy = false; }
      }

      function onRoom(r) {
        const prev = room && room.state;
        room = r;
        const s = r && r.state;
        if (s) {
          ui.board = true;
          // 상대가 둔 수 알림 (처음 열 때는 제외)
          if (lastSeq != null) {
            const fresh = s.log.filter((l) => l.n > lastSeq && l.who === 1 - me);
            if (fresh.length) JJ.toast(fresh[fresh.length - 1].text);
          }
          lastSeq = s.log.length ? s.log[s.log.length - 1].n : 0;
          // 판이 바뀌면 고르던 것 정리
          if (!s.pending || s.pending.kind !== "pay" || s.pending.wait !== me) ui.pay = [];
          if (s.phase !== "discard") ui.drop = [];
          ui.pay = ui.pay.filter((id) => E.assets(s.p[me]).includes(id));
          ui.drop = ui.drop.filter((id) => s.p[me].hand.includes(id));
          if (prev && prev.startedAt !== s.startedAt) { ui.pay = []; ui.drop = []; }
        } else ui.board = false;
        draw();
        if (sheet.open && sheetFor && (sheetFor.card || sheetFor.set)) {
          // 손에서 사라진 카드 시트는 닫음
          if (sheetFor.card && !(s && s.p[me].hand.includes(sheetFor.card))) sheet.close();
          else redrawSheet();
        }
      }

      const onClick = (e) => {
        const t = e.target.closest("[data-do], [data-card], [data-set][data-side]");
        if (!t || !root.contains(t)) return;
        const s = room && room.state;
        const d = t.dataset.do;
        if (d === "seat") { me = Number(t.dataset.seat); localStorage.setItem(SEAT_KEY, String(me)); start(); draw(); return; }
        if (d === "rules") { openSheet({ rules: true }); return; }
        if (d === "menu") { openSheet({ menu: true }); return; }
        if (d === "log" || d === "log-full") { if (s) { sheetFor = { log: true }; sheetBody.innerHTML = logHTML(); if (!sheet.open) sheet.showModal(); } return; }
        if (d === "new") {
          if (s && s.phase !== "over" && Date.now() - armed > 3000) { armed = Date.now(); t.classList.add("is-armed"); JJ.toast("한 번 더 누르면 지금 판을 끝내고 새로 시작해요."); return; }
          armed = 0;
          if (sheet.open) sheet.close();
          S().reset(names(), me).catch((er) => JJ.toast(er.message));
          return;
        }
        if (!s) return;
        if (d === "end") return send({ t: "end" });
        if (d === "accept") return send({ t: "accept" });
        if (d === "no") return send({ t: "no", id: t.dataset.id });
        if (d === "pay") return send({ t: "pay", ids: ui.pay });
        if (d === "discard") return send({ t: "discard", ids: ui.drop });
        if (d === "recolor") return send({ t: "recolor", id: t.dataset.id, color: t.dataset.color });
        if (t.dataset.side) { openSheet({ set: t.dataset.set, side: t.dataset.side }); return; }
        const id = t.dataset.card;
        if (!id || t.closest(".gm-sheet")) return;
        // 내기 고르기 · 버리기 고르기
        if (t.closest(".gm-pick") && s.pending && s.pending.kind === "pay") {
          ui.pay = ui.pay.includes(id) ? ui.pay.filter((x) => x !== id) : ui.pay.concat(id);
          draw();
          return;
        }
        if (t.closest(".gm-hand") && s.phase === "discard" && s.turn === me) {
          const need = s.p[me].hand.length - E.HAND_MAX;
          if (ui.drop.includes(id)) ui.drop = ui.drop.filter((x) => x !== id);
          else if (ui.drop.length < need) ui.drop = ui.drop.concat(id);
          draw();
          return;
        }
        if (t.closest(".gm-hand")) openSheet({ card: id });
      };
      const onSubmit = (e) => {
        const f = e.target.closest(".gm-sheet__form[data-card]");
        if (!f) return;
        e.preventDefault();
        const btn = e.submitter;
        const fd = new FormData(f);
        const id = f.dataset.card, d = btn && btn.dataset.do;
        if (d === "bank") return send({ t: "bank", id });
        if (d === "place") return send({ t: "place", id, color: btn.dataset.color || fd.get("color") });
        if (d === "act") return send({ t: "act", id, color: fd.get("color") || undefined, take: fd.get("take") || undefined, give: fd.get("give") || undefined, double: fd.get("double") || undefined });
      };
      const onClose = () => { sheetFor = null; };
      const onSheetClick = (e) => {
        if (e.target === sheet || e.target.closest("[data-close]")) sheet.close();
      };

      let offWatch = null;
      function start() {
        if (offWatch || me == null || !S().ready) return;
        offWatch = S().watch(onRoom, (e) => { box.innerHTML = `<div class="gm-lobby"><h1 class="gm-lobby__title">추억 부자</h1><p class="gm-lobby__lead">게임 서버에 연결하지 못했어요.<br><small>${esc(e && e.message || "")}</small></p><button type="button" class="btn btn--secondary" data-do="retry">다시 연결</button></div>`; offWatch = null; });
        offPresence = S().presence(me, (on) => { ui.online = on; if (room && room.state) draw(); });
      }
      const onRetry = (e) => { if (e.target.closest('[data-do="retry"]')) { start(); } };

      root.addEventListener("click", onClick);
      root.addEventListener("click", onRetry);
      sheet.addEventListener("submit", onSubmit);
      sheet.addEventListener("click", onSheetClick);
      sheet.addEventListener("close", onClose);
      draw();
      start();

      return () => {
        html.classList.remove("is-game");
        root.removeEventListener("click", onClick);
        root.removeEventListener("click", onRetry);
        sheet.removeEventListener("submit", onSubmit);
        sheet.removeEventListener("click", onSheetClick);
        sheet.removeEventListener("close", onClose);
        if (offWatch) offWatch();
        if (offPresence) offPresence();
        if (sheet.open) sheet.close();
      };
    },
  };
})();
