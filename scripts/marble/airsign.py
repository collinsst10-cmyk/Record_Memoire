"""공항 모서리 이름 「가덕도 신공항」(사용자 2026-12-29 「가덕도 신공항으로 하자」) → board/sign-airport.webp · corners/airport/mini.webp      python3 scripts/marble/airsign.py
   다른 모서리 이름과 같은 모양: 크림 글자 + 가는 금빛 테 + 남색 테. 판에서는 board/corner-airport.webp(이름 없는 그림) 위에 얹음"""
import io, numpy as np
from pathlib import Path
from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont
R = Path(__file__).resolve().parents[2] / "assets/marble"; T, X, Y, W = "가덕도 신공항", 440, 304, 336  # 글자, 가운데 자리(640 그림), 너비
f = TTFont(R / "fonts/do-hyeon.woff2"); assert all(ord(c) in f.getBestCmap() for c in T), "글꼴에 없는 글자"; f.flavor = None; b = io.BytesIO(); f.save(b)
S = 1600; im = Image.new("RGBA", (S, 460)); d = ImageDraw.Draw(im); b.seek(0); F = ImageFont.truetype(b, 210); at = dict(xy=(S // 2, 230), text=T, font=F, anchor="mm")
d.text(**at, fill=(20, 34, 66), stroke_width=28, stroke_fill=(20, 34, 66)); d.text(**at, fill=(222, 178, 92), stroke_width=9, stroke_fill=(232, 196, 118))
m = Image.new("L", im.size); ImageDraw.Draw(m).text(**at, fill=255, stroke_width=3, stroke_fill=255); g = np.linspace(0, 1, 460)[:, None, None]; c = (np.array([255, 253, 243]) * (1 - g) + np.array([252, 236, 200]) * g) * np.ones((1, S, 1)); im.paste(Image.fromarray(c.astype("uint8")), (0, 0), m)
im = im.crop(im.getbbox()); h = round(im.height * W / im.width); im = im.convert("RGBa").resize((W, h), Image.LANCZOS).convert("RGBA"); o = Image.new("RGBA", (640, 640)); o.paste(im, (X - W // 2, Y - h // 2)); o.save(R / "board/sign-airport.webp", quality=92, method=6)
a = Image.open(R / "board/corner-airport.webp").convert("RGBA"); n = Image.new("RGBA", (640, 640)); n.paste(im, (326 - W // 2, Y - h // 2)); a.alpha_composite(n); a.save(R / "corners/airport/mini.webp", quality=91, method=6); print(o.getbbox())
