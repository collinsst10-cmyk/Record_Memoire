"""심야 승강기 — 문으로 들어오는 촉수(캐릭터팀 15): 400(감아쥠) · 401(놓침) 두 장을 줄기마다 오려 img/hang/tent.webp 와 js/tentacle.js 의 CELLS 로.
python3 scripts/elevator/tent.py 400c-1.png [401c-1.png]   (그림은 공유 폴더 맨 위)
초록 문틀 · 파랑 빈 자리 · 청회색 띠를 지우고, 잘린 안쪽 끝은 문 가운데 구멍(HOLE)까지 같은 살로 이어 그림: 갈수록 가늘고 어두워짐. 그림 자체는 비틀지 않고 줄이기만 함(5.54px = 1점)"""
import sys, json, re
from PIL import Image, ImageDraw, ImageFilter
import numpy as np
D = 5.54; V = 1.36                      # 그림 픽셀 / 점 · 아래 자리는 폭 1125 로 본 값
L, R, T, B = 158, 966, 150, 1920        # 문틀 앞면의 끝(400 · 401 같음)
HW, TOP, HOLE = 89, 527, (0, 268)        # 게임 안 문 반쪽 너비 · 높이 · 줄기가 모여 나오는 구멍(점, 문턱 가운데가 0)
LL = 84                                 # 왼쪽 줄기가 감는 끝. 휴대폰은 왼쪽 틀이 거의 안 보이므로 안으로 들여 길이가 보이게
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
    yy, xx = np.mgrid[0:s[1], 0:s[0]]; e = np.hypot(xx - root[0] * V / D, yy - root[1] * V / D); 
    o = np.dstack([np.clip(c, 0, 255), keep * 255]).astype("uint8"); ys, xs = np.nonzero(keep); x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    return Image.fromarray(o[y0:y1, x0:x1], "RGBA"), x0, y0

P = sys.argv[1:]; cells, imgs = [], []; ux = lambda v: v * V / D
TAIL = [(395, 725, .9, .3, 14), (690, 825, -.9, .42, 14), (425, 1035, .9, -.43, 7), (755, 1190, -.45, -.9, 14), (520, 1300, 0, -1, 24)]          # 이어 붙이는 곳(그림 자리), 그곳에서 안쪽으로 가는 방향, 되풀이할 단면의 길이(점)

