"""떨어졌다가 기어 올라오는 사람(who/climber): 몸 · 소매는 눈 뒤집힌 남자의 조각(pounce/white-body · white-arm), 얼굴은 소리 지르는 사람(bang/crawl-reach-up), 손은 유리에 댄 손바닥(who/glass-palm).
한 장에 [몸 322x811 | 소매 105x526(어깨가 아래) | 손바닥 84x119(왼쪽에 보이는 손) | 머리 150x217]. 움직임은 js/haunt.js 의 limbs. python3 scripts/elevator/climber.py"""
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageOps
I = Path(__file__).resolve().parents[2] / "assets/elevator/img"; K = .7
load = lambda n: Image.open(I / (n + ".webp")).convert("RGBA")
def tone(im, k, g=1, tint=(1, 1, 1)): return Image.merge("RGBA", [*(c.point(lambda v, t=t: min(255, round(255 * (v / 255) ** g * k * t))) for c, t in zip(im.split()[:3], tint)), im.getchannel("A")])
def fit(im, w, h): return im.resize((w, h), Image.LANCZOS)
body = tone(fit(load("pounce/white-body"), 322, 811), 1.25, .88)
sleeve = tone(fit(load("pounce/white-arm").crop((0, 24, 150, 776)), 105, 526), 1.25, .88).transpose(Image.FLIP_TOP_BOTTOM)
palm = ImageOps.mirror(tone(fit(load("who/glass-palm"), 84, 119), .62, 1.25, (1, .97, .9)))
m = Image.new("L", (190, 275), 0); ImageDraw.Draw(m).polygon([(7, 0), (183, 0), (187, 150), (173, 180), (160, 242), (135, 270), (90, 270), (67, 242), (40, 185), (11, 160)], fill=255)
head = load("bang/crawl-reach-up").crop((404, 93, 594, 368)); head.putalpha(ImageChops.multiply(head.getchannel("A"), m.filter(ImageFilter.GaussianBlur(2)))); head = tone(fit(head, 150, 217), .98, .95, (1, .95, .86))
out = Image.new("RGBA", (322 + 105 + 84 + 150, 811)); x = 0
for im in (body, sleeve, palm, head): out.paste(im, (x, 0)); x += im.width
out.save(I / "who/climber.webp", quality=90, method=6, alpha_quality=100)
