/**
 * CREW MARBLE — 소유권 카드(빈티지 여행 포스터) · 찬스카드 · 시네마틱
 * 카드 그림(card.webp) · 컷신 그림(cine.webp)이 아직 없으면 미니어처로 합성한 임시 화면을 보여 줌(assets.js 의 card · cine)
 */
(function (root) {
  const CM = root.CM, P = CM.places, E = CM.economy, G = CM.engine, A = CM.assets, B = CM.board, M = CM.money;
  const esc = (v) => String(v).replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // 포스터 배경: 하늘 위 · 아래 · 햇살 · 땅
  const SKY = { a1: ["#f6c453", "#fbe7b2", "#d98a2b"], a2: ["#ef8d56", "#fbd9b0", "#a8472f"], b1: ["#e58fb1", "#fbdfe3", "#8b4a78"], b2: ["#8a78c9", "#ecd7ea", "#4e3f86"], c1: ["#9dbf63", "#eef0c4", "#55733a"], c2: ["#c08a5b", "#f6dfb9", "#6f4630"], d1: ["#5ba6de", "#dff0f4", "#2f5f96"], d2: ["#4866b0", "#f3d9b5", "#26396e"], nature: ["#2ba79f", "#d9f0dd", "#176862"], premium: ["#d8534c", "#fde2b8", "#7d2430"] };
  // 장소만의 하늘(시네마틱 · 포스터)
  Object.assign(SKY, { uyuni: ["#4aa8e0", "#ffdcd6", "#7cc4e4"], jungfrau: ["#3f8fd2", "#e3f2fa", "#5f86a8"], "grand-canyon": ["#ef8a4c", "#ffe0ac", "#9c4a2c"], start: ["#8cc8ec", "#ffe3ec", "#7fae62"] });
  const sky = (id, d) => SKY[id] || SKY[P.get(id).group] || d;
  const NIGHT = new Set(["lofoten"]);
  function art(id) {
    const c = A.card(id), p = P.get(id); if (c) return `<img class="po__img" src="${c}" alt="">`;
    const k = NIGHT.has(id) ? ["#0d2350", "#1f5a78", "#0a1838"] : sky(id, 0) || ["#4a78ad", "#f8e6b8", "#24406b"];
    const rays = Array.from({ length: 18 }, (_, i) => { const a = (i * 20 - 5) * Math.PI / 180, b = (i * 20 + 5) * Math.PI / 180; return `M100 168L${(100 + 320 * Math.cos(a)).toFixed(0)} ${(168 + 320 * Math.sin(a)).toFixed(0)}L${(100 + 320 * Math.cos(b)).toFixed(0)} ${(168 + 320 * Math.sin(b)).toFixed(0)}Z`; }).join("");
    const m = A.mini(id), u = "g" + id;
    return `<svg class="po__bg" viewBox="0 0 200 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${k[0]}"/><stop offset=".72" stop-color="${k[1]}"/></linearGradient></defs><rect width="200" height="300" fill="url(#${u})"/>${NIGHT.has(id)
      ? `<g fill="#fff">${Array.from({ length: 34 }, (_, i) => `<circle cx="${(i * 73) % 200}" cy="${(i * 47) % 150}" r="${.5 + (i % 3) * .3}" opacity="${.4 + (i % 4) * .15}"/>`).join("")}</g><g fill="none" stroke-linecap="round" style="filter:blur(5px)"><path d="M-10 120C50 60 90 130 140 70S210 50 220 30" stroke="#4dffb4" stroke-width="22" opacity=".55"/><path d="M-10 90C40 40 100 100 150 45S210 20 220 10" stroke="#6fdcff" stroke-width="14" opacity=".5"/><path d="M10 70C60 20 110 70 170 20" stroke="#c08bff" stroke-width="12" opacity=".45"/></g>`
      : `<path d="${rays}" fill="#fff" opacity=".2"/><circle cx="100" cy="150" r="66" fill="#fff" opacity=".38"/>`}
      <path d="M0 236Q50 214 100 228T200 220V300H0Z" fill="${k[2]}" opacity=".55"/><path d="M0 252Q60 236 120 250T200 244V300H0Z" fill="${k[2]}"/></svg><img class="po__mini" src="${m.src}" alt="">`;
  }
  // 포스터 한 장(이름 포함)
  function poster(id) { const p = P.get(id), n = p.en.length; return `<div class="po" style="--g:${(P.GROUPS[p.group] || { color: "#24406b" }).color}">${art(id)}<div class="po__t"><b style="--n:${Math.max(6, n)}">${esc(p.en)}</b><span>${esc(p.name)}</span></div><i class="po__f"></i></div>`; }

  /* 소유권 카드. mode: info | buy | build | acquire | toll · q: 지금 고를 것(engine 의 pend)
     왼쪽 포스터 | 오른쪽: 이름 · 그룹 현황 → 건설 단계 칸(.bs) → 낼 돈과 통행료(.pay) → 단추. 모양은 css/deed.css
     금액은 모두 engine.js 의 정산 함수(pend 의 cost · quote · due)에서 읽음 — 여기서 따로 계산하지 않음 */
  const LOCK = '<svg class="lk" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10V7.5a5 5 0 0 1 10 0V10" fill="none" stroke="currentColor" stroke-width="2.6"/><rect x="4.5" y="10" width="15" height="11" rx="2.5" fill="currentColor"/></svg>';
  const sideHas = (s, x, seat) => !!s.own[x] && G.teamOf(s, s.own[x].o) === G.teamOf(s, seat);
  // 사거나 지은 뒤의 판(예상 통행료 · 독점 미리 보기)
  const then = (s, i, seat, lv) => Object.assign({}, s, { own: Object.assign({}, s.own, { [i]: { o: seat, lv } }) });
  // 같은 그룹 카드: 가진 사람 얼굴 · 색, 지금 칸은 금테, 주인이 없으면 점선
  function group(s, i) {
    return `<div class="dg">${G.groupTiles(G.place(i).group).map(({ i: x }) => { const o = s.own[x], w = o && s.players[o.o], n = esc(G.place(x).name); return `<span class="${o ? "is-own" : "is-free"}${x === i ? " is-here" : ""}" style="--c:${o ? A.SEATS[o.o].color : "#b9b3a2"}" title="${n}"><img src="${A.card(G.idOf(x)) || A.mini(G.idOf(x)).src}" alt="${n} · ${w ? esc(w.name) : "주인 없음"}">${w ? `<i>${A.face(o.o, w.char)}</i>` : ""}</span>`; }).join("")}</div>`;
  }
  // 그룹 현황 1 / 3. 사면(인수하면) 완성되는 순간은 금색으로
  function progress(s, i, mode, seat) {
    const p = G.place(i), o = s.own[i]; if (p.type === "premium") return "";
    const t = G.groupTiles(p.group).map((x) => x.i), gain = mode === "buy" || mode === "acquire", who = o && !gain ? o.o : seat; if (who == null || !s.players[who]) return "";
    const x = p.type === "city" ? " ×" + E.monopoly.rate : "", n = t.filter((x) => sideHas(s, x, who)).length, full = n === t.length, will = gain && n + (sideHas(s, i, who) ? 0 : 1) === t.length;
    return `<b class="dn${full || will ? " is-full" : ""}">${full ? "독점 완성" + x : mode === "acquire" && will ? "인수하면 독점" + x : `${n} / ${t.length}${will ? ` · 사면 ${p.type === "nature" ? "승리" : "독점" + x}` : ""}`}</b>`;
  }
  /* 금액 띠. x = { cost 낼 돈, base 할인 전 값, toll 통행료, name 낼 돈의 이름, was 지금 통행료 } — 고른 단계가 바뀌면 다시 그림 */
  function money(cash, x) {
    const less = cash - x.cost, off = x.base && x.base > x.cost;
    return `<div class="pay${less < 0 ? " is-short" : ""}">${x.toll == null ? "" : `<p class="pay__t"><small>${x.tname || "예상 통행료"}</small><b>${x.was != null && x.was !== x.toll ? `<s>${M(x.was)}</s>` : ""}${M(x.toll)}</b></p>`}<p><small>내 돈</small><b data-purse>${M(cash)}</b></p><p class="pay__c"><small>${x.name}</small><b>${off ? `<s>${M(x.base)}</s>` : ""}${M(x.cost)}</b>${off ? `<em>${x.offBy || "할인"} −${M(x.base - x.cost)}</em>` : ""}</p><p class="pay__l"><small>${less < 0 ? "모자란 돈" : "남는 돈"}</small><b>${M(Math.abs(less))}</b></p></div>`;
  }
  const GO = { buy: (c) => `${M(c)}에 구매하기`, build: (c) => `${M(c)}에 짓기`, helpAid: (c) => `팀원에게 ${M(c)} 부탁` };
  function deed(s, i, mode, q, seat) {
    const id = G.idOf(i), p = P.get(id), o = s.own[i], own = o && s.players[o.o], me = s.players[seat] || {}, grp = P.GROUPS[p.group], city = p.type === "city", gain = mode === "buy" || mode === "acquire", make = mode === "buy" || mode === "build";
    const head = (more) => `<header><div><h2>${esc(p.name)}<small>${esc(p.mark)}</small></h2><p class="deed__w"><span style="--c:${grp ? grp.color : "#24406b"}">${grp ? esc(grp.name) + (city ? " 그룹" : "") : "특별한 칸"}</span>${more}${own ? `<span class="is-who" style="--c:${A.SEATS[o.o].color}">${esc(own.name)} 소유</span>` : ""}</p></div>${grp ? group(s, i) : ""}</header>`;
    if (!P.buyable(id)) return `<article class="deed">${poster(id)}<div class="deed__r">${head("")}<p class="deed__txt">${esc(SPECIAL[p.type] || "")}</p><footer><button class="bt" data-x>닫기</button></footer></div></article>`;
    const help = q && make ? G.aidOffer(s) : [], can = make && q ? q.lv.filter((x) => me.cash >= x.cost) : [], pick = !make || !q ? null : can.length ? can[mode === "build" ? can.length - 1 : 0] : help.length ? q.lv.find((x) => x.lv === help[0].lv) : null;
    const by = me.char && CM.characters.CHARS[me.char], offBy = by ? by.name + " 할인" : "", view = seat == null || !s.players[seat] ? 0 : seat, lvNow = o ? o.lv : -1;
    const seen = (lv) => { const w = own && !gain ? o.o : view; return G.due(then(s, i, w, lv), i); }; // 그 단계의 통행료(독점 · 인기 · 카드 효과까지)
    const at0 = gain ? then(s, i, view, Math.max(0, lvNow)) : s, why = G.cutsOn(at0, i).length || G.effects(at0, i).some((x) => x.k !== "mono") ? CM.crewUI.tolls(at0, i) : ""; // 독점뿐이면 이름 아래 표시로 충분
    let rows = "";
    if (city) {
      rows = `<div class="bs">${E.levels.map((n, lv) => {
        const r = make && q && q.lv.find((x) => x.lv === lv), cur = lv === lvNow, done = lv < lvNow, lock = !cur && !done && !r && (make || mode === "acquire") && G.lapOf(s, view) < E.unlockLap[lv], aid = r && help.find((x) => x.lv === lv), dim = r && me.cash < r.cost && !aid;
        const c = r || (cur || done ? null : make || mode === "acquire" ? G.quote(s, view, i, lvNow, lv) : { cost: G.invested(i, lv) - (o ? G.invested(i, lvNow) : 0) }), t = seen(lv);
        const tag = cur ? `<em class="bs__k">지금</em>` : lock ? `<em class="bs__k">${LOCK}${E.unlockLap[lv]}바퀴</em>` : aid ? `<em class="bs__k is-aid">지원 ${M(aid.amt)}</em>` : dim ? `<em class="bs__k is-no">${M(r.cost - me.cash)} 부족</em>` : "";
        const inner = `${tag}<span class="bs__p" data-lv="${lv}"><img src="${lv === 4 ? A.mini(id).src : A.building(id, lv, own && !gain ? o.o : view)}" alt=""></span><b class="bs__n">${esc(n)}</b><span class="bs__c${c && c.off ? " is-off" : ""}">${c ? `${o ? "+" : ""}${M(c.cost)}` : ""}</span><span class="bs__t"><small>통행료</small>${M(t)}</span>`;
        return r ? `<label class="bs__i${dim ? " is-dim" : ""}"><input type="radio" name="lv" value="${lv}" aria-label="${esc(n)}" data-cost="${r.cost}" data-base="${r.base || r.cost}" data-toll="${t}"${aid ? ` data-aid="${aid.amt}"` : ""}${dim ? " disabled" : ""}${r === pick ? " checked" : ""}>${inner}</label>` : `<div class="bs__i${cur ? " is-cur" : ""}${lock ? " is-lock" : ""}${done ? " is-done" : ""}">${inner}</div>`;
      }).join("")}</div>`;
    } else { // 관광지: 계단처럼 오르는 통행료. 지금 단계(살 때는 사고 나면 받을 단계)를 표시
      const nat = p.type === "nature", g = nat ? E.nature.growth : E.premium.growthById[id] || E.premium.growth, base = (nat ? E.nature : E.premium).toll[id], top = Math.max(...g), z = own ? s : then(s, i, view, 0);
      const at = nat ? G.sideTiles(z, z.own[i].o).filter((x) => G.place(x).type === "nature").length - 1 : G.premiumStage(z, i);
      rows = `<div class="gr" style="--g:${grp.color}">${g.map((x, k) => `<div class="${k === at ? "is-at" : ""}"><b>${M(Math.round(base * x))}</b><i style="--h:${(x / top * 100).toFixed(0)}%"></i><span>${nat ? k + 1 + "곳" : k + "번" + (k === g.length - 1 ? "+" : "")}</span></div>`).join("")}${nat ? `<div class="is-win"><b>승리</b><i style="--h:100%"></i><span>${g.length + 1}곳</span></div>` : ""}</div><p class="gr__l">${nat ? (s.opt && s.opt.team ? "팀이 가진 자연 관광지가 늘수록" : "가진 자연 관광지가 늘수록") : "통행료를 받을 때마다"} 올라요</p>`;
    }
    const less = q && mode === "acquire" && !q.can && q.canLess, now = make ? pick || (q && q.lv[0]) : null;
    const pay = !q || me.cash == null ? (mode === "info" ? `<div class="pay is-info">${o ? `<p class="pay__t"><small>지금 통행료</small><b>${M(G.due(s, i))}</b></p><p><small>취득한 값</small><b>${M(o.paid == null ? G.invested(i, o.lv) : o.paid)}</b></p>` : `<p class="pay__t"><small>${city ? "땅 통행료" : "통행료"}</small><b>${M(seen(0))}</b></p><p><small>땅값</small><b>${M(G.price(i))}</b></p>`}</div>` : "")
      : now ? money(me.cash, { cost: now.cost, base: now.base, offBy, toll: seen(now.lv), was: mode === "build" ? G.due(s, i) : null, name: "낼 돈" })
      : mode === "acquire" ? money(me.cash, { cost: less ? q.less : q.cost, base: less ? q.cost : 0, offBy: "쿠폰", toll: seen(o.lv), name: "인수 비용" })
      : mode === "toll" ? money(me.cash, { cost: q.amt || 0, name: "통행료" }) : "";
    const first = pick && help.find((x) => x.lv === pick.lv), go = (m) => (first ? `<button class="bt bt--go" data-m="helpAid">${GO.helpAid(first.amt)}</button>` : `<button class="bt bt--go" data-m="${m}" ${pick ? "" : "disabled"}>${pick ? GO[m](pick.cost) : "돈이 모자라요"}</button>`);
    const foot = {
      info: `<button class="bt" data-x>닫기</button>`,
      buy: `<button class="bt" data-m="pass">지나가기</button>${go("buy")}`,
      build: `<button class="bt" data-m="pass">그대로 두기</button>${go("build")}`,
      acquire: `<button class="bt" data-m="pass">지나가기</button>${q && q.canLess ? `<button class="bt" data-m="acquire" ${q.can ? "" : "disabled"}>${M(q.cost)}</button><button class="bt bt--go" data-m="acquireCard">쿠폰 쓰고 ${M(q.less)}</button>` : `<button class="bt bt--go" data-m="acquire">${M(q ? q.cost || 0 : 0)}에 인수하기</button>`}`,
      toll: `<button class="bt" data-m="toll">통행료 ${M(q ? q.amt || 0 : 0)} 내기</button>${q && G.guardOffer(s) != null ? `<button class="bt${q.card ? "" : " bt--go"}" data-m="helpGuard">팀원에게 방어 부탁</button>` : ""}${q && q.card ? `<button class="bt bt--go" data-m="tollCard">${esc(CM.chance.get(q.card).title)}${q.less ? " 쓰고 " + M(q.less) : " 쓰기"}</button>` : ""}`,
    }[mode];
    return `<article class="deed is-${mode}" data-cash="${me.cash || 0}" data-off="${esc(offBy)}"${mode === "build" ? ` data-was="${G.due(s, i)}"` : ""}>${poster(id)}<span class="clk"></span><div class="deed__r">${head(progress(s, i, mode, seat))}${why}${rows}${pay}<footer>${foot}</footer></div></article>`;
  }
  // 단계를 바꾸면 낼 돈 · 남는 돈 · 통행료와 단추 글자가 함께 바뀜
  document.addEventListener("change", (e) => {
    const r = e.target.closest && e.target.closest(".deed input[name=lv]"); if (!r) return;
    const d = r.closest(".deed"), c = +r.dataset.cost, b = d.querySelector(".bt--go"), p = d.querySelector(".pay");
    b.dataset.m = r.dataset.aid ? "helpAid" : d.classList.contains("is-build") ? "build" : "buy"; b.textContent = GO[b.dataset.m](r.dataset.aid ? +r.dataset.aid : c);
    p.outerHTML = money(+d.dataset.cash, { cost: c, base: +r.dataset.base, offBy: d.dataset.off, toll: +r.dataset.toll, was: d.dataset.was ? +d.dataset.was : null, name: "낼 돈" }); d.querySelector(".pay").classList.add("is-new"); if (CM.sound) CM.sound.play("tick", .4);
  });
  const span = (a) => `${M(a[0])}~${M(a[a.length - 1])}원`, SPECIAL = {
    start: `지나거나 도착하면 월급을 받고 바퀴 수가 올라 새 건물이 풀려요. 월급은 바퀴 수에 따라 ${span(E.salary)}이에요.`, resort: `도착하면 쉬어요. 다음 차례에 체크아웃 비용(${span(E.resortFee)})을 내거나 더블이 나오면 나갈 수 있고, ${E.resort.maxTurns}번 쉬면 무료로 나가요.`,
    olympics: "내 도시 한 곳에서 올림픽을 열어 통행료를 올려요. 다른 도시에서 새로 열 때까지 이어져요.", airport: `다음 차례에 항공권(${span(E.airFare)})을 사서 원하는 곳으로 날아가요.`, tax: `가진 현금의 ${E.tax.rate * 100}%를 세금으로 내요. 그 돈은 다음에 도착한 사람이 연말정산으로 모두 돌려받아요. 실제 연말정산을 단순하게 바꾼 게임 규칙이에요.`,
    casino: `황금빛 야경의 도시예요. 바퀴 수에 따라 ${span(E.macau.stake)}을 걸고 두 등불 가운데 불이 켜질 쪽을 맞혀요. 맞히면 ${E.macau.mult.join(" · ")}배까지 이어서 도전할 수 있고, 틀리면 건 돈을 잃어요. 안 하고 지나가도 돼요.`, chance: "카드를 한 장 뒤집어요. 여행길에 무슨 일이 생길까요?",
  };
  const ICON = { bolt: "M13 2L5 13h6l-1 9 9-12h-6z", guard: "M12 3l8 3v5c0 5-3.4 8.4-8 10-4.6-1.6-8-5-8-10V6z", good: "M12 3l2.6 5.6 6 .8-4.4 4.2 1.1 6L12 16.7l-5.3 2.9 1.1-6L3.4 9.4l6-.8z", bad: "M6 8h12v11H6zM9 8V5h6v3M9 12v4M15 12v4", move: "M3 13l18-8-6 16-3-7z", city: "M4 20V9l5-3v14M9 20V4l6 3v13M15 20v-9l5 2v7", event: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M3 12h18M12 3c4 5 4 13 0 18M12 3c-4 5-4 13 0 18" };
  // 찬스카드 24종: 그림(assets.js 의 chance) 위에 이름 · 효과를 게임이 그림. 그림이 없으면 무늬만 있는 임시 바탕
  const KIND = { gain: "good", move: "move", fee: "bad", attack: "bolt", defend: "guard" }, GRADE = { normal: "일반찬스", gold: "황금찬스" };
  const front = (id, cls = "") => { const c = CM.chance.get(id), im = A.chance(id); return `<div class="cf cf--${c.grade} ${cls}" data-kind="${c.kind}">${im ? `<img src="${im}" alt="">` : `<svg class="cf__i" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[KIND[c.kind]]}"/></svg>`}<div class="cf__t"><small>${GRADE[c.grade]}</small><h3>${esc(c.title)}</h3><p>${esc(c.text)}</p></div></div>`; };
  const back = (g) => { const im = A.chance("back-" + g); return `<div class="ch__b ch__b--${g}">${im ? `<img src="${im}" alt="">` : `<i></i><b>CHANCE</b><span>?</span>`}</div>`; };
  // 뽑은 카드: 두께 있는 3D(css/card3d.css). 옆면은 테를 여러 장 겹쳐 만듦
  const EDGE = Array.from({ length: 13 }, (_, i) => `<i class="c3__e" style="--z:${(i / 6 - 1).toFixed(3)}"></i>`).join("");
  function pickCard(id) {
    const c = CM.chance.get(id), im = A.chance(id);
    return `<div class="ch c3 c3--${c.grade}">${c.grade === "gold" ? `<i class="c3__y"></i>` : ""}<i class="c3__s"></i><div class="c3__t"><div class="ch__in">${EDGE}${back(c.grade)}<div class="c3__f"><div class="c3__a cf-k" data-kind="${c.kind}">${im ? `<img src="${im}" alt="">` : `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[KIND[c.kind]]}"/></svg>`}</div><i class="c3__r"></i><i class="c3__l"></i><i class="c3__g"></i><div class="c3__p"><small>${GRADE[c.grade]}</small><h3>${esc(c.title)}</h3><p>${esc(c.text)}</p></div></div></div></div></div>`;
  }
  // 카드 기울이기: 손가락 · 마우스가 있는 쪽으로
  document.addEventListener("pointermove", (e) => {
    const t = !reduce && document.querySelector(".c3 .c3__t"); if (!t) return; const u = e.clientX / innerWidth - .5, v = e.clientY / innerHeight - .5;
    t.style.setProperty("--ry", (u * 26).toFixed(1) + "deg"); t.style.setProperty("--rx", (-v * 20).toFixed(1) + "deg");
  }, { passive: true });
  const chance = (c) => pickCard(c.id);

  /* ---------- 시네마틱 ---------- */
  const el = document.getElementById("cine"); let stop = null;
  function aurora(cv) { // 화면 가득한 오로라 커튼(WebGL 없이 — 작은 캔버스에 그려 부드럽게 키움)
    const W = cv.width = 384, H = cv.height = 216, q = cv.getContext("2d"); let raf = 0;
    // 커튼 한 겹 = [아래 빛깔, 위 빛깔, 위상, 세기, 아래 끝 높이, 길이]
    const L = [["96,255,170", "80,120,255", 0, 1, 128, 104], ["70,240,214", "150,90,255", 2.1, .8, 104, 88], ["120,255,150", "255,90,190", 4.2, .7, 82, 74]];
    (function f(now) {
      q.globalCompositeOperation = "source-over"; q.clearRect(0, 0, W, H); q.globalCompositeOperation = "lighter"; const t = now / 3000;
      L.forEach(([lo, hi, ph, am, by, len]) => { for (let x = -4; x < W; x += 2) {
        const u = x / W, y = by + Math.sin(u * 5.2 + t * .8 + ph) * 22 + Math.sin(u * 12 - t * 1.3 + ph) * 8, ray = .62 + .38 * Math.sin(u * 74 + t * 2.2 + Math.sin(u * 21 + ph) * 3), band = Math.pow(.5 + .5 * Math.sin(u * 7.3 - t * .9 + ph * 2), 1.2), h = len * (.6 + .4 * ray), a = am * .5 * (.18 + .82 * band) * ray;
        const g = q.createLinearGradient(0, y + 5, 0, y - h); g.addColorStop(0, `rgba(${lo},0)`); g.addColorStop(.07, `rgba(${lo},${a})`); g.addColorStop(.3, `rgba(${lo},${a * .5})`); g.addColorStop(.62, `rgba(${hi},${a * .34})`); g.addColorStop(1, `rgba(${hi},0)`); q.fillStyle = g; q.fillRect(x, y - h, 2.6, h + 5);
      } });
      raf = reduce ? 0 : requestAnimationFrame(f);
    })(performance.now());
    return () => cancelAnimationFrame(raf);
  }
  const dots = (n, cls) => Array.from({ length: n }, (_, i) => `<i class="${cls}" style="--x:${(i * 61) % 100};--y:${(i * 37) % 59};--d:${((i * 37) % 50) / 10}s;--s:${.5 + (i % 5) * .18}"></i>`).join("");
  /* 컷신은 영상 없이 그림 한 장 + 코드: 세로 카드 그림은 흐린 배경 + 오른쪽 큰 창으로 천천히 훑음 · 다가가는 카메라 · 빛줄기 · 오로라 · 꽃잎 · 색종이. 그림이 없으면 미니어처로 합성한 장면
     도착(visit)은 따로: 왼쪽 남색 판에 이름 · 가운데에 도착한 사람의 캐릭터 · 오른쪽에 비스듬히 자른 카드 그림이 훑어 내려가고 도장이 찍힘(css/visit.css)
     o: { id, kind: visit | buy | landmark | olympics | depart, title, sub, color, ms } — 누르면 넘어감 */
  const stamp = (en) => `<svg class="vs__stamp" viewBox="0 0 200 200" aria-hidden="true"><defs><path id="vsArc" d="M100 100m-67 0a67 67 0 1 1 134 0a67 67 0 1 1 -134 0"/></defs><g fill="none" stroke="currentColor"><circle cx="100" cy="100" r="93" stroke-width="6"/><circle cx="100" cy="100" r="54" stroke-width="3"/></g><g fill="currentColor"><text textLength="404" lengthAdjust="spacing"><textPath href="#vsArc">${esc(en)} ★ CREW MARBLE ★ </textPath></text><path transform="translate(100 100) rotate(45) scale(2.9) translate(-12 -12)" d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.500z"/></g></svg>`;
  const long = (t) => Math.max(6, ...t.split(" ").map((w) => w.length)); // 가장 긴 낱말 길이 — 글자 크기를 맞춤
  const LEN = { city: 1700, sight: 2300 }; // css/visit.css 의 시각표 길이. 빠르기 · 짧게 설정이면 통째로 빨라짐
  const PETAL = ["osaka", "kyoto"], visit = (o, c, p) => `<div class="vs__pic"><img src="${c.src}" alt="">${o.id === "lofoten" ? "<canvas></canvas>" : `<div class="cine__glow"></div>`}${o.id === "jungfrau" || o.id === "ryokan" ? dots(30, "snow") : PETAL.includes(o.id) ? dots(20, "petal") : ""}</div><i class="vs__edge"></i>${stamp(p.en)}${o.who ? `<img class="vs__who" src="${o.who}" alt="">` : ""}<div class="vs__t" style="--n:${long(p.en)}"><small>${esc(p.mark)}</small><b>${esc(p.en).replace(" ", "<br>")}</b><span>${esc(p.name)}</span></div><i class="vs__wipe"></i>`;
  function cine(o) {
    if (stop) stop();
    return new Promise((ok) => {
      const c = A.cine(o.id), p = P.get(o.id), k = sky(o.id, 0) || ["#4e93cf", "#fbe9c6", "#24406b"], m = A.mini(o.id), night = o.id === "lofoten", mirror = o.id === "uyuni"; let off = null, dead = false;
      el.className = `cine is-${o.kind}${night ? " is-night" : ""}${mirror ? " is-mirror" : ""}${c ? " is-pic" + (c.tall ? " is-tall" : "") : ""}`; el.style.cssText = `--a:${k[0]};--b:${k[1]};--g:${k[2]};--c:${o.color || "#f2c14e"};--ms:${o.ms}ms`; el.hidden = false;
      const own = o.kind === "visit" && c && c.tall ? (p.type === "city" ? "city" : "sight") : null;
      if (own) { el.className = `cine vs is-${own}`; el.style.setProperty("--ms", LEN[own] + "ms"); el.innerHTML = visit(o, c, p); } else
      el.innerHTML = (c ? `<img class="cine__pic" src="${c.src}" alt="">${c.tall ? `<div class="cine__win"><img src="${c.src}" alt=""></div>` : ""}${night ? "<canvas></canvas>" : `<div class="cine__glow"></div>`}` : `<div class="cine__sky"></div>${night ? "<canvas></canvas>" + dots(46, "star") : `<div class="cine__rays"></div><div class="cine__cl"></div><div class="cine__cl cine__cl--2"></div>`}<div class="cine__sea"></div>${mirror ? `<img class="cine__ref" src="${m.src}" alt="">` : ""}<img class="cine__mini" src="${m.src}" alt="">`) + `${o.id === "jungfrau" ? dots(34, "snow") : o.id === "start" ? dots(24, "petal") : ""}${o.kind === "depart" ? `<img class="cine__plane" src="${A.plane}" alt="">` : ""}${o.kind === "landmark" || o.kind === "olympics" ? dots(30, "conf") : ""}<div class="cine__t"><small>${esc(o.sub || "")}</small><b>${esc(o.title || p.en)}</b><span>${esc(o.line || p.name)}</span></div>`;
      if (own && el.getAnimations) el.getAnimations({ subtree: true }).forEach((a) => { a.playbackRate = LEN[own] / o.ms; });
      const cv = el.querySelector("canvas"); if (cv) off = aurora(cv);
      const end = () => { if (dead) return; dead = true; stop = null; clearTimeout(tm); el.removeEventListener("click", end); el.classList.add("is-out"); setTimeout(() => { off && off(); if (!stop) { el.hidden = true; el.innerHTML = ""; } ok(); }, 260); };
      stop = end; el.addEventListener("click", end); const tm = setTimeout(end, o.ms);
    });
  }
  CM.cards = { poster, deed, group, progress, chance, front, cine, esc, SPECIAL };
})(globalThis);
