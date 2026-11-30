/**
 * 조안코안 양식 조각 (2026-11-29, PC 기준) — views/knit.js · knit-patterns.js 가 같이 씀
 * ---------------------------------------------------------
 *   JJ.knitParts.confirmLeave()       작성 중 닫기 확인 팝업(화면 가운데) → Promise(true 면 닫기)
 *   JJ.knitParts.notice(제목, 내용, 이동할 칸)  오류 알림(화면 가운데, 확인만) · failed(오류) 저장 · 업로드 실패 알림 · checkSync() 동기화 실패 알림
 *   JJ.knitParts.choiceHtml(이름, 항목, 지금)   같은 크기의 선택 버튼(한 가지만) · pick(그룹, 값)
 *   JJ.knitParts.needles(box, 글자)    바늘 검색 · 여러 개 선택(태그) · 직접 입력
 *   JJ.knitParts.refs(box, 작품)       참고 사진: 「도안 연계」(도안의 대표 사진을 그대로 보여 줌 — 사진을 복사하지 않음) | 「직접 등록」
 *   JJ.knitParts.PURPOSES · purpose    제작 목적 (한 가지만, 저장 값은 gift · me · junho)
 */
window.JJ = window.JJ || {};

JJ.knitParts = (function () {
  const D = () => JJ.knit, UI = () => JJ.knitUI;
  const esc = (v) => JJ.esc(v == null ? "" : String(v));
  const PURPOSES = [["gift", "선물용"], ["me", "나를 위해"], ["junho", "준호를 위해"]];
  const purposeName = (k) => (PURPOSES.find(([v]) => v === k) || ["", ""])[1];
  const patternCover = (p) => (p && (p.cover || p.thumb)) || null;
  // 지금 보여 줄 참고 사진: 직접 등록한 것이 있고 「직접 등록」이면 그것, 아니면 연결한 도안의 대표 사진
  function refPics(w) {
    const p = w.patternId && D().pattern(w.patternId), mine = w.refs || [], c = patternCover(p);
    if (mine.length && (w.refMode !== "pattern" || !c)) return mine;
    return c ? [c] : [];
  }

  /* ---------- 작성 중 닫기 확인 ---------- */
  let asking = null;
  // o: { title, text, stay, go } 로 다른 확인에도 씀 (사진저장의 삭제 · 이동 확인)
  function confirmLeave(o = {}) {
    if (asking) return asking; // 겹쳐 뜨지 않게
    asking = new Promise((done) => {
      const dlg = document.createElement("dialog"), back = document.activeElement;
      dlg.className = "kn-ask";
      dlg.setAttribute("role", "alertdialog");
      dlg.setAttribute("aria-labelledby", "kn-ask-t");
      dlg.setAttribute("aria-describedby", "kn-ask-d");
      dlg.innerHTML = `<h2 id="kn-ask-t">${esc(o.title || "작성 중인 내용이 있어요.")}</h2><p id="kn-ask-d">${esc(o.text || "저장하지 않은 내용은 사라집니다. 그래도 닫을까요?")}</p><div><button class="kn-btn kn-btn--navy" type="button" data-stay>${esc(o.stay || "계속 작성")}</button><button class="kn-btn" type="button" data-go>${esc(o.go || "닫기")}</button></div>`;
      document.body.append(dlg);
      let ended = false, down = false, unfit = () => {};
      const end = (ok) => {
        if (ended) return;
        ended = true; asking = null; unfit();
        if (dlg.open) dlg.close();
        setTimeout(() => dlg.remove(), JJ.motion.ms("popup"));
        if (!ok && back && back.isConnected) back.focus({ preventScroll: true });
        done(ok);
      };
      dlg.addEventListener("cancel", (e) => { e.preventDefault(); end(false); });
      dlg.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); end(false); } });
      dlg.addEventListener("close", () => end(false));
      dlg.addEventListener("pointerdown", (e) => { down = e.target === dlg && outside(dlg, e); });
      dlg.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) end("go" in b.dataset); else if (down && e.target === dlg && outside(dlg, e)) end(false); });
      dlg.showModal();
      unfit = still(dlg);
      dlg.querySelector("[data-stay]").focus();
    });
    return asking;
  }

  /* ---------- 오류 알림 (조안코안 공통) ---------- */
  // 확인을 누르면 알림만 닫고, el 이 있으면 그 칸으로 옮겨 감. 이미 떠 있으면 겹치지 않고 내용만 바꿈
  let noting = null;
  function notice(title, text, el) {
    const fill = () => { noting.el = el || null; noting.dlg.querySelector("h2").textContent = title; noting.dlg.querySelector("p").textContent = text || ""; };
    if (noting) { fill(); return; }
    const dlg = document.createElement("dialog"), back = document.activeElement;
    dlg.className = "kn-ask kn-notice";
    dlg.setAttribute("role", "alertdialog");
    dlg.setAttribute("aria-labelledby", "kn-notice-t");
    dlg.setAttribute("aria-describedby", "kn-notice-d");
    dlg.innerHTML = '<i class="kn-notice__mark" aria-hidden="true"></i><h2 id="kn-notice-t"></h2><p id="kn-notice-d"></p><div><button class="kn-btn kn-btn--navy" type="button">확인</button></div>';
    document.body.append(dlg);
    noting = { dlg, el: null };
    fill();
    let unfit = () => {};
    const end = () => {
      if (!noting || noting.dlg !== dlg) return;
      const to = noting.el && noting.el.isConnected ? noting.el : null, b = back && back.isConnected ? back : null;
      noting = null;
      unfit();
      window.removeEventListener("hashchange", end);
      if (dlg.open) dlg.close();
      setTimeout(() => dlg.remove(), JJ.motion.ms("popup"));
      if (to) { to.scrollIntoView({ block: "center" }); to.focus({ preventScroll: true }); } else if (b) b.focus({ preventScroll: true });
    };
    dlg.addEventListener("cancel", (e) => { e.preventDefault(); end(); });
    dlg.addEventListener("keydown", (e) => { e.stopPropagation(); if (e.key === "Escape") { e.preventDefault(); end(); } });
    dlg.addEventListener("close", end);
    dlg.querySelector("button").addEventListener("click", end);
    window.addEventListener("hashchange", end);
    dlg.showModal();
    unfit = still(dlg);
    dlg.querySelector("button").focus();
  }
  // 저장 · 업로드 실패. kind: photo | file
  function failed(z, kind) {
    const k = (z && z.kind) || kind, net = z && (z.code === "network" || z.code === "down"), m = (z && z.message) || "";
    notice(k === "photo" ? "사진을 올리지 못했어요." : k === "file" ? "도안을 올리지 못했어요." : "저장하지 못했어요.",
      net && !k ? "입력한 내용은 유지됩니다. 연결 상태를 확인한 후 다시 시도해 주세요." : `${m || "연결 상태를 확인한 후 다시 시도해 주세요."} 입력한 내용은 유지됩니다.`);
  }
  // 사진 · 파일을 받지 못했을 때
  const badFile = (text, el) => notice("파일을 확인해 주세요.", text, el);
  let told = false; // 다시 연결될 때까지 한 번만
  function checkSync() {
    if (told || D().syncState() !== "error") return;
    setTimeout(() => {
      if (told || D().syncState() !== "error" || !document.querySelector(".kn, .kp")) return;
      told = true;
      if (!noting) notice("동기화하지 못했어요.", "이 기기에서 바꾼 내용은 보관돼요. 연결되면 자동으로 다시 보내요.");
    }, 300);
  }
  document.addEventListener("jj:knit-sync", (e) => { if (e.detail.state === "drive") told = false; else if (e.detail.state === "error") checkSync(); });
  document.addEventListener("jj:knit-reject", (e) => { const t = e.detail.message || "저장할 수 없는 내용이 있어요."; if (document.querySelector(".kn, .kp")) notice("저장하지 못했어요.", t); else JJ.toast(t); });

  // 확인 · 알림: 보이는 화면 가운데에 두고, 떠 있는 동안 뒤가 밀리지 않게
  function still(dlg) {
    const off = JJ.knitM.fitViewport(dlg), stop = (e) => { if (dlg.scrollHeight <= dlg.clientHeight + 1 || e.target === dlg) e.preventDefault(); };
    dlg.addEventListener("touchmove", stop, { passive: false });
    return () => { off(); dlg.removeEventListener("touchmove", stop); };
  }
  const outside = (d, e) => { const r = d.getBoundingClientRect(); return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom; };

  /* ---------- 검색 추천 목록 (방향키 · Enter · Esc) ---------- */
  // find(글자) → [{ html, pick() , keep? }]   keep: 골라도 목록을 닫지 않음(분류 고르기)
  // 모바일 폭에서는 목록 대신 선택 화면(knit-pick.js)을 씀 — 글자판이 뜨지 않게 읽기 전용으로
  function tapOnly(input) {
    const set = () => { input.readOnly = JJ.knitM.small(); };
    set();
    ["pointerdown", "focus"].forEach((n) => input.addEventListener(n, set));
  }
  function combo(input, ul, find) {
    tapOnly(input);
    let items = [], at = -1;
    const mark = (n) => { at = n; [...ul.children].forEach((li, i) => { li.setAttribute("aria-selected", String(i === at)); if (i === at) { input.setAttribute("aria-activedescendant", li.id); li.scrollIntoView({ block: "nearest" }); } }); if (at < 0) input.removeAttribute("aria-activedescendant"); };
    function open() {
      if (JJ.knitM.small()) return;
      items = find(input.value.trim());
      ul.innerHTML = items.map((x, i) => `<li role="option" id="${ul.id}-${i}" data-i="${i}" aria-selected="false">${x.html}</li>`).join("");
      ul.hidden = !items.length;
      ul.scrollTop = 0;
      input.setAttribute("aria-expanded", String(!!items.length));
      mark(items.length && input.value.trim() ? 0 : -1);
    }
    function shut() { ul.hidden = true; input.setAttribute("aria-expanded", "false"); input.removeAttribute("aria-activedescendant"); }
    function choose(i) { const x = items[i]; if (!x) return; if (!x.keep) shut(); x.pick(); if (x.keep) open(); }
    input.addEventListener("focus", () => { open(); });
    input.addEventListener("click", () => { if (ul.hidden) open(); });
    input.addEventListener("input", open);
    input.addEventListener("blur", () => setTimeout(() => { if (document.activeElement !== input) shut(); }, JJ.knitM.touch() ? 300 : 120));
    input.addEventListener("keydown", (e) => {
      if (e.isComposing) return;
      if (e.key === "Escape" && !ul.hidden) { e.preventDefault(); e.stopPropagation(); shut(); }
      else if ((e.key === "ArrowDown" || e.key === "ArrowUp")) { e.preventDefault(); if (ul.hidden) open(); else if (items.length) mark((at + (e.key === "ArrowDown" ? 1 : at < 0 ? 0 : -1) + items.length) % items.length); }
      else if (e.key === "Enter") { e.preventDefault(); if (!ul.hidden && at >= 0) choose(at); }
    });
    // 손가락은 목록을 밀어 볼 수 있도록 떼었을 때(click) 고름
    let finger = false;
    ul.addEventListener("pointerdown", (e) => { finger = e.pointerType === "touch"; if (finger) return; e.preventDefault(); const li = e.target.closest("[data-i]"); if (li) choose(Number(li.dataset.i)); });
    ul.addEventListener("click", (e) => { if (!finger) return; const li = e.target.closest("[data-i]"); if (li) choose(Number(li.dataset.i)); });
    return { open, shut };
  }
  const attrs = (id) => `role="combobox" aria-expanded="false" aria-controls="${id}" aria-autocomplete="list" autocomplete="off"`;

  /* ---------- 바늘 ---------- */
  function needles(box, text, onChange) {
    const N = JJ.knitNeedles, tags = N.split(text);
    box.className = "kn-needle";
    box.innerHTML = `<div class="kn-needle__in"><span data-tags></span><input id="kn-tool" maxlength="80" ${attrs("kn-tool-list")} placeholder="바늘 종류 · 호수 · mm 로 찾기"></div><ul class="sm-sugg kn-sugg" id="kn-tool-list" role="listbox" hidden></ul>`;
    const input = box.querySelector("input"), wrap = box.querySelector("[data-tags]");
    function paint() { JJ.motion.swap(wrap, () => { wrap.innerHTML = tags.map((t) => `<span class="kn-tag" data-tag="${esc(t)}">${esc(t)}<button type="button" data-untag="${esc(t)}" aria-label="${esc(t)} 빼기"></button></span>`).join(""); }); input.placeholder = JJ.knitM.small() ? (tags.length ? "더 고르기" : "눌러서 바늘 고르기") : tags.length ? "바늘 더하기" : "바늘 종류 · 호수 · mm 로 찾기"; }
    const choose = () => JJ.knitPick.needles({ tags: () => tags.slice(), toggle(t) { const i = tags.indexOf(t); if (i >= 0) tags.splice(i, 1); else tags.push(t); paint(); onChange(); box.dispatchEvent(new Event("change", { bubbles: true })); } });
    function add(t) { const v = t.replace(/,/g, " ").replace(/\s+/g, " ").trim(); if (v && !tags.includes(v)) tags.push(v); input.value = ""; paint(); onChange(); if (!JJ.knitM.touch()) input.focus(); }
    const list = combo(input, box.querySelector("ul"), (q) => {
      if (!q) return N.CATS.map((c) => ({ html: `<b>${esc(c)}</b><span>규격 보기</span>`, keep: true, pick() { input.value = `${c === "기타 바늘" ? "기타" : c.replace(/\(.*\)/, "")} `; } }));
      const found = N.search(q).filter((x) => !tags.includes(x.label)).map((x) => ({ html: `<b>${esc(x.label)}</b><span>${esc(x.note || x.cat)}</span>`, pick: () => add(x.label) }));
      const exact = tags.includes(q) || found.some((x) => x.html.includes(`<b>${esc(q)}</b>`));
      return exact ? found : [...found, { html: `<b>「${esc(q)}」 직접 추가</b><span>목록에 없는 바늘</span>`, pick: () => add(q) }];
    });
    box.addEventListener("click", (e) => { const b = e.target.closest("[data-untag]"); if (b) { tags.splice(tags.indexOf(b.dataset.untag), 1); paint(); onChange(); if (!JJ.knitM.small()) input.focus(); list.shut(); } else if (!e.target.closest(".kn-needle__in")) return; else if (JJ.knitM.small()) choose(); else if (e.target !== input) input.focus(); });
    input.addEventListener("keydown", (e) => { if (JJ.knitM.small()) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); choose(); } return; } if (e.key === "Backspace" && !input.value && tags.length && !e.isComposing) { tags.pop(); paint(); onChange(); list.open(); } });
    paint();
    // 고르지 않고 적어만 둔 글자도 잃지 않게 함께 저장
    return { set(t) { tags.splice(0, tags.length, ...N.split(t)); input.value = ""; paint(); }, value: () => N.join([...new Set([...tags, input.value.replace(/,/g, " ").trim()].filter(Boolean))]) };
  }

  /* ---------- 참고 사진: 도안 연계 | 직접 등록 ---------- */
  const MAX = 10;
  function refs(box, w, onChange) {
    let pid = w.patternId && D().pattern(w.patternId) ? w.patternId : "", find = !pid;
    let mode = w.refMode || ((w.refs || []).length ? "upload" : "pattern");
    let items = (w.refs || []).map((p) => ({ key: p.id, p }));
    const done = new Map();
    let at = 0, swapAt = -1;
    const first = () => JSON.stringify([mode, pid, items.map((x) => x.key)]), start = first();
    const pic = (x) => (x.p ? UI().img(x.p, "", true) : `<img src="${esc(x.url)}" alt="">`);
    function patternHtml() {
      const p = pid && D().pattern(pid), c = patternCover(p);
      if (p && !find) return `<div class="kn-ref__pat"><b>${esc(p.name)}</b><span><a class="kn-link" href="#${JJ.router.toPlain(`/knit/pattern/${p.id}`)}" target="_blank" rel="noopener">도안 열기</a><button class="kn-link" type="button" data-change>변경</button><button class="kn-link" type="button" data-off>해제</button></span></div>
        <div class="kn-ref__pic">${c ? UI().img(c, `${p.name} 대표 사진`, true) : ""}</div>`;
      const any = D().patterns().length;
      return `<div class="kn-ref__find"><input class="sm-in" id="kn-pat" maxlength="60" ${attrs("kn-pat-list")} aria-label="도안 찾기" placeholder="${any ? "도안 이름으로 찾기" : "등록된 도안이 없어요"}"${any ? "" : " disabled"}><ul class="sm-sugg kn-sugg kn-sugg--pat" id="kn-pat-list" role="listbox" hidden></ul></div>
        <div class="kn-ref__pic kn-ref__pic--none"><p>${any ? "도안을 고르면 대표 사진이 여기에 보여요." : "도안 보기에서 도안을 등록하면 연결할 수 있어요."}</p></div>`;
    }
    const choosePat = () => JJ.knitPick.pattern({ now: pid, onPick(v) { pid = v; find = false; paint(); onChange(); box.dispatchEvent(new Event("change", { bubbles: true })); } });
    function uploadHtml() {
      const input = (label, cls) => `<label class="${cls}"><input type="file" accept="${JJ.knitM.accept}" multiple aria-label="참고 사진 ${label}" data-file><span>${label}</span></label>`;
      const bar = JJ.photoPick.bar({ label: "참고 사진", attrs: " data-file" });
      if (!items.length) return `${bar}<label class="kn-ref__drop"><input type="file" accept="${JJ.knitM.accept}" multiple aria-label="참고 사진 추가" data-file><span>${JJ.knitM.touch() ? "눌러서 사진 고르기 · 촬영" : "사진을 끌어 놓거나 눌러서 고르기"}</span><small>선택 입력</small></label>`;
      at = Math.min(at, items.length - 1);
      return `${items.length < MAX ? bar : ""}<div class="kn-ref__pic">${pic(items[at])}</div>
        <div class="kn-ref__row"><div class="kn-thumbs">${items.length > 1 ? items.map((x, i) => `<button type="button" data-at="${i}" aria-label="참고 사진 ${i + 1}" aria-pressed="${i === at}">${x.p ? UI().img(x.p, "") : `<img src="${esc(x.url)}" alt="">`}</button>`).join("") : ""}</div>
        <div class="kn-ref__acts">${items.length < MAX ? input("추가", "kn-link kn-file") : ""}<label class="kn-link kn-file"><input type="file" accept="${JJ.knitM.accept}" aria-label="이 사진 변경" data-swap><span>변경</span></label><button class="kn-link" type="button" data-rm>삭제</button></div></div>`;
    }
    function paint() {
      JJ.motion.swap(box, () => {
        box.innerHTML = `<span class="sm-lab kn-h">참고 사진</span><div class="kn-seg kn-seg--sm" role="tablist" aria-label="참고 사진">${[["pattern", "도안 연계"], ["upload", "직접 등록"]].map(([k, l]) => `<button type="button" role="tab" data-mode="${k}" aria-selected="${mode === k}"${mode === k ? ' class="is-active"' : ""}>${l}</button>`).join("")}</div>${mode === "pattern" ? patternHtml() : uploadHtml()}${mode === "upload" && pid && D().pattern(pid) ? `<p class="sm-note">연결한 도안 · ${esc(D().pattern(pid).name)}</p>` : ""}`;
      });
      JJ.cloud.hydrate(box);
      const input = box.querySelector("#kn-pat");
      if (!input) return;
      combo(input, box.querySelector("ul"), (q) => {
        const k = q.toLowerCase().replace(/\s+/g, "");
        const xs = D().patterns().filter((p) => `${p.name}${p.source || ""}`.toLowerCase().replace(/\s+/g, "").includes(k)).slice(0, 30);
        setTimeout(() => JJ.cloud.hydrate(box));
        return xs.length ? xs.map((p) => ({ html: `<i class="kn-sugg__pic">${UI().img(patternCover(p), "")}</i><b>${esc(p.name)}</b><span>${esc(D().cat(p.catId).name)}</span>`, pick() { pid = p.id; find = false; paint(); onChange(); } })) : [{ html: "<span>찾는 도안이 없어요.</span>", keep: true, pick() {} }];
      });
      input.addEventListener("click", () => { if (JJ.knitM.small()) choosePat(); });
      // 변경하려다 그만두면 원래 도안으로
      input.addEventListener("keydown", (e) => { if (e.key === "Escape" && pid && find) { e.preventDefault(); e.stopPropagation(); find = false; paint(); } });
      input.addEventListener("blur", () => setTimeout(() => { if (pid && find && box.contains(input) && document.activeElement !== input) { find = false; paint(); } }, 200));
    }
    async function add(files) {
      const swapTo = swapAt;
      swapAt = -1;
      const got = await JJ.knitM.normalize(files);
      if (!box.isConnected) return;
      let { bad } = got;
      swapAt = swapTo;
      got.ok.forEach((file) => {
        if (swapAt < 0 && items.length >= MAX) { bad = `참고 사진은 ${MAX}장까지 등록할 수 있어요.`; return; }
        const x = { key: D().newId("new"), file, url: URL.createObjectURL(file) };
        if (swapAt >= 0) { if (items[swapAt].url) URL.revokeObjectURL(items[swapAt].url); items[swapAt] = x; swapAt = -1; } else { items.push(x); at = items.length - 1; }
      });
      swapAt = -1;
      mode = "upload"; paint(); onChange();
      if (bad) badFile(bad);
    }
    box.addEventListener("change", (e) => { if (!e.target.files) return; if ("swap" in e.target.dataset) swapAt = at; const fs = [...e.target.files]; if (fs.length) add(fs); });
    box.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      const s = b.dataset;
      if ("boxpick" in s) {
        JJ.photoPick.open({ max: MAX - items.length, skip: items.map((x) => x.key) }).then((xs) => { if (!xs.length || !box.isConnected) return; xs.forEach((p) => items.push({ key: p.id, p })); at = items.length - 1; paint(); onChange(); box.dispatchEvent(new Event("change", { bubbles: true })); });
      } else if (s.mode) { if (s.mode === mode) return; mode = s.mode; paint(); onChange(); box.querySelector(`[data-mode="${mode}"]`).focus(); }
      else if ("change" in s && JJ.knitM.small()) choosePat();
      else if ("change" in s) { find = true; paint(); box.querySelector("#kn-pat").focus(); }
      else if ("off" in s) { pid = ""; find = true; paint(); onChange(); const i = box.querySelector("#kn-pat"); if (!i.disabled) i.focus(); }
      else if (s.at) { at = Number(s.at); paint(); box.querySelector(`[data-at="${at}"]`).focus(); }
      else if ("rm" in s) { const x = items.splice(at, 1)[0]; if (x.url) URL.revokeObjectURL(x.url); at = Math.max(0, at - 1); paint(); onChange(); const n = box.querySelector("[data-rm], [data-file]"); if (n) n.focus(); }
    });
    box.addEventListener("dragover", (e) => { if ([...e.dataTransfer.types].includes("Files")) { e.preventDefault(); box.classList.add("is-over"); } });
    box.addEventListener("dragleave", (e) => { if (!box.contains(e.relatedTarget)) box.classList.remove("is-over"); });
    box.addEventListener("drop", (e) => { e.preventDefault(); box.classList.remove("is-over"); if (e.dataTransfer.files.length) add(e.dataTransfer.files); });
    paint();
    return {
      // 작성 중 임시 저장 · 복원
      state: () => ({ mode, pid, photos: items.map((x) => (x.p ? { p: x.p } : { key: x.key, file: x.file })) }),
      restore(s) {
        items.forEach((x) => x.url && URL.revokeObjectURL(x.url));
        items = (s.photos || []).map((x) => (x.p ? { key: x.p.id, p: x.p } : { key: x.key, file: x.file, url: URL.createObjectURL(x.file) }));
        mode = s.mode || mode; pid = s.pid && D().pattern(s.pid) ? s.pid : ""; find = !pid; at = 0; paint();
      },
      changed: () => first() !== start,
      patternId: () => pid,
      mode: () => mode,
      refresh: () => { if (pid && !D().pattern(pid)) { pid = ""; find = true; } if (mode === "pattern" && !find) paint(); }, // 도안 대표 사진이 바뀌면
      async upload(say) {
        const out = [], fresh = items.filter((x) => x.file).length;
        let n = 0;
        for (const x of items) {
          let p = x.p || done.get(x.key);
          if (x.p && !JJ.photoBox.alive(x.p)) throw new Error(`저장된 사진 「${x.p.name || "사진"}」이 보관함에서 삭제되었어요. 그 사진을 빼고 다시 저장해 주세요.`);
          if (x.file) say(`사진 올리는 중 ${++n}/${fresh}`);
          if (!p) {
            try { p = await JJ.knitM.send(x.file); } catch (e) { throw JJ.knitM.sendFail(n, e); }
            done.set(x.key, p);
          }
          out.push(p);
        }
        return out;
      },
      cancel() { if (JJ.cloud.enabled && done.size) JJ.cloud.discard([...done.values()]); },
      used(list) { const ids = new Set(list.map((p) => p.id)), left = [...done.values()].filter((p) => !ids.has(p.id)); if (JJ.cloud.enabled && left.length) JJ.cloud.discard(left); done.clear(); },
      free() { items.forEach((x) => x.url && URL.revokeObjectURL(x.url)); },
    };
  }

  // 같은 크기의 선택 버튼 (한 가지만)
  const choiceHtml = (name, xs, now, aria, cls) => `<div class="kn-purp ${cls || ""}" style="--n:${xs.length}" role="group" aria-label="${aria}" data-choice="${name}">${xs.map(([k, l]) => `<button type="button" data-pick="${name}" data-v="${k}" aria-pressed="${now === k}">${l}</button>`).join("")}</div>`;
  const pick = (root, name, v) => { const g = root.querySelector(`[data-choice="${name}"]`); if (g) JJ.motion.swap(g, () => g.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.v === v)))); };
  const purposeHtml = (now) => choiceHtml("purpose", PURPOSES, now, "제작 목적");
  // 수량: 줄이기 · 직접 입력 · 늘리기
  const stepper = (id, v) => `<div class="kc-step"><button type="button" data-stepby="-1" aria-label="하나 줄이기">−</button><input class="sm-in" id="${id}" name="qty" type="number" min="1" max="9999" inputmode="numeric" value="${v || 1}"><button type="button" data-stepby="1" aria-label="하나 늘리기">+</button></div>`;
  function stepperOn(root) {
    root.addEventListener("click", (e) => {
      const b = e.target.closest("[data-stepby]");
      if (!b) return;
      const i = b.parentNode.querySelector("input");
      i.value = Math.min(9999, Math.max(1, (Math.floor(Number(i.value)) || 0) + Number(b.dataset.stepby)));
      i.dispatchEvent(new Event("input", { bubbles: true }));
    });
  }
  // 선물 기록 (제작 목적이 선물용일 때만 보임, 모두 선택)
  const giftHtml = (g, on) => { const x = g || {}; return `<div class="kn-gift" data-gift${on ? "" : " hidden"}><div class="kn-two"><div class="sm-f"><label class="sm-lab" for="kn-gto">선물 받을 사람</label><input class="sm-in" id="kn-gto" name="giftTo" maxlength="60" value="${esc(x.to)}" autocomplete="off"></div><div class="sm-f"><label class="sm-lab" for="kn-gdate">전달 날짜</label><input class="sm-in" id="kn-gdate" name="giftDate" type="date" value="${esc(x.date)}"></div></div><div class="sm-f"><label class="sm-lab" for="kn-gnote">선물 메모</label><input class="sm-in" id="kn-gnote" name="giftNote" maxlength="500" value="${esc(x.note)}" autocomplete="off"></div></div>`; };
  const giftRead = (f, purpose) => (purpose === "gift" ? { to: f.giftTo.value.trim(), date: f.giftDate.value, note: f.giftNote.value.trim() } : null);
  const giftShow = (root, purpose) => { const g = root.querySelector("[data-gift]"); if (g && g.hidden === (purpose === "gift")) JJ.motion.resize(g.parentNode, () => { g.hidden = purpose !== "gift"; }); };
  const purposeRow = (now) => `<div class="kn-row"><span class="sm-lab">제작 목적</span>${purposeHtml(now)}</div>`;
  return { tapOnly, stepper, stepperOn, giftHtml, giftRead, giftShow, PURPOSES, purposeName, purposeHtml, purposeRow, choiceHtml, pick, notice, failed, badFile, checkSync, patternCover, refPics, confirmLeave, needles, refs };
})();
