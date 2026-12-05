/**
 * 조안코안 › 컬렉션 (2026-12-04) — 완성작품 수량 · 목적별 배정, 같은 작품 컬렉션 카드, 꽃이 피어나는 장식, 등록 축하
 * ---------------------------------------------------------
 *   JJ.knitCollect.qty(box, { qty, alloc, gift, id })  제작 수량(0부터) → 1개면 목적 하나 고르기, 2개 이상이면 목적별 수량 · 배정 막대
 *        → { value() { qty, alloc, purpose, gift }, problem() 알림 { title, text, el } | null, state() · restore(s) 임시 저장, prefer(목적) }
 *   JJ.knitCollect.card(g, h)       컬렉션 카드 (같은 작품 묶음 하나 = 카드 하나). h: views/knit.js 의 조각 { face }
 *   JJ.knitCollect.count(n, key)    「n개 완성」 + 작은 꽃 그림 (×n 같은 게임식 표기는 쓰지 않음)
 *   JJ.knitCollect.garden()         컬렉션 위 요약 「차곡차곡 피어나는 조안이의 뜨개일기」: 작품 종류 · 완성한 작품 · 전한 선물
 *   JJ.knitCollect.summary(g, edit) 작품 상세의 누적 수량 · 목적별 수량 · 전한 선물 · 좋아하는 작품
 *   JJ.knitCollect.frame(단계)      작품 상세 대표 사진 둘레의 장식 (사진 밖에만)
 *   JJ.knitCollect.cheer(openDlg, c) 등록 축하 (c: { key, before, after, photo, name }) — 3 · 5 · 10개처럼 새 단계에 닿으면 특별한 연출
 *   JJ.knitCollect.grow(root)       지난번보다 꽃 단계가 오른 카드만 한 번 피어나게 (마지막으로 본 수량은 이 기기에)
 * 단계 기준은 JJ.knit.BLOOM (1 · 3 · 5 · 10개). 장식 그림은 assets/img/knit/bloom (사용자 시안에서 딴 투명 그림, 그 폴더의 README)
 * 단계 이름(등급)은 화면에 보이지 않음. 사진 위에는 장식을 두지 않음
 */
window.JJ = window.JJ || {};

