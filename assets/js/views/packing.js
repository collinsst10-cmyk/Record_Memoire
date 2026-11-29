/**
 * 여행 계획 › 준비물 (2026-11-29)
 * 왼쪽 30%: 전체 준비율 · 수(전체 · 완료 · 미완료) · 얇은 진행 막대 · 분류별 현황(누르면 오른쪽 그 분류로)
 * 오른쪽 70%: 「준비물 목록」 + 「+ 분류 추가」, 담당자 필터(전체 · 김준호 · 김조안 · 공동) · 미완료만 보기, 분류 카드
 *
 * 데이터 (기존 구조 그대로 — 서버 변경 없음)
 *   분류: 여행 정보 info.packCategories (이름 배열, 순서 = 화면 순서)
 *   세부항목: travel 의 packing { id, category, name, qty, owner("groom"|"bride"|"both", 옛 "" = 공동), packed, memo, order }
 *   - 세부항목은 한 건씩 저장(travelPut) → 두 사람이 동시에 체크해도 덮어쓰지 않음
 *   - 분류 이름을 바꾸면 그 분류의 세부항목 category 도 함께(travelBulk)
 *   - 분류 목록에 없지만 세부항목에 있는 분류(예: 장바구니에서 「준비물에 추가」한 「기타」)도 카드로 보여 줌
 * 준비율 = 완료 수 / 전체 수 (없으면 0%). 담당자 필터 · 미완료만 보기는 목록에만 적용, 현황은 여행 전체 기준
 */
window.JJ = window.JJ || {};

