#!/usr/bin/env python3
"""덮치는 장면(js/pounce.js)의 겹 그림을 굽는다. python3 -I pounce.py <gen 폴더> <나올 폴더> [people 폴더]
원본은 프로젝트 폴더 elevator/gen 의 78-2(얼굴 없는 회사원 가까이) · 07-1(소매) · 11-4(손등). 그 밖은 people/이름-z.png 를 줄여 씀.
겹: 이름-body · 이름-h0~h2(얼굴이 벌어지는 세 단계) · 이름-arm(왼팔. 오른팔은 뒤집음)"""
import sys, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
G, O = sys.argv[1], sys.argv[2]; os.makedirs(O, exist_ok=True)
def key(n):
    """자홍 배경을 빼고 가장자리에 번진 자홍도 덜어 냄"""
    a = np.asarray(Image.open(f"{G}/{n}.png").convert("RGB")).astype(float); r, g, b = a[..., 0], a[..., 1], a[..., 2]
    m = np.minimum(r, b) - g; al = np.clip(1 - (m - 40) / 90, 0, 1); sp = np.clip(m, 0, None) * (al < 1); a[..., 0] -= sp; a[..., 2] -= sp
    a[:190, :190] = 0; al[:190, :190] = 0                                    # 왼쪽 위 표시
    return np.dstack([np.clip(a, 0, 255), al * 255])
im = lambda a: Image.fromarray(np.clip(a, 0, 255).astype("uint8"), "RGBA")
def grade(a, sat=.35, gain=(.86, .9, .88), k=1.12, lo=0):
    """핏기 없는 잿빛으로"""
    c = a[..., :3]; y = (c @ np.array([.3, .59, .11]))[..., None]; c = (y + (c - y) * sat) * np.array(gain); c = np.clip((c / 255 - .5) * k + .47, 0, 1) * 255 + lo; return np.dstack([c, a[..., 3]])
