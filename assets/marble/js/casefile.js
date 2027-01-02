/**
 * CREW MARBLE — 공포맵의 땅 카드와 창(구매 · 건설 · 인수 · 이용료 · 자세히). cards.js 의 deed() 가 공포맵일 때 이리로 넘김. 모양은 css/casefile.css
 *   왼쪽: 그림 한 장이 카드 전체, 큰 붓글씨 이름 · 오른쪽: 한 줄 괴담 → 비스듬한 만화 칸 다섯(빈 땅 · 소문 · 목격담 · 영상 · 실체) → 이용료와 남는 돈 · 지나가기 · 흘러내리는 피 단추(사용자 2027-01-03 「1번 피로, 이름도 그대로」)
 *   칸에는 이름과 값만. 이용료와 남는 돈은 고른 단계 것만 아래에. 노랑은 고른 칸과 그림 속 불빛에만, 피는 단추에만
 *   그림: 도착한 땅은 DRAWN 에 { 아이디: 판번호 } — art/casefile/아이디-0~4.webp(2:3 · 단계 다섯) · 아이디-s0~s4.webp(만화 칸, 정사각). 없는 땅은 미니어처를 먹빛으로 눌러 씀
 * 금액은 모두 engine.js 의 pend 와 정산 함수에서 읽음. 누르는 곳의 이름(data-m · name=lv)은 cards.js 와 같음
 */
