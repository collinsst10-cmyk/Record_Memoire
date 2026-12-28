# 모서리 건물(캡컷 corners-v1.png, 파란 바탕 2x2 의 위 두 칸 = 공항 · 리조트) → corners/{airport,resort}/mini.webp · board/corner-airport.webp. 간판은 이미 구운 board/sign-*.webp 를 그대로 얹음(cornersign.py 를 다시 돌리지 않아도 됨)
#   python scripts/marble/cornerart.py <corners-v1.png>
import os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/marble'); a = np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(float); S = a.shape[0] // 2; a[:150, :175] = a[10, -10]
def cut(k):
    p = a[:S, k * S:(k + 1) * S].copy(); blue = p[..., 2] - p[..., :2].max(2); al = np.clip(1 - (blue - 95) / 110, 0, 1); lab, _ = nd.label(al > .25); s = np.bincount(lab.ravel()); s[0] = 0; al *= nd.binary_dilation(lab == s.argmax(), iterations=2)
    n = nd.distance_transform_edt(al < .98, return_distances=False, return_indices=True); rgb = p[n[0], n[1]]; e = nd.binary_dilation(al < .5, iterations=5); rgb[..., 2] -= np.where(e, np.maximum(0, rgb[..., 2] - rgb[..., :2].max(2) * 1.08), 0)
    return Image.fromarray(np.dstack([rgb, al * 255]).round().astype('uint8'), 'RGBA')
def fit(im, old):  # 받침의 너비 · 앞 꼭짓점을 예전 그림에 맞춤
    f = lambda m: (lambda b: (b[0], b[2], b[3]))(m.getchannel('A').point(lambda v: 255 * (v > 128)).getbbox()); l, r, b = f(im); L, Q, B = f(old); z = (Q - L) / (r - l); im = im.convert('RGBa').resize((round(im.width * z), round(im.height * z)), Image.LANCZOS).convert('RGBA'); o = Image.new('RGBA', (640, 640)); o.paste(im, (round(L - l * z), round(B - b * z))); return o
def save(im, f): im.save(f'{R}/{f}', 'WEBP', quality=91, method=6); print(f, os.path.getsize(f'{R}/{f}') // 1024, 'KB')
sign = lambda k, d=(0, 0): (lambda o, s: (o.paste(s, d), o)[1])(Image.new('RGBA', (640, 640)), Image.open(f'{R}/board/sign-{k}.webp').convert('RGBA'))
air = fit(cut(0), Image.open(f'{R}/board/corner-airport.webp').convert('RGBA')); save(air, 'board/corner-airport.webp'); m = air.copy(); m.alpha_composite(sign('airport', (34, 52))); save(m, 'corners/airport/mini.webp')  # 판에서는 간판을 (-34, -52) 위로 올려 씀
res = fit(cut(1), Image.open(f'{R}/corners/resort/mini.webp').convert('RGBA')); res.alpha_composite(sign('resort')); save(res, 'corners/resort/mini.webp')
