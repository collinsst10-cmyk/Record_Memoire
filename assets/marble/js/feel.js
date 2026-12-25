/**
 * CREW MARBLE — 손맛: 단추 누르는 느낌(눌림 · 물결 · 딸깍 소리 · 진동) · 창 닫힘 · 화면 전환 · 돈 숫자 튐
 * 규칙 · 화면 코드(app.js)는 건드리지 않고 밖에서 지켜보며 얹음. 모양은 css/feel.css
 */
(function (root) {
  const D = document, calm = root.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches, PRESS = ".bt, .roll, .ib, .row, .kd, button.nm";
  const tick = (ms) => { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {} };
  // 단추: 누르는 순간 눌림 + 물결 + 딸깍, 떼면 통 하고 돌아옴
  D.addEventListener("pointerdown", (e) => {
    const b = e.target.closest && e.target.closest(PRESS); if (!b || b.disabled) return;
    b.classList.add("is-down"); tick(8); if (root.CM && CM.sound) CM.sound.play("press", .5);
    if (calm || !b.matches(".bt, .roll, .ib")) return;
    const r = b.getBoundingClientRect(), i = D.createElement("i"); i.className = "rip"; i.style.setProperty("--x", e.clientX - r.left + "px"); i.style.setProperty("--y", e.clientY - r.top + "px"); i.style.setProperty("--d", Math.max(r.width, r.height) * 2.2 + "px");
    b.append(i); setTimeout(() => i.remove(), 520);
  }, { passive: true });
  const up = () => D.querySelectorAll(".is-down").forEach((b) => { b.classList.remove("is-down"); if (root.CM && CM.sound) CM.sound.play("release", .5); if (!calm && b.matches(".bt, .roll")) { b.classList.add("is-pop"); setTimeout(() => b.classList.remove("is-pop"), 330); } });
  ["pointerup", "pointercancel", "blur"].forEach((k) => addEventListener(k, up, { passive: true }));

  // 창이 닫힐 때: 사라지기 직전 모습을 잠깐 남겨 작아지며 사라지게
  const layer = D.getElementById("layer"); let keep = null, mine = false;
  if (layer && !calm) new MutationObserver(() => {
    if (mine) return;
    if (!layer.hidden && layer.firstElementChild) { keep = layer.innerHTML; return; }
    if (layer.hidden && !layer.firstElementChild && keep) { // 닫힘: 내용을 잠깐 되살려 닫히는 모습만 보여 줌(누를 수 없음)
      mine = true; layer.innerHTML = keep; keep = null; layer.classList.add("is-out"); layer.hidden = false;
      setTimeout(() => { if (layer.classList.contains("is-out")) { layer.hidden = true; layer.innerHTML = ""; layer.classList.remove("is-out"); } }, 190);
      Promise.resolve().then(() => { mine = false; });
    }
  }).observe(layer, { attributes: true, attributeFilter: ["hidden"], childList: true });

  // 첫 화면 ↔ 게임판: 가운데에서 열리는 하늘
  const hud = D.getElementById("hud"); let first = true;
  if (hud && !calm) new MutationObserver(() => { if (first) { first = false; if (hud.hidden) return; } if (!hud.hidden) { hud.classList.add("is-in"); setTimeout(() => hud.classList.remove("is-in"), 900); } const w = D.createElement("div"); w.className = "wipe"; D.body.append(w); setTimeout(() => w.remove(), 720); }).observe(hud, { attributes: true, attributeFilter: ["hidden"] });

  // 돈이 바뀌면 숫자가 튐(오르면 초록, 내리면 빨강)
  const plates = D.getElementById("plates"), was = {}, num = (t) => { const m = String(t).replace(/,/g, "").match(/-?\d+(\.\d+)?/g); return m ? m.reduce((a, v, k) => a + parseFloat(v) * (k === 0 && m.length > 1 ? 10000 : 1), 0) : null; };
  if (plates) new MutationObserver(() => plates.querySelectorAll(".pl").forEach((p) => {
    const k = p.dataset.k, s = p.querySelector("[data-cash]"); if (!s) return; const v = num(s.textContent), o = was[k]; was[k] = v;
    const g = CM.app && CM.app.D; p.classList.toggle("is-danger", !!g && g.phase !== "end" && !!g.players[k] && g.players[k].alive && CM.engine.risk(g, +k).out > CM.economy.danger.out); // 파산 위기: 붉은 테두리(보이는 판 D 로 계산)
    if (calm || o == null || v == null || o === v) return; s.classList.add(v > o ? "is-up" : "is-dn"); setTimeout(() => s.classList.remove("is-up", "is-dn"), 520);
  })).observe(plates, { childList: true, subtree: true, characterData: true });
  /* 확대했을 때만 보이는 「전체 보기」 단추(scene.js 의 두 손가락 확대) */
  { const cv = document.getElementById("board"), hud = document.getElementById("hud"); if (cv && hud) { const b = document.createElement("button"); b.id = "zreset"; b.className = "ib"; b.hidden = true; b.textContent = "전체 보기"; hud.append(b); b.onclick = () => cv.dispatchEvent(new CustomEvent("cm:reset")); cv.addEventListener("cm:zoom", (e) => { b.hidden = !(e.detail > 1.01); document.body.classList.toggle("is-zoom", e.detail > 1.01); }); } }
  /* 그래픽 품질: 설정 창에 한 줄 얹음(낮음 · 보통 · 높음). 이 기기에만 저장, 판 그리기(scene.js)와 배경 움직임에만 영향 */
  { const cv = document.getElementById("board"), layer = document.getElementById("layer"), get = () => { try { return localStorage.getItem("cm.gfx") || "std"; } catch (e) { return "std"; } }, mark = () => { document.body.classList.toggle("gfx-low", get() === "low"); };
    mark(); if (cv && layer && window.MutationObserver) {
      new MutationObserver(() => { const set = layer.querySelector(".set:not([data-gfx-on])"); if (!set) return; set.dataset.gfxOn = "1"; const row = document.createElement("div"); row.className = "opt"; row.innerHTML = `<span>그래픽</span><div class="sg" data-gfx>${[["low", "낮음"], ["std", "보통"], ["high", "높음"]].map(([v, t]) => `<button data-v="${v}" aria-pressed="${v === get()}">${t}</button>`).join("")}</div>`; const two = set.querySelector(".two"); two ? set.insertBefore(row, two) : set.append(row); }).observe(layer, { childList: true, subtree: true });
      layer.addEventListener("click", (e) => { const b = e.target.closest("[data-gfx] button"); if (!b) return; try { localStorage.setItem("cm.gfx", b.dataset.v); } catch (err) {} [...b.parentNode.children].forEach((x) => x.setAttribute("aria-pressed", x === b)); mark(); cv.dispatchEvent(new CustomEvent("cm:gfx", { detail: b.dataset.v })); });
    } }
})(globalThis);
