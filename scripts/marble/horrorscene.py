"""공포맵 연출 그림(캡컷) 넣기: 장면 배경 · 감시 화면 · 무대 · 오린 물건 · 순서 카드 · 단추 · 시계 · 동전
사용: python3 scripts/marble/horrorscene.py <그림 폴더>   (있는 것만 넣음)
왼쪽 위의 도구 표시가 잘리도록 위 9% · 왼쪽 5.5% · 오른쪽 3.5% 를 뺌. 귀신 · SCP 는 horrorghost.py, 미니어처는 shopart.py"""
import io, pathlib, sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter
S = pathlib.Path(sys.argv[1]); M = pathlib.Path(__file__).resolve().parents[2] / "assets/marble"; H = M / "art/haunt"
def has(n): return (S / f"{n}.png").exists()
def put(im, p, q=82): im.save(p, quality=q, method=6); print(p.relative_to(M), im.size, p.stat().st_size // 1024, "KB")
def wide(n, p, w, q=80):
    if has(n): im = Image.open(S / f"{n}.png").convert("RGB"); W, T = im.size; put(im.crop((round(W * .055), round(T * .09), round(W * .965), T)).resize((w, round(w * 9 / 16)), Image.LANCZOS), p, q)
for n in "midnight backroom tales doll pizza live scp".split(): wide(f"sc-{n}", H / f"sc-{n}.webp", 1600)
# 감시 화면: js/horror.js 의 ROOMS 차례
for i, n in enumerate("stage dining kitchen arcade curtain party hall-left hall-right toilet vent office parts".split()): wide(f"cctv-{n}", H / f"cam-{i}.webp", 640, 76)
for n in ("landmark-stage", "mono-stage", "broke-stage"): wide(f"hz-{n}", M / f"board/hz-{n}.webp", 1920)
for n in ("victory", "title"): wide(f"hz-{n}", M / f"board/hz-{n}.webp", 2240, 78)
def cut(n, h, to=None):
    if has(n): im = Image.open(S / f"{n}.png").convert("RGBA"); im = im.crop(im.getbbox()); h = min(h, im.height); put(im.convert("RGBa").resize((round(im.width * h / im.height), h), Image.LANCZOS).convert("RGBA"), H / f"{to or n}.webp", 86)
cut("door", 760); cut("doll", 900); cut("live-far", 700); cut("live-near", 900)
for n in "stand sit lean peek party bust".split(): cut(f"freddy-{n}", 560)
for n in "elephant giraffe crocodile".split(): cut(f"mascot-{n}", 560)
# 순서 카드: 숫자는 붓글씨로 위에
from fontTools.ttLib import TTFont
b = io.BytesIO(); f = TTFont(M / "fonts/east-sea-dokdo-latin.woff2"); f.flavor = None; f.save(b)
for n in ["back", *"123456"]:
    if not has(f"hz-order-{n}"): continue
    im = Image.open(S / f"hz-order-{n}.png").convert("RGBA").resize((480, 747), Image.LANCZOS)
    if n != "back":
        b.seek(0); font = ImageFont.truetype(b, 205); d = ImageDraw.Draw(im); sh = Image.new("RGBA", im.size); ImageDraw.Draw(sh).text((240, 130), n, font=font, anchor="mm", fill=(0, 0, 0, 220)); im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(7))); d = ImageDraw.Draw(im); d.text((240, 126), n, font=font, anchor="mm", fill=(240, 234, 208, 255))
    put(im, M / f"board/hz-order-{n}.webp", 86)
if has("hz-coin"): put(Image.open(S / "hz-coin.png").convert("RGBA").resize((96, 96), Image.LANCZOS), M / "ui/hz-coin.webp", 90)
# 시계: 받침은 그대로, 둥근 판만 새 그림(가운데 320, 290 · 반지름 220)
if has("hz-clock"): im = Image.open(M / "board/hz-clock.webp").convert("RGBA"); c = Image.open(S / "hz-clock.png").convert("RGBA"); c = c.crop(c.getbbox()).resize((444, 444), Image.LANCZOS); im.alpha_composite(c, (98, 68)); put(im, M / "board/hz-clock.webp", 88)
# 주사위 단추: 붉은 단추 위에 뼈 주사위 둘
if has("hz-dice-button"):
    c = Image.open(S / "hz-dice-button.png").convert("RGBA"); c = c.crop(c.getbbox()).resize((880, 549), Image.LANCZOS); im = Image.new("RGBA", (900, 557)); im.alpha_composite(c, (10, 4)); k = Image.open(M / "effects/hz-dice.webp").convert("RGBA"); g = k.width // 6
    for i, x, y in ((0, 250, 148), (3, 424, 156)):
        d = k.crop((i * g, 0, i * g + g, g)).resize((236, 236), Image.LANCZOS); s = Image.new("RGBA", im.size); s.paste((20, 0, 0, 170), (x, y + 14), d.getchannel("A")); im.alpha_composite(s.filter(ImageFilter.GaussianBlur(8))); im.alpha_composite(d, (x, y))
    put(im, M / "ui/hz-dice-button.webp", 88)
