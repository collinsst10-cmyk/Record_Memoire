"""공포맵 강령술의 방 세 겹(사용자 2027-01-03 「이런 시점이 더 좋을듯」: 탁자 앞에 앉아 맞은편을 마주 봄, 사람 · 물건은 새로 그린 것) → art/haunt/room(방 · 빈 의자) · crowd(지켜보는 사람들, 투명) · desk(탁자, 투명).webp
맞은편 가운데 의자는 비어 있고 귀신은 거기에 앉음(crowd 와 desk 사이). 캡컷 그림이 오면 같은 이름으로 바꿈"""
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
W, H, E = 1600, 800, 606; N = np.random.default_rng(4); OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../assets/marble/art/haunt/")
def layer(blur, draw): im = Image.new("RGBA", (W, H)); draw(ImageDraw.Draw(im)); return im.filter(ImageFilter.GaussianBlur(blur))
y, x = np.mgrid[0:H, 0:W]; GR = np.asarray(Image.fromarray((N.random((200, 400)) * 255).astype("uint8")).resize((W, H), Image.BICUBIC)) / 255.
def light(im, warm=1.):  # 촛불(가운데 왼쪽)의 따뜻한 빛 · 가장자리 어둠 · 종이 결
    a = np.asarray(im).astype(float); c = a[..., :3]; g = np.exp(-(((x - 830) / 420) ** 2 + ((y - 560) / 300) ** 2)); c = c * (.5 + .62 * g[..., None]) + g[..., None] * np.array([54, 28, 6]) * warm
    c *= (.34 + .74 * np.exp(-(((x - 800) / 860) ** 2 + ((y - 430) / 480) ** 2)))[..., None]; c = c * (.92 + .16 * GR[..., None]) + N.normal(0, 3, (H, W, 1)); a[..., :3] = c.clip(0, 255); return Image.fromarray(a.clip(0, 255).astype("uint8"), im.mode)
save = lambda im, n: im.save(OUT + n + ".webp", quality=80, method=6)
# 방: 주름진 커튼 · 벽돌 · 주황 장식장 · 소파 · 빈 의자
im = Image.new("RGBA", (W, H), (18, 22, 26, 255))
def back(d):
    for k in range(34): d.rectangle((250 + k * 26, 0, 262 + k * 26, 470), fill=(74, 52, 62)); d.rectangle((262 + k * 26, 0, 276 + k * 26, 470), fill=(36, 28, 36))
    d.rectangle((0, 0, 250, 470), fill=(26, 32, 36)); d.rectangle((1060, 0, 1300, 470), fill=(70, 48, 42))
    for r in range(12):
        for k in range(5): d.rectangle((1064 + k * 50 - (r % 2) * 24, r * 30, 1108 + k * 50 - (r % 2) * 24, r * 30 + 24), fill=(104, 66, 54))
    d.rectangle((1300, 0, 1480, 470), fill=(150, 84, 44)); d.rectangle((1480, 0, 1600, 470), fill=(28, 30, 32))
im.alpha_composite(layer(7, back))
def glow(d):
    for a, b, c in ((646, 60, (190, 84, 130)), (676, 76, (110, 160, 190)), (712, 56, (200, 90, 140))): d.rounded_rectangle((a, b, a + 12, b + 66), 6, fill=c)
    d.rounded_rectangle((1540, 50, 1600, 76), 10, fill=(70, 190, 180)); d.rounded_rectangle((1548, 104, 1600, 128), 10, fill=(200, 80, 60))
im.alpha_composite(layer(6, glow))
def sofa(d):
    for a, b, c in ((-60, 560, (50, 44, 40)), (1040, 1660, (74, 60, 46))): d.rounded_rectangle((a, 400, b, 760), 60, fill=c); d.line((a + 40, 430, b - 40, 430), fill=tuple(v + 26 for v in c), width=8)
    for k in (160, 330, 1210, 1390): d.line((k, 430, k, 640), fill=(22, 18, 16), width=7)
im.alpha_composite(layer(5, sofa))
def chair(d):
    d.rounded_rectangle((672, 322, 928, 700), 58, fill=(9, 9, 10)); d.rounded_rectangle((684, 334, 916, 700), 48, fill=(70, 40, 26)); d.rounded_rectangle((712, 364, 888, 700), 34, fill=(40, 24, 18))
    for k in (756, 800, 844): d.line((k, 372, k, 640), fill=(92, 54, 32), width=9)
    d.arc((690, 338, 910, 470), 200, 340, fill=(150, 92, 50), width=6)
