"""심야 승강기 — 문으로 들어오는 촉수(캐릭터팀 15): 400(감아쥠) · 401(놓침) 두 장을 줄기마다 오려 img/hang/tent.webp 와 js/tentacle.js 의 CELLS 로.
python3 scripts/elevator/tent.py 400c-1.png [401c-1.png]   (그림은 공유 폴더 맨 위)
초록 문틀 · 파랑 빈 자리 · 청회색 띠를 지우고, 가운데 어둠에 잠긴 뿌리는 어둠에 스며들게 함. 모양은 비틀지 않고 줄이기만 함(5.54px = 1점)"""
import sys, json, re
from PIL import Image, ImageDraw, ImageFilter
import numpy as np
D = 5.54; V = 1.36                      # 그림 픽셀 / 점 · 아래 자리는 폭 1125 로 본 값
L, R, T, B = 158, 966, 150, 1920        # 문틀 앞면의 끝(400 · 401 같음)
SILL = 1850                             # 문턱에 놓을 자리(그림의 아래 끝이 화면 밖으로 나가게 조금 위)
# 줄기: 감은 쪽, 감은 높이(문 안에서 0~1), 두 그림에서 이 줄기가 있는 넓이, 뿌리(검게 가라앉는 곳)
A = [("l", 520, [(0, 330), (260, 330), (330, 640), (470, 670), (530, 740), (530, 850), (450, 880), (300, 800), (180, 700), (0, 680)], (490, 820)),
     ("r", 700, [(840, 240), (1125, 240), (1125, 950), (760, 960), (690, 1000), (610, 985), (550, 900), (560, 820), (640, 740), (830, 690)], (600, 890)),
     ("l", 1230, [(0, 1130), (200, 1020), (400, 935), (480, 945), (525, 1010), (515, 1080), (440, 1140), (300, 1230), (200, 1300), (290, 1330), (290, 1500), (150, 1720), (0, 1720)], (490, 1020)),
     ("r", 1530, [(625, 1050), (740, 1050), (840, 1200), (900, 1440), (1125, 1420), (1125, 1880), (980, 1880), (860, 1620), (720, 1400), (690, 1180), (625, 1140)], (650, 1100)),
     ("b", 0, [(425, 1250), (430, 1160), (520, 1130), (620, 1160), (620, 1290), (660, 1400), (640, 1600), (580, 1700), (600, 2000), (240, 2000), (240, 1600), (470, 1500)], (520, 1160))]
BB = [[(170, 410), (420, 410), (420, 600), (330, 650), (470, 670), (530, 740), (530, 850), (450, 880), (300, 800), (170, 700)],
      [(720, 460), (1040, 460), (1040, 840), (760, 930), (690, 1000), (610, 985), (550, 900), (560, 820), (640, 740), (800, 690), (720, 660)],
      [(90, 1130), (200, 1020), (400, 935), (480, 945), (525, 1010), (515, 1080), (440, 1140), (345, 1210), (345, 1420), (90, 1420)],
      [(625, 1050), (740, 1050), (860, 1250), (960, 1260), (960, 1510), (690, 1510), (690, 1180), (625, 1140)],
      [(425, 1250), (430, 1160), (520, 1130), (620, 1160), (620, 1290), (660, 1400), (640, 1560), (600, 1600), (600, 1800), (280, 1800), (280, 1500), (470, 1440)]]          # 401 에서의 넓이

