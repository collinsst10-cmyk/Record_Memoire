/**
 * CREW MARBLE — 휴대폰에서 늘 가로 (사용자 2027-01-02 「누워서 하면 세로로 바뀌고 매번 설정하는것도 귀찮은제」)
 * 아이폰 사파리에는 화면 방향을 묶는 기능(screen.orientation.lock)이 없어, 화면이 세로가 되면 게임을 담은 틀을 90도 돌려 그림
 *   · 게임은 틀 안의 화면이라 너비 · 높이 · 누른 자리가 모두 가로 그대로 — 게임 코드는 세로인지 몰라도 됨
 *   · index.html 이 휴대폰이면 land.html 로 보냄. 아이패드 · PC 는 오지 않음
 *   · 노치 여백은 안쪽에서 env() 로 읽으면 방향이 어긋나므로 여기서 재어 --sl · --sr · --st · --sb 로 넣어 줌. 게임 CSS 는 env() 대신 이 값을 쓸 것
 */
(function (root) {
  const D = document, box = D.getElementById("box"), safe = D.getElementById("safe"), type = D.getElementById("type"), field = type.querySelector("input"), KEY = "cm.side";
  const f = D.createElement("iframe"); f.title = "CREW MARBLE"; f.allow = "microphone; autoplay; fullscreen; web-share; clipboard-write; screen-wake-lock";
  let side = 90, turned = false, src = null;
  try { side = +localStorage.getItem(KEY) === -90 ? -90 : 90; } catch (e) { /* 저장을 막은 기기 */ }

  function pad(doc) {
    const c = getComputedStyle(safe), [t, r, b, l] = ["Top", "Right", "Bottom", "Left"].map((k) => parseFloat(c["padding" + k]) || 0), long = Math.max(t, b), s = doc.documentElement.style;
    const v = turned ? { sl: long, sr: long, st: 0, sb: 0 } : { sl: l, sr: r, st: t, sb: b }; // 세로일 때 위 · 아래 여백이 돌린 화면의 양옆. 가로일 때처럼 양쪽을 같게
    Object.keys(v).forEach((k) => s.setProperty("--" + k, v[k] + "px"));
  }
  function fit() {
    const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return;
    turned = h > w;
    if (!turned) { const a = typeof root.orientation === "number" ? root.orientation : ((screen.orientation && screen.orientation.angle) || 0), n = a === -90 || a === 270 ? -90 : a === 90 ? 90 : 0; if (n && n !== side) { side = n; try { localStorage.setItem(KEY, n); } catch (e) { /* 저장을 막은 기기 */ } } } // 누워서 세로로 바뀌어도 들고 있던 쪽 그대로
    f.style.width = (turned ? h : w) + "px"; f.style.height = (turned ? w : h) + "px"; f.style.transform = `translate(-50%, -50%)${turned ? ` rotate(${side}deg)` : ""}`;
    if (!turned) done(); try { if (f.contentDocument) pad(f.contentDocument); } catch (e) { /* 아직 여는 중 */ }
  }

  /* 글자 적기: 안쪽 칸을 누르면 똑바로 선 칸에서 적고 그대로 옮겨 줌 */
  function send() { if (!src) return; src.value = field.value; if (src.value !== field.value) field.value = src.value; ["input", "change"].forEach((k) => src.dispatchEvent(new f.contentWindow.Event(k, { bubbles: true }))); }
  function done() { if (!src) return; send(); src = null; type.hidden = true; field.blur(); }
  function ask(e) {
    const i = e.target; if (!turned || !i.matches || !i.matches("input:not([type]), input[type=text], input[type=search], textarea")) return;
    src = i; ["maxLength", "inputMode", "placeholder", "value"].forEach((k) => { field[k] = i[k]; }); field.setAttribute("aria-label", i.getAttribute("aria-label") || i.placeholder || "글자 적기"); type.hidden = false; field.focus();
  }
  field.addEventListener("input", (e) => { if (!e.isComposing) send(); }); field.addEventListener("compositionend", send); field.addEventListener("blur", () => setTimeout(() => { if (D.activeElement !== field) done(); }, 120));
  type.addEventListener("submit", (e) => { e.preventDefault(); const i = src; done(); if (i) i.dispatchEvent(new f.contentWindow.KeyboardEvent("keydown", { key: "Enter", bubbles: true })); });

  root.LAND = { join(doc) { pad(doc); doc.addEventListener("focusin", ask); } }; // index.html 이 열리자마자 부름
  box.append(f); fit(); f.src = "index.html" + location.search + location.hash;
  new ResizeObserver(fit).observe(box); ["resize", "orientationchange", "pageshow"].forEach((k) => addEventListener(k, fit));
  if (screen.orientation && screen.orientation.addEventListener) screen.orientation.addEventListener("change", fit);
})(globalThis);