def tail(im, x0, y0, s, ex, ey, at, i):
    """잘린 끝 → 구멍. 이어 붙이는 곳의 단면을 앞뒤로 되풀이해 늘이고, 휘어지며 가늘고 어두워짐"""
    jx, jy, dx, dy, m0 = TAIL[i]; d0 = np.array([dx, dy]) / np.hypot(dx, dy); J = np.array([ux(jx) - x0, ux(jy) - y0]); nx, ny = -d0[1], d0[0]; al = np.asarray(im)[..., 3]
    def side(k):          # 이어 붙이는 곳에서 살의 가장자리까지
        for e in range(70):
            x, y = int(round(J[0] + nx * k * e)), int(round(J[1] + ny * k * e))
            if not (0 <= x < im.width and 0 <= y < im.height and al[y, x] > 127): return e
        return 70
    p, m = side(1), side(-1); J = J + np.array([nx, ny]) * (p - m) / 2; w0 = (p + m) / 2
    gx, gz = (-HW if s == "l" else HW if s == "r" else (at - .5) * 2 * HW), (0 if s == "b" else TOP * (1 - at)); H = np.array([HOLE[0] - gx + ex, gz - HOLE[1] + ey]); n = np.linalg.norm(H - J)          # 구멍 자리를 이 그림의 자리로
    c1, c2 = J + d0 * n * .45, H + (J - H) / n * n * .2; T = np.linspace(0, 1, 240)[:, None]; P = (1 - T) ** 3 * J + 3 * (1 - T) ** 2 * T * c1 + 3 * (1 - T) * T * T * c2 + T ** 3 * H
    tx, ty = np.gradient(P[:, 0]), np.gradient(P[:, 1]); l = np.hypot(tx, ty); tx, ty = tx / l, ty / l; S = np.cumsum(l) - l[0]; Lg = S[-1]
    px, py = min(0, int(P[:, 0].min() - 20)), min(0, int(P[:, 1].min() - 20)); W, Hh = max(im.width, int(P[:, 0].max() + 20)) - px, max(im.height, int(P[:, 1].max() + 20)) - py
    src = np.asarray(im).astype(float); out = np.zeros((Hh, W, 4)); yy, xx = np.mgrid[0:Hh, 0:W]; dd = np.hypot(xx[..., None] + px - P[:, 0], yy[..., None] + py - P[:, 1]); k = dd.argmin(2); r = dd.min(2); sg = np.sign((xx + px - P[k, 0]) * -ty[k] + (yy + py - P[k, 1]) * tx[k])
    u = S[k] / Lg; half = w0 * (1 - .6 * u); on = (r <= half) & (k < 238); v = sg * r / half * (w0 - 1); m = m0; f = S[k] % (2 * m); f = np.where(f > m, 2 * m - f, f)          # 단면을 m 점만큼 뒤로 갔다가 되돌아오며 읽음
    sx = np.clip(np.round(J[0] - d0[0] * f + nx * v), 0, im.width - 1).astype(int); sy = np.clip(np.round(J[1] - d0[1] * f + ny * v), 0, im.height - 1).astype(int); col = src[sy, sx]; bad = col[..., 3] < 128; col[bad, :3] = 14
    dark = np.clip(1 - u / .85, 0, 1) ** 1.1; out[on, :3] = (col[..., :3] * dark[..., None])[on]; out[on, 3] = 255; o = Image.fromarray(np.clip(out, 0, 255).astype("uint8"), "RGBA")
    q = np.asarray(im).copy(); Y, X = np.mgrid[0:im.height, 0:im.width]; ahead = (X - J[0]) * d0[0] + (Y - J[1]) * d0[1]; near = np.hypot(X - J[0], Y - J[1]) < 110; q[(ahead > 0) & near, 3] = 0          # 원래의 잘린 끝은 버림
    o.alpha_composite(Image.fromarray(q, "RGBA"), (-px, -py)); return o, ex - px, ey - py

P = sys.argv[1:]; cells, imgs = [], []; ux = lambda v: v * V / D
for i, (s, gy, poly, root) in enumerate(A):
    row = {"s": s, "at": round((gy - T) / (B - T) + (.075 if i == 2 else 0), 3) if s != "b" else round((430 - L) / (R - L), 3)}
    for key, src, (py, rt) in (("a", P[0], (poly, root)), ("b", P[-1], (BB[i] if len(P) > 1 else poly, root))):
        im, x0, y0 = cut(src, s, py, rt); ex = ux(LL if s == "l" else R if s == "r" else 430) - x0; ey = ux(SILL if s == "b" else gy) - y0; im, ex, ey = tail(im, x0, y0, s, ex, ey, row["at"], i); imgs.append((im, row, key, round(ex), round(ey)))
        if key == "a":          # 누를 곳: 이어 붙인 곳 바깥쪽 몸통에서 가장 굵은 데
            o = im.getchannel("A"); W0, H0 = im.size; jx, jy = ux(TAIL[i][0]) - x0 + (ex - (ux(LL if s == "l" else R if s == "r" else 430) - x0)), ux(TAIL[i][1]) - y0 + (ey - (ux(SILL if s == "b" else gy) - y0)); mx, my = (jx * .55 + ex * .45, jy * .55 + ey * .45); k = np.asarray(o) > 127; Y, X = np.mgrid[0:H0, 0:W0]; k &= np.hypot(X - mx, Y - my) < 24; q = Image.fromarray((k * 255).astype("uint8"))
            while True:
                e = q.filter(ImageFilter.MinFilter(3))
                if not e.getbbox(): break
                q = e
            yy, xx = np.nonzero(np.asarray(q)); row["p"] = [int(xx.mean()), int(yy.mean())]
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
