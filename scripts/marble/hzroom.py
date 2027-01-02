"""공포맵 강령술의 방: 초점이 흐린 뒤쪽 사람들 · 주황 문 · 검은 탁자(사용자 2027-01-03 이 보낸 장면의 느낌, 사람 · 물건은 새로 그린 것) → art/haunt/room.webp. 캡컷 그림(sc-table)이 오면 그 그림으로 바뀜"""
import os, random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
W, H = 1600, 800; R = random.Random(4); N = np.random.default_rng(4)
def layer(blur, draw, base=None):
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0)); draw(ImageDraw.Draw(im)); return im.filter(ImageFilter.GaussianBlur(blur))
im = Image.new("RGBA", (W, H), (13, 20, 23, 255)); add = lambda l: im.alpha_composite(l)
def far(d):
    d.rectangle((0, 0, 70, 800), fill=(44, 40, 42)); d.rectangle((70, 0, 300, 330), fill=(66, 48, 56)); d.rectangle((300, 0, 420, 800), fill=(20, 26, 30)); d.rectangle((420, 60, 700, 330), fill=(36, 58, 64)); d.rectangle((430, 110, 560, 160), fill=(112, 150, 152)); d.rectangle((400, 400, 720, 540), fill=(62, 60, 54)); d.rectangle((560, 0, 690, 190), fill=(58, 48, 50))
    d.rectangle((1080, 0, 1395, 330), fill=(150, 82, 54)); d.rectangle((1395, 0, 1450, 640), fill=(40, 34, 34)); d.rectangle((1450, 0, 1600, 640), fill=(56, 58, 60)); d.rectangle((1060, 330, 1400, 640), fill=(44, 32, 28))
add(layer(20, far))
def people(d):
    d.polygon([(70, 0), (250, 0), (285, 230), (300, 660), (80, 660)], fill=(12, 14, 18)); d.ellipse((60, 250, 130, 390), fill=(128, 92, 84))                     # 왼쪽에 선 사람
    d.polygon([(700, 0), (1060, 0), (1070, 320), (700, 330)], fill=(112, 104, 94)); d.polygon([(720, 320), (1000, 310), (900, 640), (690, 640)], fill=(52, 72, 102)); d.polygon([(700, 0), (790, 0), (770, 330), (690, 330)], fill=(96, 112, 138))  # 가운데에 선 사람(허리까지만 보임)
    d.polygon([(1040, 360), (1130, 290), (1290, 290), (1400, 380), (1440, 560), (1060, 560)], fill=(104, 88, 72)); d.ellipse((1060, 470, 1200, 640), fill=(146, 104, 82)); d.ellipse((1290, 470, 1440, 640), fill=(146, 104, 82))                      # 앉아 있는 사람
    d.ellipse((1138, 128, 1242, 268), fill=(150, 104, 84)); d.polygon([(1118, 190), (1130, 110), (1190, 82), (1250, 112), (1262, 190), (1238, 160), (1142, 160)], fill=(18, 14, 16))
add(layer(13, people))
def lights(d):
    for x, y, r, c in ((518, 92, 32, (150, 200, 205, 110)), (566, 118, 24, (70, 140, 180, 90)), (412, 372, 30, (110, 160, 165, 80)), (610, 380, 34, (110, 160, 165, 60)), (566, 476, 26, (150, 180, 175, 60)), (1452, 250, 20, (190, 160, 110, 90)), (1500, 330, 15, (130, 170, 180, 80))): d.ellipse((x - r, y - r, x + r, y + r), fill=c, outline=c[:3] + (min(255, c[3] + 50),), width=3)
add(layer(2.5, lights)); add(layer(30, lambda d: d.ellipse((-160, 620, 520, 980), fill=(9, 12, 14, 255))))
def table(d):
    d.polygon([(672, 628), (900, 606), (1600, 596), (1600, 800), (1060, 800)], fill=(20, 21, 23)); d.polygon([(672, 628), (1060, 800), (960, 800), (660, 650)], fill=(38, 62, 64)); d.polygon([(664, 644), (968, 800), (900, 800), (656, 668)], fill=(10, 13, 15))
    for a, b in (((880, 612), (1300, 800)), ((1120, 604), (1600, 742)), ((1380, 600), (1600, 652))): d.line((a, b), fill=(6, 7, 8), width=4); d.line((a[0], a[1] + 4, b[0], b[1] + 4), fill=(52, 50, 48), width=2)
add(layer(1.6, table))
add(layer(2, lambda d: [d.ellipse((x, y, x + w, y + w * .55), fill=(196, 176, 140, 190)) for x, y, w in ((790, 634, 15), (868, 628, 13), (905, 622, 17), (930, 630, 12), (948, 620, 15), (966, 629, 11), (1380, 700, 12), (1196, 768, 13))]))
a = np.asarray(im.convert("RGB")).astype(float); y, x = np.mgrid[0:H, 0:W]
g = np.exp(-(((x - 1394) / 330) ** 2 + ((y - 540) / 250) ** 2)); a += g[..., None] * np.array([92, 52, 14]); s = (y > 606) * np.exp(-((x - 1394) / 120) ** 2) * np.exp(-((y - 660) / 110) ** 2); a += s[..., None] * np.array([120, 74, 12])
a *= (.4 + .42 * np.exp(-(((x - 980) / 820) ** 2 + ((y - 430) / 480) ** 2)))[..., None]
g = np.asarray(Image.fromarray((N.random((200, 400)) * 255).astype("uint8")).resize((W, H), Image.BICUBIC)) / 255.; a = a * (.93 + .14 * g[..., None]) + N.normal(0, 3.2, (H, W, 1))  # 종이 결
Image.fromarray(a.clip(0, 255).astype("uint8")).save(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../assets/marble/art/haunt/room.webp"), quality=80, method=6)
