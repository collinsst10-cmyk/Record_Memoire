"""CREW MARBLE 도착 · 랜드마크 장면 그림 굽기 (사용자가 만든 원본 → 게임용 webp)
사용: python scripts/marble/cineart.py <원본 폴더>   원본: landmark-stage-v1.png · arrive-desk-v1.png · impact-burst-v1.png · impact-dust-v1.png · mono-stage-v1.png · broke-stage-v1.png · 모서리 start · resort · olympics-scene-v1.png, airport-scene-v2.png (없는 원본은 건너뜀)
- 충격 빛은 검은 배경의 밝기를 투명도로 바꿈(색은 나눠서 되살림) → 어떤 바탕에도 얹을 수 있음
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image

src, out = Path(sys.argv[1]), Path(__file__).resolve().parents[2] / "assets/marble"
for name, to in (("landmark-stage", "board/landmark-stage.webp"), ("arrive-desk", "board/arrive-desk.webp"), ("mono-stage", "board/mono-stage.webp"), ("broke-stage", "board/broke-stage.webp"),
                 ("start-scene", "corners/start/scene.webp"), ("resort-scene", "corners/resort/scene.webp"), ("olympics-scene", "corners/olympics/scene.webp"), ("airport-scene-v2", "corners/airport/scene.webp")):
    f = src / (name + (".png" if name[-3:-1] == "-v" else "-v1.png"))
    if f.exists(): Image.open(f).convert("RGB").resize((1920, 1080), Image.LANCZOS).save(out / to, quality=84, method=6)
im = np.asarray(Image.open(src / "impact-burst-v1.png").convert("RGB").resize((1440, 810), Image.LANCZOS)).astype(np.float32)
a = np.clip((im.max(2) - 14) / 241, 0, 1)
rgb = np.clip(im / np.maximum(a, 1 / 255)[..., None], 0, 255)
Image.fromarray(np.dstack([rgb, a * 255]).round().astype(np.uint8), "RGBA").save(out / "effects/impact.webp", quality=84, method=6)
# 먼지구름: 검은 배경을 떼어 냄(밝은 상아색이라 어두운 가장자리만 투명도로), 가장자리에 밴 검정을 빼고 그늘을 조금 밝힘
im = np.asarray(Image.open(src / "impact-dust-v1.png").convert("RGB").resize((1200, 675), Image.LANCZOS)).astype(np.float32)
a = np.clip((im.max(2) - 10) / 70, 0, 1)
rgb = np.clip(im / np.maximum(a, 1 / 255)[..., None], 0, 255) * .82 + 46
Image.fromarray(np.dstack([rgb, a * 255]).round().clip(0, 255).astype(np.uint8), "RGBA").save(out / "effects/impact-dust.webp", quality=82, method=6)
