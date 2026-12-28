/**
 * PLAY › MÉMOIRE CAPITAL — 준호 · 조안 2인 실시간 카드 대전 (Part 1 임시 화면, 2026-12-19)
 * ---------------------------------------------------------
 * 판정 · 비공개는 서버(CapitalCore, Code.gs) — 이 화면은 서버가 준 「내 화면」만 그리고 명령을 보냄.
 * 로비(초대 · 수락)는 보통 페이지, 경기는 화면 전체를 덮는 가로 플레이 화면(.cap-play).
 *  - 휴대폰 가로 · 아이패드 가로 · PC 기준. 휴대폰을 세로로 들면 「가로로 돌려 주세요」(아이패드 세로는 device.js 안내)
 *  - 카드 뒷면 2:3 assets/img/capital/card-back.webp(사용자 그림, v6.3.4),
 *    테이블 2:1 assets/img/capital/table.webp — 파일이 없으면 CSS 임시 바탕(capital.css)
 *  - 연출: 새 이벤트를 JJ.capitalFx.emit 으로 넘김(capital-net.js). 이 파일은 글자 알림만.
 * 최종 디자인 전 임시 UI 라 색은 사이트 팔레트 안에서 글자(A~J)로 도시를 구분함.
 */
(function () {
  const esc = (v) => JJ.esc(v == null ? "" : String(v));
  const K = () => CapitalCore;
  const net = () => JJ.capitalNet;
  const POLL = { idle: 4000, play: 1500, hidden: 8000 };
  const ACT_DESC = { buyout: "완성 세트 인수", steal: "미완성 1장 강탈", swap: "미완성 1장 맞교환", no: "공격 막기", debt: "채권 회수", bday: "생일 축하", draw2: "2장 더 뽑기", double: "렌트와 함께 ×2", house: "완성 세트 +$3", hotel: "완성 세트 +$4", auction: "덱 부동산 입찰", guard: "다음 내 턴 전까지 첫 공격 1회 방어", demolish: "부동산 · 건물 부수기" };
  /* 건물 = 황동 핀 (사용자 2026-12-20 「1번 황동 핀으로」 — 3D 모형은 판과 따로 놀아 뺌)
   * 금빛 황동 동전(CSS) 위에 집 · 호텔 실루엣을 새김(아래 SVG). ChatGPT 그림 assets/img/capital/buildings/pin-house.webp ·
   * pin-hotel.webp 를 쓰다가 새 판에 맞춘 badge-house(은) · badge-hotel(금)로 바꿈(사용자 2026-12-24) */
  const BLD_SVG = {
    house: `<svg class="cap-bldtok__svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4.2 3.6 11.4h2.3V19.6h4.4v-4.6h3.4v4.6h4.4v-8.2h2.3l-3-2.6V5.4h-2.2v1.5z"/></svg>`,
    hotel: `<svg class="cap-bldtok__svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 20.2V7.4h12v12.8h-4.3v-3.4h-3.4v3.4zM5 7.4 12 3.6l7 3.8z"/><path class="cap-bldtok__win" d="M8.2 9.4h2v1.7h-2zm5.6 0h2v1.7h-2zm-5.6 3.2h2v1.7h-2zm5.6 0h2v1.7h-2z"/></svg>`,
  };
  const BLD_IMG = {};   // 처음부터 그림으로 — 못 받으면 그때만 위 SVG 로
  ["house", "hotel"].forEach((k) => { const im = new Image(); im.onerror = () => { delete BLD_IMG[k]; }; im.src = BLD_IMG[k] = `assets/img/capital/buildings/badge-${k}.webp`; });
  const bldArt = (k) => BLD_IMG[k] ? `<img class="cap-bldtok__img" src="${BLD_IMG[k]}" alt="" decoding="async" draggable="false">` : BLD_SVG[k];
  const REASON = { rent: "임대료", debt: "채권 회수", bday: "생일 축하", auction: "경매 낙찰" };

  let S = null; // 화면 하나의 상태 (mount 마다 새로)

  const card = (id) => K().CARDS[id];
  const cname = (id) => (JJ.capitalCards ? JJ.capitalCards.name(K(), id) : card(id).name);   // 화면 이름(액션은 그림 카드 이름)
  const colorName = (k) => K().COLORS[k].name;
  const G = () => S && S.rv && S.rv.room && S.rv.room.game;
  const tall = () => { try { return window.matchMedia("(orientation: portrait) and (max-width: 760px)").matches; } catch (e) { return false; } };   // 휴대폰 세로
  const nameOf = (g, s) => (g && g.players[s] ? g.players[s].name : ["준호", "조안"][s]);
  const serverNow = () => Date.now() + (S ? S.offset : 0);
  // 받침에 따라 「로 / 으로」 (ㄹ 받침은 「로」)
  const eul = (w) => { const c = String(w).charCodeAt(String(w).length - 1) - 0xac00; return w + (c >= 0 && c <= 11171 && c % 28 ? "을" : "를"); };
  const ro = (w) => { const c = String(w).charCodeAt(String(w).length - 1) - 0xac00; return w + (c >= 0 && c <= 11171 && c % 28 && c % 28 !== 8 ? "으로" : "로"); };
  const sumIds = (ids) => ids.reduce((a, id) => a + card(id).value, 0);

  /* ---------- 카드 그림 (임시) ---------- */
  function sub(c) {
    if (c.kind === "prop") return "임대료 " + K().rents(G(),c.color).join("·");
    if (c.kind === "wild") return c.colors === "*" ? "모든 색 · 지불 불가" : c.colors.split("").map(colorName).join(" / ");
    if (c.kind === "rent") return c.colors === "*" ? "모든 색 · 상대 1명" : c.colors.split("").map(colorName).join(" / ");
    if (c.kind === "action") return ACT_DESC[c.act] || "";
    return "은행";
  }
  // 부동산 28장: 사용자 그림 + 코드로 그린 글자 · 금액 · 임대료 (capital-cards.js)
  // 2:3 · 위 14% 이름 줄(세트색 띠 · 왼쪽 동그라미 금액 · 오른쪽 한 줄 도시 · 명소) · 그림 66% · 아래 20% 임대료
  const fitK = (chars) => Math.min(1, (0.66 * 300) / chars);
  function propFace(id, c, a0, opt, tag) {
    const a = G()?.economy ? { ...a0, card:null, rents:K().rents(G(),c.color) } : opt.bare ? { ...a0, card:null } : a0;   // 메달 안에 숨긴 앞면은 통째 그림을 받지 않음(겹쳐 받기 방지)
    const cityW = a.title.length * 0.66 * 22, lmW = a.landmark.length * 0.98 * 14 + 6;
    const k = fitK(cityW + lmW), kc = fitK(cityW);
    const n = a.rents.length;
    const cols = a.rents.map((r, i) => `<span class="cap-pc__col"><span class="cap-pc__fan" style="--n:${i + 1}">${Array.from({ length: i + 1 }, (_, j) => `<i style="--j:${j}"></i>`).join("")}<em>${i + 1}</em></span><b>$${r}</b></span>`).join("");
    if ((G()?.economy || c.color > "J") && !opt.bare) {
      return open(tag,id,"cap-card--prop cap-pc long-property",opt,"",a.title+" · "+a.landmark+" · $"+c.value, ` data-c="${c.color}"`) +
        `<span class="long-city"><b>$${c.value}</b>${esc(a.title.slice(0,1)+a.title.slice(1).toLowerCase())}</span><img src="${esc(a.img)}" alt="" draggable="false"><span class="long-name">${esc(a.landmark)}</span><span class="cap-pc__rent" style="--cols:${n}">${cols}</span></${tag}>`;
    }
    return `<${tag} class="cap-card cap-card--prop cap-pc${a.card ? " cap-pc--img" : ""}${opt.cls ? " " + opt.cls : ""}" ${tag === "button" ? 'type="button"' : ""} data-card="${id}" data-c="${c.color}"${opt.attr || ""} style="--k:${k.toFixed(3)};--kc:${kc.toFixed(3)};--cols:${n}" aria-label="${esc(a.title + " " + a.landmark + " $" + c.value + " · 임대료 " + a.rents.map((r) => "$" + r).join(" "))}">
      ${a.card ? `<img class="cap-pc__card" src="${esc(a.card)}" alt="" decoding="async" draggable="false">` : ""}<span class="cap-pc__head"><b class="cap-pc__badge">$${c.value}</b><span class="cap-pc__name"><b class="cap-pc__city">${esc(a.title)}</b><span class="cap-pc__lm">${esc(a.landmark)}</span></span></span>
      <span class="cap-pc__art"><img src="${esc(a.img)}" alt="" loading="lazy" decoding="async" draggable="false"></span>
      <span class="cap-pc__rent">${cols}</span></${tag}>`;
  }
  // 액션 10종: 크림 바탕 · 위 19% 배지(흰 $금액)+이름+ACTION · 그림 57%(contain) · 아래 효과 기호 + 설명 (capital-cards.js)
  const ICON = {
    set: '<svg viewBox="0 0 24 24"><rect x="3" y="7" width="8" height="11" rx="1.5"/><rect x="6" y="5" width="8" height="11" rx="1.5"/><path d="M15 12h6m-2.5-2.5L21 12l-2.5 2.5"/></svg>',
    one: '<svg viewBox="0 0 24 24"><rect x="4" y="6" width="8" height="12" rx="1.5"/><path d="M14 12h7m-2.5-2.5L21 12l-2.5 2.5"/></svg>',
    swap: '<svg viewBox="0 0 24 24"><path d="M4 8h14m-3-3 3 3-3 3M20 16H6m3-3-3 3 3 3"/></svg>',
    shield: '<svg viewBox="0 0 24 24"><path d="M12 3 5 6v5c0 4.5 3 8 7 10 4-2 7-5.5 7-10V6z"/></svg>',
    two: '<svg viewBox="0 0 24 24"><rect x="4" y="6" width="9" height="13" rx="1.5" transform="rotate(-8 8 12)"/><rect x="11" y="5" width="9" height="13" rx="1.5" transform="rotate(8 15 11)"/></svg>',
    house: '<svg viewBox="0 0 24 24"><path d="M4 11 12 4l8 7M6 10v9h12v-9"/></svg>',
    hotel: '<svg viewBox="0 0 24 24"><path d="M5 20V5h14v15M9 9h2m2 0h2m-6 4h2m2 0h2m-5 7v-3h2v3"/></svg>',
    // 새 액션 3종(2026-12-20) — 그림이 오기 전 카드 가운데의 큰 기호로도 씀
    gavel: '<svg viewBox="0 0 24 24"><path d="m13.5 4.5 6 6M11 7l6 6M12.2 5.8l-4.4 4.4 6 6 4.4-4.4zM9.8 12.2 3.5 18.5l2 2 6.3-6.3M4 21h9"/></svg>',
    umbrella: '<svg viewBox="0 0 24 24"><path d="M3 12a9 9 0 0 1 18 0zM12 12v6.5a2 2 0 0 1-4 0M12 3v0"/></svg>',
    wreck: '<svg viewBox="0 0 24 24"><path d="M3 3l5.2 7.4"/><circle cx="9.6" cy="13.4" r="3.4"/><path d="M15 21V8.5h6V21M13.5 21H22M15 12.5l1.6 1.2-1.6 1.6"/><path d="M5.2 17.6l-1.4 1M6.6 19.6l-.6 1.6"/></svg>',
  };
  function actionIcon(a) {
    if(a.effect) return `<b class="cap-ac__sym">${esc(a.effect)}</b>`;
    const txt = { "$5": "$5", "$2": "$2", "×2": "×2" }[a.icon];
    const extra = a.icon === "house" ? "+$3" : a.icon === "hotel" ? "+$4" : "";
    return txt ? `<b class="cap-ac__sym">${txt}</b>` : `<span class="cap-ac__ico">${ICON[a.icon] || ""}</span>${extra ? `<b class="cap-ac__sym">${extra}</b>` : ""}`;
  }
  function actionFace(id, c, a, opt, tag) {
    if(c.act==="bday" && G()?.birthdayDraw && G()?.economy?.remaining==null) a={...a,card:null,effect:"$"+c.amount+" + 1장",desc:"상대에게 $"+c.amount+" 청구 후 카드 1장 뽑기"};
    const k = Math.min(1, 7 / Math.max(4, a.name.length + 1.5));
    return `<${tag} class="cap-card cap-card--action cap-ac${a.card ? " cap-ac--img" : " cap-ac--row"}${opt.cls ? " " + opt.cls : ""}" ${tag === "button" ? 'type="button"' : ""} data-card="${id}" data-act="${c.act}"${opt.attr || ""} style="--badge:${a.badge};--k:${k.toFixed(3)}" aria-label="${esc(a.name + " · 은행 $" + c.value + " · " + a.desc)}">
      ${a.card ? `<img class="cap-ac__card" src="${esc(a.card)}" alt="" decoding="async" draggable="false">` : ""}<span class="cap-ac__head"><b class="cap-ac__badge">$${c.value}</b><span class="cap-ac__name"><b>${esc(a.name)}</b><small>ACTION</small></span></span>
      <span class="cap-ac__art${a.img ? "" : " is-sym"}">${a.img ? `<img src="${esc(a.img)}" alt="" loading="lazy" decoding="async" draggable="false">` : `<span class="cap-ac__big" aria-hidden="true">${ICON[a.icon] || ""}</span>`}</span>
      <span class="cap-ac__foot"><span class="cap-ac__fx" aria-hidden="true"><i></i>${actionIcon(a)}<i></i></span><span class="cap-ac__desc">${esc(a.desc)}</span></span></${tag}>`;
  }
  /* ---------- 코드로 그리는 카드 (2026-12-19 「카드 디자인 완성」) ----------
     액션 카드와 같은 틀: 위 19% 배지 + 이름 + 종류 · 가운데 57% · 아래 24% 효과 기호 + 설명. 데이터는 capital-cards.js */
  const CC = () => JJ.capitalCards;
  const open = (tag, id, cls, opt, style, label, extra) =>
    `<${tag} class="cap-card ${cls}${opt.cls ? " " + opt.cls : ""}" ${tag === "button" ? 'type="button"' : ""} data-card="${id}"${extra || ""}${opt.attr || ""} style="${style}" aria-label="${esc(label)}">`;
  const head = (v, name, label) => `<span class="cap-ac__head"><b class="cap-ac__badge">$${v}</b><span class="cap-ac__name"><b>${esc(name)}</b><small>${label}</small></span></span>`;
  const foot = (sym, desc) => `<span class="cap-ac__foot"><span class="cap-ac__fx" aria-hidden="true"><i></i>${sym}<i></i></span><span class="cap-ac__desc">${esc(desc)}</span></span>`;
  const kOf = (name) => Math.min(1, 7 / Math.max(4, name.length + 1.5));
  const PEOPLE = '<svg viewBox="0 0 24 24"><circle cx="8" cy="8" r="3"/><circle cx="16" cy="8" r="3"/><path d="M3 19c0-3 2.2-5 5-5s5 2 5 5M11 19c0-3 2.2-5 5-5s5 2 5 5"/></svg>';
  const ONE = '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="3.2"/><path d="M6 19c0-3.3 2.7-5.6 6-5.6s6 2.3 6 5.6"/></svg>';
  const TURN = '<svg viewBox="0 0 24 24"><path d="M5 9a7.5 7.5 0 0 1 13-3l1.5 1.5M19 15a7.5 7.5 0 0 1-13 3L4.5 16.5"/><path d="M19.5 3.5v4h-4M4.5 20.5v-4h4"/></svg>';
  // 현금: MÉMOIRE 은행권 (사용자 2026-12-19 「현금부분은 좀 이쁘게」 실물 지폐 카드 사진 참고 v6.1)
  // 금액별 색 바탕 · 잔물결 무늬 · 왼쪽 위 금액 동그라미 · 가운데 큰 원 안 큰 숫자 · MÉMOIRE BANK 판 · 아래 흐린 큰 숫자 — 상표 · 캐릭터 없음
  // 2026-12-20 v6.2.2: 사용자 그림(money-{값}.webp)이 있으면 그림 한 장이 앞면 — 아래 은행권 층은 그림을 못 불러올 때만 보임(onMoneyErr)
  function moneyFace(id, c, opt, tag) {
    const tone = CC().MONEY[c.value] || "#8E6A1E", art = CC().moneyArt && CC().moneyArt(c.value);
    return open(tag, id, "cap-card--cash cap-bn" + (art ? " cap-bn--img" : ""), opt, `--mo:${tone}${art ? `;--mo-edge:${art.edge}` : ""}`, `돈 카드 ${c.value}달러`) +
      (art ? `<img class="cap-bn__img" src="${art.img}" alt="" draggable="false" decoding="async">` : "") +
      `<i class="cap-bn__ghost" aria-hidden="true">${c.value}</i>` +
      `<span class="cap-bn__frame"><b class="cap-bn__corner"><small>$</small>${c.value}</b>` +
      `<span class="cap-bn__ring${c.value >= 10 ? " is-wide" : ""}"><small>$</small><b>${c.value}</b></span>` +
      `<span class="cap-bn__plate">MÉMOIRE BANK</span></span></${tag}>`;
  }
  // 와일드(두 색) = 카드 한 장을 두 도시가 비스듬히 반씩 나눠 가짐 — 서로 반대 방향, 놓인 색이 위(data-up · is-flip 이면 180°).
  //   (사용자 2026-12-22 「와일드 카드는 개선 안되나?」) 손패에서도 두 도시가 다 보여야 함: 예전엔 위쪽 도시만 나와 부동산 카드와 똑같아 보였음.
  //   반쪽마다 금액 · 도시 · 임대료(마지막 = 세트 완성, 알약) · 그림. 금테 + 금색 사선 = 와일드 표시(돌리기 아이콘은 「조잡」으로 뺌, 색 면 + 옅은 그림 시안은 「촌스럽다」로 되돌림).
  const cityName = (k) => CC().set(k).title.toLowerCase().replace(/(^| )[a-z]/g, (x) => x.toUpperCase());
  function wildHalf(c, k) {
    const art = G()?.economy ? CC().longArt(K().MODES.long.colors.indexOf(k)) : CC().cover(k);
    return `<span class="cap-ww__half" data-c="${k}"><span class="cap-ww__art"><img src="${esc(art)}" alt="" loading="lazy" decoding="async" draggable="false"></span>
      <span class="cap-ww__band"><b class="cap-ww__badge">$${c.value}</b><b class="cap-ww__city">${esc(cityName(k))}</b></span>
      <span class="cap-ww__rent">${K().rents(G(), k).map((x) => `<b>$${x}</b>`).join("")}</span></span>`;
  }
  function wildFace(id, c, opt, tag) {
    const ks = c.colors.split(""), up = opt.color && ks.includes(opt.color) ? opt.color : ks[0], flip = up === ks[1];
    return open(tag, id, "cap-card--wild cap-wd cap-ww" + (flip ? " is-flip" : "") + (opt.turn ? " is-turning" : ""), opt, "", `와일드 ${ks.map(colorName).join(" / ")} · $${c.value} · 지금 ${colorName(up)}`, ` data-up="${up}" data-c="${up}" data-ks="${c.colors}"`) +
      `<span class="cap-ww__in">${ks.map((k) => wildHalf(c, k)).join("")}</span></${tag}>`;
  }
  // 만능 와일드 = 사용자 지구본 그림을 카드 가득 + 모든 도시 색 구슬 한 줄
  function allWildFace(id, c, opt, tag) {
    const d = CC().ALL_WILD, up = opt.color, ks = K().modeOf(G() || {}).colors;
    return open(tag, id, "cap-card--wild cap-ww cap-ww--all", opt, "", `${d.name}${up ? " · 지금 " + colorName(up) : ""} · ${d.desc}`, up ? ` data-up="${up}" data-c="${up}"` : "") +
      `<span class="cap-ww__title">Wild</span><span class="cap-ww__globe"><img src="${esc(d.slot)}" alt="" loading="lazy" decoding="async" draggable="false"></span>
      <span class="cap-ww__gems" aria-hidden="true">${ks.map((k) => `<i data-c="${k}"></i>`).join("")}</span><span class="cap-ww__desc">모든 도시에 사용 · 지불 불가</span></${tag}>`;
  }
  // 임대료 = 두 도시 그림이 비스듬히 만나고 그 사이를 네이비 · 금색 RENT 띠가 지나감, 아래 도시 이름 두 칸 (사용자 2026-12-22 「렌트카드 좀더 세련되게 · 조잡」)
  //   돈다발 · 큰 원 · 색 띠 · 같은 말 되풀이를 뺌. 손패에서는 왼쪽 위만 보이므로 두 그림을 위아래로 나눔. 만능은 여섯 도시 조각.
  function rentFace(id, c, opt, tag) {
    const all = c.colors === "*", d = all ? CC().ALL_RENT : CC().RENT;
    const ks = all ? ["G", "D", "F", "I", "C", "H"] : c.colors.split("");
    const city = (k) => { const t = CC().set(k).title; return t.split(" ").map((w) => w[0] + w.slice(1).toLowerCase()).join(" "); };
    const pic = opt.bare ? "" : ks.map((k, i) => `<i style="--i:${i}"><img src="${esc(CC().cover(k))}" alt="" decoding="async" draggable="false"></i>`).join("");
    const names = all ? `<b class="cap-rn__any">모든 도시</b>` : ks.map((k) => `<b data-c="${k}"><i></i>${esc(city(k))}</b>`).join("");
    return open(tag, id, "cap-card--rent cap-rt cap-rn" + (all ? " cap-rn--all" : ""), opt, "", `${d.name} · ${all ? "모든 색" : ks.map(colorName).join(" / ")} · 은행 $${c.value} · ${d.desc}`) +
      `<span class="cap-rn__head"><b>$${c.value}</b><span>${esc(d.name)}</span></span>` +
      `<span class="cap-rn__art">${pic}<em>RENT</em></span>` +
      `<span class="cap-rn__names">${names}</span><span class="cap-rn__desc">${all ? "한 도시를 골라 상대 1명에게" : "한 도시를 골라 임대료 받기"}</span></${tag}>`;
  }
  function face(id, o) {
    const c = card(id), opt = o || {};
    const tag = opt.tag || "button";
    const art = c.kind === "prop" && JJ.capitalCards ? JJ.capitalCards.of(K(), id) : null;
    if (art) return propFace(id, c, art, opt, tag);
    const act = c.kind === "action" && JJ.capitalCards ? JJ.capitalCards.action(K(), id) : null;
    if (act) return actionFace(id, c, act, opt, tag);
    if (JJ.capitalCards && JJ.capitalCards.MONEY) {
      if (c.kind === "cash") return moneyFace(id, c, opt, tag);
      if (c.kind === "wild") return c.colors === "*" ? allWildFace(id, c, opt, tag) : wildFace(id, c, opt, tag);
      if (c.kind === "rent") return rentFace(id, c, opt, tag);
    }
    const letter = c.kind === "prop" ? c.color : c.kind === "wild" || c.kind === "rent" ? (c.colors === "*" ? "★" : c.colors) : c.kind === "cash" ? "$" : "!";
    return `<${tag} class="cap-card cap-card--${c.kind}${opt.cls ? " " + opt.cls : ""}" ${tag === "button" ? 'type="button"' : ""} data-card="${id}" data-c="${c.kind === "prop" ? c.color : ""}"${opt.attr || ""} aria-label="${esc(c.name + " $" + c.value)}">
      <span class="cap-card__top"><b class="cap-card__l">${esc(letter)}</b><span class="cap-card__v">$${c.value}</span></span>
      <span class="cap-card__n">${esc(c.name)}</span><span class="cap-card__s">${esc(sub(c))}</span></${tag}>`;
  }
  // 액션 · 부동산 카드 통째 그림을 못 불러오면 그 카드만 예전 코드 앞면으로 — 문서 전체에 한 번만
  function onActionErr(e) {
    const img = e.target;
    if (!img || !img.classList) return;
    const k = ["cap-ac", "cap-pc", "cap-wd", "cap-aw", "cap-rt"].find((x) => img.classList.contains(x + "__card")) || "";
    if (!k) return;
    const card = img.closest("." + k);
    if (card) card.classList.remove(k + "--img");
    img.remove();
  }
  if (typeof document !== "undefined") document.addEventListener("error", onActionErr, true);
  const back = (cls) => `<span class="cap-back${cls ? " " + cls : ""}" aria-hidden="true"></span>`;
  // 돈 카드 그림을 못 불러오면 그 카드만 예전 은행권 층으로 (손패 · 기록 · 확대 · 고르기 창 어디서든 — 문서 전체에 한 번만)
  function onMoneyErr(e) {
    const img = e.target;
    if (!img || !img.classList || !img.classList.contains("cap-bn__img")) return;
    const card = img.closest(".cap-bn");
    if (card) card.classList.remove("cap-bn--img");
    img.remove();
  }
  if (typeof document !== "undefined") document.addEventListener("error", onMoneyErr, true);
  // 서버 결과로 새로 생긴 카드만 움직임: 자리(손패 · 필드 · 버린 덱)마다 지난 그림의 카드 번호와 비교. 첫 그림 · 재접속은 움직이지 않음
  function isNew(loc, id) {
    if (!S || !S.seenNext) return "";
    S.seenNext[loc + ":" + id] = 1;   // 첫 그리기에도 적어 둠 — 안 그러면 들어오자마자 모든 카드가 새 카드로 보임
    if (!S.seen || !S.seen.ready || S.seen[loc + ":" + id]) return "";
    return loc === "h" ? " is-drawn" : " is-in";
  }
  // 새로 생긴 상태(세트 완성 · 건물)의 효과: 처음 본 순간부터 ms 동안 참 — 그 사이 다시 그려도 같은 클래스라 끊기지 않음
  function live(key, ms, sound, opt) {
    if (!S || !S.seenNext) return false;
    S.seenNext[key] = 1;
    if (!S.seen) return false;
    S.fxT = S.fxT || {};
    const now = Date.now();
    if (S.seen.ready && !S.seen[key]) { S.fxT[key] = now + ms; if (sound && JJ.capitalSound) JJ.capitalSound.play(sound, opt); }
    return (S.fxT[key] || 0) > now;
  }
  function turned(id, color) {
    if (!S || card(id).kind !== "wild") return false;
    S.wildNext[id] = color;
    return S.wildUp[id] != null && S.wildUp[id] !== color;
  }

  /* ---------- 필드 · 은행 ---------- */
  function groups(g, seat, mine) {
    const gs = mine ? myOrder(g) : g.field[seat];
    const razeX = mine && canRaze(g) && !K().slotFree(g, seat) && !S.aim && !S.discard;   // 7칸이 차면 내 미완성 도시마다 작은 × (사용자 2026-12-22 「우측 상단에 작게 X」)
    if (!gs.length) return mine ? `<span class="cap-grp-slot" aria-hidden="true"></span>` : "";
    return gs.map((gr) => {
      const size = K().rents(g,gr.color).length, have = Math.min(gr.cards.length, size), n = gr.cards.length;
      const pips = Array.from({ length: size }, (_, i) => `<i${i < have ? ' class="is-on"' : ""}></i>`).join("");
      const ov = n <= 1 ? 0 : n === 2 ? 0.78 : n === 3 ? 0.82 : 0.85;   // 바짝 겹침 — 장수만 알 수 있게(사용자 2026-12-24 「조금은 좁혀서 · 지면 확보」)
      const won = gr.complete && live("full:" + seat + ":" + gr.id, 1700, mine ? "set" : null);   // 상대 세트는 손맛 층의 경고음(warn)
      // 타격감(사용자 2026-12-20 「카드 꺼낼 때 타격감 · 2,3장 쌓이면 팍 파팍」): 새 카드가 놓인 묶음은 장수만큼 세게 — 1장 쿵 · 2장 팍 · 3장부터 파팍
      const fresh = S && S.seen && S.seen.ready && gr.cards.some((id) => !S.seen["f" + seat + ":" + id]);
      const hk = "hit:" + seat + ":" + gr.id + ":" + n, lv = Math.min(n, 3);
      let hit = false;
      if (fresh || (S && S.fxT && S.fxT[hk] > Date.now())) hit = live(hk, 950, won ? null : lv === 1 ? "place" : lv === 2 ? "pak" : "papak", mine ? null : { far: true });
      else if (S && S.seenNext) S.seenNext[hk] = 1;
      const tok = (id, i) => {
        const c = card(id), p = c.kind === "prop" && CC() ? CC().of(K(), id) : null;
        const src = p ? p.img : CC() && CC().cover ? CC().cover(gr.color) : null;   // 와일드는 지금 색 도시의 그림
        return `<span class="cap-tok${c.kind === "wild" ? " is-wild" : ""}${src ? " has-art" : ""}${live("tk:" + seat + ":" + id, 950) ? " is-new" : ""}" style="--i:${i}">${src ? `<img class="cap-tok__art" src="${esc(src)}" alt="" decoding="async" draggable="false"><i class="cap-tok__ring" aria-hidden="true"></i>` : ""}${face(id, { cls: "cap-card--fld" + isNew("f" + seat, id), bare: !!src, color: gr.color, turn: turned(id, gr.color), attr: mine && c.kind === "wild" ? ' data-wild="1"' : "" })}</span>`;
      };
      // 건물 = 황동 핀: 메달 위 테두리에 꽂힘, 지을 때 위에서 「탁」 박히고 금빛 번쩍 (사용자 2026-12-20 「1번 황동 핀으로」)
      const bld = (kind, id, name) => id == null ? "" : `<span class="cap-bldtok cap-bldtok--${kind}${live("bld:" + gr.id + ":" + kind, 1300) ? " is-drop" : ""}" title="${name}" role="img" aria-label="${name}"><i class="cap-bldtok__ring" aria-hidden="true"></i><span class="cap-bldtok__coin">${bldArt(kind)}</span></span>`;
      const blds = bld("house", gr.house, "주택") + bld("hotel", gr.hotel, "호텔");
      return `<div class="cap-grp${gr.complete ? " is-full" : ""}${won ? " is-won" : ""}${hit ? " is-hit" : ""}"${hit ? ` data-hit="${lv}"` : ""} data-grp="${esc(gr.id)}" data-c="${gr.color}" data-n="${Math.min(n, 4)}" style="--n:${n};--ov:${ov};--off:${n > 3 ? (0.36 / (n - 1)).toFixed(3) : 0.18}" aria-label="${esc(colorName(gr.color))} ${have}/${size} · 임대료 $${gr.rent}${gr.house != null ? " · 주택" : ""}${gr.hotel != null ? " · 호텔" : ""}">
        <div class="cap-grp__cards">${gr.cards.map(tok).join("")}${blds ? `<span class="cap-grp__blds">${blds}</span>` : ""}${won ? `<span class="cap-grp__rays" aria-hidden="true"></span><span class="cap-grp__stars" aria-hidden="true">${"<i></i>".repeat(8)}</span>` : ""}${hit && lv > 1 ? `<span class="cap-grp__hit" aria-hidden="true">${"<i></i>".repeat(lv === 2 ? 6 : 10)}</span>` : ""}${razeX && !gr.complete ? `<button class="cap-grp__x" type="button" data-raze-one="${esc(gr.id)}" aria-label="${esc(colorName(gr.color))} 파괴">×</button>` : ""}</div>
        <span class="cap-grp__tag"><span class="cap-pips">${pips}</span><b>$${gr.rent}</b></span>
      </div>`;
    }).join("");
  }
  // 은행 = 지폐 더미(금액별 색 · 장수만큼 겹침) + 합계 (사용자 2026-12-19 「돈이 얼마인지도 시각적으로」 v6.1) — 누르면 내역
  function bills(ids, max) {
    const vs = ids.map((id) => card(id).value).sort((a, b) => b - a);
    const shown = vs.slice(0, max);
    return `<span class="cap-bills" aria-hidden="true">${shown.map((v) => `<i data-v="${v >= 10 ? 10 : v}">${v}</i>`).join("")}${vs.length > max ? `<em>+${vs.length - max}</em>` : ""}</span>`;
  }
  function bank(g, seat) {
    const ids = g.bank[seat];
    return `<button class="cap-bank" type="button" data-bank="${seat}" aria-label="은행 $${K().balance(g,seat)}">${ids.length ? bills(ids, 4) : `<span class="cap-bills" aria-hidden="true"><i class="is-empty"></i></span>`}<b>$${K().balance(g,seat)}</b></button>`;
  }
  // 덱 = 남은 장수만큼 쌓인 두께 + 숫자 (사용자 2026-12-19 「덱이 얼마나 쌓였는지 시각적으로 · 숫자로도」 v6.1)
  function deckHtml(g) {
    const n = g.deckCount, total = g.deckSize || 110, layers = Math.max(0, Math.min(10, Math.ceil(n / 10)));
    const sh = Array.from({ length: layers }, (_, i) => `${i + 1}px ${(i + 1) * 1.5}px 0 ${i % 2 ? "#E9DCC0" : "#FFFDF6"}`).join(", ");
    return `<span class="cap-deck" aria-label="덱 ${n}장 남음">${n ? `<span class="cap-deck__stack" style="box-shadow:${sh || "none"}">${back()}</span>` : `<span class="cap-card cap-card--none">빈 덱</span>`}
      <em><b>${n}</b></em><span class="cap-deck__bar" aria-hidden="true"><i style="transform:scaleX(${(n / total).toFixed(3)})"></i></span></span>`;
  }
  // 판과 기록은 공개된 카드만 표시. 손패 사용과 대상 선택은 기존 흐름을 유지한다.
  function viewCards(list, index, own = false, grp = null) {
    const d = S.layer.querySelector("[data-dlg]");
    if (!list[index] || !d) return;
    S.sheet = null;
    d.className = "cap-dlg cap-dlg--pick";
    d.innerHTML = '<div class="cap-view" role="group" tabindex="0" aria-live="polite"></div>';
    const box = d.firstElementChild;
    function render(next) {
      index = (next + list.length) % list.length;
      const { card: id, color } = list[index], g = G();
      const edit = own && card(id).kind === "wild" && g.turn && g.turn.seat === g.me && !g.pending;
      // 파괴(장기전): 내 차례 · 남은 행동이 있을 때 내 미완성 도시를 통째로 버림 — 누르면 한 번 더 묻는 창
      const gr = own && grp && g.field[g.me].find((x) => x.id === grp), raze = gr && !gr.complete && canRaze(g) && !K().slotFree(g, g.me);   // × 와 같은 때(7칸이 찼을 때)만
      box.setAttribute("aria-label", cname(id) + " " + (index + 1) + " / " + list.length);
      box.innerHTML = face(id, { tag: "span", cls: "cap-card--zoom", color }) +
        (list.length > 1 ? '<div class="cap-view__dots">' + list.map((_, i) =>
          `<button type="button" data-page="${i}" aria-label="${i + 1}번째 카드" aria-current="${i === index}"></button>`).join("") + '</div>' : "") +
        (edit ? '<button type="button" class="cap-view__edit">색상 변경</button>' : "") +
        (raze ? '<button type="button" class="cap-view__edit cap-view__raze" data-raze-one>도시 파괴</button>' : "");
    }
    let start, moved = false;
    box.onpointerdown = (e) => {
      if (!e.isPrimary) return;
      moved = false;
      start = e.target.closest("button") ? null : e;
    };
    box.onpointercancel = () => { start = null; };
    box.onpointerup = (e) => {
      if (!start || start.pointerId !== e.pointerId) return;
      const dx = e.clientX - start.clientX, dy = e.clientY - start.clientY;
      start = null;
      moved = Math.hypot(dx, dy) > 12;
      if (list.length > 1 && Math.abs(dx) > Math.max(32, Math.abs(dy))) render(index + (dx < 0 ? 1 : -1));
    };
    box.onkeydown = (e) => {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        render(index + (e.key === "ArrowRight" ? 1 : -1));
        box.focus();
      } else if (e.target === box && e.key === "Enter") closeSheet();
    };
    box.onclick = (e) => {
      e.stopPropagation();
      if (moved && e.detail) return;
      const b = e.target.closest("button");
      if (!b) return closeSheet();
      if (b.dataset.page != null) { render(Number(b.dataset.page)); box.focus(); return; }
      if (b.dataset.razeOne != null) return razeAsk(grp);
      const { card: id, color } = list[index], c = card(id);
      S.zoomColor = color;
      const colors = c.colors === "*" ? K().modeOf(G()).colors : c.colors.split("");
      const rot = colors.filter((k) => k !== color).map((k) => [colorName(k), { t: "arrange", card: id, color: k }, "장 수에 세지 않음"]);
      openSheet(cname(id), rot, "", id);
    };
    render(index);
    if (!d.open) d.showModal();
    box.focus();
    snd("pick");
  }

  function setsDots(g, seat) {
    const n = g.sets[seat].length, need = K().modeOf(g).setsToWin;
    return `<span class="cap-sets" aria-label="완성 세트 ${n}/${need}">${Array.from({ length: need }, (_, i) => `<i class="${i < n ? "is-on" : ""}"></i>`).join("")}</span>`;
  }

  // 현황판(사용자 2026-12-20 「상태창 · 몇 달러 · 승리 진행률」 → 2026-12-20 지도판 개편): 네이비 가죽 명판 + 황동 테
  //  2026-12-24 「가운데 우리 캐릭터 · 서로 마주보게」: 현황판 = 얼굴 액자(capital-hero.css) — 얼굴(내 얼굴을 누르면 말풍선) · 이름 · 세트 · 금화(누르면 은행 내역), 상대는 손패 뒷면 장 수만큼
  function statHtml(g, seat, mine) {
    const ids = g.bank[seat], n = g.sets[seat].length, need = K().modeOf(g).setsToWin;
    // 완성 세트 칸 = 그 도시 그림이 든 금화(내 것은 판에 파 놓은 진열 칸 안에 크게)
    const segs = Array.from({ length: need }, (_, i) => `<i class="${i < n ? "is-on" : ""}">${i < n ? `<img src="${esc(CC().cover(g.sets[seat][i]))}" alt="" draggable="false">` : ""}</i>`).join("");
    const turn = g.phase === "play" && g.turn && g.turn.seat === seat;
    const on = !mine ? otherOnline() : null;
    const hc = g.handCount[seat];
    // 상대 손패 = 뒷면을 장 수만큼 부채로 + 숫자 — 장 수가 바뀌면 숫자가 톡 튐
    const hand = mine ? "" : `<span class="cap-stat__hand${live("ohc:" + seat + ":" + hc, 650) ? " is-bump" : ""}" style="--hc:${hc}" role="img" aria-label="${esc(nameOf(g, seat))} 손패 ${hc}장">${Array.from({ length: hc }, (_, i) => `<i style="--d:${i - (hc - 1) / 2}"></i>`).join("")}</span>`;
    const name = nameOf(g, seat), f = JJ.capitalJuice && JJ.capitalJuice.faceOf(name);
    const pic = `<span class="cap-hero__pic ${f ? f.cls : ""}${mine ? " is-blue" : ""}">${f ? `<img src="${esc(f.src)}" alt="" draggable="false">` : ""}</span><i class="cap-hero__fr"></i>`;
    return `<div class="cap-stat ${mine ? "cap-stat--me" : "cap-stat--op"}${n >= need - 1 && n < need ? " is-close" : ""}${turn ? " is-turn" : ""}">
      <span class="cap-stat__who"${mine && g.phase !== "over" && JJ.capitalJuice ? JJ.capitalJuice.avatarAttr : ""}>${pic}<b>${esc(name)}</b>${on == null ? "" : `<i class="cap-stat__on${on ? " is-on" : ""}" title="${on ? "접속 중" : "자리 비움"}"></i>`}</span>
      <button class="cap-bank cap-stat__cash" type="button" data-bank="${seat}" aria-label="가진 돈 $${K().balance(g,seat)}"><small>$</small><b>${K().balance(g,seat)}</b></button>
      <span class="cap-stat__win" role="img" aria-label="승리까지 완성 세트 ${n}/${need}"><span class="cap-stat__bar${need >= 4 ? " is-long" : ""}">${segs}</span><em>${n}<small>/${need}</small></em></span>
      ${guardHtml(g, seat)}${hand}
    </div>`;
  }

  // 깔아 둔 보험(2026-12-20): 현황판 안 작은 금빛 우산 — 둘 다 보이고, 누르면 카드를 크게. 막는 순간엔 터지며 사라짐(손맛은 spotFrom)
  function guardHtml(g, seat) {
    const ids = (g.guard && g.guard[seat]) || [];
    if (!ids.length) return "";
    // 얼굴을 감싸는 푸른 수정 방어막(사용자 2026-12-24 하스스톤 면역 화면을 보여 주며 「방어막 느낌」) — 움직임 · 깨짐 · 사라짐은 capital-ward.js. 상대 얼굴을 누르면 보험 카드(내 얼굴은 말풍선)
    return `<button class="cap-immune${live("grd:" + seat + ":" + ids[0], 900) ? " is-new" : ""}" type="button" data-guard="${ids[0]}"${seat === g.me ? ' tabindex="-1"' : ""} aria-label="${esc(nameOf(g, seat))} 보험 깔림 — 다음 내 턴 전까지 첫 공격을 한 번 막아요"><canvas data-ward="${seat}" aria-hidden="true"></canvas></button>`;
  }

  /* ---------- 글자 알림(연출 이벤트 → 한 줄) ---------- */
  function describe(e, g) {
    const n = (s) => nameOf(g, s);
    const cn = (id) => (id != null ? cname(id) : "");
    switch (e.type) {
      case "firstReveal": return `선공 카드 공개 — ${n(0)} $${e.values[e.picks[0]]} · ${n(1)} $${e.values[e.picks[1]]} → ${n(e.first)} 선공`;
      case "turn": return `${n(e.seat)}의 ${e.n}번째 턴`;
      case "draw": return `${n(e.seat)} ${e.n}장 뽑음`;
      case "reshuffle": return `덱 ${e.n}장 재구성${e.issued ? " · 재발행 $"+e.issued : ""}`;
      case "stage": return `${stages[e.stage]} 진입`;
      case "fee": return `${n(e.seat)} 중앙은행 −$${e.amount}`;
      case "levy": return `${n(e.seat)} 중앙은행 −$${e.amount}`;
      case "airport": return `${n(e.seat)} 공항 이용료 $1 지불`;
      case "drawGame": return "최종 정산 · 무승부";
      case "finalRound": return "덱 소진 · 이번 턴 후 한 턴씩 더 진행해요";
      case "bank": return `${n(e.seat)} 은행에 ${cn(e.card)} ($${card(e.card).value})`;
      case "prop": return card(e.card).kind === "wild" ? `${n(e.seat)} ${cn(e.card)} → ${colorName(e.color)}` : `${n(e.seat)} ${colorName(e.color)} 부동산 놓음`;
      case "action": return `${n(e.seat)} ${cn(e.card)}`;
      case "build": return `${n(e.seat)} ${e.act === "house" ? "주택" : "호텔"} 건설`;
      case "attack": return `${n(e.seat)} → ${n(e.target)}: ${cn(e.card)}${e.amount ? " $" + e.amount : ""}${e.doubles && e.doubles.length ? " (×" + Math.pow(2, e.doubles.length) + ")" : ""}`;
      case "defenseResult": return e.answer === "no" ? `${n(e.by)} 거래거부!` : `${n(e.by)} ${e.auto ? "응답 없음 → 수락" : "수락"}`;
      case "cancelled": return `공격이 막혔어요`;
      case "nothingToPay": return `${n(e.seat)} 낼 자산이 없어요`;
      case "payAsk": return `${n(e.from)} → ${n(e.to)} $${e.amount} 지불 차례`;
      case "pay": return `${n(e.from)} → ${n(e.to)} $${e.total} 지불${e.cash ? " · 현금" : " ("+e.cards.length+"장)"}`;
      case "steal": return `${n(e.seat)} ${cn(e.card)} 강탈`;
      case "swap": return `${n(e.seat)} ${cn(e.give)} ↔ ${cn(e.take)} 맞교환`;
      case "buyout": return `${n(e.seat)} ${colorName(e.color)} 세트 인수`;
      case "guard": return `${n(e.seat)} 보험을 깔았어요`;
      case "guardExpired": return `${n(e.seat)} 보험 만료`;
      case "insured": return `${n(e.seat)}의 보험이 ${eul(cn(e.attackCard))} 막았어요`;
      case "demolish": return `${n(e.seat)} ${n(e.from)}의 ${e.building ? (e.building === "hotel" ? "호텔" : "주택") : cn(e.card)} 철거`;
      case "auction": return `${n(e.seat)} 경매 — ${cn(e.lot)}`;
      case "auctionNone": return `경매할 부동산이 덱에 없어요`;
      case "auctionResult": return `${n(e.winner)} ${cn(e.lot)} 낙찰 · $${e.bids[e.winner]}${e.bids[0] === e.bids[1] ? " (같은 금액 → 연 사람)" : ""}`;
      case "end": return `${n(e.seat)} 턴 끝${e.discarded.length ? " · " + e.discarded.length + "장 버림" : ""}`;
      case "arrange": return `${n(e.seat)} 와일드를 ${colorName(e.color)}로`;
      case "lastTurn": return `${n(e.seat)} ${K().modeOf(g).setsToWin}세트 완성 · ${n(1 - e.seat)}의 마지막 턴`;
      case "raze": return `${n(e.seat)} ${colorName(e.color)} 파괴`;
      case "toHand": return `${n(e.seat)} ${e.done ? "이미 완성한 도시라" : "판 7칸이 다 차서"} ${cn(e.card)} 손패로`;
      case "buildingsMoved": return `세트가 깨져 건물이 은행으로`;
      case "win": return `${n(e.seat)} 승리!${e.byResign ? " (상대 기권)" : ""}`;
      case "resign": return `${n(e.seat)} 기권`;
      default: return "";
    }
  }

  // 왼쪽 세로 「쓴 카드」 줄 (사용자 2026-12-19 「왼쪽은 어떤 카드 썼는지 작게」 v6.1) — 최근에 낸 카드 작은 그림, 누르면 크게 + 한 줄
  const HIST = { bank: 1, prop: 1, action: 1, attack: 1, build: 1, guard: 1 };
  function histItems(g, max) {
    const out = [], seen = new Set(), lim = max || 6;
    for (let i = g.log.length - 1; i >= 0 && out.length < lim; i--) {
      const e = g.log[i];
      if (!HIST[e.type] || e.card == null || seen.has(e.card)) continue;
      seen.add(e.card); out.push(e);
    }
    return out;
  }
  // 기록 수납함(지도판 개편): 왼쪽 나무 틀 안 · 게임판 세로 가운데, 최근 4장(낮은 화면 3장) 위가 가장 최근 · 번호 배지. 맨 아래 「전체 기록」
  //   쓴 카드를 그대로 작게(사용자 2026-12-24 「카드 쓴거 그냥 작게해서 보여주기로 했잖아」) — 오래된 것부터 포개서 맨 앞이 가장 최근
  function histHtml(g) {
    return `<div class="cap-histbox"><ol class="cap-hist" aria-label="최근에 낸 카드">${histItems(g).slice(0, 3).reverse().map((e) => `<li class="${e.seat === g.me ? "is-me" : "is-op"}" data-hist="${e.seq}"><span class="cap-hist__pic">${face(e.card, { cls: "cap-card--hist" })}</span></li>`).join("")}</ol>
      <button class="cap-histbox__all" type="button" data-hist-all aria-label="전체 기록 보기"><i></i><i></i><i></i></button></div>`;
  }

  /* ---------- 접속 표시 (사용자 요청 2026-12-19 v6.0.2 「동시에 접속했으면 알 수 있게」) ---------- */
  // 실시간 방식 = Firebase 접속 표시, 폴링 방식 = 서버가 마지막으로 본 시각(25초 이내면 접속 중)
  const SEEN_MS = 25000;
  function otherOnline() {
    if (net().mode() === "emu") return null;
    if (net().live && net().live()) return S.conn ? !!S.conn.other : null;
    const seen = S.rv && S.rv.seen;
    if (!seen) return null;
    const t = Math.max(0, ...Object.values(seen).map(Number));
    return !!t && S.rv.now - t < SEEN_MS;
  }
  function myName() {
    const n = (S.rv && S.rv.me && S.rv.me.name) || "";
    const ps = (JJ.config && JJ.config.people) || ["준호", "조안"];
    return ps.find((p) => n.includes(p)) || ps[0];
  }
  function otherName() {
    const ps = (JJ.config && JJ.config.people) || ["준호", "조안"];
    const me = myName();
    return ps.find((p) => p !== me) || "상대";
  }
  // 상대가 들어오면 한 번 알림
  function notePresence() {
    if (!S) return;
    const on = otherOnline();
    if (S.wasOn === false && on === true) JJ.toast(`${otherName()}이(가) 들어왔어요.`);
    if (on != null) S.wasOn = on;
  }
  // 승패(서버 기록, v6.1): 나 · 상대 { w, l }
  function record() {
    if (S && S.solo) { const x = solo().record(solo().rival()); return { me: { w: x.w, l: x.l }, other: { w: x.l, l: x.w }, any: true }; }
    const rv = S && S.rv, st = (rv && rv.stats) || {}, me = rv && rv.me && rv.me.email;
    const other = Object.keys(st).find((k) => k !== me);
    return { me: st[me] || { w: 0, l: 0 }, other: (other && st[other]) || { w: 0, l: 0 }, any: Object.keys(st).length > 0 };
  }
  const winsHtml = (x) => `<span class="cap-seat__rec" aria-label="${x.w}승 ${x.l}패"><b>${x.w}</b>승 <b>${x.l}</b>패</span>`;
  // 받침에 따라 이/가 · 은/는 (이름 뒤 조사)
  const josa = (w, a, b) => { const c = (w || "").charCodeAt(w.length - 1) - 0xac00; return c >= 0 && c <= 11171 && c % 28 ? a : b; };

  /* ---------- 대기 화면(로비) — 카드 테이블 (사용자 요청 2026-12-19 「레이아웃 개선 · 텍스트 줄이고 카드게임 느낌」) ----------
   * 네이비 테이블 위에 두 사람의 「플레이어 카드」가 마주 보고, 가운데 승 수 · 아래 할 일 단추 하나(두 개)만.
   * 상태 설명은 테이블 위 한 줄로만. 규칙 설명은 넣지 않음(사용자 「규칙은 굳이 설명 안해도됨」). */
  function seatsHtml(r) {
    const on = otherOnline();
    const me = myName(), other = otherName();
    const rec = record();
    // 얼굴 그림(사용자 시안 2026-12-20 「우리 얼굴 그림 들어가게」) — 없거나 못 읽으면 예전 첫 글자 동그라미
    const ppl = (JJ.config && JJ.config.people) || [];
    const face = (name) => (ppl[0] && name.indexOf(ppl[0]) >= 0 ? "junho" : ppl[1] && name.indexOf(ppl[1]) >= 0 ? "joan" : "");
    const seat = (name, cls, state, x, mine) => `<div class="cap-seat ${cls}">
        <span class="cap-seat__card" aria-hidden="true"><i class="cap-seat__pip">${esc(name.slice(0, 1))}</i><span class="cap-seat__av${face(name) ? " has-face" : ""}">${face(name) ? `<img src="assets/img/capital/faces/${face(name)}.webp?v=2" alt="" decoding="async" onerror="this.parentNode.classList.remove('has-face');this.remove()">` : ""}<b>${esc(name.slice(0, 1))}</b><i></i></span><i class="cap-seat__pip is-rot">${esc(name.slice(0, 1))}</i><b class="cap-seat__bar">${esc(name)}</b>${mine ? `<em class="cap-seat__me">나</em>` : ""}</span>
        <b class="cap-seat__name">${esc(name)}</b>
        <span class="cap-seat__st">${state}</span>
        ${winsHtml(x)}
      </div>`;
    const otSt = on == null ? "" : on ? "접속 중" : "자리 비움";
    return `<div class="cap-seats" role="group" aria-label="두 사람 자리">
        ${seat(me, "is-me" + (on == null ? "" : " is-on"), on == null ? "" : "접속 중", rec.me, true)}
        ${seat(other, (on ? "is-on" : on === false ? "is-away" : ""), otSt, rec.other, false)}
      </div>`;
  }
  // 지금 상태 한 줄 + 할 일 단추
  function matchState(r) {
    const other = otherName();
    if (!r) return { k: "ready", t: "한 판 할까요?", b: `<button class="btn cap-go" type="button" data-op="invite">대전 신청</button>` };
    if (r.status === "busy") return { k: "busy", t: "다른 경기가 진행 중이에요", b: "" };
    if (r.status === "invited" && r.iAmHost) return { k: "wait", t: `${other}의 수락을 기다려요`, b: `<button class="btn cap-go cap-go--ghost" type="button" data-op="cancel">신청 취소</button>` };
    if (r.status === "invited") return { k: "ask", t: `${other}${josa(other, "이", "가")} 대전을 신청했어요`, b: `<div class="cap-row"><button class="btn cap-go" type="button" data-op="accept">수락</button><button class="btn cap-go cap-go--ghost" type="button" data-op="decline">거절</button></div>` };
    if (r.status === "active") return { k: "live", t: "경기 중", b: `<button class="btn cap-go" type="button" data-open-play>경기 화면 열기</button>` };
    if (r.status === "over") {
      const w = nameOf(r.game, r.game.winner);
      return { k: "over", t: r.game.winner==null ? "무승부" : `${w} 승리`, b: `<div class="cap-row"><button class="btn cap-go" type="button" data-again>다시 한 판</button><button class="btn cap-go cap-go--ghost" type="button" data-open-play>마지막 판 보기</button></div>` };
    }
    return { k: "", t: "", b: "" };
  }

  // 제목 그림(v6.16.0 · 힉스필드) — 대기 · 로딩 화면 공통
  const LOGO = `<img class="cap-logo" src="assets/img/capital/lux/logo.webp" width="1000" height="539" alt="CAPITAL DEAL" decoding="async">`;
  /* ---------- 로비 ---------- */
  const modeKey = "jj.capital.matchMode";
  function selectedMode() {
    if (S.matchMode) return S.matchMode;
    try { return localStorage.getItem(modeKey) === "long" ? "long" : "classic"; }
    catch (_) { return "classic"; }
  }
  function modeBar(r) {
    const title = { classic: "오리지널", long: "오리지널 LONG" };
    if (r && r.status !== "over") {
      if (!r.mode) return "";
      return `<small class="cap-mode-info">${title[r.mode]} · ${K().modeOf(r).setsToWin}세트 승리</small>`;
    }
    return `<div class="cap-mode" role="group" aria-label="경기 방식">${Object.keys(title).map(k => {
      const rule = K().MODES[k];
      return `<button type="button" data-match-mode="${k}" aria-pressed="${selectedMode() === k}"><span>${title[k]}</span><small>${rule.setsToWin}세트 승리 · ${rule.size}장</small></button>`;
    }).join("")}</div>`;
  }
  /* ---------- 혼자 하기 대기 화면 (#play--solo, 2026-12-22 v6.8) ----------
   * 둘이 하기와 같은 카드 테이블 — 상대 카드 세 장(누르면 고름) · 경기 방식 · 시작. 하던 판이 있으면 「이어서 하기」가 먼저. */
  const solo = () => JJ.capitalSolo;
  function soloLobby() {
    const r = S.rv && S.rv.room, live = !!r && r.status === "active", cur = live ? solo().rival() : solo().level();
    const seats = solo().levels().map((x) => { const c = solo().record(x.id); return `<button class="cap-seat cap-foe" type="button" data-foe="${x.id}" aria-pressed="${x.id === cur}"${live && x.id !== cur ? " disabled" : ""}>
        <span class="cap-foe__card"><img src="${esc(x.img)}" alt="" decoding="async"><em>${esc(x.tag)}</em></span>
        <b class="cap-seat__name">${esc(x.name)}</b>${winsHtml(c)}</button>`; }).join("");
    const mode = live ? modeBar(r) : modeBar(null);
    const btn = live ? `<div class="cap-row"><button class="btn cap-go" type="button" data-open-play>이어서 하기</button><button class="btn cap-go cap-go--ghost" type="button" data-solo-start>새로 시작</button></div>`
      : `<button class="btn cap-go" type="button" data-solo-start>시작</button>`;
    return `<div class="cap-lobby"><div class="cap-table cap-match cap-solo">
        ${LOGO}<p class="cap-table__state" role="status">${live ? "하던 판이 있어요" : "누구와 둘까요?"}</p>
        <div class="cap-seats cap-foes" role="group" aria-label="컴퓨터 상대">${seats}</div>
        <div class="cap-match__body">${mode}${btn}</div></div>
      <div class="cap-lobby__foot"><div class="cap-lobby__row"><a class="cap-demo-link is-tab" href="#/play"><span aria-hidden="true">‹</span> 둘이 하기</a><a class="cap-demo-link" href="#/play/demo">둘러보기 판 <span aria-hidden="true">›</span></a></div></div></div>`;
  }
  function soloStart() {
    landscape(); closeSheet();
    solo().start(solo().level(), selectedMode());
    S.rv = null; S.lastSeq = -1; S.seen = null; S.hint = null; S.open = true; S.autoOpen = false;
    refresh();
  }
  function lobby() {
    if (S.solo) return soloLobby();
    const rv = S.rv;
    const emu = net().mode() === "emu";
    const users = net().emu.users();
    const emuBar = emu ? `<details class="cap-emu"${S.emuOpen ? " open" : ""} data-emu-box><summary>연습 모드 · ${esc(ro(users[net().emu.as()].name))}</summary>
        <p>${net().reason() === "server-old" ? "서버 업데이트 전이라" : "미리보기라"} 이 브라우저 안에서 판정해요.</p>
        <div class="cap-row" role="group" aria-label="누구로 할지">${users.map((u, i) => `<button class="btn btn--sm ${net().emu.as() === i ? "btn--primary" : "btn--ghost"}" type="button" data-as="${i}" aria-pressed="${net().emu.as() === i}">${esc(ro(u.name))}</button>`).join("")}
        <button class="btn btn--sm btn--ghost" type="button" data-open-other>새 탭에서 ${esc(ro(users[1 - net().emu.as()].name))}</button>
        <button class="btn btn--sm btn--ghost" type="button" data-emu-reset>기록 지우기</button></div>
      </details>` : "";
    // 로딩: 카드 뒷면 다섯 장이 차례로 들썩이는 덱 + 이름 · 상태 (사용자 2026-12-20 「로딩화면 제대로 만들어라」)
    // 5초가 넘으면 서버(Apps Script)가 깨어나는 중이라는 한 줄이 이어서 나타남 — CSS 지연만, 진행률은 지어내지 않음
    if (!rv) return `<div class="cap-lobby"><div class="cap-table is-loading" role="status" aria-live="polite"><div class="cap-load">
        <span class="cap-load__deck" aria-hidden="true">${[0, 1, 2, 3, 4].map((i) => `<span class="cap-back cap-load__c" style="--i:${i}"></span>`).join("")}</span>
        ${LOGO}
        <p class="cap-load__msg">테이블을 준비하고 있어요<span class="cap-load__dots" aria-hidden="true"><i></i><i></i><i></i></span></p>
        <p class="cap-load__slow">처음 열 때는 서버가 깨어나느라 몇 초 더 걸려요</p>
      </div></div>${emuBar}</div>`;
    const r = rv.room;
    if (r && r.status === "over" && !S.matchMode) S.matchMode = r.mode || "classic";
    const m = matchState(r);
    const past = (rv.past || []).filter((x) => x.result === "win").slice(-5).reverse();
    return `<div class="cap-lobby">
      <div class="cap-table cap-match" data-state="${m.k}">
        ${LOGO}
        <p class="cap-table__state" role="status" aria-live="polite">${esc(m.t)}</p>
        ${seatsHtml(r)}
        <div class="cap-match__body">${modeBar(r)}${m.b}</div>
      </div>
      <div class="cap-lobby__foot">
        <div class="cap-lobby__row">
        ${past.length ? `<div class="cap-past" aria-label="최근 경기"><span class="cap-past__k">최근</span><ul>${past.map((x) => { const w = x.winner === rv.me.email; return `<li class="${w ? "is-w" : "is-l"}" title="${new Date(x.at).toLocaleDateString("ko-KR")} · ${x.turns}턴"><b>${w ? "승" : "패"}</b><small>${new Date(x.at).toLocaleDateString("ko-KR", { month: "numeric", day: "numeric" })}</small></li>`; }).join("")}</ul></div>` : "<span></span>"}
        <a class="cap-demo-link is-tab" href="#/play/solo">혼자 하기 <span aria-hidden="true">›</span></a>
        </div>
        ${emuBar}
      </div>
    </div>`;
  }

  // 연결 상태(실시간 방식일 때만): 내 연결 · 상대 접속 · 다른 기기에서 열림
  function connHtml(g) {
    const c = S.conn;
    if (!c) { const on = otherOnline(); return on == null ? "" : `<span class="cap-conn${on ? " is-on" : ""}" role="status"><i></i>${esc(nameOf(g, 1 - g.me))} ${on ? "접속 중" : "자리 비움"}</span>`; }
    if (c.takenOver) return `<span class="cap-conn is-off" role="status">다른 기기에서 열었어요 <button class="cap-x cap-x--txt" type="button" data-takeback>여기서 하기</button></span>`;
    if (!c.connected) return `<span class="cap-conn is-off" role="status">다시 연결하는 중…</span>`;
    return `<span class="cap-conn${c.other ? " is-on" : ""}" role="status"><i></i>${esc(nameOf(g, 1 - g.me))} ${c.other ? "접속 중" : "자리 비움"}</span>`;
  }

  /* ---------- 플레이 화면 = 빈티지 세계지도 판 (사용자 2026-12-20 「게임 인터페이스 전면 리디자인」 A안) ----------
   * 층: 00 바깥 · 01 양피지 지도(world-map.webp) · 02 호두나무 틀 + 황동 모서리 · 03 부동산 · 04 현황판 · 기록 · 턴 종료 · 05 손패 · 06 연출 · 07 창.
   * 그림(지도 · 나무 · 가죽 · 황동)은 assets/img/capital/board/ — 카드 · 단추 · 숫자는 모두 화면에서 그림(배경 한 장에 합성하지 않음).
   * 배치 값은 capital-map.css 의 변수(--fr 틀 두께 · --line 가운데 선 · --hv 손패 높이 …) 한 곳.
   * 나는 늘 아래 · 상대는 늘 위. 일반 머리 줄(.cap-top)은 없애고 나가기 · 소리 · 음성 · 기권은 오른쪽 위 황동 톱니 메뉴. */
  const GEAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 8.6a3.4 3.4 0 1 0 0 6.8 3.4 3.4 0 0 0 0-6.8z"/><path d="M19.4 13.5a7.6 7.6 0 0 0 0-3l2-1.6-2-3.4-2.4 1a7.5 7.5 0 0 0-2.6-1.5L14 2.5h-4l-.4 2.5A7.5 7.5 0 0 0 7 6.5l-2.4-1-2 3.4 2 1.6a7.6 7.6 0 0 0 0 3l-2 1.6 2 3.4 2.4-1a7.5 7.5 0 0 0 2.6 1.5l.4 2.5h4l.4-2.5a7.5 7.5 0 0 0 2.6-1.5l2.4 1 2-3.4z"/></svg>';
  const DECK_ICO = '<svg viewBox="0 0 28 22" aria-hidden="true"><rect x="2.5" y="4.5" width="11" height="15" rx="1.6" transform="rotate(-9 8 12)"/><rect x="11" y="2.5" width="11" height="15" rx="1.6" transform="rotate(7 16.5 10)"/></svg>';
  function menuHtml(g, ended) {
    const vs = JJ.capitalVoice ? JJ.capitalVoice.state().st : "off";
    const voiceOn = vs !== "off";
    const snd0 = JJ.capitalSound && JJ.capitalSound.on();
    const bgm = !!(JJ.capitalSound && JJ.capitalSound.bgm && JJ.capitalSound.bgm.on());
    const arm = S.resignArm && Date.now() - S.resignArm < 3000;
    const lowG = !!(JJ.capitalCalm && JJ.capitalCalm.low());
    return `<div class="cap-menu${S.menu ? " is-open" : ""}">
      ${voiceOn && !S.menu && JJ.capitalVoice ? `<span class="cap-menu__live">${JJ.capitalVoice.html()}</span>` : ""}
      ${S.solo ? (ended ? "" : hintBtn(g)) : S.demo ? demoBar() : net().mode() === "emu" ? `<span class="cap-top__emu">연습 · ${esc(nameOf(g, g.me))}</span>` : ""}
      <button class="cap-gear" type="button" data-menu aria-expanded="${S.menu ? "true" : "false"}" aria-label="설정 메뉴">${GEAR}</button>
      ${S.menu ? `<div class="cap-menu__panel" role="menu">
        <button class="cap-menu__it" type="button" role="menuitem" data-close-play><span class="cap-menu__ic">←</span>나가기<small>대기 화면</small></button>
        <button class="cap-menu__it" type="button" role="menuitemcheckbox" data-music aria-checked="${bgm}"><span class="cap-menu__ic">${MUSIC}</span>배경음악<i class="cap-menu__sw${bgm ? " is-on" : ""}"></i></button>
        <button class="cap-menu__it" type="button" role="menuitemcheckbox" data-sound aria-checked="${snd0 ? "true" : "false"}"><span class="cap-menu__ic"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 9a4 4 0 0 1 0 6"/></svg></span>효과음<i class="cap-menu__sw${snd0 ? " is-on" : ""}"></i></button>
        <button class="cap-menu__it" type="button" role="menuitemcheckbox" data-lowgfx aria-checked="${lowG}"><span class="cap-menu__ic"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9"/></svg></span>그래픽 낮음<i class="cap-menu__sw${lowG ? " is-on" : ""}"></i></button>
        ${S.solo ? "" : `<div class="cap-menu__voice">${JJ.capitalVoice ? JJ.capitalVoice.bar("menu") : ""}</div>`}
        ${connHtml(g)}
        ${ended ? "" : `<button class="cap-menu__it cap-menu__it--resign${arm ? " is-armed" : ""}" type="button" role="menuitem" data-resign><span class="cap-menu__ic">⚑</span>${arm ? "한 번 더 누르면 기권" : "기권"}</button>`}
      </div>` : ""}
    </div>`;
  }
  /* ---------- 힌트 (혼자 하기에서만, 2026-12-22 v6.8) ----------
   * 전구를 누르면 지금 가장 좋은 수 하나를 카드의 금빛 테 + 한 줄로 알려 줌(규칙 글 대신 두면서 배움). 컴퓨터 상대와 같은 머리(capital-bot.js). */
  const BULB = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.3 1.1 2.2h5c0-.9.4-1.6 1.1-2.2A6 6 0 0 0 12 3z"/></svg>';
  function hintBtn(g) {
    const can = g.phase === "play" && g.turn && g.turn.seat === g.me && !g.pending;
    return `<button class="cap-hintbtn" type="button" data-hint ${can ? "" : "disabled"} aria-label="힌트 보기">${BULB}<span>힌트</span></button>`;
  }
  function hintText(g, h) {
    const m = h.cmd, op = 1 - g.me, grp = (id, s) => { const x = g.field[s].find((y) => y.id === id); return x ? colorName(x.color) : ""; };
    if (h.why === "end") return "더 낼 카드가 없어요. 턴을 끝내요";
    if (h.why === "arrange") return `판의 와일드를 ${ro(colorName(m.color))} 바꿔요`;
    if (h.why === "raze") return `${eul(grp(m.group, g.me))} 파괴해 자리를 만들어요`;
    const n = cname(m.card);
    if (h.why === "prop") return n === colorName(m.color) ? `${eul(n)} 내려놓아요` : `${eul(n)} ${colorName(m.color)}에 놓아요`;
    if (h.why === "bank") return `${eul(n)} 은행에 넣어요`;
    if (h.why === "rent") return `${colorName(m.color)} 임대료를 청구해요${m.doubles ? " · 2배와 함께" : ""}`;
    if (h.why === "build") return `${colorName(g.field[g.me].find((x) => x.id === m.group).color)}에 ${eul(n)} 지어요`;
    if (h.why === "steal") return `${n} · 상대의 ${eul(cname(m.take))} 가져와요`;
    if (h.why === "swap") return `${n} · 내 ${cname(m.give)} ↔ 상대 ${cname(m.take)}`;
    if (h.why === "buyout") return `${n} · 상대 ${grp(m.group, op)} 세트를 가져와요`;
    if (h.why === "demolish") return `${n} · 상대 ${m.take != null ? cname(m.take) : grp(m.group, op) + " 건물"} 철거`;
    return `${eul(n)} 써요`;
  }
  function showHint() {
    const g = G(), h = g && JJ.capitalBot.hint(g);
    if (!h) return;
    S.hint = { ver: g.ver, card: h.cmd.t === "play" ? h.cmd.card : null, end: h.why === "end" };
    snd("pick");
    flash(hintText(g, h), 3600);
    draw();
  }
  function playHtml() {
    const g = G();
    const me = g.me, op = 1 - me;
    const t = g.turn, myTurn = t && t.seat === me && g.phase === "play";
    const p = g.pending;
    const ended = g.phase === "over";
    const near=!ended && g.phase==="play" ? g.sets.filter(x=>x.length===K().modeOf(g).setsToWin-1).length : 0;
    const per = (t && t.max) || K().RULES.playsPerTurn || 3;
    // 남은 행동 = 턴 종료 위 황동 램프 3개(지금 차례인 사람의 남은 수만 켜짐) — 세트 진행(현황판)과 다른 정보
    const lamps = g.phase === "play" && t ? `<span class="cap-lamps${myTurn ? "" : " is-theirs"}" role="img" aria-label="${myTurn ? "내" : esc(nameOf(g, op))} 남은 행동 ${t.left}/${per}">${Array.from({ length: per }, (_, i) => `<i${i < t.left ? ' class="is-on"' : ""}></i>`).join("")}</span>` : "";
    // 차례 시간(서버 시계): 램프 옆 작은 숫자 + 가는 막대, 공격 · 지불 중에는 멈춤
    const clk = !ended && g.phase === "play" && t && t.deadline ? `<span class="cap-clock${myTurn ? " is-mine" : ""}${t.paused != null ? " is-paused" : ""}" data-turn-dl="${t.deadline}" data-turn-paused="${t.paused != null ? t.paused : ""}" data-mine="${myTurn ? 1 : 0}" role="timer" aria-label="차례 남은 시간"><i><b></b></i>${DIAL}<em data-turn-sec></em></span>` : "";
    // 도화선(v6.4.2): 마지막 20초 — 명판 옆 심지가 위에서 아래로 타들어 감, 바닥에 닿으면 차례 끝
    const fuse = clk ? `<span class="cap-fuse${myTurn ? " is-mine" : ""}" data-fuse aria-hidden="true"><i class="cap-fuse__rope"></i><i class="cap-fuse__spark"><s></s><s></s><s></s></i></span>` : "";
    const log = g.log.slice(-4).map((e) => describe(e, g)).filter(Boolean).reverse();
    const c = S.conn, warn = c && (c.takenOver || !c.connected);
    return `
      <div class="cap-tbl" aria-hidden="true">
        <i class="cap-tbl__map"></i><i class="cap-amb is-city" style="--k:${Math.min(1, (g.sets[0].length + g.sets[1].length) / K().modeOf(g).setsToWin).toFixed(2)}"></i><i class="cap-amb-pile"></i>${g.economy ? `<i class="cap-tbl__aura"><canvas width="384" height="192" data-aura></canvas><s></s></i><i class="cap-tbl__rim is-s1"></i><i class="cap-tbl__rim is-s2"></i><canvas class="cap-tbl__embers" data-embers></canvas>` : ""}
        <i class="cap-tbl__line"><span>${g.economy && last5(g)!=null && g.economy.remaining==null ? "LAST TURN" : near && !(g.economy && g.economy.remaining!=null) ? (near===2?"DOUBLE MATCH POINT":"MATCH POINT") : g.economy ? (g.economy.remaining!=null ? "FINAL ROUND · "+g.economy.remaining+"턴" : stages[g.economy.stage]) : "CAPITAL DEAL"}</span></i>
        <i class="cap-tbl__fr cap-tbl__fr--t"></i><i class="cap-tbl__fr cap-tbl__fr--b"></i><i class="cap-tbl__fr cap-tbl__fr--l"></i><i class="cap-tbl__fr cap-tbl__fr--r"></i>
        <i class="cap-tbl__cn is-tl"></i><i class="cap-tbl__cn is-tr"></i><i class="cap-tbl__cn is-bl"></i><i class="cap-tbl__cn is-br"></i>
      </div>
      ${histHtml(g)}
      <div class="cap-opp">
        <div class="cap-field" aria-label="${esc(nameOf(g, op))} 부동산">${groups(g, op, false)}</div>
      </div>
      <div class="cap-mine">
        <div class="cap-field" aria-label="내 부동산">${groups(g, me, true)}</div>
      </div>
      <div class="cap-side">
        <span class="cap-side__top">${lamps}${clk}</span>
        ${endBtn(g, myTurn && !p)}${fuse}
        <span class="cap-deck cap-pile${g.deckCount ? "" : " is-empty"}" data-deck style="--dk:${g.deckCount ? Math.max(1, Math.min(5, Math.ceil(5 * g.deckCount / (g.deckSize || 110)))) : 0}" aria-label="덱 ${g.deckCount}장 남음"><span class="cap-deck__ico">${DECK_ICO}</span><span class="cap-deck__n">덱 <b>${g.deckCount}</b>장</span></span>
        ${S.discard ? `<button class="cap-end2" type="button" data-discard-cancel>버리기 취소</button>` : ""}
        <ol class="cap-log sr-only" aria-live="polite">${log.map((x) => `<li>${esc(x)}</li>`).join("")}</ol>
      </div>
      <div class="cap-hand${S.discard ? " is-discard" : ""}">${g.hand.length ? g.hand.map((id, i) => `<span class="cap-slot" data-slot="${id}" style="--i:${i};--n:${g.hand.length}">${face(id, { cls: (S.discard && S.discard.has(id) ? "is-picked" : "") + (S.hint && S.hint.ver === g.ver && S.hint.card === id ? " is-hint" : "") + isNew("h", id), attr: " data-hand=\"1\"" })}</span>`).join("") : ""}</div>
      ${statHtml(g, op, false)}${statHtml(g, me, true)}
      ${menuHtml(g, ended)}
      ${warn ? `<div class="cap-warn">${connHtml(g)}</div>` : ""}
      ${pendingHtml(g)}

      ${S.aim ? aimHtml(g) : ""}
      ${g.phase === "first" ? firstHtml(g) : ""}
      ${S.flash ? `<div class="cap-flash" role="status">${esc(S.flash)}</div>` : ""}
      ${S.spot && !(g.pending && g.pending.kind === "defense" && g.pending.action.card === S.spot.id) ? spotHtml(S.spot, g.pending && g.pending.kind === "defense") : ""}
      ${ended ? (JJ.capitalJuice ? JJ.capitalJuice.overHtml(g, S.rv, record()) : `<div class="cap-over"><div class="cap-over__box"><p class="cap-over__t">${g.winner === me ? "승리했어요!" : `${esc(nameOf(g, g.winner))} 승리`}</p><p class="cap-over__sets">${g.sets[g.winner].map((k) => `<i data-c="${k}"></i>`).join("")}</p>${record().any ? `<p class="cap-over__rec"><span>나</span><b>${record().me.w}</b><em>:</em><b>${record().other.w}</b><span>${esc(nameOf(g, 1 - me))}</span></p>` : ""}<button class="btn btn--primary" type="button" data-close-play>로비로</button></div></div>`) : ""}
      <div class="cap-rotate" role="alert"><p>가로로 돌려 주세요</p>${screen.orientation?.lock && document.fullscreenEnabled ? '<button class="cap-rotate__back" type="button" data-landscape>가로 화면 열기</button>' : ""}<button class="cap-rotate__back" type="button" data-close-play>← 대기 화면</button></div>`;
  }

  // 턴 종료 = 가로로 긴 황동 명판(이중 테 · 양쪽 리벳) 두 면 — 앞 「턴 종료」(내 차례 · 골드) · 뒤 「상대 차례」(채도 낮춤), 차례가 바뀌면 세로로 뒤집힘
  // (사용자 2026-12-20 지도판 개편 「턴 종료 · 가로 명판 · 원형 장식 제거」 — 이전 END TURN 타원 메달을 대신함)
  // 차례 시계 = 황동 회중시계(v6.4.1, 사용자 「시간이 가는 느낌」): 줄어드는 금빛 호 · 도는 바늘 · 눈금 12개, 숫자는 가운데
  const DIAL = `<svg class="cap-dial" viewBox="0 0 100 100" aria-hidden="true"><circle class="cap-dial__face" cx="50" cy="50" r="46"/><circle class="cap-dial__bg" cx="50" cy="50" r="38"/><circle class="cap-dial__arc" cx="50" cy="50" r="38" pathLength="100" data-arc/>${Array.from({ length: 12 }, (_, i) => `<line class="cap-dial__tk" x1="50" y1="${i % 3 ? 8 : 6}" x2="50" y2="${i % 3 ? 12 : 14}" transform="rotate(${i * 30} 50 50)"/>`).join("")}<line class="cap-dial__hand" x1="50" y1="50" x2="50" y2="16" data-hand/><circle class="cap-dial__pin" cx="50" cy="50" r="4"/></svg>`;
  const FUSE_MS = 20000;
  function endBtn(g, mine) {
    const now = Date.now();
    // 내가 「턴종료」를 눌렀으면 서버 답을 기다리지 않고 바로 뒤집음(소리 · 연출은 capital-juice.js 의 endTurn)
    const sent = S.endSent && S.endSent.id === g.id && S.endSent.n === g.turn.n && now - S.endSent.at < 8000;
    if (mine && sent) mine = false;
    if (S.endWas != null && S.endWas !== mine) { S.endFlip = now + 650; if (mine) snd("turn"); else if (!sent) snd("plaque"); }   // 내 차례 = 명판 쿵 + 띵
    S.endWas = mine;
    const flip = S.endFlip && now < S.endFlip;
    const ready = mine && (g.turn.left <= 0 || !!(S.hint && S.hint.ver === g.ver && S.hint.end));
    const a = S.discard ? `버리기 <small>${S.discard.size}/${g.hand.length - K().modeOf(g).handLimit}</small>` : `턴종료`;   // 세로 명판 — 띄어쓰기 없이(사용자 「글자 여백 너무 띄웠고」)
    const busy = S.busy || (S.queue && S.queue.some((c) => c.t === "end")) ? " is-busy" : "";
    return `<button class="cap-end${mine ? " is-mine" : " is-theirs"}${flip ? " is-flip" : ""}${ready ? " is-ready" : ""}${busy}" type="button" data-end ${mine ? "" : "disabled"} aria-label="${mine ? (S.discard ? "고른 카드 버리고 턴 종료" : "턴 종료") : "상대 차례"}"><span class="cap-end__in"><span class="cap-end__f cap-end__f--a"><i class="cap-end__rv"></i><span class="cap-end__tx">${a}</span><i class="cap-end__rv"></i></span><span class="cap-end__f cap-end__f--b"><i class="cap-end__rv"></i><span class="cap-end__tx">상대차례</span><i class="cap-end__rv"></i></span></span></button>`;
  }

  function firstHtml(g) {
    const f = g.first;
    return `<div class="cap-first"><div class="cap-first__box">
      <p class="cap-first__t">선공 카드 한 장을 고르세요</p>
      <div class="cap-first__row">${Array.from({ length: f.shown }, (_, i) => {
        const mine = f.mine === i, other = f.other === i;
        return `<button class="cap-first__card${mine ? " is-mine" : ""}${other ? " is-other" : ""}" type="button" data-pick="${i}" ${f.mine != null || other ? "disabled" : ""}>${back()}${mine ? "<em>내 선택</em>" : other ? "<em>상대 선택</em>" : ""}</button>`;
      }).join("")}</div>
      <p class="cap-first__s">${f.mine == null ? "" : f.other == null ? "상대가 고르기를 기다리는 중…" : ""}</p>
    </div></div>`;
  }

  /* ---------- 청구서: 누가 → 누구에게 · 얼마 (사용자 2026-12-20 「지불 양이 얼마인지 헷갈린다 · 게임같은 느낌으로 명확히」) ----------
   * 방어 화면 옆(큰 판)과 지불 중 띠(bar) 두 곳에서 같은 모양. 「나」는 이름 대신 「나」로, 내가 낼 쪽이면 붉은 빛 · 받을 쪽이면 금빛. */
  function billHtml(g, o) {
    const me = g.me, who = (s) => (s === me ? "나" : nameOf(g, s));
    const role = o.from === me ? "pay" : o.to === me ? "get" : "watch";
    const title = o.reason === "rent" ? `임대료${o.color ? " · " + colorName(o.color) : ""}` : o.card != null ? cname(o.card) : (REASON[o.reason] || "지불");
    const mult = o.doubles ? Math.pow(2, o.doubles) : 1;
    const cash = K().balance(g,me), plan = role === "pay" && o.note == null ? cashPlan(g.bank[me] || [], o.amount) : null;
    const paid = plan ? sumIds(plan) : 0;
    const cut = g.economy && o.reason !== "rent" && cash >= o.amount ? Math.min(K().levy(g), cash - o.amount) : 0;   // 호황기 · 과열기의 채권 · 생일: 중앙은행 몫
    const note = o.note != null ? o.note
      : role === "pay" && g.economy && cash >= o.amount ? `받으면 내 돈 $${cash} → $${cash - o.amount - cut}${cut ? ` · 중앙은행 $${cut} 포함` : ""}`
      : role === "pay" ? (plan ? `받으면 내 돈 $${cash} → $${cash - paid}${paid > o.amount ? " · 잔돈 없음" : ""}` : `내 돈 $${cash} · 모자라면 부동산으로`)
      : role === "get" ? `막지 않으면 +$${o.amount}` : "";
    return `<div class="cap-bill${o.bar ? " cap-bill--bar" : ""}" data-role="${role}" role="status" aria-label="${esc(`${title}: ${who(o.from)} → ${who(o.to)} $${o.amount}`)}">
      <span class="cap-bill__t">${esc(title)}</span>
      <span class="cap-bill__flow"><span class="cap-bill__who is-from">${esc(who(o.from))}</span><i class="cap-bill__arrow" aria-hidden="true"></i><span class="cap-bill__who is-to">${esc(who(o.to))}</span></span>
      <b class="cap-bill__amt"><small>${role === "pay" ? "−" : role === "get" ? "+" : ""}$</small>${o.amount}</b>
      ${mult > 1 ? `<span class="cap-bill__calc">$${o.amount / mult} × ${mult}</span>` : ""}
      ${note ? `<span class="cap-bill__note">${esc(note)}</span>` : ""}${o.btn || ""}
    </div>`;
  }

  function draftHtml(g,p) {
    const mine=p.by===g.me, opening=p.kind==="opening", need=opening?1:2;
    const key=[g.id,p.kind,p.by,p.deadline].join("/");
    if(S.offerKey!==key) { S.offerKey=key; S.keep=[]; S.peek=false; }
    const peek=!opening && mine && S.peek;   // 「내 패 보기」(사용자 2026-12-21): 고르기 창을 잠시 걷고 판 · 손패를 봄
    const ready=S.keep.length===need;
    const title=opening?"시작 부동산":"손패로 받을 카드";
    const row=(p.cards || [null,null,null]).map(id=>{
      if(id==null) return back();
      const picked=S.keep.includes(id);
      return face(id,{attr:` data-offer="${id}" aria-pressed="${picked}"${mine?"":" disabled"}`,cls: picked?"is-kept":ready?"is-muted":""});
    }).join("");
    if(peek) return `<section class="cap-offer is-draft is-peek" data-ov="offer-${key}" aria-label="${title}"><button type="button" class="cap-offer__back" data-peek>카드 고르기로 돌아가기 · <span data-offer-time>${Math.max(0,Math.ceil((p.deadline-serverNow())/1000))}초</span></button></section>`;
    return `<section class="cap-offer${opening?" is-opening":" is-draft"}" data-ov="offer-${key}" aria-label="${title}">
      <h3>${opening?esc(nameOf(g,g.first.firstSeat))+" 선공 · ":""}${mine?title+" "+need+"장 선택":esc(nameOf(g,p.by))+" 선택 중"} <small data-offer-time>${Math.max(0,Math.ceil((p.deadline-serverNow())/1000))}초</small></h3>
      <div>${row}</div>
      ${mine && !opening ? `<p class="cap-offer__btns"><button type="button" class="cap-offer__peek" data-peek>내 패 보기</button><button type="button" class="cap-confirm" data-keep ${ready?"":"disabled"}>확정 · ${S.keep.length}/${need}</button></p>` : mine?`<button type="button" class="cap-confirm" data-keep ${ready?"":"disabled"}>확정 · ${S.keep.length}/${need}</button>`:""}
    </section>`;
  }
  function pendingHtml(g) {
    const p = g.pending, me = g.me;
    if (!p) return "";
    if (p.kind==="opening" || p.kind==="draft") return draftHtml(g,p);
    if (p.kind === "defense") {
      const a = p.action, w = p.window;
      const iAnswer = w.by === me;
      // 흰 상자 없이 어두운 판 위에 공격 카드만 크게(후광) · 옆에 남은 시간 고리 · 동그란 단추 둘
      // (사용자 2026-12-20 「방어 상황 세련되게 · 조잡하다」「카드를 크게 · 글 넣지 말고」) — 카드 고르기 창과 같은 말씨
      const SHIELD = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l7 3v5c0 4.6-3 8.4-7 10-4-1.6-7-5.4-7-10V6z"/><path d="m9 12 2.2 2.2L15.5 10"/></svg>';
      const TAKE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5 10 17.5 19 7"/></svg>';
      let acts = "";
      if (iAnswer && !w.answer) {
        const no = g.hand.find((id) => card(id).act === "no");
        acts = `<div class="cap-duel__acts">
          ${no != null ? `<button class="cap-duel__btn is-block" type="button" data-respond="no" data-card="${no}"><span class="cap-duel__face">${SHIELD}</span><span class="cap-duel__lab">막기</span></button>` : ""}
          <button class="cap-duel__btn is-take" type="button" data-respond="accept"><span class="cap-duel__face">${TAKE}</span><span class="cap-duel__lab">받기</span></button></div>`;
      }
      const state = iAnswer ? (w.answer ? (w.answer === "no" ? "막았어요" : "받았어요") : w.idx > 1 ? "다시 막을까요?" : "막을까요?") : w.idx > 1 ? "상대가 다시 고르는 중" : "상대가 고르는 중";
      return `<div class="cap-def cap-duel${iAnswer && !w.answer ? " is-mine" : ""}" data-state="${w.state}" data-deadline="${w.deadline}" data-opened="${w.openedAt}">
        <div class="cap-duel__card${S.spot && S.spot.id === a.card ? ` cap-spot--${S.spot.fx}" style="--d:${S.spot.d}` : ""}"><span class="cap-duel__halo" aria-hidden="true"></span>${S.spot && S.spot.id === a.card ? fxParts(S.spot) : ""}${face(a.card, { tag: "span", cls: "cap-def__card", color: a.color })}</div>
        <div class="cap-duel__side">
          ${a.amount ? billHtml(g, { reason: a.type, card: a.card, color: a.color, amount: a.amount, doubles: (a.doubles || []).length, from: w.by, to: 1 - w.by }) : ""}
          <div class="cap-duel__ring" role="timer" aria-label="남은 시간"><svg viewBox="0 0 100 100" aria-hidden="true"><circle class="bg" cx="50" cy="50" r="44"/><circle class="fg" cx="50" cy="50" r="44" pathLength="100" data-ring/></svg><b data-sec>${K().RULES.defenseMs / 1000}</b></div>
          <p class="cap-duel__state">${esc(state)}</p>
          <span class="cap-timer" hidden><i></i></span>
          ${acts}
        </div></div>`;
    }
    if (p.kind === "auction") return auctionHtml(g, p);
    if (p.kind === "pay") {
      // 판을 가리지 않는 띠 — 누가 누구에게 얼마를 내는지 한눈에(사용자 2026-12-20 「지불 양이 헷갈린다 · 게임처럼 명확히」)
      // 현금으로 되면 저절로 냄, 모자랄 때만 부동산 고르기
      const bar = (note, btn) => billHtml(g, { reason: p.reason, amount: p.amount, from: p.from, to: p.to, bar: true, note, btn });
      if (p.from === me) {
        const cash = cashPlan(p.assets.bank, p.amount);
        if (cash) { const t = sumIds(cash); return bar(t > p.amount ? `현금 $${t}로 내요 · 잔돈 없음` : `현금 $${t}로 내요`); }
        return bar(g.economy ? `부족한 $${p.amount} 지불` : `현금 $${sumIds(p.assets.bank)}뿐`, `<button class="cap-paytag__btn" type="button" data-pay-open>부동산 고르기</button>`);
      }
      return bar("내는 중…");
    }
    return "";
  }

  /* ---------- 경매(2026-12-20): 뒤집힌 부동산을 크게 · 남은 시간 고리 · 금액 고르기(− · + · 금화 칩) · 「입찰」
   * 방어 화면과 같은 어두운 판(cap-def — 시간 고리는 tickTimer 가 그대로 돌림). 금액은 마감까지 서로 안 보임, 상대가 걸었는지만. */
  function auctionHtml(g, p) {
    const me = g.me, cash = K().balance(g,me), mine = p.myBid != null, other = p.done[1 - me];
    if (S.bidFor !== p.id) { S.bidFor = p.id; S.bid = 0; }
    const v = Math.min(S.bid, cash);
    const opener = p.by === me ? "내가 연 경매" : `${nameOf(g, p.by)}의 경매`;
    const chips = Array.from(new Set([0, 1, 2, 3, 5, cash].filter((x) => x <= cash))).sort((a, b) => a - b);
    const ctl = mine ? `<p class="cap-auc__mine"><small>내 입찰</small><b>$${p.myBid}</b></p>` : `<div class="cap-auc__bid">
        <div class="cap-auc__row"><button class="cap-auc__step" type="button" data-bid-step="-1" ${v <= 0 ? "disabled" : ""} aria-label="$1 내리기">−</button>
          <b class="cap-auc__amt" aria-live="polite"><small>$</small>${v}</b>
          <button class="cap-auc__step" type="button" data-bid-step="1" ${v >= cash ? "disabled" : ""} aria-label="$1 올리기">+</button></div>
        <div class="cap-auc__chips">${chips.map((x) => `<button type="button" data-bid-set="${x}" aria-pressed="${x === v}">${x === cash && x > 0 ? "전부" : "$" + x}</button>`).join("")}</div>
        <button class="cap-auc__go" type="button" data-bid-send="${v}">${v ? `$${v} 걸기` : "$0 · 패스"}</button></div>`;
    const state = mine ? (other ? "결과를 여는 중" : "상대가 고르는 중") : other ? "상대는 걸었어요 · 금액은 비밀" : "얼마를 걸까요?";
    return `<div class="cap-def cap-duel cap-auc${mine ? "" : " is-mine"}" data-state="defending" data-deadline="${p.deadline}" data-opened="${p.openedAt}">
      <div class="cap-duel__card"><span class="cap-duel__halo" aria-hidden="true"></span><span class="cap-auc__gavel" aria-hidden="true">${ICON.gavel}</span>${face(p.lot, { tag: "span", cls: "cap-def__card" })}</div>
      <div class="cap-duel__side">
        <p class="cap-auc__t"><span>경매</span><small>${esc(opener)} · 내 돈 $${cash}</small></p>
        <div class="cap-duel__ring" role="timer" aria-label="남은 시간"><svg viewBox="0 0 100 100" aria-hidden="true"><circle class="bg" cx="50" cy="50" r="44"/><circle class="fg" cx="50" cy="50" r="44" pathLength="100" data-ring/></svg><b data-sec>15</b></div>
        <p class="cap-duel__state">${esc(state)}</p>
        <span class="cap-timer" hidden><i></i></span>
        ${ctl}
        <p class="cap-auc__rule">높은 쪽이 가져가고 건 돈을 상대에게 · 같으면 연 사람</p>
      </div></div>`;
  }

  /* ---------- 카드 누르기 → 할 수 있는 것 ---------- */
  function choices(id) {
    const g = G(), c = card(id), me = g.me, op = 1 - me;
    const out = [];   // [라벨, cmd, 부연]
    const banks = (v) => out.push([`은행에 넣기 · $${v}`, { t: "play", card: id, as: "bank" }, c.kind === "action" || c.kind === "rent" ? "효과 없이 금액만" : ""]);
    // 장기전 판 7칸 제한(사용자 2026-12-21): 새 묶음은 7칸 안에서만 · 놓을 곳이 없으면 은행에만
    const room = (k) => K().roomFor(g, me, k, c);
    if (c.kind === "prop" && room(c.color)) out.push([`${colorName(c.color)}에 놓기`, { t: "play", card: id, as: "prop" }]);
    if (c.kind === "wild") (c.colors === "*" ? K().modeOf(G() || {}).colors : c.colors.split("")).filter(room).forEach((k) => out.push([`${colorName(k)}(${k})로 놓기`, { t: "play", card: id, as: "prop", color: k }]));
    if ((c.kind === "prop" || c.kind === "wild") && !K().placeable(g, me, c)) banks(c.value);
    if (c.kind === "cash") banks(c.value);
    if (c.kind === "rent") {
      const ks = (c.colors === "*" ? K().modeOf(G() || {}).colors : c.colors.split("")).filter((k) => g.field[me].some((x) => x.color === k));
      const dbl = g.hand.filter((d) => card(d).act === "double");
      ks.forEach((k) => {
        const best = Math.max.apply(null, g.field[me].filter((x) => x.color === k).map((x) => x.rent));
        out.push([`${colorName(k)} 임대료 $${best} 청구`, { t: "play", card: id, as: "action", color: k }]);
        for (let i = 1; i <= Math.min(dbl.length, g.economy ? 1 : K().RULES.maxDoubles, g.turn.left - 1); i++) out.push([`${colorName(k)} 임대료 ×${Math.pow(2, i)} = $${best * Math.pow(2, i)}`, { t: "play", card: id, as: "action", color: k, doubles: dbl.slice(0, i) }, `임대료 2배 ${i}장 함께 (${1 + i}장 사용)`]);
      });
      if (!ks.length) out.push(["청구할 색의 부동산이 없어요", null]);
      banks(c.value);
    }
    if (c.kind === "action") {
      const shield = K().firstShield(g, op) && g.field[op].length > 0;   // 선공 첫 차례: 상대의 시작 부동산은 못 건드림
      const oppOpen = shield ? [] : g.field[op].filter((x) => !x.complete);
      const canTake = oppOpen.length, canGive = g.field[me].filter((x) => !x.complete).length;
      if (c.act === "draw2" && g.economy?.remaining == null) out.push(["2장 더 뽑기", { t: "play", card: id, as: "action" }]);
      if (c.act === "debt" || c.act === "bday") out.push([`${nameOf(g, op)}에게 $${c.amount} 청구`, { t: "play", card: id, as: "action" }]);
      // 강탈 · 맞교환 = 판에서 카드를 직접 눌러 고름(aim) — 경우의 수만큼 선택지를 늘어놓지 않음(사용자 2026-12-20 「선택지가 우루루 · 내 부동산이랑 상대 부동산을 클릭해서」)
      if (c.act === "steal" && canTake) out.push(["가져올 카드를 판에서 고르기", { t: "aim", card: id, act: "steal" }]);
      if (c.act === "buyout") g.field[op].filter((x) => x.complete).forEach((x) => out.push([`인수: ${colorName(x.color)} 세트${x.house != null || x.hotel != null ? " + 건물" : ""}`, { t: "play", card: id, as: "action", group: x.id }]));
      if (c.act === "house" || c.act === "hotel") g.field[me].filter((x) => x.complete && !K().COLORS[x.color].noBuild && x[c.act] == null).forEach((x) => out.push([`${colorName(x.color)} 세트에 ${c.act === "house" ? "주택" : "호텔"}`, { t: "play", card: id, as: "action", group: x.id }]));
      if (c.act === "swap" && canGive && canTake) out.push(["바꿀 카드를 판에서 고르기", { t: "aim", card: id, act: "swap" }]);
      if (c.act === "guard") out.push(g.guard && g.guard[me] && g.guard[me].length >= K().RULES.guardMax ? ["보험이 이미 깔려 있어요", null] : ["보험 깔기", { t: "play", card: id, as: "action" }]);
      if (c.act === "demolish") {
        oppOpen.forEach((x) => x.cards.forEach((t) => out.push([`철거: ${cname(t)} (${colorName(x.color)})`, { t: "play", card: id, as: "action", take: t }])));
        g.field[op].filter((x) => x.house != null || x.hotel != null).forEach((x) => out.push([`철거: ${colorName(x.color)} ${x.hotel != null ? "호텔" : "주택"}`, { t: "play", card: id, as: "action", group: x.id }]));
      }
      if (c.act === "no") out.push(["상대 공격을 받을 때 써요", null]);
      if (c.act === "double") out.push(["렌트 카드를 누르면 함께 쓸 수 있어요", null]);
      if (shield && ["steal", "swap", "demolish"].includes(c.act)) out.push(["첫 차례에는 상대 부동산을 못 건드려요", null]);
      if (out.length === 0) out.push(["지금 쓸 대상이 없어요", null]);
      banks(c.value);
    }
    return out;
  }

  /* ---------- 카드 고르기 = 카드를 크게 띄우고 둘레에 동그란 선택 (사용자 2026-12-19 「선택지 누를 때 너무 조잡 · 여백 많고 · 고르는 맛」 v6.1.3)
   *  흰 창 없이 어두운 판 위에 카드만 크게. 왼쪽 = 은행(금화) · 오른쪽 = 판에 내기(색 원 · 청구 · 뽑기 · 대상 카드).
   *  선택은 차례로 떠오르고 금빛 테두리로 숨 쉼, 누르면 빛이 터지며 카드가 그쪽으로 날아감(.cap-pick.is-go). 빈 곳을 누르면 닫힘.
   *  임대료 2배는 ×1 / ×2 / ×4 알약으로 고르고 색 원의 금액이 바뀜. 보내는 명령은 choices() 그대로. */
  const IC = {
    play: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v10m-4-4 4 4 4-4M5 16.5v2.5h14v-2.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    house: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11.5 12 5l8 6.5V20H4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>`,
    hand: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h11m-4-4 4 4-4 4M19 5v14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    swap: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h13l-3-3M19 16H6l3 3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    turn: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12a7 7 0 1 1-2.05-4.95M19 4v4h-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  };
  // 선택 하나 → 동그란 단추 { side: "bank"|"play", cls, c(색), body, label }
  function token(id, it) {
    const g = G(), c = card(id), m = it[1];
    const mini = (x) => face(x, { tag: "span", cls: "cap-card--mini cap-card--pickmini" });
    if (m.as === "bank") return { side: "bank", cls: "is-coin", body: `<b>$${c.value}</b>`, label: "은행에" };
    if (m.t === "raze") return { cls: "is-raze", body: "<b>파괴</b>", label: "파괴 후 놓기" };
    if (m.t === "arrange") return { cls: "is-color", c: m.color, body: IC.turn, label: colorName(m.color) };
    if (m.as === "prop") { const k = m.color || c.color; return { cls: "is-color", c: k, body: IC.play, label: colorName(k) }; }
    if (c.kind === "rent") {
      const best = Math.max.apply(null, g.field[g.me].filter((x) => x.color === m.color).map((x) => x.rent));
      return { cls: "is-color", c: m.color, body: `<b>$${best * Math.pow(2, (m.doubles || []).length)}</b>`, label: colorName(m.color) };
    }
    if (c.act === "draw2") return { cls: "is-ink", body: `<b>+2</b>`, label: "2장 뽑기" };
    if (c.act === "debt" || c.act === "bday") return { cls: "is-ink", body: `<b>$${c.amount}</b>`, label: nameOf(g, 1 - g.me) };
    if (c.act === "house" || c.act === "hotel") { const gr = g.field[g.me].find((x) => x.id === m.group); return { cls: "is-color", c: gr && gr.color, body: `<span class="cap-bldtok cap-bldtok--${c.act} cap-bldtok--pick"><span class="cap-bldtok__coin">${bldArt(c.act)}</span></span>`, label: gr ? colorName(gr.color) : "" }; }
    if (c.act === "buyout") { const gr = g.field[1 - g.me].find((x) => x.id === m.group); return { cls: "is-color", c: gr && gr.color, body: IC.hand, label: gr ? colorName(gr.color) : "" }; }
    if (m.t === "aim") return { cls: "is-ink is-aim", body: c.act === "swap" ? IC.swap : IC.hand, label: c.act === "swap" ? "맞교환" : "가져오기" };
    if (c.act === "steal") return { cls: "is-card", body: mini(m.take), label: cname(m.take) };
    if (c.act === "auction") return { cls: "is-ink", body: `<span class="cap-pick__ico">${ICON.gavel}</span>`, label: "경매" };
    if (c.act === "guard") return { cls: "is-ink", body: `<span class="cap-pick__ico">${ICON.umbrella}</span>`, label: "깔기" };
    if (c.act === "demolish" && m.take != null) return { cls: "is-card", body: mini(m.take), label: cname(m.take) };
    if (c.act === "demolish") { const gr = g.field[1 - g.me].find((x) => x.id === m.group); return { cls: "is-color", c: gr && gr.color, body: `<span class="cap-pick__ico">${ICON.wreck}</span>`, label: gr ? (gr.hotel != null ? "호텔" : "주택") : "" }; }
    if (c.act === "swap") return { cls: "is-card is-pair", body: `${mini(m.give)}<i class="cap-pick__arrow">${IC.swap}</i>${mini(m.take)}`, label: cname(m.take) };
    return { cls: "is-ink", body: IC.play, label: it[0] };
  }
  // 고르기 창의 「취소」(사용자 2026-12-20 v6.2.2 「이런 느낌으로 카드 사용방식을 선택」): 왼쪽 은행에(금화) · 오른쪽 쓰기 선택 아래에 붉은 동그라미.
  //   누르면 카드가 원래 자리(손패)로 되돌아가며 창이 닫힘(cancelPick). 보기만 하는 창(선택 없음)은 오른쪽 위 × 그대로.
  const cancelTok = (i) => `<button class="cap-pick__tok is-cancel" type="button" data-pick-cancel style="--i:${i}" aria-label="취소"><span class="cap-pick__face"><b>×</b></span><span class="cap-pick__lab">취소</span></button>`;
  // 입체감(사용자 2026-12-20 「카드들 입체감」): 크게 띄운 카드가 손가락 · 마우스를 따라 살짝 기울고 빛이 미끄러짐.
  //   손을 떼면 제자리로, 가만히 있으면 CSS 가 아주 천천히 흔들어 줌. 창 요소는 열 때마다 새로 그려지므로 정리할 이벤트 없음.
  function tiltOn(pk) {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const tl = pk.querySelector(".cap-pick__tilt");
    if (!tl) return;
    const move = (e) => {
      const r = tl.getBoundingClientRect();
      const x = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (r.width / 2)));
      const y = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / (r.height / 2)));
      tl.style.setProperty("--ry", `${(x * 9).toFixed(2)}deg`);
      tl.style.setProperty("--rx", `${(-y * 7).toFixed(2)}deg`);
      tl.style.setProperty("--gx", `${(50 + x * 40).toFixed(1)}%`);
      tl.style.setProperty("--gy", `${(50 + y * 40).toFixed(1)}%`);
      tl.classList.add("is-tilt");
    };
    const rest = () => { tl.classList.remove("is-tilt"); tl.style.removeProperty("--rx"); tl.style.removeProperty("--ry"); };
    tl.addEventListener("pointermove", move);
    tl.addEventListener("pointerdown", move);
    tl.addEventListener("pointerleave", rest);
    tl.addEventListener("pointerup", (e) => { if (e.pointerType !== "mouse") rest(); });
  }
  // 와일드 고르기: 색 선택 위에 손 · 초점을 올리면 그 색 도시가 위로 오게 카드만 돌려 보여 줌(Wild-V2 「선택한 쪽이 위」) — 놓으면 서버 확정 색으로 다시 그림
  function wildPeek(pk) {
    const wd = pk.querySelector(".cap-card--zoom.cap-wd[data-ks]");
    if (!wd) return;
    const ks = wd.dataset.ks, base = wd.classList.contains("is-flip");
    const show = (e) => {
      const tok = e.target.closest && e.target.closest(".cap-pick__tok[data-c]");
      const k = tok && tok.dataset.c;
      wd.classList.toggle("is-flip", k && ks.includes(k) ? k === ks[1] : base);
    };
    pk.addEventListener("pointerover", show);
    pk.addEventListener("focusin", show);
  }
  // 카드가 화면 어디서 왔는지(손패 · 기록 줄 · 필드): 고르기 창 밖의 같은 카드 번호 중 보이는 것
  function pickSource(id) {
    if (id == null || !S || !S.layer) return null;
    const els = Array.from(S.layer.querySelectorAll(`[data-card="${id}"]`)).filter((e) => !e.closest("dialog") && e.getClientRects().length);
    return els.find((e) => e.closest(".cap-hand")) || els[0] || null;
  }
  const moveTo = (pk, el, to, scale) => {
    const a = el.getBoundingClientRect(), b = to.getBoundingClientRect();
    pk.style.setProperty("--go-x", `${(b.left + b.width / 2 - (a.left + a.width / 2)).toFixed(0)}px`);
    pk.style.setProperty("--go-y", `${(b.top + b.height / 2 - (a.top + a.height / 2)).toFixed(0)}px`);
    if (scale) pk.style.setProperty("--go-s", Math.max(0.12, Math.min(1, b.height / a.height)).toFixed(3));
  };
  // 취소: 카드가 원래 자리로 작아지며 돌아가고 선택은 가라앉음 → 닫힘
  function cancelPick(t) {
    const pk = t && t.closest(".cap-pick");
    const src = pk && pickSource(S.pickArgs && S.pickArgs[3]);
    if (!pk || matchMedia("(prefers-reduced-motion: reduce)").matches) { closeSheet(); return; }
    const card = pk.querySelector(".cap-card--zoom");
    if (src && card) moveTo(pk, card, src, true); else { pk.style.setProperty("--go-x", "0px"); pk.style.setProperty("--go-y", "40vh"); pk.style.setProperty("--go-s", ".3"); }
    pk.classList.remove("is-fly"); pk.classList.add("is-back");
    snd("pick");
    S.sheet = null;
    setTimeout(closeSheet, 280);
  }
  function stage(zoom, items, info, left) {
    const c = card(zoom);
    const dbls = c.kind === "rent" ? Array.from(new Set(items.filter((it) => it[1].as !== "bank").map((it) => (it[1].doubles || []).length))).sort() : [];
    const dbl = dbls.includes(S.dbl) ? S.dbl : 0;
    const shown = items.map((it, i) => [it, i]).filter(([it]) => !(c.kind === "rent" && it[1].as !== "bank" && (it[1].doubles || []).length !== dbl));
    let n = 0;
    const toks = shown.map(([it, i]) => {
      const t = token(zoom, it);
      return { t, html: `<button class="cap-pick__tok ${t.cls}" type="button" data-opt="${i}"${t.c ? ` data-c="${t.c}"` : ""} style="--i:${n++}" aria-label="${esc(it[0])}"><span class="cap-pick__face">${t.body}</span><span class="cap-pick__lab">${esc(t.label)}</span></button>` };
    });
    const bank = toks.filter((x) => x.t.side === "bank").map((x) => x.html).join("");
    const play = toks.filter((x) => x.t.side !== "bank").map((x) => x.html).join("");
    const per = G()?.turn?.max || K().RULES.playsPerTurn || 3;
    const pips = left != null ? `<span class="cap-pick__pips" aria-label="${left}장 더 쓸 수 있어요">${Array.from({ length: per }, (_, i) => `<i${i < left ? ' class="is-on"' : ""}></i>`).join("")}</span>` : "";
    // 취소 자리(사용자 2026-12-20 「취소 버튼 위치를 다른 곳에 · 카드를 더 크게」 「은행에가 오른쪽, 취소가 왼쪽」):
    //   취소는 늘 왼쪽 혼자, 고르는 것(은행에 · 놓기 · 청구 …)은 모두 오른쪽 — 카드 아래를 비워 카드를 크게
    const cx = items.length ? "left" : "";
    const cTok = cx ? cancelTok(n) : "";
    return `<div class="cap-pick${bank ? " has-bank" : ""}${play ? " has-play" : ""}${cx ? " cancel-" + cx : ""}" data-pick-bg>
      ${items.length ? "" : `<button class="cap-pick__x" type="button" data-dlg-close aria-label="닫기">×</button>`}
      ${cx ? `<div class="cap-pick__side cap-pick__side--bank cap-pick__side--cancel">${cTok}</div>` : ""}
      <div class="cap-pick__card" tabindex="-1" autofocus><span class="cap-pick__halo" aria-hidden="true"></span><span class="cap-pick__tilt">${face(zoom, { tag: "span", cls: "cap-card--zoom", color: S.zoomColor })}<i class="cap-pick__glare" aria-hidden="true"></i></span>${pips}
        ${info && info.length ? `<dl class="cap-pick__info">${info.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>` : ""}</div>
      ${bank || play || dbls.length > 1 ? `<div class="cap-pick__side cap-pick__side--play">
        ${dbls.length > 1 ? `<div class="cap-pick__dbl" role="group" aria-label="임대료 2배 카드 함께">${dbls.map((k) => `<button type="button" data-dbl="${k}" aria-pressed="${k === dbl}">×${Math.pow(2, k)}</button>`).join("")}</div>` : ""}
        <div class="cap-pick__toks">${bank}${play}</div></div>` : ""}
    </div>`;
  }

  function openSheet(title, items, note, zoom, info) {
    const d = S.layer.querySelector("[data-dlg]");
    S.sheet = items;
    // 카드를 눌렀을 때 = 카드를 크게 띄우고 둘레에 동그란 선택(stage) — 글 목록 창은 카드 없는 내역(은행)에만
    if (zoom != null) {
      const g = G();
      items = items.filter((it) => it[1]);
      S.sheet = items;
      S.pickArgs = [title, items, note, zoom, info, S.zoomColor];
      const left = items.length && g && g.turn && g.turn.seat === g.me ? g.turn.left : null;
      if (!d.open) S.dbl = 0;
      d.innerHTML = stage(zoom, items, info, left);
      if (d.querySelector(".cap-pick")) wildPeek(d.querySelector(".cap-pick"));
      d.classList.remove("cap-dlg--pay", "cap-dlg--vault", "cap-dlg--hist"); d.classList.add("cap-dlg--pick");
      S.zoomColor = null;
      if (!d.open) {
        const src = pickSource(zoom);
        d.showModal();
        // 여는 순간: 카드가 원래 자리(손패 · 기록 줄)에서 가운데로 날아와 커짐
        const pk = d.querySelector(".cap-pick"), zc = pk && pk.querySelector(".cap-card--zoom");
        if (pk) tiltOn(pk);
        if (src && zc && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
          const a = zc.getBoundingClientRect(), b = src.getBoundingClientRect();
          pk.style.setProperty("--from-x", `${(b.left + b.width / 2 - (a.left + a.width / 2)).toFixed(0)}px`);
          pk.style.setProperty("--from-y", `${(b.top + b.height / 2 - (a.top + a.height / 2)).toFixed(0)}px`);
          pk.style.setProperty("--from-s", Math.max(0.12, Math.min(1, b.height / a.height)).toFixed(3));
          pk.classList.add("is-fly");
        }
      }
      return;
    }
    d.classList.remove("cap-dlg--pick", "cap-dlg--pay", "cap-dlg--vault", "cap-dlg--hist");
    const big =zoom != null ? `<div class="cap-sheet__zoom">${face(zoom, { tag: "span", cls: "cap-card--zoom", color: S.zoomColor })}</div>` : "";
    S.zoomColor = null;
    if (big) { items = items.filter((it) => it[1]); S.sheet = items; }
    d.innerHTML = `<div class="cap-sheet${big ? " cap-sheet--zoom" : ""}${big && !items.length && !(info && info.length) ? " cap-sheet--only" : ""}">${big}${big ? "" : `<p class="cap-sheet__t">${esc(title)}</p>`}${note && !big ? `<p class="cap-sheet__s">${esc(note)}</p>` : ""}
      ${info && info.length ? `<dl class="cap-info">${info.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>` : ""}
      ${items.length ? `<div class="cap-sheet__list">` : "<div hidden>"}${items.map((it, i) => `<button class="cap-opt" type="button" data-opt="${i}" ${it[1] ? "" : "disabled"}><span>${it[1] && it[1].color ? `<i data-c="${it[1].color}"></i>` : ""}${esc(it[0])}</span>${it[2] ? `<em>${esc(it[2])}</em>` : ""}</button>`).join("")}</div>
      <button class="btn btn--ghost" type="button" data-dlg-close>닫기</button></div>`;
    if (!d.open) d.showModal();
  }
  // 은행 보기 = 금고 (사용자 2026-12-20 「시각적으로 게임처럼 느낌나게」 v6.3.11)
  //  네이비 가죽 금고 + 금빛 테 · 금액이 0 에서 차오르는 큰 숫자 · 금액별로 진짜 카드가 겹쳐 쌓인 더미(×장 수 동전) · 금 동전 ×.
  //  보기 전용 — 규칙 · 서버 그대로. 빈 은행은 빈 금고 그림과 한 줄.
  const stages = ["성장기","호황기","과열기"];
  function ledger(g,seat) {
    const e=g.economy, final=e.remaining!=null;
    const labels={deposit:"입금",rent:"임대료",debt:"채권 회수",bday:"생일 축하",stage:"단계 전환",fee:"중앙은행",levy:"중앙은행 몫",airport:"공항"};
    const items=e.history.filter(x=>x.seat===seat).reverse().map(x=>
      `<li><span>${x.turn}턴 · ${labels[x.reason]||"거래"}</span><b>${x.delta>0?"+":"−"}$${Math.abs(x.delta)}</b></li>`).join("");
    return `<div class="cap-ledger">${final?"<strong>FINAL ROUND</strong>":stageRules(g)}
      <p>공항 완성: 상대 차례마다 $1 받기 · 인프라 완성: 은행에 안 냄</p>
      <p>5세트를 채우면 상대에게 마지막 한 턴 · 지키면 승리, 둘 다 5세트면 아래 순서로</p>
      <p>두 번째 덱이 떨어지면 각자 한 턴 · 세트 → 현금 → 건물 → 부동산 장수 순</p>
      <ul>${items||"<li>거래 내역이 없어요</li>"}</ul></div>`;
  }
  // 장기전에서 5세트를 채우고 상대의 마지막 한 턴을 기다리는 사람(없으면 null)
  function last5(g) { const i = g.phase === "play" && g.economy?.draft ? g.sets.findIndex((x) => x.length >= K().modeOf(g).setsToWin) : -1; return i < 0 ? null : i; }
  // 단계 규칙 한 장 — 두 사람에게 똑같음, 지금 단계만 밝게(사용자 2026-12-22 규칙 재정비). 금고 안에 보임
  function stageRules(g) {
    const R = K().RULES, now = g.economy.stage;
    const row = (i, when) => `<div class="cap-srule${i === now ? " is-now" : ""}"><b>${stages[i]}</b><small>${when}</small><ul>
      ${stageLines(i).map((x) => `<li>${x}</li>`).join("")}<li>채권 · 생일은 $${R.levy[i]} 더 내고, 그만큼은 은행으로</li></ul></div>`;
    return `<div class="cap-srules">${row(1, "둘이 합쳐 3세트")}${row(2, "합쳐 6세트 · 한 명이 4세트")}</div>`;
  }
  const stageLines = (i) => [`차례마다 $${K().RULES.bankOver} 넘는 돈의 ${K().RULES.bankPct[i]}%를 은행에`].concat(i === 2 ? [`한 턴에 행동 ${K().RULES.stagePlays[2]}번`] : []);
  function openVault(seat) {
    const g = G(), d = S.layer.querySelector("[data-dlg]");
    if (!g || !d) return;
    const ids = g.bank[seat] || [], total = K().balance(g,seat), mine = seat === g.me;
    const byV = {};
    ids.forEach((x) => { const v = card(x).value; (byV[v] = byV[v] || []).push(x); });
    const vs = Object.keys(byV).map(Number).sort((a, b) => b - a);
    const pile = (v, i) => {
      const list = byV[v], show = list.slice(0, 4);
      return `<li class="cap-vault__pile" style="--i:${i};--n:${show.length}">
        <span class="cap-vault__stack">${show.map((x, j) => `<span class="cap-vault__c" style="--j:${j}">${face(x, { tag: "span" })}</span>`).join("")}</span>
        ${list.length > 1 ? `<b class="cap-vault__cnt">×${list.length}</b>` : ""}
        <span class="cap-vault__v"><b>$${v * list.length}</b></span></li>`;
    };
    S.sheet = [];
    d.classList.remove("cap-dlg--pick", "cap-dlg--pay", "cap-dlg--hist");
    d.classList.add("cap-dlg--vault");
    d.innerHTML = `<div class="cap-vault" role="document">
      <i class="cap-vault__rivet" data-at="tl"></i><i class="cap-vault__rivet" data-at="tr"></i><i class="cap-vault__rivet" data-at="bl"></i><i class="cap-vault__rivet" data-at="br"></i>
      <header class="cap-vault__head">
        <span class="cap-vault__seal" aria-hidden="true">$</span>
        <span class="cap-vault__who"><small>MÉMOIRE BANK</small><b>${esc(mine ? "내 금고" : nameOf(g, seat) + "의 금고")}</b></span>
        <button class="cap-vault__x" type="button" data-dlg-close aria-label="닫기">×</button>
      </header>
      <div class="cap-vault__sum"><small>보유 자산</small><b data-vault-n="${total}">$${total}</b><em>${g.economy ? "디지털 은행" : ids.length+"장"}</em></div>
      ${g.economy ? ledger(g,seat) : ids.length ? `<ul class="cap-vault__piles${vs.length > 5 ? " is-many" : ""}">${vs.map(pile).join("")}</ul>` : `<p class="cap-vault__empty"><span class="cap-vault__door" aria-hidden="true"></span>금고가 비어 있어요</p>`}
    </div>`;
    if (!d.open) d.showModal();
    // 금액 차오르기(움직임 줄이기면 바로 최종 값)
    const n = d.querySelector("[data-vault-n]");
    if (n && total > 0 && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const t0 = performance.now(), dur = 520 + Math.min(total, 30) * 14;
      const tick = (now) => {
        if (!n.isConnected) return;
        const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
        n.textContent = "$" + Math.round(total * e);
        if (k < 1) requestAnimationFrame(tick);
      };
      n.textContent = "$0"; requestAnimationFrame(tick);
      snd("coin");
    }
  }

  // 기록함 크게 보기(사용자 2026-12-20 「히스토리 부분 작게 했으니 누르면 크게」, v6.4.5):
  //  기록함 어디를 눌러도 최근에 낸 카드 8장을 큰 카드로 한 줄(가장 최근이 왼쪽 · 금빛), 카드마다 누가 · 무엇을. 옆으로 밀어 넘김.
  function openHistory(seq) {
    const g = G(), d = S.layer.querySelector("[data-dlg]");
    if (!g || !d) return;
    const list = histItems(g, 8);
    S.sheet = [];
    d.classList.remove("cap-dlg--pick", "cap-dlg--pay", "cap-dlg--vault");
    d.classList.add("cap-dlg--hist");
    const item = (e, i) => {
      const me = e.seat === g.me, what = describe(e, g).replace(/^\S+ /, "");
      return `<li class="cap-gal__it${i === 0 ? " is-new" : ""} ${me ? "is-me" : "is-op"}" style="--i:${i}" data-gal="${e.seq}">
        <span class="cap-gal__card">${face(e.card, { tag: "span", color: e.color })}</span>
        <span class="cap-gal__cap"><b>${esc(me ? "나" : nameOf(g, e.seat))}</b><em>${esc(what)}</em></span>
        ${i === 0 ? `<i class="cap-gal__new">방금</i>` : ""}</li>`;
    };
    d.innerHTML = `<div class="cap-gal" role="document">
      <header class="cap-gal__head"><b>최근에 낸 카드</b><button class="cap-gal__log" type="button" data-hist-all>전체 기록</button><button class="cap-gal__x" type="button" data-dlg-close aria-label="닫기">×</button></header>
      ${list.length ? `<ol class="cap-gal__row">${list.map(item).join("")}</ol>` : `<p class="cap-gal__empty">아직 낸 카드가 없어요</p>`}
    </div>`;
    if (!d.open) d.showModal();
    const at = seq != null && d.querySelector(`[data-gal="${seq}"]`);
    if (at && at.previousElementSibling) at.scrollIntoView({ inline: "center", block: "nearest" });
    snd("pick");
  }

  function closeSheet() {
    const d = S && S.layer && S.layer.querySelector("[data-dlg]"); if (d && d.open) d.close();
    if (S) { S.sheet = null; S.paySel = null; }
    if (S && S.layer && S.layer.querySelector(".is-played") && !S.busy) draw();   // 끌어 놓고 고르는 창을 닫으면 카드를 손패로
  }

  // 필드를 한 화면에(사용자 2026-12-20 「한 눈에 보게 · 스크롤 하게 하지마」 → 지도판 개편 「간격 → 겹침 → 크기 순, 너무 작아지면 두 줄」)
  //  1) 세트 사이 간격(--fgap)을 줄이고 2) 같은 세트 겹침(--ovk)을 늘리고 3) 메달 크기(--fit)를 줄임. 크기가 62% 아래로 가면 두 줄이 더 크면 두 줄.
  function fitFields() {
    if (!S || !S.layer) return;
    const fixed = S.layer.classList.contains("is-map");   // 경기판: 메달 크기는 처음부터 하나(--tok, 사용자 2026-12-24) — 자리가 모자라면 사이만 좁힘
    const over = (f) => f.scrollWidth - f.clientWidth > 1 || (!fixed && f.scrollHeight - f.clientHeight > 1);
    const shrink = (f, from) => {
      f.style.setProperty("--fit", String(from));
      for (let i = 0; i < 6 && over(f); i++) {
        const cur = Number(f.style.getPropertyValue("--fit")) || 1;
        const k = Math.min(f.clientWidth / Math.max(1, f.scrollWidth), f.clientHeight / Math.max(1, f.scrollHeight));
        f.style.setProperty("--fit", String(Math.max(0.3, cur * Math.min(0.98, k * 0.98)).toFixed(3)));
      }
      return Number(f.style.getPropertyValue("--fit"));
    };
    // 손패 자리: 내 얼굴 액자의 금화 오른쪽 ~ 판 오른쪽 끝 — 모아 쥔 부채, 자리가 모자라면 더 겹침(--hmax)
    const coin = S.layer.querySelector(".cap-stat--me .cap-stat__cash"), hand = S.layer.querySelector(".cap-hand"), main = hand && hand.parentElement;
    if (coin && hand && S.layer.classList.contains("is-map")) {
      const c = coin.getBoundingClientRect(), m = main.getBoundingClientRect();
      if (c.width) {
        const sl = hand.querySelector(".cap-slot"), L = c.right - m.left + 14, R = 14 + (sl ? sl.offsetWidth * .3 : 0);   // 오른쪽 = 기울어진 마지막 카드 몫
        hand.style.left = L + "px"; hand.style.right = R + "px";
        hand.style.setProperty("--hmax", Math.max(140, Math.round(m.width - L - R)) + "px");
      }
    }
    // 재는 동안은 메달의 튀는 움직임(쿵 · 팍 · 세트 완성 빛)을 멈춤 — 커진 순간을 넘침으로 잘못 재서 메달이 작아지던 문제
    S.layer.classList.add("is-measuring");
    S.layer.querySelectorAll(".cap-field").forEach((f) => {
      f.classList.remove("is-2row");
      f.style.setProperty("--fgap", "1"); f.style.setProperty("--ovk", "1"); f.style.setProperty("--fit", "1");
      if (!over(f)) return;
      f.style.setProperty("--fgap", "0.45");
      if (!over(f)) return;
      f.style.setProperty("--ovk", fixed ? "1.12" : "1.35");
      if (!over(f)) return;
      if (fixed) { f.style.setProperty("--fgap", "0.2"); f.style.setProperty("--ovk", "1.6"); return; }
      const one = shrink(f, 1);
      if (one >= 0.62 || f.children.length < 4) return;
      f.classList.add("is-2row");
      const two = shrink(f, 0.62);
      if (two < one * 1.2) { f.classList.remove("is-2row"); shrink(f, 1); }   // 조금 커지자고 6 + 1 로 갈라지면 더 어수선함
    });
    S.layer.classList.remove("is-measuring");
  }
  // 부드러운 재배치(FLIP): 다시 그리기 전 자리를 재 두고, 바뀐 만큼 거꾸로 옮겼다가 제자리로 — 세트 묶음 · 기록 카드
  // 사라지는 창(카드 고르기 · 공격 · 알림 · 겨누기)은 뚝 끊기지 않고 스르르 물러남 (사용자 2026-12-24 「뚝뚝 끊기는 느낌보다 부드럽게」)
  const LEAVE = ".cap-offer, .cap-duel, .cap-flash, .cap-aim";
  function leaveFirst() {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return [];
    return Array.from(S.layer.querySelectorAll(".cap-play__main > :is(" + LEAVE + ")")).map((el) => ({ el, up: el.parentNode, was: el.className, html: el.cloneNode(true) }));
  }
  function leaveRun(list) {
    list.forEach(({ el, up, was, html }) => {
      if (el.isConnected && el.className.split(" ")[0] === was.split(" ")[0]) return;
      if (up.querySelector(":scope > ." + was.split(" ")[0]) || !up.isConnected) return;
      html.removeAttribute("data-ov"); html.setAttribute("aria-hidden", "true"); html.classList.add("is-leaving"); html.inert = true;
      html.querySelectorAll("[data-offer]").forEach((x) => { x.removeAttribute("data-offer"); if (S.draftFrom || S.openOut) x.style.visibility = "hidden"; });
      S.leave = S.leave || new Set(); S.leave.add(html);
      // 다시 그릴 때 morph 가 지우지 않도록 판 옆(연출 층)에 얹음
      let box = S.layer.querySelector(":scope > .cap-leave");
      if (!box) { box = document.createElement("div"); box.className = "cap-play__main cap-leave"; S.layer.appendChild(box); }
      box.appendChild(html);
      html.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, easing: "ease-out", fill: "forwards" }).onfinish = () => html.remove();
    });
  }
  // 상대가 카드를 냄 (사용자 2026-12-24 「상대방 카드가 그냥 없어진다기보다 카드를 냈다는 느낌」):
  // 손에서 한 장이 뽑혀 나와 → 판 가운데로 오며 앞면으로 뒤집히고(잠깐 멈춰 읽을 시간) → 도시 자리 · 가진 돈으로 내려놓임. 액션 카드는 가운데에서 그대로 발동(cap-spot)
  function oppFirst(fresh, g) {
    S.oppPlay = null;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || !S.layer) return;
    const now = serverNow(), op = 1 - g.me;
    const e = fresh.filter((x) => x.seat === op && x.card != null && ["prop", "bank", "attack", "action", "build", "guard"].includes(x.type) && now - (x.t || 0) < 1500).pop();
    const backs = S.layer.querySelectorAll(".cap-stat--op .cap-stat__hand > i");
    if (!e || !backs.length) return;
    const el = backs[Math.floor(backs.length / 2)], r = el.getBoundingClientRect();
    S.oppPlay = { e, x: r.left + r.width / 2, y: r.top + r.height / 2, w: el.offsetWidth };
  }
  const OPP_IN = 460, OPP_HOLD = 330, OPP_OUT = 340;
  function oppRun(g) {
    const o = S.oppPlay; S.oppPlay = null;
    if (!o) return;
    const e = o.e, L = S.layer.getBoundingClientRect(), spot = e.type !== "prop" && e.type !== "bank";
    const sc = spot && S.layer.querySelector(".cap-spot__card");
    const duel = spot && !sc && S.layer.querySelector(".cap-duel .cap-card");
    const goal = sc || duel;
    if (spot && !goal) return;
    const gr = goal && goal.getBoundingClientRect();
    const h = gr && gr.height > 40 ? (sc ? goal.offsetHeight : gr.height) : L.height * 0.46, w = h * 2 / 3;
    const cx = gr && !sc ? gr.left + gr.width / 2 : L.left + L.width / 2, cy = gr && !sc ? gr.top + gr.height / 2 : L.top + L.height * 0.45;
    const fly = document.createElement("div");
    fly.className = "cap-dealfly is-show"; fly.setAttribute("aria-hidden", "true");
    Object.assign(fly.style, { width: w + "px", height: h + "px", transform: "scale(0)" });
    fly.innerHTML = back("cap-dealfly__back") + face(e.card, { tag: "span", cls: "cap-dealfly__front" });
    fly.lastElementChild.style.setProperty("--ch", h + "px");
    S.layer.appendChild(fly);
    const T = (x, y, k, ry, rz) => `translate(${(x - w / 2).toFixed(1)}px, ${(y - h / 2).toFixed(1)}px) perspective(1100px) scale(${k.toFixed(3)}) rotateY(${ry}deg) rotate(${rz}deg)`;
    const k0 = o.w / w, total = spot ? OPP_IN : OPP_IN + OPP_HOLD + OPP_OUT;
    const F = [
      { transform: T(o.x, o.y, k0, 180, 0), easing: "cubic-bezier(.3, 0, .6, 1)" },
      { transform: T(o.x, o.y + h * 0.16, k0 * 1.18, 180, -4), offset: 130 / total, easing: "cubic-bezier(.4, 0, .5, 1)" },   // 손에서 뽑혀 나옴
      { transform: T((o.x + cx) / 2, (o.y + cy) / 2, (1 + k0) / 2 + 0.08, 92, -3), offset: 290 / total, easing: "cubic-bezier(.2, .6, .3, 1)" },
      { transform: T(cx, cy, spot ? 1 : 1.04, 0, 0), offset: OPP_IN / total },
    ];
    let land = null;
    if (!spot) {
      const tok = e.type === "prop" && S.layer.querySelector(`.cap-opp .cap-tok [data-card="${e.card}"]`);
      land = tok ? tok.closest(".cap-tok") : S.layer.querySelector(".cap-stat--op [data-bank]");
      const t = land && land.getBoundingClientRect();
      F.push({ transform: T(cx, cy, 1, 0, 0), offset: (OPP_IN + OPP_HOLD) / total, easing: "cubic-bezier(.5, 0, .8, .5)" });
      F.push({ transform: T(t ? t.left + t.width / 2 : cx, t ? t.top + t.height / 2 : L.top, t ? t.height / h : 0.2, 0, tok ? 0 : 10) });
      if (tok) land.animate([{ opacity: 0 }, { opacity: 0 }], { duration: total - 20 });
    } else goal.animate([{ opacity: 0 }, { opacity: 0 }], { duration: total });
    snd("whoosh");
    setTimeout(() => S && S.layer && snd("pick"), 290);
    const a = fly.animate(F, { duration: total, fill: "both" });
    a.onfinish = () => {
      fly.remove();
      if (!S || !S.layer || spot) return;
      snd(e.type === "bank" ? "coin" : "place");
      if (land && land.isConnected) { land.animate([{ filter: "brightness(1.7)" }, { filter: "none" }], { duration: 380 }); if (JJ.capitalJuice && JJ.capitalJuice.land) JJ.capitalJuice.land(land.getBoundingClientRect()); }
    };
    a.oncancel = () => fly.remove();
  }
  function flipFirst() {
    if (!S || !S.layer || matchMedia("(prefers-reduced-motion: reduce)").matches) return null;
    const m = new Map();
    S.layer.querySelectorAll(".cap-grp[data-grp], .cap-hist li[data-hist], .cap-hand .cap-slot").forEach((el) => m.set(el, el.getBoundingClientRect()));
    // 부동산 한 장 한 장의 자리와 쪽(내 판 · 상대 판) — 맞교환 · 강탈 · 인수로 쪽이 바뀐 카드는 건너가는 전환(travel)
    m.cards = new Map();
    S.layer.querySelectorAll(".cap-field .cap-tok").forEach((tk) => {
      const f = tk.querySelector("[data-card]");
      if (f) m.cards.set(Number(f.dataset.card), { r: tk.getBoundingClientRect(), mine: !!tk.closest(".cap-mine") });
    });
    return m;
  }
  function flipPlay(m) {
    if (!m) return;
    const drawn = S.layer.querySelector(".cap-hand .is-drawn");   // 새 카드가 오는 때는 part() 가 자리를 비켜 줌
    m.forEach((r0, el) => {
      if (!el.isConnected || !el.animate || (drawn && el.classList.contains("cap-slot"))) return;
      const r = el.getBoundingClientRect(), dx = r0.left - r.left, dy = r0.top - r.top;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
      el.animate([{ translate: `${dx}px ${dy}px` }, { translate: "0 0" }], { duration: 320, easing: "cubic-bezier(0.25, 1, 0.5, 1)" });
    });
    if (S.noTravel) return;
    let n = 0;
    S.layer.querySelectorAll(".cap-field .cap-tok").forEach((tk) => {
      const f = tk.querySelector("[data-card]"), was = f && m.cards.get(Number(f.dataset.card));
      if (was && was.mine !== !!tk.closest(".cap-mine")) travel(tk, was.r, n++);
    });
  }
  // 판을 건너가는 카드: 원래 자리에서 떠올라(크게 · 금빛) 호를 그리며 새 자리로 — 필드는 넘침을 자르므로 화면 위 따로 그린 메달로 날림
  function travel(tk, r0, i) {
    const r = tk.getBoundingClientRect(), img = tk.querySelector(".cap-tok__art");
    if (!r.width || !r0.width || !img) return;
    const gh = document.createElement("span");
    gh.className = "cap-travel";
    gh.innerHTML = `<img src="${esc(img.getAttribute("src"))}" alt="" draggable="false">`;
    Object.assign(gh.style, { width: r.width + "px", height: r.height + "px", boxShadow: getComputedStyle(tk).boxShadow });
    S.layer.appendChild(gh);
    tk.classList.add("is-away");
    const x0 = r0.left, y0 = r0.top, s0 = r0.height / r.height;   // 왼쪽 위 기준(transform-origin 0 0)
    const side = i % 2 ? 1 : -1, mx = (x0 + r.left) / 2 + side * Math.max(40, r.width * 0.9) - r.width * 0.16, my = (y0 + r.top) / 2 - r.height * 0.16;
    const done = () => { gh.remove(); tk.classList.remove("is-away"); };
    const a = gh.animate([
      { transform: `translate(${x0}px, ${y0}px) scale(${s0})`, filter: "brightness(1)" },
      { transform: `translate(${x0}px, ${y0 - r.height * 0.18}px) scale(${s0 * 1.22})`, filter: "brightness(1.2) drop-shadow(0 0 10px rgba(243, 214, 140, .9))", offset: 0.2 },
      { transform: `translate(${mx}px, ${my}px) scale(1.32) rotate(${side * 10}deg)`, filter: "brightness(1.25) drop-shadow(0 0 16px rgba(243, 214, 140, .95))", offset: 0.6 },
      { transform: `translate(${r.left}px, ${r.top}px) scale(1)`, filter: "brightness(1)" },
    ], { duration: 820, delay: i * 90, easing: "cubic-bezier(0.45, 0, 0.2, 1)", fill: "backwards" });
    a.onfinish = done; a.oncancel = done;
    if (i === 0) { snd("steal"); setTimeout(() => S && snd("place"), 820); }
  }
  // 현금으로 낼 묶음: 금액 이상 중 가장 적게 넘치는 것(같으면 장 수 적게) — 은행 합계가 모자라면 null
  function cashPlan(ids, need) {
    if (!ids || !ids.length || sumIds(ids) < need) return null;
    let best = { 0: [] };
    ids.forEach((id) => {
      const v = card(id).value, next = Object.assign({}, best);
      Object.keys(best).forEach((k) => { const t = Number(k) + v, cand = best[k].concat(id); if (!next[t] || next[t].length > cand.length) next[t] = cand; });
      best = next;
    });
    const sums = Object.keys(best).map(Number).filter((t) => t >= need).sort((x, y) => x - y);
    return sums.length ? best[sums[0]] : null;
  }
  // 지불: 글 목록 대신 낼 수 있는 카드를 그대로 펼쳐 눌러서 고름 (사용자 2026-12-19 「카드가 뜨게 · 텍스트 말고 · 한눈에」 v6.1)
  function openPay() {
    const g = G(), p = g.pending, a = p.assets;
    S.paySel = new Set(a.bank);   // 현금은 먼저 모두 골라 둠(현금 먼저 · 모자란 만큼만 부동산)
    S.payFor = p.id;
    const d = S.layer.querySelector("[data-dlg]");
    // 어두운 판 위(카드 고르기 창과 같은 말씨): 왼쪽 = 청구 · 동그란 금액 게이지 · 내기, 오른쪽 = 낼 카드
    // (사용자 2026-12-20 「UIUX 개선 · 얼마 내야 하는지 알아보는 바가 너무 길다」 — 긴 막대 대신 동그란 게이지)
    d.classList.remove("cap-dlg--vault", "cap-dlg--hist"); d.classList.add("cap-dlg--pick", "cap-dlg--pay");
    const pick = (id) => `<label class="cap-paypick"><input type="checkbox" data-paycard="${id}"${S.paySel.has(id) ? " checked" : ""}>${face(id, { tag: "span", cls: "cap-card--pay", color: (g.field[g.me].find((x) => x.cards.includes(id)) || {}).color })}</label>`;
    const sec = (title, ids) => ids.length ? `<div class="cap-paygrp${title === "현금" ? " cap-paygrp--bank" : ""}"><span class="cap-paygrp__t">${title}</span><div class="cap-paygrid">${ids.map(pick).join("")}</div></div>` : "";
    d.innerHTML = `<div class="cap-sheet cap-sheet--pay">
      <div class="cap-payside">
        <span class="cap-payside__t">${esc({ rent: "임대료", debt: "채권 회수", bday: "생일 축하" }[p.reason] || "지불")}</span>
        <span class="cap-bill__flow"><span class="cap-bill__who is-from">나</span><i class="cap-bill__arrow" aria-hidden="true"></i><span class="cap-bill__who is-to">${esc(nameOf(g, p.to))}</span></span>
        <div class="cap-payring" data-payring role="meter" aria-label="고른 금액" aria-valuemin="0" aria-valuemax="${p.amount}">
          <svg viewBox="0 0 100 100" aria-hidden="true"><circle class="bg" cx="50" cy="50" r="44"/><circle class="fg" cx="50" cy="50" r="44" pathLength="100"/></svg>
          <span class="cap-payring__n"><small>$</small><b data-paysum>0</b></span>
          <span class="cap-payring__of">/ $${p.amount}</span>
        </div>
        <span class="cap-paymeter__note" data-paynote></span>
        <button class="cap-paysend" type="button" data-pay-send>내기</button>
      </div>
      <div class="cap-paycards">${sec("현금", a.bank)}${sec("부동산", a.field)}${!a.bank.length && !a.field.length ? `<p class="cap-empty">낼 카드 없음</p>` : ""}</div></div>`;
    if (!d.open) d.showModal();
    payMeter(d, sumIds(Array.from(S.paySel)), p.amount);
  }
  // 고른 합계 · 막대 · 한 줄(얼마 더 · 딱 맞음 · 잔돈 없이 더 냄)
  function payMeter(root, sum, need) {
    const bar = root.querySelector("[data-paybar]"), out = root.querySelector("[data-paysum]"), note = root.querySelector("[data-paynote]");
    if (out) out.textContent = String(sum);
    const ring = root.querySelector("[data-payring]");
    if (ring) {
      ring.style.setProperty("--pct", String(Math.min(1, sum / Math.max(1, need))));
      ring.dataset.s = sum < need ? "short" : sum === need ? "ok" : "over";
      ring.setAttribute("aria-valuenow", String(sum));
    }
    if (bar) { bar.style.transform = `scaleX(${Math.min(1, sum / Math.max(1, need))})`; bar.parentNode.classList.toggle("is-full", sum >= need); }
    if (note) {
      note.textContent = sum < need ? `$${need - sum} 더 골라요` : sum === need ? "딱 맞아요" : `$${sum - need} 더 내요 · 잔돈 없음`;
      note.dataset.s = sum < need ? "short" : sum === need ? "ok" : "over";
    }
  }
  // 내가 낼 차례가 되면(한 번만): 현금으로 되면 잠깐 보여 주고 저절로 냄 · 가진 게 모자라면 전부 냄 · 아니면 부동산 고르기 창
  // (사용자 2026-12-20 「돈으로 먼저 계산하고 돈이 없으면 부동산이 뜨게」)
  function autoPay() {
    const g = G(), p = g && g.pending;
    if (!p || p.kind !== "pay" || p.from !== g.me || S.payFor === p.id || S.busy) return;
    S.payFor = p.id;
    const a = p.assets, cash = cashPlan(a.bank, p.amount);
    const all = a.bank.concat(a.field);
    const go = (ids, msg) => setTimeout(() => {
      const now = G(), q = now && now.pending;
      if (!S || !q || q.id !== p.id || q.from !== now.me) return;
      if (S.busy) { S.payFor = null; return; }   // 다른 요청 중이면 다음 화면에서 다시
      send({ t: "pay", cards: ids });
      if (msg) JJ.toast(msg);
    }, 900);
    if (cash) return go(cash, `현금 $${sumIds(cash)}로 ${REASON[p.reason] || "지불"} $${p.amount}를 냈어요`);
    if (sumIds(all) <= p.amount) return go(all, all.length ? `가진 카드 $${sumIds(all)}를 모두 냈어요` : "낼 카드가 없어요");
    openPay();
  }

  /* ---------- 명령 보내기 ---------- */
  async function op(name, extra, btn) {
    if (S.busy) return;
    S.busy = true;
    if (btn) btn.disabled = true;
    try {
      if (name === "invite" || name === "accept") { S.open=true; S.autoOpen=false; }
      if (name === "invite") extra = { ...extra, mode: selectedMode() };
      const rv = await net().call(name, extra);
      apply(rv);
    } catch (e) {
      if(name==="accept" || name==="invite") releaseScreen();
      S.endSent = null;   // 턴종료가 거절되면 명판을 되돌림
      if (e.code === "conflict") JJ.toast("화면이 바뀌어서 다시 불러왔어요.");
      else JJ.toast(e.message || "처리하지 못했어요.");
      if (e.view) apply(e.view); else refresh();
    } finally {
      S.busy = false;
      if (btn && btn.isConnected) btn.disabled = false;
      // 기다리던 명령(앞 요청이 끝나기 전에 누른 것) — 지금 판 버전으로 보냄
      if (S && S.queue && S.queue.length) {
        const next = S.queue.shift();
        setTimeout(() => {
          const g = S && G();
          if (!g) return;
          const mine = g.phase === "play" && g.turn && g.turn.seat === g.me && !g.pending;
          if ((next.t === "end" || next.t === "play") && !mine) { S.queue = []; S.endSent = null; draw(); return; }   // 그 사이 차례가 넘어갔으면 버림
          send(next);
        }, 0);
      }
    }
  }
  // 내 화면에 먼저 놓기(사용자 2026-12-20 「반응시간이 느리다」): 은행에 넣기 · 부동산 놓기처럼 결과가 뻔한 것만
  // 서버(Apps Script) 답을 기다리지 않고 지금 보고 있는 화면 자료를 고쳐 바로 그림 — 답이 오면 서버 화면으로 덮어씀, 거절되면 op 가 다시 불러와 되돌림
  function optimistic(cmd) {
    const g = G();
    if (!g || cmd.t !== "play" || (cmd.as !== "bank" && cmd.as !== "prop") || g.pending || !g.turn || g.turn.seat !== g.me || g.turn.left < 1) return;
    const id = cmd.card, c = card(id), me = g.me, at = g.hand.indexOf(id);
    if (at < 0) return;
    let color = null;
    if (cmd.as === "prop") {
      color = c.kind === "prop" ? c.color : cmd.color;
      if (!color || (c.kind !== "prop" && c.kind !== "wild")) return;
    }
    g.hand.splice(at, 1);
    if (g.handCount) g.handCount[me] = g.hand.length;
    g.turn.left -= 1; g.turn.plays += 1;
    if (cmd.as === "bank") { if(g.economy) g.economy.cash[me]+=c.value; else g.bank[me].push(id); }
    else {
      const rent = K().rents(g,color);
      let gr = g.field[me].find((x) => x.color === color && !x.complete);
      if (!gr) { gr = { id: "opt-" + id, color, cards: [], house: null, hotel: null, complete: false, rent: rent[0] }; g.field[me].push(gr); }
      gr.cards.push(id);
      gr.complete = gr.cards.length >= rent.length;   // 장기전도 와일드만으로 완성(2026-12-21)
      gr.rent = rent[Math.min(gr.cards.length, rent.length) - 1];
    }
    draw();
  }
  // 앞 요청(예: 방금 낸 카드)이 서버에서 끝나기 전에 누른 명령은 버리지 않고 줄 세움
  // (사용자 2026-12-20 「턴종료가 안 눌러질 때가 있음」 — 카드 낸 직후 턴종료가 무시되던 문제)
  const send = (cmd, btn) => {
    if (!G()) return;
    if (S.busy) { (S.queue = S.queue || []).push(cmd); return; }
    const ver = G().ver; optimistic(cmd); return op("cmd", { cmd, ver }, btn);
  };

  /* ---------- 받은 화면 적용 · 그리기 ---------- */
  function apply(rv) {
    if (!S || !rv) return;
    S.offset = rv.now - Date.now();
    const g = rv.room && rv.room.game;
    const prev = G();
    let cast = null;
    S.rv = rv;
    if(g && g.phase!=="over" && (S.autoOpen || prev?.id!==g.id)) {
      S.open=true; S.autoOpen=false;
      landscape();
    }
    if(g?.phase==="over" || (!g && rv.room?.status!=="invited")) releaseScreen();
    notePresence();
    if (g) {
      const fresh = g.log.filter((e) => e.seq > S.lastSeq);
      if (S.lastSeq >= 0 && fresh.length) {
        JJ.capitalFx.emit(fresh, g, serverNow);
        spotFrom(fresh, g);
        oppFirst(fresh, g);
        cast = JJ.capitalAct ? JJ.capitalAct.plan(fresh, g, S.layer, serverNow()) : null;   // 그리기 전에 옛 자리를 잼
        const rev = fresh.find((e) => e.type === "firstReveal");
        if (rev) flash(describe(rev, g), 3200);
        const def = fresh.filter((e) => e.type === "defenseResult" || e.type === "cancelled").pop();
        if (def && !rev) flash(describe(def, g), 1800);
        const market=fresh.filter(e=>["stage","finalRound","reshuffle"].includes(e.type)).pop();
        if (market && g.economy && !(market.type==="stage" && g.turn?.reserve)) flash(describe(market,g),3200);
        const up=fresh.filter(e=>e.type==="stage").pop();
        if (up && g.economy) S.stageQ=up.stage;   // 단계 전환 연출(stageFx)
        const razed=fresh.some(e=>e.type==="raze" && e.seat===g.me), next=S.razeFor;
        if (razed) { S.razeFor=null; if (next!=null) setTimeout(()=>{ const v=S && S.layer && G(); if (v && v.phase==="play" && v.turn.seat===v.me && !v.pending && v.turn.left>0 && v.hand.includes(next)) handSheet(next); },700); }
        const airport=fresh.find(x=>x.type==="airport");
        if(airport && !g.turn?.reserve) flash(describe(airport,g),1500);
      }
      S.lastSeq = g.seq;
      if (!prev || prev.ver !== g.ver || prev.pv !== g.pv) {
        if (S.discard && !(g.turn && g.turn.seat === g.me && g.hand.length > K().modeOf(g).handLimit)) S.discard = null;
        const keepPay = S.paySel && g.pending && g.pending.kind === "pay" && g.pending.from === g.me;
        if (!keepPay) closeSheet();
      }
      if (g.pending && g.pending.kind === "pay" && g.pending.from === g.me && S.autoPay !== g.pending.id && S.open) { S.autoPay = g.pending.id; setTimeout(() => S && S.layer && G().pending && openPay(), 0); }
    }
    S.noTravel = !!(cast && cast.moves);   // 건너가는 메달은 연출 층이 나름
    draw();
    S.noTravel = false;
    if (S.layer) oppRun(g); else S.oppPlay = null;
    if (cast) cast.run();
    autoAck(g);
    schedule();
  }
  // 방어 화면을 그리자마자 「받았어요(ACK)」를 자동으로 보냄 → 서버가 그 수신 시각부터 10초 시작(최대 2초 기다림)
  function autoAck(g) {
    const p = g && g.pending, w = p && p.kind === "defense" && p.window;
    if (!w || w.by !== g.me || w.state !== "preparing" || S.acked === p.win) return;
    S.acked = p.win;
    requestAnimationFrame(() => net().call("cmd", { cmd: { t: "ack", win: p.win } }).then((rv) => apply(rv)).catch(() => {}));
  }
  // 액션 · 임대료 · 와일드 연출: 서버 기록(log)에 새로 생긴 것만, 마지막 한 장만 · 1.5초 넘게 지난 것은 틀지 않음
  const SPOT_MS = 1500;
  // 카드마다 다른 발동 효과(사용자 2026-12-20 「액션카드들에 맞게 효과가 발동하는 느낌」) — fx: 효과 종류, lab: 큰 숫자 한 마디, d: 흐르는 방향(1 = 아래 내 쪽으로)
  function spotFrom(fresh, g) {
    const now = serverNow();
    const e = fresh.filter((x) => (["attack", "action", "build", "steal", "swap", "buyout", "guard", "insured", "demolish", "auctionResult"].includes(x.type) || (x.type === "defenseResult" && x.answer === "no")) && now - (x.t || 0) < 1500).pop();
    if (!e) return;
    const seat = e.type === "defenseResult" ? e.by : e.type === "auctionResult" ? e.winner : e.seat;
    const id = e.card != null ? e.card : e.take != null ? e.take : e.cards && e.cards[0];
    if (id == null) return;
    const who = nameOf(g, seat), tg = nameOf(g, 1 - seat);
    let text = `${who} · ${cname(id)}`, c = null, fx = "plain", lab = "";
    if (e.type === "attack" && e.act === "rent") { c = e.color; fx = "money"; lab = "$" + e.amount; text = `${who} → ${tg} · ${colorName(e.color)} 임대료 $${e.amount}${e.doubles && e.doubles.length ? " (2배)" : ""}`; }
    else if (e.type === "attack" && e.amount) { fx = e.act === "bday" ? "party" : "stamp"; lab = "$" + e.amount; text = `${who} → ${tg} · ${cname(e.card)} $${e.amount}`; }
    else if (e.type === "attack") { fx = "aim"; text = `${who} → ${tg} · ${cname(e.card)}`; }
    else if (e.type === "defenseResult") { fx = "shield"; text = ""; }   // 위쪽 알림(flash)이 이미 말해 줌
    else if (e.type === "steal") { fx = "snatch"; text = `${who} → ${tg} · ${cname(id)} 가져옴`; }
    else if (e.type === "swap") { fx = "swap"; text = `${cname(e.give)} ⇄ ${cname(e.take)}`; }
    else if (e.type === "buyout") { fx = "sweep"; c = e.color; text = `${who} · ${colorName(e.color)} 세트`; }
    else if (e.type === "build") { fx = "build"; lab = e.act === "hotel" ? "+$4" : "+$3"; }
    else if (e.type === "guard") { fx = "shield"; text = `${who} · 보험`; }
    else if (e.type === "insured") { fx = "shield"; text = `${who}의 보험이 막았어요`; }
    else if (e.type === "demolish") { fx = "stamp"; c = e.color; lab = "철거"; text = `${who} → ${tg} · ${e.building ? (e.building === "hotel" ? "호텔" : "주택") : cname(e.card)} 철거`; }
    else if (e.type === "auctionResult") { fx = "gavel"; c = e.color; lab = "$" + e.bids[e.winner]; text = `${who} 낙찰 · ${nameOf(g, 0)} $${e.bids[0]} · ${nameOf(g, 1)} $${e.bids[1]}`; }
    else if (e.type === "action" && e.act === "draw2") { fx = "deal"; lab = "+2"; }
    else if (e.type === "action" && e.act === "double") { fx = "double"; lab = "×2"; }
    S.spot = { id, text, c, k: e.seq, fx, lab, act: e.act || e.type, board: ["steal", "swap", "buyout", "demolish"].includes(e.type), d: seat === g.me ? 1 : -1 };
    clearTimeout(S.spotT);
    S.spotT = setTimeout(() => { if (S && S.spot && S.spot.k === e.seq) { S.spot = null; draw(); } }, SPOT_MS);
  }
  const fxParts = (sp) => `<span class="cap-spot__fx" aria-hidden="true">${JJ.capitalAct ? JJ.capitalAct.parts(sp) : ""}</span>`;
  // 이미 판 위에서 벌어지는 일(강탈 · 교환 · 인수 · 철거)은 카드로 판을 가리지 않고 글 한 줄만
  function spotHtml(sp, top) {
    const cap = !sp.text ? "" : `<p class="cap-spot__t">${sp.c ? `<i data-c="${sp.c}"></i>` : ""}${esc(sp.text)}</p>`;
    if (sp.board && sp.fx !== "snatch" && sp.fx !== "swap") return "";   // 인수 · 철거는 큰 글자(capital-juice)가 알려 줌
    if (sp.board) return `<div class="cap-spot is-board" aria-hidden="true"><div class="cap-spot__box" style="--spot:${SPOT_MS}ms">${cap}</div></div>`;
    return `<div class="cap-spot cap-spot--${sp.fx}${top ? " is-top" : ""}" style="--d:${sp.d}" aria-hidden="true"><div class="cap-spot__box" style="--spot:${SPOT_MS}ms"><span class="cap-spot__card">${fxParts(sp)}${face(sp.id, { tag: "span" })}${sp.lab ? `<b class="cap-spot__lab">${esc(sp.lab)}</b>` : ""}</span>${cap}</div></div>`;
  }
  function flash(text, ms) {
    S.flash = text;
    clearTimeout(S.flashT);
    S.flashT = setTimeout(() => { if (S) { S.flash = ""; draw(); } }, ms);
  }
  // 화면을 통째로 바꾸지 않고 달라진 곳만 고침 (사용자 2026-12-19 「도중도중 깜빡깜빡」 — 그림 · 카드가 매번 새로 만들어져 깜빡였음)
  // 같은 카드 · 묶음은 data-card · data-grp · data-bank 로 짝을 지어 그대로 두고, 속성 · 글자만 바꿈
  const KEY_ATTRS = ["data-ov", "data-hist", "data-slot", "data-card", "data-grp", "data-bank", "data-pick"];
  const keyOf = (n) => { if (n.nodeType !== 1) return null; for (const a of KEY_ATTRS) if (n.hasAttribute(a)) return n.tagName + a + n.getAttribute(a); return null; };
  function morph(box, html) {
    const tpl = document.createElement("template");
    tpl.innerHTML = html;
    morphKids(box, tpl.content);
  }
  function morphKids(to, from) {
    const old = Array.from(to.childNodes), keyed = new Map();
    old.forEach((n) => { const k = keyOf(n); if (k && !keyed.has(k)) keyed.set(k, n); });
    let i = 0;
    Array.from(from.childNodes).forEach((nn) => {
      const k = keyOf(nn);
      let cur = to.childNodes[i];
      let match = null;
      if (k) { const m = keyed.get(k); if (m && m.parentNode === to) { match = m; keyed.delete(k); } }
      else if (cur && !keyOf(cur) && cur.nodeType === nn.nodeType && (cur.nodeType !== 1 || cur.tagName === nn.tagName)) match = cur;
      if (match) {
        if (match !== cur) to.insertBefore(match, cur || null);
        morphNode(match, nn);
      } else to.insertBefore(nn.cloneNode(true), cur || null);
      i++;
    });
    while (to.childNodes.length > i) to.removeChild(to.lastChild);
  }
  function morphNode(a, b) {
    if (a.nodeType === 3 || a.nodeType === 8) { if (a.nodeValue !== b.nodeValue) a.nodeValue = b.nodeValue; return; }
    if (a.tagName !== b.tagName) { a.replaceWith(b.cloneNode(true)); return; }
    for (const at of Array.from(a.attributes)) if (!b.hasAttribute(at.name)) a.removeAttribute(at.name);
    for (const at of Array.from(b.attributes)) if (a.getAttribute(at.name) !== at.value) a.setAttribute(at.name, at.value);
    if (a.tagName === "INPUT") { a.checked = b.hasAttribute("checked"); if (a.value !== b.getAttribute("value") && b.hasAttribute("value")) a.value = b.getAttribute("value"); }
    if (a.tagName === "DETAILS") return;   // 사용자가 연 접기는 그대로(안은 고정 글)
    if (a.innerHTML === b.innerHTML) return;
    morphKids(a, b);
  }
  function draw() {
    if (!S || !S.root.isConnected) return;
    const box = S.root.querySelector("[data-cap-lobby]");
    if (box) morph(box, lobby());
    const g = G();
    const want = !!(g && S.open);
    document.documentElement.classList.toggle("is-capital-play", want);
    if (!want) { stopReserve(); if (S.layer) { S.layer.remove(); S.layer = null; } return; }
    if (g.economy && !S.bankArt) { S.bankArt=STAGE_ART.map((k)=>{ const im=new Image(); im.src=`assets/img/capital/lux/${k}.webp`; return im; }); }
    if (!S.layer) {
      S.layer = document.createElement("div");
      S.layer.className = "cap-play is-map";
      S.layer.setAttribute("role", "application");
      S.layer.setAttribute("aria-label", "캐피탈 딜 경기 화면");
      S.layer.addEventListener("click", onClick);
      S.layer.addEventListener("change", onChange);
      S.layer.addEventListener("pointerdown", dragStart);
      S.layer.addEventListener("pointermove", dragMove, { passive: false });
      S.layer.addEventListener("pointerup", dragEnd);
      S.layer.addEventListener("pointercancel", dragEnd);
      // 판(main)만 다시 그리고, 고르기 창(dialog)은 그대로 둠
      S.layer.innerHTML = `<div class="cap-play__main"></div><dialog class="cap-dlg" data-dlg></dialog>`;
      document.body.appendChild(S.layer);
    }
    if (S.fdrag && S.fdrag.on) { S.redraw = 1; return; }   // 판 위 부동산을 끄는 동안은 다시 그리지 않음(끝나면 그림)
    S.redraw = 0;
    S.seenNext = { ready: 1 }; S.wildNext = {};
    if (S.aim && !(g.phase === "play" && g.turn && g.turn.seat === g.me && !g.pending && g.turn.left > 0 && (S.aim.act === "raze" || g.hand.includes(S.aim.id)))) S.aim = null;
    S.layer.dataset.stage=g.economy ? String(g.economy.stage) : "";
    if (!g.economy || g.phase!=="play") S.stageQ=null;
    if (!g.economy) S.tone=null;
    else if (S.tone==null || (S.stageQ==null && !S.stageNode)) S.tone=g.economy.stage;
    S.layer.dataset.tone=S.tone==null ? "" : String(S.tone);
    if (JJ.capitalCalm) JJ.capitalCalm.run(S.layer, `${g.id}:${g.phase}:${g.turn ? g.turn.seat : ""}`);   // 반짝임은 가끔만(발열)
    if (g.economy && JJ.capitalAura) JJ.capitalAura.run(S.layer);
    if (g.economy && JJ.capitalFx) JJ.capitalFx.ambient(S.layer);
    S.layer.classList.toggle("is-aim", !!S.aim);
    const fl = flipFirst(), gone = leaveFirst();
    morph(S.layer.querySelector(".cap-play__main"), playHtml());
    leaveRun(gone);
    if (S.drag && S.drag.aimEl && S.drag.aimEl.isConnected) S.drag.aimEl.classList.add("is-aimed");   // 다시 그려도 과녁 표시 유지
    aimMarks();
    S.seen = S.seenNext; S.wildUp = S.wildNext;
    if (JJ.capitalJuice) JJ.capitalJuice.see(g);   // 세트 완성 알림(capital-juice.js)
    fitFields();   // 손패 자리(--hmax · left)를 먼저 잡아야 dealIn 이 카드가 꽂힐 자리를 바르게 잼
    if (JJ.capitalWard) JJ.capitalWard.sync(S.layer, g);   // 보험 방어막
    dealIn();
    flipPlay(fl);
    autoPay();
    tickTimer();
    showReserve(g);
    if (S.stageQ!=null && !S.reserveNode) stageFx(S.stageQ);
    draftIn();
    turnClock();
  }
  // 장기전 단계 전환 연출 (사용자 2026-12-21 「성장기-호황기-과열기로 넘어갈 때 전환 이펙트 · 단계마다 게임판 변화」)
  // 도시 그림이 화면 가득 밝아지며 「호황기」가 크게 떴다가 판으로 이어짐(약 2.5초) — 두 사람 화면 모두, 누르기는 막지 않음.
  // 사용자 2026-12-21 「단계 전환할 때 너무 조잡 · 로마자는 빼」「진짜 상업용 게임들처럼」, 2026-12-22 「위아래 줄은 조잡 · 올드」 → 띠 · 줄 없이 그림과 큰 글자만.
  // 중앙은행 진입 회수 화면(showReserve)이 있으면 그 화면이 끝난 뒤. 판 빛깔(data-tone)은 글자가 뜬 순간 새 단계로 바뀜.
  function stageFx(stage) {
    S.stageQ=null;
    S.stageNode?.remove(); clearTimeout(S.stageT1); clearTimeout(S.stageT2);
    const state=S, reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
    const node=S.stageNode=document.createElement("div");
    node.className="cap-stagefx is-s"+stage;
    node.setAttribute("role","status");
    const name=["성장기","호황기","과열기"][stage], kind=stage===2?"heat":"boom";
    // 도시(뒤) → 빛 → 문장이 내려꽂히며 불꽃 → 단계 이름 → 무엇이 달라졌는지 두 줄
    node.innerHTML=`${stage ? `<u></u><i class="cap-stagefx__light"></i><i class="cap-stagefx__flash"></i><img class="cap-stagefx__crest" src="assets/img/capital/lux/stage-${kind}.webp" alt="">` : ""}<b>${name}</b>${stage ? `<p>${stageLines(stage).reverse().map((x)=>`<span>${x}</span>`).join("")}</p>` : ""}`;
    S.layer.appendChild(node);
    S.layer.classList.add("is-staging");   // 판 가운데 단계 글자를 잠시 숨겨 큰 글자와 겹치지 않게(사용자 「배경 과열기랑 등장 과열기랑 겹친다」)
    if (stage) {
      snd("reserveBell");
      if (JJ.capitalFx) JJ.capitalFx.burst(node, kind, { at: 640, y: 0.3 });
      if (!reduced) setTimeout(()=>{ if(S===state && node.isConnected){ snd("reserveMetal"); snd("land"); try { if (navigator.vibrate) navigator.vibrate(stage===2?[40,40,60]:30); } catch (e) {} } }, 620);
    }
    S.stageT1=setTimeout(()=>{ if(S!==state || !S.layer) return; S.tone=stage; S.layer.dataset.tone=String(stage); if (JJ.capitalAura) JJ.capitalAura.run(S.layer); if (JJ.capitalFx) JJ.capitalFx.ambient(S.layer); },reduced?0:700);
    S.stageT2=setTimeout(()=>{
      if(S!==state) return;
      node.remove();
      if(S.stageNode!==node) return;
      S.stageNode=null; S.layer?.classList.remove("is-staging");
      // 판이 드러나는 순간 새 틀이 한 번 환하게 달아오름
      if (stage && !reduced) S.layer?.querySelector(".cap-tbl__rim.is-s"+stage)?.animate([{ filter:"brightness(2.4)" },{ filter:"brightness(1)" }],{ duration:1100, easing:"ease-out" });
      draftIn();
    },reduced?2400:3400);
  }
  // 드로우 3장 중 2장 고르기 연출 (사용자 2026-12-21 「드로우할 때 카드 3장이 나오고 2장 선택인데 이펙트가 있음 좋겠다」)
  // 펼쳐짐: 고르기 창이 보이는 순간 덱에서 한 장씩 날아와 자리에 앉음(뒤집기 · 돌기 없음, 상대 화면은 뒷면 그대로).
  // 중앙은행 회수 화면 · 단계 전환 글자가 떠 있으면 그게 끝난 뒤. 확정: 안 고른 카드는 흐려지며 가라앉아 사라지고,
  // 고른 두 장은 그 자리에서 손패로 날아감(dealIn 이 S.draftFrom 의 자리를 시작점으로 씀). 고르기 · 버튼 배치는 그대로.
  function draftIn() {
    const g=G(), p=g?.pending;
    if(!S?.layer || !p || (p.kind!=="draft" && p.kind!=="opening") || S.reserveNode || S.stageNode) return;
    const key=[g.id,p.kind,p.by,p.deadline].join("/");
    if(S.draftInKey===key) return;
    S.draftInKey=key;
    if(matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // 차례 문장(또는 선공 대결)이 먼저 → 그 문장이 물러나며 판이 어두워지고 → 덱에서 한 장씩 (사용자 2026-12-24 「카드 고르는 상황일 때 날라오는 효과 · 전환 제대로」)
    const rv=g.log.find(e=>e.type==="firstReveal"), lead=p.kind==="opening" ? (rv ? Math.min(2300,Math.max(0,rv.t+2300-serverNow())) : 0) : 720;
    const box=S.layer.querySelector(".cap-offer:not(.is-peek)");
    if(box) {
      box.animate([{opacity:0},{opacity:1}],{duration:380,delay:lead,easing:"ease-out",fill:"backwards"});
      box.querySelectorAll("h3, .cap-offer__btns, :scope > .cap-confirm").forEach((x,i)=>x.animate([{opacity:0,translate:i?"0 14px":"0 -14px"},{opacity:1,translate:"0 0"}],{duration:360,delay:lead+(i?1050:160),easing:"cubic-bezier(.2,.8,.3,1)",fill:"backwards"}));
    }
    const deck=S.layer.querySelector(".cap-deck__ico, .cap-deck__stack, .cap-deck");
    const slots=Array.from(S.layer.querySelectorAll(".cap-offer > div > :is(.cap-card,.cap-back)"));
    if(!deck || !slots.length) return;
    const d=deck.getBoundingClientRect();
    slots.forEach((el,i)=>{
      const r=el.getBoundingClientRect(), w=el.offsetWidth, h=el.offsetHeight;
      if(!r.width || !w) return;
      const own=el.classList.contains("cap-card"), delay=lead+140+i*210, dur=own?860:620;
      const x0=d.left+d.width/2-w/2, y0=d.top+d.height/2-h/2, x1=r.left+r.width/2-w/2, y1=r.top+r.height/2-h/2;
      const k0=Math.max(.2,Math.min(1,d.width/w));
      // 사용자 2026-12-21 「날라오는 것만 해도 충분 · 날라와서 또 한 바퀴 도니깐 별로」 — 앉은 뒤에는 돌지 않음.
      // 2026-12-24 「하스스톤 처럼」 — 내 카드는 덱에서 뒷면으로 나와 날아오는 길에 한 번만 뒤집히며 크게 다가왔다가 자리에 탁 내려앉음(상대 것은 뒷면 그대로)
      const fly=document.createElement("div");
      fly.className="cap-dealfly";
      Object.assign(fly.style,{width:w+"px",height:h+"px"});
      const f=el.cloneNode(true);
      f.removeAttribute("data-offer"); f.style.setProperty("--ch",h+"px");
      if(own){
        fly.classList.add("is-show"); fly.style.transform="scale(0)";
        f.classList.add("cap-dealfly__front"); f.insertAdjacentHTML("beforeend",'<i class="cap-dealfly__gloss" aria-hidden="true"><b></b></i>');
        fly.innerHTML=back("cap-dealfly__back");
      }
      fly.appendChild(f);
      S.layer.appendChild(fly);
      const T=(t,up,k,ry,rz,rx)=>`translate(${(x0+(x1-x0)*t).toFixed(1)}px, ${(y0+(y1-y0)*t-up).toFixed(1)}px)${own?" perspective(1100px)":""} scale(${k.toFixed(3)})${own?` rotateX(${rx||0}deg) rotateY(${ry}deg) rotate(${rz}deg)`:""}`;
      const an=own?fly.animate([
        {transform:T(0,0,k0,180,0),easing:"ease-out"},
        {transform:T(.05,8,k0*1.06,180,2),offset:.09,easing:"cubic-bezier(.4,0,.6,.6)"},
        {transform:T(.5,h*.16,(k0+1.2)/2,96,6,12),offset:.36,easing:"cubic-bezier(.25,.5,.3,1)"},
        {transform:T(1,h*.07,1.2,0,-2,6),offset:.68,easing:"cubic-bezier(.6,0,.9,.6)"},
        {transform:T(1,-2,.97,0,.5),offset:.86,easing:"ease-out"},
        {transform:T(1,0,1,0,0)}
      ],{duration:dur,delay,fill:"forwards"}):fly.animate([
        {transform:T(0,0,k0),opacity:0},
        {transform:T(.05,6,k0),opacity:1,offset:.1,easing:"cubic-bezier(.3,.5,.4,1)"},
        {transform:T(.6,h*.12,(k0+1)/2+.04),offset:.55,easing:"cubic-bezier(.3,.6,.4,1)"},
        {transform:T(1,0,1)}
      ],{duration:dur,delay,fill:"both"});
      if(own) f.querySelector(".cap-dealfly__gloss b").animate([{transform:"translateX(-140%) skewX(-18deg)"},{transform:"translateX(-140%) skewX(-18deg)",offset:.5},{transform:"translateX(260%) skewX(-18deg)"}],{duration:dur,delay,fill:"both"});
      deck.animate([{transform:"none"},{transform:"translateY(-3px) scale(1.06)",offset:.35},{transform:"none"}],{duration:240,delay:delay+20,easing:"ease-out"});
      el.animate([{opacity:0},{opacity:0}],{duration:delay+dur});
      setTimeout(()=>snd("whoosh"),delay+dur*.15);
      setTimeout(()=>snd("land"),delay+dur*(own?.84:.9));
      an.onfinish=()=>{ fly.remove(); if(own && el.isConnected && JJ.capitalJuice && JJ.capitalJuice.land) JJ.capitalJuice.land(el.getBoundingClientRect()); };
      an.oncancel=()=>fly.remove();
    });
  }
  // 고른 순간: 카드가 번쩍이며 금빛 고리 두 겹과 불꽃 12개가 사방으로 퍼짐(사용자 「카드 선택했을 때 효과를 더 화려하게」)
  function pickBurst(el) {
    if(!S?.layer || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const r=el.getBoundingClientRect();
    const b=document.createElement("div");
    b.className="cap-pickburst"; b.setAttribute("aria-hidden","true");
    Object.assign(b.style,{left:r.left+r.width/2+"px",top:r.top+r.height/2+"px",width:r.width+"px",height:r.height+"px"});
    b.style.setProperty("--r",Math.round(r.height*.78)+"px");
    b.innerHTML='<s></s><i></i><i class="is-2"></i>'+Array.from({length:12},(_,k)=>`<b style="--a:${k*30+(k%2?11:0)}deg;--k:${k%3}"></b>`).join("");
    S.layer.appendChild(b);
    setTimeout(()=>b.remove(),1000);
    el.animate([{filter:"brightness(1.7) saturate(1.2)"},{filter:"none"}],{duration:420,easing:"ease-out"});
  }
  function draftOut(keep, kind) {
    if(!S?.layer || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const from={t:Date.now(),rects:{}};
    if(kind==="draft") S.draftFrom=from;
    S.openOut=true; setTimeout(()=>{ if(S) S.openOut=false; },4000);
    S.layer.querySelectorAll(".cap-offer [data-offer]").forEach(el=>{
      const id=Number(el.dataset.offer), r=el.getBoundingClientRect();
      if(keep.includes(id)) { from.rects[id]=r; return; }
      const ghost=el.cloneNode(true);
      ghost.removeAttribute("data-offer"); ghost.classList.remove("is-muted"); ghost.setAttribute("aria-hidden","true");
      Object.assign(ghost.style,{position:"fixed",left:r.left+"px",top:r.top+"px",width:r.width+"px",height:r.height+"px",margin:"0",zIndex:"997",pointerEvents:"none",opacity:getComputedStyle(el).opacity});
      ghost.style.setProperty("--ch",r.height+"px");
      S.layer.appendChild(ghost);
      ghost.animate([
        {opacity:+getComputedStyle(el).opacity,transform:"none",filter:"none"},
        {opacity:.5,transform:"translateY(3%) scale(.95) rotate(-2deg)",filter:"grayscale(.8) brightness(.75)",offset:.35},
        {opacity:0,transform:"translateY(14%) scale(.8) rotate(-7deg)",filter:"grayscale(1) brightness(.5) blur(4px)"}
      ],{duration:640,easing:"ease-in",fill:"forwards"}).onfinish=()=>ghost.remove();
      el.animate([{opacity:0},{opacity:0}],{duration:4000});
    });
  }
  // 덱에서 카드 받기 (사용자 2026-12-19 「카드 받는 듯한 애니메이션」 v6.1 → 2026-12-20 v6.5.1 「진짜 카드 받는 것처럼」)
  // 한 장씩: 덱 맨 위 카드가 밀려 나옴(덱이 살짝 들썩) → 뒷면으로 들려 휘어 날아오며 공중에서 뒤집힘(앞면에 빛이 한 번 스침)
  // → 손패 제자리 기울기로 살짝 지나쳤다가 「탁」 앉음. 판 위 그림자는 따로 움직여 높이가 느껴지게(높을수록 넓고 옅게).
  // transform · opacity 만 움직임(60fps). 저사양(메모리 2GB 이하 · 코어 2개 이하)은 그림자 · 빛 · 3D 뒤집기 없이 짧게, 움직임 줄이기 설정이면 없음.
  function dealIn() {
    if (!S.layer || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const deck = S.layer.querySelector(".cap-deck__ico, .cap-deck__stack, .cap-deck");
    const cards = Array.from(S.layer.querySelectorAll(".cap-hand .cap-card.is-drawn"));
    if (!deck || !cards.length) return;
    const d = deck.getBoundingClientRect();
    const lite = (navigator.deviceMemory || 8) <= 2 || (navigator.hardwareConcurrency || 8) <= 2;
    // 하스스톤처럼(사용자 2026-12-24): 차례에 받는 카드(3장까지)는 화면 앞으로 크게 다가와 앞면을 보여 준 뒤 손패로 꽂힘 — showIn 이 맡음.
    // 첫 패(4장 이상) · 고르기 창에서 고른 카드 · 저사양은 예전처럼 바로 손패로.
    if (!lite && cards.length <= 3 && !(S.draftFrom && Date.now() - S.draftFrom.t < 8000)) { showIn(deck, cards); return; }
    const gap = cards.length > 3 ? 150 : 220, dur = lite ? 560 : 880;
    const tilt = (node) => { try { const m = new DOMMatrix(getComputedStyle(node).transform); return Math.atan2(m.b, m.a) * 180 / Math.PI; } catch (e) { return 0; } };
    const from = S.draftFrom && Date.now() - S.draftFrom.t < 8000 ? S.draftFrom.rects : null;   // 고르기 창에서 고른 카드(draftOut)
    S.draftFrom = null;
    if (from) part(S.layer, 260);
    // 선공 대결 화면(두 얼굴 · 약 2초)이 떠 있는 동안은 첫 패를 돌리지 않음 — 겹쳐서 날아오던 것(v6.8)
    const rv = G().log.find((e) => e.type === "firstReveal"), hold = rv ? Math.min(2300, Math.max(0, rv.t + 2300 - serverNow())) : 0;
    cards.forEach((el, i) => {
      const r = el.getBoundingClientRect(), w = el.offsetWidth, h = el.offsetHeight;
      if (!r.width || !w) return;
      const fr = from && from[el.dataset.card];
      const delay = hold + (fr ? 60 + i * 110 : 120 + i * gap);
      const rot = tilt(el.closest(".cap-slot") || el);
      // 자리: 왼쪽 위 기준 translate (카드 크기 그대로, 덱에서는 덱 크기로 줄여서 시작)
      const x0 = fr ? fr.left + fr.width / 2 - w / 2 : d.left + d.width / 2 - w / 2, y0 = fr ? fr.top + fr.height / 2 - h / 2 : d.top + d.height / 2 - h / 2;
      const x1 = r.left + r.width / 2 - w / 2, y1 = r.top + r.height / 2 - h / 2;
      const k0 = fr ? fr.width / w : Math.max(0.3, Math.min(1, d.width / w));
      const B = fr ? 0 : 180, M = fr ? 0 : 95;   // 고르기 창에서 온 카드는 이미 앞면 — 뒤집지 않고 그대로 손패로
      const dx = x1 - x0, dy = y1 - y0, lift = Math.max(40, h * 0.55);
      const at = (t, up) => [x0 + dx * t, y0 + dy * t - up];
      const fly = document.createElement("div");
      fly.className = "cap-dealfly" + (lite ? " is-lite" : "");
      Object.assign(fly.style, { width: w + "px", height: h + "px" });
      const face = el.cloneNode(true);
      face.classList.remove("is-drawn");
      face.classList.add("cap-dealfly__front");
      if (!lite) face.insertAdjacentHTML("beforeend", '<i class="cap-dealfly__gloss" aria-hidden="true"><b></b></i>');
      fly.innerHTML = lite ? "" : back("cap-dealfly__back");
      fly.appendChild(face);
      let shade = null;
      if (!lite) {
        shade = document.createElement("i");
        shade.className = "cap-dealshade";
        Object.assign(shade.style, { width: w + "px", height: h + "px" });
        S.layer.appendChild(shade);
      }
      S.layer.appendChild(fly);
      const P = "perspective(1000px) ";
      const T = (p, s, ry, rz, rx) => `${lite ? "" : P}translate(${p[0].toFixed(1)}px, ${p[1].toFixed(1)}px) scale(${s.toFixed(3)})${lite ? "" : ` rotateX(${rx || 0}deg) rotateY(${ry}deg)`} rotate(${rz.toFixed(1)}deg)`;
      const frames = lite ? [
        { transform: T(at(0, 0), k0, 0, 6), opacity: 0 },
        { transform: T(at(0.5, lift * 0.6), 1.08, 0, -4), opacity: 1, offset: 0.5 },
        { transform: T(at(1, 0), 1, 0, rot), opacity: 1 },
      ] : [
        // 덱 맨 위에 나타남(뒷면)
        { transform: T(at(0, 0), k0, B, fr ? 0 : 4), easing: "ease-out" },
        { transform: T(at(0, 2), k0, B, fr ? 0 : 4), offset: 0.06, easing: "cubic-bezier(.5, 0, .9, .5)" },
        // 덱에서 밀려 나옴: 손 쪽으로 조금 · 살짝 들림
        { transform: T(at(0.12, 10), k0 * (fr ? 1.04 : 1.1), B, 1, 8), offset: 0.2, easing: "cubic-bezier(.2, .6, .4, 1)" },
        // 가장 높이: 가까이 다가와 크게 · 옆으로 서며 뒤집히는 중
        { transform: T(at(0.52, lift), fr ? Math.max(1.05, (k0 + 1) / 2) : 1.22, M, -7, 14), offset: 0.52, easing: "cubic-bezier(.3, 0, .6, 1)" },
        // 앞면이 보이며 제자리 위로
        { transform: T(at(0.9, h * 0.14), 1.07, 0, rot + 4, 4), offset: 0.8, easing: "cubic-bezier(.3, .6, .4, 1)" },
        // 살짝 지나쳐 눌렸다가
        { transform: T(at(1, -3), 0.975, 0, rot - 1.2), offset: 0.92, easing: "ease-out" },
        { transform: T(at(1, 0), 1, 0, rot) },
      ];
      // 차례가 올 때까지는 크기 0 으로 숨김 — 투명도를 움직이면 앞뒤 면이 납작해져 글자가 뒤집힌 앞면이 보임
      if (!lite) fly.style.transform = "scale(0)";
      const an = fly.animate(frames, { duration: dur, delay, fill: lite ? "both" : "forwards" });
      if (shade) {
        // 판 위 그림자: 높이 없이 판을 따라 감 · 높을수록 크고 옅고 아래로 밀림
        const S2 = (p, s, o, off) => ({ transform: `translate(${p[0].toFixed(1)}px, ${(p[1] + off).toFixed(1)}px) scale(${s.toFixed(3)})`, opacity: o });
        shade.animate([
          S2(at(0, 0), k0, 0, 2), Object.assign(S2(at(0, 0), k0, 0.5, 3), { offset: 0.06 }),
          Object.assign(S2(at(0.12, 0), k0 * 1.15, 0.42, 10), { offset: 0.2 }),
          Object.assign(S2(at(0.52, 0), 1.4, 0.16, 26), { offset: 0.52 }),
          Object.assign(S2(at(0.9, 0), 1.12, 0.32, 12), { offset: 0.8 }),
          Object.assign(S2(at(1, 0), 0.98, 0.6, 3), { offset: 0.92 }),
          S2(at(1, 0), 1, 0, 2),
        ], { duration: dur, delay, fill: "both" }).onfinish = () => shade.remove();
      }
      const gl = face.querySelector(".cap-dealfly__gloss b");
      if (gl) gl.animate([{ transform: "translateX(-130%) skewX(-18deg)" }, { transform: "translateX(-130%) skewX(-18deg)", offset: 0.55 }, { transform: "translateX(160%) skewX(-18deg)" }], { duration: dur, delay, easing: "ease-in-out", fill: "both" });
      // 덱이 한 장 내줄 때 살짝 들썩
      if (!lite) deck.animate([{ transform: "none" }, { transform: "translateY(-3px) scale(1.06)", offset: 0.35 }, { transform: "none" }], { duration: 240, delay: delay + 20, easing: "ease-out" });
      // 진짜 카드는 날아온 카드가 앉을 때까지 숨김
      el.animate([{ opacity: 0 }, { opacity: 0 }], { duration: delay + dur, fill: "backwards" });
      setTimeout(() => snd("whoosh"), delay + dur * 0.15);   // 손맛 v6.7.4: 날아가는 휙 · 앉는 묵직한 탁 · 착지 자리에 먼지 고리
      setTimeout(() => { snd("land"); try { if (navigator.vibrate) navigator.vibrate(10); } catch (e) {} }, delay + dur * 0.9);
      an.onfinish = () => { fly.remove(); el.animate([{ filter: "brightness(1.35)" }, { filter: "none" }], { duration: 300 }); if (JJ.capitalJuice && JJ.capitalJuice.land && el.isConnected) JJ.capitalJuice.land(el.getBoundingClientRect()); };
      an.oncancel = () => { fly.remove(); if (shade) shade.remove(); };
    });
  }
  // 손패가 비켜 주기: 새 카드가 없던 때의 자리(얼굴 옆 왼쪽부터 부채꼴)에서 지금 자리로 — 새 카드가 꽂히기 직전에. 겹침은 capital-hero.css 의 .cap-slot 과 같은 셈
  function part(layer, delay) {
    const slots = Array.from(layer.querySelectorAll(".cap-hand .cap-slot")), runs = [];
    const old = slots.map((x, i) => i).filter((i) => !slots[i].querySelector(".is-drawn"));
    if (slots.length < 2 || !old.length) return runs;
    const cw = slots[0].offsetWidth, hmax = parseFloat(getComputedStyle(slots[0].parentElement).getPropertyValue("--hmax")) || cw * 4;
    const step = cw + Math.min(cw * -0.4, (hmax - old.length * cw) / Math.max(1, old.length - 1));
    old.forEach((i, j) => {
      const dx = slots[0].offsetLeft + j * step - slots[i].offsetLeft;
      if (Math.abs(dx) > 1) runs.push(slots[i].animate([{ translate: dx.toFixed(1) + "px 0" }, { translate: "0 0" }], { duration: 380, delay, easing: "cubic-bezier(.3, 0, .2, 1)", fill: "backwards" }));
    });
    return runs;
  }
  // 받은 카드 보여 주기 (사용자 2026-12-24 「덱에서 카드 날라오는건 하스스톤 처럼」):
  // 덱에서 뒷면으로 미끄러져 나와 → 뒤집히며 화면 오른쪽 앞으로 크게 다가옴 → 잠깐 멈춰 읽을 시간 → 휙 줄어들며 손패에 꽂힘.
  // 원래 있던 손패는 모여 있다가 카드가 꽂히기 직전에 옆으로 비켜 자리를 만듦. 화면을 누르면 남은 연출이 빨리 끝남(기다리게 하지 않음).
  function showIn(deck, cards) {
    const d = deck.getBoundingClientRect(), L = S.layer.getBoundingClientRect(), layer = S.layer;
    const end = layer.querySelector(".cap-end"), eR = end ? end.getBoundingClientRect() : null;
    const edge = eR && eR.width ? eR.left - L.width * 0.016 : L.left + L.width * 0.86;   // 턴종료 단추를 덮지 않는 오른쪽 끝
    const DUR = 1500, GAP = 760, HOLD = 0.62, k = cards.length, runs = [];
    const tilt = (node) => { try { const m = new DOMMatrix(getComputedStyle(node).transform); return Math.atan2(m.b, m.a) * 180 / Math.PI; } catch (e) { return 0; } };
    const start = 100;
    runs.push(...part(layer, start + DUR * (HOLD + 0.06)));
    cards.forEach((el, i) => {
      const r = el.getBoundingClientRect(), w = el.offsetWidth, h = el.offsetHeight;
      if (!r.width || !w) return;
      const delay = start + i * GAP, rot = tilt(el.closest(".cap-slot") || el);
      // 크게 보일 때 또렷하도록 처음부터 큰 크기로 그리고 줄여서 씀
      const H = Math.min(L.height * 0.6, L.width * 0.5, 440), W = H * w / h, kH = h / H, k0 = Math.max(0.12, d.width / W);
      const P0 = [d.left + d.width / 2 - W / 2, d.top + d.height / 2 - H / 2];
      const P1 = [r.left + r.width / 2 - W / 2, r.top + r.height / 2 - H / 2];
      const V = [edge - W, L.top + L.height * 0.43 - H / 2];   // 덱 바로 위 판 안쪽 — 가운데 메달을 덜 덮음
      const fly = document.createElement("div"), shade = document.createElement("i"), glow = document.createElement("i");
      fly.className = "cap-dealfly is-show"; shade.className = "cap-dealshade"; glow.className = "cap-dealglow";
      [fly, shade, glow].forEach((x) => Object.assign(x.style, { width: W + "px", height: H + "px" }));
      const face = el.cloneNode(true);
      face.classList.remove("is-drawn"); face.classList.add("cap-dealfly__front"); face.setAttribute("aria-hidden", "true");
      face.style.setProperty("--ch", H + "px"); face.style.setProperty("--cw", W + "px");
      face.insertAdjacentHTML("beforeend", '<i class="cap-dealfly__gloss" aria-hidden="true"><b></b></i>');
      fly.innerHTML = back("cap-dealfly__back");
      fly.appendChild(face);
      layer.append(shade, glow, fly);
      const T = (p, s, ry, rz, rx) => `translate(${p[0].toFixed(1)}px, ${p[1].toFixed(1)}px) perspective(1100px) scale(${s.toFixed(3)}) rotateX(${rx || 0}deg) rotateY(${ry}deg) rotate(${rz.toFixed(1)}deg)`;
      const mix = (a, b, t, up) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - (up || 0)];
      const opt = { duration: DUR, delay, fill: "both" };
      fly.style.transform = "scale(0)";   // 차례가 올 때까지 안 보임. 투명도를 움직이면 앞뒤 면이 납작해져 뒷면이 안 보이므로 쓰지 않음
      const an = fly.animate([
        { transform: T(P0, k0, 180, 0), easing: "ease-out" },
        { transform: T(mix(P0, V, 0.04), k0 * 1.05, 180, 2), offset: 0.05, easing: "cubic-bezier(.35, 0, .6, .6)" },
        { transform: T(mix(P0, V, 0.5, H * 0.05), (k0 + 1) * 0.5, 100, 5, 10), offset: 0.17, easing: "cubic-bezier(.3, .5, .3, 1)" },
        { transform: T(V, 1.03, 0, -1.5), offset: 0.33, easing: "ease-out" },
        { transform: T(V, 1, 0, 0), offset: 0.4, easing: "linear" },
        { transform: T([V[0], V[1] - 3], 1.012, -5, 0), offset: HOLD, easing: "cubic-bezier(.5, 0, .85, .55)" },
        { transform: T(mix(V, P1, 0.55, H * 0.07), (1 + kH) * 0.5, 0, rot + 7, 14), offset: 0.8, easing: "cubic-bezier(.3, .35, .5, 1)" },
        { transform: T([P1[0], P1[1] + 3], kH * 0.95, 0, rot - 1), offset: 0.93, easing: "ease-out" },
        { transform: T(P1, kH, 0, rot) },
      ], { duration: DUR, delay, fill: "forwards" });
      const sh = (p, s, o, off) => ({ transform: `translate(${p[0].toFixed(1)}px, ${(p[1] + off).toFixed(1)}px) scale(${s.toFixed(3)})`, opacity: o });
      const sa = shade.animate([
        sh(P0, k0, 0, 2), { ...sh(V, 1.14, 0.75, H * 0.07), offset: 0.35 }, { ...sh(V, 1.14, 0.75, H * 0.07), offset: HOLD, easing: "ease-in" }, { ...sh(P1, kH, 0.4, 4), offset: 0.93 }, sh(P1, kH, 0, 2),
      ], opt);
      const at = sh(V, 1, 0, 0).transform;
      const ga = glow.animate([{ transform: at + " scale(.6)", opacity: 0 }, { transform: at + " scale(.7)", opacity: 0, offset: 0.24 }, { transform: at + " scale(1.12)", opacity: 1, offset: 0.36 }, { transform: at, opacity: 0.6, offset: HOLD }, { transform: at + " scale(.8)", opacity: 0, offset: HOLD + 0.09 }, { transform: at, opacity: 0 }], opt);
      const la = face.querySelector(".cap-dealfly__gloss b").animate([{ transform: "translateX(-140%) skewX(-18deg)" }, { transform: "translateX(-140%) skewX(-18deg)", offset: 0.32 }, { transform: "translateX(260%) skewX(-18deg)", offset: 0.58 }, { transform: "translateX(260%) skewX(-18deg)" }], opt);
      const da = deck.animate([{ transform: "none" }, { transform: "translateY(-3px) scale(1.06)", offset: 0.35 }, { transform: "none" }], { duration: 240, delay, easing: "ease-out" });
      const ha = el.animate([{ opacity: 0 }, { opacity: 0 }], { duration: delay + DUR, fill: "backwards" });   // 진짜 카드는 꽂힐 때까지 숨김
      runs.push(an, sa, ga, la, da, ha);
      const say = (t, name) => setTimeout(() => { if (an.playState === "running" && an.playbackRate === 1) snd(name); }, delay + DUR * t);
      say(0.04, "whoosh"); say(HOLD + 0.06, "whoosh");
      const clear = () => { fly.remove(); shade.remove(); glow.remove(); };
      an.onfinish = () => {
        clear(); snd("land");
        try { if (navigator.vibrate) navigator.vibrate(12); } catch (e) {}
        if (!el.isConnected) return;
        el.animate([{ filter: "brightness(1.5)" }, { filter: "none" }], { duration: 320 });
        if (JJ.capitalJuice && JJ.capitalJuice.land) JJ.capitalJuice.land(el.getBoundingClientRect());
      };
      an.oncancel = clear;
    });
    const hurry = () => runs.forEach((a) => { if (a.playState !== "finished") a.updatePlaybackRate(4); });
    layer.addEventListener("pointerdown", hurry, { once: true, passive: true });
    setTimeout(() => layer.removeEventListener("pointerdown", hurry), start + (k - 1) * GAP + DUR);
  }
  // 차례 남은 시간 (v6.1) — 마지막 5초는 내 차례일 때 째깍 소리
  // 단계 전환 · 중앙은행 장면 그림(assets/img/capital/lux/) — 장기전에서 미리 받아 둠
  const STAGE_ART=["boom-city","heat-city","stage-boom","stage-heat","bank-hall","vault-open","vault-door","coin"];
  function stopReserve() {
    if(!S?.reserveNode) return;
    cancelAnimationFrame(S.reserveFrame);
    S.reserveNode.remove();
    S.reserveNode=null;
    S.layer?.classList.remove("is-assessing");
    const main=S.layer?.querySelector(".cap-play__main");
    if(main) main.inert=false;
  }
  // The server supplies both balances before collection, separately from airport transfers.
  function showReserve(g) {
    const fx=g.turn?.reserve, left=fx?.until-serverNow();
    if(!(left>0) || g.phase!=="play") return stopReserve();
    if(S.reserveNode?.dataset.until===String(fx.until)) return;
    stopReserve();
    const state=S, layer=S.layer, main=layer.querySelector(".cap-play__main");
    const pane=S.reserveNode=document.createElement("section");
    const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
    const entry=fx.duration===2500, stage=g.economy.stage;
    pane.className="cap-reserve"+(entry?" is-entry":"");
    pane.dataset.until=String(fx.until);
    pane.setAttribute("role","status");
    // 중앙은행 금고(사용자 2026-12-24 「중앙은행에서 돈 뺏기는 것도 개편해」): 금고 문이 열림 → 두 사람 금화가 빨려 들어가며 돈이 줄어듦 → 문이 쾅 닫히고 뺏긴 금액이 찍힘.
    // 길이는 서버가 정한 회수 시간(정기 1.5초 · 진입 2.5초) 안에서 비율로 — 늦게 들어와도 같은 순간부터 이어짐.
    const seats=[0,1].filter(i=>fx.amounts[i]>0), mine=g.me===1 ? 1 : 0;
    const purse=(i)=>`<div class="cap-safe__purse ${i===mine?"is-me":"is-foe"}"><span>${esc(nameOf(g,i))}</span><b><img src="assets/img/capital/lux/coin.webp" alt=""><em data-count="${i}">${fx.before[i]}</em></b><strong>−$${fx.amounts[i]}</strong></div>`;
    pane.innerHTML=`<header><b>MÉMOIRE CENTRAL BANK</b><span>${stages[stage]}${entry?" 진입":""} · ${g.economy.draft?`$${K().RULES.bankOver} 넘는 돈의 ${K().RULES.bankPct[stage]}%`:`중앙은행 ${entry?"특별":"정기"} 회수`}</span></header>
      <section>${seats.includes(1-mine)?purse(1-mine):"<i></i>"}<div class="cap-safe"><img src="assets/img/capital/lux/vault-open.webp" alt="중앙은행 금고"><i></i><img class="cap-safe__door" src="assets/img/capital/lux/vault-door.webp" alt=""></div>${seats.includes(mine)?purse(mine):"<i></i>"}</section>
      ${fx.airport?`<small>공항 이용료 별도 · ${esc(nameOf(g,g.turn.seat))} → ${esc(nameOf(g,1-g.turn.seat))} $1</small>`:""}`;
    layer.classList.add("is-assessing");
    main.inert=true;
    layer.appendChild(pane);
    const D=fx.duration, gone=Math.max(0,D-left), vault=pane.querySelector(".cap-safe"), door=pane.querySelector(".cap-safe__door");
    const run=(el,frames,opt)=>{ const a=el.animate(frames,Object.assign({duration:D,fill:"both"},opt)); a.currentTime=gone; return a; };
    const OPEN="perspective(900px) rotateY(-112deg) rotateZ(0deg)", SHUT="perspective(900px) rotateY(0deg) rotateZ(0deg)";
    if(reduced) door.style.display="none";
    else {
      run(vault,[{transform:"scale(.86)",opacity:0},{transform:"scale(1)",opacity:1,offset:.08,easing:"ease-in-out"},{transform:"scale(1.05)",offset:.66,easing:"ease-in"},{transform:"scale(1)",offset:.72},{transform:"translate(-5px,4px) scale(.985)",offset:.74},{transform:"translate(4px,-3px) scale(1.01)",offset:.77},{transform:"none",offset:.81},{transform:"none",opacity:1}]);
      run(door,[{transform:SHUT},{transform:SHUT,offset:.07,easing:"cubic-bezier(.45,0,.3,1)"},{transform:OPEN,offset:.27},{transform:OPEN,offset:.6,easing:"cubic-bezier(.7,0,.95,.6)"},{transform:SHUT,offset:.72},{transform:SHUT}]);
      run(vault.querySelector("i"),[{opacity:0},{opacity:0,offset:.1},{opacity:1,offset:.27},{opacity:1,offset:.6},{opacity:0,offset:.72},{opacity:0}]);
      const vb=vault.getBoundingClientRect(), pb=pane.getBoundingClientRect(), cx=vb.left+vb.width/2-pb.left, cy=vb.top+vb.height/2-pb.top;
      seats.forEach((i)=>{
        const card=pane.querySelector(`[data-count="${i}"]`).closest(".cap-safe__purse"), src=card.querySelector("img").getBoundingClientRect();
        const sx=src.left+src.width/2-pb.left, sy=src.top+src.height/2-pb.top, n=Math.min(12,4+fx.amounts[i]), z=vb.width*.13;
        for(let j=0;j<n;j++){
          const c=document.createElement("img"), up=vb.height*(.18+.2*((j*7)%5)/4), ex=cx+(((j*5)%7)/6-.5)*vb.width*.26, ey=cy+(((j*3)%5)/4-.2)*vb.height*.2;
          c.src="assets/img/capital/lux/coin.webp"; c.alt=""; c.className="cap-safe__coin"; c.style.width=z+"px";
          pane.appendChild(c);
          const at=(x,y,k,r)=>`translate(${(x-z/2).toFixed(1)}px,${(y-z/2).toFixed(1)}px) rotateY(${r}deg) scale(${k})`;
          run(c,[{transform:at(sx,sy,.7,0),opacity:0},{transform:at(sx+(ex-sx)*.08,sy-up*.45,1.15,120),opacity:1,offset:.14},{transform:at(sx+(ex-sx)*.5,(sy+ey)/2-up,1.1,430),offset:.55},{transform:at(ex,ey,.42,720),opacity:1,offset:.94},{transform:at(ex,ey,.3,720),opacity:0}],{duration:D*.27,delay:D*(.25+.12*j/n),easing:"cubic-bezier(.45,.05,.75,.7)"});
        }
        run(card.querySelector("b"),[{transform:"none"},{transform:"none",offset:.26},...[.32,.38,.44,.5,.56].flatMap((o)=>[{transform:"translateX(-2px) scale(1.04)",offset:o},{transform:"translateX(2px)",offset:o+.03}]),{transform:"none",offset:.64},{transform:"none"}]);
        run(card.querySelector("strong"),[{transform:"scale(2.4) rotate(-10deg)",opacity:0},{transform:"scale(2.4) rotate(-10deg)",opacity:0,offset:.66,easing:"cubic-bezier(.5,0,.9,.6)"},{transform:"scale(.94) rotate(-5deg)",opacity:1,offset:.735},{transform:"scale(1) rotate(-5deg)",opacity:1,offset:.78},{transform:"scale(1) rotate(-5deg)",opacity:1}]);
      });
      if(JJ.capitalFx && gone<D*.6) JJ.capitalFx.burst(pane,"boom",{at:D*.72-gone,x:.5,y:cy/pb.height,n:34,rain:0,life:D-gone});
    }
    const counters=seats.map(i=>({i,node:pane.querySelector(`[data-count="${i}"]`),bank:main.querySelector(`.cap-stat__cash[data-bank="${i}"]`)?.querySelector("b")}));
    let coins=false, finish=false;
    if(left>D*.7) snd("reserveBell");
    function frame(){
      if(S!==state || S.reserveNode!==pane) return;
      const progress=1-(fx.until-serverNow())/D;
      if(progress>=1) { stopReserve(); draw(); return; }
      if(!coins && progress>.28){ coins=true; snd("payOut2"); }
      if(!finish && progress>.71){ finish=true; pane.classList.add("is-shut"); snd("reserveMetal"); snd("land"); }
      const ratio=reduced?1:Math.max(0,Math.min(1,(progress-.32)/.32));
      for(const {i,node,bank} of counters){
        const amount=fx.before[i]-Math.round(fx.amounts[i]*ratio);
        if(node.textContent!==String(amount)) node.textContent=amount;
        if(bank) bank.textContent=progress>.8?g.economy.cash[i]:amount;
      }
      S.reserveFrame=requestAnimationFrame(frame);
    }
    frame();
  }
  function turnClock() {
    clearInterval(S.clockT);
    if(S.reserveNode) return;
    const timer=S.layer?.querySelector("[data-offer-time]");
    if(timer){
      const deadline=G().pending.deadline;
      S.clockT=setInterval(()=>{ timer.textContent=Math.max(0,Math.ceil((deadline-serverNow())/1000))+"초"; },250);
      return;
    }
    const el = S.layer && S.layer.querySelector("[data-turn-dl]");
    if (!el) return;
    const step = () => {
      const cur = S && S.layer && S.layer.querySelector("[data-turn-dl]");
      if (!cur) { clearInterval(S && S.clockT); return; }
      const dl = Number(cur.dataset.turnDl), paused = cur.dataset.turnPaused, total = K().RULES.turnMs || 60000;
      const left = paused !== "" ? Number(paused) : Math.max(0, dl - serverNow());
      const sec = Math.ceil(left / 1000);
      const k = Math.min(1, left / total);
      const em = cur.querySelector("[data-turn-sec]");
      if (em.textContent !== String(sec)) {
        em.textContent = String(sec);
        // 마지막 10초: 숫자가 한 번씩 「톡」 튀고 시계가 살짝 떨림(초가 바뀔 때만)
        if (paused === "" && sec <= 10 && sec > 0 && !matchMedia("(prefers-reduced-motion: reduce)").matches) cur.animate([{ transform: "scale(1.16) rotate(-4deg)" }, { transform: "scale(.96) rotate(3deg)", offset: .35 }, { transform: "none" }], { duration: 380, easing: "ease-out" });
      }
      cur.querySelector("b").style.transform = `scaleX(${k})`;
      const arc = cur.querySelector("[data-arc]"), hand = cur.querySelector("[data-hand]");
      if (arc) arc.style.strokeDashoffset = String(100 - k * 100);
      if (hand) hand.style.transform = `rotate(${(1 - k) * 360}deg)`;
      cur.classList.toggle("is-low", paused === "" && sec <= 10);
      const fz = S.layer.querySelector("[data-fuse]");
      if (fz) {
        const f = Math.min(1, left / FUSE_MS);
        fz.style.setProperty("--fuse", f.toFixed(4));
        fz.classList.toggle("is-lit", f < 1 && left > 0);
        fz.classList.toggle("is-paused", paused !== "");
      }
      if (paused === "" && cur.dataset.mine === "1" && sec <= 5 && sec > 0 && S.lastTick !== sec) { S.lastTick = sec; if (JJ.capitalSound) JJ.capitalSound.play("tick"); }
    };
    step();
    S.clockT = setInterval(step, 100);
  }
  // 방어 창 남은 시간 (서버 시계 기준 · 화면만 움직임)
  function tickTimer() {
    cancelAnimationFrame(S.raf);
    const el = S.layer && S.layer.querySelector(".cap-def[data-deadline]");
    if (!el) return;
    const dl = Number(el.dataset.deadline), op0 = Number(el.dataset.opened), bar = el.querySelector(".cap-timer i"), sec = el.querySelector("[data-sec]"), ring = el.querySelector("[data-ring]");
    const preparing = el.dataset.state === "preparing";
    const step = () => {
      if (preparing) { bar.style.transform = "scaleX(1)"; sec.textContent = String(K().RULES.defenseMs / 1000); return; }   // 아직 시작 전: 처음 시간 그대로
      const left = Math.max(0, dl - serverNow());
      const k = Math.min(1, left / Math.max(1, dl - op0));
      bar.style.transform = `scaleX(${k})`;
      if (ring) { ring.style.strokeDashoffset = String(100 - k * 100); ring.classList.toggle("is-low", left <= 2000); }
      sec.textContent = String(Math.ceil(left / 1000));
      if (left > 0) S.raf = requestAnimationFrame(step);
    };
    step();
  }

  /* ---------- 불러오기 주기 ---------- */
  async function refresh() {
    if (!S || S.loading) return;
    S.loading = true;
    try { apply(await net().call("state")); if (S) S.err = ""; } catch (e) {
      if (S) { S.err = e.message; schedule(); }
    } finally { if (S) S.loading = false; }
  }
  function schedule() {
    if (!S) return;
    clearTimeout(S.timer);
    if (net().live && net().live()) { if (S.err && !S.rv) S.timer = setTimeout(refresh, 3000); return; }   // 실시간 구독 중: 폴링 없음(마감은 서버 타이머) · 연결 실패만 다시 시도
    const g = G();
    let wait = document.hidden ? POLL.hidden : g && S.rv.room.status === "active" ? POLL.play : POLL.idle;
    const p = g && g.pending;
    if (p && p.kind === "defense") wait = Math.min(wait, Math.max(120, p.window.deadline - serverNow() + 150)); // 마감 직후 바로 결과
    if (p && ["auction","draft","opening"].includes(p.kind)) wait = Math.min(wait, Math.max(120, p.deadline - serverNow() + 150));
    S.timer = setTimeout(refresh, wait);
  }

  /* ---------- 입력 ---------- */
  function onClick(e) {
    if(e.target.closest("[data-landscape]")) { landscape(); return; }
    if (e.target.closest("[data-hint]")) { aimCancel(true); showHint(); return; }
    if(e.target.closest("[data-peek]")) { S.peek=!S.peek; snd("pick"); draw(); return; }
    const offer=e.target.closest("[data-offer], [data-keep]");
    if(offer){
      const g=G(), p=g?.pending;
      if(S.busy || !p?.cards || p.by!==g.me) return;
      const need=p.kind==="opening"?1:2;
      if(offer.hasAttribute("data-keep")){
        if(S.keep.length===need) { draftOut(S.keep, p.kind); send({t:"choose",cards:S.keep.slice()},offer); }
        return;
      }
      const id=Number(offer.dataset.offer);
      if(!p.cards.includes(id)) return;
      // 한 번 더 누르면 풀림 · 다 골랐는데 다른 카드를 누르면 도리도리(사용자 2026-12-24 「한번 더 누르면 선택 해제 · 선택하는 느낌이 확실히」)
      const calm=matchMedia("(prefers-reduced-motion: reduce)").matches, off=S.keep.includes(id);
      if(off) S.keep=S.keep.filter(i=>i!==id);
      else if(need===1) { S.keep=[id]; pickBurst(offer); }
      else if(S.keep.length<need) { S.keep.push(id); pickBurst(offer); }
      else { snd("nope"); if(!calm) offer.animate([0,-7,6,-4,3,0].map(x=>({translate:x+"px 0"})),{duration:260}); return; }
      try { if (navigator.vibrate) navigator.vibrate(off?8:[16,30,12]); } catch (x) {}
      snd(off?"unkeep":"keep"); draw();
      const el=S.layer.querySelector(`[data-offer="${id}"]`);
      if(off && el && !calm) el.animate([{translate:"0 -3dvh",scale:"1.06",filter:"brightness(1.15)"},{translate:"0 5px",scale:".965",filter:"brightness(.8)",offset:.55},{translate:"0 0",scale:"1",filter:"none"}],{duration:300,easing:"ease-out"});
      return;
    }
    // 톱니 메뉴: 톱니로 열고 닫음 · 메뉴 밖을 누르면 닫힘(그 누르기는 그대로 처리)
    if (S && e.target.closest("[data-menu]")) { S.menu = !S.menu; snd("pick"); draw(); return; }
    if (S && S.menu && !e.target.closest(".cap-menu__panel")) { S.menu = false; draw(); }
    if (S && S.aim && G() && !e.target.closest("[data-dlg]")) {
      // 대상 고르기 중: 판의 부동산 누르기 = 고름 · 손패 = 그만두고 그 카드 · 빈 판은 그대로
      if (e.target.closest("[data-aim-cancel]")) { aimCancel(); return; }
      const f = e.target.closest(".cap-field [data-card]");
      if (f) { aimTap(Number(f.dataset.card), f.closest(".cap-mine") ? "mine" : "opp"); return; }
      if (e.target.closest("[data-hand], [data-end], [data-demo-as], [data-demo-reset]")) aimCancel(true);
      else if (!e.target.closest(".cap-stat, .cap-bank, [data-hist], [data-hist-all], [data-music], [data-sound], [data-lowgfx], [data-resign], [data-close-play]")) return;
    }
    // 기록함(작은 카드 · ⋯ 어디든) → 큰 카드 보기
    const hb = S && e.target.closest(".cap-histbox");
    const recent = S && e.target.closest("[data-hist], [data-gal]");
    if (recent && G()) {
      const list = histItems(G(), 8);
      return viewCards(list, list.findIndex((x) => x.seq === Number(recent.dataset.hist || recent.dataset.gal)));
    }
    if (hb && G()) return openHistory(null);
    if (S && e.target.closest("[data-hist-all]") && G()) {
      // 전체 공개 기록(서버가 준 공개 기록만 — 상대 손패 · 덱은 원래 없음)
      const g = G(), rows = g.log.slice().reverse().map((x) => describe(x, g)).filter(Boolean).slice(0, 60).map((x, i) => [String(i + 1), x]);
      return openSheet("경기 기록", [], "", null, rows.length ? rows : [["기록", "아직 없어요"]]);
    }
    // 크게 보기 안에서는 카드 밖(빈 곳)을 누르면 닫힘
    if (S && e.target.matches(".cap-dlg--hist, .cap-gal, .cap-gal__row")) { closeSheet(); return; }
    // 카드 고르기: 빈 곳(카드 · 선택 밖)을 누르면 닫힘
    if (S && e.target.matches("[data-pick-bg], .cap-pick__side, .cap-pick__toks, .cap-dlg--pick, .cap-dlg--vault")) { closeSheet(); return; }
    const t = e.target.closest("button, [data-card]");
    if (!t || !S) return;
    if (S.noClick && Date.now() - S.noClick < 400) return;   // 끌어서 놓은 직후의 클릭은 무시
    const g = G();
    if (t.matches("[data-demo-as]")) { closeSheet(); net().emu.setAs(Number(t.dataset.demoAs)); S.lastSeq = -1; S.rv = null; S.seen = null; refresh(); return; }
    if (t.matches("[data-demo-reset]")) { closeSheet(); net().demo.on(demoDoc, true); S.lastSeq = -1; S.rv = null; S.seen = null; refresh(); return; }
    if (S.solo && t.matches("[data-again-play]")) { soloStart(); return; }
    if (t.matches("[data-again-play]")) { landscape(); closeSheet(); S.open = false; S.autoOpen = false; draw(); const b = S.root.querySelector("[data-again]"); if (b) again(b); return; }   // 승패 화면 「한 판 더」 = 로비의 「다시 한 판」
    if (t.matches("[data-close-play]")) { releaseScreen(); closeSheet(); S.open = false; S.autoOpen = false; S.menu = false; draw(); return; }
    if (t.matches("[data-dlg-close]")) { closeSheet(); return; }
    if (t.matches(".cap-grp__x")) { S.razeFor = null; snd("pick"); return razeAsk(t.dataset.razeOne); }
    if (t.matches("[data-raze-no]")) { snd("nope"); return closeSheet(); }
    if (t.matches("[data-raze-yes]")) {
      if (Date.now() - S.razeAt < 350) return;   // 도시를 두 번 톡톡 누른 것이 확인으로 이어지지 않게
      S.aim = null; closeSheet();
      return send({ t: "raze", group: t.dataset.razeYes });
    }
    if (t.matches("[data-pick-cancel]")) { cancelPick(t); return; }
    if (t.matches("[data-takeback]")) return op("hello", {}, t);
    if (t.matches("[data-music]")) { openTunes(); return; }
    if (t.matches("[data-lowgfx]")) { if (JJ.capitalCalm) JJ.capitalCalm.set(!JJ.capitalCalm.low()); snd("pick"); draw(); return; }
    if (t.matches("[data-sound]")) { if (JJ.capitalSound) JJ.capitalSound.toggle(); draw(); return; }
    if (t.matches("[data-resign]")) {
      if (S.resignArm && Date.now() - S.resignArm < 3000) { S.resignArm = 0; S.menu = false; send({ t: "resign" }, t); }
      else { S.resignArm = Date.now(); JJ.toast("한 번 더 누르면 기권해요."); draw(); setTimeout(() => S && draw(), 3100); }
      return;
    }
    if (t.matches("[data-pick]")) return send({ t: "pick", slot: Number(t.dataset.pick) }, t);
    if (t.matches("[data-respond]")) {
      const p = g.pending;
      return op("cmd", { cmd: { t: "respond", answer: t.dataset.respond, card: t.dataset.card != null ? Number(t.dataset.card) : undefined, win: p.win } }, t);
    }
    if (t.matches("[data-bid-step]")) { S.bid = Math.max(0, (S.bid || 0) + Number(t.dataset.bidStep)); snd("pick"); draw(); return; }
    if (t.matches("[data-bid-set]")) { S.bid = Number(t.dataset.bidSet); snd("pick"); draw(); return; }
    if (t.matches("[data-bid-send]")) { const p = g.pending; if (!p || p.kind !== "auction") return; snd("release"); return op("cmd", { cmd: { t: "bid", amount: Number(t.dataset.bidSend), id: p.id } }, t); }
    if (t.matches("[data-guard]")) {
      const id = Number(t.dataset.guard), seat = g.guard && g.guard[g.me] && g.guard[g.me].includes(id) ? g.me : 1 - g.me;
      return openSheet("보험", [], "", id, [["주인", seat === g.me ? "나" : nameOf(g, seat)], ["막는 것", g.deckSize === 110 ? "강탈 · 맞교환 · 매수 · 철거 한 번" : "임대료 포함 첫 공격 1회"], ["만료", g.deckSize === 110 ? "방어 직후" : "방어 직후 또는 다음 내 턴 시작"]]);
    }
    if (t.matches("[data-pay-open]")) return openPay();
    if (t.matches("[data-pay-send]")) { const ids = Array.from(S.paySel || []); S.paySel = null; closeSheet(); return send({ t: "pay", cards: ids }, t); }
    if (t.matches("[data-dbl]")) { S.dbl = Number(t.dataset.dbl); snd("pick"); const a = S.pickArgs; S.zoomColor = a[5]; openSheet(a[0], a[1], a[2], a[3], a[4]); return; }
    if (t.matches("[data-opt]")) {
      const it = S.sheet && S.sheet[Number(t.dataset.opt)];
      if (it && it[1] && it[1].t === "aim") { S.sheet = null; closeSheet(); aimStart(it[1]); return; }
      if (it && it[1] && it[1].t === "raze") return razeStart(it[1].card);
      if (it && it[1]) send(it[1]);   // 먼저 보내야(busy) 창을 닫을 때 놓은 카드가 손패로 되돌아 보이지 않음
      const pk = t.closest(".cap-pick");
      if (pk && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
        // 고른 선택 = 빛이 터짐 · 카드가 그쪽으로 빨려 들어감, 나머지는 가라앉음 — 끝나면 닫힘
        // 은행에 = 금화가 터지고 카드는 내 돈 판으로 날아감(v6.2.2), 다른 선택 = 그 선택 쪽으로
        const cash = it && it[1] && it[1].as === "bank" && S.layer.querySelector(".cap-stat--me .cap-stat__cash");
        moveTo(pk, pk.querySelector(".cap-pick__card"), cash && cash.getClientRects().length ? cash : t);
        t.classList.add("is-chosen"); pk.classList.remove("is-fly"); pk.classList.add("is-go");
        if (cash) pk.classList.add("is-bank");
        snd("release");
        S.sheet = null;
        setTimeout(closeSheet, 340);
        return;
      }
      closeSheet();
      return;
    }
    if (t.matches(".cap-bank[data-bank]")) {
      return openVault(Number(t.dataset.bank));
    }
    if (t.matches("[data-discard-cancel]")) { S.discard = null; draw(); return; }
    if (t.matches("[data-end]")) {
      if (S.queue && S.queue.some((c) => c.t === "end")) return;   // 이미 줄 선 턴종료
      if (S.busy) snd("pick");
      const extra = g.hand.length - K().modeOf(g).handLimit;
      if (extra > 0 && !S.discard) { S.discard = new Set(); JJ.toast(`손패가 ${K().modeOf(g).handLimit}장을 넘어요. 버릴 ${extra}장을 골라 주세요.`); draw(); return; }
      if (S.discard) {
        if (S.discard.size !== extra) { JJ.toast(`${extra}장을 골라 주세요.`); return; }
        const ds = Array.from(S.discard); S.discard = null;
        return endGo(g, { t: "end", discard: ds });
      }
      return endGo(g, { t: "end" });
    }
    const id = t.dataset.card != null ? Number(t.dataset.card) : null;
    if (id == null || !g || g.phase !== "play") return;
    const myTurn = g.turn && g.turn.seat === g.me && !g.pending;
    if (t.dataset.hand) {
      if (S.discard) { S.discard.has(id) ? S.discard.delete(id) : S.discard.add(id); draw(); return; }
      if (!myTurn || g.turn.left <= 0) return openSheet(cname(id), [], "", id);
      return handSheet(id);
    }
    if (t.closest(".cap-field")) {
      for (const seat of [g.me, 1 - g.me]) {
        const gr = g.field[seat].find((x) => x.cards.includes(id));
        if (gr) return viewCards(gr.cards.map((card) => ({ card, color: gr.color })), gr.cards.indexOf(id), seat === g.me, gr.id);
      }
    }
  }
  /* ---------- 대상 고르기 = 판에서 직접 누르기 (사용자 2026-12-20 「선택지가 우루루 · 내 부동산이랑 상대 부동산을 클릭해서 바꾸는 형식 · 전환도」) ----------
   * 맞교환: 내 미완성 세트 한 장 + 상대 미완성 세트 한 장, 강탈: 상대 미완성 세트 한 장. 고를 수 있는 메달만 밝게 숨 쉬고 나머지는 흐림.
   * 다 고르면 바로 보냄(판정 · 방어 10초는 서버 그대로) — 받아들여지면 두 카드가 판을 건너 서로 자리를 바꿈(flipPlay → travel).
   * 판 가운데 띠: 고른 카드 그림 · 취소. 손패의 다른 카드 · 턴종료를 누르면 그만둠. */
  function aimOk(g, id, mine) {
    const gr = g.field[mine ? g.me : 1 - g.me].find((x) => x.cards.includes(id));
    return !!gr && !gr.complete;   // 완성 세트는 어느 단계에서도 못 고름(사용자 2026-12-23)
  }
  function aimStart(cmd, pre) {
    S.aim = Object.assign({ id: cmd.card, act: cmd.act, give: null, take: null }, pre || {});
    snd("pick");
    if (aimReady()) return aimFire();
    draw();
  }
  const aimReady = () => S.aim && S.aim.take != null && (S.aim.act !== "swap" || S.aim.give != null);
  function aimCancel(quiet) {
    if (!S.aim) return;
    S.aim = null;
    if (!quiet) snd("nope");
    draw();
  }
  function aimTap(id, side) {
    const a = S.aim, g = G(), mine = side === "mine";
    if (a.act === "raze") {
      const gr = mine && g.field[g.me].find((x) => x.cards.includes(id));
      if (!gr || gr.complete) { snd("nope"); JJ.toast(mine ? "완성 세트는 파괴할 수 없어요." : "내 도시를 골라 주세요."); return; }
      snd("pick"); razeAsk(gr.id); return;
    }
    if ((mine && a.act !== "swap") || !aimOk(g, id, mine)) { snd("nope"); JJ.toast(mine && a.act !== "swap" ? "상대 부동산을 골라 주세요." : "완성된 세트의 카드는 고를 수 없어요."); return; }
    if (mine) a.give = a.give === id ? null : id; else a.take = a.take === id ? null : id;
    snd("pick");
    try { if (navigator.vibrate) navigator.vibrate(10); } catch (e) {}
    if (aimReady()) return aimFire();
    draw();
  }
  function aimFire() {
    const a = S.aim;
    S.aim = null;
    const cmd = { t: "play", card: a.id, as: "action", take: a.take };
    if (a.act === "swap") cmd.give = a.give;
    snd("release");
    send(cmd);
    draw();
  }
  function aimMarks() {
    const a = S.aim;
    if (!a) return;
    const g = G();
    S.layer.querySelectorAll(".cap-field .cap-tok").forEach((tk) => {
      const f = tk.querySelector("[data-card]");
      if (!f) return;
      const id = Number(f.dataset.card), mine = !!tk.closest(".cap-mine");
      const ok = (a.act === "raze" ? mine : !mine || a.act === "swap") && aimOk(g, id, mine);
      tk.classList.add(ok ? "is-aim-ok" : "is-aim-off");
      if (id === a.give || id === a.take) tk.classList.add("is-aim-sel");
    });
    const h = S.layer.querySelector(`.cap-hand [data-card="${a.id}"]`);
    if (h) h.classList.add("is-aiming");
  }
  function aimHtml(g) {
    const a = S.aim, sw = a.act === "swap";
    if (a.act === "raze") return `<div class="cap-aim is-raze" role="status" aria-live="polite"><b class="cap-aim__t">파괴할 도시를 누르세요</b>
      <button class="cap-aim__x" type="button" data-aim-cancel aria-label="취소"><b>×</b></button></div>`;
    const art = (id) => {
      const gr = g.field[0].concat(g.field[1]).find((x) => x.cards.includes(id));
      const p = card(id).kind === "prop" && CC() ? CC().of(K(), id) : null;
      return p ? p.img : gr && CC() && CC().cover ? CC().cover(gr.color) : "";
    };
    const slot = (id, lab, cls) => `<span class="cap-aim__slot ${cls}${id != null ? " is-set" : ""}">${id != null ? `<img src="${esc(art(id))}" alt="${esc(cname(id))}" draggable="false">` : `<em>${lab}</em>`}</span>`;
    return `<div class="cap-aim" role="status" aria-live="polite" aria-label="${sw ? "맞교환: 내 부동산 하나와 상대 부동산 하나를 눌러요" : "강탈: 가져올 상대 부동산을 눌러요"}">
      <b class="cap-aim__t">${sw ? "맞교환" : "강탈"}</b>
      ${sw ? slot(a.give, "내 것", "is-give") + `<i class="cap-aim__arrow" aria-hidden="true">${IC.swap}</i>` : ""}${slot(a.take, sw ? "상대 것" : "고르기", "is-take")}
      <button class="cap-aim__x" type="button" data-aim-cancel aria-label="취소"><b>×</b></button></div>`;
  }

  /* ---------- 도시 파괴 (장기전 7칸, 사용자 2026-12-22 「행동 소비해서 파괴 · 쉽게 알 수 있게 · 재확인」) ----------
   * 들어가는 길 셋: 판이 다 차면 내 도시 오른쪽 위 작은 × · 놓을 곳 없는 카드의 「파괴 후 놓기」 · 내 도시를 크게 본 화면.
   * 어디서 시작해도 razeAsk 창에서 없어질 카드를 보고 한 번 더 눌러야 실행. S.razeFor = 파괴한 뒤 이어서 놓을 손패 카드. */
  function canRaze(g) {
    return g.mode === "long" && g.phase === "play" && g.turn && g.turn.seat === g.me && !g.pending && g.turn.left > 0 && !(g.economy && g.economy.remaining != null) && g.field[g.me].some((x) => !x.complete);
  }
  function razeStart(id) {
    S.razeFor = id == null ? null : id;
    S.aim = { act: "raze", id: null };
    closeSheet(); snd("pick"); draw();
  }
  function razeAsk(gid) {
    const g = G(), gr = g && canRaze(g) && g.field[g.me].find((x) => x.id === gid), d = S.layer.querySelector("[data-dlg]");
    if (!gr || !d) return closeSheet();
    S.sheet = []; S.razeAt = Date.now();
    d.className = "cap-dlg cap-dlg--pick";
    d.innerHTML = `<div class="cap-ask cap-ask--raze" role="alertdialog" aria-label="${esc(colorName(gr.color))} 파괴 확인">
      <p class="cap-ask__t">${esc(eul(colorName(gr.color)))} 정말 파괴할까요?</p>
      <div class="cap-ask__cards" style="--n:${gr.cards.length}">${gr.cards.map((x) => face(x, { tag: "span", color: gr.color })).join("")}</div>
      <p class="cap-ask__s">${gr.cards.length}장이 버려져요 · 행동 1번</p>
      <div class="cap-ask__row"><button class="cap-ask__no" type="button" data-raze-no>취소</button><button class="cap-ask__yes" type="button" data-raze-yes="${esc(gid)}">파괴하기</button></div></div>`;
    if (!d.open) d.showModal();
  }
  const colorsOf = (c, g) => c.kind === "prop" ? [c.color] : c.colors === "*" ? K().modeOf(g).colors : c.colors.split("");
  function endGo(g, cmd) {
    S.endSent = { id: g.id, n: g.turn.n, at: Date.now() };
    if (JJ.capitalJuice) JJ.capitalJuice.endTurn(g);
    const r = send(cmd);
    draw();
    return r;
  }
  // 손패 카드 누르기 = 쓸 수 있는 선택 창
  function handSheet(id) {
    const g = G(), full = (card(id).kind === "prop" || card(id).kind === "wild") && !K().placeable(g, g.me, card(id));
    const list = choices(id);
    if (full && canRaze(g) && !K().slotFree(g, g.me) && colorsOf(card(id), g).some((k) => !K().doneCity(g, g.me, k))) list.push(["도시 파괴하고 놓기", { t: "raze", card: id }]);
    openSheet(`${cname(id)} · $${card(id).value}`, list, `${g.turn.left}장 더 쓸 수 있어요`, id);
  }

  /* ---------- 내 부동산 자리 = 내가 정함 (사용자 2026-12-20 「부동산 위치도 내가 정할 수 있게 · 인터렉티브하게」) ----------
   * 묶음 순서는 이 기기에만(localStorage jj.capital.ord = { key: 판 id, ord: [묶음 id…] }) — 판정 · 상대 화면과 무관.
   * 새 묶음은 손패에서 놓은 자리(S.dropAt)에 끼워 넣고, 그 밖의 새 묶음은 맨 뒤. 묶음을 끌어 옮기면 순서만 바뀜. */
  function myOrder(g) {
    const gs = g.field[g.me], key = String(g.id || "");
    if (!S.ord || S.ordKey !== key) {
      S.ordKey = key; S.ord = [];
      try { const o = JSON.parse(localStorage.getItem("jj.capital.ord") || "null"); if (o && o.key === key && Array.isArray(o.ord)) S.ord = o.ord; } catch (e) {}
    }
    const ids = gs.map((x) => x.id), ord = S.ord.filter((id) => ids.includes(id));
    gs.forEach((gr) => {
      if (ord.includes(gr.id)) return;
      const at = S.dropAt && gr.cards.includes(S.dropAt.card) && Date.now() - S.dropAt.t < 15000 ? S.dropAt.idx : null;
      if (at != null) ord.splice(Math.max(0, Math.min(at, ord.length)), 0, gr.id); else ord.push(gr.id);
    });
    if (ord.join() !== S.ord.join()) saveOrd(ord);
    return ord.map((id) => gs.find((x) => x.id === id));
  }
  function saveOrd(ord) {
    S.ord = ord;
    try { localStorage.setItem("jj.capital.ord", JSON.stringify({ key: S.ordKey, ord })); } catch (e) {}
  }
  // 손가락 자리 → 내 묶음 사이 몇 번째(skip = 끌고 있는 묶음은 빼고 셈). 두 줄이어도 가장 가까운 묶음의 왼쪽/오른쪽
  function insIndex(x, y, skip) {
    const els = Array.from(S.layer.querySelectorAll(".cap-mine .cap-grp[data-grp]")).filter((el) => el !== skip);
    if (!els.length) return { idx: 0, bar: null };
    let best = null;
    els.forEach((el, i) => {
      const r = el.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      const d = Math.hypot((x - cx) / Math.max(1, r.width), (y - cy) / Math.max(1, r.height) * 0.6);
      if (!best || d < best.d) best = { d, i, r, after: x > cx };
    });
    const r = best.r;
    return { idx: best.i + (best.after ? 1 : 0), bar: { x: best.after ? r.right + 3 : r.left - 3, top: r.top, h: r.height } };
  }
  function insBar(b) {
    let el = S.layer.querySelector(".cap-insbar");
    if (!b) { if (el) el.remove(); return; }
    if (!el) { el = document.createElement("i"); el.className = "cap-insbar"; el.setAttribute("aria-hidden", "true"); S.layer.appendChild(el); }
    Object.assign(el.style, { left: b.x + "px", top: b.top + "px", height: b.h + "px" });
  }
  // 손에서 놓을 때 새 묶음이 생기는지(그 색의 미완성 묶음이 없음) — 그러면 놓은 자리에 끼움
  function newGroupColor(id, cmd) {
    if (!cmd || cmd.as !== "prop" || cmd.group) return null;
    const c = card(id), col = cmd.color || c.color, g = G();
    return g.field[g.me].some((x) => x.color === col && !x.complete) ? null : col;
  }
  // 여러 쓰임 중 하나를 알아서(클릭 없이 바로 — 사용자 「판 위로 올리면 바로 · 굳이 또 클릭 안 해도」)
  //  와일드 = 내 미완성 묶음 중 장수가 많은 색(없으면 카드 위쪽 색) · 임대료 = 가장 큰 금액(2배 없이). 그 밖은 그대로(고르는 창)
  function autoPick(id, list) {
    const c = card(id), g = G(), plays = list.filter((it) => it[1].as !== "bank");
    if (plays.length <= 1) return plays.length ? plays : list;
    if (c.kind === "wild" && plays.every((it) => it[1].as === "prop")) {
      const order = c.colors === "*" ? K().modeOf(G() || {}).colors : c.colors.split("");
      const score = (k) => { const gs = g.field[g.me].filter((x) => x.color === k); const open = gs.filter((x) => !x.complete); return open.length ? 10 + Math.max.apply(null, open.map((x) => x.cards.length)) : gs.length ? 1 : 0; };
      const best = plays.slice().sort((a, b) => score(b[1].color) - score(a[1].color) || order.indexOf(a[1].color) - order.indexOf(b[1].color))[0];
      if (c.colors === "*" && score(best[1].color) === 0) return plays;   // 만능 와일드는 놓을 색이 없으면 고르기
      return [best];
    }
    if (c.kind === "rent") {
      const one = plays.filter((it) => !(it[1].doubles || []).length);
      const amt = (it) => Math.max.apply(null, g.field[g.me].filter((x) => x.color === it[1].color).map((x) => x.rent));
      if (one.length) return [one.slice().sort((a, b) => amt(b) - amt(a))[0]];
    }
    return plays;
  }

  /* ---------- 판 위 내 부동산 끌기: 묶음 = 자리 옮기기 · 와일드 메달 = 다른 묶음 위로(색 바꾸기) ----------
   * 묶음은 아무 때나(이 기기 순서만), 와일드는 내 차례 · 공격 없을 때만(서버 명령 arrange, 장 수에 세지 않음). 끄는 동안 판은 다시 그리지 않음. */
  function fieldStart(e) {
    const gr = e.target.closest(".cap-mine .cap-grp[data-grp]");
    if (!gr || e.button > 0 || S.aim || S.drag) return false;
    const d = S.layer.querySelector("[data-dlg]");
    if (d && d.open) return false;
    const g = G(), tk = e.target.closest(".cap-tok.is-wild");
    const wildOk = tk && g && g.phase === "play" && g.turn && g.turn.seat === g.me && !g.pending;
    S.fdrag = { gid: gr.dataset.grp, gr, tok: wildOk ? tk : null, x0: e.clientX, y0: e.clientY, pid: e.pointerId, on: false };
    return true;
  }
  function fieldMove(e) {
    const f = S.fdrag;
    if (!f || e.pointerId !== f.pid) return;
    const dx = e.clientX - f.x0, dy = e.clientY - f.y0;
    if (!f.on) {
      if (Math.hypot(dx, dy) < 8) return;
      f.on = true;
      f.el = f.tok || f.gr;
      f.el.classList.add("is-lift");
      S.layer.classList.add("is-fdrag");
      try { f.el.setPointerCapture(f.pid); } catch (err) {}
      snd("pick");
      try { if (navigator.vibrate) navigator.vibrate(8); } catch (err) {}
    }
    e.preventDefault();
    f.el.style.translate = `${dx}px ${dy}px`;
    if (f.tok) {
      const z = zoneAt(e.clientX, e.clientY), c = card(Number(f.tok.querySelector("[data-card]").dataset.card));
      const ks = c.colors === "*" ? K().modeOf(G() || {}).colors : c.colors.split("");
      const ok = z && z.kind === "mine" && z.gid && z.gid !== f.gid && ks.includes(z.color) ? z : null;
      const hov = ok ? z.el : null;
      if (hov !== f.hov) { if (f.hov) f.hov.classList.remove("is-drop-hover"); if (hov) hov.classList.add("is-drop-hover"); f.hov = hov; f.to = ok; }
    } else {
      const ins = insIndex(e.clientX, e.clientY, f.gr);
      f.idx = ins.idx; insBar(ins.bar);
    }
  }
  function fieldEnd(e) {
    const f = S.fdrag;
    if (!f || e.pointerId !== f.pid) return;
    S.fdrag = null;
    if (!f.on) return;
    S.noClick = Date.now();
    S.layer.classList.remove("is-fdrag");
    insBar(null);
    if (f.hov) f.hov.classList.remove("is-drop-hover");
    const cancel = e.type === "pointercancel";
    if (f.tok) {
      const id = Number(f.tok.querySelector("[data-card]").dataset.card);
      if (!cancel && f.to) {
        f.el.classList.remove("is-lift"); f.el.style.translate = "";
        snd("release");
        send({ t: "arrange", card: id, color: f.to.color, group: f.to.gid });
        return draw();
      }
      return snapBack(f.el);
    }
    if (cancel || f.idx == null) return snapBack(f.el);
    const ord = S.ord.filter((x) => x !== f.gid);
    ord.splice(Math.min(f.idx, ord.length), 0, f.gid);
    saveOrd(ord);
    snd("place");
    // 놓은 자리에서 새 자리로 미끄러짐(flipFirst 가 들린 자리를 재고 그림)
    f.el.classList.remove("is-lift");
    draw();
  }
  function snapBack(el) {
    const t = el.style.translate;
    el.classList.remove("is-lift");
    el.style.translate = "";
    if (t && el.animate && !matchMedia("(prefers-reduced-motion: reduce)").matches) el.animate([{ translate: t }, { translate: "0 0" }], { duration: 240, easing: "cubic-bezier(0.25, 1, 0.5, 1)" });
    snd("nope");
    if (S.redraw) { S.redraw = 0; draw(); }
  }

  /* ---------- 끌어서 놓기 (사용자 요청 2026-12-19 v6.1 「드래그앤 드롭 형식으로」) ----------
   * 손패 카드를 끌어 놓는 곳으로 할 일을 정함 — 판정은 그대로 서버(보내는 명령은 누르기와 같은 choices 중 하나).
   *  내 은행 → 은행에 넣기 · 내 필드(묶음) → 부동산 · 와일드 · 임대료 · 건물 · 2장 뽑기 · 상대 쪽(카드 · 묶음) → 청구 · 강탈 · 맞교환 · 인수 · 가운데 → 2장 뽑기
   *  맞는 것이 하나면 바로 보내고, 여럿이면 그것만 고르는 창, 없으면 제자리로(소리 「nope」).
   * 휴대폰: 카드를 위로 끌면 시작(옆으로 밀면 손패 넘기기), PC: 어느 방향이든. 누르기(탭)는 예전처럼 고르는 창. */
  const snd = (n) => { if (JJ.capitalSound) JJ.capitalSound.play(n); };
  // 단추 키캡 눌림 (사용자 2026-12-21 「버튼 누를 때 누른다는 느낌 · 키캡처럼 타격감」): 게임 화면 · 대기 화면의 단추를 누르는 순간
  // 아래로 살짝 쑥 들어가고(55ms), 손을 떼면 톡 튀어 올라 제자리로(200ms) + 휴대폰 짧은 진동.
  // CSS 를 건드리지 않고 translate · scale 만 덧씌워서 단추의 위치 · 크기 · 색 · 기존 눌림 효과는 그대로. 카드 · 동전 모양 고르기 토큰은 제외.
  const KEYCAP = ":is(.cap-play, .cap-lobbybox, .cap-dlg) button:not(:disabled):not(.cap-card):not(.cap-pick__tok):not(.cap-duel__btn):not([data-offer]):not([data-hand])";
  function keyDown(e) {
    if (e.button > 0) return;
    if (e.target.closest && e.target.closest(".cap-hand .cap-card")) snd("grab");   // 손패 카드 집는 소리(손맛 v6.7.4)
    const el = e.target.closest && e.target.closest(KEYCAP);
    if (!el || !el.animate) return;
    if (el.matches(".cap-end")) snd("clunk");   // 턴 종료 명판: 묵직한 철컥
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const down = el.animate([{ translate: "0 0", scale: "1" }, { translate: "0 2.5px", scale: "0.955" }], { duration: 55, easing: "ease-out", fill: "forwards" });
    try { if (navigator.vibrate) navigator.vibrate(7); } catch (x) {}
    const up = () => {
      ["pointerup", "pointercancel", "pointerleave"].forEach((t) => el.removeEventListener(t, up));
      down.cancel();
      el.animate([{ translate: "0 2.5px", scale: "0.955" }, { translate: "0 -1.5px", scale: "1.02", offset: 0.5 }, { translate: "0 0", scale: "1" }], { duration: 200, easing: "cubic-bezier(.3, .7, .4, 1)" });
    };
    ["pointerup", "pointercancel", "pointerleave"].forEach((t) => el.addEventListener(t, up));
  }
  function zoneAt(x, y) {
    const el = document.elementFromPoint(x, y);
    if (!el || !S.layer.contains(el)) return null;
    const g = G();
    const bankEl = el.closest(".cap-bank");
    if (bankEl) return Number(bankEl.dataset.bank) === g.me ? { kind: "bank", el: bankEl.closest(".cap-stat") || bankEl } : { kind: "opp", el: el.closest(".cap-stat--op") || bankEl };
    if (el.closest(".cap-stat--me")) return { kind: "bank", el: el.closest(".cap-stat--me") };
    if (el.closest(".cap-stat--op")) return { kind: "opp", el: el.closest(".cap-stat--op") };
    const mine = el.closest(".cap-mine");
    if (mine) { const gr = el.closest(".cap-grp"), c = el.closest("[data-card]"); return { kind: "mine", el: gr || mine, tok: el.closest(".cap-tok"), gid: gr ? gr.dataset.grp : null, color: gr ? gr.dataset.c : null, cardId: c ? Number(c.dataset.card) : null }; }
    const opp = el.closest(".cap-opp");
    if (opp) { const gr = el.closest(".cap-grp"), c = el.closest("[data-card]"); return { kind: "opp", el: gr || opp, tok: el.closest(".cap-tok"), gid: gr ? gr.dataset.grp : null, cardId: c ? Number(c.dataset.card) : null }; }
    const side = el.closest(".cap-side, .cap-pile");
    if (side) return { kind: "table", el: side };
    return null;
  }
  // 명령 하나가 놓은 곳과 맞는지
  function fits(id, cmd, z) {
    const c = card(id), g = G();
    if (z.kind === "bank") return cmd.as === "bank";
    if (cmd.as === "bank") return false;
    if (cmd.t === "aim") return z.kind === "opp" || (z.kind === "mine" && cmd.act === "swap");
    const mineGrp = (gid) => g.field[g.me].some((x) => x.id === gid);
    if (z.kind === "mine") {
      if (cmd.as === "prop") { const col = cmd.color || c.color; return !z.color || col === z.color; }
      if (c.kind === "rent") return !z.color || cmd.color === z.color;
      if (cmd.group != null) return mineGrp(cmd.group) && (!z.gid || cmd.group === z.gid);
      return (c.act === "draw2" && G()?.economy?.remaining == null) || c.act === "auction" || c.act === "guard";
    }
    if (z.kind === "opp") {
      if (c.act === "debt" || c.act === "bday") return true;
      if (cmd.take != null) return z.cardId == null || cmd.take === z.cardId;
      if (cmd.group != null) return !mineGrp(cmd.group) && (!z.gid || cmd.group === z.gid);
      return false;
    }
    if (z.kind === "table") return (c.act === "draw2" && G()?.economy?.remaining == null) || c.act === "auction" || c.act === "guard";
    return false;
  }
  // 끌던 카드 마무리: land = 놓는 연출(제자리에서 눌림) · 아니면 손패 자리로 돌아감
  function settle(d, r, land) {
    const g = d.ghost, el = d.el;
    // 놓았으면 서버 결과가 올 때까지 손패 자리는 비워 둠(다시 그리면 원래대로) — 돌아오는 카드가 깜빡이지 않게
    const done = () => { g.remove(); el.classList.remove("is-dragging"); if (land) el.classList.add("is-played"); };
    if (!g || matchMedia("(prefers-reduced-motion: reduce)").matches || !g.animate) { if (g) g.remove(); el.classList.remove("is-dragging"); return; }
    const from = `translate(${d.gx}px, ${d.gy}px) rotate(${(d.tilt || 0).toFixed(1)}deg) scale(1.1)`;
    const a = land
      ? g.animate([
          { transform: from, opacity: 1 },
          { transform: `translate(${r.left}px, ${r.top - 18}px) rotate(0deg) scale(1.18)`, opacity: 1, offset: 0.45 },
          { transform: `translate(${r.left}px, ${r.top}px) scale(0.94)`, opacity: 1, offset: 0.75 },
          { transform: `translate(${r.left}px, ${r.top}px) scale(1)`, opacity: 0 },
        ], { duration: 380, easing: "cubic-bezier(0.25, 1, 0.5, 1)", fill: "forwards" })
      : g.animate([{ transform: from }, { transform: `translate(${r.left}px, ${r.top}px) scale(1)` }], { duration: 260, easing: "cubic-bezier(0.25, 1, 0.5, 1)", fill: "forwards" });
    a.onfinish = done; a.oncancel = done;
  }
  function impact(x, y, zr) {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ring = document.createElement("span");
    ring.className = "cap-impact";
    ring.style.left = x + "px"; ring.style.top = y + "px";
    S.layer.appendChild(ring);
    setTimeout(() => ring.remove(), 700);
    const main = S.layer.querySelector(".cap-play__main");
    if (main && main.animate) main.animate([{ transform: "none" }, { transform: "translateY(3px)" }, { transform: "translateY(-1px)" }, { transform: "none" }], { duration: 220, delay: 150, easing: "ease-out" });
    try { if (navigator.vibrate) navigator.vibrate(18); } catch (e) {}
    void zr;
  }
  // 다른 색 묶음 위에 놓아도 그 쪽(내 필드 · 상대 쪽) 전체로 다시 맞춰 봄 — 정말 놓을 수 없는 곳만 제자리로
  function dropOptions(id, z) {
    const list = choices(id).filter((it) => it[1] && fits(id, it[1], z));
    if (list.length || !z || (z.kind !== "mine" && z.kind !== "opp") || (!z.gid && z.cardId == null)) return list;
    const wide = { kind: z.kind };
    return choices(id).filter((it) => it[1] && fits(id, it[1], wide));
  }
  // 판 아무 데나 놓았을 때: 판에 내는 쓰임만(없으면 은행) — 돈 카드 = 은행, 부동산 = 내 판, 액션 = 그 효과
  function freeOptions(id) {
    const all = choices(id).filter((it) => it[1]);
    const play = all.filter((it) => it[1].as !== "bank");
    return play.length ? play : all;
  }
  function canDrag() {
    const g = G();
    return g && g.phase === "play" && !S.discard && !S.busy && !S.aim && g.turn && g.turn.seat === g.me && !g.pending && g.turn.left > 0;
  }
  function dragStart(e) {
    if (S && !e.target.closest("[data-hand]") && fieldStart(e)) return;
    const el = e.target.closest("[data-hand][data-card]");
    if (!el || !S || e.button > 0 || !canDrag()) return;
    const hand = el.closest(".cap-hand"), ox = hand ? getComputedStyle(hand).overflowX : "";
    // 손패가 옆으로 넘겨지는 줄일 때만 옆으로 밀기 = 넘기기(지금 경기판은 손패가 한 줄에 다 들어가 어느 쪽으로 끌어도 꺼냄)
    S.drag = { id: Number(el.dataset.card), el, x0: e.clientX, y0: e.clientY, pid: e.pointerId, touch: e.pointerType !== "mouse", pan: ox === "auto" || ox === "scroll", on: false };
  }
  /* 조준 화살표 (사용자 2026-12-20 「1, 2, 3번 넣어줘」 — 하스스톤처럼 노리는 맛)
   * 강탈 · 맞교환 · 철거 · 세트 인수 카드를 손패 위로 꺼내면 카드는 그 자리에 떠 있고,
   * 카드에서 손가락까지 휘어진 금빛 화살표가 따라감. 노릴 수 있는 상대 메달 위면 붉게 · 과녁 표시. */
  const AIM_ACTS = ["steal", "swap", "demolish", "buyout"];
  function aimArrow(d, x, y, z, opts) {
    let a = S.layer.querySelector(".cap-arrow");
    const tgt = d.up && z && opts.length && (z.kind === "opp" || (z.kind === "mine" && card(d.id).act === "swap")) && (z.cardId != null || z.gid) ? (card(d.id).act === "buyout" ? z.el : (z.tok || z.el)) : null;
    if (tgt !== d.aimEl) {
      if (d.aimEl) d.aimEl.classList.remove("is-aimed");
      if (tgt) { tgt.classList.add("is-aimed"); snd("pick"); try { if (navigator.vibrate) navigator.vibrate(12); } catch (err) {} }
      d.aimEl = tgt;
    }
    if (!d.up) { if (a) a.remove(); return; }
    if (!a) {
      a = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      a.setAttribute("class", "cap-arrow");
      a.setAttribute("aria-hidden", "true");
      a.innerHTML = '<path class="cap-arrow__glow"/><path class="cap-arrow__body"/><polygon class="cap-arrow__head" points="0,-15 24,0 0,15 6,0"/><circle class="cap-arrow__ring" r="20"/>';
      S.layer.appendChild(a);
    }
    a.setAttribute("viewBox", `0 0 ${innerWidth} ${innerHeight}`);
    a.classList.toggle("is-lock", !!tgt);
    const w = d.ghost.offsetWidth, sx = d.gx + w / 2, sy = d.gy + 6;
    const cx = sx + (x - sx) * 0.2, cy = Math.min(sy, y) - Math.max(50, Math.abs(x - sx) * 0.25);
    // 끝은 화살촉 길이만큼 앞에서 멈춤(촉이 손가락 자리를 가리킴)
    const ang = Math.atan2(y - cy, x - cx), ex = x - Math.cos(ang) * 18, ey = y - Math.sin(ang) * 18;
    const dPath = `M${sx.toFixed(1)},${sy.toFixed(1)} Q${cx.toFixed(1)},${cy.toFixed(1)} ${ex.toFixed(1)},${ey.toFixed(1)}`;
    a.querySelector(".cap-arrow__glow").setAttribute("d", dPath);
    a.querySelector(".cap-arrow__body").setAttribute("d", dPath);
    a.querySelector(".cap-arrow__head").setAttribute("transform", `translate(${ex.toFixed(1)},${ey.toFixed(1)}) rotate(${(ang * 180 / Math.PI).toFixed(1)})`);
    a.querySelector(".cap-arrow__ring").setAttribute("transform", `translate(${x.toFixed(1)},${y.toFixed(1)})`);
  }
  function aimArrowOff(d) {
    const a = S && S.layer && S.layer.querySelector(".cap-arrow");
    if (a) a.remove();
    if (d && d.aimEl) { d.aimEl.classList.remove("is-aimed"); d.aimEl = null; }
  }
  function dragMove(e) {
    if (S && S.fdrag) return fieldMove(e);
    const d = S && S.drag;
    if (!d || e.pointerId !== d.pid) return;
    const dx = e.clientX - d.x0, dy = e.clientY - d.y0;
    if (!d.on) {
      if (Math.hypot(dx, dy) < 8) return;
      // 옆으로 = 손패 넘기기 · 위(비스듬히도) = 카드 꺼내기 (사용자 2026-12-20 「하스스톤처럼 앞으로 꺼내면 사용」)
      if (d.touch && d.pan && (dy > 0 || Math.abs(dx) > Math.abs(dy) * 1.5)) { S.drag = null; return; }
      d.on = true;
      const r = d.el.getBoundingClientRect(), hand = S.layer.querySelector(".cap-hand");
      d.ox = d.x0 - r.left; d.oy = d.y0 - r.top;
      // 손패 줄 위로 꺼낸 높이 — 여기보다 위에서 놓으면 판 어디든 「사용」(놓을 곳이 딱 맞지 않아도)
      d.line = Math.min(r.top, hand ? hand.getBoundingClientRect().top : r.top) - 8;
      d.free = freeOptions(d.id);
      d.aimy = AIM_ACTS.includes(card(d.id).act);
      d.hx = r.left;
      d.ghost = d.el.cloneNode(true);
      d.ghost.className += " cap-ghost";
      Object.assign(d.ghost.style, { width: r.width + "px", height: r.height + "px" });
      S.layer.appendChild(d.ghost);   // 판(main) 밖 · 경기 화면 안 — 다시 그려도 그대로
      d.el.classList.add("is-dragging");
      S.layer.classList.add("is-dragging");
      try { d.el.setPointerCapture(d.pid); } catch (err) {}
      // 놓을 수 있는 곳 미리 표시
      const g = G();
      const zs = [
        [S.layer.querySelector(".cap-stat--me"), { kind: "bank" }],
        [S.layer.querySelector(".cap-mine .cap-field"), { kind: "mine" }],
        [S.layer.querySelector(".cap-opp"), { kind: "opp" }],
        [S.layer.querySelector(".cap-pile"), { kind: "table" }],
      ];
      d.ok = zs.filter(([el, z]) => el && dropOptions(d.id, z).length).map(([el]) => el);
      d.ok.forEach((el) => el.classList.add("is-drop-ok"));
      snd("pick");
    }
    e.preventDefault();
    // 들어 올린 카드: 크게 · 그림자 · 움직이는 방향으로 살짝 기울기 (사용자 「내는 느낌 — 하스스톤처럼」 v6.1)
    const vx = e.clientX - (d.lx == null ? e.clientX : d.lx);
    d.lx = e.clientX;
    d.tilt = Math.max(-14, Math.min(14, (d.tilt || 0) * 0.6 + vx * 0.9));
    d.gx = e.clientX - d.ox; d.gy = e.clientY - d.oy;
    const up = e.clientY < d.line && d.free.length > 0;
    if (up !== !!d.up) { d.up = up; S.layer.classList.toggle("is-lifted", up); d.ghost.classList.toggle("is-lifted", up); if (up) { snd("pick"); try { if (navigator.vibrate) navigator.vibrate(8); } catch (err) {} } }
    // 노리는 카드: 꺼내면 카드는 손패 위에 멈춰 떠 있고 화살표만 따라감
    if (d.aimy && up) { d.gx = d.hx; d.gy = d.line - d.ghost.offsetHeight * 0.8; d.tilt = 0; }
    d.ghost.style.transform = `translate(${d.gx}px, ${d.gy}px) rotate(${d.tilt.toFixed(1)}deg) scale(${up ? (d.aimy ? 1.08 : 1.22) : 1.1})`;
    const z = zoneAt(e.clientX, e.clientY);
    const opts = z ? dropOptions(d.id, z) : [];
    if (d.aimy) aimArrow(d, e.clientX, e.clientY, z, opts);
    const hov = opts.length ? z.el : null;
    if (hov !== d.hov) { if (d.hov) d.hov.classList.remove("is-drop-hover"); if (hov) hov.classList.add("is-drop-hover"); d.hov = hov; }
    // 내 판 빈 곳 위 + 새 묶음이 생기는 카드 = 들어갈 자리에 금빛 막대(하스스톤처럼 놓을 자리를 미리)
    const pick = z && z.kind === "mine" && !z.gid ? autoPick(d.id, opts) : (!z && up ? autoPick(d.id, d.free) : []);
    const mineEl = S.layer.querySelector(".cap-mine .cap-field");
    const inMine = mineEl && (() => { const r = mineEl.getBoundingClientRect(); return e.clientY >= r.top - 20 && e.clientY <= r.bottom; })();
    insBar(pick.length === 1 && inMine && newGroupColor(d.id, pick[0][1]) ? insIndex(e.clientX, e.clientY).bar : null);
  }
  function dragEnd(e) {
    if (S && S.fdrag) return fieldEnd(e);
    const d = S && S.drag;
    if (!d || e.pointerId !== d.pid) return;
    S.drag = null;
    if (!d.on) return;
    S.noClick = Date.now();
    S.layer.classList.remove("is-dragging", "is-lifted");
    aimArrowOff(d);
    (d.ok || []).forEach((el) => el.classList.remove("is-drop-ok"));
    if (d.hov) d.hov.classList.remove("is-drop-hover");
    const z = e.type === "pointercancel" ? null : zoneAt(e.clientX, e.clientY);
    let list = z ? dropOptions(d.id, z) : [];
    // 딱 맞는 곳이 아니어도 손패 위로 꺼내 놓았으면 그 카드의 기본 쓰임(freeOptions)
    if (!list.length && e.type !== "pointercancel" && e.clientY < d.line) list = d.free;
    insBar(null);
    if (list.length > 1) list = autoPick(d.id, list);
    // 같은 색 묶음 위에 놓았으면 바로 그 묶음으로(같은 색이 두 묶음일 때)
    if (list.length === 1 && z && z.kind === "mine" && z.gid && list[0][1].as === "prop" && (list[0][1].color || card(d.id).color) === z.color) list = [[list[0][0], Object.assign({}, list[0][1], { group: z.gid })]];
    if (list.length === 1 && newGroupColor(d.id, list[0][1])) S.dropAt = { card: d.id, idx: insIndex(e.clientX, e.clientY).idx, t: Date.now() };
    const aim = list.find((it) => it[1].t === "aim");
    if (aim) {
      // 강탈 · 맞교환: 카드는 손패로 돌아가 들린 채 빛나고, 판에서 대상을 고름 — 상대(내) 메달 위에 놓았으면 그 카드는 고른 것으로
      settle(d, d.el.getBoundingClientRect(), false);
      const g = G(), pre = {};
      if (z && z.cardId != null && aimOk(g, z.cardId, z.kind === "mine")) pre[z.kind === "mine" ? "give" : "take"] = z.cardId;
      if (z && z.kind === "mine" && aim[1].act !== "swap") delete pre.give;
      return aimStart(aim[1], pre);
    }
    if (!list.length) {
      // 놓을 수 없는 곳: 손패 자리로 미끄러져 돌아감
      if (z) snd("nope");
      settle(d, d.el.getBoundingClientRect(), false);
      return;
    }
    // 내려놓기: 놓은 곳으로 살짝 커졌다가 탁 — 충격 고리 · 판 흔들림 · 소리
    const zr = z ? z.el.getBoundingClientRect() : null;
    settle(d, { left: e.clientX - d.ox, top: e.clientY - d.oy, width: d.ghost.offsetWidth, height: d.ghost.offsetHeight }, true);
    impact(e.clientX, e.clientY, zr);
    snd("release");
    if (list.length === 1) return send(list[0][1]);
    const g = G();
    openSheet(`${cname(d.id)}`, list, `${g.turn.left}장 더 쓸 수 있어요`, d.id);
  }

  function onChange(e) {
    const box = e.target.closest("[data-paycard]");
    if (!box || !S.paySel) return;
    const id = Number(box.dataset.paycard);
    box.checked ? S.paySel.add(id) : S.paySel.delete(id);
    snd(box.checked ? "pick" : "nope");
    payMeter(S.layer, sumIds(Array.from(S.paySel)), G().pending ? G().pending.amount : 1);
  }
  // 끝난 판 닫고 바로 새 대전 신청(「다시 한 판」) — 서버 명령은 그대로 close → invite
  // 사용자 입력으로 전체 화면에 진입할 수 있는 기기에서만 회전을 요청한다.
  async function landscape() {
    const state=S, orientation=screen.orientation;
    if(!state || state.locking || state.locked || !orientation?.lock || !matchMedia("(pointer: coarse)").matches) return;
    state.locking=true;
    const ticket=state.screenTicket={};
    try {
      if(!document.fullscreenElement && document.documentElement.requestFullscreen && document.fullscreenEnabled && navigator.userActivation?.isActive){
        await document.documentElement.requestFullscreen();
        state.ownScreen=true;
      }
      if(state.screenTicket!==ticket) return;
      await orientation.lock("landscape");
      state.locked=true;
    } catch (_) {
      // 지원하지 않거나 회전 잠금이 켜져 있으면 수동 안내를 유지한다.
    } finally {
      state.locking=false;
      if(state.screenTicket!==ticket || state!==S) releaseScreen(state);
    }
  }
  function releaseScreen(state=S) {
    if(!state) return;
    state.screenTicket=null;
    if(state.locked) { try { screen.orientation.unlock(); } catch (_) {} state.locked=false; }
    if(state.ownScreen && document.fullscreenElement===document.documentElement) document.exitFullscreen().catch(()=>{});
    state.ownScreen=false;
  }
  async function again(btn) {
    if (!S.matchMode && G()) S.matchMode = G().mode || "classic";
    await op("close", {}, btn);
    if (S && S.rv && !S.rv.room) op("invite", {}, btn);
  }
  function onLobbyClick(e) {
    const t = e.target.closest("button");
    if (!t || !S) return;
    if (t.matches("[data-music]") && !(S.layer && S.layer.contains(t))) { openTunes(); return; }
    if (t.dataset.foe) { solo().setLevel(t.dataset.foe); snd("pick"); draw(); return; }
    if (t.matches("[data-solo-start]")) {
      // 하던 판이 있으면 한 번 더 눌러야 새로 시작
      const live = S.rv && S.rv.room && S.rv.room.status === "active";
      if (live && !(S.newArm && Date.now() - S.newArm < 3000)) { S.newArm = Date.now(); JJ.toast("한 번 더 누르면 하던 판을 버리고 새로 시작해요."); return; }
      S.newArm = 0; soloStart(); return;
    }
    if (t.dataset.as != null) { net().emu.setAs(Number(t.dataset.as)); S.lastSeq = -1; S.rv = null; draw(); refresh(); return; }
    if (t.matches("[data-open-other]")) {
      const u = new URL(location.href); u.searchParams.set("as", String(1 - net().emu.as()));
      window.open(u.toString(), "_blank"); return;
    }
    if (t.matches("[data-emu-reset]")) { net().emu.reset(); S.rv = null; S.lastSeq = -1; refresh(); return; }
    if(t.matches('[data-open-play],[data-op="accept"],[data-op="invite"],[data-again]')) landscape();
    if (t.matches("[data-open-play]")) { S.open = true; S.autoOpen = false; draw(); return; }
    if (t.matches("[data-again]")) { again(t); return; }
    if (t.dataset.matchMode && !S.busy) {
      S.matchMode = t.dataset.matchMode;
      try { localStorage.setItem(modeKey, S.matchMode); } catch (_) {}
      draw(); return;
    }
    if (t.dataset.op) op(t.dataset.op, {}, t);
  }

  /* ---------- 둘러보기 판 (#play--demo, 사용자 「직접 볼 수 있는 미리보기」 2026-12-19 v6.1) ----------
   * 이 기기 안 연습 판(capital-net 의 demo) — 실제 경기 · 서버 · Firebase · 승패 기록과 무관.
   * 중반쯤 판을 만들어 둠: 두 사람 필드 · 은행 · 손패 7장 · 최근에 낸 카드. 「준호 · 조안」으로 자리를 바꿔 보고 ↺ 로 처음부터. */
  function demoDoc() {
    const C = K(), us = net().emu.users(), A = us.map((u) => u.email), now = Date.now();
    const doc = { room: null, past: [] };
    C.handle(doc, us[0], { op: "invite", cid: "d1" }, now, A, 11);
    C.handle(doc, us[1], { op: "accept", cid: "d2" }, now, A, 12345);
    C.handle(doc, us[0], { op: "cmd", cid: "d3", ver: doc.room.game.ver, cmd: { t: "pick", slot: 0 } }, now, A, 1);
    C.handle(doc, us[1], { op: "cmd", cid: "d4", ver: doc.room.game.ver, cmd: { t: "pick", slot: 1 } }, now, A, 1);
    const g = doc.room.game, seat = g.turn.seat;
    const take = (pred) => {
      for (const src of [g.deck, g.hands[0], g.hands[1]]) { const i = src.findIndex((id) => pred(C.CARDS[id])); if (i >= 0) return src.splice(i, 1)[0]; }
      return null;
    };
    let gid = 100;
    const grp = (s0, color, n, wild) => {
      const cards = [];
      for (let i = 0; i < n; i++) cards.push(take((c) => c.kind === "prop" && c.color === color));
      if (wild) cards.push(take((c) => c.kind === "wild" && c.colors !== "*" && c.colors.indexOf(color) >= 0));
      g.field[s0].push({ id: "g" + ++gid, color, cards: cards.filter((x) => x != null), house: null, hotel: null });
    };
    const me = seat, op = 1 - seat;
    grp(me, "G", 3); grp(me, "I", 1); grp(me, "C", 1); grp(me, "F", 1, true);
    grp(op, "H", 1); grp(op, "E", 2); grp(op, "D", 1); grp(op, "B", 1); grp(op, "A", 2);
    g.field[me][0].house = take((c) => c.act === "house");
    [5, 2, 1, 10].forEach((v) => g.bank[me].push(take((c) => c.kind === "cash" && c.value === v)));
    [3, 1].forEach((v) => g.bank[op].push(take((c) => c.kind === "cash" && c.value === v)));
    g.deck.push(...g.hands[me]); g.hands[me] = [];
    // 새 액션(v6.4.4)도 손에 — 보험 · 철거, 상대 앞에는 보험 한 장(강탈 · 철거를 막는 모습). 경매는 덱에서 뺌
    [(c) => c.kind === "cash" && c.value === 4, (c) => c.act === "steal", (c) => c.kind === "wild" && c.colors === "GI", (c) => c.kind === "rent" && c.colors === "GH",
      (c) => c.act === "demolish", (c) => c.act === "guard", (c) => c.act === "swap", (c) => c.act === "hotel"].forEach((w) => { const id = take(w); if (id != null) g.hands[me].push(id); });
    g.discard.push(take((c) => c.act === "draw2"));
    g.guard = [[], []]; g.guard[op].push(take((c) => c.act === "guard"));
    g.turn.plays = 0; g.turn.deadline = 0;
    const ev = (type, s0, id, extra) => g.log.push(Object.assign({ seq: ++g.seq, t: now, type, seat: s0, card: id }, extra || {}));
    ev("prop", op, g.field[op][1].cards[1], { color: "E" });
    ev("bank", op, g.bank[op][0]);
    ev("prop", me, g.field[me][0].cards[2], { color: "G" });
    ev("build", me, g.field[me][0].house, { act: "house" });
    ev("bank", me, g.bank[me][3]);
    ev("prop", me, g.field[me][3].cards[1], { color: "F" });   // 와일드(도쿄 · 파리)를 파리로 — 기록에서 돌린 모습
    g.ver++;
    return doc;
  }
  const demoBar = () => `<span class="cap-demo" role="group" aria-label="둘러보기 판"><b>둘러보기</b>${net().emu.users().map((u, i) => `<button type="button" data-demo-as="${i}" aria-pressed="${net().emu.as() === i}">${esc(u.name)}</button>`).join("")}<button type="button" data-demo-reset aria-label="처음부터">↺</button></span>`;

  // 배경음악 단추(음표) — 경기 화면 위 막대 · 머리 줄
  const MUSIC = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/></svg>';
  const musicBtn = (cls) => { const on = !!(JJ.capitalSound && JJ.capitalSound.bgm && JJ.capitalSound.bgm.on()); return `<button class="${cls} cap-music${on ? "" : " is-off"}" type="button" data-music aria-haspopup="dialog" aria-label="배경음악 고르기 · 지금 ${on ? "켜짐" : "꺼짐"}">${MUSIC}</button>`; };
  const syncMusic = () => {
    const on = !!(JJ.capitalSound && JJ.capitalSound.bgm.on());
    document.querySelectorAll("[data-music]").forEach((b) => {
      b.classList.toggle("is-off", !on);
      if (b.hasAttribute("aria-checked")) { b.setAttribute("aria-checked", String(on)); const sw = b.querySelector(".cap-menu__sw"); if (sw) sw.classList.toggle("is-on", on); }
      else b.setAttribute("aria-label", "배경음악 고르기 · 지금 " + (on ? "켜짐" : "꺼짐"));
    });
  };
  /* 배경음악 고르기 (사용자 2026-12-20 「노래도 선택할 수 있음 좋을듯」): 음표 단추 · 톱니 메뉴의 배경음악을 누르면
     곡 목록 창 — 누른 곡이 바로 나오고, 맨 위 「끄기」. 곡 목록은 capital-sound.js 의 TRACKS. */
  let tunes = null;
  const tunesHtml = () => {
    const b = JJ.capitalSound.bgm, on = b.on(), cur = b.track(), mode = b.mode ? b.mode() : "all";
    /* 줄 = 누르면 그 곡 재생(버터 = 지금 곡) · 오른쪽 동그라미 = 반복 목록에 넣기/빼기(사용자 「곡 여러개 선택하고 그 곡만 반복」) */
    const all = b.picked ? b.picked() === b.tracks().length : true;
    const row = (id, name, by, sel) => { const inn = b.inSet ? b.inSet(id) : true; return `<li class="cap-tunes__row${sel ? " is-on" : ""}${inn ? "" : " is-out"}"><button class="cap-tunes__it" type="button" data-tune="${esc(id)}" aria-pressed="${sel}" aria-label="${esc(name)} 재생"><span class="cap-tunes__ic">${MUSIC}</span><span class="cap-tunes__tx"><b>${esc(name)}</b>${by ? `<small>${esc(by)}</small>` : ""}</span></button><button class="cap-tunes__pick${inn ? " is-in" : ""}" type="button" data-set="${esc(id)}" aria-pressed="${inn}" aria-label="${esc(name)} 반복 목록에 ${inn ? "넣음 · 빼기" : "빠짐 · 넣기"}"><i class="cap-tunes__ck" aria-hidden="true"></i></button></li>`; };
    /* v6.4.2 (사용자 「끄기 버튼은 좀 더 잘 보이게 · 전곡 반복, 선택곡 반복」): 목록 위 한 줄 = 반복 방식 두 칸 | 끄기(와인 알약, 꺼져 있으면 버터 「켜기」) */
    const REP = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17 2l3 3-3 3"/><path d="M4 11V9a4 4 0 0 1 4-4h12"/><path d="M7 22l-3-3 3-3"/><path d="M20 13v2a4 4 0 0 1-4 4H4"/></svg>`;
    const REP1 = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17 2l3 3-3 3"/><path d="M4 11V9a4 4 0 0 1 4-4h12"/><path d="M7 22l-3-3 3-3"/><path d="M20 13v2a4 4 0 0 1-4 4H4"/><path d="M11 10l1.5-1v6"/></svg>`;
    const PWR = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v9"/><path d="M6.4 6.6a8 8 0 1 0 11.2 0"/></svg>`;
    const seg = (m, label, ic) => `<button class="cap-tunes__mode${mode === m ? " is-on" : ""}" type="button" data-mode="${m}" aria-pressed="${mode === m}">${ic}<span>${label}</span></button>`;
    const power = on
      ? `<button class="cap-tunes__off" type="button" data-tune="off" aria-label="배경음악 끄기">${PWR}<span>끄기</span></button>`
      : `<button class="cap-tunes__off is-off" type="button" data-tune="on" aria-label="배경음악 켜기">${PWR}<span>켜기</span></button>`;
    return `<div class="cap-tunes__box"><h2 class="cap-tunes__h">배경음악${on ? "" : ` <small class="cap-tunes__state">꺼짐</small>`}</h2>
      <div class="cap-tunes__bar"><div class="cap-tunes__seg" role="group" aria-label="반복 방식">${seg("all", all ? "전곡 반복" : `고른 곡 반복 ${b.picked()}`, REP)}${seg("one", "한 곡 반복", REP1)}</div>${power}</div>
      <ul class="cap-tunes__list">${b.tracks().map((t) => row(t.id, t.name, t.by, on && t.id === cur)).join("")}</ul><button class="cap-tunes__x" type="button" data-tunes-close>닫기</button></div>`;
  };
  function closeTunes() { if (tunes) { const d = tunes; tunes = null; try { d.close(); } catch (e) {} d.remove(); } }
  function openTunes() {
    if (!JJ.capitalSound || !JJ.capitalSound.bgm || tunes) return;
    const d = tunes = document.createElement("dialog");
    d.className = "cap-tunes"; d.setAttribute("aria-label", "배경음악 고르기");
    d.innerHTML = tunesHtml();
    d.addEventListener("click", (e) => {
      if (e.target === d || e.target.closest("[data-tunes-close]")) return closeTunes();
      const st = e.target.closest("[data-set]");
      if (st) {
        if (!JJ.capitalSound.bgm.toggleSet(st.getAttribute("data-set")) && JJ.toast) JJ.toast("한 곡은 남겨 두어야 해요");
        const top = (d.querySelector(".cap-tunes__list") || {}).scrollTop || 0;
        d.innerHTML = tunesHtml(); const l = d.querySelector(".cap-tunes__list"); if (l) l.scrollTop = top; return;
      }
      const md = e.target.closest("[data-mode]");
      if (md) { JJ.capitalSound.bgm.setMode(md.getAttribute("data-mode")); d.innerHTML = tunesHtml(); return; }
      const it = e.target.closest("[data-tune]"); if (!it) return;
      const id = it.getAttribute("data-tune"), bg = JJ.capitalSound.bgm;
      if (id === "off") bg.off(); else if (id === "on") bg.pick(bg.track()); else bg.pick(id);
      d.innerHTML = tunesHtml(); syncMusic();
    });
    const onNext = () => { if (tunes === d) d.innerHTML = tunesHtml(); };   // 전곡 반복으로 다음 곡이 되면 표시만
    window.addEventListener("jj:bgm", onNext);
    d.addEventListener("close", () => { window.removeEventListener("jj:bgm", onNext); closeTunes(); });
    document.body.appendChild(d); d.showModal();
    const sel = d.querySelector(".cap-tunes__row.is-on"); if (sel) sel.scrollIntoView({ block: "nearest" });   // 지금 곡이 목록 아래에 있어도 보이게
  }
  JJ.capitalFace = face;   // 카드 그림 미리보기(preview/capital-cards.html)용 — 그리기만
  JJ.views.capital = {
    title: "캐피탈 딜",
    nav: "play",
    render(params) {
      const alone = !!(params && params.game === "solo");
      return `<section class="cap container pg-sec" data-pg-sec="capital">
        <header class="cap-head"><a class="cap-back" href="#/playroom" aria-label="놀이 공간으로"><span aria-hidden="true">‹</span></a><div><p class="cap-head__k"><a href="#/playroom" aria-label="놀이 공간으로">PLAY</a> · CAPITAL DEAL</p><h1 class="cap-head__t">캐피탈 딜</h1></div>
          <nav class="cap-tabs" aria-label="상대"><a href="#/play"${alone ? "" : ' aria-current="page"'}>둘이 하기</a><a href="#/play/solo"${alone ? ' aria-current="page"' : ""}>혼자 하기</a></nav>
          <div class="cap-head__voice">${JJ.capitalPush && !alone ? JJ.capitalPush.html() : ""}${musicBtn("cap-head__music")}${JJ.capitalVoice && !alone ? JJ.capitalVoice.html() : ""}</div></header>
        ${JJ.capitalVoice && !alone ? JJ.capitalVoice.bar("lobby") : ""}
        <div class="cap-lobbybox" data-cap-lobby></div></section>`;
    },
    mount(root, params) {
      const alone = !!(params && params.game === "solo"), demo = !!(params && params.game === "demo");
      const here = demo || alone;   // 이 기기 안에서만 도는 판(서버 · 실시간 연결 없음)
      if (demo) net().demo.on(demoDoc);
      if (alone) solo().mount();
      if (JJ.capitalSound && JJ.capitalSound.bgm) JJ.capitalSound.bgm.want(true);   // 경기 화면에 있는 동안 배경음악
      if (JJ.capitalVoice) JJ.capitalVoice.peer = () => (S ? otherName() : "");     // 음성 상태 띠에 상대 이름
      S = { demo, solo: alone, root, rv: null, offset: 0, lastSeq: -1, open: demo || (!alone && !tall()), autoOpen: !here && tall(), busy: false, layer: null, timer: 0, raf: 0, discard: null, sheet: null, paySel: null, flash: "", seen: null, seenNext: {}, wildUp: {}, wildNext: {}, spot: null, zoomColor: null };
      const onLobby = (e) => onLobbyClick(e);
      root.addEventListener("click", onLobby);
      const onTog = (e) => { if (S && e.target.matches && e.target.matches("[data-emu-box]")) S.emuOpen = e.target.open; };
      root.addEventListener("toggle", onTog, true);
      const onVis = () => { if (!document.hidden) refresh(); else schedule(); };
      document.addEventListener("visibilitychange", onVis);
      // 휴대폰을 세로로 들고 들어오면 대기 화면부터(사용자 2026-12-20 「게임하기 전에는 이러지 말자」) — 가로로 돌리면 진행 중인 경기 화면이 열림
      const onFit = () => { if (S && S.autoOpen && !tall()) { S.autoOpen = false; S.open = true; draw(); } requestAnimationFrame(fitFields); };   // 화면을 돌리거나 크기가 바뀌면 필드 다시 맞춤
      window.addEventListener("resize", onFit);
      document.addEventListener("pointerdown", keyDown, true);   // 단추 키캡 눌림(keyDown)
      const offRemote = net().onRemote(() => refresh());
      // 실시간 방식: 구독으로 화면 받기(폴링 없음) · 연결 상태
      const offSub = net().subscribe && !here ? net().subscribe((v) => apply(v)) : () => {};
      const offStat = net().onStatus && !here ? net().onStatus((c) => { if (!S) return; const n = c ? { connected: !!c.connected, takenOver: !!c.takenOver, other: !!c.other } : null; if (JSON.stringify(S.conn) !== JSON.stringify(n)) { S.conn = n; notePresence(); draw(); } }) : () => {};
      // 이 게임 화면에서만 쓰는 글꼴(사용자 「글꼴도 이쁜걸로」 2026-12-19 v6.1) — 한글 Gowun Batang, 숫자 · 머리 Cormorant Garamond(이미 로드)
      if (!document.getElementById("cap-font")) {
        const l = document.createElement("link");
        l.id = "cap-font"; l.rel = "stylesheet"; l.href = "https://fonts.googleapis.com/css2?family=Gowun+Batang:wght@400;700&family=Cinzel:wght@600;700&display=swap";
        document.head.appendChild(l);
      }
      document.documentElement.classList.add("is-capital", "is-cap-lobby");   // 로비: 꼬리말 · 추억 + 단추 숨김(v6.0.2)
      if (JJ.cloud && JJ.cloud.keepAlive) JJ.cloud.keepAlive(true);   // 게임 중에는 로그인 표를 조용히 새로 받아 둠(v6.5.1, cloud.js)
      if (JJ.capitalJuice) JJ.capitalJuice.bind({ game: G, draw: () => draw(), send: (k) => net().call("cmd", { cmd: { t: "emote", k } }).then((rv) => apply(rv)).catch(() => {}) });
      draw();
      refresh();
      return () => {
        releaseScreen(); stopReserve();
        if (JJ.capitalJuice) JJ.capitalJuice.unbind();
        if (JJ.cloud && JJ.cloud.keepAlive) JJ.cloud.keepAlive(false);
        document.documentElement.classList.remove("is-capital", "is-cap-lobby");
        root.removeEventListener("click", onLobby);
        root.removeEventListener("toggle", onTog, true);
        document.removeEventListener("visibilitychange", onVis);
        window.removeEventListener("resize", onFit);
        document.removeEventListener("pointerdown", keyDown, true);
        offRemote(); offSub(); offStat();
        if (net().close) net().close();   // 게임 화면을 떠나면 구독 · 접속 표시 정리
        if (demo) net().demo.off();
        if (alone) solo().unmount();
        if (JJ.capitalSound && JJ.capitalSound.bgm) JJ.capitalSound.bgm.want(false); closeTunes();   // 화면을 떠나면 배경음악 끝
        if (JJ.capitalVoice) JJ.capitalVoice.stop();   // 음성대화도 끝(capital-voice.js)
        clearTimeout(S.timer); clearTimeout(S.flashT); cancelAnimationFrame(S.raf); clearInterval(S.clockT);
        if (S.layer) S.layer.remove();
        document.documentElement.classList.remove("is-capital-play");
        S = null;
      };
    },
  };
})();

