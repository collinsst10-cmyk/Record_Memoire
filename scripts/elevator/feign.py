"""심야 승강기 — 사람인 척하다 달려드는 좀비(캐릭터팀 16) → img/who/feign · feign-m1 · feign-m2 · feign-box
이사 온 청년(mover · -m1 · -m2)의 입가에서 턱 · 목으로 흐른 피만 점으로 찍음(단서 하나). 얼굴과 몸은 건드리지 않음. feign-box 는 그 그림의 상자를 그대로 오린 것(바닥에 떨어뜨림)
python3 scripts/elevator/feign.py (저장소 맨 위에서)"""
import numpy as np
from PIL import Image
W = "assets/elevator/img/who/"
# 피 줄기 [점들(원본 점), 굵기 시작 → 끝]. 한 점은 2 × 2
RUN = {"": [[(135, 92), (136, 104), 1.8, 1.8], [(136, 104), (132, 122), 1.8, 1.4], [(132, 122), (131, 140), 1.4, 1]],
       "-m2": [[(131, 100), (125, 110), 1.8, 1.8], [(125, 110), (121, 126), 1.8, 1.4], [(121, 126), (120, 138), 1.4, 1]]}
RUN["-m1"] = RUN[""]
for n, runs in RUN.items():
    im = Image.open(f"{W}mover{n}.webp").convert("RGBA"); a = np.asarray(im).astype(np.float32).copy(); r = np.random.default_rng(16)
    for (x0, y0), (x1, y1), w0, w1 in runs:
        for t in np.linspace(0, 1, 40):
            x, y, w = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, w0 + (w1 - w0) * t
            for v in range(int(y - w) // 2, int(y + w) // 2 + 1):
                for u in range(int(x - w) // 2, int(x + w) // 2 + 1):
                    if np.hypot(u * 2 + 1 - x, v * 2 + 1 - y) > w or a[v * 2, u * 2, 3] < 128: continue
                    p = a[v * 2:v * 2 + 2, u * 2:u * 2 + 2]; L = p[..., :3].mean() if p[..., 0].max() - p[..., 1].max() < 40 else None
                    if L is not None: k = np.clip(L / 105, .2, 1); p[..., :3] = [34 + 100 * k, 3 + 9 * k, 4 + 8 * k]
    Image.fromarray(a.astype(np.uint8), "RGBA").save(f"{W}feign{n}.webp", lossless=True, quality=90, method=6)
Image.open(f"{W}mover.webp").convert("RGBA").crop((66, 214, 184, 306)).save(f"{W}feign-box.webp", lossless=True, quality=90, method=6)