JJ.knitCollect = (function () {
  const D = () => JJ.knit, P = () => JJ.knitParts;
  const esc = (v) => JJ.esc(v == null ? "" : String(v));
  const num = (n) => JJ.num(n);
  const VER = "1";
  const art = (name, cls, style) => `<img class="kl-a ${cls || ""}" src="assets/img/knit/bloom/${name}.webp?v=${VER}" alt="" aria-hidden="true" draggable="false" decoding="async"${style ? ` style="${style}"` : ""}>`;
  const AIM_COLOR = { me: "#EBC6D2", gift: "#D3C8EC", junho: "#BFD7EA" }; // 블러시 · 라벤더 · 파우더 블루 (이 메뉴에서만)
  const aims = () => P().PURPOSES.filter(([k]) => D().AIMS.includes(k)); // [키, 이름] — 이름은 예전 그대로
  const aimName = (k) => P().purposeName(k);
  const ICON = ["sprout", "tulips", "cluster", "wreath"]; // 「n개 완성」 옆 작은 그림 (단계별)

  /* ---------- 글 ---------- */
  const KO = ["", "한", "두", "세", "네", "다섯", "여섯", "일곱", "여덟", "아홉", "열"];
  // 정성 문구는 등록 축하 · 작품 상세에서만 (카드에는 숫자만)
  const care = (n) => (n === 1 ? "첫 번째 정성" : n <= 10 ? `${KO[n]} 번의 정성` : `${num(n)}번의 정성`);
  // 「나를 위해 2 · 선물용 1」 (목적을 정하지 않은 예전 기록은 빈 글)
  const aimsText = (a) => aims().filter(([k]) => a[k]).map(([k, l]) => `${l} ${num(a[k])}`).join(" · ");

  /* ---------- 제작 수량 · 목적 ---------- */
  const step = (name, v, label, o = {}) => `<div class="kl-step${o.small ? " kl-step--s" : ""}"><button type="button" data-kstep="-1" data-kfor="${name}" aria-label="${label} 하나 줄이기">−</button><input class="sm-in" ${o.id ? `id="${o.id}" ` : ""}name="${name}" type="number" min="0" max="9999" inputmode="numeric" value="${v}" aria-label="${label}"><button type="button" data-kstep="1" data-kfor="${name}" aria-label="${label} 하나 늘리기">+</button></div>`;
  const clamp = (v, hi) => Math.min(hi, Math.max(0, Math.floor(Number(v)) || 0));

  function qty(box, o = {}) {
    const id = o.id || "kl-qty", a0 = { ...(o.alloc || {}) };
    const s = { qty: clamp(o.qty, 9999), one: "", multi: {}, lost: false };
    D().AIMS.forEach((k) => { if (a0[k]) s.multi[k] = a0[k]; });
    if (s.qty === 1) s.one = Object.keys(s.multi)[0] || "";
    const g = o.gift || {};
    let mode = -1; // 0 · 1 · 2(여러 개)

    const sum = () => D().AIMS.reduce((t, k) => t + (s.multi[k] || 0), 0);
    const alloc = () => (s.qty === 1 ? (s.one ? { [s.one]: 1 } : {}) : s.qty > 1 ? Object.fromEntries(Object.entries(s.multi).filter(([, n]) => n > 0)) : {});
    const giftCount = () => alloc().gift || 0;

    box.innerHTML = `<section class="kl-q" data-kq>
      <div class="kl-q__top"><label class="sm-lab kn-lab" for="${id}">제작 수량 <em class="kn-req">필수</em></label>${step("kqty", s.qty, "제작 수량", { id })}</div>
      <div class="kl-q__body" data-kq-body></div>
      <details class="kl-gift" data-kgift${giftHas(g) ? " open" : ""} hidden><summary>선물의 추억 <small>선택</small></summary>
        <div class="kl-gift__in">
          <div class="kn-two"><div class="sm-f"><label class="sm-lab" for="${id}-gto">누구에게</label><input class="sm-in" id="${id}-gto" name="giftTo" maxlength="60" value="${esc(g.to)}" autocomplete="off"></div>
          <div class="sm-f"><label class="sm-lab" for="${id}-gdate">선물한 날짜</label><input class="sm-in" id="${id}-gdate" name="giftDate" type="date" value="${esc(g.date)}"></div></div>
          <div class="kl-gift__n"><span class="sm-lab">전한 수량</span>${step("giftN", given0(g), "전한 수량", { small: true })}<small data-kgift-of></small></div>
          <div class="sm-f"><label class="sm-lab" for="${id}-gnote">짧은 메시지 · 추억</label><input class="sm-in" id="${id}-gnote" name="giftNote" maxlength="500" value="${esc(g.note)}" autocomplete="off"></div>
        </div></details>
    </section>`;
    const root = box.querySelector("[data-kq]"), body = root.querySelector("[data-kq-body]"), gift = root.querySelector("[data-kgift]");
    const input = (name) => root.querySelector(`input[name="${name}"]`);

    function bodyHtml(m) {
      if (m === 0) return `<p class="kl-q__hint">${art("sprout", "kl-q__sprout")}<span><b>몇 개를 완성했나요?</b>수량을 정하면 제작 목적을 고를 수 있어요.</span></p>`;
      if (m === 1) return `<div class="kl-q__h"><span class="sm-lab kn-lab">제작 목적</span>${s.lost ? '<small class="kl-q__note">목적을 다시 골라 주세요</small>' : ""}</div>
        <div class="kn-purp kl-aims1" role="group" aria-label="제작 목적">${aims().map(([k, l]) => `<button type="button" data-kaim="${k}" aria-pressed="${s.one === k}"><i style="background:${AIM_COLOR[k]}"></i>${l}</button>`).join("")}</div>`;
      return `<div class="kl-q__h"><span class="sm-lab kn-lab">제작 목적</span><small class="kl-q__state" data-kq-state aria-live="polite"></small></div>
        <div class="kl-bar" data-kq-bar aria-hidden="true">${aims().map(([k]) => `<span data-k="${k}" style="background:${AIM_COLOR[k]}"></span>`).join("")}<span data-k="" class="is-left"></span></div>
        <ul class="kl-aims" role="list">${aims().map(([k, l]) => `<li><span class="kl-aims__name"><i style="background:${AIM_COLOR[k]}"></i>${l}</span>${step("kaim-" + k, s.multi[k] || 0, `${l} 수량`, { small: true })}</li>`).join("")}</ul>`;
    }
    // 여러 개일 때 숫자 · 막대만 고침 (입력 중인 칸은 그대로)
    function meter() {
      if (mode !== 2) return;
      const t = sum(), left = Math.max(0, s.qty - t);
      body.querySelectorAll("[data-kq-bar] span").forEach((el) => { const n = el.dataset.k ? s.multi[el.dataset.k] || 0 : left; el.style.flexGrow = n; el.classList.toggle("is-zero", !n); });
      const st = body.querySelector("[data-kq-state]");
      st.innerHTML = t > s.qty ? `<b class="is-over">${num(t - s.qty)}개가 많아요</b>` : `<b${t === s.qty ? ' class="is-ok"' : ""}>${num(t)}</b> / ${num(s.qty)}`;
      aims().forEach(([k]) => { const up = body.querySelector(`[data-kstep="1"][data-kfor="kaim-${k}"]`), dn = body.querySelector(`[data-kstep="-1"][data-kfor="kaim-${k}"]`); if (up) up.disabled = t >= s.qty; if (dn) dn.disabled = !(s.multi[k] > 0); });
    }
    function giftSync() {
      const n = giftCount(), on = n > 0;
      if (gift.hidden === on) JJ.motion.resize(root, () => { gift.hidden = !on; });
      const gi = input("giftN");
      if (Number(gi.value) > n) gi.value = n; // 선물용 수량보다 많이 전할 수는 없음
      gi.max = n;
      root.querySelector("[data-kgift-of]").textContent = on ? `선물용 ${num(n)}개 중` : "";
    }
    function paint(force) {
      const m = s.qty === 0 ? 0 : s.qty === 1 ? 1 : 2;
      if (m !== mode || force) {
        const was = mode;
        mode = m;
        const fill = () => { body.innerHTML = bodyHtml(m); body.dataset.mode = m; };
        if (was < 0) fill(); else JJ.motion.resize(root, () => JJ.motion.swap(body, fill)); // 영역이 열리고 닫힐 때 높이가 이어지게
      }
      input("kqty").value = s.qty;
      root.querySelector('[data-kstep="-1"][data-kfor="kqty"]').disabled = s.qty <= 0;
      meter();
      giftSync();
    }
    function setQty(n) {
      const was = s.qty;
      s.qty = clamp(n, 9999);
      if (s.qty === 1 && was !== 1) { // 여러 목적이 있던 것을 1개로: 하나뿐이면 그 목적, 아니면 다시 고르기 (여러 개 배정은 지우지 않고 기억)
        const used = Object.keys(s.multi).filter((k) => s.multi[k] > 0);
        if (used.length === 1) { s.one = used[0]; s.lost = false; }
        else if (used.length > 1) { s.one = ""; s.lost = true; }
      }
      if (s.qty > 1 && was <= 1 && s.one && !sum()) s.multi = { [s.one]: 1 }; // 하나 고른 목적은 이어서
      paint(mode !== (s.qty === 0 ? 0 : s.qty === 1 ? 1 : 2) || (s.qty === 1 && was !== 1));
    }

    root.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b || !root.contains(b)) return;
      if (b.dataset.kstep) {
        e.preventDefault();
        const name = b.dataset.kfor, d = Number(b.dataset.kstep);
        if (name === "kqty") setQty(s.qty + d);
        else if (name === "giftN") { const i = input("giftN"); i.value = clamp(Number(i.value) + d, giftCount()); }
        else { const k = name.slice(5); s.multi[k] = clamp((s.multi[k] || 0) + d, 9999); input(name).value = s.multi[k]; meter(); giftSync(); }
        input(name).dispatchEvent(new Event("input", { bubbles: true }));
      } else if (b.dataset.kaim) {
        s.one = s.one === b.dataset.kaim ? "" : b.dataset.kaim;
        s.lost = false;
        s.multi = s.one ? { [s.one]: 1 } : {};
        const note = body.querySelector(".kl-q__note");
        if (note) note.remove();
        const g2 = body.querySelector(".kl-aims1");
        JJ.motion.swap(g2, () => g2.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.kaim === s.one))));
        giftSync();
      }
    });
    root.addEventListener("input", (e) => {
      const t = e.target, name = t.name || "";
      if (name === "kqty" && e.isTrusted) { if (t.value === "") return; setQty(t.value); }
      else if (name.startsWith("kaim-") && e.isTrusted) { s.multi[name.slice(5)] = clamp(t.value, 9999); meter(); giftSync(); }
    });
    root.addEventListener("change", (e) => { if (e.target.name === "kqty") setQty(e.target.value); if (e.target.name === "giftN") e.target.value = clamp(e.target.value, giftCount()); });
    paint();

    return {
      value() {
        const a = alloc(), n = giftCount();
        const gv = n ? { to: input("giftTo").value.trim(), date: input("giftDate").value, note: root.querySelector('[name="giftNote"]').value.trim(), n: clamp(input("giftN").value, n) } : null;
        return { qty: s.qty, alloc: a, purpose: D().mainAim(a), gift: gv };
      },
      // 등록할 수 없는 상태면 알림 내용
      problem() {
        const t = sum();
        if (s.qty < 1) return { title: "제작 수량을 정해 주세요.", text: "완성한 개수를 1개 이상으로 정해 주세요.", el: input("kqty") };
        if (s.qty === 1 && !s.one) return { title: "제작 목적을 골라 주세요.", text: "누구를 위해 만들었는지 하나를 골라 주세요.", el: body.querySelector("[data-kaim]") };
        if (s.qty > 1 && t < s.qty) return { title: "아직 정하지 않은 수량이 있어요.", text: `${num(s.qty - t)}개의 제작 목적을 정해 주세요.`, el: body.querySelector('[data-kstep="1"]:not(:disabled)') || input("kqty") };
        if (s.qty > 1 && t > s.qty) return { title: "목적별 수량이 많아요.", text: `전체 ${num(s.qty)}개보다 ${num(t - s.qty)}개 많아요. 목적별 수량을 줄이거나 전체 수량을 늘려 주세요.`, el: input("kqty") };
        const d = input("giftDate").value;
        if (giftCount() && d && (!D().isDay(d) || d > D().today())) return { title: "날짜를 확인해 주세요.", text: "선물한 날짜는 오늘까지 고를 수 있어요.", el: input("giftDate") };
        return null;
      },
      state: () => ({ ...s, multi: { ...s.multi }, giftTo: input("giftTo").value, giftDate: input("giftDate").value, giftNote: root.querySelector('[name="giftNote"]').value, giftN: input("giftN").value, giftOpen: gift.open }),
      restore(x) {
        if (!x) return;
        Object.assign(s, { qty: clamp(x.qty, 9999), one: x.one || "", multi: { ...(x.multi || {}) }, lost: !!x.lost });
        mode = -1; paint();
        ["giftTo", "giftDate", "giftN"].forEach((k) => { if (x[k] != null) input(k).value = x[k]; });
        if (x.giftNote != null) root.querySelector('[name="giftNote"]').value = x.giftNote;
        gift.open = !!x.giftOpen;
        giftSync();
      },
      prefer(k) { if (!s.one && D().AIMS.includes(k)) { s.one = k; if (mode === 1) paint(true); } },
      snapshot: () => JSON.stringify([s.qty, s.one, s.multi, input("giftTo").value, input("giftDate").value, root.querySelector('[name="giftNote"]').value, input("giftN").value]),
    };
  }
  const giftHas = (g) => !!(g && (g.to || g.date || g.note || g.n));
  const given0 = (g) => (g && g.n != null ? clamp(g.n, 9999) : g && g.date ? 1 : 0);

  /* ---------- 카드 장식 ---------- */
  // 같은 그림이 똑같이 반복되지 않게 작품마다 좌우 · 기울기를 조금씩 다르게
  const hash = (s) => [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
  function decor(stage, key) {
    const h = hash(key), flip = h % 2 ? " is-flip" : "", tilt = ((h >> 3) % 9) - 4;
    const parts = [
      [art("sprout", "kl-d kl-d--sprout")],
      [art("buds", "kl-d kl-d--buds")],
      [art("bow", "kl-d kl-d--bow"), art("buds", "kl-d kl-d--buds"), art("posy", "kl-d kl-d--posy"), art("tulip", "kl-d kl-d--petal")],
      [art("ribbon", "kl-d kl-d--ribbon"), art("cluster", "kl-d kl-d--cluster"), art("posy", "kl-d kl-d--posy"), art("butterfly", "kl-d kl-d--fly"), art("tulip", "kl-d kl-d--petal"), art("tulips", "kl-d kl-d--side")], // 햇살 · 진주빛은 CSS (사진 뒤)
    ][stage];
    return `<span class="kl-deco${flip}" style="--tilt:${tilt}deg" aria-hidden="true">${parts.join("")}</span>`;
  }
  const count = (n, key) => { const s = D().bloomOf(n); return `<span class="kl-count kl-count--${s}" data-kgrow="${esc(key)}" data-n="${n}">${art(ICON[s], "kl-count__i")}<span>${num(n)}개 완성</span></span>`; };

  // h.face(작품) → 사진 (views/knit.js)
  function card(g, h) {
    const s = D().bloomOf(g.pieces), w = g.rep;
    // 여러 번에 걸쳐 만든 작품은 카드 뒤에 종이가 겹쳐 보임(is-stack)
    return `<li class="kl-item${g.n > 1 ? " is-stack" : ""}" data-flip="${esc(g.key)}"><button class="kl-card kl--s${s}" type="button" data-work="${esc(g.last.id)}" aria-label="${esc(w.name)}, ${num(g.pieces)}개 완성${g.fav ? ", 좋아하는 작품" : ""}">
      ${decor(s, g.key)}
      <span class="kl-pic">${h.face(w)}</span>
      <span class="kl-name">${g.fav ? `${art("tulip", "kl-fav")}` : ""}<span>${esc(w.name)}</span></span>
      ${count(g.pieces, g.key)}
    </button></li>`;
  }

  /* ---------- 작품 상세 ---------- */
  // edit: 좋아하는 작품 버튼을 누를 수 있음 (전체개요에서 연 상세는 보기만)
  function summary(g, edit) {
    const t = g.pieces, a = g.alloc, set = D().AIMS.reduce((x, k) => x + (a[k] || 0), 0), s = D().bloomOf(t);
    const bar = aims().map(([k]) => (a[k] ? `<span style="flex-grow:${a[k]};background:${AIM_COLOR[k]}"></span>` : "")).join("") + (t > set ? `<span class="is-left" style="flex-grow:${t - set}"></span>` : "");
    return `<section class="kl-sum kl--s${s}" aria-label="이 작품의 기록">
      <div class="kl-sum__top"><div><p class="kl-sum__care">${art(ICON[s], "kl-sum__i")}${care(t)}</p><p class="kl-sum__n"><b>${num(t)}</b>개 완성${g.n > 1 ? `<small>${num(g.n)}번에 걸쳐</small>` : ""}</p></div>
        ${edit ? `<button class="kl-favbtn" type="button" data-fav aria-pressed="${g.fav}">${art("tulip")}<span>좋아하는 작품</span></button>` : g.fav ? `<span class="kl-favbtn is-static">${art("tulip")}<span>좋아하는 작품</span></span>` : ""}</div>
      <div class="kl-bar kl-bar--sum" aria-hidden="true">${bar}</div>
      <ul class="kl-sum__aims" role="list">${aims().map(([k, l]) => (a[k] ? `<li><i style="background:${AIM_COLOR[k]}"></i>${l}<b>${num(a[k])}개</b></li>` : "")).join("")}${t > set ? `<li><i class="is-left"></i>목적 미정<b>${num(t - set)}개</b></li>` : ""}${g.given ? `<li class="kl-sum__given">${art("bow")}전한 선물<b>${num(g.given)}개</b></li>` : ""}</ul>
    </section>`;
  }
  /* ---------- 컬렉션 위 요약: 차곡차곡 피어나는 조안이의 뜨개일기 ---------- */
  function garden() {
    const gs = D().groups();
    if (!gs.length) return "";
    const all = gs.reduce((s, g) => s + g.pieces, 0), given = gs.reduce((s, g) => s + g.given, 0);
    const stat = (icon, t, n) => `<div>${art(icon, "kl-garden__i")}<dt>${t}</dt><dd>${num(n)}</dd></div>`;
    return `<section class="kl-garden" aria-label="조안이의 뜨개일기">
      ${art("ribbon", "kl-garden__bow")}${art("posy", "kl-garden__l")}${art("cluster", "kl-garden__r")}${art("butterfly", "kl-garden__fly")}
      <p class="kl-garden__kick">차곡차곡 피어나는</p><h3 class="kl-garden__title">조안이의 뜨개일기</h3>
      <dl class="kl-garden__stats">${stat("tulip", "작품 종류", gs.length)}${stat("cluster", "완성한 작품", all)}${stat("bow", "전한 선물", given)}</dl>
      <p class="kl-garden__line">지금까지 ${num(all)}개의 작품에 정성을 담았어요.</p>
    </section>`;
  }
  const frame = (s, key) => decor(s, key).replace("kl-deco", "kl-deco kl-deco--frame");

  /* ---------- 등록 축하 ---------- */
  const PLAIN = ["오늘도 정성 한 스푼", "한 코 한 코, 꽃이 피었어요.", "차곡차곡, 정성이 쌓였어요.", "작은 정원이 조금 더 자랐어요.", "포근한 작품이 하나 더 생겼어요."];
  const LAST = "jj.knit.cheer";
  function cheer(openDlg, c) {
    const crossed = D().BLOOM.filter((m) => c.before < m && c.after >= m).pop(); // 이번에 새로 닿은 기준 (가장 큰 것)
    let title, sub = "";
    if (c.before === 0 && c.after === 1) { title = "첫 번째 정성이 피었어요"; sub = "한 코 한 코, 꽃이 피었어요."; }
    else if (crossed === 10) { title = "작은 정원이 더욱 풍성해졌어요"; sub = `${care(c.after)}이 모였어요.`; }
    else if (crossed) { title = `${care(c.after)}이 모였어요`; sub = crossed === 3 ? "작은 꽃봉오리가 맺혔어요." : "꽃이 활짝 피었어요."; }
    else {
      let last = ""; try { last = localStorage.getItem(LAST) || ""; } catch (e) {}
      const xs = PLAIN.filter((t) => t !== last), pick = xs[(c.after + new Date().getDate()) % xs.length]; // 바로 전과 같은 문구는 쓰지 않음
      try { localStorage.setItem(LAST, pick); } catch (e) {}
      title = pick; sub = c.before ? `지금까지 ${num(c.after)}개 완성` : "";
    }
    const special = !!crossed || c.before === 0, s = D().bloomOf(c.after);
    const fall = special ? `<div class="kl-cheer__fall" aria-hidden="true">${Array.from({ length: 10 }, (_, i) => `<i style="--i:${i}">${art(i % 3 ? "buds" : "tulip")}</i>`).join("")}</div>` : "";
    return openDlg(`<div class="sm-box kl-cheer${special ? " is-special" : ""} kl--s${s}"><h2 class="sm-title kn-sr">완성 축하</h2>${fall}
      <div class="kl-cheer__pic">${decor(s, c.key)}${c.photo || ""}</div>
      <p class="kl-cheer__name">${esc(c.name)}</p><p class="kl-cheer__hi">${esc(title)}</p>${sub ? `<p class="kl-cheer__sub">${esc(sub)}</p>` : ""}
      <div class="kl-cheer__acts"><button class="kn-btn kn-btn--navy" type="button" data-close>확인</button></div></div>`, { cls: "kl-dlg--cheer", onClose: c.onClose });
  }

  /* ---------- 꽃 단계가 오른 것만 한 번 피어남 ---------- */
  const SEEN = "jj.knit.bloom";
  function grow(root) {
    let was = null; try { was = JSON.parse(localStorage.getItem(SEEN) || "null"); } catch (e) {}
    const now = Object.fromEntries(D().groups().map((g) => [g.key, g.pieces]));
    if (was && !matchMedia("(prefers-reduced-motion: reduce)").matches) root.querySelectorAll("[data-kgrow]").forEach((el) => {
      const old = was[el.dataset.kgrow] || 0, n = Number(el.dataset.n);
      if (!old || n <= old) return; // 처음 보는 작품은 조용히
      const card = el.closest(".kl-card") || el;
      card.classList.add(D().bloomOf(n) > D().bloomOf(old) ? "is-grow" : "is-more");
      setTimeout(() => card.classList.remove("is-grow", "is-more"), 1600);
    });
    const text = JSON.stringify(now);
    if (text !== JSON.stringify(was)) { try { localStorage.setItem(SEEN, text); } catch (e) {} }
  }

  return { qty, card, count, summary, garden, frame, cheer, grow, care, aimsText, decor, AIM_COLOR };
})();
