"""얼굴이 안 보이는 주민(화면팀 14): 이미 있는 grin-calm 그림을 등 뒤에서 빛을 받은 모습으로.
온몸은 어둡고(가슴 위로 갈수록 더), 어깨선 · 머리카락 가장자리 · 손등만 희미하게 밝음. 이목구비는 지우고 귀와 턱의 덩어리만 아주 조금.
python3 scripts/elevator/shade.py (저장소 맨 위에서)"""
from PIL import Image, ImageFilter
import numpy as np
D = "assets/elevator/img/who/"
im = Image.open(D + "grin-calm.webp").convert("RGBA"); W, H = im.size
src = np.asarray(im).astype(float); A = src[..., 3]; rgb = src[..., :3]; on = A > 110
yy, xx = np.mgrid[0:H, 0:W]; v = yy / H; cx = .492 * W
ss = lambda t: np.clip(t, 0, 1) ** 2 * (3 - 2 * np.clip(t, 0, 1))
blur = lambda a, r: np.asarray(Image.fromarray(a.astype("uint8")).filter(ImageFilter.GaussianBlur(r))).astype(float)
CHIN, SHO = .128, .19                                             # 턱 끝 · 어깨 높이(키의 비율)
# 이목구비를 지운 얼굴: 살빛 덩어리만 뭉개서
lum = rgb @ np.array([.3, .59, .11]); face = v < CHIN + .012
soft = np.stack([blur(np.where(on, rgb[..., i], 60), 7) for i in range(3)], -1)
base = np.where(face[..., None], soft, rgb); base = base / (1 + (base @ np.array([.3, .59, .11]) / 150)[..., None] ** 1.6)          # 흰 소매도 어둠에 눌림
k = .035 + .3 * ss((v - .15) / .24)                              # 어깨부터 서서히 묻힘
k = np.where(v < CHIN, .14, k); k = blur(k * 255, 4) / 255
out = base * k[..., None]
# 등 뒤의 빛이 새어 드는 테: 바깥 가장자리에서 안으로 가며 옅어짐. 위를 보는 면이 더 밝음
m = on.astype(float); rim = np.zeros((H, W))
for d, a in ((1, .5), (2, .35), (3, .25), (4, .15)):
    up = m - np.roll(m, d, 0); l = m - np.roll(m, d, 1); r = m - np.roll(m, -d, 1)
    rim += a * np.clip(np.maximum(up.clip(0), .6 * np.maximum(l, r).clip(0)), 0, 1)
rng = np.random.default_rng(4); rough = blur(rng.random((H, W)) * 255, 1.6); rough = np.clip((rough - 104) / 40, .25, 1)      # 붓처럼 끊긴 테
g = np.where(v < .1, .9, np.where(v < .27, 1, .4 - .3 * ss((v - .5) / .3)))
hand = ss((v - .47) / .07) * (v < .62) * (np.abs(xx - cx) > .3 * W); g = g + hand * (.8 - g); g = blur(g * 200, 5) / 200
out += (rim * rough * g)[..., None] * np.array([205, 222, 212])
out += (hand * on * .3)[..., None] * base
out[~on] = 0
Image.fromarray(np.dstack([np.clip(out, 0, 255), A]).astype("uint8")).save(D + "shade.webp", quality=92, method=6)
