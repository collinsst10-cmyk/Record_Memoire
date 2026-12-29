"""모서리 네 칸 그림(사용자가 만든 이름 간판이 달린 그림, 투명 배경) → board/corner-{start,resort,olympics,airport}.webp · corners/*/mini.webp
   python3 scripts/marble/cornerlow.py start <그림.png> [윗면 왼쪽x 뒤y 오른쪽x 앞y]   (1280 그림 기준)"""
import sys, numpy as np
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageEnhance, ImageFilter
from scipy import ndimage as nd
R = Path(__file__).resolve().parents[2] / "assets/marble"; HALF, TOP, BOT = 217, 340, 557          # scene.js 의 PLOT 과 같은 윗면
FACE = {"start": (22, 312, 1258, 985), "resort": (78, 312, 1202, 945), "airport": (78, 312, 1202, 948), "olympics": (74, 610, 1203, 1175)}                             # 받은 그림에서 윗면의 네 꼭짓점(둥근 모서리를 편 자리)
# 간판만 크게(휴대폰에서 글자가 작아 안 읽히는 칸): 간판 둘레(1280 그림 기준), 키우는 중심, 배율 — 오려서 제자리에 키워 덮음
SIGN = {"resort": ([(220, 348), (235, 294), (264, 246), (284, 246), (370, 192), (390, 192), (433, 200), (433, 298), (420, 310), (302, 370), (304, 380), (284, 392), (276, 399), (266, 396), (236, 390), (230, 378)], (330, 370), 1.45)}
k = sys.argv[1]; im = Image.open(sys.argv[2]).convert("RGBA"); z = im.width / 1280; l, t, r, b = [v * z for v in (map(float, sys.argv[3:7]) if len(sys.argv) > 6 else FACE[k])]
if k in SIGN:
    q, (cx, cy), g = SIGN[k]; m = Image.new("L", im.size); ImageDraw.Draw(m).polygon([(x * z, y * z) for x, y in q], fill=255); c = im.copy(); c.putalpha(ImageChops.multiply(m.filter(ImageFilter.GaussianBlur(z)), im.getchannel("A")))
    c = c.convert("RGBa").resize((round(im.width * g), round(im.height * g)), Image.LANCZOS).convert("RGBA"); n = Image.new("RGBA", im.size); n.paste(c, (round(cx * z * (1 - g)), round(cy * z * (1 - g)))); im.alpha_composite(n)
a = np.asarray(im).copy(); lab, _ = nd.label(a[..., 3] > 60); s = np.bincount(lab.ravel()); s[0] = 0; keep = nd.binary_dilation(lab == s.argmax(), iterations=2); a[..., 3] = np.where(keep, a[..., 3], 0)  # 배경에 흩어진 점을 지움
sx, sy = HALF * 2 / (r - l), (BOT - TOP) / (b - t); im = Image.fromarray(a).convert("RGBa").resize((round(im.width * sx), round(im.height * sy)), Image.LANCZOS).convert("RGBA")
q0 = im.getchannel("A"); im = ImageEnhance.Brightness(ImageEnhance.Color(im.convert("RGB")).enhance(1.16)).enhance(1.07); im.putalpha(q0)  # 작게 줄면 색이 가라앉아 조금 밝고 진하게
o = Image.new("RGBA", (640, 640)); o.paste(im, (round(320 - (l + r) / 2 * sx), round(TOP - t * sy)))
[o.save(R / f, quality=91, method=6) for f in (f"board/corner-{k}.webp", f"corners/{k}/mini.webp")]; print(k, o.getbbox())
