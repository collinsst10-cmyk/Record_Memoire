"""관광지 칸 바닥 그림: 장소마다 자기 카드 그림(attractions/*/card.webp)에서 한눈에 알아볼 곳만 잘라 구움
   python3 scripts/marble/sightart.py  →  assets/marble/board/sight-*.webp (칸 바닥 비율 .93 : 1.25)
   방사형 무늬(찬스 · 마카오 · 국세청)와 겹치지 않게 빛살이 많은 하늘은 되도록 잘라 냄"""
from PIL import Image, ImageEnhance, ImageFilter
from pathlib import Path
R = Path(__file__).resolve().parents[2] / "assets/marble"
W, H = 372, 500
# 왼쪽, 위, 너비(카드 800x1200 기준) · 채도 · 대비 · 밝기
CUT = {"disneyland": (0, 0, W, 1.12, 1.1, 1.05), "grand-canyon": (215, 270, 420, 1.35, 1.2, 1.12), "jungfrau": (200, 345, 440, 1.45, 1.15, 1.12), "lofoten": (90, 560, 440, 1.6, 1.2, 1.45),
       "ryokan": (150, 175, 510, 1.5, 1.15, 1.5), "universal-studios": (205, 440, 420, 1.35, 1.12, 1.15), "uyuni": (432, 470, 250, 1.15, 1.2, 1.12)}
def castle():  # 성은 하늘과 빛깔이 비슷해 작은 칸에서 묻힘 → 미니어처의 성만 떼어 분홍 하늘 위에
    sky = Image.new("RGB", (W, H)); [sky.paste(tuple(round(a + (b - a) * y / H) for a, b in zip((150, 104, 206), (255, 178, 204))), (0, y, W, y + 1)) for y in range(H)]
    m = Image.open(R / "attractions/disneyland/mini.webp").convert("RGBA"); m = m.crop(m.getbbox()); w, h = m.size; m = m.crop((round(w * .24), 0, round(w * .78), round(h * .8))); k = H * .99 / m.height; m = m.resize((round(m.width * k), round(m.height * k)), Image.LANCZOS)
    sky.paste(m, ((W - m.width) // 2, H - m.height), m); return sky
for k, (x, y, w, sat, con, bri) in CUT.items():
    h = round(w * H / W); im = castle() if k == "disneyland" else Image.open(R / f"attractions/{k}/card.webp").convert("RGB").crop((x, y, x + w, y + h)).resize((W, H), Image.LANCZOS)
    im = ImageEnhance.Brightness(im).enhance(bri); im = ImageEnhance.Color(im).enhance(sat); im = ImageEnhance.Contrast(im).enhance(con)
    im = im.filter(ImageFilter.UnsharpMask(3, 90, 2)); im.save(R / f"board/sight-{k}.webp", quality=84, method=6)
