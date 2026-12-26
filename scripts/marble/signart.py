# 모서리 간판 글자를 휴대폰에서도 읽히게: 원본 그림의 흰 글자만 골라 키우고, 뒤에 짙은 판 색을 둘러 하늘 · 구름과 떼어 놓음
# 쓰는 법: python signart.py 원본.png 나갈.png x0,y0,x1,y1(글자 영역 · 2048 기준) 색(#rrggbb) 배율 아래로(px) [밝기,색기]
import sys
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

src, out, box, col, k, dy = sys.argv[1:7]
x0, y0, x1, y1 = map(int, box.split(",")); k = float(k); dy = int(dy)
low, sat = map(int, sys.argv[7].split(",")) if len(sys.argv) > 7 else (214, 20)  # 흰 글자로 볼 밝기 · 색기(리조트처럼 누런 흰색은 205,34)
im = Image.open(src).convert("RGBA")
cut = np.asarray(im.crop((x0, y0, x1, y1))).astype(np.int16)
rgb, a = cut[..., :3], cut[..., 3]
white = (rgb.min(-1) > low) & (rgb.max(-1) - rgb.min(-1) < sat) & (a > 200)
lab, n = ndimage.label(ndimage.binary_closing(white, iterations=2))
size = np.bincount(lab.ravel()); size[0] = 0
white = np.isin(lab, np.where(size > 900)[0]) & (lab > 0)          # 잔 반짝임은 버리고 획만
face = Image.fromarray((ndimage.binary_fill_holes(white) & white).astype(np.uint8) * 255)
ys, xs = np.where(white); l, t, r, b = xs.min(), ys.min(), xs.max() + 1, ys.max() + 1
face = face.crop((l, t, r, b)); W, H = round((r - l) * k), round((b - t) * k)
P = 40; mask = Image.new("L", (W + 2 * P, H + 2 * P)); mask.paste(face.resize((W, H), Image.LANCZOS), (P, P))
c = tuple(int(col[i:i + 2], 16) for i in (1, 3, 5))
grow = lambda n: Image.fromarray((ndimage.distance_transform_edt(np.asarray(mask) < 128) <= n).astype(np.uint8) * 255).filter(ImageFilter.GaussianBlur(1.2))
sign = Image.new("RGBA", mask.size)
for m, f in ((grow(30), c), (grow(9), (232, 190, 96)), (mask, (255, 253, 246))): sign.paste(Image.new("RGBA", mask.size, f + (255,)), (0, 0), m)
old = np.asarray(im).copy(); gone = ndimage.binary_dilation(white, iterations=16); old[y0:y1, x0:x1, 3][gone] = 0; im = Image.fromarray(old)  # 원래 글자는 지우고 그 자리에
cx, base = x0 + (l + r) / 2, y0 + b + dy
im.alpha_composite(sign, (round(cx - W / 2) - P, max(0, round(base - H) - P)))
im.save(out)
