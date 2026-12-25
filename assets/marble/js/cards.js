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
     오른쪽 칸: 이름 · 같은 그룹 카드 → 단계 줄(남는 높이를 나눠 가짐) → 내 돈이 얼마 남는지 → 단추 */
  const ready = (q, me) => q.lv.filter((x) => me.cash >= x.cost);
  // 같은 그룹 작은 카드: 가진 사람 색 테두리, 주인이 없으면 흐리게
  function group(s, i) {
    const g = G.place(i).group, all = G.TILES.map((t) => t.i).filter((x) => G.place(x).group === g);
    return `<div class="dg">${all.map((x) => { const o = s.own[x], c = A.card(G.idOf(x)) || A.mini(G.idOf(x)).src; return `<img class="${o ? "is-own" : ""}${x === i ? " is-here" : ""}" style="--c:${o ? A.SEATS[o.o].color : "#cdbf97"}" src="${c}" alt="${esc(G.place(x).name)}${o ? " · " + esc(s.players[o.o].name) : ""}" title="${esc(G.place(x).name)}">`; }).join("")}</div>`;
  }
  // 낼 돈과 남는 돈
  const purse = (cash, cost) => `<div class="dp${cash < cost ? " is-short" : ""}"><span>내 돈 <b>${M(cash)}</b></span><i></i><span>${cash < cost ? `모자란 돈 <b>${M(cost - cash)}</b>` : `남는 돈 <b>${M(cash - cost)}</b>`}</span></div>`;
  const GO = { buy: (c) => `${M(c)}에 구매하기`, build: (c) => `${M(c)}에 짓기`, helpAid: (c) => `팀원에게 ${M(c)} 부탁` };
  function deed(s, i, mode, q, seat) {
    const id = G.idOf(i), p = P.get(id), o = s.own[i], own = o && s.players[o.o], me = s.players[seat] || {}, grp = P.GROUPS[p.group], city = p.type === "city";
    const tags = !P.buyable(id) ? "" : [own ? `<b class="is-who" style="--c:${A.SEATS[o.o].color}">${esc(own.name)} 소유</b>` : "", CM.crewUI.tolls(s, i)].join("");
    const title = `<div class="tags"><small style="--g:${grp ? grp.color : "#24406b"}">${grp ? esc(grp.name) + (city ? " 그룹" : "") : "특별한 칸"}</small>${tags}</div><h2>${esc(p.name)}</h2><p>${esc(p.mark)}</p>`;
    if (!P.buyable(id)) return `<article class="deed">${poster(id)}<div class="deed__r"><header><div>${title}</div></header><p class="deed__txt">${esc(SPECIAL[p.type] || "")}</p><footer><button class="bt" data-x>닫기</button></footer></div></article>`;
    const head = `<header><div>${title}</div>${group(s, i)}</header>`;
    const sel = city && (mode === "buy" || mode === "build") && q && q.lv, can = sel ? ready(q, me) : [], help = q && (mode === "buy" || mode === "build") ? G.aidOffer(s) : [], pick = can.length ? can[mode === "build" ? can.length - 1 : 0] : help.length ? q.lv.find((x) => x.lv === help[0].lv) : null;
    const first = pick && help.find((x) => x.lv === pick.lv), go = (m, t) => (first ? `<button class="bt bt--go" data-m="helpAid">${GO.helpAid(first.amt)}</button>` : `<button class="bt bt--go" data-m="${m}">${t}</button>`);
    let rows = "", cap = "통행료";
    if (city) {
      cap = `<span>${sel ? "낼 돈" : "비용"}</span><span>통행료</span>`;
      rows = E.levels.map((n, lv) => {
        const r = sel && sel.find((x) => x.lv === lv), cur = o && o.lv === lv, lock = sel && !r && lv > (o ? o.lv : -1), aid = r && help.find((x) => x.lv === lv), dim = r && me.cash < r.cost && !aid, done = o && lv < o.lv;
        const t = G.toll(s, i, lv, o ? o.o : seat == null ? 0 : seat), c = r ? CM.crewUI.price(r) : M(lv ? G.buildCost(i, lv) : G.price(i));
        const pic = lv === 0 ? `<i class="dr__land" style="--g:${grp.color}"></i>` : `<img src="${lv === 4 ? A.mini(id).src : A.building(id, lv, o ? o.o : seat || 0)}" alt="">`;
        const inner = `<span class="dr__pic" data-lv="${lv}">${pic}</span><span class="dr__n">${esc(n)}${cur ? "<small>지금</small>" : lock ? `<small>${E.unlockLap[lv]}바퀴째부터</small>` : aid ? `<small class="is-aid">팀원 지원 ${M(aid.amt)}</small>` : dim ? "<small>돈이 모자라요</small>" : ""}</span><span class="dr__c">${lock || cur || done ? "" : (r && o ? "+" : "") + c}</span><b class="dr__t">${M(t)}</b>`;
        return r ? `<label class="dr${dim ? " is-dim" : ""}"><input type="radio" name="lv" value="${lv}" data-cost="${r.cost}"${aid ? ` data-aid="${aid.amt}"` : ""}${dim ? " disabled" : ""}${r === pick ? " checked" : ""}>${inner}</label>` : `<div class="dr${cur ? " is-cur" : ""}${lock ? " is-lock" : ""}${done ? " is-done" : ""}">${inner}</div>`;
      }).join("");
    } else {
      const nat = p.type === "nature", g = nat ? E.nature.growth : E.premium.growthById[id] || E.premium.growth, base = (nat ? E.nature : E.premium).toll[id], top = Math.max(...g);
      const at = !o ? -1 : nat ? G.sideTiles(s, o.o).filter((x) => G.place(x).type === "nature").length - 1 : G.premiumStage(s, i);
      cap = `<span class="is-l">${nat ? (s.opt && s.opt.team ? "팀이 가진 자연 관광지" : "가진 자연 관광지") : "통행료를 받은 횟수"}</span><span>통행료</span>`;
      rows = g.map((x, k) => `<div class="dr dr--bar${at === k ? " is-cur" : ""}"><span class="dr__n">${nat ? k + 1 + "곳" : k + "번" + (k === g.length - 1 ? " 이상" : "")}</span><i class="dr__bar" style="--w:${(x / top * 100).toFixed(0)}%;--g:${grp.color}"></i><b class="dr__t">${M(Math.round(base * x))}</b></div>`).join("") + (nat ? `<div class="dr dr--bar"><span class="dr__n">${g.length + 1}곳</span><i></i><b class="dr__t">바로 승리</b></div>` : "");
    }
    const cost = !q ? null : mode === "buy" || mode === "build" ? (city ? pick && pick.cost : q.lv[0].cost) : mode === "acquire" ? (q.can || !q.canLess ? q.cost || 0 : q.less) : mode === "toll" ? q.amt || 0 : null;
    const off = mode === "buy" || mode === "build" ? CM.crewUI.offNote(s, seat, q) : "";
    const foot = {
      info: `<button class="bt" data-x>닫기</button>`,
      buy: `<button class="bt" data-m="pass">지나가기</button>${go("buy", cost == null ? "구매하기" : GO.buy(cost))}`,
      build: `<button class="bt" data-m="pass">그대로 두기</button>${go("build", cost == null ? "짓기" : GO.build(cost))}`,
      acquire: `<button class="bt" data-m="pass">지나가기</button>${q && q.canLess ? `<button class="bt" data-m="acquire" ${q.can ? "" : "disabled"}>${M(q.cost)}</button><button class="bt bt--go" data-m="acquireCard">쿠폰 쓰고 ${M(q.less)}</button>` : `<button class="bt bt--go" data-m="acquire">${M(q ? q.cost || 0 : 0)}에 인수하기</button>`}`,
      toll: `<button class="bt" data-m="toll">통행료 ${M(q ? q.amt || 0 : 0)} 내기</button>${q && G.guardOffer(s) != null ? `<button class="bt${q.card || me.shield ? "" : " bt--go"}" data-m="helpGuard">팀원에게 방어 부탁</button>` : ""}${q && !q.card && !me.shield ? "" : `<button class="bt bt--go" data-m="${q && q.card ? "tollCard" : "guard"}">${q && q.card ? esc(CM.chance.face(q.card).title) + (q.less ? " 쓰고 " + M(q.less) : " 쓰기") : "면제권 쓰기"}</button>`}`,
    }[mode];
    const line = cost != null && me.cash != null ? purse(me.cash, cost) : mode === "info" && !city ? `<div class="dp"><span>땅값 <b>${M(G.price(i))}</b></span></div>` : "";
    return `<article class="deed is-${mode}" data-cash="${me.cash || 0}">${poster(id)}<div class="deed__r">${head}<div class="dt"><div class="dt__h${city ? "" : " dt__h--2"}">${cap}</div>${rows}</div>${off}${line}<footer>${foot}</footer></div></article>`;
  }
  // 단계를 바꾸면 남는 돈과 단추 글자도 함께
  document.addEventListener("change", (e) => {
    const r = e.target.closest && e.target.closest(".deed input[name=lv]"); if (!r) return;
    const d = r.closest(".deed"), c = +r.dataset.cost, b = d.querySelector(".bt--go"), p = d.querySelector(".dp"), cash = +d.dataset.cash;
    if (GO[b.dataset.m]) { b.dataset.m = r.dataset.aid ? "helpAid" : d.classList.contains("is-build") ? "build" : "buy"; b.textContent = GO[b.dataset.m](r.dataset.aid ? +r.dataset.aid : c); } if (p) p.outerHTML = purse(cash, c);
  });
  const span = (a) => `${M(a[0])}~${M(a[a.length - 1])}원`, SPECIAL = {
    start: `지나거나 도착하면 월급을 받고 바퀴 수가 올라 새 건물이 풀려요. 월급은 바퀴 수에 따라 ${span(E.salary)}이에요.`, resort: `도착하면 쉬어요. 다음 차례에 체크아웃 비용(${span(E.resortFee)})을 내거나 더블이 나오면 나갈 수 있고, ${E.resort.maxTurns}번 쉬면 무료로 나가요.`,
    olympics: "내 도시 한 곳에서 올림픽을 열어 통행료를 올려요. 다른 도시에서 새로 열 때까지 이어져요.", airport: `다음 차례에 항공권(${span(E.airFare)})을 사서 원하는 곳으로 날아가요.`, tax: `가진 현금의 ${E.tax.rate * 100}%를 세금으로 내요. 그 돈은 다음에 도착한 사람이 연말정산으로 모두 돌려받아요. 실제 연말정산을 단순하게 바꾼 게임 규칙이에요.`,
    casino: `황금빛 야경의 도시예요. 바퀴 수에 따라 ${span(E.macau.stake)}을 걸고 두 등불 가운데 불이 켜질 쪽을 맞혀요. 맞히면 ${E.macau.mult.join(" · ")}배까지 이어서 도전할 수 있고, 틀리면 건 돈을 잃어요. 안 하고 지나가도 돼요.`, chance: "카드를 한 장 뒤집어요. 여행길에 무슨 일이 생길까요?",
  };
  const ICON = { bolt: "M13 2L5 13h6l-1 9 9-12h-6z", guard: "M12 3l8 3v5c0 5-3.4 8.4-8 10-4.6-1.6-8-5-8-10V6z", good: "M12 3l2.6 5.6 6 .8-4.4 4.2 1.1 6L12 16.7l-5.3 2.9 1.1-6L3.4 9.4l6-.8z", bad: "M6 8h12v11H6zM9 8V5h6v3M9 12v4M15 12v4", move: "M3 13l18-8-6 16-3-7z", city: "M4 20V9l5-3v14M9 20V4l6 3v13M15 20v-9l5 2v7", event: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M3 12h18M12 3c4 5 4 13 0 18M12 3c-4 5-4 13 0 18" };
  // 찬스카드 24종: 그림(assets.js 의 chance) 위에 이름 · 효과를 게임이 그림. 그림이 없으면 무늬만 있는 임시 바탕
  const KIND = { gain: "good", move: "move", fee: "bad", attack: "bolt", defend: "guard" }, GRADE = { normal: "일반찬스", gold: "황금찬스" };
  const front = (id, cls = "") => { const c = CM.chance.face(id), im = A.chance(id); return `<div class="cf cf--${c.grade} ${cls}" data-kind="${c.kind}">${im ? `<img src="${im}" alt="">` : `<svg class="cf__i" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[KIND[c.kind]]}"/></svg>`}<div class="cf__t"><small>${GRADE[c.grade]}</small><h3>${esc(c.title)}</h3><p>${esc(c.text)}</p></div></div>`; };
  const back = (g) => { const im = A.chance("back-" + g); return `<div class="ch__b ch__b--${g}">${im ? `<img src="${im}" alt="">` : `<i></i><b>CHANCE</b><span>?</span>`}</div>`; };
  const pickCard = (id) => `<div class="ch ch--new ch--${CM.chance.get(id).grade}"><div class="ch__in">${back(CM.chance.get(id).grade)}${front(id, "is-back")}</div></div>`;
  const chance = (c) => !c.test ? pickCard(c.id) : `<div class="ch" data-tone="${c.tone}"><div class="ch__in"><div class="ch__b"><i></i><b>CHANCE</b><span>?</span></div><div class="ch__f"><small>찬스카드</small><svg viewBox="0 0 24 24"><path d="${ICON[c.tone] || ICON.good}"/></svg><h3>${esc(c.title)}</h3><p>${esc(c.text)}</p></div></div></div>`;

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
     o: { id, kind: visit | buy | landmark | olympics | depart, title, sub, color, ms } — 누르면 넘어감 */
  function cine(o) {
    if (stop) stop();
    return new Promise((ok) => {
      const c = A.cine(o.id), p = P.get(o.id), k = sky(o.id, 0) || ["#4e93cf", "#fbe9c6", "#24406b"], m = A.mini(o.id), night = o.id === "lofoten", mirror = o.id === "uyuni"; let off = null, dead = false;
      el.className = `cine is-${o.kind}${night ? " is-night" : ""}${mirror ? " is-mirror" : ""}${c ? " is-pic" + (c.tall ? " is-tall" : "") : ""}`; el.style.cssText = `--a:${k[0]};--b:${k[1]};--g:${k[2]};--c:${o.color || "#f2c14e"};--ms:${o.ms}ms`; el.hidden = false;
      el.innerHTML = (c ? `<img class="cine__pic" src="${c.src}" alt="">${c.tall ? `<div class="cine__win"><img src="${c.src}" alt=""></div>` : ""}${night ? "<canvas></canvas>" : `<div class="cine__glow"></div>`}` : `<div class="cine__sky"></div>${night ? "<canvas></canvas>" + dots(46, "star") : `<div class="cine__rays"></div><div class="cine__cl"></div><div class="cine__cl cine__cl--2"></div>`}<div class="cine__sea"></div>${mirror ? `<img class="cine__ref" src="${m.src}" alt="">` : ""}<img class="cine__mini" src="${m.src}" alt="">`) + `${o.id === "jungfrau" ? dots(34, "snow") : o.id === "start" ? dots(24, "petal") : ""}${o.kind === "depart" ? `<img class="cine__plane" src="${A.plane}" alt="">` : ""}${o.kind === "landmark" || o.kind === "olympics" ? dots(30, "conf") : ""}<div class="cine__t"><small>${esc(o.sub || "")}</small><b>${esc(o.title || p.en)}</b><span>${esc(o.line || p.name)}</span></div>`;
      const cv = el.querySelector("canvas"); if (cv) off = aurora(cv);
      const end = () => { if (dead) return; dead = true; stop = null; clearTimeout(tm); el.removeEventListener("click", end); el.classList.add("is-out"); setTimeout(() => { off && off(); if (!stop) { el.hidden = true; el.innerHTML = ""; } ok(); }, 260); };
      stop = end; el.addEventListener("click", end); const tm = setTimeout(end, o.ms);
    });
  }
  CM.cards = { poster, deed, chance, front, cine, esc, SPECIAL };
})(globalThis);
