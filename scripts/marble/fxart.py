# 효과 그림(캡컷으로 만든 3x3 · 4x4 시트)을 게임용 한 장으로 구움: 칸마다 가운데를 맞추고 바탕을 지움
#   python scripts/marble/fxart.py light|sight|dust|bits <원본.png>  →  assets/marble/effects/fx-{이름}.webp
# light · sight = 검은 바탕의 빛(가장 밝은 채널을 투명도로), dust · bits = 단색 바탕(파랑 · 자홍)에서 오려 냄. 칸 순서는 js/fxart.js 의 표와 같음
import os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/marble/effects')
KIND = {'light': (3, 320, 'glow'), 'sight': (3, 320, 'glow'), 'dust': (3, 256, 'key'), 'bits': (4, 128, 'key')}  # 한 줄의 칸 수, 칸 크기, 지우는 법


def glow(a):
    """검은 바탕의 빛 → 색 + 투명도. 바탕의 옅은 얼룩은 0 으로 자름"""
    f = a.astype(float); al = f.max(2); lo = 14.; al = np.clip((al - lo) / (255 - lo), 0, 1); rgb = np.where(al[..., None] > 0, np.clip((f - lo * f / np.maximum(f.max(2, keepdims=True), 1)) / np.maximum(al[..., None], .02), 0, 255), 0)
    return np.dstack([rgb, al * 255]).round().astype('uint8')


def key(a):
    """단색 바탕(모서리 색)을 지우고 가장자리에 묻은 바탕색을 덜어 냄"""
    f = a.astype(float); bg = np.median(f[4:40, -60:].reshape(-1, 3), 0); d = np.abs(f - bg).max(2); al = np.clip((d - 40) / 110, 0, 1)
    rgb = np.clip((f - bg * (1 - al[..., None])) / np.maximum(al[..., None], .05), 0, 255)
    solid = nd.binary_erosion(al > .97, iterations=2); near = nd.distance_transform_edt(~solid, return_distances=False, return_indices=True); far = rgb[near[0], near[1]]  # 가장자리는 안쪽 색을 끌어와 바탕색이 비치지 않게
    rgb = np.where(solid[..., None], rgb, far)
    if bg[2] > 200 and bg[0] < 60: rgb[..., 2] = np.minimum(rgb[..., 2], rgb[..., 1] * .96)  # 파란 바탕: 크림색 먼지에 남은 푸른 기
    return np.dstack([rgb, al * 255]).round().astype('uint8')


kind, path = sys.argv[1:3]; n, size, how = KIND[kind]
src = np.asarray(Image.open(path).convert('RGB')).copy(); H, W = src.shape[:2]; mark = src[:int(H * .075), :int(W * .085)]
mark[:] = np.median(src[4:40, -60:].reshape(-1, 3), 0)  # 첫 칸 바깥의 빈 바탕(만든 곳 표시가 있는 자리)은 바탕색으로
sheet = Image.new('RGBA', (size * n, size * n))
rgba = {'glow': glow, 'key': key}[how](src)
if how == 'key':
    lab, m = nd.label(nd.binary_dilation(rgba[..., 3] > 40, iterations=12)); mid = nd.center_of_mass(np.ones(lab.shape), lab, range(1, m + 1)); own = np.zeros(m + 1, int)
    for i, (y, x) in enumerate(mid): own[i + 1] = min(n - 1, int(y * n / H)) * n + min(n - 1, int(x * n / W))  # 조각마다 속한 칸
for c in range(n * n):
    r, k = divmod(c, n); y0, x0, s = round(r * H / n), round(k * W / n), W // n
    if how == 'glow':
        cell = rgba[y0:y0 + s, x0:x0 + s].copy(); yy, xx = np.mgrid[0:cell.shape[0], 0:cell.shape[1]]; edge = np.minimum.reduce([yy, xx, cell.shape[0] - 1 - yy, cell.shape[1] - 1 - xx]) / (s * .06); cell[..., 3] = (cell[..., 3] * np.clip(edge, 0, 1)).astype('uint8'); im = Image.fromarray(cell, 'RGBA').resize((size, size), Image.LANCZOS)
    else:
        a = rgba.copy(); a[..., 3] = np.where((lab > 0) & (own[lab] == c), a[..., 3], 0); ys, xs = np.nonzero(a[..., 3] > 20); y, y2, x, x2 = ys.min(), ys.max(), xs.min(), xs.max(); part = Image.fromarray(a[y:y2 + 1, x:x2 + 1], 'RGBA'); z = min((size - 8) / part.width, (size - 8) / part.height, 1 if kind == 'dust' else 9)
        z = min(z, (size - 8) / (W / n * .8)) if kind == 'dust' else z; part = part.resize((max(1, round(part.width * z)), max(1, round(part.height * z))), Image.LANCZOS); im = Image.new('RGBA', (size, size)); im.alpha_composite(part, ((size - part.width) // 2, (size - part.height) // 2))
    sheet.paste(im, (k * size, r * size))
sheet.save(f'{OUT}/fx-{kind}.webp', quality=86, method=6); print(sheet.size, os.path.getsize(f'{OUT}/fx-{kind}.webp'))
