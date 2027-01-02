"""승강기 안 이벤트 그림(기획팀 4). 천장 괴물 원본(위 초록 = 뚜껑, 나머지 자홍 배경)을 뚜껑 가장자리에서 갈라 두 장으로 구움.
python scripts/elevator/inside.py 492-1.png  → assets/elevator/img/inside/hatch.webp(몸) · hatch-hands.webp(두 손)
좌표는 2000 × 1500 으로 본 자리. 새 원본이면 다시 잴 것. 380b-2.png 뒤에 rider 를 붙이면 변한 배달 기사(rider.webp)를, 382-2.png,491-2.png,491-3.png 뒤에 box 를 붙이면 택배 상자(첫 자리를 - 로 두면 건너뜀) · 손가락 · 팔과 얼굴을, 490-2.png 뒤에 rear 를 붙이면 안쪽 벽을 구움. 원본이 이미 새 그림체(굵은 점 · 어두운 잿빛)라 오려 내고 빛만 고침(왼쪽 위 Ai 표시는 지움)"""
import sys, os
import numpy as np
from PIL import Image, ImageDraw
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../assets/elevator/img/inside"); os.makedirs(OUT, exist_ok=True)
if sys.argv[2:] == ["rider"]:
    a = np.asarray(Image.open(sys.argv[1]).convert("RGB")).astype(float) / 255; h, w = a.shape[:2]; k = np.minimum(a[..., 0], a[..., 2]) - a[..., 1]; al = (k < .12).astype(float); a = np.where(k[..., None] > .05, a.min(-1, keepdims=True), a)
    y, x = np.mgrid[:h, :w]; red = a[..., 0] > a[..., 1] * 2.2; a = a * np.where(red, 1, np.interp(y / h, [.04, .2, .3, .55, .95], [.8, .84, .74, .62, .5]))[..., None]                 # 등이 위에 있으므로 아래로 갈수록 어둡게. 피는 그대로
    ys, xs = np.where(al > 0); i = Image.fromarray((np.dstack([a, al]) * 255).round().astype("uint8"), "RGBA").crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
    i = i.convert("RGBa").resize((round(i.width * 900 / i.height), 900), Image.LANCZOS).convert("RGBA"); i.save(f"{OUT}/rider.webp", quality=90, method=6); print("rider", i.size, os.path.getsize(f"{OUT}/rider.webp")); sys.exit()
