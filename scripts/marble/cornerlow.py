"""낮은 모서리 그림(사용자가 만든 START · 리조트, 투명 배경) → corners/{start,resort}/mini.webp · board/sign-*.webp
   python3 scripts/marble/cornerlow.py start <그림.png> [윗면 왼쪽x 뒤y 오른쪽x 앞y]   (resort 도 같음, 1280 그림 기준)
   글자는 이미 구운 board/sign-*.webp 를 옮기고 줄여 다시 얹음. 뒤 칸(상하이 · 뉴욕 · 도쿄)을 가리지 않는 자리가 원칙"""
import sys, numpy as np
from pathlib import Path
from PIL import Image, ImageEnhance
from scipy import ndimage as nd
R = Path(__file__).resolve().parents[2] / "assets/marble"; HALF, TOP, BOT = 217, 340, 557          # scene.js 의 PLOT 과 같은 윗면
FACE = {"start": (22, 312, 1258, 985), "resort": (78, 312, 1202, 945), "airport": (78, 312, 1202, 948)}                             # 받은 그림에서 윗면의 네 꼭짓점(둥근 모서리를 편 자리)
SIGN = {"start": ((323, 224), (320, 486), .92), "resort": ((206, 257), (206, 297), 1)}             # 글자: 지금 가운데 → 옮길 가운데, 배율
k = sys.argv[1]; im = Image.open(sys.argv[2]).convert("RGBA"); z = im.width / 1280; l, t, r, b = [v * z for v in (map(float, sys.argv[3:7]) if len(sys.argv) > 6 else FACE[k])]
a = np.asarray(im).copy(); lab, _ = nd.label(a[..., 3] > 60); s = np.bincount(lab.ravel()); s[0] = 0; keep = nd.binary_dilation(lab == s.argmax(), iterations=2); a[..., 3] = np.where(keep, a[..., 3], 0)  # 배경에 흩어진 점을 지움
sx, sy = HALF * 2 / (r - l), (BOT - TOP) / (b - t); im = Image.fromarray(a).convert("RGBa").resize((round(im.width * sx), round(im.height * sy)), Image.LANCZOS).convert("RGBA")
q0 = im.getchannel("A"); im = ImageEnhance.Brightness(ImageEnhance.Color(im.convert("RGB")).enhance(1.16)).enhance(1.07); im.putalpha(q0)  # 작게 줄면 색이 가라앉아 조금 밝고 진하게
o = Image.new("RGBA", (640, 640)); o.paste(im, (round(320 - (l + r) / 2 * sx), round(TOP - t * sy)))
if k == "airport": o.save(R / "board/corner-airport.webp", quality=91, method=6); print(k, o.getbbox()); sys.exit()  # 이름은 airsign.py 가 얹음
f = Path(sys.argv[-1]) if sys.argv[-1].endswith(".webp") else R / f"board/sign-{k}.webp"; g = Image.open(f).convert("RGBA"); (x, y), (X, Y), q = SIGN[k]; g = g.convert("RGBa").resize((round(640 * q),) * 2, Image.LANCZOS).convert("RGBA"); n = Image.new("RGBA", (640, 640)); n.paste(g, (round(X - x * q), round(Y - y * q)))
n.save(R / f"board/sign-{k}.webp", quality=92, method=6); o.alpha_composite(n); o.save(R / f"corners/{k}/mini.webp", quality=91, method=6); print(k, o.getbbox())