im.alpha_composite(layer(2.2, chair)); save(light(im).convert("RGB"), "room")
# 지켜보는 사람들: 초점이 조금 흐림, 모두 이쪽을 봄
INK = (8, 11, 13)
def person(d, cx, top, k, hair, cloth, skin, long=0, lean=0, tilt=0):
    p = lambda *a: [(cx + u * k, top + v * k) for u, v in a]; s = lambda c, m: tuple(int(v * m) for v in c)
    body = p((-46, 122), (-96, 150), (-124, 250), (-130, 460), (130, 460), (122, 250), (92, 148), (44, 122)); d.polygon(body, fill=cloth); d.line(body, fill=INK, width=7)
    d.polygon(p((-20, 122), (20, 122), (10, 168), (-10, 168)), fill=s(skin, .6)); d.polygon(p((60, 170), (118, 260), (126, 460), (70, 460)), fill=s(cloth, .55)); d.polygon(p((-22, 84), (22, 84), (24, 130), (-24, 130)), fill=s(skin, .62))
    hx = cx + tilt * k
    if long: d.polygon([(hx + u * k, top + v * k) for u, v in ((-56, 30), (-68, 150), (-40, 176), (-34, 60), (34, 60), (42, 178), (70, 148), (56, 30))], fill=hair)
    d.ellipse((hx - 42 * k, top + 2 * k, hx + 42 * k, top + 112 * k), fill=skin, outline=INK, width=5); d.pieslice((hx + 2 * k, top + 6 * k, hx + 41 * k, top + 110 * k), -80, 80, fill=s(skin, .74))
    for e in (-17, 17): d.ellipse((hx + (e - 11) * k, top + 50 * k, hx + (e + 11) * k, top + 66 * k), fill=s(skin, .34)); d.ellipse((hx + (e - 3) * k, top + 55 * k, hx + (e + 3) * k, top + 61 * k), fill=(226, 218, 190))
    d.line((hx - 11 * k, top + 90 * k, hx + 11 * k, top + 90 * k), fill=s(skin, .4), width=max(3, int(4 * k)))
    d.pieslice((hx - 52 * k, top - 16 * k, hx + 52 * k, top + 84 * k), 178, 362, fill=hair); d.polygon([(hx + u * k, top + v * k) for u, v in ((-50, 30), (-34, 50), (-12, 32), (10, 46), (30, 30), (50, 50), (52, 20), (0, -10), (-52, 20))], fill=hair)
def far(d): person(d, 262, 92, 1.25, (14, 14, 16), (26, 28, 32), (134, 96, 78)); person(d, 560, 262, .86, (40, 28, 26), (42, 50, 56), (146, 108, 90), 1, 0, -6); person(d, 1052, 268, .88, (16, 15, 18), (52, 40, 36), (150, 110, 88), 0, 0, 7)
def near(d):
    person(d, 122, 226, 1.3, (13, 13, 15), (40, 58, 54), (150, 108, 84), 0, 0, 4); person(d, 408, 250, 1.24, (58, 36, 28), (142, 92, 104), (170, 124, 100), 1, 0, 5); person(d, 1222, 244, 1.24, (14, 13, 15), (34, 54, 62), (158, 116, 90), 0, 0, -8); person(d, 1470, 206, 1.34, (34, 24, 22), (64, 58, 50), (146, 106, 84), 1, 0, -6)
c = layer(5, far); c.alpha_composite(layer(3.2, near)); save(light(c), "crowd")
# 탁자: 반들거리는 검은 상 · 작은 물컵 · 흩어진 소금
t = Image.new("RGBA", (W, H))
def table(d):
    d.polygon([(150, E), (1450, E), (1660, H + 10), (-60, H + 10)], fill=(25, 26, 29, 255)); d.line(((150, E), (1450, E)), fill=(118, 96, 72, 255), width=5); d.line(((150, E + 6), (1450, E + 6)), fill=(8, 9, 10, 255), width=5)
    for a, b in (((470, E + 8), (360, H)), ((800, E + 8), (800, H)), ((1130, E + 8), (1240, H))): d.line((a, b), fill=(8, 9, 10, 255), width=5); d.line((a[0] + 4, a[1], b[0] + 4, b[1]), fill=(54, 52, 50, 255), width=2)
    d.line(((96, 690), (1510, 690)), fill=(8, 9, 10, 255), width=5); d.line(((96, 695), (1510, 695)), fill=(54, 52, 50, 255), width=2)
t.alpha_composite(layer(.9, table))
def cups(d):
    for a, b, k in ((424, 622, 1.), (520, 640, 1.08), (592, 618, .96)):
        d.polygon([(a - 24 * k, b - 56 * k), (a + 24 * k, b - 56 * k), (a + 17 * k, b + 12 * k), (a - 17 * k, b + 12 * k)], fill=(150, 172, 176, 92)); d.polygon([(a - 21 * k, b - 26 * k), (a + 21 * k, b - 26 * k), (a + 16 * k, b + 8 * k), (a - 16 * k, b + 8 * k)], fill=(200, 190, 150, 110)); d.line([(a - 24 * k, b - 56 * k), (a - 17 * k, b + 12 * k), (a + 17 * k, b + 12 * k), (a + 24 * k, b - 56 * k)], fill=(10, 13, 15, 255), width=5); d.ellipse((a - 24 * k, b - 62 * k, a + 24 * k, b - 50 * k), outline=(206, 214, 208, 220), width=4); d.line((a + 14 * k, b - 44 * k, a + 11 * k, b), fill=(255, 224, 160, 210), width=4)
    for a, b, s in ((640, 742, 9), (668, 752, 13), (654, 762, 8), (700, 746, 10), (716, 758, 7), (690, 768, 11), (900, 640, 7), (916, 648, 9), (884, 652, 6)): d.ellipse((a, b, a + s * 1.5, b + s), fill=(214, 200, 168, 235))
t.alpha_composite(layer(.7, cups)); a = np.asarray(light(t, .8)).copy(); r = (np.exp(-((x - 838) / 90) ** 2) * np.exp(-((y - 745) / 80) ** 2))[..., None]; a[..., :3] = (a[..., :3] + r * np.array([120, 66, 10])).clip(0, 255); save(Image.fromarray(a), "desk")
