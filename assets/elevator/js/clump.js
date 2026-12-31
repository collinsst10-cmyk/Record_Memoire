/**
 * 심야 승강기 — 엉켜 붙은 주민들(괴물 41, 캐릭터팀 9). 콜린스 「공 모양으로 구르는게 무섭긴했어. 기괴했고 팔 다리가 이상하게 섞여있으니깐」 2026-12-31
 * 층에 M:clump(혼자만 둠). 빈 층처럼 시작 → 복도 끝에서 털썩털썩 굴러옴 → 마지막 등이 나감 → 어둠에서 두 번 쿵 → 둘째 쿵에 이미 문 앞 → 멈추지 않고 들어옴
 * img/hang/clump.webp + 칸 표 AT(x y 너비 높이, 문 안쪽 174 x 521점에서의 자리 x y): 굴러오는 ROLL 장 · 문 앞 열 장(그림 243-2) · 덮친 뒤 넉 장(268 x 583). 점 하나 = 화면 점 하나, 키우지 말 것
 * 그림은 scripts/elevator/clump/ 에서만 다시 만듦. 자리는 st.hang = { kind "clump", t0 }, 진행은 game.js 의 clumping
 */
window.EV = window.EV || {};
EV.clump = (function () {
  const AT = [468,1438,97,91,40,155,888,1438,97,88,40,158,1211,1438,97,85,40,161,1502,1438,97,84,40,162,1704,1438,97,83,40,163,1308,1438,97,85,40,163,1405,1438,97,85,40,163,1906,1438,105,78,36,172,1801,1438,105,81,36,169,1599,1438,105,84,36,166,565,1438,105,90,36,162,670,1438,105,90,36,162,985,1438,113,87,32,167,1098,1438,113,87,32,169,775,1438,113,90,32,166,355,1438,113,92,32,164,242,1438,113,93,32,163,121,1438,121,96,28,162,0,1438,121,100,28,160,1708,1304,121,102,28,158,1450,1304,121,105,28,155,1321,1304,129,108,24,154,1829,1304,137,102,20,162,1571,1304,137,104,20,162,1184,1304,137,111,20,155,1047,1304,137,116,20,152,910,1304,137,118,20,150,620,1304,145,121,16,151,765,1304,145,121,16,151,475,1304,145,131,16,145,153,1304,153,133,12,143,0,1304,153,134,12,142,306,1304,169,132,4,150,1729,1104,169,137,4,146,1560,1104,169,139,4,145,1387,1104,173,141,0,145,1214,1104,173,145,0,143,1041,1104,173,146,0,150,868,1104,173,158,0,140,695,1104,173,169,0,136,522,1104,173,176,0,130,174,1104,174,178,0,133,348,1104,174,177,0,139,0,1104,174,200,0,123,1740,583,174,212,0,113,1392,583,174,229,0,108,1566,583,174,229,0,123,1218,583,174,256,0,111,1044,583,174,265,0,104,870,583,174,277,0,111,1072,0,174,521,0,0,1246,0,174,521,0,0,1420,0,174,521,0,0,1594,0,174,521,0,0,1768,0,174,521,0,0,0,583,174,521,0,0,174,583,174,521,0,0,348,583,174,521,0,0,522,583,174,521,0,0,696,583,174,521,0,0,0,0,268,583,0,0,268,0,268,583,0,0,536,0,268,583,0,0,804,0,268,583,0,0], ROLL = 50, FPS = 12.5, IN = 174, W = 268, H = 583, VP = 198;          // VP 칸 속 소실점의 높이
  /** 초(굴러오기 시작한 때부터): 털썩 닿는 때와 그때의 거리 m · 손발이 짚는 때 · 등이 나가는 때 · 어둠이 걷히는 때 · 문 앞에서 한 번 더 · 문턱을 넘는 때 */
  const THUD = [[0.54,12.7],[0.97,11.7],[1.38,10.8],[1.77,9.7],[2.17,8.9],[2.57,7.8],[2.96,6.6],[3.34,5.6],[3.67,4.6],[3.98,3.8]], PAD = [0.33,0.47,0.61,0.78,1.04,1.23,1.45,1.84,2.24,2.38,2.64,2.81,3.03,3.41,3.74,3.89,4.05,4.26], LAMP = [.31, 2.43], OUT = 3.91, HERE = 4.4, STEP = 4.78, SILL = 5.12;
  let I = null; const looks = () => new Promise((ok) => { const i = new Image(); i.onload = () => { I = i; ok(); }; i.onerror = () => ok(); i.src = "img/hang/clump.webp?v=1"; });
  const cv = document.createElement("canvas"); let key = "";
  function cell(b, n) {
    const [x, y, w, h] = AT.slice(n * 6, n * 6 + 4); if (key === n && b.has("cl-f")) return; key = n; cv.width = w; cv.height = h; const g = cv.getContext("2d"); g.imageSmoothingEnabled = false; g.drawImage(I, x, y, w, h, 0, 0, w, h); b.tex("cl-f", cv);
  }
  const night = (b, a) => { if (!b.has("cl-n")) { const n = document.createElement("canvas"); n.width = n.height = 1; n.getContext("2d").fillRect(0, 0, 1, 1); b.tex("cl-n", n); } b.pic("cl-n", -b.hw, 0, b.hw * 2, b.top, 1, a); };
  /** 문 앞 장: 휴대폰마다 문의 점 수가 조금씩 달라서(너비 160~208) 문을 채우게 놓음. 위를 맞추고 남는 것은 아래에서 자름 */
  const full = (b) => { const k = Math.max(b.hw * 2 / IN, b.top / 521), w = Math.round(IN * k), h = Math.round(521 * k), u = (w - b.hw * 2) / 2 / w; b.pic("cl-f", -b.hw, 0, b.hw * 2, b.top, 1, 1, u, 1 - u, Math.min(1, b.top / h)); };
  /** 문밖. 복도의 등은 구르는 것이 지나갈 때마다 하나씩 나감 */
  function back(t, b, h) {
    if (!I || h.near) return; const s = t - h.t0; if (s < 0) return; night(b, s < LAMP[0] ? .1 : s < LAMP[1] ? .34 : s < OUT ? .56 : 1); if (s >= OUT && s < HERE) return;
    const n = s < OUT ? Math.min(ROLL - 1, Math.floor(s * FPS)) : ROLL + (s < SILL + .12 ? Math.min(9, Math.floor((s - HERE) * FPS)) : 9 - [0, 1, 2, 1][Math.floor((s - SILL - .12) * 6) % 4]); cell(b, n); const o = n * 6; if (n >= ROLL) return full(b); const k = b.hw * 2 / IN, R = Math.round, x = R((AT[o + 4] - IN / 2) * k), w = R(AT[o + 2] * k), z = R(b.eye + (VP - AT[o + 5] - AT[o + 3]) * k); b.pic("cl-f", x, z, w, R(AT[o + 3] * k), 1);
  }
  /** 문턱을 넘은 뒤: 첫 장은 문 안쪽, 나머지는 화면 가득. 밀리면(near 2) 뒤로 물러난 장. 팔다리는 계속 꿈틀 */
  function over(t, b, h) {
    const k = h.near; if (!I || !k) return; if (k > 3) { b.pic("cl-n", b.x0, b.z1 - b.h, b.w, b.h, 0); return; } night(b, 1);
    if (k === 1) { cell(b, ROLL + 9); return full(b); }
    cell(b, ROLL + 10 + (k === 2 ? 0 : [1, 2, 3, 2][Math.floor(t * (h.soft ? 3 : 7)) % 4])); const s = Math.max(b.w / W, b.h / H); b.pic("cl-f", b.x0 + (b.w - W * s) / 2 + (h.kx || 0), b.z1 - H * s + (h.kz || 0), W * s, H * s, 1);
  }
  function still(cv0) { if (!I) return null; const c = document.createElement("canvas"), g = c.getContext("2d"), o = (ROLL + 11) * 6, s = cv0.width / W; c.width = cv0.width; c.height = cv0.height; g.fillStyle = "#040505"; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingEnabled = false; g.drawImage(I, AT[o], AT[o + 1], W, H, 0, 0, W * s, H * s); g.fillStyle = "rgb(3 4 4/.5)"; g.fillRect(0, 0, c.width, c.height); return c; }
  return { looks, back, over, still, THUD, PAD, OUT, HERE, STEP, SILL, get ok() { return !!I; } };
})();
