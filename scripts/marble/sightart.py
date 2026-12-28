"""특수 칸의 바닥 그림을 구움 → assets/marble/board/sight-*.webp · plain-*.webp        python3 scripts/marble/sightart.py
   사용자 2026-12-28 「관광지 부분들 색이 2개 잖아. 그거 확실히 구분되게 해줘」 「바닥이 괜히 너무 화려하니 잘 모르겠다」
   → 바닥은 묶음 색 한 가지, 그 위에 윤곽만으로 알아볼 큰 그림 하나. 풍경 그림 · 방사형 무늬 · 작은 장식을 다시 깔지 말 것(자세한 그림은 도착했을 때의 창에서)
   묶음 색은 places.js 의 GROUPS 와 같게: 자연 = 밝은 민트, 테마 = 짙은 보라(흑백으로 봐도 밝기가 갈림)"""
from PIL import Image, ImageDraw, ImageFilter, ImageChops
from pathlib import Path
import math
R = Path(__file__).resolve().parents[2] / "assets/marble/board"
S, W, H = 3, 372, 500                       # 칸 바닥 비율 .93 : 1.25
MINT, PLUM, INK = "#2fd6b8", "#6f2bd0", "#0d2148"
IV, SNOW, YEL, RED = "#fffaf0", "#ffffff", "#ffd23f", "#ef4b3f"

def ground(col, w=W, h=H):                  # 거의 단색 + 왼쪽 위의 옅은 윤
    im = Image.new("RGB", (w * S, h * S), col); g = Image.linear_gradient("L").resize((w * S, h * S))
    return Image.composite(Image.blend(im, Image.new("RGB", im.size, "#0d2148"), .16), Image.blend(im, Image.new("RGB", im.size, "#ffffff"), .1), g)

class Art:                                  # 조각을 쌓고 전체 둘레에 짙은 테두리 한 겹
    def __init__(s): s.im = Image.new("RGBA", (W * S, H * S)); s.d = ImageDraw.Draw(s.im)
    def poly(s, c, *p): s.d.polygon([(x * S, y * S) for x, y in p], fill=c)
    def box(s, c, x0, y0, x1, y1, r=0): s.d.rounded_rectangle([x0 * S, y0 * S, x1 * S, y1 * S], r * S, fill=c)
    def dot(s, c, x, y, r, ry=None): ry = ry or r; s.d.ellipse([(x - r) * S, (y - ry) * S, (x + r) * S, (y + ry) * S], fill=c)
    def on(s, bg, line=9):
        a = s.im.split()[3]; b = a
        for _ in range(line): b = b.filter(ImageFilter.MaxFilter(2 * S - 1 if S > 1 else 3))
        out = bg.copy(); out.paste(Image.new("RGB", out.size, INK), (0, 0), b.filter(ImageFilter.GaussianBlur(S * .6))); out.paste(s.im, (0, 0), a); return out

def uyuni(a):                               # 하늘의 구름과 물에 비친 구름
    for y, f, c in ((190, 1, SNOW), (330, -1, "#c9f3ff")):
        a.box(c, 62, min(y, y - f * 44), 310, max(y, y - f * 44), 22); a.dot(c, 130, y - f * 58, 46); a.dot(c, 206, y - f * 82, 62); a.dot(c, 268, y - f * 44, 36)
    a.box(INK, 30, 252, 342, 266, 7)
def canyon(a):                              # 붉은 바위 봉우리 둘과 사이로 흐르는 강
    A, B, C = "#ff9a57", "#e2502a", "#b9341a"
    a.poly(B, (232, 215), (318, 205), (330, 290), (346, 300), (350, 410), (200, 410)); a.poly(A, (236, 205), (316, 196), (320, 238), (230, 244)); a.poly(C, (222, 300), (346, 300), (348, 336), (216, 332))
    a.poly(B, (76, 92), (196, 86), (206, 180), (228, 196), (238, 296), (262, 318), (266, 410), (22, 410), (30, 300), (54, 284), (62, 180)); a.poly(A, (76, 92), (196, 86), (201, 134), (70, 140)); a.poly(C, (62, 180), (206, 180), (228, 196), (231, 232), (57, 236)); a.poly(A, (30, 300), (250, 306), (262, 318), (264, 350), (26, 350))
    a.poly("#39a7ff", (150, 410), (190, 372), (168, 340), (196, 340), (224, 374), (206, 410))
def jungfrau(a):                            # 눈 덮인 봉우리
    a.poly("#3d6fb5", (186, 78), (346, 400), (26, 400)); a.poly("#2c5796", (186, 78), (346, 400), (200, 400))
    a.poly(SNOW, (186, 78), (262, 231), (226, 206), (202, 250), (172, 212), (142, 252), (112, 227))
