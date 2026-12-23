/**
 * 조안코안 › 도안 보기 › AI 추천 — 도안 하나 (#/knit/ai/아이디)
 * ---------------------------------------------------------
 * 왼쪽: 칸 그림(확대 · 축소) 또는 뜨는 방법(다 뜬 줄은 눌러서 표시) | 오른쪽: 모양 · 치수 · 게이지 · 준비물 · 담기
 * 고른 치수 · 게이지 · 표시한 줄은 이 기기에만 저장. 모양은 knit-ai.css, 자료 · 계산은 knit-ai.js
 * 맨 위 머리 줄은 열람 화면과 같은 밝고 불투명한 sticky 막대(.kp-toolbar) — 아이패드 맨 위 흐림 때문에 바꾸지 말 것
 */
JJ.views.knitAi = (function () {
  const A = () => JJ.knitAi, esc = (v) => JJ.esc(v == null ? "" : String(v));
  const svg = (d) => `<svg class="kp-ic" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const BACK = "#/knit/patterns/ai";
  const YARN = [["가는 실", [28, 38]], ["보통 실", [22, 30]], ["도톰한 실", [18, 25]], ["굵은 실", [14, 20]]];
  const render = () => `<div class="kp kp-desk kai-one" data-kaone>
      <header class="kp-toolbar"><a class="kp-control kp-back" href="${BACK}" aria-label="AI 추천 목록으로">${svg('<path d="M15 5l-7 7 7 7"/>')}</a>
        <h1 class="kp-name"><span data-n>AI 추천 도안</span><small class="kp-sub" data-s></small></h1>
        <button type="button" class="kai-next" data-next hidden>다른 도안</button></header>
      <div class="kai-body" data-b><p class="kai-wait" role="status">도안을 펼치고 있어요.</p></div></div>`;

  function mount(root, params) {
    const area = root.querySelector("[data-kaone]"), $ = (s) => area.querySelector(s), html = document.documentElement;
    const theme = document.querySelector('meta[name="theme-color"]'), was = theme && theme.content;
    if (theme) theme.content = "#F6F1E4";
    html.classList.add("kp-viewing");
    let alive = true, x = null, d = null, opt = {}, done = new Set(), tab = "how", zoom = 1, saving = false;
    const doneKey = () => `done.${x.id}.${d.size || ""}`;
    const calc = () => { try { d = A().info(x, opt); } catch (e) { opt.gauge = null; d = A().info(x, opt); JJ.toast("이 게이지로는 코 수가 맞지 않아 기본 게이지로 돌렸어요."); } done = new Set(A().store.get(doneKey()) || []); };

    function side() {
      const own = A().keptAs(x, d), g = opt.gauge || x.gauge, knit = x.craft === "대바늘";
      const sizes = x.sizes && x.sizes.length > 1 ? `<section class="kai-box"><h2>치수</h2><div class="kai-chips" role="group" aria-label="치수">${x.sizes.map(([k, l]) => `<button type="button" data-size="${esc(k)}" aria-pressed="${k === d.size}" class="${k === d.size ? "is-on" : ""}">${esc(l)}</button>`).join("")}</div></section>` : "";
      const gauge = x.make && !x.noGauge ? `<section class="kai-box"><h2>내 게이지 <small>10cm에</small></h2>
          ${knit ? `<div class="kai-chips" role="group" aria-label="실 굵기">${YARN.map(([l, v]) => `<button type="button" data-yarn="${v}" aria-pressed="${String(g) === String(v)}" class="${String(g) === String(v) ? "is-on" : ""}">${l}</button>`).join("")}</div>` : ""}
          <div class="kai-gauge"><label><input data-g0 inputmode="numeric" maxlength="2" value="${g[0]}" aria-label="10cm 코 수">코</label><label><input data-g1 inputmode="numeric" maxlength="2" value="${g[1]}" aria-label="10cm 단 수">단</label>${opt.gauge ? '<button type="button" class="kn-link" data-greset>기본으로</button>' : ""}</div>
          <p class="kai-tip">숫자를 바꾸면 코 수를 다시 계산해요.</p></section>` : "";
      const cols = x.colors && x.colors.length > 1 ? `<section class="kai-box"><h2>색</h2><ul class="kai-cols">${x.colors.map(([n, h]) => `<li><i style="background:#${esc(h)}"></i>${esc(n)}</li>`).join("")}</ul></section>` : "";
      return `<div class="kai-hero"><canvas data-pic="${esc(x.id)}" aria-hidden="true"></canvas></div>
        ${x.chart ? '<button type="button" class="kai-go" data-count>칸 세기로 뜨기</button>' : ""}
        ${own ? `<a class="kai-keep is-in" href="#/knit/pattern/${esc(own.id)}">내 도안에서 열기</a>` : `<button type="button" class="kai-keep" data-keep${saving ? " disabled" : ""}>내 도안에 담기</button>`}
        ${sizes}${gauge}
        <section class="kai-box"><h2>준비물</h2><dl class="kai-need"><div><dt>크기</dt><dd>${esc(d.sz)}</dd></div>${d.gauge && !(x.make && !x.noGauge) ? `<div><dt>게이지</dt><dd>${esc(d.gauge)}</dd></div>` : ""}${d.need.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl></section>
        ${cols}
        <p class="kai-src">${x.src ? `원본: ${esc(x.src)}. 저작권이 끝난 책에서 옮겼어요.${x.note ? ` ${esc(x.note)}` : ""}` : "코 수를 계산해 만든 도안이고, 실제로 떠 본 적은 없어요. 작은 조각으로 게이지부터 맞춰 주세요."}</p>`;
    }
    function how() {
      let n = 0; const total = d.steps.reduce((s, y) => s + y.xs.length, 0);
      return `<p class="kai-prog"><b data-dn>${done.size}</b> / ${total}줄<small>다 뜬 줄을 누르면 표시돼요.</small>${done.size ? '<button type="button" class="kn-link" data-wipe>처음부터</button>' : ""}</p>
        ${d.steps.map((s) => `<section class="kai-step"><h2>${esc(s.h)}</h2><ol>${s.xs.map((t) => { const i = n++; return `<li><button type="button" data-ln="${i}" aria-pressed="${done.has(i)}"><i aria-hidden="true"></i><span>${esc(t).replace(/→ ?((?:[가-힣]+ )?\d[\d,]*코)/g, "<b>→ $1</b>")}</span></button></li>`; }).join("")}</ol></section>`).join("")}
        ${(d.tips || []).map((t) => `<p class="kai-tip">${esc(t)}</p>`).join("")}`;
    }
    const chartHtml = () => `<div class="kai-stage" data-stage tabindex="0" aria-label="${esc(x.n)} 칸 그림"><div data-hold></div></div><div class="kai-zoom" role="group" aria-label="확대 · 축소"><button type="button" data-z="-1" aria-label="축소">${svg('<path d="M5 12h14"/>')}</button><button type="button" data-z="0">맞춤</button><button type="button" data-z="1" aria-label="확대">${svg('<path d="M12 5v14M5 12h14"/>')}</button></div>`;
    let sheet = null;
    function fit() {
      const st = $("[data-stage]"); if (!st || !sheet) return;
      const k = Math.min((st.clientWidth - 24) / sheet.width, (st.clientHeight - 76) / sheet.height), cx = (st.scrollLeft + st.clientWidth / 2) / Math.max(1, st.scrollWidth), cy = (st.scrollTop + st.clientHeight / 2) / Math.max(1, st.scrollHeight);
      sheet.style.width = `${Math.round(sheet.width * k * zoom)}px`;
      st.scrollLeft = cx * st.scrollWidth - st.clientWidth / 2; st.scrollTop = cy * st.scrollHeight - st.clientHeight / 2;
    }
    function drawMain() {
      $("[data-main]").innerHTML = x.chart && tab === "chart" ? chartHtml() : `<div class="kai-how">${how()}</div>`;
      if (x.chart && tab === "chart") { sheet = sheet || A().sheet(x).cv; $("[data-hold]").append(sheet); fit(); }
    }
    function drawSide() { const el = $("[data-side]"), y = el.scrollTop; el.innerHTML = side(); el.scrollTop = y; A().paintPic(el.querySelector("canvas")); }
    function draw() {
      $("[data-n]").textContent = x.n;
      $("[data-s]").textContent = [A().groupName(x) + (x.c && x.c !== A().groupName(x) ? ` › ${x.c}` : ""), x.craft, A().LV[x.lv]].join(" · ");
      $("[data-next]").hidden = false;
      $("[data-b]").innerHTML = `<section class="kai-main">${x.chart ? `<div class="kai-tabs" role="tablist" aria-label="도안 보기 방법"><button type="button" role="tab" data-tab="chart" aria-selected="${tab === "chart"}">칸 그림</button><button type="button" role="tab" data-tab="how" aria-selected="${tab === "how"}">뜨는 방법</button></div>` : ""}<div class="kai-main__in" data-main></div></section><aside class="kai-side" data-side aria-label="도안 정보"></aside>`;
      drawSide(); drawMain();
    }
    A().load().then(() => {
      if (!alive) return;
      x = A().get(params.id);
      if (!x) { $("[data-b]").innerHTML = `<div class="kn-none"><p>도안을 찾을 수 없어요.</p><a class="kn-link" href="${BACK}">AI 추천으로 돌아가기</a></div>`; return; }
      opt = A().store.get(`opt.${x.id}`) || {}; tab = x.chart && !(x.g === "scrub" && x.c !== "그림 네모") && x.g !== "tex" ? "chart" : "how";
      calc(); draw();
    }).catch((e) => { if (alive) $("[data-b]").innerHTML = `<div class="kn-none"><p>${esc(e.message)}</p><a class="kn-link" href="${BACK}">돌아가기</a></div>`; });

    const remake = () => { A().store.set(`opt.${x.id}`, opt); calc(); drawSide(); drawMain(); };
    async function keep(b) {
      if (saving) return;
      saving = true; b.disabled = true;
      try { const at = d; await A().keep(x, at, (t) => { if (b.isConnected) b.textContent = t; }); JJ.toast("내 도안에 담았어요. 단수 · 메모 · 시간도 기록할 수 있어요."); }
      catch (e) { JJ.toast(e.message || "담지 못했어요. 잠시 뒤 다시 해 주세요."); }
      saving = false; if (alive) drawSide();
    }
    const onClick = (e) => {
      const b = e.target.closest("button"); if (!b || !x && !("next" in b.dataset)) return;
      const s = b.dataset;
      if (s.tab) { if (tab === s.tab) return; tab = s.tab; area.querySelectorAll("[data-tab]").forEach((y) => y.setAttribute("aria-selected", String(y.dataset.tab === tab))); drawMain(); }
      else if (s.z) { zoom = s.z === "0" ? 1 : Math.min(6, Math.max(1, zoom * (s.z === "1" ? 1.4 : 1 / 1.4))); fit(); }
      else if (s.ln) { const i = Number(s.ln); done.has(i) ? done.delete(i) : done.add(i); b.setAttribute("aria-pressed", String(done.has(i))); A().store.set(doneKey(), [...done]); $("[data-dn]").textContent = done.size; }
      else if ("wipe" in s) { done.clear(); A().store.set(doneKey(), []); drawMain(); }
      else if (s.size) { opt.size = s.size; remake(); }
      else if (s.yarn) { opt.gauge = s.yarn.split(",").map(Number); remake(); }
      else if ("greset" in s) { opt.gauge = null; remake(); }
      else if ("count" in s) A().count(x);
      else if ("keep" in s) keep(b);
      else if ("next" in s) A().load().then((all) => { const l = all.filter((y) => y.g === x.g && y.id !== x.id); JJ.router.go(`/knit/ai/${l[Math.floor(Math.random() * l.length)].id}`); });
    };
    const onChange = (e) => {
      if (!("g0" in e.target.dataset || "g1" in e.target.dataset)) return;
      const a = Number($("[data-g0]").value), b = Number($("[data-g1]").value);
      if (!(a >= 8 && a <= 40 && b >= 4 && b <= 60)) { JJ.toast("게이지는 8~40코, 4~60단 사이로 적어 주세요."); drawSide(); return; }
      opt.gauge = [a, b]; remake();
    };
    const onSize = () => fit();
    area.addEventListener("click", onClick); area.addEventListener("change", onChange); window.addEventListener("resize", onSize);
    return () => { alive = false; html.classList.remove("kp-viewing"); if (theme) theme.content = was; area.removeEventListener("click", onClick); area.removeEventListener("change", onChange); window.removeEventListener("resize", onSize); };
  }
  return { title: "AI 추천 도안", nav: "knit-patterns", render, mount };
})();
