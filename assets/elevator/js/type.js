/**
 * 심야 승강기 — 첫 화면의 모드 고르기(화면팀 7). 일반 = 생명력 셋, 하드코어 = 한 번에 끝(콜린스 2026-12-31, 화면의 말은 「모드: 일반 · 하드코어」). 난이도와는 다른 것.
 * 글로 설명하지 않고 단어와 어울리는 그림으로: 일반은 뛰는 심장, 하드코어는 금 간 해골(콜린스 「단어랑 어울리는걸 해야지」. 손자국 수로 되돌리지 말 것)
 * 고른 것은 이 기기에 남아(ev.type) 다음에는 바로 시작하면 됨. 게임에서는 EV.type() 이 "normal" · "hard"
 */
window.EV = window.EV || {};
EV.type = () => (localStorage.getItem("ev.type") === "hard" ? "hard" : "normal");
(function () {
  const box = document.querySelector("#type"); if (!box) return;
  /* 글자 하나 = 점 하나. x 는 금(피) */
  const ART = { normal: [
    ".......kkkk..kkkk...",
    ".......kvVk.kRrrk...",
    "..kkkk.kvVkkRrkrrk..",
    ".kdrrrkkvVkrrrkkkk..",
    "kdrRRrrkkrrrrrrddkk.",
    "kdrRhRrrddrrRRrrrdk.",
    "krRhhRrrrdrrRRRrrrdk",
    "krRhRRrrrddrrRRrrrdk",
    "krRRRrrrrrdrrrRrrrdk",
    "kdrRRrrddrdrrrrrrrdk",
    "kdrrrrrrdddrrddrrddk",
    ".kdrrrrrrrdddrrrrdk.",
    ".kddrrrrrrdrrrrrddk.",
    "..kddrrrrrdrrrrddk..",
    "...kddrrrrdrrrddk...",
    "....kddrrrrdrddk....",
    ".....kddrrrdrdk.....",
    "......kddrrrdk......",
    ".......kddrdk.......",
    "........kddk........",
    ".........kk........."], hard: [
    "......kkkkkkkk......",
    "....kkbbbBxBBBkk....",
    "...kbbbBBBxxBBBBk...",
    "..kbbbBBBBBxBBBBBk..",
    ".kbbbBBBBBxxBBBBBBk.",
    ".kbbBBBBBBxBBBBBBBk.",
    ".kbbBBBBBBxxxBBBBBk.",
    ".kbbbbBBBBBBxBBbbBk.",
    ".kbkkkkkbBBbkxkkkbk.",
    ".kbkkkkkkbBkkkkkkbk.",
    ".kbkkkkkkbbkkkkkkbk.",
    ".kbkkkkkkkkkkkkkkbk.",
    ".kbbkkkkbkkbkkkkbbk.",
    "..kbbbbbkkkkbbbBbk..",
    "...kkbbbkkkkbbbkk...",
    "....kbbbbbbbbbbk....",
    "....kbkBkBkBkBbk....",
    "....kbkBkBkBkBbk....",
    "....kbkbkbkbkbbk....",
    ".....kbbbbbbbbk.....",
    "......kkkkkkkk......"] };
  const ON = { k: "#0b0606", d: "#4f0e0d", r: "#861411", R: "#a8241c", h: "#d0594a", v: "#5b4a4a", V: "#7c6a66", b: "#9a937f", B: "#cfc8b0", x: "#7d1210" }, OFF = { k: "#080909", d: "#2c2d2a", r: "#484943", R: "#585952", h: "#6b6c64", v: "#3c3d39", V: "#4c4d47", b: "#484943", B: "#62635b", x: "#1a1b19" };
  /** crack 금이 위에서부터 몇 줄까지 갔는지 */
  function draw(b, crack = 99) { const c = b.querySelector("canvas"), A = ART[b.dataset.type], C = b.getAttribute("aria-checked") === "true" ? ON : OFF; c.width = 20; c.height = A.length; const g = c.getContext("2d"); A.forEach((l, y) => [...l].forEach((s, x) => { if (s === ".") return; g.fillStyle = C[s === "x" && y >= crack ? "B" : s]; g.fillRect(x, y, 1, 1); })); }
  let late = []; const B = [...box.querySelectorAll("[data-type]")], mark = () => B.forEach((b) => { const on = b.dataset.type === EV.type(); b.setAttribute("aria-checked", on); b.tabIndex = on ? 0 : -1; draw(b); });
  const hit = (vol, rate) => EV.sound && EV.sound.play("step1", { vol, rate });
  /* 고르면 심장은 쿵 뛰기 시작하고(css type-beat), 해골은 금이 세 번에 걸쳐 감 */
  function pick(b) { if (b.dataset.type === EV.type()) return; localStorage.setItem("ev.type", b.dataset.type); late.forEach(clearTimeout); late = []; mark(); if (b.dataset.type === "normal") return hit(.35, .7); draw(b, 0); [3, 6, 99].forEach((n, i) => late.push(setTimeout(() => { draw(b, n); hit(.3, 1.5 + i * .15); }, 60 + i * 90))); }
  B.forEach((b, i) => { b.onclick = () => pick(b); b.onkeydown = (e) => { if (/^Arrow/.test(e.key)) { e.preventDefault(); const o = B[1 - i]; pick(o); o.focus(); } }; });
  mark();
})();
