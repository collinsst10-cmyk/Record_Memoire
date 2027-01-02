// 캡컷으로 만든 진주 면 · 나침반(1) · 사파이어 눈(scripts/marble/dice/face · one · pip.png) → effects/dice.webp 6 x 5 칸(한 칸 256: 첫 줄 1~6, 아래 24장 구르는 모습). 마주 보는 면의 합은 7.
// 세 번째 경로를 주면 여섯 면만 펼친 그림(192px 칸 6개, 모서리 둥글게 → effects/dice-face.webp, 마카오에서 던지는 주사위가 씀)도 만듦
// 사용: node diceart.js <나올 png> [면 png]   (Playwright · assets/vendor/three 사용, webp 로는 webp.py 나 Pillow 로 바꿈)
const { chromium } = require("playwright"), fs = require("fs"), path = require("path"), http = require("http");
const root = path.join(__dirname, "../.."), [out, flat, skin] = process.argv.slice(2), dir = skin || path.join(__dirname, "dice"); // skin = 다른 면 그림 폴더(공포맵: hzprops.cjs 의 die-*.png 를 face · one · pip 으로)
const page = `<body style="margin:0"><script type="module">
import * as T from "/assets/vendor/three/three.module.min.js";
const im = {}; for (const n of ["face", "one", "pip"]) { im[n] = new Image(); im[n].src = "/" + n; await im[n].decode(); }
const N = 1024, PIP = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, 1], [-1, 1], [1, -1]], 5: [[-1, -1], [1, 1], [-1, 1], [1, -1], [0, 0]], 6: [[-1, -1], [-1, 0], [-1, 1], [1, -1], [1, 0], [1, 1]] };
function face(n) {
  const c = document.createElement("canvas"); c.width = c.height = N; const g = c.getContext("2d"); g.fillStyle = "${skin ? "#3b2f1f" : "#b98a35"}"; g.fillRect(0, 0, N, N); g.drawImage(im.face, -8, -8, N + 16, N + 16);
  g.shadowColor = "${skin ? "#2b201499" : "#5b431c99"}"; g.shadowBlur = 22; g.shadowOffsetY = 10; const z = n === 1 ? N * .66 : N * (n === 6 ? .27 : .3), d = n === 6 ? .235 : .22;
  PIP[n].forEach(([a, b]) => g.drawImage(n === 1 ? im.one : im.pip, N / 2 + a * N * d - z / 2, N / 2 + b * N * (n === 6 ? .25 : d) - z / 2, z, z));
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; return t;
}
const geo = new T.BoxGeometry(1, 1, 1, 24, 24, 24), p = geo.attributes.position, nr = geo.attributes.normal, r = .1, v = new T.Vector3(), q = new T.Vector3();
for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); q.copy(v).clampScalar(-.5 + r, .5 - r); v.sub(q).normalize(); nr.setXYZ(i, v.x, v.y, v.z); q.addScaledVector(v, r); p.setXYZ(i, q.x, q.y, q.z); }
const cube = new T.Mesh(geo, [3, 4, 1, 6, 2, 5].map((n) => new T.MeshPhongMaterial({ map: face(n), shininess: 90, specular: 0x55503f }))), sc = new T.Scene(); sc.add(cube);
sc.add(new T.HemisphereLight(0xffffff, 0xe6dac2, 2.25)); const l = new T.DirectionalLight(0xfff4e0, 2.1); l.position.set(-.6, 3, 1.7); sc.add(l);
const C = 256, w = 1 / .485 / 2, cam = new T.OrthographicCamera(-w, w, w, -w, .1, 20), a = 35 * Math.PI / 180; cam.position.set(5 * Math.cos(a) * Math.SQRT1_2, 5 * Math.sin(a), 5 * Math.cos(a) * Math.SQRT1_2); cam.lookAt(0, 0, 0);
const gl = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); gl.setSize(C * 3, C * 3, false); const o = document.createElement("canvas"); o.width = C * 6; o.height = C * 5; const g = o.getContext("2d"); g.imageSmoothingQuality = "high";
const H = Math.PI / 2, UP = [[0, 0, 0], [-H, 0, 0], [0, 0, H], [0, 0, -H], [H, 0, 0], [2 * H, 0, 0]];
for (let k = 0; k < 30; k++) { if (k < 6) cube.rotation.set(...UP[k]); else { const t = (k - 6) / 24 * 2 * Math.PI; cube.rotation.set(t, .4 + t, t * 2); } gl.render(sc, cam); g.drawImage(gl.domElement, k % 6 * C, (k / 6 | 0) * C, C, C); }
const F = 192, fc = document.createElement("canvas"); fc.width = F * 6; fc.height = F; const fg = fc.getContext("2d"); fg.imageSmoothingQuality = "high";
for (let n = 1; n < 7; n++) { fg.save(); fg.beginPath(); fg.roundRect((n - 1) * F, 0, F, F, F * .11); fg.clip(); fg.drawImage(face(n).image, (n - 1) * F, 0, F, F); fg.restore(); }
window.flat = fc.toDataURL("image/png"); window.done = o.toDataURL("image/png");
</script>`;
const srv = http.createServer((q, s) => { const u = q.url.split("?")[0]; if (u === "/") { s.setHeader("content-type", "text/html"); return s.end(page); } if (/^\/(face|one|pip)$/.test(u)) return s.end(fs.readFileSync(path.join(dir, u + ".png"))); s.setHeader("content-type", "text/javascript"); s.end(fs.readFileSync(path.join(root, u))); }).listen(0, async () => {
  const b = await chromium.launch(), p = await b.newPage(); p.on("pageerror", (e) => console.log(e.message)); await p.goto("http://localhost:" + srv.address().port); await p.waitForFunction(() => window.done, null, { timeout: 60000 });
  fs.writeFileSync(out, Buffer.from((await p.evaluate(() => window.done)).split(",")[1], "base64")); if (flat) fs.writeFileSync(flat, Buffer.from((await p.evaluate(() => window.flat)).split(",")[1], "base64")); await b.close(); srv.close();
});
