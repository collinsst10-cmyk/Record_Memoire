"""관광지 칸 바닥 그림(사용자가 힉스필드에서 만든 nature-tile-v1.png · theme-tile-v1.png) → board/nature-tile.webp · theme-tile.webp. python tileart.py <원본 폴더> <나올 폴더>
마카오 · 국세청 바닥(400x538)과 같은 크기. 가운데 메달 지름이 두 장에서 같아지게 폭을 다르게 잘라 냄(자연 그림은 가장자리 금테도 함께 없어짐)."""
import sys
from PIL import Image
src, out = sys.argv[1:3]
W, H = 400, 538
for name, keep in (("nature", .79), ("theme", 1.0)):
    im = Image.open(f"{src}/{name}-tile-v1.png").convert("RGB"); w = im.width * keep; h = w * H / W; x, y = (im.width - w) / 2, (im.height - h) / 2
    im.resize((W, H), Image.LANCZOS, box=(x, y, x + w, y + h)).save(f"{out}/{name}-tile.webp", quality=88, method=6)
