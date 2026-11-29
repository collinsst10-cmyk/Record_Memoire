/**
 * 여행 계획 › 준비물 설정 › 준비물 선택 팝업 (2026-11-29)
 * ① 고르기: 검색(대표 이름 · 유사어) · 분류 필터 · 일러스트 카드 4열 · 여러 개 선택 (검색 · 필터를 바꿔도 선택 유지)
 *    목록에 없는 이름은 「직접 준비물 추가」로 선택에 넣음
 * ② 확인: 담당자(기본 공동) · 수량(기본 1). 같은 분류에 같은 준비물 · 담당자가 있으면 합산(기본) / 별도 등록을 고름
 * 일러스트 목록은 packing-illustrations.js 를 그대로 씀. 저장은 부른 쪽(packing.js)의 save 가 함
 *
 * JJ.hmPackPicker.open({ cat, items(), save(목록), ownerOf, ownerPick, illustration, qtyLabel, sameName })
 */
window.JJ = window.JJ || {};

JJ.hmPackPicker = (function () {
  const esc = (v) => JJ.esc(v == null ? "" : String(v));
  const flat = (v) => String(v || "").normalize("NFKC").toLowerCase().replace(/\s+/g, "");
  const lib = () => JJ.packingIllustrations.entries;

  // 대표 이름이 맞을수록 앞에, 유사어로 찾은 것은 뒤에
  function search(list, text) {
    const q = flat(text);
    if (!q) return list;
    return list.map((e, i) => {
      const label = flat(e.label), words = [...e.aliases, ...e.keywords].map(flat);
      const rank = label === q ? 5 : words.includes(q) ? 4 : label.startsWith(q) ? 3 : label.includes(q) ? 2 : words.some((w) => w.includes(q)) ? 1 : 0;
      return { e, i, rank };
    }).filter((x) => x.rank).sort((a, b) => b.rank - a.rank || a.i - b.i).map((x) => x.e);
  }
  // 「2개」 + 1 → 「3개」. 숫자로 시작하지 않는 수량(예: 조금)은 합칠 수 없음(null)
  function addQty(old, n) {
    const m = String(old || "1").trim().match(/^(\d+)\s*(\D{0,10})$/);
    return m ? `${Number(m[1]) + n}${m[2]}` : null;
  }

  function open(o) {
    const groups = [...new Set(lib().map((e) => e.category))];
    const S = { q: "", group: groups.includes(o.cat) ? o.cat : "", picked: new Map() }; // key → { key, name, category, custom, owner, qty, mode }
    const dlg = JJ.overlay.dialog("bc pk-dlg pk-pickdlg", "pk-pick-t", `
      <div data-step="pick">
        <div class="bc-head"><h2 id="pk-pick-t">준비물 추가</h2><button class="bc-x" type="button" data-close aria-label="닫기"></button></div>
        <label class="visually-hidden" for="pk-find">준비물 이름 검색</label><input class="pk-in" id="pk-find" type="search" maxlength="80" placeholder="준비물 이름 검색" autocomplete="off">
        <div class="pk-chips" role="group" aria-label="분류">${["", ...groups].map((g) => `<button class="pk-chip" type="button" data-group="${esc(g)}" aria-pressed="${g === S.group}">${esc(g || "전체")}</button>`).join("")}</div>
        <div class="pk-lib" data-lib></div>
        <div class="bc-foot"><span data-n aria-live="polite"></span><button class="bd-btn bc-go" type="button" data-next disabled>선택한 준비물 추가</button></div>
      </div>
      <div data-step="confirm" hidden>
        <div class="bc-head"><div><h2>담당자 · 수량 확인</h2><p>‘${esc(o.cat)}’에 등록</p></div><button class="bc-x" type="button" data-close aria-label="닫기"></button></div>
        <div class="pk-lib"><ul class="pk-conf" role="list" data-conf></ul></div>
        <div class="bc-foot"><span data-n2></span><button class="bd-btn" type="button" data-back>이전</button><button class="bd-btn bc-go" type="button" data-save>저장</button></div>
      </div>`);
    const $ = (q) => dlg.querySelector(q);
    const step = () => ($('[data-step="pick"]').hidden ? "confirm" : "pick");

    /* ① 고르기 */
    const card = (key, name, category) => `<button class="pk-pickcard" type="button" data-key="${esc(key)}" aria-pressed="${S.picked.has(key)}">${o.illustration({ name }, category)}<span class="pk-pickcard__name">${esc(name)}</span><span class="pk-pickcard__mark" aria-hidden="true"></span></button>`;
    function counts() {
      const n = S.picked.size;
      $("[data-n]").textContent = n ? `${n}개 선택` : "선택한 준비물 없음";
      $("[data-n2]").textContent = `${n}개`;
      $("[data-next]").disabled = $("[data-save]").disabled = !n;
    }
    function draw() {
      const q = S.q.trim();
      const inGroup = lib().filter((e) => !S.group || e.category === S.group);
      let found = search(inGroup, q), note = "";
      if (q && !found.length && S.group) { found = search(lib(), q); if (found.length) note = `‘${S.group}’에는 없어 전체에서 찾았어요.`; }
      const customs = [...S.picked.values()].filter((x) => x.custom && (!q || flat(x.name).includes(flat(q))));
      const known = !q || JJ.packingIllustrations.exactName(q, o.cat) || customs.some((x) => flat(x.name) === flat(q));
      $("[data-lib]").innerHTML = `${known ? "" : `<div class="pk-direct"><span>‘${esc(q)}’</span><button class="pk-btn" type="button" data-direct>직접 준비물 추가</button></div>`}
        ${note ? `<p class="pk-lib__note">${esc(note)}</p>` : ""}
        <div class="pk-lib__grid">${customs.map((x) => card(x.key, x.name, o.cat)).join("")}${found.map((e) => card(e.key, e.label, e.category)).join("")}</div>`;
      $("[data-lib]").scrollTop = 0;
    }
    function addCustom() {
      const name = S.q.trim().slice(0, 80);
      if (!name) return;
      const key = "custom:" + flat(name);
      S.picked.set(key, { key, name, category: o.cat, custom: true, owner: "both", qty: 1, mode: "sum" });
      S.q = $("#pk-find").value = "";
      draw(); counts();
      $("#pk-find").focus();
    }
    function toggle(btn) {
      const key = btn.dataset.key, cur = S.picked.get(key);
      if (cur) S.picked.delete(key);
      else {
        const e = lib().find((x) => x.key === key);
        if (!e) return; // 직접 추가한 카드는 해제하면 목록에서 빠짐
        S.picked.set(key, { key, name: e.label, category: e.category, owner: "both", qty: 1, mode: "sum" });
      }
      counts();
      if (cur && cur.custom) draw(); else btn.setAttribute("aria-pressed", String(!cur));
    }

    /* ② 담당자 · 수량 */
    const dupOf = (x) => o.items().find((y) => o.ownerOf(y) === x.owner && o.sameName(y.name, o.cat) === o.sameName(x.name, o.cat));
    function dupRow(x, i) {
      const y = dupOf(x);
      if (!y) return "";
      const can = addQty(y.qty, x.qty) != null;
      const pick = can ? `<fieldset class="pk-pick"><legend class="visually-hidden">중복 처리</legend>${[["sum", "합산"], ["new", "별도 등록"]].map(([k, l]) => `<label><input type="radio" name="mode-${i}" value="${k}"${x.mode === k ? " checked" : ""}><span>${l}</span></label>`).join("")}</fieldset>` : "<span>별도 등록</span>";
      return `<div class="pk-dup"><span>이미 등록되어 있어요${y.qty ? ` · ${esc(o.qtyLabel(y.qty))}` : ""}${y.packed && can ? " · 합산하면 다시 미완료가 돼요" : ""}${can ? "" : " · 수량이 숫자가 아니라 합산할 수 없어요"}</span>${pick}</div>`;
    }
    function drawConf() {
      $("[data-conf]").innerHTML = [...S.picked.values()].map((x, i) => `<li data-row="${esc(x.key)}" data-i="${i}">${o.illustration({ name: x.name }, x.category)}<span class="pk-conf__name">${esc(x.name)}</span>${o.ownerPick(x.owner, "owner-" + i)}
        <span class="pk-step"><button type="button" data-d="-1" aria-label="${esc(x.name)} 수량 줄이기">−</button><input type="text" inputmode="numeric" maxlength="2" value="${x.qty}" aria-label="${esc(x.name)} 수량" data-qty><button type="button" data-d="1" aria-label="${esc(x.name)} 수량 늘리기">+</button></span>
        <button class="pk-conf__x" type="button" data-drop aria-label="${esc(x.name)} 빼기"></button>${dupRow(x, i)}</li>`).join("");
      counts();
    }
    const rowOf = (el) => { const li = el.closest("[data-row]"); return li ? { li, x: S.picked.get(li.dataset.row) } : null; };
    function redup({ li, x }) {
      const old = li.querySelector(".pk-dup");
      if (old) old.remove();
      li.insertAdjacentHTML("beforeend", dupRow(x, li.dataset.i));
    }
    function setQty(r, n) { r.x.qty = Math.max(1, Math.min(99, n || 1)); r.li.querySelector("[data-qty]").value = r.x.qty; }
    function go(name) {
      dlg.querySelectorAll("[data-step]").forEach((el) => { el.hidden = el.dataset.step !== name; });
      if (name === "confirm") { drawConf(); $("[data-save]").focus(); } else { draw(); counts(); $("#pk-find").focus(); }
    }
    function save() {
      if (!S.picked.size) return;
      const out = [], merged = new Map(); // 한 항목에 둘 이상 합산될 때도 앞의 합산을 이어 감
      S.picked.forEach((x) => {
        const y = x.mode === "sum" ? dupOf(x) : null;
        const base = y && (merged.get(y.id) || y), qty = base && addQty(base.qty, x.qty);
        if (qty != null && base) { merged.set(y.id, { ...base, qty, packed: false }); return; }
        out.push({ name: x.name, qty: String(x.qty), owner: x.owner });
      });
      dlg.close();
      o.save([...merged.values(), ...out]);
    }

    dlg.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      const d = b.dataset;
      if (d.group != null) { S.group = d.group; dlg.querySelectorAll("[data-group]").forEach((x) => x.setAttribute("aria-pressed", String(x === b))); return draw(); }
      if (d.key) return toggle(b);
      if ("direct" in d) return addCustom();
      if ("next" in d) return go("confirm");
      if ("back" in d) return go("pick");
      if ("save" in d) return save();
      if ("drop" in d) { const r = rowOf(b); S.picked.delete(r.x.key); return S.picked.size ? drawConf() : go("pick"); }
      if (d.d) { const r = rowOf(b); setQty(r, r.x.qty + Number(d.d)); }
    });
    dlg.addEventListener("input", (e) => {
      if (e.target.id === "pk-find") { S.q = e.target.value; draw(); }
    });
    dlg.addEventListener("change", (e) => {
      const t = e.target, r = rowOf(t);
      if (!r) return;
      if (t.name.startsWith("owner-")) { r.x.owner = t.value; redup(r); }
      else if (t.name.startsWith("mode-")) r.x.mode = t.value;
      else if ("qty" in t.dataset) setQty(r, parseInt(t.value, 10));
    });
    dlg.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" || e.isComposing || e.target.id !== "pk-find") return;
      e.preventDefault();
      const only = dlg.querySelectorAll("[data-lib] .pk-pickcard");
      if ($("[data-direct]") && !only.length) addCustom();
      else if (only.length === 1) toggle(only[0]);
    });
    // Esc · 바깥 클릭: 확인 단계면 고르기로, 고른 것이 있으면 한 번 더 눌러야 닫힘
    let warned = false;
    dlg.addEventListener("cancel", (e) => {
      if (step() === "confirm") { e.preventDefault(); return go("pick"); }
      if (S.picked.size && !warned) { e.preventDefault(); warned = true; JJ.toast("고른 준비물이 있어요. 한 번 더 누르면 닫혀요."); setTimeout(() => { warned = false; }, 4000); }
    });
    // 그림 파일을 못 불러오면 기본 그림
    dlg.addEventListener("error", (e) => { if (e.target.matches && e.target.matches(".pk-illustration img")) e.target.remove(); }, true);

    draw();
    counts();
    $("#pk-find").focus();
  }

  return { open };
})();
