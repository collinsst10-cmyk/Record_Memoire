/**
 * 여행 계획 › 준비물 (2026-11-29, 같은 날 개편: 위 통계 + 2열 분류 카드)
 * 하위 메뉴 두 개 (주소의 sub): 개요(기본 · 보기 전용) — 전체 현황 → 담당자별 3장 → 분류별 현황 | 미완료 준비물
 *   준비물 설정(sub=set) — 담당자 필터 · 미완료만 보기 → 분류 카드 2열. 준비물 선택 팝업은 packing-picker.js
 * 신혼여행(honeymoon.js)과 국내 · 해외여행(trips.js, 여행 id 「trip-여행id」)이 같은 화면을 씀 — 자료는 여행마다 따로
 *
 * 데이터 (기존 구조 그대로 — 서버 변경 없음)
 *   분류: 여행 정보 info.packCategories (이름 배열, 순서 = 화면 순서)
 *         info.packStyles [{ name, color, icon }] — 사용자가 고른 색 · 아이콘만 (없으면 아래 기본값). 서버가 한글 키를 받지 않아 배열로 둠
 *   세부항목: travel 의 packing { id, category, name, qty, owner("groom"|"bride"|"both", 옛 "" = 공동), packed, memo, order }
 *   - 세부항목은 한 건씩 저장(travelPut) → 두 사람이 동시에 체크해도 덮어쓰지 않음
 *   - 분류 이름을 바꾸면 그 분류의 세부항목 category 도 함께(travelBulk)
 *   - 분류 목록에 없지만 세부항목에 있는 분류(예: 장바구니에서 「준비물에 추가」한 「기타」)도 카드로 보여 줌
 *   장바구니 연동 · 출국 준비 · 하위 탭은 사용자 요청으로 뺌(2026-11-29). 예전 자료(tasks · cart · packing.cartId)는 지우지 않고 그대로 둠
 * 준비율 = 완료 수 / 전체 수 (없으면 0%). 담당자 필터 · 미완료만 보기는 목록에만 적용, 현황은 여행 전체 기준
 */
window.JJ = window.JJ || {};

