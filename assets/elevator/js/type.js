/**
 * 심야 승강기 — 첫 화면의 유형 고르기(화면팀 7). 노말 = 생명력 셋, 하드코어 = 한 번에 끝(콜린스 2026-12-31). 난이도와는 다른 것.
 * 글로 설명하지 않고 피 묻은 손자국 수로 보임. 고른 것은 이 기기에 남아(ev.type) 다음에는 바로 시작하면 됨. 게임에서는 EV.type() 이 "normal" · "hard"
 */
window.EV = window.EV || {};
EV.type = () => (localStorage.getItem("ev.type") === "hard" ? "hard" : "normal");
(function () {
  const box = document.querySelector("#type"); if (!box) return;
  const N = { normal: 3, hard: 1 }, PW = 12, PH = 17, ROT = [-.24, .1, .3], DY = [2, 0, 3]; let palm = null, late = [];
  /** 손자국 하나를 점으로. 고른 쪽은 피, 아닌 쪽은 마른 자국 */
  function stamp(g, x, y, rot, on) {
    const c = document.createElement("canvas"); c.width = 18; c.height = 22; const q = c.getContext("2d", { willReadFrequently: true }); q.translate(9, 11); q.rotate(rot); q.imageSmoothingQuality = "high"; q.drawImage(palm, -PW / 2, -PH / 2, PW, PH);
    const d = q.getImageData(0, 0, 18, 22).data; for (let v = 0; v < 22; v++) for (let u = 0; u < 18; u++) { if (d[(v * 18 + u) * 4 + 3] < 84) continue; const k = Math.abs(Math.sin((u + x) * 12.9 + v * 78.2) * 43758.5) * 5 % 5 | 0; g.fillStyle = on ? ["#a01c16", "#8f1713", "#861411", "#961914", "#7a110f"][k] : ["#5a5953", "#4f4e49", "#4a4944", "#55544e", "#43423e"][k]; g.fillRect(x + u, y + v, 1, 1); }
    if (on) { g.fillStyle = "#75100e"; g.fillRect(x + 7, y + 18, 1, 5); g.fillRect(x + 11, y + 18, 1, 3); }
  }
  function draw(b, n = 9) { const c = b.querySelector("canvas"), m = N[b.dataset.type], on = b.getAttribute("aria-checked") === "true"; c.width = 4 + m * 15; c.height = 26; c.style.width = c.width + "px"; if (palm) for (let i = 0; i < Math.min(n, m); i++) stamp(c.getContext("2d"), i * 15, m > 1 ? DY[i] : 1, m > 1 ? ROT[i] : -.08, on); }
  const B = [...box.querySelectorAll("[data-type]")], mark = () => B.forEach((b) => { const on = b.dataset.type === EV.type(); b.setAttribute("aria-checked", on); b.tabIndex = on ? 0 : -1; draw(b); });
  /* 고르면 손자국이 하나씩 탁탁 찍힘 */
  function pick(b) { if (b.dataset.type === EV.type()) return; localStorage.setItem("ev.type", b.dataset.type); late.forEach(clearTimeout); mark(); draw(b, 0); late = Array.from({ length: N[b.dataset.type] }, (_, i) => setTimeout(() => { draw(b, i + 1); EV.sound && EV.sound.play("step1", { vol: .3, rate: 1.6 - i * .1 }); }, 40 + i * 110)); }
  B.forEach((b, i) => { b.onclick = () => pick(b); b.onkeydown = (e) => { if (/^Arrow/.test(e.key)) { e.preventDefault(); const o = B[1 - i]; pick(o); o.focus(); } }; });
  mark(); const im = new Image(); im.onload = () => { palm = im; mark(); }; im.src = "img/who/glass-palm.webp?v=93";                // 주소는 stage.js 의 V 와 같게
})();
