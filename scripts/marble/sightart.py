"""찬스 · 마카오 · 국세청 칸의 바닥을 구움 → assets/marble/board/plain-*.webp        python3 scripts/marble/sightart.py   (pip install opencv-python-headless pillow numpy)
   단색 바닥 + 황동 테를 두른 상아 도자기 표시 하나(찬스의 물음표와 같은 재질). 납작한 아이콘 · 풍경 그림 · 방사형 무늬를 다시 깔지 말 것(사용자 2026-12-28 「바닥이 괜히 너무 화려하니 잘 모르겠다」 「조잡하게?」)
   관광지 칸에 서는 조각은 pieceart.py"""
from PIL import Image, ImageDraw, ImageFilter, ImageChops
from pathlib import Path
import cv2, math, numpy as np
R = Path(__file__).resolve().parents[2] / "assets/marble/board"
S, W, H = 3, 372, 500                       # 칸 바닥 비율 .93 : 1.25

def ground(col, w=W, h=H):                  # 거의 단색 + 왼쪽 위의 옅은 윤
    im = Image.new("RGB", (w * S, h * S), col); g = Image.linear_gradient("L").resize((w * S, h * S))
    return Image.composite(Image.blend(im, Image.new("RGB", im.size, "#0d2148"), .16), Image.blend(im, Image.new("RGB", im.size, "#ffffff"), .1), g)

def relief(mask, bg):                       # 그림자 + 황동 테 + 상아 면. 빛은 왼쪽 위
    a = np.asarray(mask.filter(ImageFilter.GaussianBlur(S * .7)), np.float32) / 255; m = (a > .5).astype(np.uint8); d = cv2.distanceTransform(m, cv2.DIST_L2, 5); rim, slope = 9 * S, 17 * S
    z = np.where(d < rim, np.sin(np.clip(d / rim, 0, 1) * np.pi) * .55 * rim, 0) + np.where(d >= rim, np.sin(np.clip((d - rim) / slope, 0, 1) * np.pi / 2) * .5 * slope, 0); z = cv2.GaussianBlur(z.astype(np.float32), (0, 0), S * 1.1)
    gx, gy = cv2.Sobel(z, cv2.CV_32F, 1, 0, ksize=3) / 8, cv2.Sobel(z, cv2.CV_32F, 0, 1, ksize=3) / 8; l = np.clip((-gx * -.55 - gy * -.62 + .56) / np.sqrt(gx ** 2 + gy ** 2 + 1), 0, 1.3)[..., None]
    brass, iv = np.array([196, 150, 78], np.float32), np.array([252, 244, 226], np.float32); r = np.clip((d - rim) / (2 * S) + .5, 0, 1)[..., None]
    col = brass * (.35 + l * 1.15) * (1 - r) + iv * (.72 + l * .5) * r; al = np.clip((a[..., None] - .4) / .2, 0, 1); o = np.asarray(bg, np.float32)
    sh = cv2.GaussianBlur(np.roll(a, (9 * S, 6 * S), (0, 1)), (0, 0), 6 * S)[..., None] * .5; o = o * (1 - sh) + np.array([5, 14, 36]) * sh; return Image.fromarray(np.clip(o * (1 - al) + col * al, 0, 255).astype(np.uint8))
def mask(f): im = Image.new("L", (W * S, H * S)); f(ImageDraw.Draw(im)); return im
def chip(d):                                # 마카오: 칩(톱니 테 + 별)
    o = lambda r, c: d.ellipse([(186 - r) * S, (250 - r) * S, (186 + r) * S, (250 + r) * S], fill=c); o(150, 255); o(104, 0)
    for i in range(6): d.line([186 * S, 250 * S, (186 + 170 * math.cos(i * math.pi / 3)) * S, (250 + 170 * math.sin(i * math.pi / 3)) * S], fill=0, width=30 * S)
    o(100, 0); d.polygon([((186 + (92 if i % 2 == 0 else 42) * math.sin(i * math.pi / 5)) * S, (254 - (92 if i % 2 == 0 else 42) * math.cos(i * math.pi / 5)) * S) for i in range(10)], fill=255)
def won(d):                                 # 국세청: %
    for x, y in ((100, 150), (272, 350)): d.ellipse([(x - 66) * S, (y - 66) * S, (x + 66) * S, (y + 66) * S], fill=255); d.ellipse([(x - 20) * S, (y - 20) * S, (x + 20) * S, (y + 20) * S], fill=0)
    d.line([276 * S, 100 * S, 96 * S, 400 * S], fill=255, width=50 * S)

def save(im, name, w=W, h=H): im.resize((w, h), Image.LANCZOS).save(R / f"{name}.webp", quality=90, method=6)
save(relief(mask(chip), ground("#8c1a2e")), "plain-macau"); save(relief(mask(won), ground("#5d6a7e")), "plain-tax")
# 찬스: 사용자가 만든 찬스 그림의 물음표만 떼어 카드와 같은 남색 위에
src = Image.open(R / "chance-tile.webp").convert("RGB").crop((58, 150, 264, 470)); r, g, b = src.split()
m = ImageChops.subtract(r, b, 1, 70).point(lambda v: min(255, max(0, (v - 20) * 5))); hw, hh = 372, 732; bg = ground("#17407f", hw, hh); k = hw * S * .92 / src.width
q, m = (x.resize((round(src.width * k), round(src.height * k)), Image.LANCZOS) for x in (src, m.filter(ImageFilter.GaussianBlur(.6)))); bg.paste(q, ((hw * S - q.width) // 2, (hh * S - q.height) // 2), m); save(bg, "plain-chance", hw, hh)
