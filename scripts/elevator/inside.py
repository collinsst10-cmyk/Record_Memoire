"""승강기 안 이벤트 그림(기획팀 4). 원본(위 초록 = 뚜껑, 나머지 자홍 배경)을 뚜껑 가장자리에서 갈라 두 장으로 구움.
python scripts/elevator/inside.py 381b-1.png  → assets/elevator/img/inside/hatch.webp(몸) · hatch-hands.webp(두 손)
좌표는 2000 × 1500 으로 본 자리. 새 원본이면 다시 잴 것. 380b-2.png 뒤에 rider 를 붙이면 변한 배달 기사(rider.webp)를, 382-2.png,383-2.png 뒤에 box 를 붙이면 택배 상자 네 장을, 490-2.png 뒤에 rear 를 붙이면 안쪽 벽을 구움. 원본이 이미 새 그림체(굵은 점 · 어두운 잿빛)라 오려 내고, 이마와 손만 조금 어둡게, 잘린 머리끝만 들쭉날쭉하게 함"""
import sys, os
import numpy as np
from PIL import Image, ImageDraw
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../assets/elevator/img/inside"); os.makedirs(OUT, exist_ok=True)
if sys.argv[2:] == ["rider"]:
    a = np.asarray(Image.open(sys.argv[1]).convert("RGB")).astype(float) / 255; h, w = a.shape[:2]; k = np.minimum(a[..., 0], a[..., 2]) - a[..., 1]; al = (k < .12).astype(float); a = np.where(k[..., None] > .05, a.min(-1, keepdims=True), a)
    y, x = np.mgrid[:h, :w]; red = a[..., 0] > a[..., 1] * 2.2; a = a * np.where(red, 1, np.interp(y / h, [.04, .2, .3, .55, .95], [.8, .84, .74, .62, .5]))[..., None]                 # 등이 위에 있으므로 아래로 갈수록 어둡게. 피는 그대로
    ys, xs = np.where(al > 0); i = Image.fromarray((np.dstack([a, al]) * 255).round().astype("uint8"), "RGBA").crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
    i = i.convert("RGBa").resize((round(i.width * 900 / i.height), 900), Image.LANCZOS).convert("RGBA"); i.save(f"{OUT}/rider.webp", quality=90, method=6); print("rider", i.size, os.path.getsize(f"{OUT}/rider.webp")); sys.exit()
if sys.argv[2:] == ["rear"]:          # 490-2.png 뒤돌아본 안쪽 벽. 천장에 가려지는 위쪽을 잘라 내고, 점을 굵게 줄이고, 문 쪽 철판만큼 어둡고 색을 뺌
    i = Image.open(sys.argv[1]).convert("RGB"); w, h = i.size; i = i.crop((0, round(h * .1), w, h)).resize((396, round(396 * h * .9 / w)), Image.BOX); a = np.asarray(i).astype(float) / 255; h, w = a.shape[:2]; y, x = np.mgrid[:h, :w]; y = y / h; x = np.abs(x / w - .5) * 2
    g = a @ np.array([.3, .59, .11]); a = g[..., None] + (a - g[..., None]) * .8; q = np.interp(y, [0, .12, .4, .52, .8, .84, 1], [.4, .5, .47, .36, .24, .36, .3]) * (1 - .5 * np.clip((x - .35) / .65, 0, 1) ** 1.6); a = np.clip(a * 1.12 - .04, 0, 1) * q[..., None]
    n = np.random.default_rng(490).uniform(-.5, .5, (h, w, 1)); a = np.round((a * 255 + n * 3) / 6) * 6; i = Image.fromarray(np.clip(a, 0, 255).astype("uint8")); i.save(f"{OUT}/rear.webp", lossless=True, method=6); print("rear", i.size, os.path.getsize(f"{OUT}/rear.webp")); sys.exit()
