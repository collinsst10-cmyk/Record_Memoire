"""비행기 그림(힉스필드 원본 2048) → 게임용 640 webp. python planeart.py 원본폴더
앞모습은 오른쪽 아래로, 뒷모습은 오른쪽 위로 날아감. 몸통 가운데 자리는 js/assets.js 의 PLANE_AT."""
import sys, pathlib
from PIL import Image, ImageChops, ImageFilter
SRC = pathlib.Path(sys.argv[1]); OUT = pathlib.Path(__file__).parents[2] / "assets/marble/effects"
for src, out in (("plane-front-v1", "plane"), ("plane-back-v1", "plane-back")):
    p = SRC / f"{src}.png"
    if not p.exists(): print("없음", p); continue
    im = Image.open(p).convert("RGBA"); r, g, b, a = im.split()
    near = a.point(lambda v: 255 if v > 200 else 0).filter(ImageFilter.MinFilter(5)).filter(ImageFilter.MaxFilter(15))  # 비행기 둘레만 남기고 배경의 옅은 얼룩을 지움
    a = ImageChops.darker(a, near)
    im = Image.merge("RGBA", (r, g, b, a)); x0, y0, x1, y1 = a.getbbox(); side = int(max(x1 - x0, y1 - y0) * 1.04)
    c = Image.new("RGBA", (side, side)); c.paste(im.crop((x0, y0, x1, y1)), ((side - x1 + x0) // 2, (side - y1 + y0) // 2))
    c.resize((640, 640), Image.LANCZOS).save(OUT / f"{out}.webp", quality=90, method=6); print(out, a.getbbox(), side)
