"""놀이 공간 카드 그림 셋: 첫 화면 그림(img/screen/fr-hall · fr-back)과 정해진 붓글씨에서 바로 만듦. 사용: python3 scripts/elevator/card.py
카드는 19세 안내보다 먼저 보이므로 얼굴 · 피가 나오는 그림은 쓰지 않음. 바꾸면 playroom.js 의 V 도 바꿀 것"""
from PIL import Image, ImageDraw, ImageFont, ImageEnhance
S, O = "assets/elevator/img/screen/", "assets/img/play/elevator-"
hall = Image.open(S + "fr-hall.webp").convert("RGB"); hall.paste(Image.open(S + "fr-back.webp").convert("RGB"), (270, 688))
hall = ImageEnhance.Brightness(hall).enhance(1.35)                            # 작은 카드에서도 문과 사람이 보이게

def card(name, w, h, k, cx, cy, sy):
    """k 배로 키워 그림의 (가운데, sy)를 카드의 (cx, cy)에 둠. 양옆은 검정으로 이어짐"""
    g = hall.resize((round(hall.width * k), round(hall.height * k)), Image.LANCZOS); m = Image.new("L", g.size, 255); d = ImageDraw.Draw(m); e = round(60 * k)
    for x in range(e): d.line([(x, 0), (x, g.height)], fill=255 * x // e); d.line([(g.width - 1 - x, 0), (g.width - 1 - x, g.height)], fill=255 * x // e)
    c = Image.new("RGB", (w, h), (2, 3, 3)); c.paste(g, (round(cx - g.width / 2), round(cy - sy * k)), m); c.save(f"{O}{name}.webp", quality=86, method=6)
card("wide", 1280, 720, 1.36, 850, 360, 700)
card("tall", 864, 1536, 1.55, 432, 560, 700)

# 제목: front.js 의 title 과 같은 색 · 같은 점, 두 줄로
f = ImageFont.truetype("assets/elevator/font/title.woff2", 56); W, H = 186, 132
a = Image.new("L", (W, H)); d = ImageDraw.Draw(a)
for s, y in (("심야", 34), ("승강기", 98)):
    for j, ch in enumerate(s): d.text((W / 2 + (j - (len(s) - 1) / 2) * 60, y), ch, font=f, fill=255, anchor="mm")
on = lambda x, y: 0 <= y < H and a.getpixel((x, y)) > 118
L = Image.new("RGBA", (W, H))
for y in range(H):
    for x in range(W):
        if on(x, y): L.putpixel((x, y), ((236, 232, 214) if not on(x, y - 1) else (126, 126, 112) if not on(x, y + 1) else (200, 198, 180)) + (255,))
L = L.crop(L.getbbox()); L.resize((L.width * 4, L.height * 4), Image.NEAREST).save(O + "logo.webp", lossless=True)