if sys.argv[2:] == ["box"]:          # 382(상자) 383(손 · 팔 · 머리)
    def cut(f, box, w, n, tone, foot=0, hide=None):
        a = np.asarray(Image.open(f).convert("RGB").resize((2000, 1500), Image.LANCZOS)).astype(float) / 255; k = np.minimum(a[..., 0], a[..., 2]) - a[..., 1]; al = (k < .12).astype(float); a = np.where(k[..., None] > .05, a.min(-1, keepdims=True), a)
        y, x = np.mgrid[:1500, :2000]
        if hide: cx, cy, rx, ry = hide; a = a * (1 - .8 * np.clip(1.5 - np.hypot((x - cx) / rx, (y - cy) / ry), 0, 1))[..., None]                 # 머리카락 사이로 비친 코끝을 덮음
        x0, y0, x1, y1 = box; a = a[y0:y1, x0:x1] * tone; al = al[y0:y1, x0:x1]; h = y1 - y0
        if foot: a = a * np.clip((h - np.arange(h)) / (h * foot), .06, 1)[:, None, None] ** .8                 # 상자 안으로 들어가는 아래쪽은 어둠에
        i = Image.fromarray((np.dstack([a, al]) * 255).round().astype("uint8"), "RGBA").convert("RGBa"); i = i.resize((w, round(h * w / (x1 - x0))), Image.LANCZOS).convert("RGBA"); i.save(f"{OUT}/{n}.webp", quality=90, method=6); print(n, i.size, os.path.getsize(f"{OUT}/{n}.webp"))
    b, c = sys.argv[1].split(","); cut(b, (420, 150, 1580, 1372), 580, "box", .62)
    cut(c, (60, 795, 456, 1200), 200, "box-hand", .74, .45); cut(c, (464, 290, 936, 1200), 236, "box-arm", .74, .4); cut(c, (924, 588, 1972, 1200), 524, "box-head", .74, .16, (1465, 1010, 70, 90)); sys.exit()
LINE, TOP, X0, X1, Y1 = 381, 248, 118, 1882, 1500
L = [(268, 240), (580, 240), (580, 400), (425, 520), (408, 566), (392, 577), (330, 574), (290, 548), (270, 490)]      # 손: 소매 바로 위까지
WRIST = [L, [(2000 - x, y) for x, y in L]]
im = Image.open(sys.argv[1]).convert("RGB").resize((2000, 1500), Image.LANCZOS); c = np.asarray(im).astype(float) / 255; R, G, B = c[..., 0], c[..., 1], c[..., 2]
y, x = np.mgrid[:1500, :2000]; up = y < LINE
s = np.maximum(G - np.maximum(R, B), np.minimum(R, B) - G); al = (s < .1).astype(float)                                # 배경색이 조금이라도 밴 점은 버림
c = np.where(s[..., None] > .02, c.min(-1, keepdims=True), c)
# 이마와 손이 뒤 배경보다 떠 보이지 않게
dark = 1 - .3 * np.clip((y - 880) / 200, 0, 1) * (np.abs(x - 1000) < 260); m = Image.new("L", (2000, 1500)); d = ImageDraw.Draw(m); [d.polygon(p, fill=1) for p in WRIST]; m = np.asarray(m).astype(float)
c = c * np.where(m > 0, .78, dark)[..., None]
# 그림 아래에서 똑바로 잘린 머리: 가닥마다 끝나는 높이를 다르게(끝으로 갈수록 가늘어짐)
r = np.random.default_rng(381); X = np.arange(2000); edge = 1370 - 120 * np.abs((X - 1000) / 340) ** 2.4; end = edge.copy()
for _ in range(95):
    p, w = r.integers(660, 1350), r.integers(5, 15); drop = r.integers(20, 150) * (1 - .5 * abs(p - 1000) / 340); t = np.abs(X - p) / w; end = np.maximum(end, np.where(t < 1, edge + drop * np.clip(1 - t, 0, 1) ** .7, 0))
al[(y > 1180) & (y > end[None, :]) & (x > 600) & (x < 1400)] = 0
def save(n, al, y0, w=664):
    i = Image.fromarray((np.dstack([np.clip(c, 0, 1), al]) * 255).round().astype("uint8"), "RGBA").crop((X0, y0, X1, Y1)); pm = i.convert("RGBa").resize((w, round(i.height * w / i.width)), Image.LANCZOS).convert("RGBA"); pm.save(f"{OUT}/{n}.webp", quality=90, method=6); print(n, pm.size, os.path.getsize(f"{OUT}/{n}.webp"))
save("hatch", al * (1 - m) * ~up, LINE); save("hatch-hands", al * m, TOP); print("grip", LINE - TOP, "/", Y1 - TOP)