JJ.hmPack = (function () {
  const T = () => JJ.travel;
  const esc = (v) => JJ.esc(v == null ? "" : String(v));
  const names = () => JJ.config.peopleFull || JJ.config.people;
  const OWNERS = () => [["both", "공동"], ["groom", names()[0]], ["bride", names()[1]]];
  const ownerOf = (x) => (x.owner === "groom" || x.owner === "bride" ? x.owner : "both");
  const ownerLabel = (k) => (OWNERS().find(([v]) => v === k) || ["", "공동"])[1];
  const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);

  let ctx = null; // { trip, info() }
  const S = {};
  function st() {
    if (S[ctx.trip]) return S[ctx.trip];
    let fold = [];
    try { fold = JSON.parse(localStorage.getItem("jj.pack.fold." + ctx.trip) || "[]"); } catch (e) {}
    return (S[ctx.trip] = { owner: "", undone: false, fold: new Set(fold), quick: null, edit: null, catEdit: null, catNew: false });
  }
  const keepFold = () => { try { localStorage.setItem("jj.pack.fold." + ctx.trip, JSON.stringify([...st().fold])); } catch (e) {} };

  const items = () => T().items(ctx.trip, "packing");
  const saved = () => (ctx.info().packCategories || []).filter((c) => typeof c === "string" && c);
  // 화면에 보일 분류: 저장된 순서 + 세부항목에만 있는 분류(뒤에)
  function cats() {
    const out = saved().slice();
    items().forEach((x) => { const c = x.category || "기타"; if (!out.includes(c)) out.push(c); });
    return out;
  }
  const inCat = (c) => items().filter((x) => (x.category || "기타") === c);
  function setCats(list) { T().setInfo(ctx.trip, { ...ctx.info(), packCategories: list }); }
  const shown = (x) => { const s = st(); return (!s.owner || ownerOf(x) === s.owner) && (!s.undone || !x.packed); };

  /* ---------- 화면 ---------- */
  const bar = (p, cls) => `<span class="pk-bar${cls ? " " + cls : ""}" aria-hidden="true"><i style="width:${p}%"></i></span>`;
  function side() {
    const xs = items(), done = xs.filter((x) => x.packed).length, all = xs.length, p = pct(done, all);
    return `<aside class="pk-side" aria-label="준비 현황">
      <div class="pk-total"><p class="pk-total__label">전체 준비율</p><p class="pk-total__pct"><b>${p}</b>%</p></div>
      ${bar(p, "pk-bar--main")}
      <dl class="pk-nums"><div><dt>전체</dt><dd>${all}</dd></div><div><dt>완료</dt><dd>${done}</dd></div><div><dt>미완료</dt><dd>${all - done}</dd></div></dl>
      ${cats().length ? `<ul class="pk-catnav" role="list">${cats().map((c) => { const g = inCat(c), d = g.filter((x) => x.packed).length; return `<li><button type="button" class="pk-catnav__btn" data-pk-jump="${esc(c)}"><span class="pk-catnav__name">${esc(c)}</span><span class="pk-catnav__n">${d}/${g.length}</span>${bar(pct(d, g.length))}</button></li>`; }).join("")}</ul>` : ""}
    </aside>`;
  }
  function row(x, c) {
    const s = st();
    if (s.edit === x.id) {
      return `<li class="pk-item is-editing"><form class="pk-edit" data-pk-editform="${esc(x.id)}">
        <label class="pk-f pk-f--name"><span>준비물 이름</span><input class="pk-in" name="name" maxlength="80" value="${esc(x.name)}" required></label>
        <label class="pk-f"><span>수량</span><input class="pk-in" name="qty" maxlength="20" value="${esc(x.qty || "")}"></label>
        <label class="pk-f"><span>담당자</span><select class="pk-in" name="owner">${OWNERS().map(([k, l]) => `<option value="${k}"${ownerOf(x) === k ? " selected" : ""}>${esc(l)}</option>`).join("")}</select></label>
        <label class="pk-f"><span>분류</span><select class="pk-in" name="category">${cats().map((k) => `<option${k === c ? " selected" : ""}>${esc(k)}</option>`).join("")}</select></label>
        <label class="pk-f pk-f--wide"><span>메모</span><input class="pk-in" name="memo" maxlength="300" value="${esc(x.memo || "")}"></label>
        <div class="pk-edit__foot"><button class="pk-btn pk-btn--ghost" type="button" data-pk-move="-1" data-id="${esc(x.id)}">위로</button><button class="pk-btn pk-btn--ghost" type="button" data-pk-move="1" data-id="${esc(x.id)}">아래로</button><span class="pk-sp"></span><button class="pk-btn pk-btn--ghost" type="button" data-pk-edit-cancel>취소</button><button class="pk-btn pk-btn--navy" type="submit">저장</button></div>
      </form></li>`;
    }
    return `<li class="pk-item${x.packed ? " is-done" : ""}" data-pk-item="${esc(x.id)}" draggable="true">
      <label class="pk-check"><input type="checkbox" data-pk-check="${esc(x.id)}"${x.packed ? " checked" : ""}><span class="visually-hidden">${esc(x.name)} 준비 완료</span></label>
      <div class="pk-item__body"><span class="pk-item__name">${esc(x.name)}</span>${x.memo ? `<span class="pk-item__memo">${esc(x.memo)}</span>` : ""}</div>
      <span class="pk-item__meta">${x.qty ? `<span class="pk-item__qty">${esc(x.qty)}</span>` : ""}<span class="pk-own pk-own--${ownerOf(x)}">${esc(ownerLabel(ownerOf(x)))}</span></span>
      <span class="pk-item__acts"><button class="pk-act" type="button" data-pk-edit="${esc(x.id)}">수정</button><button class="pk-act pk-act--del" type="button" data-pk-del="${esc(x.id)}">삭제</button></span>
    </li>`;
  }
  function card(c, i, n) {
    const s = st(), all = inCat(c), done = all.filter((x) => x.packed).length;
    const rows = all.filter(shown);
    const open = !s.fold.has(c);
    const filtering = s.owner || s.undone;
    const head = s.catEdit === c
      ? `<form class="pk-catform" data-pk-catform="${esc(c)}"><label class="visually-hidden" for="pk-cn">분류 이름</label><input class="pk-in" id="pk-cn" name="name" maxlength="30" value="${esc(c)}" required><button class="pk-btn pk-btn--navy" type="submit">저장</button><button class="pk-btn pk-btn--ghost" type="button" data-pk-cat-cancel>취소</button></form>`
      : `<button class="pk-fold${open ? " is-open" : ""}" type="button" data-pk-fold="${esc(c)}" aria-expanded="${open}" aria-label="${esc(c)} ${open ? "접기" : "펼치기"}"></button>
        <h3 class="pk-card__name">${esc(c)}</h3>
        <span class="pk-card__n">${done}/${all.length}</span>${bar(pct(done, all.length), "pk-bar--mini")}
        <details class="pk-menu"><summary class="pk-act">관리</summary><div class="pk-menu__pop">
          <button type="button" data-pk-cat-edit="${esc(c)}">이름 수정</button>
          <button type="button" data-pk-cat-move="-1" data-cat="${esc(c)}"${i ? "" : " disabled"}>위로</button>
          <button type="button" data-pk-cat-move="1" data-cat="${esc(c)}"${i < n - 1 ? "" : " disabled"}>아래로</button>
          <button type="button" class="pk-menu__del" data-pk-cat-del="${esc(c)}">분류 삭제</button>
        </div></details>`;
    return `<section class="pk-card" data-pk-card="${esc(c)}" draggable="${s.catEdit === c ? "false" : "true"}">
      <header class="pk-card__head">${head}</header>
      ${open ? `${rows.length ? `<ul class="pk-items" role="list" data-pk-list="${esc(c)}">${rows.map((x) => row(x, c)).join("")}</ul>` : `<p class="pk-empty" data-pk-list="${esc(c)}">${all.length && filtering ? "조건에 맞는 항목이 없어요." : "아직 세부항목이 없어요."}</p>`}
        ${s.quick === c ? `<form class="pk-quick" data-pk-quick="${esc(c)}">
          <label class="visually-hidden" for="pk-q">준비물 이름</label><input class="pk-in" id="pk-q" name="name" maxlength="80" placeholder="준비물 이름 입력 후 Enter" autocomplete="off" enterkeyhint="done">
          <label class="visually-hidden" for="pk-qo">담당자</label><select class="pk-in pk-in--owner" id="pk-qo" name="owner">${OWNERS().map(([k, l]) => `<option value="${k}"${(s.quickOwner || "both") === k ? " selected" : ""}>${esc(l)}</option>`).join("")}</select>
          <button class="pk-btn pk-btn--navy" type="submit">추가</button><button class="pk-btn pk-btn--ghost" type="button" data-pk-quick-close>닫기</button>
        </form>` : `<button class="pk-addrow" type="button" data-pk-quick-open="${esc(c)}">+ 세부항목 추가</button>`}` : ""}
    </section>`;
  }
  function main() {
    const s = st(), cs = cats();
    const visibleCats = s.owner || s.undone ? cs.filter((c) => inCat(c).some(shown)) : cs;
    return `<section class="pk-main" aria-labelledby="pk-title">
      <div class="pk-head"><h2 class="pk-h" id="pk-title">준비물 목록</h2><button class="pk-btn pk-btn--navy" type="button" data-pk-cat-new>+ 분류 추가</button></div>
      <div class="pk-tools">
        <div class="pk-seg" role="group" aria-label="담당자">${[["", "전체"], ...OWNERS().slice(1), ["both", "공동"]].map(([k, l]) => `<button type="button" class="pk-seg__btn${s.owner === k ? " is-on" : ""}" data-pk-owner="${k}" aria-pressed="${s.owner === k}">${esc(l)}</button>`).join("")}</div>
        <label class="switch pk-undone"><input type="checkbox" role="switch" data-pk-undone${s.undone ? " checked" : ""}><span class="switch__track" aria-hidden="true"></span><span>미완료만 보기</span></label>
      </div>
      ${s.catNew ? `<form class="pk-catform pk-catform--new" data-pk-catform=""><label class="visually-hidden" for="pk-cnew">새 분류 이름</label><input class="pk-in" id="pk-cnew" name="name" maxlength="30" placeholder="예: 필수 서류" required><button class="pk-btn pk-btn--navy" type="submit">추가</button><button class="pk-btn pk-btn--ghost" type="button" data-pk-cat-cancel>취소</button></form>` : ""}
      ${cs.length ? (visibleCats.length ? visibleCats.map((c) => card(c, cs.indexOf(c), cs.length)).join("") : `<p class="pk-empty">조건에 맞는 준비물이 없어요.</p>`)
        : `<p class="pk-empty pk-empty--big">아직 분류가 없어요. 「+ 분류 추가」로 필수 서류 · 전자기기 · 의류 같은 분류를 만들어 주세요.</p>`}
    </section>`;
  }
  function render(c) { ctx = c; return `<div class="pk" data-pk>${side()}${main()}</div>`; }

  /* ---------- 동작 ---------- */
  function mount(root, c) {
    ctx = c;
    const s = st();
    const box = () => root.querySelector("[data-pk]");
    // 다시 그리기 (입력 중이던 칸 · 커서 위치 유지)
    function paint(focusSel) {
      const b = box();
      if (!b) return;
      const ae = document.activeElement;
      const keep = focusSel || (ae && b.contains(ae) && ae.id ? "#" + ae.id : null);
      JJ.motion.swap(b, () => { b.innerHTML = side() + main(); });
      const tab = root.querySelector(".hm-subtab.is-active span"); // 위 하위 탭의 「준비물 완료/전체」 숫자도 함께
      if (tab) { const xs = items(); tab.textContent = `${xs.filter((x) => x.packed).length}/${xs.length}`; }
      if (keep) { const el = b.querySelector(keep); if (el) el.focus({ preventScroll: true }); }
    }
    const busy = () => { const ae = document.activeElement, b = box(); return !!(ae && b && b.contains(ae) && ae.matches("input[type=text], input:not([type]), select") && ae.closest("[data-pk-editform], [data-pk-catform]")); };
    const arm = (el, txt, back, ms) => { if (el.classList.contains("is-armed")) return true; el.classList.add("is-armed"); const t0 = el.textContent; el.textContent = txt; setTimeout(() => { el.classList.remove("is-armed"); el.textContent = back || t0; }, ms || 4000); return false; };
    const maxOrder = () => items().reduce((m, x) => Math.max(m, x.order || 0), 0);

    const onClick = (e) => {
      const el = e.target.closest("button");
      if (!el || !box() || !box().contains(el)) return;
      const d = el.dataset;
      if (d.pkJump != null) {
        if (s.fold.has(d.pkJump)) { s.fold.delete(d.pkJump); keepFold(); }
        if ((s.owner || s.undone) && !inCat(d.pkJump).some(shown)) { s.owner = ""; s.undone = false; }
        paint();
        const cardEl = root.querySelector(`[data-pk-card="${CSS.escape(d.pkJump)}"]`);
        if (cardEl) { cardEl.scrollIntoView({ behavior: "smooth", block: "start" }); cardEl.classList.add("is-flash"); setTimeout(() => cardEl.classList.remove("is-flash"), 1200); }
        return;
      }
      if (d.pkOwner != null) { s.owner = d.pkOwner; return paint(); }
      if ("pkCatNew" in d) { s.catNew = true; s.catEdit = null; return paint("#pk-cnew"); }
      if ("pkCatCancel" in d) { s.catNew = false; s.catEdit = null; return paint(); }
      if (d.pkCatEdit) { s.catEdit = d.pkCatEdit; s.catNew = false; el.closest("details").open = false; paint("#pk-cn"); const i = root.querySelector("#pk-cn"); if (i) i.select(); return; }
      if (d.pkCatMove) {
        const list = cats(), i = list.indexOf(d.cat), j = i + Number(d.pkCatMove);
        if (i < 0 || j < 0 || j >= list.length) return;
        [list[i], list[j]] = [list[j], list[i]];
        setCats(list); return;
      }
      if (d.pkCatDel) {
        const n = inCat(d.pkCatDel).length;
        if (!arm(el, n ? `세부항목 ${n}개도 삭제 · 한 번 더` : "한 번 더 누르면 삭제", "분류 삭제", 5000)) { if (n) JJ.toast(`「${d.pkCatDel}」 안의 세부항목 ${n}개도 함께 지워져요. 한 번 더 누르면 삭제해요.`); return; }
        const ids = inCat(d.pkCatDel).map((x) => x.id);
        setCats(cats().filter((k) => k !== d.pkCatDel));
        if (ids.length) T().bulk(ctx.trip, ids.map((id) => ({ coll: "packing", id, del: true })));
        s.fold.delete(d.pkCatDel); keepFold();
        return JJ.toast("분류를 삭제했어요.");
      }
      if (d.pkFold) { if (s.fold.has(d.pkFold)) s.fold.delete(d.pkFold); else s.fold.add(d.pkFold); keepFold(); return paint(); }
      if (d.pkQuickOpen) { s.quick = d.pkQuickOpen; s.edit = null; return paint("#pk-q"); }
      if ("pkQuickClose" in d) { s.quick = null; return paint(); }
      if (d.pkEdit) { s.edit = d.pkEdit; s.quick = null; paint(); const i = root.querySelector(`[data-pk-editform="${CSS.escape(d.pkEdit)}"] [name=name]`); if (i) i.focus(); return; }
      if ("pkEditCancel" in d) { s.edit = null; return paint(); }
      if (d.pkDel) { if (!arm(el, "한 번 더", "삭제")) return; T().remove(ctx.trip, "packing", d.pkDel); return; }
      if (d.pkMove) { const x = T().get(ctx.trip, "packing", d.id); if (!x) return; T().move(ctx.trip, "packing", x.id, Number(d.pkMove), (y) => (y.category || "기타") === (x.category || "기타")); return; }
    };
    const onChange = (e) => {
      const t = e.target;
      if (!box() || !box().contains(t)) return;
      if (t.dataset.pkCheck) { const x = T().get(ctx.trip, "packing", t.dataset.pkCheck); if (x) T().put(ctx.trip, "packing", { ...x, packed: t.checked }); return; }
      if ("pkUndone" in t.dataset) { s.undone = t.checked; return paint(); }
      if (t.name === "owner" && t.closest("[data-pk-quick]")) s.quickOwner = t.value;
    };
    const onSubmit = (e) => {
      const f = e.target;
      if (!box() || !box().contains(f)) return;
      e.preventDefault();
      const d = f.dataset;
      if (d.pkQuick != null) {
        const name = f.elements.name.value.trim();
        if (!name) return JJ.toast("준비물 이름을 적어 주세요.");
        s.quickOwner = f.elements.owner.value;
        T().put(ctx.trip, "packing", { category: d.pkQuick, name, qty: "", owner: s.quickOwner || "both", packed: false, memo: "", order: maxOrder() + 1 });
        if (!saved().includes(d.pkQuick)) setCats([...saved(), d.pkQuick]); // 세부항목에만 있던 분류는 목록에도 등록
        paint("#pk-q"); // Enter 로 계속 등록
        return;
      }
      if (d.pkEditform) {
        const x = T().get(ctx.trip, "packing", d.pkEditform);
        const g = (n) => f.elements[n].value.trim();
        if (!g("name")) { JJ.toast("준비물 이름을 적어 주세요."); f.elements.name.focus(); return; }
        const moved = g("category") !== (x.category || "기타");
        s.edit = null;
        T().put(ctx.trip, "packing", { ...x, name: g("name"), qty: g("qty"), owner: g("owner"), memo: g("memo"), category: g("category"), ...(moved ? { order: maxOrder() + 1 } : {}) });
        paint(); // 입력 칸에 커서가 있어 자동 다시 그리기를 건너뛰었으므로
        if (moved) JJ.toast(`「${g("category")}」(으)로 옮겼어요.`);
        return;
      }
      if (d.pkCatform != null) {
        const name = f.elements.name.value.trim().slice(0, 30);
        const old = d.pkCatform;
        if (!name) return JJ.toast("분류 이름을 적어 주세요.");
        if (name !== old && cats().includes(name)) return JJ.toast("같은 이름의 분류가 있어요.");
        if (!old) { s.catNew = false; setCats([...cats(), name]); s.quick = name; paint("#pk-q"); return JJ.toast(`「${name}」 분류를 만들었어요.`); }
        s.catEdit = null;
        if (name === old) return paint();
        const ids = inCat(old);
        setCats(cats().map((k) => (k === old ? name : k)));
        if (ids.length) T().bulk(ctx.trip, ids.map((x) => ({ coll: "packing", item: { ...x, category: name } })));
        if (s.fold.has(old)) { s.fold.delete(old); s.fold.add(name); keepFold(); }
        if (s.quick === old) s.quick = name;
        paint();
        return;
      }
    };
    const onKey = (e) => {
      if (e.key !== "Escape" || !box() || !box().contains(e.target)) return;
      if (s.edit || s.quick || s.catEdit || s.catNew) { s.edit = null; s.quick = null; s.catEdit = null; s.catNew = false; paint(); }
    };

    // 끌어서 놓기 (마우스): 분류 카드 순서 · 세부항목 순서 · 다른 분류로 옮기기. 터치는 「관리」 · 「수정」의 위로 · 아래로 · 분류 선택
    let drag = null;
    const onDragStart = (e) => {
      if (!box() || !box().contains(e.target) || e.target.closest("input, select, button, form, details")) return;
      const it = e.target.closest("[data-pk-item]");
      const cd = !it && e.target.closest("[data-pk-card]");
      if (!it && !cd) return;
      drag = it ? { type: "item", id: it.dataset.pkItem } : { type: "cat", cat: cd.dataset.pkCard };
      (it || cd).classList.add("is-dragging");
      e.dataTransfer.effectAllowed = "move";
      try { e.dataTransfer.setData("text/plain", drag.id || drag.cat); } catch (ex) {}
    };
    const clearMarks = () => root.querySelectorAll(".pk-drop-before, .pk-drop-in").forEach((x) => x.classList.remove("pk-drop-before", "pk-drop-in"));
    const onDragOver = (e) => {
      if (!drag) return;
      const cd = e.target.closest("[data-pk-card]");
      if (!cd) return;
      e.preventDefault();
      clearMarks();
      if (drag.type === "cat") { if (cd.dataset.pkCard !== drag.cat) cd.classList.add("pk-drop-before"); return; }
      const it = e.target.closest("[data-pk-item]");
      if (it && it.dataset.pkItem !== drag.id) it.classList.add("pk-drop-before"); else if (!it) cd.classList.add("pk-drop-in");
    };
    const onDrop = (e) => {
      if (!drag) return;
      const cd = e.target.closest("[data-pk-card]");
      if (!cd) return;
      e.preventDefault();
      clearMarks();
      const d0 = drag; drag = null;
      if (d0.type === "cat") {
        const list = cats().filter((k) => k !== d0.cat), at = list.indexOf(cd.dataset.pkCard);
        if (at < 0) return;
        list.splice(at, 0, d0.cat);
        setCats(list); return;
      }
      const x = T().get(ctx.trip, "packing", d0.id);
      if (!x) return;
      const cat = cd.dataset.pkCard;
      const it = e.target.closest("[data-pk-item]");
      const g = inCat(cat).filter((y) => y.id !== x.id);
      let order;
      if (it && it.dataset.pkItem !== x.id) {
        const i = g.findIndex((y) => y.id === it.dataset.pkItem);
        const prev = g[i - 1], target = g[i];
        order = prev ? ((prev.order || 0) + (target.order || 0)) / 2 : (target.order || 0) - 1;
      } else order = (g.length ? Math.max(...g.map((y) => y.order || 0)) : maxOrder()) + 1;
      T().put(ctx.trip, "packing", { ...x, category: cat, order });
      if (cat !== (x.category || "기타")) JJ.toast(`「${cat}」(으)로 옮겼어요.`);
    };
    const onDragEnd = () => { drag = null; clearMarks(); root.querySelectorAll(".pk .is-dragging").forEach((x) => x.classList.remove("is-dragging")); };

    // 데이터가 바뀌면 (내 저장 · 상대방 저장 · 동기화) 이 영역만 다시 그림 — 이름 · 분류를 고치는 중이면 다음에
    const onData = () => { if (!busy()) paint(); };

    root.addEventListener("click", onClick);
    root.addEventListener("change", onChange);
    root.addEventListener("submit", onSubmit);
    root.addEventListener("keydown", onKey);
    root.addEventListener("dragstart", onDragStart);
    root.addEventListener("dragover", onDragOver);
    root.addEventListener("drop", onDrop);
    root.addEventListener("dragend", onDragEnd);
    document.addEventListener("jj:travel", onData);
    return () => {
      root.removeEventListener("click", onClick);
      root.removeEventListener("change", onChange);
      root.removeEventListener("submit", onSubmit);
      root.removeEventListener("keydown", onKey);
      root.removeEventListener("dragstart", onDragStart);
      root.removeEventListener("dragover", onDragOver);
      root.removeEventListener("drop", onDrop);
      root.removeEventListener("dragend", onDragEnd);
      document.removeEventListener("jj:travel", onData);
    };
  }

  return { render, mount };
})();