def lofoten(a):                             # 물가의 빨간 오두막
    a.box(IV, 84, 352, 104, 420); a.box(IV, 176, 352, 196, 420); a.box(IV, 268, 352, 288, 420)
    a.poly(RED, (70, 225), (186, 118), (302, 225), (302, 356), (70, 356)); a.poly(SNOW, (186, 80), (338, 220), (312, 246), (186, 130), (60, 246), (34, 220))
    a.box(SNOW, 146, 238, 226, 312); a.box("#2c5796", 157, 249, 181, 301); a.box("#2c5796", 191, 249, 215, 301)
def castle(a):                              # 뾰족탑 셋
    a.box(IV, 70, 250, 302, 410); a.box(IV, 144, 170, 228, 410); a.box(IV, 44, 225, 112, 410); a.box(IV, 260, 225, 328, 410)
    for x, y, w, h in ((186, 175, 56, 115), (78, 230, 46, 92), (294, 230, 46, 92)): a.poly("#39a7ff", (x, y - h), (x + w, y), (x - w, y))
    a.box("#39175f", 152, 318, 220, 410); a.dot("#39175f", 186, 320, 34); a.box(YEL, 174, 205, 198, 250, 12)
def globe(a):                               # 금띠를 두른 지구
    a.box(IV, 116, 392, 256, 424, 8); a.poly(IV, (160, 350), (212, 350), (232, 400), (140, 400)); a.dot("#2f8fff", 186, 232, 138)
    a.poly("#7be06a", (92, 168), (150, 116), (196, 132), (176, 178), (196, 204), (150, 236), (128, 292), (104, 236)); a.poly("#7be06a", (232, 196), (292, 170), (314, 226), (280, 300), (246, 290), (250, 246))
    ring = Image.new("RGBA", a.im.size); d = ImageDraw.Draw(ring); d.arc([14 * S, 180 * S, 358 * S, 284 * S], 0, 180, fill=YEL, width=24 * S); ring = ring.rotate(16, center=(186 * S, 232 * S), resample=Image.BICUBIC); a.im.alpha_composite(ring); a.d = ImageDraw.Draw(a.im)
def ryokan(a):                              # 기와지붕 두 층
    a.box(IV, 108, 170, 264, 250); a.box(IV, 78, 280, 294, 410)
    for y, w in ((180, 128), (300, 160)): a.poly(RED, (186 - w * .55, y - 78), (186 + w * .55, y - 78), (186 + w * .72, y - 32), (186 + w, y - 14), (186 + w, y + 8), (186 - w, y + 8), (186 - w, y - 14), (186 - w * .72, y - 32))
    for x in (134, 212): a.box(YEL, x - 8, 200, x + 28, 238)
    a.box(YEL, 98, 326, 142, 374); a.box(YEL, 230, 326, 274, 374); a.box("#39175f", 158, 326, 214, 410)
def chip(a):                                # 마카오: 칩 하나
    a.dot(IV, 186, 250, 142)
    for i in range(0, 8, 2): a.d.pieslice([44 * S, 108 * S, 328 * S, 392 * S], i * 45 - 22, i * 45 + 23, fill="#1b1420")
    a.dot("#8c1a2e", 186, 250, 94); a.poly(YEL, *[(186 + (70 if i % 2 == 0 else 30) * math.sin(i * math.pi / 5), 250 - (70 if i % 2 == 0 else 30) * math.cos(i * math.pi / 5)) for i in range(10)])
def won(a):                                 # 국세청: %
    a.dot(IV, 112, 160, 54); a.dot("#5d6a7e", 112, 160, 24); a.dot(IV, 260, 340, 54); a.dot("#5d6a7e", 260, 340, 24); a.poly(IV, (238, 100), (282, 118), (134, 400), (90, 382))

def save(im, name, w=W, h=H): im.resize((w, h), Image.LANCZOS).save(R / f"{name}.webp", quality=90, method=6)
for name, col, f in (("uyuni", MINT, uyuni), ("grand-canyon", MINT, canyon), ("jungfrau", MINT, jungfrau), ("lofoten", MINT, lofoten), ("disneyland", PLUM, castle), ("universal-studios", PLUM, globe), ("ryokan", PLUM, ryokan)):
    a = Art(); f(a); save(a.on(ground(col)), "sight-" + name)
a = Art(); chip(a); save(a.on(ground("#8c1a2e")), "plain-macau"); a = Art(); won(a); save(a.on(ground("#5d6a7e")), "plain-tax")
# 찬스: 사용자가 만든 찬스 그림의 물음표만 떼어 카드와 같은 남색 위에
src = Image.open(R / "chance-tile.webp").convert("RGB").crop((58, 150, 264, 470)); r, g, b = src.split()
m = ImageChops.subtract(r, b, 1, 70).point(lambda v: min(255, max(0, (v - 20) * 5))); hw, hh = 372, 732; bg = ground("#17407f", hw, hh); k = hw * S * .92 / src.width
q, m = (x.resize((round(src.width * k), round(src.height * k)), Image.LANCZOS) for x in (src, m.filter(ImageFilter.GaussianBlur(.6)))); bg.paste(q, ((hw * S - q.width) // 2, (hh * S - q.height) // 2), m); save(bg, "plain-chance", hw, hh)
