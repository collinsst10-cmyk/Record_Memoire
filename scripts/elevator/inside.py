"""승강기 안 이벤트 그림(기획팀 4). 생성 원본(위 초록 = 뚜껑, 나머지 자홍 배경)을 뚜껑 가장자리에서 갈라 두 장으로 구움.
python scripts/elevator/inside.py 381-2.png  → assets/elevator/img/inside/hatch.webp(몸) · hatch-hands.webp(두 손)
좌표는 2000 × 1500 으로 본 자리. 새 원본이면 다시 잴 것"""
import sys, os
import numpy as np
from PIL import Image, ImageFilter, ImageDraw
OUT = os.path.join(os.path.dirname(__file__), "../../assets/elevator/img/inside"); os.makedirs(OUT, exist_ok=True)
LINE, TOP, X0, X1, Y1 = 320, 196, 170, 1830, 1480
WRIST = [[(230, 196), (545, 196), (545, 372), (437, 520), (352, 553), (290, 500), (230, 345)], [(1770, 196), (1455, 196), (1455, 372), (1572, 510), (1645, 548), (1712, 495), (1770, 345)]]      # 소매 바로 위까지
im = Image.open(sys.argv[1]).convert("RGB"); im = im.resize((2000, 1500), Image.LANCZOS); a = np.asarray(im).astype(float) / 255; R, G, B = a[..., 0], a[..., 1], a[..., 2]
def key(green):
    """배경에서 얼마나 떨어졌나 → 투명도. 가장자리에 밴 배경색은 빼냄"""
    s = G - np.maximum(R, B) if green else np.minimum(R, B) - G; al = np.clip(1 - (s - .06) / .5, 0, 1); c = a.copy(); s = np.clip(s, 0, 1)
    if green: c[..., 1] = np.minimum(G, np.maximum(R, B))
    else: m = np.minimum(np.minimum(R, B), G + .03); c[..., 0] = np.where(s > .03, np.minimum(R, m + np.clip(R - B, 0, 1)), R); c[..., 2] = np.where(s > .03, np.minimum(B, m + np.clip(B - R, 0, 1)), B)
    return c, al
y = np.arange(1500)[:, None]; (cg, ag), (cm, am) = key(True), key(False); up = y < LINE; c = np.where(up[..., None], cg, cm); al = np.where(up, ag, am); al[al < .12] = 0
# 톤: 게임의 어두운 잿빛에 맞춤(채도 낮추고, 밝은 살을 눌러 줌)
l = (c * [.3, .59, .11]).sum(-1, keepdims=True); c = l + (c - l) * .55; c = np.clip(c, 0, 1) ** 1.12 * [.86, .9, .87]
m = Image.new("L", (2000, 1500)); d = ImageDraw.Draw(m); [d.polygon(p, fill=255) for p in WRIST]; m = np.asarray(m.filter(ImageFilter.GaussianBlur(1))) / 255
def save(n, al, y0, w=664):
    i = Image.fromarray((np.dstack([c, al]) * 255).round().astype("uint8"), "RGBA").crop((X0, y0, X1, Y1)); pm = i.convert("RGBa").resize((w, round(i.height * w / i.width)), Image.LANCZOS).convert("RGBA"); pm.save(f"{OUT}/{n}.webp", quality=88, method=6); print(n, pm.size, os.path.getsize(f"{OUT}/{n}.webp"))
save("hatch", al * (1 - m) * ~up, LINE); save("hatch-hands", al * m, TOP); print("grip", (LINE - TOP) / (Y1 - TOP))
