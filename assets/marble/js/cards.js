/**
 * CREW MARBLE — 소유권 카드(빈티지 여행 포스터) · 찬스카드 · 시네마틱
 * 카드 그림(card.webp)이 아직 없으면 미니어처로 합성한 임시 화면을 보여 줌(assets.js 의 card)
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
  // 우주맵의 특별한 칸 · 모서리: 햇살 그림 대신 별밤에 그 칸의 그림
  function space(id, k) {
    const wide = A.slot("info-" + k), f = wide || A.slot("floor-" + k), film = !f && CM.spaceUI && CM.spaceUI.ART[k];
    return `<svg class="po__bg" viewBox="0 0 200 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><radialGradient id="gs-${id}" cx=".5" cy=".42" r=".8"><stop offset="0" stop-color="#3a3fae"/><stop offset=".55" stop-color="#1c2070"/><stop offset="1" stop-color="#0b0d33"/></radialGradient></defs><rect width="200" height="300" fill="url(#gs-${id})"/><g fill="#fff">${Array.from({ length: 46 }, (_, i) => `<circle cx="${(i * 73) % 200}" cy="${(i * 101) % 300}" r="${.5 + (i % 3) * .35}" opacity="${.35 + (i % 4) * .15}"/>`).join("")}</g></svg>${f ? `<img class="po__img" style="object-position:${wide ? 86 : 50}% 0" src="${f}" alt="">` : film ? `<span class="po__film">${CM.spaceUI.art(k, id === "sp-worm2" ? 1 : 0)}</span>` : `<img class="po__mini" src="${A.mini(id).src}" alt="">`}`;
  }
  function art(id) {
    const c = A.card(id), p = P.get(id); if (c) return `<img class="po__img" src="${c}" alt="">`;
    if (CM.maps.now === "space") return space(id, p.type);
    const k = NIGHT.has(id) ? ["#0d2350", "#1f5a78", "#0a1838"] : sky(id, 0) || ["#4a78ad", "#f8e6b8", "#24406b"];
    const rays = Array.from({ length: 18 }, (_, i) => { const a = (i * 20 - 5) * Math.PI / 180, b = (i * 20 + 5) * Math.PI / 180; return `M100 168L${(100 + 320 * Math.cos(a)).toFixed(0)} ${(168 + 320 * Math.sin(a)).toFixed(0)}L${(100 + 320 * Math.cos(b)).toFixed(0)} ${(168 + 320 * Math.sin(b)).toFixed(0)}Z`; }).join("");
    const m = A.mini(id), u = "g" + id;
    return `<svg class="po__bg" viewBox="0 0 200 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${k[0]}"/><stop offset=".72" stop-color="${k[1]}"/></linearGradient></defs><rect width="200" height="300" fill="url(#${u})"/>${NIGHT.has(id)
      ? `<g fill="#fff">${Array.from({ length: 34 }, (_, i) => `<circle cx="${(i * 73) % 200}" cy="${(i * 47) % 150}" r="${.5 + (i % 3) * .3}" opacity="${.4 + (i % 4) * .15}"/>`).join("")}</g><g fill="none" stroke-linecap="round" style="filter:blur(5px)"><path d="M-10 120C50 60 90 130 140 70S210 50 220 30" stroke="#4dffb4" stroke-width="22" opacity=".55"/><path d="M-10 90C40 40 100 100 150 45S210 20 220 10" stroke="#6fdcff" stroke-width="14" opacity=".5"/><path d="M10 70C60 20 110 70 170 20" stroke="#c08bff" stroke-width="12" opacity=".45"/></g>`
      : `<path d="${rays}" fill="#fff" opacity=".2"/><circle cx="100" cy="150" r="66" fill="#fff" opacity=".38"/>`}
      <path d="M0 236Q50 214 100 228T200 220V300H0Z" fill="${k[2]}" opacity=".55"/><path d="M0 252Q60 236 120 250T200 244V300H0Z" fill="${k[2]}"/></svg><img class="po__mini" src="${m.src}" alt="">`;
  }
  // 포스터 한 장(이름 포함)
  function poster(id) { const p = P.get(id), n = p.en.length; return `<div class="po" style="--g:${((g) => g.deep || g.color)(P.GROUPS[p.group] || { color: "#24406b" })}">${art(id)}<div class="po__t"><b style="--n:${Math.max(6, n)}">${esc(p.en)}</b><span>${esc(p.name)}</span></div><i class="po__f"></i></div>`; }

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
  /* 금액 띠. x = { cost 낼 돈(할인된 값만 · 할인 전 값은 적지 않음), toll 통행료, name 낼 돈의 이름, was 지금 통행료 } — 고른 단계가 바뀌면 다시 그림 */
  function money(cash, x) {
    const less = cash - x.cost;
    return `<div class="pay${less < 0 ? " is-short" : ""}">${x.toll == null ? "" : `<p class="pay__t"><small>${x.tname || "예상 통행료"}</small><b>${x.was != null && x.was !== x.toll ? `<s>${M(x.was)}</s>` : ""}${M(x.toll)}</b></p>`}<p><small>내 돈</small><b data-purse>${M(cash)}</b></p><p class="pay__c"><small>${x.name}</small><b>${M(x.cost)}</b></p><p class="pay__l"><small>${less < 0 ? "모자란 돈" : "남는 돈"}</small><b>${M(Math.abs(less))}</b></p></div>`;
  }
  const GO = { buy: (c) => `${M(c)}에 구매하기`, build: (c) => `${M(c)}에 짓기`, mate: (c) => `${M(c)}에 지어 주기`, helpAid: (c) => `팀원에게 ${M(c)} 부탁` };
  function deed(s, i, mode, q, seat) {
    const id = G.idOf(i), p = P.get(id), o = s.own[i], own = o && s.players[o.o], me = s.players[seat] || {}, grp = P.GROUPS[p.group], city = p.type === "city", gain = mode === "buy" || mode === "acquire", make = mode === "buy" || mode === "build";
    const head = (more) => `<header><div><h2>${esc(p.name)}<small>${esc(p.mark)}</small></h2><p class="deed__w"><span style="--c:${grp ? grp.color : "#24406b"}">${grp ? esc(grp.name) + (city ? " " + CM.maps.unit() : "") : p.film ? "상상" : "특별한 칸"}</span>${more}${own ? `<span class="is-who" style="--c:${A.SEATS[o.o].color}">${q && q.mate != null ? "팀원 " : ""}${esc(own.name)} 소유</span>` : ""}</p></div>${grp ? group(s, i) : ""}</header>`;
    if (!P.buyable(id)) return `<article class="deed">${poster(id)}<div class="deed__r">${head("")}${p.type === "tax" && s.pot ? `<p class="potn"><i class="cn"></i>쌓인 세금 <b>${M(s.pot)}</b></p>` : ""}<p class="deed__txt">${esc(typeof SPECIAL[p.type] === "function" ? SPECIAL[p.type](s) : SPECIAL[p.type] || "")}</p><footer><button class="bt" data-x>닫기</button></footer></div></article>`;
    const help = q && make ? G.aidOffer(s) : [], can = make && q ? q.lv.filter((x) => me.cash >= x.cost) : [], pick = !make || !q ? null : can.length ? can[mode === "build" ? can.length - 1 : 0] : help.length ? q.lv.find((x) => x.lv === help[0].lv) : null;
    const view = seat == null || !s.players[seat] ? 0 : seat, lvNow = o ? o.lv : -1;
    const seen = (lv) => { const w = own && !gain ? o.o : view; return G.due(then(s, i, w, lv), i); }; // 그 단계의 통행료(독점 · 인기 · 카드 효과까지)
    const at0 = gain ? then(s, i, view, Math.max(0, lvNow)) : s, why = G.cutsOn(at0, i).length || G.effects(at0, i).some((x) => !["mono", "storm", "heat"].includes(x.k)) ? CM.crewUI.tolls(at0, i) : ""; // 독점뿐이면 이름 아래 표시로 충분
    let rows = "";
    if (city) {
      rows = `<div class="bs" style="--n:${E.steps().length}">${E.steps().map((lv) => { const n = E.step("levels")[lv];
        const r = make && q && q.lv.find((x) => x.lv === lv), cur = lv === lvNow, done = lv < lvNow, late = G.lapOf(s, view) < E.step("unlockLap")[lv], lock = !cur && !done && !r && (make || mode === "acquire") && (late || !G.ready(lvNow, lv)), aid = r && help.find((x) => x.lv === lv), dim = r && me.cash < r.cost && !aid;
        const c = r || (cur || done ? null : make || mode === "acquire" ? G.quote(s, view, i, lvNow, lv) : { cost: G.invested(i, lv) - (o ? G.invested(i, lvNow) : 0) }), t = seen(lv);
        const tag = cur ? `<em class="bs__k">지금</em>` : lock ? `<em class="bs__k">${LOCK}${G.ready(lvNow, lv) ? E.step("unlockLap")[lv] + "바퀴" : E.step("levels")[E.step("landmarkAfter")].split(" ")[0] + " 먼저"}</em>` : aid ? `<em class="bs__k is-aid">지원 ${M(aid.amt)}</em>` : dim ? `<em class="bs__k is-no">${M(r.cost - me.cash)} 부족</em>` : "";
        const inner = `${tag}<span class="bs__p" data-lv="${lv}"><img src="${lv === 4 ? A.mini(id).src : A.building(id, lv, own && !gain ? o.o : view)}" alt=""></span><b class="bs__n">${esc(n)}</b><span class="bs__c${c && c.off ? " is-off" : ""}">${c ? `${o ? "+" : ""}${M(c.cost)}` : ""}</span><span class="bs__t"><small>통행료</small>${M(t)}</span>`;
        return r ? `<label class="bs__i${dim ? " is-dim" : ""}"><input type="radio" name="lv" value="${lv}" aria-label="${esc(n)}" data-cost="${r.cost}" data-toll="${t}"${aid ? ` data-aid="${aid.amt}"` : ""}${dim ? " disabled" : ""}${r === pick ? " checked" : ""}>${inner}</label>` : `<div class="bs__i${cur ? " is-cur" : ""}${lock ? " is-lock" : ""}${done ? " is-done" : ""}">${inner}</div>`;
      }).join("")}</div>`;
    } else { // 관광지: 계단처럼 오르는 통행료. 지금 단계(살 때는 사고 나면 받을 단계)를 표시
      const nat = p.type === "nature", g = nat ? E.nature.growth : E.premium.growthById[CM.maps.key(id)] || E.premium.growth, base = (nat ? E.nature : E.premium).toll[CM.maps.key(id)], top = Math.max(...g), z = own ? s : then(s, i, view, 0);
      const at = nat ? G.sideTiles(z, z.own[i].o).filter((x) => G.place(x).type === "nature").length - 1 : G.premiumStage(z, i);
      rows = `<div class="gr" style="--g:${grp.color}">${g.map((x, k) => `<div class="${k === at ? "is-at" : ""}"><b>${M(Math.round(base * x))}</b><i style="--h:${(x / top * 100).toFixed(0)}%"></i><span>${nat ? k + 1 + "곳" : k + "번" + (k === g.length - 1 ? "+" : "")}</span></div>`).join("")}${nat ? `<div class="is-win"><b>승리</b><i style="--h:100%"></i><span>${g.length + 1}곳</span></div>` : ""}</div><p class="gr__l">${nat ? (s.opt && s.opt.team ? "팀이 가진 자연 관광지가 늘수록" : "가진 자연 관광지가 늘수록") : "통행료를 받을 때마다"} 올라요</p>`;
    }
    const less = q && mode === "acquire" && !q.can && q.canLess, now = make ? pick || (q && q.lv[0]) : null;
    const pay = !q || me.cash == null ? (mode === "info" ? `<div class="pay is-info">${o ? `<p class="pay__t"><small>지금 통행료</small><b>${M(G.due(s, i))}</b></p><p><small>취득한 값</small><b>${M(o.paid == null ? G.invested(i, o.lv) : o.paid)}</b></p>` : `<p class="pay__t"><small>${city ? "땅 통행료" : "통행료"}</small><b>${M(seen(0))}</b></p><p><small>땅값</small><b>${M(G.price(i))}</b></p>`}</div>` : "")
      : now ? money(me.cash, { cost: now.cost, toll: seen(now.lv), was: mode === "build" ? G.due(s, i) : null, name: "낼 돈" })
      : mode === "acquire" ? money(me.cash, { cost: less ? q.less : q.cost, toll: seen(o.lv), name: q.up ? `인수 비용 · 웃돈 ${Math.round(q.up * 100)}%` : "인수 비용" })
      : mode === "toll" ? money(me.cash, { cost: q.amt || 0, name: "통행료" }) : "";
    const first = pick && help.find((x) => x.lv === pick.lv), go = (m) => (first ? `<button class="bt bt--go" data-m="helpAid">${GO.helpAid(first.amt)}</button>` : `<button class="bt bt--go" data-m="${m}" ${pick ? "" : "disabled"}>${pick ? GO[q.mate == null ? m : "mate"](pick.cost) : "돈이 모자라요"}</button>`);
    const foot = {
      info: `<button class="bt" data-x>닫기</button>`,
      buy: `<button class="bt" data-m="pass">지나가기</button>${go("buy")}`,
      build: `<button class="bt" data-m="pass">그대로 두기</button>${go("build")}`,
      acquire: `<button class="bt" data-m="pass">지나가기</button>${q && q.canLess ? `<button class="bt" data-m="acquire" ${q.can ? "" : "disabled"}>${M(q.cost)}</button><button class="bt bt--go" data-m="acquireCard">쿠폰 쓰고 ${M(q.less)}</button>` : `<button class="bt bt--go" data-m="acquire">${M(q ? q.cost || 0 : 0)}에 인수하기</button>`}`,
      toll: `<button class="bt" data-m="toll">통행료 ${M(q ? q.amt || 0 : 0)} 내기</button>${q && G.guardOffer(s) != null ? `<button class="bt${q.card ? "" : " bt--go"}" data-m="helpGuard">팀원에게 방어 부탁</button>` : ""}${q && q.card ? `<button class="bt bt--go" data-m="tollCard">${esc(CM.chance.get(q.card).title)}${q.less ? " 쓰고 " + M(q.less) : " 쓰기"}</button>` : ""}${q && q.umb ? `<button class="bt bt--go" data-m="tollUmb">${CM.stall.name("umbrella")}로 막기</button>` : ""}${q && q.slip ? `<button class="bt bt--go" data-dodge="0">${CM.stall.name("slip")}로 피하기</button>` : ""}`,
    }[mode];
    return `<article class="deed is-${mode}${q && q.mate != null ? " is-mate" : ""}" data-cash="${me.cash || 0}"${mode === "build" ? ` data-was="${G.due(s, i)}"` : ""}>${poster(id)}<span class="clk"></span><div class="deed__r">${head(progress(s, i, mode, seat))}${CM.spaceUI ? CM.spaceUI.line(s, i) : ""}${why}${rows}${pay}<footer>${foot}</footer></div></article>`;
  }
  // 단계를 바꾸면 낼 돈 · 남는 돈 · 통행료와 단추 글자가 함께 바뀜
  document.addEventListener("change", (e) => {
    const r = e.target.closest && e.target.closest(".deed input[name=lv]"); if (!r) return;
    const d = r.closest(".deed"), c = +r.dataset.cost, b = d.querySelector(".bt--go"), p = d.querySelector(".pay");
    b.dataset.m = r.dataset.aid ? "helpAid" : d.classList.contains("is-build") ? "build" : "buy"; b.textContent = GO[d.classList.contains("is-mate") ? "mate" : b.dataset.m](r.dataset.aid ? +r.dataset.aid : c);
    p.outerHTML = money(+d.dataset.cash, { cost: c, toll: +r.dataset.toll, was: d.dataset.was ? +d.dataset.was : null, name: "낼 돈" }); d.querySelector(".pay").classList.add("is-new"); if (CM.sound) CM.sound.play("tick", .4);
  });
  const film = (k, t) => `${t} 「진짜는?」 ${CM.space.REAL[k]}`; // 우주맵의 영화 칸
  const span = (a) => `${M(a[0])}~${M(a[a.length - 1])}원`, SPECIAL = {
    // 우주맵(js/space.js)
    scope: () => `화성부터 바깥쪽의 안개 낀 천체 하나를 골라 발견하고, 원하면 제값에 살 수 있어요. 큰 거울로 희미한 빛을 모아요. 태양 쪽은 볼 수 없어서 수성, 금성, 지구, 달은 못 봐요. 고를 곳이 없으면 ${M(E.space.empty)}을 받아요.`,
    swing: () => `새총처럼 꾹 눌렀다 놓으면 그 세기만큼 ${E.space.swing[0]}~${E.space.swing[1]}칸을 바로 날아가요. 보이저 2호도 목성과 토성 곁을 스치며 빨라졌어요.`,
    voyager: () => `돈 ${M(E.space.mail.cash)}, 내 땅 하나 짓기, 장미 한 송이(내 땅 하나를 세 라운드 지켜요) 가운데 하나를 골라 신호를 보내요. 내 차례가 두 번 오면 답장으로 도착해요. 빛으로도 가는 데 하루, 오는 데 하루가 걸려요. 보이저 1호는 별과 별 사이 공간에 들어갔어요.`,
    worm: () => film("worm", "반대쪽 웜홀로 바로 나오고 차례가 끝나요. 태양을 지난 것이 아니라 월급은 없어요."),
    dim: () => film("dim", `태양이 어두워져요. 함께할 사람을 골라 ${E.space.film.dim.rounds}라운드 안에 둘 가운데 누구든 태양을 지나가면, 고른 사람은 ${M(E.space.film.dim.win)}, 함께한 사람은 ${M(E.space.film.dim.pal)}을 받아요.`),
    rose: () => film("rose", `내 땅 하나에 장미를 심어요. ${E.space.film.rose.rounds}라운드 동안 뺏기지도 무너지지도 않아요. 심을 땅이 없으면 ${M(E.space.film.rose.empty)}을 받아요.`),
    farm: (s) => film("farm", `감자가 라운드마다 ${M(E.space.film.farm.grow)}씩 자라고, 도착한 사람이 모두 캐 가요. 많아도 ${M(E.space.film.farm.max)}까지예요.${s.facts ? ` 지금은 ${M(G.sky.crop(s))}만큼 자랐어요.` : ""}`),
    train: () => film("train", "모서리 넷 가운데 한 곳으로 바로 가요. 가는 길에 태양을 지나면 월급도 받아요."),
    wreck: () => film("wreck", `들어가 보면 ${M(E.space.film.wreck.win)}을 얻지만, 절반은 외계 생물이 몰래 타요. 탔다면 내 차례마다 ${E.space.film.wreck.eat.map((v) => M(v)).join(", ")}을 먹고 떠나요. 모서리에 딱 멈추면 우주 밖으로 나가요.`),
    quiz: () => `이 판에서 발견한 천체로 문제가 나와요. 모두 함께 풀고, 가장 먼저 맞힌 사람이 ${M(E.space.quiz.win)}을 받아요.`,
    meteor: "우주에서 날아온 돌이 부딪혀요. 한 줄을 골라 조준선을 멈추면 그 칸에 운석이 떨어져 건물이 한 단계 무너져요. 랜드마크는 안전하고, 안개 낀 곳에 맞으면 사실이 드러나요.",
    start: (s) => s.facts ? `지나거나 도착하면 월급을 받고 바퀴 수가 올라 새 건물이 풀려요. 월급은 바퀴 수에 따라 ${span(G.rule(s, "salary"))}이에요. 딱 멈추면 내 땅마다 햇빛 에너지를 받아요. 태양에서 멀수록 햇빛이 약해서 첫 줄 땅은 ${M(E.space.sun[0])}, 둘째 줄 ${M(E.space.sun[1])}, 셋째 줄 ${M(E.space.sun[2])}, 넷째 줄 ${M(E.space.sun[3])}이에요.` : `지나거나 도착하면 월급을 받고 바퀴 수가 올라 새 건물이 풀려요. 월급은 바퀴 수에 따라 ${span(G.rule(s, "salary"))}이에요. 딱 도착하면 ${s.opt && s.opt.team && E.team.share ? "우리 팀" : "내"} 도시 하나를 골라 ${CM.maps.info(s.map).free ? "공짜로 " : ""}한 단계 올릴 수도 있어요.`, resort: `도착하면 쉬어요. 다음 차례에 체크아웃 비용(${span(E.resortFee)}, 두 번째 차례에는 더 싸요)을 내거나 더블이 나오면 나갈 수 있고, ${E.resort.maxTurns + 1}번째 차례에는 더블이 아니어도 무료로 나가요.`,
    olympics: "내 도시 한 곳에서 올림픽을 열어 통행료를 올려요. 다른 도시에서 새로 열 때까지 이어져요.", airport: `다음 차례에 항공권(${span(E.airFare)})을 사서 원하는 곳으로 날아가요.`, tax: `가진 현금의 ${E.tax.rate * 100}%를 세금으로 내요. 그 돈은 다음에 도착한 사람이 연말정산으로 모두 돌려받아요. 실제 연말정산을 단순하게 바꾼 게임 규칙이에요.`,
    library: "도착하면 책 한 권을 읽고 능력치가 올라요. 경기가 끝날 때까지 남고, 같은 책을 또 읽으면 더 올라요. 현황판을 누르면 지금 능력치를 볼 수 있어요.",
    gym: () => `${E.gym.seconds}초 동안 버튼을 빨리 눌러 운동 성공량을 정하고, 주사위 두 개를 던져 나온 합만큼 곱해 돈을 받아요. ${E.gym.steps.slice(1).map(([n, v]) => `${n}번이면 ${M(v)}`).join(", ")}이에요.`,
    bus: `다음 차례에 버스를 타고 원하는 칸 어디든 가요. 요금은 한 칸에 ${M(E.bus.per)}이고, 출발점을 지나면 월급도 받아요.`,
    market: `둘 중 하나를 골라요. 통발은 아무 칸에나 몰래 놓고, 상대가 멈추면 ${M(E.fish.trap)}을 받아요. 갈매기는 상대 한 명을 따라다니며 차례마다 ${E.fish.gull.map((v) => M(v)).join(", ")}을 물어 오고 떠나요. 다른 사람과 같은 칸에 서면 갈매기가 그 사람에게 옮겨 가요.`,
    play: `한 사람이 놀이를 고르면 모두 함께 겨뤄요. 가장 잘한 사람이 구슬 하나를 받고, 구슬 ${CM.victory.RULES.marble.cfg.goal}개를 모으면 바로 이겨요. 팀전에서는 팀원의 구슬도 합쳐요.`,
    claw: `${M(E.claw.cost)}을 내고 움직이는 집게를 멈춰요. 가운데에 가까울수록 큰 인형이 나와 ${E.claw.steps.map(([, v]) => M(v)).reverse().join(", ")}을 받아요. 안 하고 지나가도 돼요.`,
    capsule: `손잡이를 돌리면 캐릭터 캡슐이 나와요. 모두 ${E.items.list.length}가지이고 ${E.items.max}개까지 갖고 있다가 내 차례에 써요. 가득하면 ${M(E.items.full)}을 받아요.`,
    flea: "내 가게 하나와 상대 가게 하나를 맞바꿀 수 있어요. 값이 다르면 차액을 현금으로 주고받아요. 랜드마크는 바꿀 수 없고, 안 바꿔도 돼요.",
    casino: `황금빛 야경의 도시예요. 판돈을 고르고 주사위 두 개의 합이 홀인지 짝인지 맞혀요. 맞히면 ${E.macau.mult.join(" · ")}배까지 이어서 도전할 수 있지만 맞힐 확률은 ${E.macau.mult.map((_, i) => Math.round(G.odds(i) * 100) + "%").join(" · ")}로 낮아지고, 틀리면 건 돈을 잃어요. ${E.late.allIn ? `후반전에는 가진 돈을 모두 거는 올인도 할 수 있지만 맞힐 확률이 ${E.macau.mult.map((_, i) => Math.round(G.odds(i, 0, true) * 100) + "%").join(" · ")}로 더 낮아요. ` : ""}안 하고 지나가도 돼요.`, chance: "카드를 한 장 뒤집어요. 여행길에 무슨 일이 생길까요?",
  };
  const ICON = { bolt: "M13 2L5 13h6l-1 9 9-12h-6z", guard: "M12 3l8 3v5c0 5-3.4 8.4-8 10-4.6-1.6-8-5-8-10V6z", good: "M12 3l2.6 5.6 6 .8-4.4 4.2 1.1 6L12 16.7l-5.3 2.9 1.1-6L3.4 9.4l6-.8z", bad: "M6 8h12v11H6zM9 8V5h6v3M9 12v4M15 12v4", move: "M3 13l18-8-6 16-3-7z", city: "M4 20V9l5-3v14M9 20V4l6 3v13M15 20v-9l5 2v7", event: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M3 12h18M12 3c4 5 4 13 0 18M12 3c-4 5-4 13 0 18" };
  // 찬스카드: 그림(assets.js 의 chance) 위에 이름 · 효과를 게임이 그림. 그림이 없으면 무늬만 있는 임시 바탕
  const KIND = { gain: "good", move: "move", fee: "bad", attack: "bolt", defend: "guard" }, GRADE = { normal: "일반찬스", gold: "황금찬스" };
  const says = (c) => { const s = CM.app && CM.app.S; return CM.maps.say(CM.chance.textOf(c, s ? s.players.length : 0)); };
  const front = (id, cls = "") => { const c = CM.chance.get(id), im = A.chance(id); return `<div class="cf cf--${c.grade} ${cls}" data-kind="${c.kind}">${im ? `<img src="${im}" alt="">` : `<svg class="cf__i" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[KIND[c.kind]]}"/></svg>`}<div class="cf__t"><small>${GRADE[c.grade]}</small><h3>${esc(CM.maps.say(c.title))}</h3><p>${esc(says(c))}</p></div></div>`; };
  const closed = (cls = "") => `<div class="cf cf--normal ${cls}"><img src="${A.chance("back-normal")}" alt="덮어 둔 찬스카드"></div>`; // 상대가 보관한 카드(무엇인지 모름)
  const back = (g) => { const im = A.chance("back-" + g); return `<div class="ch__b ch__b--${g}">${im ? `<img src="${im}" alt="">` : `<i></i><b>CHANCE</b><span>?</span>`}</div>`; };
  // 뽑은 카드: 두께 있는 3D(css/card3d.css). 옆면은 테를 여러 장 겹쳐 만듦
  const EDGE = Array.from({ length: 13 }, (_, i) => `<i class="c3__e" style="--z:${(i / 6 - 1).toFixed(3)}"></i>`).join("");
  function pickCard(id) {
    const c = CM.chance.get(id), im = A.chance(id);
    return `<div class="ch c3 c3--${c.grade}">${c.grade === "gold" ? `<i class="c3__y"></i><i class="c3__h"></i>` : ""}<i class="c3__s"></i><div class="c3__t"><div class="ch__in">${EDGE}${back(c.grade)}<div class="c3__f"><div class="c3__a cf-k" data-kind="${c.kind}">${im ? `<img src="${im}" alt="">` : `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[KIND[c.kind]]}"/></svg>`}</div><i class="c3__r"></i><i class="c3__l"></i><i class="c3__g"></i><div class="c3__p"><small>${GRADE[c.grade]}</small><h3>${esc(CM.maps.say(c.title))}</h3><p>${esc(says(c))}</p></div></div></div></div></div>`;
  }
  // 카드 기울이기: 손가락 · 마우스가 있는 쪽으로
  document.addEventListener("pointermove", (e) => {
    const t = !reduce && document.querySelector(".c3 .c3__t"); if (!t) return; const u = e.clientX / innerWidth - .5, v = e.clientY / innerHeight - .5;
    t.style.setProperty("--ry", (u * 26).toFixed(1) + "deg"); t.style.setProperty("--rx", (-v * 20).toFixed(1) + "deg");
  }, { passive: true });
  const chance = (c) => pickCard(c.id);

  CM.cards = { poster, deed, group, progress, chance, front, closed, esc, SPECIAL };
})(globalThis);