if sys.argv[2:] == ["hands"]:          # 495-4.png 두 손이 빈 택배 기사 → img/who/parcel-e.webp. 바탕이 회녹색이라 가장자리에서부터 이어진 바탕만 지우고, 상자를 든 그림(parcel.webp)처럼 아래를 어둡게
    i = Image.open(sys.argv[1]).convert("RGB"); i = i.resize((720, round(720 * i.height / i.width)), Image.BOX); d = ImageDraw.Draw(i); d.rectangle((0, 0, 70, 70), fill=i.getpixel((20, 200))); a = np.asarray(i).astype(float); h, w = a.shape[:2]
    bg = np.median(np.concatenate([a[:, :30], a[:, -30:]], 1), 1)[:, None]; like = np.abs(a - bg).max(-1) < 13
    def flood(ok, seeds):          # 씨앗에서 이어진 칸
        m = np.zeros_like(ok); [m.__setitem__(q, True) for q in seeds]; m &= ok
        while True:
            n = m.copy(); n[1:] |= m[:-1]; n[:-1] |= m[1:]; n[:, 1:] |= m[:, :-1]; n[:, :-1] |= m[:, 1:]; n &= ok
            if (n == m).all(): return m
            m = n
    al = ~flood(like, [(2, 2), (2, w - 3), (round(h * .85), w // 2), (h - 3, w // 2)]); e = al.copy(); e[1:] &= al[:-1]; e[:-1] &= al[1:]; e[:, 1:] &= al[:, :-1]; e[:, :-1] &= al[:, 1:]; al = flood(e, [(round(h * .35), w // 2)]); ys, xs = np.where(al)          # 한 점 안쪽까지 깎고 몸과 이어진 것만
    a = a * np.interp(np.arange(h) / h, [0, .5, .58, .7, 1], [1, .95, .62, .5, .42])[:, None, None]; c = Image.fromarray(np.dstack([a, al * 255]).round().astype("uint8"), "RGBA").crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)); c = c.convert("RGBa").resize((round(c.width * 640 / c.height), 640), Image.LANCZOS).convert("RGBA")
    f = f"{OUT}/../who/parcel-e.webp"; c.save(f, quality=90, method=6); print("parcel-e", c.size, os.path.getsize(f)); sys.exit()
if sys.argv[2:] == ["rear"]:          # 490-2.png 뒤돌아본 안쪽 벽. 천장에 가려지는 위쪽을 잘라 내고, 점을 굵게 줄이고, 문 쪽 철판만큼 어둡고 색을 뺌
    i = Image.open(sys.argv[1]).convert("RGB"); w, h = i.size; i = i.crop((0, round(h * .1), w, h)).resize((396, round(396 * h * .9 / w)), Image.BOX); a = np.asarray(i).astype(float) / 255; h, w = a.shape[:2]; y, x = np.mgrid[:h, :w]; y = y / h; x = np.abs(x / w - .5) * 2
    g = a @ np.array([.3, .59, .11]); a = g[..., None] + (a - g[..., None]) * .8; q = np.interp(y, [0, .12, .4, .52, .8, .84, 1], [.4, .5, .47, .36, .24, .36, .3]) * (1 - .5 * np.clip((x - .35) / .65, 0, 1) ** 1.6); a = np.clip(a * 1.12 - .04, 0, 1) * q[..., None]
    n = np.random.default_rng(490).uniform(-.5, .5, (h, w, 1)); a = np.round((a * 255 + n * 3) / 6) * 6; i = Image.fromarray(np.clip(a, 0, 255).astype("uint8")); i.save(f"{OUT}/rear.webp", lossless=True, method=6); print("rear", i.size, os.path.getsize(f"{OUT}/rear.webp")); sys.exit()
if sys.argv[2:] == ["box"]:          # 382(상자) 383(손 · 팔 · 머리)
    def cut(f, box, w, n, tone, foot=0, lit=None, sat=1):
        a = np.asarray(Image.open(f).convert("RGB").resize((2000, 1500), Image.LANCZOS)).astype(float) / 255; k = np.minimum(a[..., 0], a[..., 2]) - a[..., 1]; al = (k < .12).astype(float); a = np.where(k[..., None] > .05, a.min(-1, keepdims=True), a); al[:140, :140] = 0
        x0, y0, x1, y1 = box; y, x = np.mgrid[y0:y1, x0:x1]; a = a[y0:y1, x0:x1]; al = al[y0:y1, x0:x1]; h = y1 - y0; g = a @ np.array([.3, .59, .11]); a = g[..., None] + (a - g[..., None]) * sat; q = np.full(g.shape, float(tone))
        if foot: q *= np.clip((h - np.arange(h)) / (h * foot), .06, 1)[:, None] ** .8                 # 상자 안으로 들어가는 아래쪽은 어둠에
        if lit: q = np.maximum(q * lit[1](x, y), lit[0](x, y, a, g))
        i = Image.fromarray((np.dstack([np.clip(a * q[..., None], 0, 1), al]) * 255).round().astype("uint8"), "RGBA").convert("RGBa"); i = i.resize((w, round(h * w / (x1 - x0))), Image.LANCZOS).convert("RGBA"); i.save(f"{OUT}/{n}.webp", quality=90, method=6); print(n, i.size, os.path.getsize(f"{OUT}/{n}.webp"))
    # 괴물 얼굴: 몸은 상자 속 어둠에 묻고 눈 · 이빨만 빛을 받음(환하면 웃는 만화 괴물로 보임). 자리는 491-3.png 를 2000 × 1500 으로 본 것
    EYES = [(1340, 855, 30), (1545, 800, 24), (1508, 892, 34), (1322, 976, 32), (1243, 960, 18)]
    def glow(x, y, a, g):
        e = sum((np.hypot(x - cx, y - cy) < r) * 1. for cx, cy, r in EYES) > 0; m = (np.abs(y - (1085 - (x - 1480) * .36)) < 108) & (x > 1330) & (x < 1625); red = a[..., 0] > a[..., 1] * 1.5
        return np.where(e & (g > .4), .95, np.where(m & (g > .3) & ~red, 1.05, np.where(m & red, .72, 0)))
    def gloom(x, y): return np.clip(1.12 - np.hypot((x - 1440) / 560, (y - 900) / 420), .3, 1) * (1 - .62 * np.clip(1.6 - np.hypot((x - 1665) / 75, (y - 900) / 95), 0, 1))          # 위로 치켜 올라간 입꼬리는 어둡게
    b, c, d = sys.argv[1].split(","); b != "-" and cut(b, (420, 150, 1580, 1372), 580, "box", .62)
    cut(c, (30, 1012, 546, 1318), 240, "box-hand", .74, .2, sat=.7); cut(d, (598, 84, 984, 1336), 216, "box-arm", .72, .4, sat=.7); cut(d, (988, 700, 1992, 1336), 524, "box-head", .56, .14, (glow, gloom), .85); sys.exit()
LINE, TOP, X0, X1, Y1 = 381, 150, 118, 1882, 1392
HAND = [(190, 150), (570, 150), (570, 420), (505, 470), (436, 535), (262, 535), (190, 440)]      # 뚜껑을 쥔 손: 손목까지
WRIST = [HAND, [(2000 - x, y) for x, y in HAND]]
im = Image.open(sys.argv[1]).convert("RGB").resize((2000, 1500), Image.LANCZOS); c = np.asarray(im).astype(float) / 255; R, G, B = c[..., 0], c[..., 1], c[..., 2]
y, x = np.mgrid[:1500, :2000]; up = y < LINE
s = np.maximum(G - np.maximum(R, B), np.minimum(R, B) - G); al = (s < .1).astype(float); al[:140, :140] = 0                                # 배경색이 조금이라도 밴 점은 버림
c = np.where(s[..., None] > .02, c.min(-1, keepdims=True), c); g = c @ np.array([.3, .59, .11])
# 맨머리가 가장 밝게 그려져 있어 눌러 주고, 입 둘레와 이빨만 빛을 받게
m = Image.new("L", (2000, 1500)); d = ImageDraw.Draw(m); [d.polygon(p, fill=1) for p in WRIST]; m = np.asarray(m).astype(float)
q = np.interp(y, [381, 620, 760, 1010, 1080, 1380], [.42, .56, .74, .74, .5, .3]) * (1 - .35 * np.clip((np.abs(x - 1000) - 260) / 500, 0, 1)); q = np.where((np.hypot((x - 1000) / 150, (y - 880) / 185) < 1) & (g > .4), .95, q); c = c * np.where(m > 0, .66, q)[..., None]
def save(n, al, y0, w=664):
    i = Image.fromarray((np.dstack([np.clip(c, 0, 1), al]) * 255).round().astype("uint8"), "RGBA").crop((X0, y0, X1, Y1)); pm = i.convert("RGBa").resize((w, round(i.height * w / i.width)), Image.LANCZOS).convert("RGBA"); pm.save(f"{OUT}/{n}.webp", quality=90, method=6); print(n, pm.size, os.path.getsize(f"{OUT}/{n}.webp"))
save("hatch", al * (1 - m) * ~up, LINE); save("hatch-hands", al * m, TOP); print("grip", LINE - TOP, "/", Y1 - TOP)
