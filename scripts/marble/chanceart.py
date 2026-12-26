"""찬스카드 연출 그림 굽기: 사용자가 만든 투명 PNG → assets/marble/effects/chance/<이름>.webp
둘레의 옅은 점(낮은 투명도)을 지우고, 그림에 꼭 맞는 정사각형으로 잘라 줄임.
쓰는 법: python3 -I scripts/marble/chanceart.py 원본폴더 [이름…]   (원본폴더/fx-<이름>.png)
"""
import sys
from pathlib import Path
from PIL import Image

SIZE = {"shield": 480, "ufo": 640, "crack": 640, "wings": 720}
OUT = Path(__file__).resolve().parents[2] / "assets/marble/effects/chance"


def bake(src, name):
    im = Image.open(src / f"fx-{name}.png").convert("RGBA")
    im.putalpha(im.getchannel("A").point(lambda v: 0 if v < 20 else v))
    # 1/16 로 줄여 본 자리에서 옅은 점은 빼고 그림의 테두리를 찾음
    small = im.getchannel("A").reduce(16).point(lambda v: 255 if v > 40 else 0)
    x0, y0, x1, y1 = [v * 16 for v in small.getbbox()]
    side = max(x1 - x0, y1 - y0) + 32
    cx, cy = (x0 + x1) // 2, (y0 + y1) // 2
    im = im.crop((cx - side // 2, cy - side // 2, cx + side // 2, cy + side // 2))
    im = im.resize((SIZE[name], SIZE[name]), Image.LANCZOS)
    OUT.mkdir(parents=True, exist_ok=True)
    im.save(OUT / f"{name}.webp", quality=88, method=6)
    print(name, side, (x1 - x0, y1 - y0), (OUT / f"{name}.webp").stat().st_size)


if __name__ == "__main__":
    src = Path(sys.argv[1])
    for n in sys.argv[2:] or SIZE:
        bake(src, n)
