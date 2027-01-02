"""공포맵 건물 세 단계(캡컷, 640 투명 · 지붕이 밝은 회색) → 지붕을 주인 색 넷으로 칠해 buildings/hz-{단계}-{자리}.webp. 사용: python3 horrorhouse.py <hz-1~3.png 폴더>"""
import sys, os
import numpy as np
from PIL import Image
from scipy import ndimage as nd
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/marble/buildings/'); HUE = [(64, 132, 232), (226, 62, 58), (44, 176, 104), (242, 184, 44)]  # 파랑 · 빨강 · 초록 · 노랑
for n in '123':
    im = Image.open(f'{sys.argv[1]}/hz-{n}.png').convert('RGBA'); a = np.asarray(im).astype(float); r = a[..., :3]; l = r @ np.array([.3, .59, .11])
    g = (np.ptp(r, 2) < 26) & (r[..., 2] >= r[..., 0] - 8) & (l > (118 if n != '3' else 108)) & (a[..., 3] > 30); lab, k = nd.label(nd.binary_opening(g, iterations=2)); s = np.bincount(lab.ravel()); s[0] = 0
    m = np.isin(lab, [i for i in range(1, k + 1) if s[i] > s.max() * .05]); m = nd.binary_closing(m, iterations=3) & (a[..., 3] > 30) & (np.ptp(r, 2) < 40); w = nd.gaussian_filter(nd.binary_dilation(m, iterations=1).astype(float), .8)[..., None]; top = np.percentile(l[m], 92)
    print(n, im.size, im.getbbox(), int(m.sum()), round(top))
    for i, c in enumerate(HUE):
        o = a.copy(); t = (l / top)[..., None]; col = np.array(c) * np.minimum(t, 1) + 255 * np.clip(t - 1, 0, 1) * .5; o[..., :3] = r * (1 - w) + col * w; Image.fromarray(o.clip(0, 255).round().astype('uint8'), 'RGBA').save(f'{OUT}hz-{n}-{i}.webp', quality=88, method=6)
