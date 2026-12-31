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

PALE, COAT, RAGS, HAIR = (176, 168, 146, 255), (74, 60, 44, 255), (36, 38, 36, 255), (14, 14, 14, 255)
def face(c, x, y, a, s=1):                                  # 검은 눈구멍 둘 · 다문 입만 있는 임시 얼굴
    t = Image.new("RGBA", (120, 140), (0, 0, 0, 0)); d = ImageDraw.Draw(t); d.ellipse((24, 4, 96, 100), fill=HAIR); d.ellipse((31, 24, 89, 118), fill=PALE); d.polygon([(26, 14), (94, 14), (90, 48), (74, 34), (58, 46), (44, 34), (30, 50)], fill=HAIR)
    for q in (46, 74): d.ellipse((q - 10, 54, q + 10, 76), fill=(8, 8, 8, 255))
    d.line((48, 98, 72, 98), fill=(20, 12, 12, 255), width=5); t = t.resize((round(120 * s), round(140 * s))).rotate(a, expand=True, resample=Image.BICUBIC); put(c, t, x - t.width / 2, y - t.height / 2)
def palm(c, x, y, a, s=1):
    for k in range(5): t = a + (k - 2) * .36; l = (46 if k else 32) * s; limb(c, [(x, y), (x + np.cos(t) * l, y + np.sin(t) * l)], 15 * s, 9 * s, PALE)
    limb(c, [(x, y), (x + 1, y)], 32 * s, 32 * s, PALE)
def keep(c, n): c.save(O + n + ".webp", lossless=True)

# 1 옆에서 덮쳐 묾: 주민(밝은 옷)은 왼쪽, 문 것(어두운 옷)은 오른쪽으로 삐져나와 매달림. 쳐든 팔은 주민의 것
c = new(); L = lambda pts, a, b, col: limb(c, pts, a, b, col)
L([(395, 235), (470, 330), (520, 420)], 84, 46, RAGS); L([(520, 420), (548, 440)], 26, 20, PALE); L([(300, 215), (400, 190), (440, 260)], 120, 100, RAGS)
L([(235, 380), (215, 500), (250, 612)], 78, 46, (40, 46, 52, 255)); L([(285, 380), (310, 500), (290, 612)], 78, 46, (40, 46, 52, 255)); L([(250, 622), (222, 628)], 30, 26, HAIR); L([(290, 622), (318, 628)], 30, 26, HAIR)
L([(225, 200), (255, 290), (262, 370)], 130, 112, COAT); L([(300, 205), (275, 290)], 90, 90, COAT)
L([(182, 188), (105, 170), (62, 92)], 58, 40, COAT); L([(62, 92), (56, 72)], 26, 24, PALE); palm(c, 54, 62, -1.7)
L([(395, 235), (330, 330), (262, 322)], 74, 44, RAGS)
face(c, 215, 108, 24, .95); face(c, 318, 142, -42, .95); L([(395, 190), (365, 240), (285, 262)], 56, 38, RAGS); palm(c, 262, 266, 2.9, .85)
keep(c, "bite-1")

# 4 · 5 전력으로 달려오는 두 장(좌우로 뒤집음)
c = new(); L([(270, 370), (235, 440), (285, 520)], 78, 46, RAGS); L([(285, 520), (292, 545)], 30, 30, PALE); L([(315, 370), (350, 470), (318, 590)], 80, 46, RAGS); L([(318, 600), (308, 622)], 34, 30, HAIR)
L([(292, 230), (292, 360)], 150, 108, RAGS); L([(225, 205), (150, 260), (140, 170)], 60, 42, RAGS); palm(c, 138, 148, -1.6, 1.1); L([(360, 205), (440, 275), (425, 360)], 60, 42, RAGS); palm(c, 422, 384, 1.5, 1.25); face(c, 300, 158, -14, 1.05)
keep(c, "bite-4"); keep(c.transpose(Image.FLIP_LEFT_RIGHT), "bite-5")

# 0 쓰러진 주민 · 2 바닥에서 묾 · 3 고개를 듦
def lying(c):
    limb(c, [(200, 575), (330, 585)], 92, 84, COAT); limb(c, [(330, 585), (450, 575), (530, 600)], 62, 40, (40, 46, 52, 255)); limb(c, [(330, 600), (440, 612), (520, 620)], 56, 36, (40, 46, 52, 255)); d = ImageDraw.Draw(c); d.ellipse((92, 540, 166, 612), fill=HAIR); limb(c, [(190, 590), (130, 618)], 44, 32, COAT); palm(c, 100, 622, 3.0, .8)
def floor(up):
    c = new(); L = lambda pts, a, b, col: limb(c, pts, a, b, col)
    L([(250, 430), (165, 470), (185, 560)], 80, 50, RAGS); L([(350, 430), (440, 470), (420, 560)], 80, 50, RAGS); L([(235, 370), (300, 325), (365, 370)], 110, 110, RAGS); L([(300, 370), (300, 450)], 150, 130, RAGS); lying(c)
    L([(225, 380), (165, 460), (225, 545)], 56, 40, RAGS); palm(c, 232, 556, .5, .9); L([(375, 380), (440, 460), (355, 545)], 56, 40, RAGS); palm(c, 345, 556, 2.6, .9)
    if up: L([(300, 340), (306, 290)], 44, 40, PALE); face(c, 310, 238, 12, 1.05)
    else: d = ImageDraw.Draw(c); d.ellipse((252, 440, 340, 540), fill=HAIR)
    keep(c, "bite-3" if up else "bite-2")
floor(0); floor(1); c = new(); lying(c); keep(c, "bite-0")
