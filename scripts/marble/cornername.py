"""모서리 네 칸의 이름: 네 이름 모두 크림 글자 + 남색 테 한 모양(사용자 2026-12-29 「그냥 이전 스타일로가자. 색이 너무 다양하고 디자인이 많다」 — 칸마다 다른 색 · 장식 글자로 되돌리지 말 것)
   「글자 높이를 좀 줄여 … 뭉쳐진 느낌」(같은 날) → 굵기 · 글자 사이 · 높이는 아래 W · GAP · H. 글자 안쪽 틈을 메우는 금빛 테를 넣지 말 것
   python3 scripts/marble/cornername.py <NotoSansKR[wght].ttf>  →  board/sign-*.webp(판에서 그림 · 말 위에 얹음) · corners/*/mini.webp(카드 · 창에서 쓰는 이름 있는 그림). 글꼴(SIL OFL)은 그림으로만 씀
   START 는 그림 속 역 간판이 이름이라 없음(간판이 있는 그림을 받으면 그 칸을 SET 에서 빼고 scene.js 의 sign- 목록에서도 뺌).
   이름은 뒤 칸을 가리지 않는 자리에. 그림만 바뀌면 cornerlow.py 뒤에 이것만 다시"""
import sys, numpy as np
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
R = Path(__file__).resolve().parents[2] / "assets/marble"; NAVY = (20, 34, 66); W, GAP, H, FY = 700, 14, .92, 1.147  # FY = 판이 그림을 세로로 늘이는 배율(scene.js PLOT.fy), 그만큼 미리 낮춤
SET = {"resort": ("리조트", 292, 514, 292, .23), "olympics": ("올림픽", 320, 508, 320, .22), "airport": ("가덕도\n신공항", 350, 508, 350, .2)}  # 글자, 가운데 x, y, 카드에서의 x (640 그림), 크기 — 주인공(기차 · 빌라 · 경기장 · 비행기)을 가리지 않는 칸 앞쪽
F = ImageFont.truetype(sys.argv[1], 240); F.set_variation_by_axes([W])
def draw(t, cream):
    im = Image.new("RGBA" if not cream else "L", (2200, 760)); d = ImageDraw.Draw(im); x, y = 100, 230
    for c in t:
        if c == "\n": x, y = 100, y + 262; continue
        d.text((x, y), c, font=F, anchor="lm", fill=255 if cream else NAVY, stroke_width=0 if cream else 25, stroke_fill=255 if cream else NAVY); x += F.getlength(c) * (.7 if c == " " else 1) + GAP
    return im
for k, (t, cx, cy, mx, z) in SET.items():
    im = draw(t, False); im.paste((255, 252, 238), (0, 0), draw(t, True)); w0 = im.crop(im.getbbox()).convert("RGBa")
    def on(b, x, h):
        w = w0.resize((round(w0.width * z), round(w0.height * z * h)), Image.LANCZOS).convert("RGBA"); n = Image.new("RGBA", (640, 640)); n.paste(w, (round(x - w.width / 2), round(cy - w.height / 2))); b.alpha_composite(n); return b
    s = on(Image.new("RGBA", (640, 640)), cx, H / FY); s.save(R / f"board/sign-{k}.webp", quality=93, method=6); on(Image.open(R / f"board/corner-{k}.webp").convert("RGBA"), mx, H).save(R / f"corners/{k}/mini.webp", quality=91, method=6); print(k, s.getbbox())
