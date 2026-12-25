"""HOT CITY 그림 굽기 — 사용자가 Higgsfield 에서 만든 불꽃 · 문장 원본을 게임용으로 줄임
사용: python3 scripts/marble/hotart.py <원본 폴더>   (hot-flame-v1.png · hot-emblem-v1.png)
"""
import os, sys
from PIL import Image, ImageChops, ImageDraw

SRC = sys.argv[1]
OUT = os.path.join(os.path.dirname(__file__), "../../assets/marble/effects")
for name, to, h in [("hot-flame-v1", "hot-flame", 320), ("hot-emblem-v1", "hot-emblem", 560)]:
    im = Image.open(os.path.join(SRC, name + ".png")).convert("RGBA")
    m = im.getchannel("A").point(lambda v: 255 * (v > 8)).resize((512, 512), Image.BOX).point(lambda v: 255 * (v > 0))
    ImageDraw.floodfill(m, (256, 256), 128)  # 가운데와 이어진 덩어리만 남김(구석의 작은 흔적 지움)
    keep = m.point(lambda v: 255 * (v == 128)).resize(im.size, Image.NEAREST)
    im.putalpha(ImageChops.multiply(im.getchannel("A"), keep))
    im = im.crop(im.getchannel("A").point(lambda v: 255 * (v > 8)).getbbox())
    im = im.resize((round(im.width * h / im.height), h), Image.LANCZOS)
    im.save(os.path.join(OUT, to + ".webp"), quality=90, method=6)
    print(to, im.size)
