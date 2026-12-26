"""CREW MARBLE 금빛 빛살(사용자가 만든 gold-rays-v1.png, 투명 배경) → effects/rays.webp
실행: python scripts/marble/raysart.py <원본.png>   (pip install pillow numpy)
가장자리의 옅은 얼룩을 지우고 가장 밝은 곳을 꽉 채움. 색 그대로 얹거나, CSS mask 로 써서 다른 색으로 칠할 수 있음
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image

N = 900
im = np.asarray(Image.open(sys.argv[1]).convert("RGBA")).astype(np.float32)
a = np.clip((im[..., 3] - 5) / (im[..., 3].max() - 5), 0, 1)
rgb = np.where(a[..., None] > 0, np.clip(im[..., :3] * 1.03, 0, 255), (245, 215, 143))   # 투명한 곳도 금색(줄일 때 테두리가 어두워지지 않게)
y, x = np.mgrid[:a.shape[0], :a.shape[1]]
a *= np.clip((a.shape[0] / 2 - np.hypot(x - a.shape[1] / 2 + .5, y - a.shape[0] / 2 + .5)) / 60, 0, 1)   # 둥근 테두리 밖은 완전히 투명
out = Path(__file__).resolve().parents[2] / "assets/marble/effects/rays.webp"
Image.fromarray(np.dstack([rgb, a * 255]).round().astype(np.uint8), "RGBA").resize((N, N), Image.LANCZOS).save(out, quality=86, method=6); print(out.stat().st_size)
