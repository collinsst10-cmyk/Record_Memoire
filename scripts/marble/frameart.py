# 배수가 걸린 칸의 통짜 테두리(사용자 제작 그림 두 장, 검은 배경): 핫플레이스 잔잔 · 핫플레이스 활활 · 올림픽 · 그 밖의 배수
#   python scripts/marble/frameart.py <frame-hot-v1.png> <frame-oly-gold-v1.png>  →  assets/marble/effects/frames.webp (가로 4칸, 칸 = 테두리 바깥 W x H + 둘레 PAD)
import os, sys
import numpy as np
from PIL import Image, ImageDraw
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/marble/effects/frames.webp'); W, H, PAD = 200, 384, 36
CELLS = [(0, (213, 69, 515, 651), 31, 14), (0, (765, 69, 1068, 651), 31, 14), (1, (214, 75, 550, 645), 33, 34), (1, (731, 75, 1067, 646), 38, 26)]  # 원본 번호, 테두리 바깥 네모, 띠 두께, 바깥 모서리 둥글기
src = [Image.open(p).convert('RGB').resize((1280, 720)) for p in sys.argv[1:3]]; o = Image.new('RGBA', ((W + PAD * 2) * 4, H + PAD * 2))
for i, (n, (x0, y0, x1, y1), band, r) in enumerate(CELLS):
    s = W / (x1 - x0); p = PAD / s; f = np.asarray(src[n].crop((int(x0 - p), int(y0 - p), int(x1 + p) + 1, int(y1 + p) + 1))).astype(float); q = int(p); w, h = x1 - x0, y1 - y0
    a = np.clip((f.max(2) - 10) / 245, 0, 1); m = Image.new('L', (f.shape[1], f.shape[0])); d = ImageDraw.Draw(m); d.rounded_rectangle((q + 1, q + 1, q + w - 2, q + h - 2), r, fill=255); d.rounded_rectangle((q + band, q + band, q + w - band, q + h - band), max(4, r - 8), fill=0); b = np.asarray(m) / 255.
    c = np.where(b[..., None] > .5, f, np.clip(f / np.maximum(a, .02)[..., None], 0, 255)); im = Image.fromarray(np.dstack([c, np.maximum(a, b) * 255]).astype('uint8'), 'RGBA'); im = im.resize((W + PAD * 2, round(im.height * s)), Image.LANCZOS)
    cut = PAD + round(118 * s); mid = im.crop((0, cut, im.width, im.height - cut)); need = H + PAD * 2 - cut * 2  # 모서리 장식은 그대로 두고 곧은 옆면만 늘려 칸 비율에 맞춤
    x = i * (W + PAD * 2); o.paste(im.crop((0, 0, im.width, cut)), (x, 0)); o.paste(mid.resize((im.width, need), Image.LANCZOS), (x, cut)); o.paste(im.crop((0, im.height - cut, im.width, im.height)), (x, cut + need))
o.save(OUT, quality=90, method=6); print(o.size, os.path.getsize(OUT))
