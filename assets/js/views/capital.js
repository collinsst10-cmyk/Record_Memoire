/**
 * PLAY › MÉMOIRE CAPITAL — 준호 · 조안 2인 실시간 카드 대전 (Part 1 임시 화면, 2026-12-19)
 * ---------------------------------------------------------
 * 판정 · 비공개는 서버(CapitalCore, Code.gs) — 이 화면은 서버가 준 「내 화면」만 그리고 명령을 보냄.
 * 로비(초대 · 수락)는 보통 페이지, 경기는 화면 전체를 덮는 가로 플레이 화면(.cap-play).
 *  - 휴대폰 가로 · 아이패드 가로 · PC 기준. 휴대폰을 세로로 들면 「가로로 돌려 주세요」(아이패드 세로는 device.js 안내)
 *  - 교체 슬롯(최종 그림은 ChatGPT 제작): 카드 뒷면 2:3 assets/img/capital/card-back.webp,
 *    테이블 2:1 assets/img/capital/table.webp — 파일이 없으면 CSS 임시 바탕(capital.css)
 *  - 연출: 새 이벤트를 JJ.capitalFx.emit 으로 넘김(capital-net.js). 이 파일은 글자 알림만.
 * 최종 디자인 전 임시 UI 라 색은 사이트 팔레트 안에서 글자(A~J)로 도시를 구분함.
 */