def shade(a, f): return np.dstack([a[..., :3] * f[..., None], a[..., 3]])
rng = np.random.default_rng(5)
def blot(h, w, s):
    n = Image.fromarray((rng.random((h // s + 2, w // s + 2)) * 255).astype("uint8")).resize((w, h), Image.BICUBIC); return np.asarray(n) / 255.
def soft(size, draw, r):
    m = Image.new("L", size, 0); draw(ImageDraw.Draw(m)); return np.asarray(m.filter(ImageFilter.GaussianBlur(r))) / 255.

def noface():
    K = 2048 / 706; a = key("78-2"); H, W = a.shape[:2]; yy, xx = np.mgrid[:H, :W]
    # 유리에 눌린 하얀 자리를 살색으로
    c = a[..., :3]; pale = (c[..., 0] > 205) & (c[..., 2] > 165) & (c[..., 0] - c[..., 2] > 12) & (yy < 480 * K) & (abs(xx - 940 * K + 588 * K) < 130 * K)
    pm = np.asarray(Image.fromarray((pale * 255).astype("uint8")).filter(ImageFilter.MaxFilter(31)).filter(ImageFilter.GaussianBlur(9))) / 255.; skin = (yy > 215 * K) | pale
    pm = pm * (c.sum(-1) > 430); a[..., :3] = c * (1 - pm[..., None]) + np.array([228, 174, 134]) * pm[..., None]
    cut = [(0, 0), (706, 0), (706, 300), (535, 400), (468, 440), (452, 482), (432, 505), (405, 527), (385, 532), (318, 532), (300, 527), (275, 505), (258, 482), (238, 440), (170, 400), (0, 300)]
    m = Image.new("L", (W, H), 0); ImageDraw.Draw(m).polygon([(x * K, y * K) for x, y in cut], fill=255); m = np.asarray(m) / 255.
    head = a.copy(); head[..., 3] *= m; body = a.copy(); body[..., 3] *= (yy > 470 * K)
    # 몸: 턱 밑은 그늘
    body = grade(body, .4, (.62, .66, .68)); f = np.clip((yy / K - 490) / 210, .12, 1) * (1 - .55 * np.exp(-((xx / K - 353) / 120) ** 2)); body = shade(body, f)
    im(body[int(470 * K):]).resize((560, int(560 * (H - int(470 * K)) / W)), Image.LANCZOS).save(f"{O}/noface-body.webp", quality=88)
    # 머리: x 135~560, y 20~540 을 잘라 340 폭으로
    x0, y0, x1, y1 = [int(v * K) for v in (135, 20, 560, 540)]; h = im(head[y0:y1, x0:x1]).resize((340, 416), Image.LANCZOS); h = np.asarray(h).astype(float); h = grade(h, .22, (.82, .86, .82), 1.25); n = blot(416, 340, 26) * .6 + blot(416, 340, 7) * .4
    Y, X = np.mgrid[:416, :340]; cx = 174; h = shade(h, .74 + .4 * n)
    edge = np.clip(1.12 - (((X - cx) / 118) ** 2) * .75 - np.clip((130 - Y) / 210, 0, 1) - np.clip((Y - 300) / 330, 0, 1), .16, 1.1); h = shade(h, edge)
    for i, (o, st) in enumerate([(0, 1), (.55, 1.05), (1, 1.14)]):
        b = h.copy(); d = np.zeros((416, 340))
        # 눈이 있어야 할 자리는 안쪽에서 당겨진 것처럼 꺼져 있음
        for s in (-1, 1): d = np.maximum(d, soft((340, 416), lambda g: g.ellipse([cx + s * 46 - 27, 196, cx + s * 46 + 27, 232 + 8 * o], fill=255), 9) * (.62 + .34 * o))
        d = np.maximum(d, soft((340, 416), lambda g: g.polygon([(cx - 10, 262), (cx + 10, 262), (cx + 5, 240), (cx - 5, 240)], fill=255), 6) * .4)
        for s in (-1, 1): d = np.maximum(d, soft((340, 416), lambda g: g.line([(cx + s * 78, 250), (cx + s * 50, 330)], fill=255, width=16), 9) * (.25 + .35 * o))          # 볼
        for j in range(9):                                                 # 벌어지는 쪽으로 땅겨진 살 주름
            s = -1 if j % 2 else 1; q = j / 8; d = np.maximum(d, soft((340, 416), lambda g: g.line([(cx + s * (24 + 20 * q), 292 - 14 * q), (cx + s * (58 + 14 * q), 236 + 12 * j)], fill=255, width=3), 2) * (.22 + .4 * o))
        b = shade(b, 1 - d * .93); p = Image.fromarray(np.clip(b, 0, 255).astype("uint8"), "RGBA"); al = p.getchannel("A")
        w, t = 20 + 26 * o, 26 + 78 * o; y = 296; L = Image.new("RGBA", p.size); g = ImageDraw.Draw(L)
        if o:
            rr = np.random.default_rng(3); pts = []
            for k in range(44): th = k / 44 * 2 * np.pi; j = 1 + (rr.random() - .5) * .17; pts.append((cx + np.cos(th) * w * j * (1 - .1 * np.sin(th)), y + np.sin(th) * (t if np.sin(th) > 0 else t * .62) * j))
            big = [(cx + (u - cx) * 1.17, y + (v - y) * 1.1) for u, v in pts]; g.polygon(big, fill=(66, 34, 30, 255)); g.polygon([(cx + (u - cx) * 1.07, y + (v - y) * 1.04) for u, v in pts], fill=(38, 9, 10, 255)); g.polygon(pts, fill=(4, 2, 3, 255))
            for k, (px, hang) in enumerate([(-.78, 0), (-.5, .3), (-.2, 0), (.12, .42), (.36, .2), (.7, 0)]):          # 덜 찢어진 살: 몇 가닥은 이어지고 몇 가닥은 끊겨 늘어짐
                u = cx + px * w; e = np.sqrt(max(0, 1 - px * px)); sl = (rr.random() - .5) * 22; ww = 3 + int(rr.random() * 4); ya, yb = y - t * .62 * e - 2, y + t * e + 2; col = [(96, 74, 66, 255), (128, 108, 96, 255), (80, 58, 52, 255)][k % 3]
                if hang: yb = ya + (yb - ya) * hang; g.polygon([(u - ww - 1, ya), (u + ww + 1, ya), (u + sl * .3 + 1, (ya + yb) / 2), (u + sl * .3, yb)], fill=col)
                else:
                    mx, ym = u + sl * .5, ya + (yb - ya) * (.4 + .3 * rr.random()); g.polygon([(u - ww - 2, ya), (u + ww + 2, ya), (mx + 1, ym), (u + sl + ww + 1, yb), (u + sl - ww - 1, yb), (mx - 1, ym)], fill=col)
        else: b2 = soft((340, 416), lambda g: g.ellipse([cx - 26, y - 14, cx + 26, y + 18], fill=255), 8); p = im(shade(np.asarray(p).astype(float), 1 - b2 * .8))
        p = Image.alpha_composite(p, L); p.putalpha(al)
        if st > 1:                                                          # 턱이 아래로 늘어남
            P = p.crop((0, 262, 340, 416)); q = Image.new("RGBA", (340, 416 + 40)); q.paste(p.crop((0, 0, 340, 262)), (0, 0)); P = P.resize((340, int(154 * st * (1 + .06 * o))), Image.BICUBIC); q.paste(P, (0, 262)); p = q
        else: q = Image.new("RGBA", (340, 456)); q.paste(p, (0, 0)); p = q
        p.save(f"{O}/noface-h{i}.webp", quality=90)

def sleeve(n, box, w0, w1, h, gain):
    """그림의 소매를 어깨(위, 좁음) → 손목(아래, 넓음)으로 넓혀 펴고 둥글게 그늘을 줌"""
    t = np.asarray(im(key(n)).convert("RGBA").crop(box).resize((160, 420), Image.LANCZOS)).astype(float)[..., :3]; W = w1 + 40; out = np.zeros((h, W, 4)); cx = W / 2
    for y in range(h):
        q = y / h; w = w0 + (w1 - w0) * q ** 1.25 + 5 * np.sin(q * 19) * q; x = np.arange(W); u = (x - cx) / (w / 2); ok = abs(u) < 1; v = q ** .8; ty = min(419, int(v * 419)); tx = np.clip(((u * .47 + .5) * 159), 0, 159).astype(int)
        bend = 1 + .3 * np.sin((q + .10 * (1 - u * u)) * 46) * (.35 + .65 * q) * (abs(np.sin(q * 7)) ** .5)          # 감긴 주름
        lum = np.sqrt(np.clip(1 - (u * .96) ** 2, 0, 1)) * (.2 + .85 * q) * bend; out[y, :, :3] = t[ty, tx] * lum[:, None] * np.array(gain); out[y, :, 3] = ok * 255
    return out

def arm():
    s = sleeve("07-1", (520, 700, 598, 1290), 120, 206, 330, (1.25, 1.3, 1.34)); K = 2048 / 706; a = key("11-4")
    x0, y0, x1, y1 = [int(v * K) for v in (1412 - 1294, 262, 1886 - 1294, 648)]; h = np.asarray(im(a[y0:y1, x0:x1]).resize((420, 342), Image.LANCZOS)).astype(float); red = (h[..., 0] - h[..., 1] > 52) & (np.mgrid[:342, :420][0] < 60); h[red] = h[red] * [.75, 1.3, 1.3, 1]
    h = grade(h, .3, (.92, .94, .9), 1.35); Y, X = np.mgrid[:342, :420]; f = np.clip(.42 + Y / 260, .3, 1.16) * (.8 + .34 * blot(342, 420, 18)); h = shade(h, f)
    nail = (Y > 268) & (h[..., :3].sum(-1) > 390); h[nail, :3] *= [.55, .5, .48]
    W = 460; L = Image.new("RGBA", (W, 660)); L.alpha_composite(im(h), (20, 316)); wr = 20 + 218
    S = im(s); c = Image.new("RGBA", (W, 660)); d = ImageDraw.Draw(c); d.ellipse([wr - 100, 296, wr + 100, 364], fill=(112, 116, 112, 255)); d.ellipse([wr - 88, 312, wr + 88, 366], fill=(20, 20, 20, 0))          # 셔츠 끝과 그 안의 그늘
    sh = Image.new("RGBA", (W, 660)); ImageDraw.Draw(sh).ellipse([wr - 96, 300, wr + 96, 398], fill=(0, 0, 0, 215)); sh = sh.filter(ImageFilter.GaussianBlur(11)); al = L.getchannel("A"); L2 = Image.alpha_composite(L, sh); L2.putalpha(al); L = L2; L.alpha_composite(c); L.alpha_composite(S, (wr - S.width // 2, 0))
    e = Image.new("RGBA", (W, 660)); ImageDraw.Draw(e).chord([wr - 103, 296, wr + 103, 356], 0, 180, fill=(30, 32, 34, 255)); ImageDraw.Draw(e).chord([wr - 94, 318, wr + 94, 354], 180, 360, fill=(12, 12, 13, 255)); L.alpha_composite(e.crop((0, 326, W, 660)), (0, 326))
    L.save(f"{O}/noface-arm.webp", quality=90)
noface(); arm()
for f in sorted(os.listdir(O)): print(f, os.path.getsize(f"{O}/{f}") // 1024, "KB", Image.open(f"{O}/{f}").size)
# 전용 그림이 아직 없는 괴물: 캐릭터팀 4가 고친 문 앞 그림(people/이름-z.png)
if len(sys.argv) > 3:
    for n in ("grin-z", "cello-x-z", "guard-x-z", "granny-z", "park-x-z", "ceil-z", "hand-up-z"): Image.open(f"{sys.argv[3]}/{n}.png").convert("RGBA").save(f"{O}/{n}.webp", quality=88)
