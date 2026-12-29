"""모서리 네 칸의 이름(사용자가 만든 글자 한 장 corner-names-v1.png, 2026-12-29 「모서리 부분들 글자들 다시 디자인하자」)
   python3 scripts/marble/cornername.py <corner-names-v1.png>  →  board/sign-*.webp(판에서 그림 · 말 위에 얹음) · corners/*/mini.webp(카드 · 창에서 쓰는 이름 있는 그림)
   이름은 뒤 칸을 가리지 않는 자리(START 는 칸 앞쪽)에. 그림만 바뀌면 cornerlow.py 뒤에 이것만 다시"""
import sys, numpy as np
from pathlib import Path
from PIL import Image
from scipy import ndimage as nd
R = Path(__file__).resolve().parents[2] / "assets/marble"; src = Image.open(sys.argv[1]).convert("RGBA"); a = np.asarray(src).copy()
SET = {"start": (322, 476, .27, 322), "resort": (210, 286, .33, 210), "olympics": (314, 262, .34, 314), "airport": (452, 290, .325, 326)}  # 가운데 x, y, 배율, 카드에서의 x (640 그림)
solid = nd.binary_opening(a[..., 3] > 200, iterations=2); rows = nd.find_objects(nd.label(solid.sum(1) > 3)[0]); assert len(rows) == 4, "네 줄이 아님"
lab, _ = nd.label(a[..., 3] > 40); a[..., 3] = np.where(nd.binary_dilation(np.isin(lab, [i for i, n in enumerate(np.bincount(lab.ravel())) if i and n > 4000]), iterations=1), a[..., 3], 0)  # 흩어진 점을 지움
# 휴대폰에서는 흰 테가 회색으로 뭉개짐 → 바깥 남색 테를 흰색으로 바꿔 흰 테를 두껍게, 그 밖에 얇은 남색 테를 새로 두르고 글자색을 밝게
q = src.width / 1280; f = a[..., :3].astype(float); raw = f.copy(); body = nd.binary_fill_holes(a[..., 3] > 128); f = np.clip((f - f.mean(2, keepdims=True)) * 1.12 + f.mean(2, keepdims=True), 0, 255); f = 255 * (f / 255) ** .84
dark = f.max(2) < 130; ring = body & (nd.distance_transform_edt(body) < 16 * q) & nd.binary_dilation(dark, iterations=2); f[ring] = 255
for x0, y0, x1, y1 in [(295, 640, 384, 800), (1074, 955, 1220, 1062)]: b = (slice(int(y0 * q), int(y1 * q)), slice(int(x0 * q), int(x1 * q))); f[b] = raw[b]  # 월계수 · 비행기는 원래 색
far = nd.distance_transform_edt(~body); g = lambda d: np.clip(d * q - far + .5, 0, 1)[..., None]; col = np.where(body[..., None], f, 255 * g(5) + np.array([16, 32, 74]) * (1 - g(5))); a = np.dstack([col, 255 * g(17)[..., 0]]).round().astype("uint8"); PAD = round(18 * q)
for (y,), (k, (cx, cy, z, mx)) in zip(rows, SET.items()):
    z *= 1280 / src.width; c = np.where(solid[y].any(0))[0]; one = a.copy(); lo, hi = [int(v * q) for v in {'start': (0, 332), 'resort': (332, 631), 'olympics': (631, 947), 'airport': (947, 1280)}[k]]; one[:lo, :, 3] = 0; one[hi:, :, 3] = 0; l2, _ = nd.label(one[..., 3] > 0); one[~np.isin(l2, [i for i, n in enumerate(np.bincount(l2.ravel())) if i and n > 12000 * q * q]), 3] = 0; w = Image.fromarray(one[max(0, y.start - PAD):y.stop + PAD, max(0, c.min() - PAD):c.max() + PAD + 1]); w = w.convert("RGBa").resize((round(w.width * z), round(w.height * z)), Image.LANCZOS).convert("RGBA")
    def on(b, x): n = Image.new("RGBA", (640, 640)); n.paste(w, (round(x - w.width / 2), round(cy - w.height / 2))); b.alpha_composite(n); return b
    s = on(Image.new("RGBA", (640, 640)), cx); s.save(R / f"board/sign-{k}.webp", quality=93, method=6); on(Image.open(R / f"board/corner-{k}.webp").convert("RGBA"), mx).save(R / f"corners/{k}/mini.webp", quality=91, method=6); print(k, s.getbbox())