def cut(src, side, poly, root):
    im = Image.open(src).convert("RGB"); W, H = im.size; a = np.asarray(im).astype(int); mx, mn = a.max(2), a.min(2)
    bg = (mx - mn > 22) & (a[..., 0] < mx - 8)                                   # 초록 · 파랑 · 청회색. 살은 잿빛, 상처는 빨강
    m = Image.new("L", (W, H)); ImageDraw.Draw(m).polygon([(x * V, y * V) for x, y in poly], fill=255); inside = np.asarray(m) > 0
    flesh = Image.fromarray(((~bg & (mx > 7) & inside) * 255).astype("uint8")); flesh = flesh.filter(ImageFilter.MinFilter(3))
    s = (round(W / D), round(H / D)); k = flesh.resize(s, Image.BOX).point(lambda v: 255 if v > 120 else 0); k = k.filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.MinFilter(7))
    solid = np.asarray(Image.fromarray(((~bg & inside) * 255).astype("uint8")).resize(s, Image.BOX)) > 127; k = (np.asarray(k) > 0) & solid
    seen = np.zeros_like(k); keep = np.zeros_like(k)                             # 부스러기 버리기
    for y, x in zip(*np.nonzero(k)):
        if seen[y, x]: continue
        st, pt = [(y, x)], []; seen[y, x] = True
        while st:
            q = st.pop(); pt.append(q)
            for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                n = (q[0] + dy, q[1] + dx)
                if 0 <= n[0] < k.shape[0] and 0 <= n[1] < k.shape[1] and k[n] and not seen[n]: seen[n] = True; st.append(n)
        if len(pt) > 40:
            for q in pt: keep[q] = True
    w = (~bg).astype(float); f = lambda v: np.asarray(Image.fromarray((v).astype("float32")).resize(s, Image.BOX)); d = np.maximum(f(w), 1e-3); c = np.stack([f(a[..., i] * w) / d for i in range(3)], 2)
    yy, xx = np.mgrid[0:s[1], 0:s[0]]; e = np.hypot(xx - root[0] * V / D, yy - root[1] * V / D); q = np.clip((e - 4) / 26, 0, 1); q = q * q * (3 - 2 * q); c = c * q[..., None]
    o = np.dstack([np.clip(c, 0, 255), keep * 255 * np.clip(q * 1.6, 0, 1)]).astype("uint8"); ys, xs = np.nonzero(keep); x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    return Image.fromarray(o[y0:y1, x0:x1], "RGBA"), x0, y0

P = sys.argv[1:]; cells, imgs = [], []; ux = lambda v: v * V / D
for i, (s, gy, poly, root) in enumerate(A):
    row = {"s": s, "at": round((gy - T) / (B - T), 3) if s != "b" else round((430 - L) / (R - L), 3)}
    for key, src, (py, rt) in (("a", P[0], (poly, root)), ("b", P[-1], (BB[i] if len(P) > 1 else poly, root))):
        im, x0, y0 = cut(src, s, py, rt); ex = ux(L if s == "l" else R if s == "r" else 430) - x0; ey = ux(SILL if s == "b" else gy) - y0; imgs.append((im, row, key, round(ex), round(ey)))
    cells.append(row)
W = max(i.width for i, *_ in imgs) * 2 + 2; y = 0; put = []
for j in range(0, len(imgs), 2):
    x = 0
    for im, row, key, ex, ey in imgs[j:j + 2]: put.append((im, x, y)); row[key] = [x, y, im.width, im.height, ex, ey]; x += im.width + 2
    y += max(i.height for i, *_ in imgs[j:j + 2]) + 2
S = Image.new("RGBA", (W, y)); [S.paste(im, (x, yy)) for im, x, yy in put]; root = __file__.split("scripts/")[0]
S.save(root + "assets/elevator/img/hang/tent.webp", lossless=True, exact=False); print(S.size, cells)
p = root + "assets/elevator/js/tentacle.js"; t = open(p).read(); body = "/* CELLS 시작 */\n  const CELLS = [" + ",\n    ".join(json.dumps(c).replace('"', "").replace("s: l", 's: "l"').replace("s: r", 's: "r"').replace("s: b,", 's: "b",') for c in cells) + "];\n  /* CELLS 끝 */"
open(p, "w").write(re.sub(r"/\* CELLS 시작 \*/.*?/\* CELLS 끝 \*/", lambda m: body, t, flags=re.S))
