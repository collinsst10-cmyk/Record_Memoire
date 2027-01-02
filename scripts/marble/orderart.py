"""선공 카드 앞면 여섯 장 굽기 — python3 scripts/marble/orderart.py 뒷면원본.png
뒷면 그림(사용자 제작, 투명 바탕)의 금테 · 남색 판을 그대로 쓰고, 위쪽 판에 돋을새김 금 숫자, 아래 창에 도시 카드 그림을 끼움
결과: assets/marble/board/order-1~6.webp · order-back.webp(같은 크기)
용원: python3 scripts/marble/orderart.py 뒷면.webp 그림폴더 yw- → 그림폴더/order-1~6.webp(창 그림만)를 끼워 board/yw-order-*.webp
"""
import io, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from fontTools.ttLib import TTFont
from scipy import ndimage as nd

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../assets/marble")
CITY = ["paris", "osaka", "santorini", "new-york", "sydney", "london"]  # draw.js 의 순서와 같음
FOCUS = [.25, .3, .5, .12, .6, .1]  # 창에 맞춰 자를 때 위아래 자리(0 = 위쪽을 살림)
W, H = 600, 934
WIN = (43, 258, 557, 888)  # 도시 그림 창
LIGHT = np.array([-.5, -.62, .6]); LIGHT = LIGHT / np.linalg.norm(LIGHT)
GOLD = np.array([[52, 32, 10], [120, 82, 34], [186, 142, 74], [226, 190, 122], [255, 240, 200]], float)

def bevel(mask, r, dome=.0, glow=.02):
    """흰 글자 가림막 → 왼쪽 위에서 빛을 받는 금 돋을새김(RGBA)"""
    k = 3; big = np.asarray(mask.resize((mask.width * k, mask.height * k), Image.LANCZOS)) > 127
    d = nd.distance_transform_edt(big); h = np.minimum(d, r * k); h = nd.gaussian_filter(np.sqrt(np.clip(1 - (1 - h / (r * k)) ** 2, 0, 1)) * r * k * .8 + d * dome, 1.6)
    gy, gx = np.gradient(h); n = np.dstack([-gx, -gy, np.ones_like(h)]); n /= np.linalg.norm(n, axis=2, keepdims=True)
    v = np.clip(n @ LIGHT, 0, 1); yy = np.linspace(.1, -.1, big.shape[0])[:, None]
    v = np.clip(v * .95 + yy + glow, 0, 1) + np.clip(n @ LIGHT - .93, 0, 1) * 2.4
    t = np.linspace(0, 1, 5); rgb = np.dstack([np.interp(v, t, GOLD[:, c]) for c in range(3)])
    a = nd.gaussian_filter(big.astype(float), .7) * 255
    return Image.fromarray(np.dstack([rgb, a]).clip(0, 255).astype("uint8"), "RGBA").resize(mask.size, Image.LANCZOS)

def shade(mask, blur, dx, dy, alpha, color=(2, 8, 22)):
    a = nd.shift(nd.gaussian_filter(np.asarray(mask, float), blur), (dy, dx)) * alpha
    im = Image.new("RGBA", mask.size, color + (0,)); im.putalpha(Image.fromarray(a.clip(0, 255).astype("uint8"))); return im

def font(size):
    f = TTFont(os.path.join(ROOT, "fonts/bebas-neue.woff2")); f.flavor = None; b = io.BytesIO(); f.save(b); b.seek(0); return ImageFont.truetype(b, size)

def main(src, arts=None, pre=""):
    im = Image.open(src).convert("RGBA"); im = im.crop(im.getchannel("A").point(lambda v: 255 if v > 100 else 0).getbbox()).resize((W, H), Image.LANCZOS)
    save = lambda i, name: i.resize((480, round(480 * H / W)), Image.LANCZOS).save(os.path.join(ROOT, "board", pre + name), quality=88, method=6)
    save(im, "order-back.webp"); x0, y0, x1, y1 = WIN; F = font(244)
    # 위쪽 판: 지도 선을 지우고 나침반 아래의 매끈한 남색으로(색은 원본 판에서)
    base = im.copy(); px = np.asarray(im)[:, :, :3].astype(float); top = np.asarray(base).copy(); yy, xx = np.mgrid[0:H, 0:W]
    panel = (xx > 156) & (xx < 444) & (yy > 52) & (yy < y0) | (xx >= 45) & (xx <= 555) & (yy > 154) & (yy < y0)
    m = nd.gaussian_filter(panel.astype(float), 3)[:, :, None]; smooth = np.dstack([nd.gaussian_filter(nd.median_filter(px[:, :, c], 31), 10) for c in range(3)])
    top[:, :, :3] = (px * (1 - m) + smooth * m).clip(0, 255); base = Image.fromarray(top, "RGBA")
    for n, (city, fy) in enumerate(zip(CITY, FOCUS), 1):
        c = base.copy(); art = Image.open(os.path.join(arts, f"order-{n}.webp") if arts else os.path.join(ROOT, "cities", city, "card.webp")).convert("RGB"); w, h = x1 - x0, y1 - y0
        ah = round(art.height * w / art.width); art = art.resize((w, ah), Image.LANCZOS); t = round((ah - h) * (.5 if arts else fy)); c.paste(art.crop((0, t, w, t + h)), (x0, y0))
        ring = Image.new("L", (W, H), 0); d = ImageDraw.Draw(ring); d.rounded_rectangle((x0 - 6, y0 - 6, x1 + 5, y1 + 5), 10, fill=255); inner = Image.new("L", (W, H), 0); ImageDraw.Draw(inner).rounded_rectangle((x0 + 2, y0 + 2, x1 - 3, y1 - 3), 5, fill=255)
        ring.paste(0, mask=inner); dark = shade(ring, 7, 3, 6, .75); dark.putalpha(Image.composite(dark.getchannel("A"), Image.new("L", (W, H), 0), inner)); c.alpha_composite(dark); c.alpha_composite(bevel(ring, 4))
        g = Image.new("L", (W, H), 0); ImageDraw.Draw(g).text((W / 2, 152), str(n), font=F, fill=255, anchor="mm")
        cy = nd.center_of_mass(np.asarray(g) > 127); bb = g.getbbox(); g2 = Image.new("L", (W, H), 0); g2.paste(g.crop(bb), ((W - bb[2] + bb[0]) // 2, 54 + (196 - bb[3] + bb[1]) // 2)); g = g2
        c.alpha_composite(shade(g, 9, 5, 9, .95)); c.alpha_composite(shade(g, 2, 2, 4, .8)); c.alpha_composite(bevel(g, 10, .05, .16))
        save(c, f"order-{n}.webp")

main(*sys.argv[1:])
