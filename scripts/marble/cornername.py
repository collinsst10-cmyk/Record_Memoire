"""모서리 네 칸의 이름: 네 이름 모두 크림 글자 + 가는 금빛 테 + 남색 테 한 모양(사용자 2026-12-29 「그냥 이전 스타일로가자. 색이 너무 다양하고 디자인이 많다」 — 칸마다 다른 색 · 장식 글자로 되돌리지 말 것)
   python3 scripts/marble/cornername.py <NotoSansKR[wght].ttf>  →  board/sign-*.webp(판에서 그림 · 말 위에 얹음) · corners/*/mini.webp(카드 · 창에서 쓰는 이름 있는 그림). 글꼴(SIL OFL)은 그림으로만 씀
   이름은 뒤 칸을 가리지 않는 자리(START 는 칸 앞쪽)에. 그림만 바뀌면 cornerlow.py 뒤에 이것만 다시"""
import sys, numpy as np
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
R = Path(__file__).resolve().parents[2] / "assets/marble"; NAVY, GOLD = (20, 34, 66), (222, 178, 92)
SET = {"start": ("START", 322, 484, 322), "resort": ("리조트", 206, 293, 206), "olympics": ("올림픽", 320, 262, 320), "airport": ("가덕도 신공항", 440, 302, 326)}  # 글자, 가운데 x, y, 카드에서의 x (640 그림)
F = ImageFont.truetype(sys.argv[1], 240); F.set_variation_by_axes([800]); Z = {"start": .25, "airport": .245}  # 나머지 둘(세 글자)은 .28
for k, (t, cx, cy, mx) in SET.items():
    im = Image.new("RGBA", (1900, 460)); d = ImageDraw.Draw(im); at = dict(xy=(950, 230), text=t, font=F, anchor="mm")
    d.text(**at, fill=NAVY, stroke_width=24, stroke_fill=NAVY); d.text(**at, fill=GOLD, stroke_width=8, stroke_fill=GOLD)
    m = Image.new("L", im.size); ImageDraw.Draw(m).text(**at, fill=255, stroke_width=1, stroke_fill=255); g = np.linspace(0, 1, 460)[:, None, None]; c = (np.array([255, 255, 250]) * (1 - g) + np.array([253, 240, 212]) * g) * np.ones((1, 1900, 1)); im.paste(Image.fromarray(c.astype("uint8")), (0, 0), m)
    w = im.crop(im.getbbox()); z = Z.get(k, .28); w = w.convert("RGBa").resize((round(w.width * z), round(w.height * z)), Image.LANCZOS).convert("RGBA")
    def on(b, x): n = Image.new("RGBA", (640, 640)); n.paste(w, (round(x - w.width / 2), round(cy - w.height / 2))); b.alpha_composite(n); return b
    s = on(Image.new("RGBA", (640, 640)), cx); s.save(R / f"board/sign-{k}.webp", quality=93, method=6); on(Image.open(R / f"board/corner-{k}.webp").convert("RGBA"), mx).save(R / f"corners/{k}/mini.webp", quality=91, method=6); print(k, s.getbbox())