(function () {
  const esc = (v) => JJ.esc(v == null ? "" : String(v));
  const K = () => CapitalCore;
  const net = () => JJ.capitalNet;
  const POLL = { idle: 4000, play: 1500, hidden: 8000 };
  const ACT_DESC = { buyout: "완성 세트 인수", steal: "미완성 1장 강탈", swap: "미완성 1장 맞교환", no: "공격 막기", debt: "5M 청구", bday: "2M 청구", draw2: "2장 더 뽑기", double: "렌트와 함께 ×2", house: "완성 세트 +3M", hotel: "주택 위 +4M" };
  const REASON = { rent: "임대료", debt: "5M 청구", bday: "2M 청구" };

  let S = null; // 화면 하나의 상태 (mount 마다 새로)

  const card = (id) => K().CARDS[id];
  const colorName = (k) => K().COLORS[k].name;
  const G = () => S && S.rv && S.rv.room && S.rv.room.game;
  const nameOf = (g, s) => (g && g.players[s] ? g.players[s].name : ["준호", "조안"][s]);
  const serverNow = () => Date.now() + (S ? S.offset : 0);
  // 받침에 따라 「로 / 으로」 (ㄹ 받침은 「로」)
  const ro = (w) => { const c = String(w).charCodeAt(String(w).length - 1) - 0xac00; return w + (c >= 0 && c <= 11171 && c % 28 && c % 28 !== 8 ? "으로" : "로"); };
  const sumIds = (ids) => ids.reduce((a, id) => a + card(id).value, 0);

  /* ---------- 카드 그림 (임시) ---------- */
  function sub(c) {
    if (c.kind === "prop") return "임대료 " + K().COLORS[c.color].rent.join("·");
    if (c.kind === "wild") return c.colors === "*" ? "모든 색 · 지불 불가" : c.colors.split("").map(colorName).join(" / ");
    if (c.kind === "rent") return c.colors === "*" ? "모든 색 · 상대 1명" : c.colors.split("").map(colorName).join(" / ");
    if (c.kind === "action") return ACT_DESC[c.act] || "";
    return "은행";
  }
  function face(id, o) {
    const c = card(id), opt = o || {};
    const tag = opt.tag || "button";
    const letter = c.kind === "prop" ? c.color : c.kind === "wild" || c.kind === "rent" ? (c.colors === "*" ? "★" : c.colors) : c.kind === "cash" ? "M" : "!";
    return `<${tag} class="cap-card cap-card--${c.kind}${opt.cls ? " " + opt.cls : ""}" ${tag === "button" ? 'type="button"' : ""} data-card="${id}" data-c="${c.kind === "prop" ? c.color : ""}"${opt.attr || ""} aria-label="${esc(c.name + " " + c.value + "M")}">
      <span class="cap-card__top"><b class="cap-card__l">${esc(letter)}</b><span class="cap-card__v">${c.value}M</span></span>
      <span class="cap-card__n">${esc(c.name)}</span><span class="cap-card__s">${esc(sub(c))}</span></${tag}>`;
  }
  const back = (cls) => `<span class="cap-back${cls ? " " + cls : ""}" aria-hidden="true"></span>`;

  /* ---------- 필드 · 은행 ---------- */
  function groups(g, seat, mine) {
    const gs = g.field[seat];
    if (!gs.length) return `<p class="cap-empty">${mine ? "아직 부동산이 없어요" : "상대 부동산 없음"}</p>`;
    return gs.map((gr) => {
      const size = K().COLORS[gr.color].rent.length;
      return `<div class="cap-grp${gr.complete ? " is-full" : ""}" data-grp="${esc(gr.id)}" data-c="${gr.color}">
        <div class="cap-grp__h"><b>${gr.color}</b><span>${esc(colorName(gr.color))}</span><em>${Math.min(gr.cards.length, size)}/${size} · ${gr.rent}M</em></div>
        <div class="cap-grp__cards">${gr.cards.map((id) => face(id, { cls: "cap-card--mini", attr: mine && card(id).kind === "wild" ? ' data-wild="1"' : "" })).join("")}
        ${gr.house != null ? `<span class="cap-bld">주택</span>` : ""}${gr.hotel != null ? `<span class="cap-bld cap-bld--hotel">호텔</span>` : ""}</div>
      </div>`;
    }).join("");
  }
  function bank(g, seat) {
    const ids = g.bank[seat];
    return `<div class="cap-bank" data-bank="${seat}"><span class="cap-bank__t">은행</span><b>${sumIds(ids)}M</b><span class="cap-bank__n">${ids.length}장</span></div>`;
  }
  function setsDots(g, seat) {
    const n = g.sets[seat].length, need = K().RULES.setsToWin;
    return `<span class="cap-sets" aria-label="완성 세트 ${n}/${need}">${Array.from({ length: need }, (_, i) => `<i class="${i < n ? "is-on" : ""}"></i>`).join("")}</span>`;
  }

  /* ---------- 글자 알림(연출 이벤트 → 한 줄) ---------- */
  function describe(e, g) {
    const n = (s) => nameOf(g, s);
    const cn = (id) => (id != null ? card(id).name : "");
    switch (e.type) {
      case "firstReveal": return `선공 카드 공개 — ${n(0)} ${e.values[e.picks[0]]}M · ${n(1)} ${e.values[e.picks[1]]}M → ${n(e.first)} 선공`;
      case "turn": return `${n(e.seat)}의 ${e.n}번째 턴`;
      case "draw": return `${n(e.seat)} ${e.n}장 뽑음`;
      case "reshuffle": return `버린 덱 ${e.n}장을 섞어 다시 덱으로`;
      case "bank": return `${n(e.seat)} 은행에 ${cn(e.card)} (${card(e.card).value}M)`;
      case "prop": return card(e.card).kind === "wild" ? `${n(e.seat)} ${cn(e.card)} → ${colorName(e.color)}` : `${n(e.seat)} ${colorName(e.color)} 부동산 놓음`;
      case "action": return `${n(e.seat)} ${cn(e.card)}`;
      case "build": return `${n(e.seat)} ${e.act === "house" ? "주택" : "호텔"} 건설`;
      case "attack": return `${n(e.seat)} → ${n(e.target)}: ${cn(e.card)}${e.amount ? " " + e.amount + "M" : ""}${e.doubles && e.doubles.length ? " (×" + Math.pow(2, e.doubles.length) + ")" : ""}`;
      case "defenseResult": return e.answer === "no" ? `${n(e.by)} 거래거부!` : `${n(e.by)} ${e.auto ? "응답 없음 → 수락" : "수락"}`;
      case "cancelled": return `공격이 막혔어요`;
      case "nothingToPay": return `${n(e.seat)} 낼 자산이 없어요`;
      case "payAsk": return `${n(e.from)} → ${n(e.to)} ${e.amount}M 지불 차례`;
      case "pay": return `${n(e.from)} → ${n(e.to)} ${e.total}M 지불 (${e.cards.length}장)`;
      case "steal": return `${n(e.seat)} ${cn(e.card)} 강탈`;
      case "swap": return `${n(e.seat)} ${cn(e.give)} ↔ ${cn(e.take)} 맞교환`;
      case "buyout": return `${n(e.seat)} ${colorName(e.color)} 세트 인수`;
      case "end": return `${n(e.seat)} 턴 끝${e.discarded.length ? " · " + e.discarded.length + "장 버림" : ""}`;
      case "arrange": return `${n(e.seat)} 와일드를 ${colorName(e.color)}로`;
      case "buildingsMoved": return `세트가 깨져 건물이 은행으로`;
      case "win": return `${n(e.seat)} 승리!${e.byResign ? " (상대 기권)" : ""}`;
      case "resign": return `${n(e.seat)} 기권`;
      default: return "";
    }
  }

  /* ---------- 로비 ---------- */
  function lobby() {
    const rv = S.rv;
    const emu = net().mode() === "emu";
    const users = net().emu.users();
    const emuBar = emu ? `<div class="cap-emu calm-card">
        <p><b>연습 모드</b> — ${net().reason() === "server-old" ? "서버 업데이트 전이라" : "미리보기라"} 이 브라우저 안 에뮬레이터로 판정해요. 탭 두 개로 두 사람을 해 볼 수 있어요.</p>
        <div class="cap-row" role="group" aria-label="누구로 할지">${users.map((u, i) => `<button class="btn btn--sm ${net().emu.as() === i ? "btn--primary" : "btn--ghost"}" type="button" data-as="${i}" aria-pressed="${net().emu.as() === i}">${esc(ro(u.name))}</button>`).join("")}</div>
        <button class="btn btn--sm btn--ghost" type="button" data-open-other>새 탭에서 ${esc(ro(users[1 - net().emu.as()].name))} 열기</button>
        <button class="btn btn--sm btn--ghost" type="button" data-emu-reset>연습 기록 지우기</button>
      </div>` : "";
    if (!rv) return `<div class="cap-lobby">${emuBar}<p class="cap-empty">불러오는 중…</p></div>`;
    const r = rv.room;
    let body = "";
    if (!r) body = `<p>상대에게 대전을 신청하면, 상대가 수락하는 순간 시작돼요.</p><button class="btn btn--primary" type="button" data-op="invite">대전 신청 보내기</button>`;
    else if (r.status === "busy") body = `<p>다른 경기가 진행 중이에요.</p>`;
    else if (r.status === "invited" && r.iAmHost) body = `<p>대전 신청을 보냈어요. 상대가 수락하면 바로 시작해요.</p><button class="btn btn--ghost" type="button" data-op="cancel">신청 취소</button>`;
    else if (r.status === "invited") body = `<p><b>${esc(r.names[r.host] || "상대")}</b>님이 대전을 신청했어요.</p><div class="cap-row"><button class="btn btn--primary" type="button" data-op="accept">수락</button><button class="btn btn--ghost" type="button" data-op="decline">거절</button></div>`;
    else if (r.status === "active") body = `<p>경기가 진행 중이에요. 화면을 닫거나 기기를 바꿔도 이어서 할 수 있어요(자동 저장).</p><button class="btn btn--primary" type="button" data-open-play>경기 화면 열기</button>`;
    else if (r.status === "over") {
      const g = r.game;
      body = `<p><b>${esc(nameOf(g, g.winner))}</b> 승리로 끝났어요.</p><div class="cap-row"><button class="btn btn--primary" type="button" data-open-play>마지막 판 보기</button><button class="btn btn--ghost" type="button" data-op="close">닫기</button></div>`;
    }
    const past = (rv.past || []).filter((x) => x.result === "win").slice(-5).reverse();
    return `<div class="cap-lobby">
      <div class="cap-lobby__card calm-card">${body}</div>
      ${emuBar}
      <details class="cap-rules"><summary>규칙 한눈에</summary>
        <p>선공 카드 5장(1~10M 중 서로 다른 금액) 중 각자 1장 → 큰 금액이 선공. 각자 5장으로 시작, 턴마다 2장(빈손이면 5장) 뽑고 0~3장 사용, 턴 끝에 7장 초과는 골라서 버림.
        다른 색 완성 세트 3개를 먼저 모으면 승리. 상대를 공격하면 받는 쪽에게 늘 같은 5초가 주어지고(거래거부로 막기 · 다시 막기), 결과는 5초가 끝나야 공개돼요. 지불은 내가 고른 카드로, 잔돈은 없어요(임시: 은행 먼저).</p>
      </details>
      ${past.length ? `<div class="cap-past"><h3>지난 경기</h3><ul>${past.map((x) => `<li>${new Date(x.at).toLocaleDateString("ko-KR")} · ${esc(x.winner === rv.me.email ? "내가" : "상대가")} 이김 · ${x.turns}턴</li>`).join("")}</ul></div>` : ""}
    </div>`;
  }

  /* ---------- 플레이 화면 ---------- */
  function playHtml() {
    const g = G();
    const me = g.me, op = 1 - me;
    const t = g.turn, myTurn = t && t.seat === me && g.phase === "play";
    const p = g.pending;
    const ended = g.phase === "over";
    const turnText = ended ? `${esc(nameOf(g, g.winner))} 승리` : g.phase === "first" ? "선공 정하기" : myTurn ? `내 차례 · ${t.left}장 더 쓸 수 있어요` : `${esc(nameOf(g, op))} 차례`;
    const backs = Math.min(g.handCount[op], 9);
    const log = g.log.slice(-4).map((e) => describe(e, g)).filter(Boolean).reverse();
    return `
      <div class="cap-top">
        <button class="cap-x" type="button" data-close-play aria-label="경기 화면 닫기">←</button>
        <span class="cap-top__title">MÉMOIRE CAPITAL</span>
        <span class="cap-top__turn${myTurn ? " is-mine" : ""}">${turnText}</span>
        ${net().mode() === "emu" ? `<span class="cap-top__emu">연습 · ${esc(nameOf(g, me))}</span>` : ""}
        <button class="cap-x cap-x--txt" type="button" data-resign${ended ? " hidden" : ""}>기권</button>
      </div>
      <div class="cap-opp">
        <div class="cap-who"><b>${esc(nameOf(g, op))}</b>${setsDots(g, op)}<span class="cap-hand-backs" aria-label="손패 ${g.handCount[op]}장">${Array.from({ length: backs }, () => back("cap-back--xs")).join("")}<em>${g.handCount[op]}</em></span>${bank(g, op)}</div>
        <div class="cap-field">${groups(g, op, false)}</div>
      </div>
      <div class="cap-side">
        <div class="cap-pile"><span class="cap-deck">${back()}<em>${g.deckCount}</em></span>
          <span class="cap-discard">${g.discardTop != null ? face(g.discardTop, { tag: "span", cls: "cap-card--pile" }) : `<span class="cap-card cap-card--none">버린 덱</span>`}<em>${g.discardCount}</em></span></div>
        <button class="cap-end btn btn--primary" type="button" data-end ${myTurn && !p ? "" : "disabled"}>${S.discard ? `${S.discard.size}/${g.hand.length - K().RULES.handLimit}장 버리고 끝` : "턴 끝"}</button>
        ${S.discard ? `<button class="btn btn--ghost cap-end2" type="button" data-discard-cancel>버리기 취소</button>` : ""}
        <ol class="cap-log" aria-live="polite">${log.map((x) => `<li>${esc(x)}</li>`).join("")}</ol>
      </div>
      <div class="cap-mine">
        <div class="cap-who"><b>${esc(nameOf(g, me))}</b>${setsDots(g, me)}${bank(g, me)}</div>
        <div class="cap-field">${groups(g, me, true)}</div>
      </div>
      <div class="cap-hand${S.discard ? " is-discard" : ""}">${g.hand.length ? g.hand.map((id) => face(id, { cls: S.discard && S.discard.has(id) ? "is-picked" : "", attr: " data-hand=\"1\"" })).join("") : `<p class="cap-empty">손패 없음</p>`}</div>
      ${pendingHtml(g)}
      ${g.phase === "first" ? firstHtml(g) : ""}
      ${S.flash ? `<div class="cap-flash" role="status">${esc(S.flash)}</div>` : ""}
      ${ended ? `<div class="cap-over"><div class="cap-over__box"><p class="cap-over__t">${g.winner === me ? "승리했어요!" : `${esc(nameOf(g, g.winner))} 승리`}</p><p>${g.sets[g.winner].map(colorName).join(" · ")}</p><button class="btn btn--primary" type="button" data-close-play>로비로</button></div></div>` : ""}
      <div class="cap-rotate" role="alert"><p>가로로 돌려 주세요</p><span>MÉMOIRE CAPITAL 은 가로 화면에서 해요.</span></div>`;
  }

  function firstHtml(g) {
    const f = g.first;
    return `<div class="cap-first"><div class="cap-first__box">
      <p class="cap-first__t">선공 카드 한 장을 고르세요</p>
      <p class="cap-first__s">1~10M 중 서로 다른 금액 5장 · 둘 다 고르면 함께 공개, 큰 금액이 선공</p>
      <div class="cap-first__row">${Array.from({ length: f.shown }, (_, i) => {
        const mine = f.mine === i, other = f.other === i;
        return `<button class="cap-first__card${mine ? " is-mine" : ""}${other ? " is-other" : ""}" type="button" data-pick="${i}" ${f.mine != null || other ? "disabled" : ""}>${back()}${mine ? "<em>내 선택</em>" : other ? "<em>상대 선택</em>" : ""}</button>`;
      }).join("")}</div>
      <p class="cap-first__s">${f.mine == null ? "" : f.other == null ? "상대가 고르기를 기다리는 중…" : ""}</p>
    </div></div>`;
  }

  function pendingHtml(g) {
    const p = g.pending, me = g.me;
    if (!p) return "";
    if (p.kind === "defense") {
      const a = p.action, w = p.window;
      const what = `${esc(nameOf(g, p.attacker))} → ${esc(nameOf(g, p.target))} · ${esc(card(a.card).name)}${a.amount ? " " + a.amount + "M" : ""}`;
      const iAnswer = w.by === me;
      let acts = "";
      if (iAnswer && !w.answer) {
        const no = g.hand.find((id) => card(id).act === "no");
        acts = `<div class="cap-row">${no != null ? `<button class="btn btn--primary" type="button" data-respond="no" data-card="${no}">거래거부 쓰기</button>` : `<button class="btn" type="button" disabled>거래거부 없음</button>`}<button class="btn btn--ghost" type="button" data-respond="accept">받아들이기</button></div>`;
      } else if (iAnswer) acts = `<p class="cap-def__s">${w.answer === "no" ? "거래거부를 냈어요" : "받아들였어요"} · 5초가 끝나면 함께 공개돼요</p>`;
      else acts = `<p class="cap-def__s">${esc(nameOf(g, w.by))}의 응답 시간 · 5초가 끝나면 결과가 공개돼요</p>`;
      const head = w.idx > 1 ? `${p.nos}번 막힘 · ${iAnswer ? "다시 막을까요?" : "상대가 다시 막을지 고르는 중"}` : iAnswer ? "공격을 받았어요" : "상대 응답 기다리는 중";
      return `<div class="cap-def" data-deadline="${w.deadline}" data-opened="${w.openedAt}"><div class="cap-def__box">
        <p class="cap-def__t">${esc(head)}</p><p class="cap-def__w">${what}</p>
        <div class="cap-timer"><i></i></div><p class="cap-def__sec"><b data-sec>5</b>초</p>${acts}</div></div>`;
    }
    if (p.kind === "pay") {
      if (p.from === me) return `<div class="cap-def cap-def--pay"><div class="cap-def__box"><p class="cap-def__t">${esc(REASON[p.reason] || "지불")} ${p.amount}M 내기</p><p class="cap-def__s">낼 카드를 직접 골라요 · 잔돈 없음 · 은행 먼저</p><button class="btn btn--primary" type="button" data-pay-open>카드 고르기</button></div></div>`;
      return `<div class="cap-def cap-def--pay"><div class="cap-def__box"><p class="cap-def__t">${esc(nameOf(g, p.from))}가 ${p.amount}M 낼 카드를 고르는 중</p></div></div>`;
    }
    return "";
  }

  /* ---------- 카드 누르기 → 할 수 있는 것 ---------- */
  function choices(id) {
    const g = G(), c = card(id), me = g.me, op = 1 - me;
    const out = [];   // [라벨, cmd, 부연]
    const banks = (v) => out.push([`은행에 넣기 · ${v}M`, { t: "play", card: id, as: "bank" }, c.kind === "action" || c.kind === "rent" ? "효과 없이 금액만" : ""]);
    if (c.kind === "prop") out.push([`${colorName(c.color)}에 놓기`, { t: "play", card: id, as: "prop" }]);
    if (c.kind === "wild") (c.colors === "*" ? K().COLOR_KEYS : c.colors.split("")).forEach((k) => out.push([`${colorName(k)}(${k})로 놓기`, { t: "play", card: id, as: "prop", color: k }]));
    if (c.kind === "cash") banks(c.value);
    if (c.kind === "rent") {
      const ks = (c.colors === "*" ? K().COLOR_KEYS : c.colors.split("")).filter((k) => g.field[me].some((x) => x.color === k));
      const dbl = g.hand.filter((d) => card(d).act === "double");
      ks.forEach((k) => {
        const best = Math.max.apply(null, g.field[me].filter((x) => x.color === k).map((x) => x.rent));
        out.push([`${colorName(k)} 임대료 ${best}M 청구`, { t: "play", card: id, as: "action", color: k }]);
        for (let i = 1; i <= Math.min(dbl.length, K().RULES.maxDoubles, g.turn.left - 1); i++) out.push([`${colorName(k)} 임대료 ×${Math.pow(2, i)} = ${best * Math.pow(2, i)}M`, { t: "play", card: id, as: "action", color: k, doubles: dbl.slice(0, i) }, `임대료 2배 ${i}장 함께 (${1 + i}장 사용)`]);
      });
      if (!ks.length) out.push(["청구할 색의 부동산이 없어요", null]);
      banks(c.value);
    }
    if (c.kind === "action") {
      const oppOpen = g.field[op].filter((x) => !x.complete), myOpen = g.field[me].filter((x) => !x.complete);
      if (c.act === "draw2") out.push(["2장 더 뽑기", { t: "play", card: id, as: "action" }]);
      if (c.act === "debt" || c.act === "bday") out.push([`${nameOf(g, op)}에게 ${c.amount}M 청구`, { t: "play", card: id, as: "action" }]);
      if (c.act === "steal") oppOpen.forEach((x) => x.cards.forEach((t) => out.push([`강탈: ${card(t).name} (${colorName(x.color)})`, { t: "play", card: id, as: "action", take: t }])));
      if (c.act === "buyout") g.field[op].filter((x) => x.complete).forEach((x) => out.push([`인수: ${colorName(x.color)} 세트${x.house != null ? " + 건물" : ""}`, { t: "play", card: id, as: "action", group: x.id }]));
      if (c.act === "house" || c.act === "hotel") g.field[me].filter((x) => x.complete && !K().COLORS[x.color].noBuild).forEach((x) => out.push([`${colorName(x.color)} 세트에 ${c.act === "house" ? "주택" : "호텔"}`, { t: "play", card: id, as: "action", group: x.id }]));
      if (c.act === "swap") {
        myOpen.forEach((m) => m.cards.forEach((give) => oppOpen.forEach((x) => x.cards.forEach((take) => out.push([`${card(give).name} 주고 ${card(take).name} 받기`, { t: "play", card: id, as: "action", give, take }])))));
      }
      if (c.act === "no") out.push(["상대 공격을 받을 때 써요", null]);
      if (c.act === "double") out.push(["렌트 카드를 누르면 함께 쓸 수 있어요", null]);
      if (out.length === 0) out.push(["지금 쓸 대상이 없어요", null]);
      banks(c.value);
    }
    return out;
  }

  function openSheet(title, items, note) {
    const d = S.layer.querySelector("[data-dlg]");
    S.sheet = items;
    d.innerHTML = `<div class="cap-sheet"><p class="cap-sheet__t">${esc(title)}</p>${note ? `<p class="cap-sheet__s">${esc(note)}</p>` : ""}
      <div class="cap-sheet__list">${items.map((it, i) => `<button class="cap-opt" type="button" data-opt="${i}" ${it[1] ? "" : "disabled"}><span>${esc(it[0])}</span>${it[2] ? `<em>${esc(it[2])}</em>` : ""}</button>`).join("")}</div>
      <button class="btn btn--ghost" type="button" data-dlg-close>닫기</button></div>`;
    if (!d.open) d.showModal();
  }
  function closeSheet() { const d = S && S.layer && S.layer.querySelector("[data-dlg]"); if (d && d.open) d.close(); if (S) { S.sheet = null; S.paySel = null; } }

  function openPay() {
    const g = G(), p = g.pending, a = p.assets;
    S.paySel = new Set();
    const d = S.layer.querySelector("[data-dlg]");
    const row = (id, where) => `<label class="cap-payrow"><input type="checkbox" data-paycard="${id}"><span>${esc(card(id).name)}</span><em>${card(id).value}M · ${where}</em></label>`;
    d.innerHTML = `<div class="cap-sheet"><p class="cap-sheet__t">${p.amount}M 내기</p>
      <p class="cap-sheet__s">잔돈은 없어요. ${K().RULES.bankFirst ? "은행 카드를 모두 내야 필드 자산을 낼 수 있어요(임시 규칙)." : ""} 자산이 모자라면 전부 내면 돼요.</p>
      <div class="cap-sheet__list">${a.bank.map((id) => row(id, "은행")).join("")}${a.field.map((id) => row(id, "필드")).join("") || ""}</div>
      <p class="cap-paysum">고른 금액 <b data-paysum>0</b>M / ${p.amount}M</p>
      <button class="btn btn--primary" type="button" data-pay-send>내기</button></div>`;
    if (!d.open) d.showModal();
  }

  /* ---------- 명령 보내기 ---------- */
  async function op(name, extra, btn) {
    if (S.busy) return;
    S.busy = true;
    if (btn) btn.disabled = true;
    try {
      const rv = await net().call(name, extra);
      apply(rv);
    } catch (e) {
      if (e.code === "conflict") JJ.toast("화면이 바뀌어서 다시 불러왔어요.");
      else JJ.toast(e.message || "처리하지 못했어요.");
      if (e.view) apply(e.view); else refresh();
    } finally {
      S.busy = false;
      if (btn && btn.isConnected) btn.disabled = false;
    }
  }
  const send = (cmd, btn) => op("cmd", { cmd, ver: G().ver }, btn);

  /* ---------- 받은 화면 적용 · 그리기 ---------- */
  function apply(rv) {
    if (!S || !rv) return;
    S.offset = rv.now - Date.now();
    const g = rv.room && rv.room.game;
    const prev = G();
    S.rv = rv;
    if (g) {
      const fresh = g.log.filter((e) => e.seq > S.lastSeq);
      if (S.lastSeq >= 0 && fresh.length) {
        JJ.capitalFx.emit(fresh, g);
        const rev = fresh.find((e) => e.type === "firstReveal");
        if (rev) flash(describe(rev, g), 3200);
        const def = fresh.filter((e) => e.type === "defenseResult" || e.type === "cancelled").pop();
        if (def && !rev) flash(describe(def, g), 1800);
      }
      S.lastSeq = g.seq;
      if (!prev || prev.ver !== g.ver || prev.pv !== g.pv) {
        if (S.discard && !(g.turn && g.turn.seat === g.me && g.hand.length > K().RULES.handLimit)) S.discard = null;
        const keepPay = S.paySel && g.pending && g.pending.kind === "pay" && g.pending.from === g.me;
        if (!keepPay) closeSheet();
      }
      if (g.pending && g.pending.kind === "pay" && g.pending.from === g.me && S.autoPay !== g.pending.id && S.open) { S.autoPay = g.pending.id; setTimeout(() => S && S.layer && G().pending && openPay(), 0); }
    }
    draw();
    schedule();
  }
  function flash(text, ms) {
    S.flash = text;
    clearTimeout(S.flashT);
    S.flashT = setTimeout(() => { if (S) { S.flash = ""; draw(); } }, ms);
  }
  function draw() {
    if (!S || !S.root.isConnected) return;
    const box = S.root.querySelector("[data-cap-lobby]");
    if (box) box.innerHTML = lobby();
    const g = G();
    const want = !!(g && S.open);
    document.documentElement.classList.toggle("is-capital-play", want);
    if (!want) { if (S.layer) { S.layer.remove(); S.layer = null; } return; }
    if (!S.layer) {
      S.layer = document.createElement("div");
      S.layer.className = "cap-play";
      S.layer.setAttribute("role", "application");
      S.layer.setAttribute("aria-label", "MÉMOIRE CAPITAL 경기 화면");
      S.layer.addEventListener("click", onClick);
      S.layer.addEventListener("change", onChange);
      // 판(main)만 다시 그리고, 고르기 창(dialog)은 그대로 둠
      S.layer.innerHTML = `<div class="cap-play__main"></div><dialog class="cap-dlg" data-dlg></dialog>`;
      document.body.appendChild(S.layer);
    }
    S.layer.querySelector(".cap-play__main").innerHTML = playHtml();
    tickTimer();
  }
  // 방어 창 남은 시간 (서버 시계 기준 · 화면만 움직임)
  function tickTimer() {
    cancelAnimationFrame(S.raf);
    const el = S.layer && S.layer.querySelector(".cap-def[data-deadline]");
    if (!el) return;
    const dl = Number(el.dataset.deadline), op0 = Number(el.dataset.opened), bar = el.querySelector(".cap-timer i"), sec = el.querySelector("[data-sec]");
    const step = () => {
      const left = Math.max(0, dl - serverNow());
      bar.style.transform = `scaleX(${left / (dl - op0)})`;
      sec.textContent = String(Math.ceil(left / 1000));
      if (left > 0) S.raf = requestAnimationFrame(step);
    };
    step();
  }

  /* ---------- 불러오기 주기 ---------- */
  async function refresh() {
    if (!S || S.loading) return;
    S.loading = true;
    try { apply(await net().call("state")); } catch (e) {
      if (S) { S.err = e.message; schedule(); }
    } finally { if (S) S.loading = false; }
  }
  function schedule() {
    if (!S) return;
    clearTimeout(S.timer);
    const g = G();
    let wait = document.hidden ? POLL.hidden : g && S.rv.room.status === "active" ? POLL.play : POLL.idle;
    const p = g && g.pending;
    if (p && p.kind === "defense") wait = Math.min(wait, Math.max(120, p.window.deadline - serverNow() + 150)); // 마감 직후 바로 결과
    S.timer = setTimeout(refresh, wait);
  }

  /* ---------- 입력 ---------- */
  function onClick(e) {
    const t = e.target.closest("button, [data-card]");
    if (!t || !S) return;
    const g = G();
    if (t.matches("[data-close-play]")) { closeSheet(); S.open = false; draw(); return; }
    if (t.matches("[data-dlg-close]")) { closeSheet(); return; }
    if (t.matches("[data-resign]")) {
      if (S.resignArm && Date.now() - S.resignArm < 3000) { S.resignArm = 0; send({ t: "resign" }, t); }
      else { S.resignArm = Date.now(); JJ.toast("한 번 더 누르면 기권해요."); }
      return;
    }
    if (t.matches("[data-pick]")) return send({ t: "pick", slot: Number(t.dataset.pick) }, t);
    if (t.matches("[data-respond]")) {
      const p = g.pending;
      return op("cmd", { cmd: { t: "respond", answer: t.dataset.respond, card: t.dataset.card != null ? Number(t.dataset.card) : undefined, win: p.win } }, t);
    }
    if (t.matches("[data-pay-open]")) return openPay();
    if (t.matches("[data-pay-send]")) { const ids = Array.from(S.paySel || []); S.paySel = null; closeSheet(); return send({ t: "pay", cards: ids }, t); }
    if (t.matches("[data-opt]")) {
      const it = S.sheet && S.sheet[Number(t.dataset.opt)];
      closeSheet();
      if (it && it[1]) send(it[1]);
      return;
    }
    if (t.matches("[data-discard-cancel]")) { S.discard = null; draw(); return; }
    if (t.matches("[data-end]")) {
      const extra = g.hand.length - K().RULES.handLimit;
      if (extra > 0 && !S.discard) { S.discard = new Set(); JJ.toast(`손패가 7장을 넘어요. 버릴 ${extra}장을 골라 주세요.`); draw(); return; }
      if (S.discard) {
        if (S.discard.size !== extra) { JJ.toast(`${extra}장을 골라 주세요.`); return; }
        const ds = Array.from(S.discard); S.discard = null;
        return send({ t: "end", discard: ds }, t);
      }
      return send({ t: "end" }, t);
    }
    const id = t.dataset.card != null ? Number(t.dataset.card) : null;
    if (id == null || !g || g.phase !== "play") return;
    const myTurn = g.turn && g.turn.seat === g.me && !g.pending;
    if (t.dataset.hand) {
      if (S.discard) { S.discard.has(id) ? S.discard.delete(id) : S.discard.add(id); draw(); return; }
      if (!myTurn) return openSheet(card(id).name, [[sub(card(id)) || "카드", null]], "내 차례에 쓸 수 있어요.");
      if (g.turn.left <= 0) return openSheet(card(id).name, [["이번 턴에 3장을 다 썼어요", null]], "턴 끝을 눌러요.");
      return openSheet(`${card(id).name} · ${card(id).value}M`, choices(id), `${g.turn.left}장 더 쓸 수 있어요`);
    }
    if (t.dataset.wild && myTurn) {
      const c = card(id);
      return openSheet(`${c.name} 색 바꾸기`, (c.colors === "*" ? K().COLOR_KEYS : c.colors.split("")).map((k) => [`${colorName(k)}(${k})로`, { t: "arrange", card: id, color: k }, "장 수에 세지 않음"]));
    }
  }
  function onChange(e) {
    const box = e.target.closest("[data-paycard]");
    if (!box || !S.paySel) return;
    const id = Number(box.dataset.paycard);
    box.checked ? S.paySel.add(id) : S.paySel.delete(id);
    const out = S.layer.querySelector("[data-paysum]");
    if (out) out.textContent = String(sumIds(Array.from(S.paySel)));
  }
  function onLobbyClick(e) {
    const t = e.target.closest("button");
    if (!t || !S) return;
    if (t.dataset.as != null) { net().emu.setAs(Number(t.dataset.as)); S.lastSeq = -1; S.rv = null; draw(); refresh(); return; }
    if (t.matches("[data-open-other]")) {
      const u = new URL(location.href); u.searchParams.set("as", String(1 - net().emu.as()));
      window.open(u.toString(), "_blank"); return;
    }
    if (t.matches("[data-emu-reset]")) { net().emu.reset(); S.rv = null; S.lastSeq = -1; refresh(); return; }
    if (t.matches("[data-open-play]")) { S.open = true; draw(); return; }
    if (t.dataset.op) op(t.dataset.op, {}, t);
  }

  JJ.views.capital = {
    title: "MÉMOIRE CAPITAL",
    nav: "play",
    render() {
      return `<section class="cap container pg-sec" data-pg-sec="capital">
        <header class="cap-head"><p class="cap-head__k">PLAY</p><h1 class="cap-head__t">MÉMOIRE CAPITAL</h1>
        <p class="cap-head__s">둘이 각자 기기로 하는 실시간 카드 대전 · 판정은 서버에서</p></header>
        <div data-cap-lobby></div></section>`;
    },
    mount(root) {
      S = { root, rv: null, offset: 0, lastSeq: -1, open: true, busy: false, layer: null, timer: 0, raf: 0, discard: null, sheet: null, paySel: null, flash: "" };
      const onLobby = (e) => onLobbyClick(e);
      root.addEventListener("click", onLobby);
      const onVis = () => { if (!document.hidden) refresh(); else schedule(); };
      document.addEventListener("visibilitychange", onVis);
      const offRemote = net().onRemote(() => refresh());
      draw();
      refresh();
      return () => {
        root.removeEventListener("click", onLobby);
        document.removeEventListener("visibilitychange", onVis);
        offRemote();
        clearTimeout(S.timer); clearTimeout(S.flashT); cancelAnimationFrame(S.raf);
        if (S.layer) S.layer.remove();
        document.documentElement.classList.remove("is-capital-play");
        S = null;
      };
    },
  };
})();
