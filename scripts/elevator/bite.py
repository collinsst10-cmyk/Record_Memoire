"""주민을 덮쳐 무는 장면의 박자 견본용 윤곽(캐릭터팀 7). 있는 그림을 이어 붙여 어두운 윤곽만 만듦 — 새 그림이 오면 같은 이름으로 바꿈
   python3 bite.py /mnt/project-files/elevator/people assets/elevator/img/who"""
import sys
import numpy as np
from PIL import Image, ImageDraw
P, O = sys.argv[1] + "/", sys.argv[2] + "/"
M = 320                                                    # 1m = 320점
W, H = 576, 640                                            # 1.8 x 2.0m
def get(n, m): i = Image.open(P + n + ".png").convert("RGBA"); h = round(m * M); return i.resize((round(i.width * h / i.height), h), Image.BOX)
def put(c, i, x, y): c.alpha_composite(i, (round(x), round(y))) if x >= 0 and y >= 0 else c.paste(i, (round(x), round(y)), i)
def limb(c, pts, w0, w1, col=(60, 58, 54, 255)):            # 굵기가 줄어드는 팔다리
    d = ImageDraw.Draw(c); n = 40; L = []
    for (a, b) in zip(pts, pts[1:]): L += [(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n) for i in range(n)]
    for k, (x, y) in enumerate(L + [pts[-1]]): r = (w0 + (w1 - w0) * k / len(L)) / 2; d.ellipse((x - r, y - r, x + r, y + r), fill=col)
def hand(c, x, y, a, s=1):                                  # 벌어진 손
    for k in range(5): t = a + (k - 2) * .42; l = (34 if k else 24) * s; limb(c, [(x, y), (x + np.cos(t) * l, y + np.sin(t) * l)], 15 * s, 6 * s)
def save(c, n):                                             # 덩어리만 남게 어둡게
    a = np.asarray(c).astype(np.float32); g = a[..., :3].mean(-1, keepdims=True); a[..., :3] = g * .06 + 20; Image.fromarray(a.clip(0, 255).astype(np.uint8)).save(O + n + ".webp", lossless=True)
new = lambda: Image.new("RGBA", (W, H), (0, 0, 0, 0))
def head(src, m, frac, ang): i = get(src, m); t = i.crop((round(i.width * .28), 0, round(i.width * .72), round(i.height * frac))); return t.rotate(ang, expand=True, resample=Image.BICUBIC)

# 1 매달려 묾: 주민은 다리가 풀리며 기울고, 뒤에서 매달린 것이 목과 어깨 사이에 얼굴을 박음
c = new(); v = get("mover", 1.74); cut = round(v.height * .15); body = v.crop((0, cut, v.width, v.height)).transform((v.width + 60, v.height - cut), Image.AFFINE, (1, .1, -56, 0, 1, 0), Image.BICUBIC); y0 = H - body.height; x0 = 185
limb(c, [(275, 235), (190, 325), (205, 425)], 76, 36); limb(c, [(205, 425), (188, 448)], 34, 24); limb(c, [(340, 235), (448, 325), (412, 430)], 76, 36); limb(c, [(412, 430), (440, 446)], 34, 24)                    # 허리를 감은 무릎
limb(c, [(230, 190), (285, 150), (345, 170)], 120, 110)                                                                    # 등
put(c, body, x0, y0); put(c, head("mover", 1.74, .165, -48), 318, 62); put(c, head("park-x", 1.8, .16, 38), 205, 66)
limb(c, [(230, 190), (196, 268), (262, 300)], 50, 34); limb(c, [(372, 190), (470, 120), (505, 40)], 48, 30); hand(c, 507, 36, -1.3)          # 감싼 팔 · 허공을 잡는 주민의 손
save(c, "bite-1")

# 2 바닥에서 묾 · 3 고개만 듦
def floor(up):
    c = new(); v = get("mover", 1.74).rotate(90, expand=True, resample=Image.BICUBIC); v = v.resize((round(v.width * .98), round(v.height * .62)), Image.BICUBIC); put(c, v, 12, H - v.height - 4); limb(c, [(120, H - 80), (60, H - 40), (30, H - 14)], 34, 24); hand(c, 28, H - 16, 2.8, .8)
    b = get("crawl", 1.06); x, y = 190, H - b.height - 44; hd = b.crop((round(b.width * .37), round(b.height * .08), round(b.width * .63), round(b.height * .56))); e = Image.new("L", hd.size); ImageDraw.Draw(e).ellipse((4, 0, hd.width - 5, hd.height - 1), fill=255); hd.putalpha(Image.fromarray(np.minimum(np.asarray(e), np.asarray(hd)[..., 3])))
    k = min(1, (W - 40) / b.width); b = b.resize((round(b.width * k), round(b.height * k))); hd = hd.resize((round(hd.width * k), round(hd.height * k))); x = (W - b.width) // 2 + 20; y = H - b.height - 40
    if up: put(c, b, x, y); put(c, hd.rotate(-16, expand=True, resample=Image.BICUBIC), x + b.width * .34, y - 78)
    else: put(c, b, x, y + 8); put(c, hd, x + b.width * .37, y + 118)
    save(c, "bite-3" if up else "bite-2")
floor(0); floor(1)
c = new(); v = get("mover", 1.74).rotate(90, expand=True, resample=Image.BICUBIC); v = v.resize((round(v.width * .98), round(v.height * .62)), Image.BICUBIC); put(c, v, 12, H - v.height - 4); limb(c, [(120, H - 80), (60, H - 40), (30, H - 14)], 34, 24); hand(c, 28, H - 16, 2.8, .8); save(c, "bite-0")