JJ.hmPack = (function () {
  const T = () => JJ.travel;
  const esc = (v) => JJ.esc(v == null ? "" : String(v));
  const names = () => JJ.config.peopleFull || JJ.config.people;
  const OWNERS = () => [["groom", names()[0]], ["bride", names()[1]], ["both", "공동"]];
  const ownerOf = (x) => (x.owner === "groom" || x.owner === "bride" ? x.owner : "both");
  const ownerLabel = (k) => (OWNERS().find(([v]) => v === k) || ["", "공동"])[1];
  const pct = (a, b) => (!b ? 0 : a >= b ? 100 : Math.min(99, Math.round((a / b) * 100))); // 다 끝나기 전에는 100% 로 올리지 않음

  /* ---------- 분류 아이콘(선) · 색 ---------- */
  const ICONS = {
    plane: ["비행기", `<path d="M10.5 13.5 3 10.8l1.4-1.4 7.2.6 4.3-4.3c1-1 2.7-1.5 3.4-.8s.2 2.4-.8 3.4l-4.3 4.3.6 7.2-1.4 1.4-2.7-7.5-3.2 3.2.3 2.5-1.1 1.1-1.6-3.4-3.4-1.6 1.1-1.1 2.5.3z"/>`],
    bag: ["가방", `<path d="M5 8h14l1 11.5H4z"/><path d="M8.5 10.5v-3a3.5 3.5 0 0 1 7 0v3"/>`],
    sparkle: ["반짝임", `<path d="M11 4c.8 4.7 2.3 6.2 7 7-4.7.8-6.2 2.3-7 7-.8-4.7-2.3-6.2-7-7 4.7-.8 6.2-2.3 7-7z"/><path d="M18.5 16v5M16 18.5h5"/>`],
    pill: ["캡슐", `<rect x="2.5" y="8" width="19" height="8" rx="4" transform="rotate(-45 12 12)"/><path d="m9.2 9.2 5.6 5.6"/>`],
    shirt: ["옷", `<path d="M8.5 4 3 7.2l1.8 4L7 10.4V20h10v-9.6l2.2.8 1.8-4L15.5 4a3.5 3.5 0 0 1-7 0z"/>`],
    fork: ["식기", `<path d="M7.5 3.5v17M4.5 3.5v4.2a3 3 0 0 0 6 0V3.5"/><path d="M17 20.5v-17c-2.2 1-3.3 3.6-3.3 6.6 0 2.3 1.2 3.6 3.3 3.9"/>`],
    box: ["상자", `<path d="m12 3.5 8 4.2v8.6l-8 4.2-8-4.2V7.7z"/><path d="m4 7.7 8 4.3 8-4.3M12 12v8.5"/>`],
    doc: ["서류", `<path d="M6 3.5h8l4 4v13H6z"/><path d="M14 3.5v4h4M9 12h6M9 15.5h6"/>`],
    plug: ["전자기기", `<path d="M9 3.5v5M15 3.5v5M6.5 8.5h11V11a5.5 5.5 0 0 1-11 0zM12 16.5v4"/>`],
    camera: ["카메라", `<path d="M3.5 8h4L9 5.5h6L16.5 8h4v11h-17z"/><circle cx="12" cy="13" r="3.4"/>`],
    drop: ["세면", `<path d="M12 3.5c3.6 4 5.5 7.1 5.5 10a5.5 5.5 0 0 1-11 0c0-2.9 1.9-6 5.5-10z"/>`],
    umbrella: ["우산", `<path d="M3.5 12.5a8.5 8.5 0 0 1 17 0zM12 4V2.5M12 12.5v6a2 2 0 0 0 4 0"/>`],
    book: ["책", `<path d="M12 6.5c-2-1.5-4.7-2-8-2v13c3.3 0 6 .5 8 2 2-1.5 4.7-2 8-2v-13c-3.3 0-6 .5-8 2zM12 6.5v13"/>`],
    gift: ["선물", `<path d="M4 9h16v3.5H4zM5.5 12.5h13v8h-13zM12 9v11.5"/><path d="M12 9C9 9 7.5 7.8 7.5 6.2c0-2.7 3.7-2.6 4.5 2.8.8-5.4 4.5-5.5 4.5-2.8C16.5 7.8 15 9 12 9z"/>`],
  };
  const COLORS = [["#6485A4", "뮤트 블루"], ["#A68B53", "머스터드"], ["#AF818C", "더스티 핑크"], ["#76947C", "세이지 그린"], ["#9586AD", "뮤트 라벤더"], ["#BE8D63", "소프트 오렌지"], ["#7E8791", "블루 그레이"], ["#6A9697", "뮤트 틸"], ["#8F9364", "올리브"], ["#A27C6C", "로즈 브라운"]];
  const DEFAULTS = { "기내용": ["#6485A4", "plane"], "필수품": ["#A68B53", "bag"], "화장용품": ["#AF818C", "sparkle"], "의약품": ["#76947C", "pill"], "의류": ["#9586AD", "shirt"], "식용품": ["#BE8D63", "fork"], "기타": ["#7E8791", "box"] };
  const svg = (inner, n) => `<svg viewBox="0 0 24 24" width="${n}" height="${n}" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
  const icon = (k, n) => svg((ICONS[k] || ICONS.box)[1], n || 18);
  const UI = {
    edit: svg(`<path d="m4 20 .9-3.8L16 5l3 3L7.8 19.1z"/>`, 16),
    del: svg(`<path d="M5 7h14M9.5 7V4.5h5V7M7 7l.8 12.5h8.4L17 7M10.5 10.5V16M13.5 10.5V16"/>`, 16),
    dots: `<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><circle cx="5.5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="18.5" cy="12" r="1.5"/></svg>`,
  };

  let ctx = {}; // { trip, info(), sub: "overview" | "set", link(sub) }
  const S = {};
  function st() {
    if (S[ctx.trip]) return S[ctx.trip];
    let fold = [];
    try { fold = JSON.parse(localStorage.getItem("jj.pack.fold." + ctx.trip) || "[]"); } catch (e) {}
    // form: 열려 있는 양식 하나 { type: "add" | "edit" | "name" | "color" | "icon", key: 분류 이름 또는 세부항목 id }
    return (S[ctx.trip] = { owner: "", undone: false, fold: new Set(fold), form: null });
  }
  const keepFold = () => { try { localStorage.setItem("jj.pack.fold." + ctx.trip, JSON.stringify([...st().fold])); } catch (e) {} };
  const isForm = (type, key) => { const f = st().form; return !!f && f.type === type && f.key === key; };

  const items = () => T().items(ctx.trip, "packing");
  const saved = () => (ctx.info().packCategories || []).filter((c) => typeof c === "string" && c);
  // 화면에 보일 분류: 저장된 순서 + 세부항목에만 있는 분류(뒤에)
  function cats() {
    const out = [...new Set(saved())];
    items().forEach((x) => { const c = x.category || "기타"; if (!out.includes(c)) out.push(c); });
    return out;
  }
  const inCat = (c) => items().filter((x) => (x.category || "기타") === c);
  const shown = (x) => { const s = st(); return (!s.owner || ownerOf(x) === s.owner) && (!s.undone || !x.packed); };
  const styles = () => (Array.isArray(ctx.info().packStyles) ? ctx.info().packStyles.filter((x) => x && x.name) : []);
  function styleOf(c) {
    const own = styles().find((x) => x.name === c) || {}, d = DEFAULTS[c] || ["#7E8791", "box"];
    return { color: /^#[0-9a-f]{6}$/i.test(own.color || "") ? own.color : d[0], icon: ICONS[own.icon] ? own.icon : d[1] };
  }
  const withStyle = (c, v) => styles().filter((x) => x.name !== c).concat({ name: c, ...styleOf(c), ...v });
  // 분류 목록 · 색/아이콘을 한 번에 저장 (지운 분류의 색 · 아이콘은 정리)
  function saveCats(next, sty) { T().setInfo(ctx.trip, { ...ctx.info(), packCategories: next, packStyles: (sty || styles()).filter((x) => next.includes(x.name)) }); }
  const maxOrder = () => items().reduce((m, x) => Math.max(m, x.order || 0), 0);

  const removeOps = (xs) => xs.map((x) => ({ coll: "packing", id: x.id, del: true }));

  /* ---------- 화면 ---------- */
  const qtyLabel = (q) => (/^\d+$/.test(q || "") ? q + "개" : q || ""); // 숫자만 저장된 수량은 「n개」로
  const bar = (p, cls) => `<span class="pk-bar${cls ? " " + cls : ""}" aria-hidden="true"><i style="width:${p}%"></i></span>`;
  function stats() {
    const xs = items(), done = xs.filter((x) => x.packed).length, all = xs.length, p = pct(done, all);
    return `<section class="pk-stats" aria-label="전체 준비 현황">
      <div class="pk-stat pk-stat--main"><p class="pk-stat__label">전체 준비율</p><p class="pk-stat__pct">${p}<small>%</small></p>${bar(p, "pk-bar--main")}</div>
      <div class="pk-stat"><p class="pk-stat__label">전체 항목</p><p class="pk-stat__num">${all}</p></div>
      <div class="pk-stat pk-stat--done"><p class="pk-stat__label">완료 항목</p><p class="pk-stat__num">${done}</p></div>
      <div class="pk-stat"><p class="pk-stat__label">미완료 항목</p><p class="pk-stat__num">${all - done}</p></div>
    </section>`;
  }
  function tools() {
    const s = st();
    return `<div class="pk-tools">
      <div class="pk-seg" role="group" aria-label="담당자">${[["", "전체"], ...OWNERS()].map(([k, l]) => `<button type="button" class="pk-seg__btn${s.owner === k ? " is-on" : ""}" data-pk-owner="${k}" aria-pressed="${s.owner === k}">${esc(l)}</button>`).join("")}</div>
      <label class="switch pk-undone"><input type="checkbox" role="switch" data-pk-undone${s.undone ? " checked" : ""}><span class="switch__track" aria-hidden="true"></span><span>미완료만 보기</span></label>
    </div>`;
  }
  const ownerPick = (v, name = "owner") => `<fieldset class="pk-pick"><legend class="visually-hidden">담당자</legend>${OWNERS().map(([k, l]) => `<label><input type="radio" name="${name}" value="${k}"${v === k ? " checked" : ""}><span>${esc(l)}</span></label>`).join("")}</fieldset>`;
  const formFoot = `<button class="pk-btn pk-btn--ghost" type="button" data-pk-cancel>취소</button><button class="pk-btn pk-btn--navy" type="submit">저장</button>`;
  const nameQty = (x) => `<div class="pk-name-field"><label class="visually-hidden" for="pk-n">준비물명</label><input class="pk-in pk-in--name" id="pk-n" name="name" maxlength="80" placeholder="준비물명" autocomplete="off" role="combobox" aria-autocomplete="list" aria-controls="pk-suggestions" aria-expanded="false" value="${esc(x.name)}"><ul id="pk-suggestions" class="pk-suggestions" role="listbox" aria-label="추천 준비물" hidden></ul></div>
      <label class="visually-hidden" for="pk-qty">수량 (선택)</label><input class="pk-in pk-in--qty" id="pk-qty" name="qty" maxlength="20" placeholder="수량(선택)" autocomplete="off" value="${esc(x.qty)}">`;
  const artwork = JJ.packingIllustrations;
  const recommendedByType = {
    "여권·서류": ["passport","airplane-ticket","travel-insurance","reservation-doc","id-card"],
    "결제·보안": ["wallet","credit-card","cash","money-belt","lock"],
    "전자기기·충전": ["smartphone","charger","charging-cable","power-bank","adapter","earphones"],
    "의류·신발": ["t-shirt","pants","underwear","socks","pajamas","sneakers"],
    "세면·화장": ["toothbrush","toothpaste","sunscreen","cleansing-foam","shampoo","cosmetic-pouch"],
    "상비약·건강": ["medicine-pouch","prescription","painkiller","digestive-medicine","bandage","face-mask"],
    "기내·이동": ["neck-pillow","eye-mask","earplugs","earphones","tissue","transit-pass"],
    "가방·정리": ["suitcase","backpack","luggage-tag","clothes-pouch","laundry-bag","ziplock"],
    "간식·음료": ["water-bottle","snacks","protein-bar","nuts","tumbler"],
    "날씨·야외": ["folding-umbrella","sunglasses","sunscreen","cap","raincoat","windbreaker"],
    "기타": ["wet-tissue","towel","camera","travel-pouch"]
  };
  const legacyTypes = new Map([
    ["필수품", "여권·서류"], ["전자기기", "전자기기·충전"], ["의류", "의류·신발"],
    ["화장용품", "세면·화장"], ["의약품", "상비약·건강"], ["기내용", "기내·이동"], ["식용품", "간식·음료"]
  ]);
  const itemByKey = new Map(artwork.entries.map((entry) => [entry.key, entry]));
  function recommendations(category) {
    const type = legacyTypes.get(category) || category;
    const keys = Object.hasOwn(recommendedByType, type) ? recommendedByType[type] : [];
    const added = new Set(inCat(category).map((item) => artwork.match(item.name, category)?.key));
    const skip = ctx.info().tripKind === "domestic" ? ["passport", "adapter", "money-belt"] : []; // 국내여행에는 필요 없는 것
    return keys.filter((key) => !added.has(key) && !skip.includes(key)).map((key) => itemByKey.get(key)).filter(Boolean);
  }
  function recommendedItems(category) {
    const choices = recommendations(category);
    if (!choices.length) return "";
    return `<div class="pk-recommended"><span>자주 챙기는 준비물</span><div>${choices.map((entry) => `<button type="button" data-pk-recommend="${esc(entry.key)}">${esc(entry.label)}</button>`).join("")}</div></div>`;
  }
  // 같은 준비물인지 볼 때 쓰는 이름: 일러스트 목록의 대표 이름(유사어 포함), 없으면 띄어쓰기 · 대소문자만 맞춘 이름
  const catalogName = (name, category) => String(artwork.exactName(name, category)?.label || name).normalize("NFKC").toLowerCase().replace(/\s+/g, "");
  const illustration = (x, category, preview = false) => {
    const entry = artwork.match(x.name, category);
    const image = artwork.imageFor(entry);
    const img = image ? `<img class="pk-sticker-sheet" src="assets/travel-items/${esc(image.file)}" alt="" width="176" height="176" loading="${preview ? "eager" : "lazy"}" decoding="async" draggable="false" style="--sticker-x:${image.column};--sticker-y:${image.row}">` : "";
    return `<span class="pk-illustration"${preview ? ' data-pk-preview' : ""} title="${esc(entry?.label || "기본 일러스트")}">${icon("bag", 24)}${img}</span>`;
  };
  function row(x, c) {
    if (isForm("edit", x.id)) {
      return `<li class="pk-item is-editing"><form class="pk-form" data-pk-form="edit" data-key="${esc(x.id)}">
        ${illustration(x, c, true)}${nameQty(x)}
        <label class="visually-hidden" for="pk-memo">메모</label><input class="pk-in pk-in--name" id="pk-memo" name="memo" maxlength="300" placeholder="메모(선택)" autocomplete="off" value="${esc(x.memo)}">
        <label class="visually-hidden" for="pk-cat">분류</label><select class="pk-in pk-in--qty" id="pk-cat" name="category">${cats().map((k) => `<option${k === c ? " selected" : ""}>${esc(k)}</option>`).join("")}</select>
        <div class="pk-form__foot">${ownerPick(ownerOf(x))}<span class="pk-form__btns"><button class="pk-btn pk-btn--ghost pk-touch" type="button" data-pk-move="-1" data-id="${esc(x.id)}">위로</button><button class="pk-btn pk-btn--ghost pk-touch" type="button" data-pk-move="1" data-id="${esc(x.id)}">아래로</button>${formFoot}</span></div>
      </form></li>`;
    }
    return `<li class="pk-item${x.packed ? " is-done" : ""}" data-pk-item="${esc(x.id)}" draggable="true">
      <label class="pk-check"><input type="checkbox" data-pk-check="${esc(x.id)}"${x.packed ? " checked" : ""}><span class="visually-hidden">${esc(x.name)} 준비 완료</span></label>
      ${illustration(x, c)}
      <div class="pk-item__body"><span class="pk-item__name">${esc(x.name)}</span>${x.memo ? `<span class="pk-item__memo">${esc(x.memo)}</span>` : ""}</div>
      <span class="pk-item__meta">${x.qty ? `<span class="pk-item__qty">${esc(qtyLabel(x.qty))}</span>` : ""}<span class="pk-own pk-own--${ownerOf(x)}">${esc(ownerLabel(ownerOf(x)))}</span></span>
      <span class="pk-item__acts"><button class="pk-act" type="button" data-pk-edit="${esc(x.id)}" title="수정" aria-label="${esc(x.name)} 수정">${UI.edit}</button><button class="pk-act pk-act--del" type="button" data-pk-del="${esc(x.id)}" title="삭제" aria-label="${esc(x.name)} 삭제">${UI.del}</button></span>
    </li>`;
  }
  const colorBtns = (cur, attr) => COLORS.map(([v, l]) => `<button type="button" class="pk-sw" style="--pc:${v}" ${attr}="${v}" aria-pressed="${v.toLowerCase() === cur.toLowerCase()}" aria-label="${l}" title="${l}"></button>`).join("");
  const iconBtns = (cur, attr) => Object.keys(ICONS).map((k) => `<button type="button" class="pk-icb" ${attr}="${k}" aria-pressed="${k === cur}" aria-label="${ICONS[k][0]}" title="${ICONS[k][0]}">${icon(k, 20)}</button>`).join("");
  function card(c, i, n, at) {
    const s = st(), all = inCat(c), done = all.filter((x) => x.packed).length;
    const rows = all.filter(shown);
    const open = !s.fold.has(c), naming = isForm("name", c), sty = styleOf(c);
    const head = naming
      ? `<form class="pk-catform" data-pk-form="name" data-key="${esc(c)}"><span class="pk-ic">${icon(sty.icon)}</span><label class="visually-hidden" for="pk-cn">분류 이름</label><input class="pk-in" id="pk-cn" name="name" maxlength="30" value="${esc(c)}" autocomplete="off">${formFoot}</form>`
      : `<span class="pk-ic">${icon(sty.icon)}</span><h3 class="pk-card__name">${esc(c)}</h3><span class="pk-card__n">${done}/${all.length}</span>
        <details class="pk-menu"><summary class="pk-act" aria-label="${esc(c)} 분류 관리" title="분류 관리">${UI.dots}</summary><div class="pk-menu__pop">
          <button type="button" data-pk-cat-form="name" data-cat="${esc(c)}">이름 변경</button>
          <button type="button" data-pk-cat-form="color" data-cat="${esc(c)}">색상 변경</button>
          <button type="button" data-pk-cat-form="icon" data-cat="${esc(c)}">아이콘 변경</button>
          <button type="button" data-pk-fold="${esc(c)}">${open ? "카드 접기" : "카드 펼치기"}</button>
          <button type="button" class="pk-touch" data-pk-cat-move="-1" data-cat="${esc(c)}"${i ? "" : " disabled"}>위로</button>
          <button type="button" class="pk-touch" data-pk-cat-move="1" data-cat="${esc(c)}"${i < n - 1 ? "" : " disabled"}>아래로</button>
          <button type="button" class="pk-menu__del" data-pk-cat-del="${esc(c)}">분류 삭제</button>
        </div></details>`;
    const look = isForm("color", c) ? `<div class="pk-look"><div class="pk-look__list" role="group" aria-label="분류 색상">${colorBtns(sty.color, "data-pk-color")}</div><button class="pk-btn pk-btn--ghost" type="button" data-pk-cancel>닫기</button></div>`
      : isForm("icon", c) ? `<div class="pk-look"><div class="pk-look__list" role="group" aria-label="분류 아이콘">${iconBtns(sty.icon, "data-pk-icon")}</div><button class="pk-btn pk-btn--ghost" type="button" data-pk-cancel>닫기</button></div>` : "";
    const body = !open ? "" : `${rows.length ? `<ul class="pk-items" role="list">${rows.map((x) => row(x, c)).join("")}</ul>` : `<p class="pk-empty">${all.length ? "조건에 맞는 항목이 없어요." : "아직 준비물이 없어요."}</p>`}
      <div class="pk-card__foot">${isForm("add", c) ? `<form class="pk-form" data-pk-form="add" data-key="${esc(c)}">${illustration({}, c, true)}${nameQty({})}${recommendedItems(c)}<div class="pk-form__foot">${ownerPick(s.owner || s.lastOwner || "both")}<span class="pk-form__btns">${formFoot}</span></div></form>`
        : `<div class="pk-addline"><button class="pk-addrow" type="button" data-pk-pick="${esc(c)}">+ 준비물 추가</button><button class="pk-act" type="button" data-pk-add="${esc(c)}">직접 입력</button></div>`}</div>`;
    return `<section class="pk-card" data-pk-card="${esc(c)}" style="--pc:${sty.color};order:${at}">
      <header class="pk-card__head" draggable="${!naming}">${head}</header>${bar(pct(done, all.length), "pk-bar--card")}${look}${body}
    </section>`;
  }
  function grid() {
    const s = st(), cs = cats(), f = s.form;
    if (!cs.length) return `<p class="pk-empty pk-empty--big">아직 분류가 없어요. 「+ 분류 추가」로 첫 분류를 만들어 주세요.</p>`;
    const vis = s.owner || s.undone ? cs.filter((c) => inCat(c).some(shown) || (f && f.key === c)) : cs;
    if (!vis.length) return `<p class="pk-empty pk-empty--big">조건에 맞는 준비물이 없어요.</p>`;
    // 왼쪽 · 오른쪽 번갈아 놓아 순서를 지키면서, 카드 높이가 달라도 빈자리가 생기지 않게 두 줄기로 쌓음
    const col = (k) => `<div class="pk-col">${vis.map((c, at) => (at % 2 === k ? card(c, cs.indexOf(c), cs.length, at) : "")).join("")}</div>`;
    return `<div class="pk-grid">${col(0)}${col(1)}</div>`;
  }

  /* ---------- 개요 (보기 전용 — 준비물 자료에서 바로 계산, 따로 저장하지 않음) ---------- */
  const count = (xs) => { const done = xs.filter((x) => x.packed).length; return { done, all: xs.length, p: pct(done, xs.length) }; };
  const OWNER_COLOR = { groom: "#6485A4", bride: "#B58C91", both: "#A68B53" };
  function owners() {
    return `<section class="pk-owners" aria-label="담당자별 준비 현황">${OWNERS().map(([k, l]) => {
      const n = count(items().filter((x) => ownerOf(x) === k));
      return `<div class="pk-owner" data-owner="${k}" style="--pc:${OWNER_COLOR[k]}"><p class="pk-owner__name">${esc(l)}</p><p class="pk-owner__n">${n.done}/${n.all}</p><p class="pk-owner__pct">${n.p}<small>%</small></p>${bar(n.p)}</div>`;
    }).join("")}</section>`;
  }
  function byCat() {
    const cs = cats();
    return `<section class="pk-panel" aria-labelledby="pk-bycat"><header class="pk-panel__head"><h3 id="pk-bycat">분류별 준비 현황</h3></header>
      ${cs.length ? `<ul class="pk-bycat" role="list">${cs.map((c) => { const n = count(inCat(c)), sty = styleOf(c); return `<li data-cat="${esc(c)}" style="--pc:${sty.color}"><span class="pk-ic">${icon(sty.icon)}</span><span class="pk-bycat__name">${esc(c)}</span><span class="pk-bycat__n">${n.done}/${n.all}</span><span class="pk-bycat__pct">${n.p}%</span>${bar(n.p)}</li>`; }).join("")}</ul>` : `<p class="pk-empty">아직 분류가 없어요.</p>`}
    </section>`;
  }
  function todo() {
    const xs = cats().flatMap((c) => inCat(c).filter((x) => !x.packed).map((x) => [x, c]));
    return `<section class="pk-panel" aria-labelledby="pk-todo"><header class="pk-panel__head"><h3 id="pk-todo">미완료 준비물</h3><span class="pk-panel__n">${xs.length}개</span></header>
      ${xs.length ? `<ul class="pk-todo" role="list">${xs.slice(0, 6).map(([x, c]) => `<li data-todo="${esc(x.id)}">${illustration(x, c)}<div class="pk-todo__body"><p class="pk-todo__name">${esc(x.name)}${x.qty ? ` <span>${esc(qtyLabel(x.qty))}</span>` : ""}</p><p class="pk-todo__cat">${esc(c)}</p></div><span class="pk-own pk-own--${ownerOf(x)}">${esc(ownerLabel(ownerOf(x)))}</span></li>`).join("")}</ul>
      <a class="pk-btn pk-todo__all" href="${ctx.link("set")}" data-pk-todo-all>미완료 준비물 전체 보기</a>`
        : `<p class="pk-empty pk-empty--big">${items().length ? "모든 준비를 마쳤어요." : "아직 등록한 준비물이 없어요."}</p>`}
    </section>`;
  }
  // 영역별 화면(page-deck.js, v3.20): 개요 = 준비 현황 · 분류별 · 미완료, 준비물 설정 = 영역 하나
  const pg = (name, h, cls) => `<div class="pg-sec pk-pg ${cls}" data-pg-sec="${name}">${h}</div>`;
  const overview = () => pg("준비 현황", stats() + owners(), "pk-pg--stats") + pg("분류별 · 미완료", `<div class="pk-half">${byCat()}${todo()}</div>`, "pk-pg--half");
  const isSet = () => ctx.sub === "set";
  const html = () => (isSet() ? pg("준비물 설정", tools() + grid(), "pk-pg--set") : overview());
  function render(c) {
    ctx = c;
    const tabs = [["overview", "개요"], ["set", "준비물 설정"]].map(([k, l]) => `<a class="${k === ctx.sub ? "is-active" : ""}" href="${ctx.link(k)}"${k === ctx.sub ? ' aria-current="page"' : ""}>${l}</a>`).join("");
    return `<div class="pk-wrap"><div class="pk-top" data-pg-tabs><nav class="hm-viewtabs l3" aria-label="준비물 메뉴">${tabs}</nav>${isSet() ? `<button class="pk-btn pk-btn--navy" type="button" data-pk-cat-new>+ 분류 추가</button>` : ""}</div><div class="pk" data-pk data-sub="${ctx.sub}">${html()}</div></div>`;
  }

  /* ---------- 분류 추가 · 삭제 창 ---------- */
  function newCatDialog(done) {
    const trip = ctx.trip, used = cats().map((c) => styleOf(c).color);
    const usedTypes = new Set(cats().map((category) => legacyTypes.get(category) || category));
    const cur = { color: (COLORS.find(([v]) => !used.includes(v)) || COLORS[6])[0], icon: "box" };
    const dlg = JJ.overlay.dialog("bc pk-dlg", "pk-dlg-t", `<div class="bc-head"><h2 id="pk-dlg-t">분류 추가</h2><button class="bc-x" type="button" data-close aria-label="닫기"></button></div>
      <form data-f><div class="pk-dlg__name"><span class="pk-ic" data-prev></span><label class="visually-hidden" for="pk-cnew">분류 이름</label><input class="pk-in" id="pk-cnew" maxlength="30" placeholder="분류 이름" autocomplete="off"></div>
      <p class="bc-err" role="alert" data-err></p>
      <div class="pk-recommended"><span>추천 여행 준비물 유형</span><div>${Object.keys(recommendedByType).filter((type) => !usedTypes.has(type)).map((type) => `<button type="button" data-pk-preset="${esc(type)}">${esc(type)}</button>`).join("")}</div></div>
      <p class="bc-lab">아이콘</p><div class="pk-look__list" role="group" aria-label="아이콘" data-icons></div>
      <p class="bc-lab">색상</p><div class="pk-look__list" role="group" aria-label="색상" data-colors></div>
      <div class="bc-foot"><button class="bd-btn" type="button" data-close>취소</button><button class="bd-btn bc-go" type="submit">추가</button></div></form>`);
    const $ = (q) => dlg.querySelector(q);
    const draw = () => { const p = $("[data-prev]"); p.style.setProperty("--pc", cur.color); p.innerHTML = icon(cur.icon); $("[data-icons]").innerHTML = iconBtns(cur.icon, "data-i"); $("[data-colors]").innerHTML = colorBtns(cur.color, "data-c"); };
    draw();
    dlg.addEventListener("click", (e) => {
      const preset = e.target.closest("[data-pk-preset]");
      if (preset) {
        $("#pk-cnew").value = preset.dataset.pkPreset;
        $("#pk-cnew").focus();
        return;
      }
      const b = e.target.closest("[data-i], [data-c]");
      if (!b) return;
      const sel = b.dataset.i ? `[data-i="${b.dataset.i}"]` : `[data-c="${b.dataset.c}"]`;
      if (b.dataset.i) cur.icon = b.dataset.i; else cur.color = b.dataset.c;
      draw();
      $(sel).focus();
    });
    $("[data-f]").addEventListener("submit", (e) => {
      e.preventDefault();
      const name = $("#pk-cnew").value.trim().slice(0, 30);
      const err = !name ? "분류 이름을 적어 주세요." : cats().includes(name) ? "같은 이름의 분류가 있어요." : "";
      $("[data-err]").textContent = err;
      if (err) return $("#pk-cnew").focus();
      dlg.close();
      if (ctx.trip === trip) done(name, cur);
    });
    $("#pk-cnew").focus();
  }
  function delCatDialog(c, done) {
    const body = () => { const n = inCat(c).length; return n ? `<p>포함된 세부항목 <b>${n}개</b>도 함께 삭제되고 되돌릴 수 없어요.</p>` : "<p>포함된 세부항목이 없어요.</p>"; };
    let seen = body();
    const dlg = JJ.overlay.dialog("bc bc--del", "pk-del-t", `<div class="bc-head"><h2 id="pk-del-t">‘${esc(c)}’ 분류를 삭제할까요?</h2><button class="bc-x" type="button" data-close aria-label="닫기"></button></div><div data-body>${seen}</div>
      <div class="bc-foot"><button class="bd-btn" type="button" data-close autofocus>취소</button><button class="bd-btn bc-danger" type="button" data-go>분류 삭제</button></div>`);
    dlg.querySelector("[data-go]").addEventListener("click", () => {
      // 확인하는 사이 항목이 바뀌었으면 다시 확인
      if (body() !== seen) { seen = body(); dlg.querySelector("[data-body]").innerHTML = seen; JJ.toast("분류 내용이 바뀌었어요. 다시 확인해 주세요."); return; }
      dlg.close();
      done();
    });
  }

  /* ---------- 동작 ---------- */
  function mount(root, c) {
    ctx = { ...ctx, ...c };
    const s = st();
    let drag = null, stale = false;
    const wrap = () => root.querySelector(".pk-wrap");
    const box = () => root.querySelector("[data-pk]");
    const fkey = (f) => f.dataset.pkForm + ":" + f.dataset.key;
    const typing = () => { const ae = document.activeElement, b = box(); return !!(ae && b && b.contains(ae) && ae.matches('input[name]:not([type="radio"]), select')); };
    // 다시 그리기 (입력 중이던 값 · 커서 위치 유지)
    function paint(focusSel) {
      const b = box();
      if (!b) return;
      stale = false;
      const ae = document.activeElement;
      let keep = focusSel, pos = null;
      if (!keep && ae && b.contains(ae)) {
        if (ae.id) { keep = "#" + ae.id; pos = ae.selectionStart; }
        else if (ae.dataset.pkCheck) keep = `[data-pk-check="${CSS.escape(ae.dataset.pkCheck)}"]`;
        else if ("pkUndone" in ae.dataset) keep = "[data-pk-undone]";
        else if (ae.dataset.pkOwner != null) keep = `[data-pk-owner="${ae.dataset.pkOwner}"]`;
        else if (ae.dataset.pkColor) keep = `[data-pk-color="${ae.dataset.pkColor}"]`;
        else if (ae.dataset.pkIcon) keep = `[data-pk-icon="${ae.dataset.pkIcon}"]`;
      }
      const draft = {};
      b.querySelectorAll("[data-pk-form]").forEach((f) => { if (!f.closest(".motion-ghosts")) draft[fkey(f)] = new FormData(f); }); // 닫히는 중인 양식의 잔상은 제외
      JJ.motion.swap(b, () => {
        b.innerHTML = html();
        b.querySelectorAll("[data-pk-form]").forEach((f) => {
          const d = draft[fkey(f)];
          if (d) for (const [k, v] of d) f.elements[k].value = v;
          updatePreview(f);
        });
      });
      const el = keep && b.querySelector(keep);
      if (el) { el.focus({ preventScroll: true }); if (pos != null) el.setSelectionRange(pos, pos); }
    }
    const openForm = (type, key, sel) => { s.form = { type, key }; paint(sel); };
    const closeForm = () => { const f = s.form; s.form = null; paint(f && f.type === "add" ? `[data-pk-add="${CSS.escape(f.key)}"]` : null); };
    const arm = (el, txt) => { if (el.classList.contains("is-armed")) return true; const back = el.innerHTML; el.classList.add("is-armed"); el.textContent = txt; setTimeout(() => { el.classList.remove("is-armed"); el.innerHTML = back; }, 4000); return false; };
    const reveal = (cat) => { const el = root.querySelector(`[data-pk-card="${CSS.escape(cat)}"] .pk-card__foot`); if (el) el.scrollIntoView({ block: "nearest" }); };

    const onClick = (e) => {
      const all = e.target.closest("[data-pk-todo-all]");
      if (all && box() && box().contains(all)) { s.owner = ""; s.undone = true; s.form = null; return; } // 이동은 링크(라우터)가 — 설정 화면의 「미완료만 보기」를 켜 둠
      const el = e.target.closest("button");
      if (!el || !wrap() || !wrap().contains(el)) return;
      const d = el.dataset;
      if (d.pkRecommend) {
        const form = el.closest("form");
        const entry = itemByKey.get(d.pkRecommend);
        if (!entry || !form) return;
        const input = form.elements.name;
        input.value = entry.label;
        closeSuggestions(input);
        updatePreview(form);
        input.focus();
        return;
      }
      if ("pkCatNew" in d) return newCatDialog((name, v) => {
        s.owner = ""; s.undone = false; s.form = { type: "add", key: name };
        saveCats([...cats(), name], withStyle(name, v));
        paint("#pk-n"); reveal(name);
        JJ.toast(`「${name}」 분류를 만들었어요.`);
      });
      if (d.pkOwner != null) { s.owner = d.pkOwner; return paint(); }
      if ("pkCancel" in d) return closeForm();
      if (d.pkCatForm) {
        openForm(d.pkCatForm, d.cat, { name: "#pk-cn", color: '[data-pk-color][aria-pressed="true"]', icon: '[data-pk-icon][aria-pressed="true"]' }[d.pkCatForm]);
        if (d.pkCatForm === "name") { const i = root.querySelector("#pk-cn"); if (i) i.select(); }
        return;
      }
      if (d.pkColor || d.pkIcon) {
        const cat = el.closest("[data-pk-card]").dataset.pkCard;
        return saveCats(cats(), withStyle(cat, d.pkColor ? { color: d.pkColor } : { icon: d.pkIcon }));
      }
      if (d.pkCatMove) {
        const cs = cats(), i = cs.indexOf(d.cat), j = i + Number(d.pkCatMove);
        if (i < 0 || j < 0 || j >= cs.length) return;
        [cs[i], cs[j]] = [cs[j], cs[i]];
        return saveCats(cs);
      }
      if (d.pkCatDel) return delCatDialog(d.pkCatDel, () => {
        const cat = d.pkCatDel, xs = inCat(cat);
        s.form = null;
        saveCats(cats().filter((k) => k !== cat));
        T().bulk(ctx.trip, removeOps(xs));
        s.fold.delete(cat); keepFold();
        JJ.toast("분류를 삭제했어요.");
      });
      if (d.pkFold) { if (s.fold.has(d.pkFold)) s.fold.delete(d.pkFold); else s.fold.add(d.pkFold); keepFold(); return paint(); }
      if (d.pkPick) return JJ.hmPackPicker.open({
        cat: d.pkPick, ownerOf, ownerPick, illustration, qtyLabel, sameName: catalogName,
        items: () => inCat(d.pkPick),
        save: (xs) => { // 담당자 · 수량까지 정한 준비물을 한 번에 저장 (id 가 있으면 합산한 기존 항목)
          let o = maxOrder();
          T().bulk(ctx.trip, xs.map((x, i) => ({ coll: "packing", item: x.id ? x : { id: T().newId("pa") + i.toString(36), category: d.pkPick, packed: false, memo: "", ...x, order: (o += 1) } })));
          if (!saved().includes(d.pkPick)) saveCats(cats());
          JJ.toast(`준비물 ${xs.length}개를 저장했어요.${xs.some((x) => !shown(x)) ? " 지금 필터에서는 일부가 보이지 않아요." : ""}`);
        },
      });
      if (d.pkAdd) { openForm("add", d.pkAdd, "#pk-n"); return reveal(d.pkAdd); }
      if (d.pkEdit) return openForm("edit", d.pkEdit, "#pk-n");
      if (d.pkDel) { if (!arm(el, "한 번 더")) return; const x = T().get(ctx.trip, "packing", d.pkDel); if (x) T().bulk(ctx.trip, removeOps([x])); return; }
      if (d.pkMove) { const x = T().get(ctx.trip, "packing", d.id); if (x) T().move(ctx.trip, "packing", x.id, Number(d.pkMove), (y) => (y.category || "기타") === (x.category || "기타")); }
    };
    const updatePreview = (form) => {
      const preview = form.querySelector("[data-pk-preview]");
      if (!preview) return;
      const category = form.elements.category?.value || form.dataset.key;
      preview.outerHTML = illustration({ name: form.elements.name.value }, category, true);
    };
    const closeSuggestions = (input) => {
      input.form.querySelector(".pk-suggestions").hidden = true;
      input.setAttribute("aria-expanded", "false");
      input.removeAttribute("aria-activedescendant");
    };
    const drawSuggestions = (input) => {
      const form = input.form;
      const category = form.elements.category?.value || form.dataset.key;
      const choices = artwork.suggest(input.value, category);
      const list = form.querySelector(".pk-suggestions");
      list.innerHTML = choices.map((item, i) => `<li id="pk-suggestion-${i}" role="option" aria-selected="false" data-pk-suggestion="${esc(item.label)}">${esc(item.label)}<small>${esc(item.category)}</small></li>`).join("");
      list.hidden = !choices.length;
      input.setAttribute("aria-expanded", String(!!choices.length));
      input.removeAttribute("aria-activedescendant");
    };
    const chooseSuggestion = (input, option) => {
      input.value = option.dataset.pkSuggestion;
      closeSuggestions(input);
      updatePreview(input.form);
    };
    const onSuggestion = (e) => {
      const option = e.target.closest("[data-pk-suggestion]");
      if (option && box()?.contains(option)) chooseSuggestion(option.closest("form").elements.name, option);
    };
    const onSuggestionDown = (e) => {
      if (e.target.closest("[data-pk-suggestion]")) e.preventDefault();
    };
    const onInput = (e) => {
      if (e.target.name === "name" || e.target.name === "category") {
        const form = e.target.closest("[data-pk-form]");
        if (form) updatePreview(form);
        if (e.target.id === "pk-n" && !e.isComposing) drawSuggestions(e.target);
      }
    };
    const onChange = (e) => {
      const t = e.target;
      if (!box() || !box().contains(t)) return;
      if (t.dataset.pkCheck) { const x = T().get(ctx.trip, "packing", t.dataset.pkCheck); if (x) T().put(ctx.trip, "packing", { ...x, packed: t.checked }); return; }
      if ("pkUndone" in t.dataset) { s.undone = t.checked; paint(); }
    };
    const onSubmit = (e) => {
      const f = e.target;
      if (!box() || !box().contains(f) || !f.dataset.pkForm) return;
      e.preventDefault();
      const type = f.dataset.pkForm, key = f.dataset.key, g = (n) => f.elements[n].value.trim();
      const typedName = g("name");
      const category = f.elements.category?.value || key;
      const previousName = type === "edit" ? T().get(ctx.trip, "packing", key)?.name : null;
      const name = type === "name" || typedName === previousName ? typedName
        : artwork.exactName(typedName, category)?.label || typedName;
      if (!name) { JJ.toast(type === "name" ? "분류 이름을 적어 주세요." : "준비물명을 적어 주세요."); f.elements.name.focus(); return; }
      if (type === "add") {
        const qty = g("qty");
        s.lastOwner = g("owner") || "both";
        s.form = null;
        T().put(ctx.trip, "packing", { category: key, name, qty, owner: s.lastOwner, packed: false, memo: "", order: maxOrder() + 1 });
        if (!saved().includes(key)) saveCats(cats()); // 세부항목에만 있던 분류는 목록에도 등록
        paint(`[data-pk-add="${CSS.escape(key)}"]`); // 버튼에 커서를 두어 Enter 로 이어서 추가
        if (s.owner && s.owner !== s.lastOwner) JJ.toast("저장했어요. 지금 담당자 필터에서는 보이지 않아요.");
        return;
      }
      if (type === "edit") {
        const x = T().get(ctx.trip, "packing", key);
        s.form = null;
        if (!x) { paint(); JJ.toast("이미 삭제된 항목이에요."); return; }
        const cat = g("category"), moved = cat !== (x.category || "기타");
        T().put(ctx.trip, "packing", { ...x, name, qty: g("qty"), owner: g("owner"), memo: g("memo"), category: cat, ...(moved ? { order: maxOrder() + 1 } : {}) });
        paint();
        if (moved) JJ.toast(`「${cat}」(으)로 옮겼어요.`);
        return;
      }
      // 분류 이름 변경
      if (name !== key && cats().includes(name)) { JJ.toast("같은 이름의 분류가 있어요."); return; }
      s.form = null;
      if (name !== key && cats().includes(key)) {
        const xs = inCat(key), sty = withStyle(name, styleOf(key)); // 색 · 아이콘은 그대로 이어감
        if (s.fold.has(key)) { s.fold.delete(key); s.fold.add(name); keepFold(); }
        saveCats(cats().map((k) => (k === key ? name : k)), sty);
        T().bulk(ctx.trip, xs.map((x) => ({ coll: "packing", item: { ...x, category: name } })));
      }
      paint();
    };
    const onKey = (e) => {
      if (e.isComposing || e.keyCode === 229) return;
      const input = e.target;
      if (input.id === "pk-n" && input.getAttribute("aria-expanded") === "true") {
        const options = [...input.form.querySelectorAll("[data-pk-suggestion]")];
        const active = options.findIndex((option) => option.id === input.getAttribute("aria-activedescendant"));
        if (e.key === "Escape") {
          e.preventDefault();
          e.stopPropagation();
          closeSuggestions(input);
          return;
        }
        if (e.key === "Enter" && active >= 0) {
          e.preventDefault();
          chooseSuggestion(input, options[active]);
          return;
        }
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
          e.preventDefault();
          const next = e.key === "ArrowDown" ? (active + 1) % options.length : (active <= 0 ? options.length - 1 : active - 1);
          options.forEach((option, i) => option.setAttribute("aria-selected", String(i === next)));
          input.setAttribute("aria-activedescendant", options[next].id);
          options[next].scrollIntoView({ block: "nearest" });
          return;
        }
      }
      if (e.key === "Escape" && s.form && box()?.contains(input)) closeForm();
    };

    // 끌어서 놓기 (마우스): 카드 머리 = 분류 순서, 세부항목 = 순서 · 다른 분류로. 터치는 「분류 관리」 · 수정의 위로 · 아래로
    const onDragStart = (e) => {
      const t = e.target.nodeType === 1 ? e.target : e.target.parentElement;
      if (!t || !box() || !box().contains(t)) return;
      const it = t.closest("[data-pk-item]");
      const hd = !it && t.closest('.pk-card__head[draggable="true"]');
      if (!it && !hd) return;
      const el = it || hd.parentElement;
      drag = it ? { type: "item", id: it.dataset.pkItem } : { type: "cat", cat: el.dataset.pkCard };
      e.dataTransfer.effectAllowed = "move";
      try { e.dataTransfer.setData("text/plain", drag.id || drag.cat); if (hd) { const r = el.getBoundingClientRect(); e.dataTransfer.setDragImage(el, e.clientX - r.left, e.clientY - r.top); } } catch (ex) {}
      setTimeout(() => el.classList.add("is-dragging"));
    };
    const clearMarks = () => root.querySelectorAll(".pk-drop-before, .pk-drop-after, .pk-drop-in").forEach((x) => x.classList.remove("pk-drop-before", "pk-drop-after", "pk-drop-in"));
    const isAfter = (el, e) => { const r = el.getBoundingClientRect(); return e.clientY > r.top + r.height / 2; };
    const onDragOver = (e) => {
      const cd = drag && e.target.closest("[data-pk-card]");
      if (!cd) return;
      e.preventDefault();
      clearMarks();
      const mark = (el) => el.classList.add(isAfter(el, e) ? "pk-drop-after" : "pk-drop-before");
      if (drag.type === "cat") { if (cd.dataset.pkCard !== drag.cat) mark(cd); return; }
      const it = e.target.closest("[data-pk-item]");
      if (it) { if (it.dataset.pkItem !== drag.id) mark(it); } else cd.classList.add("pk-drop-in");
    };
    const onDrop = (e) => {
      const cd = drag && e.target.closest("[data-pk-card]");
      if (!cd) return;
      e.preventDefault();
      clearMarks();
      const d0 = drag; drag = null;
      if (d0.type === "cat") {
        if (cd.dataset.pkCard === d0.cat) return;
        const cs = cats().filter((k) => k !== d0.cat);
        cs.splice(cs.indexOf(cd.dataset.pkCard) + (isAfter(cd, e) ? 1 : 0), 0, d0.cat);
        return saveCats(cs);
      }
      const x = T().get(ctx.trip, "packing", d0.id), cat = cd.dataset.pkCard;
      const it = e.target.closest("[data-pk-item]");
      if (!x || (it && it.dataset.pkItem === x.id)) return;
      const g = inCat(cat).filter((y) => y.id !== x.id);
      const at = it ? g.findIndex((y) => y.id === it.dataset.pkItem) + (isAfter(it, e) ? 1 : 0) : g.length;
      const lo = at ? g[at - 1].order || 0 : null, hi = at < g.length ? g[at].order || 0 : null;
      const order = lo == null && hi == null ? maxOrder() + 1 : lo == null ? hi - 1 : hi == null ? lo + 1 : (lo + hi) / 2;
      const next = { ...x, category: cat, order };
      if (lo != null && hi != null && !(order > lo && order < hi)) { // 순서 값이 겹쳐 사이에 넣을 수 없으면 그 분류만 다시 번호 매김
        g.splice(at, 0, next);
        T().bulk(ctx.trip, g.map((y, i) => ({ coll: "packing", item: { ...y, order: i + 1 } })));
      } else T().put(ctx.trip, "packing", next);
      if (cat !== (x.category || "기타")) JJ.toast(`「${cat}」(으)로 옮겼어요.`);
    };
    const onDragEnd = () => { drag = null; clearMarks(); root.querySelectorAll(".pk .is-dragging").forEach((x) => x.classList.remove("is-dragging")); if (stale) paint(); };

    // 데이터가 바뀌면 (내 저장 · 상대방 저장 · 동기화) 이 영역만 다시 그림. 글자를 입력 중(한글 조합)이거나 끄는 중이면 끝난 뒤에
    const onData = () => { if (drag || typing()) { stale = true; return; } paint(); };
    const onBlur = (e) => {
      if (e.target.id === "pk-n") closeSuggestions(e.target);
      setTimeout(() => { if (stale && !drag && !typing()) paint(); }, 400);
    };

    const on = [["click", onClick], ["click", onSuggestion], ["mousedown", onSuggestionDown], ["change", onChange], ["input", onInput], ["compositionend", onInput], ["submit", onSubmit], ["keydown", onKey], ["focusout", onBlur], ["dragstart", onDragStart], ["dragover", onDragOver], ["drop", onDrop], ["dragend", onDragEnd]];
    on.forEach(([k, f]) => root.addEventListener(k, f));
    const onImageError = ({ target }) => {
      if (!target.matches?.(".pk-illustration img")) return;
      target.remove();
    };
    root.addEventListener("error", onImageError, true);
    document.addEventListener("jj:travel", onData);
    return () => {
      s.form = null;
      on.forEach(([k, f]) => root.removeEventListener(k, f));
      root.removeEventListener("error", onImageError, true);
      document.removeEventListener("jj:travel", onData);
    };
  }

  return { render, mount };
})();