(function (root) {
  const CM = root.CM, P = CM.places, E = CM.economy, G = CM.engine, A = CM.assets, M = CM.money;
  const DRAWN = Object.fromEntries("gonjiam jayuro hostel amityville kisaragi inunaki salmokji oksu red-mask".split(" ").map((id) => [id, { gonjiam: 2, hostel: 6, amityville: 6 }[id] || 5]));
  const PHOTO = Object.fromEntries("juon hz-it annabelle the-nun conjuring train-busan walking-dead daruma jangsan dracula diablo siren-head".split(" ").map((id) => [id, 1 + ["juon", "the-nun", "daruma"].includes(id)])); // 그림이 한 장뿐인 땅(scripts/marble/horrorcase.py): 단계마다 조금씩 밝아지고 영상 · 실체에 사람 그림자
  const esc = (v) => String(v).replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";"), on = () => CM.maps.now === "horror", say = (t) => CM.maps.say(t);
  const LOCK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10V7.5a5 5 0 0 1 10 0V10" fill="none" stroke="currentColor" stroke-width="2.6"/><path d="M4 10h16v11H4z" fill="currentColor"/></svg>';
  const WHO = new Set(Object.keys(PHOTO)); // 주인공이 그려진 땅(장소가 아닌 이름, 사용자 2027-01-03 「드라큘라면 드라큘라가 보여야지」): 사람 그림자를 얹지 않고, 단계가 오를수록 어둠에서 드러나 다가옴
  const art = (id, k, strip) => `art/casefile/${id}-${strip ? "s" : ""}${k}.webp?v=${DRAWN[id]}`;
  const thumb = (id) => (DRAWN[id] ? art(id, 0, true) : PHOTO[id] ? `art/casefile/${id}.webp?v=${PHOTO[id]}` : A.mini(id).src);
  // 그림 한 장: k = 단계 0~4. 그림이 없는 땅은 단계마다 불빛이 커지고 실체에서 뒤에 누가 섬
  const scene = (id, k, strip) => (DRAWN[id] ? `<img class="hc__i" src="${art(id, k, strip)}" alt="">` : `<span class="hc__x${strip ? " is-s" : ""}${PHOTO[id] ? " is-pic" : ""}${WHO.has(id) ? " is-who" : ""}" data-k="${k}"><i></i>${k > 2 && !WHO.has(id) ? CM.haunt.art("figure") : ""}<img src="${thumb(id)}" alt=""></span>`);
  const KIND = { city: "", nature: "SCP" };
  function card(id, k, o) { // o = { name, color } 주인
    const p = P.get(id), g = P.GROUPS[p.group], n = p.name.length;
    return `<div class="hc" style="--g:${g ? g.color : "#8fa3a4"}">${scene(id, k)}<span class="hc__g">${esc(g ? KIND[p.type] || g.name : "특별한 칸")}</span>${o ? `<b class="hc__o" style="--c:${o.color}">${esc(o.name)} 소유</b>` : ""}<h2 style="--n:${Math.max(3.4, n)}">${esc(p.name)}</h2></div>`;
  }
  const money = (cash, x) => { const less = cash - x.cost; return `<div class="hw${less < 0 ? " is-short" : ""}">${x.toll == null ? "" : `<p>이용료<b>${x.was != null && x.was !== x.toll ? `<s>${M(x.was)}</s>` : ""}${M(x.toll)}</b></p>`}<p>${less < 0 ? "모자란 돈" : "남는 돈"}<b data-purse>${M(Math.abs(less))}</b></p></div>`; };
  const GO = { buy: (c) => `${M(c)}에 구매하기`, build: (c) => `${M(c)}에 키우기`, mate: (c) => `${M(c)}에 키워 주기`, helpAid: (c) => `팀원에게 ${M(c)} 부탁` };
  const then = (s, i, seat, lv) => Object.assign({}, s, { own: Object.assign({}, s.own, { [i]: { o: seat, lv } }) });

  // 같은 무리의 땅: 마름모 하나 = 땅 하나. 가진 사람의 색으로 참 · 지금 칸은 조금 큼
  const group = (s, i) => `<span class="hg" aria-hidden="true">${G.groupTiles(G.place(i).group).map(({ i: x }) => { const o = s.own[x]; return `<i class="${o ? "on" : ""}${x === i ? " is-here" : ""}"${o ? ` style="--c:${A.SEATS[o.o].color}"` : ""}></i>`; }).join("")}</span>`;

  function deed(s, i, mode, q, seat) {
    const id = G.idOf(i), p = P.get(id), o = s.own[i], own = o && s.players[o.o], me = s.players[seat] || {}, city = p.type === "city", gain = mode === "buy" || mode === "acquire", make = mode === "buy" || mode === "build", lvNow = o ? o.lv : -1;
    const help = q && make ? G.aidOffer(s) : [], can = make && q ? q.lv.filter((x) => me.cash >= x.cost) : [], pick = !make || !q ? null : can.length ? can[mode === "build" ? can.length - 1 : 0] : help.length ? q.lv.find((x) => x.lv === help[0].lv) : null;
    const face = card(id, city ? (pick ? pick.lv : Math.max(0, lvNow)) : 0, own ? { name: own.name, color: A.SEATS[o.o].color } : null), wrap = (body) => `<article class="hzd is-${mode}${q && q.mate != null ? " is-mate" : ""}" data-cash="${me.cash || 0}"${mode === "build" ? ` data-was="${G.due(s, i)}"` : ""}><div class="hzd__s"></div>${face}<span class="clk"></span><div class="hr">${body}</div></article>`;
    if (pick && city) CM.claim.ready(id, pick.lv);
    const line = `<p class="hr__l">${esc(p.mark)}</p>`;
    if (!P.buyable(id)) { const t = CM.cards.SPECIAL[p.type]; return wrap(`<header>${line}</header><p class="hr__t">${esc(say(typeof t === "function" ? t(s) : t || ""))}</p><footer><span></span><button class="is-pass" data-x>닫기</button></footer>`); }

    const view = seat == null || !s.players[seat] ? 0 : seat, seen = (lv) => { const w = own && !gain ? o.o : view; return G.due(then(s, i, w, lv), i); };
    const at0 = gain ? then(s, i, view, Math.max(0, lvNow)) : s, why = G.cutsOn(at0, i).length || G.effects(at0, i).some((x) => x.k !== "mono") ? say(CM.crewUI.tolls(at0, i)).replace(/통행료/g, "이용료") : "";
    let rows = "";
    if (city) rows = E.steps().map((lv) => { const n = E.step("levels")[lv];
      const r = make && q && q.lv.find((x) => x.lv === lv), cur = lv === lvNow, done = lv < lvNow, late = G.lapOf(s, view) < E.step("unlockLap")[lv], lock = !cur && !done && !r && (make || mode === "acquire") && (late || !G.ready(lvNow, lv)), aid = r && help.find((x) => x.lv === lv), dim = r && me.cash < r.cost && !aid;
      const c = r || (cur || done ? null : make || mode === "acquire" ? G.quote(s, view, i, lvNow, lv) : { cost: G.invested(i, lv) - (o ? G.invested(i, lvNow) : 0) });
      const tag = lock ? `<span class="hs__k">${LOCK}${G.ready(lvNow, lv) ? E.step("unlockLap")[lv] + "바퀴" : E.step("levels")[E.step("landmarkAfter")] + " 먼저"}</span>` : aid ? `<span class="hs__k is-t">지원 ${M(aid.amt)}</span>` : "";
      const inner = `<span class="hs__p">${scene(id, lv, true)}</span>${tag}<b class="hs__n">${esc(n)}</b><span class="hs__c">${dim ? M(r.cost - me.cash) + " 부족" : cur ? "지금" : c ? M(c.cost) : "&nbsp;"}</span>`;
      return r ? `<label class="hs__i${dim ? " is-dim" : ""}"><input type="radio" name="lv" value="${lv}" aria-label="${esc(n)}" data-cost="${r.cost}" data-toll="${seen(lv)}"${aid ? ` data-aid="${aid.amt}"` : ""}${dim ? " disabled" : ""}${r === pick ? " checked" : ""}>${inner}</label>` : `<div class="hs__i${cur ? " is-cur" : ""}${lock ? " is-lock" : ""}${done ? " is-done" : ""}">${inner}</div>`; }).join("");
    else { // SCP: 가진 수가 늘수록 이용료가 커지고, 다섯을 다 모으면 승리
      const N = E.step("nature"), g = N.growth, base = N.toll[CM.maps.key(id)], z = own ? s : then(s, i, view, 0), at = G.sideTiles(z, z.own[i].o).filter((x) => G.place(x).type === "nature").length, all = G.groupTiles(p.group).length;
      rows = Array.from({ length: all }, (_, k) => `<div class="hs__i is-scp${k + 1 === at ? " is-cur" : ""}${k + 1 < at ? " is-done" : ""}"><span class="hs__p">${scene(id, 0, true)}<em>${k + 1}</em></span><b class="hs__n">${k + 1}곳</b><span class="hs__c">${k + 1 === all ? "승리" : M(Math.round(base * g[Math.min(k, g.length - 1)]))}</span></div>`).join("");
    }
    const less = q && mode === "acquire" && !q.can && q.canLess, now = make ? pick || (q && q.lv[0]) : null;
    const pay = !q || me.cash == null ? `<div class="hw">${o ? `<p>지금 이용료<b>${M(G.due(s, i))}</b></p><p>산 값<b>${M(o.paid == null ? G.invested(i, o.lv) : o.paid)}</b></p>` : `<p>이용료<b>${M(seen(0))}</b></p><p>땅값<b>${M(G.price(i))}</b></p>`}</div>`
      : now ? money(me.cash, { cost: now.cost, toll: seen(now.lv), was: mode === "build" ? G.due(s, i) : null }) : mode === "acquire" ? money(me.cash, { cost: less ? q.less : q.cost, toll: seen(o.lv) }) : money(me.cash, { cost: q.amt || 0 });
    const first = pick && help.find((x) => x.lv === pick.lv), pass = (m, t, off) => `<button class="is-pass" data-m="${m}"${off ? " disabled" : ""}>${t}</button>`, blood = (m, t, off) => `<button class="is-go" data-m="${m}"${off ? " disabled" : ""}>${t}</button>`;
    const go = (m) => (first ? blood("helpAid", GO.helpAid(first.amt)) : blood(m, pick ? GO[q.mate == null ? m : "mate"](pick.cost) : "돈이 모자라요", !pick)), pays = `이용료 ${M(q ? q.amt || 0 : 0)} 내기`;
    const foot = { info: `<button class="is-pass" data-x>닫기</button>`, buy: `${pass("pass", "지나가기")}${q ? go("buy") : ""}`, build: `${pass("pass", "그대로 두기")}${q ? go("build") : ""}`,
      acquire: pass("pass", "지나가기") + (q && q.canLess ? pass("acquire", M(q.cost), !q.can) + blood("acquireCard", `쿠폰 쓰고 ${M(q.less)}`) : blood("acquire", `${M(q ? q.cost || 0 : 0)}에 인수하기`)),
      toll: q && q.card ? pass("toll", pays) + (G.guardOffer(s) != null ? pass("helpGuard", "팀원에게 방어 부탁") : "") + blood("tollCard", esc(CM.chance.get(q.card).title) + (q.less ? " 쓰고 " + M(q.less) : " 쓰기")) : (q && G.guardOffer(s) != null ? pass("helpGuard", "팀원에게 방어 부탁") : "") + blood("toll", pays) }[mode];
    return wrap(`<header>${line}<div class="hr__g">${CM.cards.progress(s, i, mode, seat)}${group(s, i)}</div></header>${why}<div class="hs" data-id="${id}">${rows}</div><div class="hr__e">${pay}<footer>${foot}</footer></div>`);
  }
  // 단계를 고르면: 왼쪽 그림 · 이용료 · 남는 돈 · 단추 글자가 함께 바뀜
  document.addEventListener("change", (e) => {
    const r = e.target.closest && e.target.closest(".hzd input[name=lv]"); if (!r) return;
    const d = r.closest(".hzd"), c = +r.dataset.cost, b = d.querySelector("footer .is-go"), pic = d.querySelector(".hc > :first-child"), box = document.createElement("div"); b.dataset.m = r.dataset.aid ? "helpAid" : d.classList.contains("is-build") ? "build" : "buy"; b.textContent = GO[d.classList.contains("is-mate") ? "mate" : b.dataset.m](r.dataset.aid ? +r.dataset.aid : c);
    box.innerHTML = scene(d.dataset.id || (d.dataset.id = r.closest(".hs").dataset.id), +r.value); CM.claim.ready(d.dataset.id, +r.value); pic.replaceWith(box.firstElementChild);
    d.querySelector(".hw").outerHTML = money(+d.dataset.cash, { cost: c, toll: +r.dataset.toll, was: d.dataset.was ? +d.dataset.was : null }); if (CM.sound) CM.sound.play("hz-note", .5);
  });
  // 살 수 없는 칸의 설명(금액은 economy.js 의 horror 에서)
  const K = () => E.horror; Object.assign(CM.cards.SPECIAL, {
    backroom: () => `문 ${K().door.first}개 가운데 하나를 골라요. 진짜 문은 하나뿐이에요. 못 나가면 다음 차례에 문 ${K().door.later}개 중에서 다시 고르거나 ${M(K().door.fee)}을 내고 나가요.`,
    tales: () => `둘 중 하나를 골라요. 원하는 땅이나 SCP로 바로 가거나, 쌓인 상금을 받아요. 상금은 ${M(K().jar)}에서 시작하고, 모두가 귀신과 인형 때문에 잃은 돈의 절반이 쌓여요.`,
    hand: "도자기 손을 잡을지 말지 골라요. 잡으면 귀신이 나타나요. 돈을 주거나 다른 곳으로 데려가기도 하고, 돈을 가져가기도 해요. 안 잡고 지나가도 돼요.",
    freddy: () => `감시 화면 ${K().cam.rooms}개 가운데 모자 쓴 곰이 나온 화면을 모두 함께 찾아요. 가장 먼저 누른 사람이 ${M(K().cam.prize)}을 받아요.`,
    doll: () => `인형이 돌다가 한 사람 앞에서 멈춰요. 눈이 마주친 사람은 ${M(K().doll)}을 잃어요.`,
    live: () => `방송을 켜 두면 후원금이 계속 쌓여요. 귀신이 오기 전에 끄면 모두 내 돈이고, 늦으면 ${M(K().live.lose)}을 잃어요.` });
  CM.casefile = { group, on, deed, card, thumb, scene, DRAWN, art };
})(globalThis);
