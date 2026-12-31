"""찬스카드 임시 그림 — 게임에 있던 그림(캐릭터 · 미니어처 · 돈)을 햇살 바탕에 모아 800x1200 으로.
최종 그림이 오면 assets/marble/chance/{id}/art.webp 만 바꾸고 이 파일은 지움. 실행: python3 scripts/marble/chancetemp.py"""
import math, os
from PIL import Image, ImageDraw, ImageFilter
D = "assets/marble/"; W, H = 800, 1200

def rays(a, b, floor, cy=460):
    im = Image.new("RGB", (W * 2, H * 2), a); d = ImageDraw.Draw(im); c = (W, cy * 2)
    for n in range(0, 28, 2):
        p = [(c[0] + 3000 * math.cos((n + k) * math.pi / 14), c[1] + 3000 * math.sin((n + k) * math.pi / 14)) for k in (0, 1)]; d.polygon([c, *p], fill=b)
    d.rectangle((0, 1560, W * 2, H * 2), fill=floor); return im.resize((W, H), Image.LANCZOS).convert("RGBA")

def put(bg, path, w, x, y, rot=0, flip=False, box=None):  # (x, y) = 그림 가운데
    im = Image.open(D + path).convert("RGBA"); im = im.crop(box) if box else im; im = im.crop(im.getbbox()); im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    if flip: im = im.transpose(Image.FLIP_LEFT_RIGHT)
    if rot: im = im.rotate(rot, Image.BICUBIC, expand=True)
    pad = 24; big = Image.new("RGBA", (im.width + pad * 2, im.height + pad * 2)); big.paste(im, (pad, pad)); a = big.getchannel("A")
    at = (round(x - big.width / 2), round(y - big.height / 2)); line = a.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(1))
    sh = Image.new("RGBA", big.size, (10, 26, 60, 0)); sh.putalpha(line.point(lambda v: v * 0.35)); lay = Image.new("RGBA", bg.size); lay.paste(sh, (at[0] + 14, at[1] + 18)); bg.alpha_composite(lay)
    ink = Image.new("RGBA", big.size, (22, 42, 78, 0)); ink.putalpha(line); ink.alpha_composite(big); lay = Image.new("RGBA", bg.size); lay.paste(ink, at); bg.alpha_composite(lay)

def save(bg, k): os.makedirs(f"{D}chance/{k}", exist_ok=True); bg.convert("RGB").save(f"{D}chance/{k}/art.webp", quality=84, method=6)
L, R = (0, 0, 200, 200), (200, 0, 400, 200)

b = rays("#f7c64f", "#ffe7a6", "#1f3c66"); put(b, "characters/gambler/joy.webp", 400, 400, 830); put(b, "cities/paris/mini.webp", 440, 400, 235, 6); save(b, "land-grab")
b = rays("#e2604f", "#f4937c", "#1f3c66"); put(b, "characters/investor/sad.webp", 330, 610, 590); put(b, "characters/negotiator/joy.webp", 400, 260, 560); put(b, "effects/cash-stack.webp", 250, 560, 200, 14, box=L); put(b, "effects/cash-stack.webp", 210, 400, 110, -16, box=R); put(b, "effects/cash-stack.webp", 190, 690, 340, -8, box=R); save(b, "cash-grab")
b = rays("#3fa9b5", "#8fd6d6", "#f0dcae"); put(b, "cities/london/mini.webp", 440, 580, 270); put(b, "cities/paris/mini.webp", 480, 240, 330); put(b, "characters/traveler/joy.webp", 400, 450, 660); save(b, "landmark-visit")
b = rays("#ff9d4a", "#ffd58a", "#1f3c66"); put(b, "cities/barcelona/mini.webp", 560, 400, 300); put(b, "characters/architect/joy.webp", 360, 400, 720); put(b, "effects/cash-stack.webp", 210, 150, 620, -12, box=L); put(b, "effects/cash-stack.webp", 200, 660, 600, 12, box=R); save(b, "peak-season")
b = rays("#e2559a", "#ffb3d1", "#1f3c66"); put(b, "characters/investor/joy.webp", 280, 170, 480); put(b, "characters/negotiator/joy.webp", 280, 630, 480); put(b, "characters/strategist/joy.webp", 400, 400, 720); put(b, "effects/cash-stack.webp", 230, 240, 170, -14, box=L); put(b, "effects/cash-stack.webp", 230, 560, 170, 14, box=R); save(b, "birthday-party")
b = rays("#f7c64f", "#ffe7a6", "#1f3c66"); put(b, "buildings/cut-grand-hotel-0.webp", 470, 450, 340); put(b, "characters/architect/full.webp", 330, 250, 700); save(b, "free-build")
