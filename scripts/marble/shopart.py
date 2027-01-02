# 용원 미니어처 한 장(캡컷, 밝은 회색 단색 바탕 2048) → 투명 배경 · 받침 크기와 자리를 맞춘 640 WebP
#   python3 scripts/marble/shopart.py <원본 폴더> mcdonalds kfc fish-market:v2 ...   (아이디:판, 판을 빼면 v1. :v1:s 는 받침 아래 흰 그림자와 난간 사이 흰 틈까지 지움 — 공포맵)
import os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/marble'); BASE, CX, CY = 448, 320, 440  # miniart.py 와 같은 받침
DIR = {**{'hz-' + k: 'corners' for k in ('start', 'backrooms', 'tales', 'doll')}, **{'hz-' + k: 'specials' for k in ('freddy', 'live')}, **{'scp-' + k: 'attractions' for k in ('999', '049', '096', '173', '682')}, 'yw-bus': 'specials', 'yw-flea': 'specials', 'yw-claw': 'specials', 'fish-market': 'specials', 'yw-school': 'corners', 'yw-library': 'corners', 'yw-gym': 'corners'}
for arg in sys.argv[2:]:
    name, v, soft = (arg.split(':') + ['v1', ''])[:3] if arg.count(':') else (arg, 'v1', ''); a = np.asarray(Image.open(f'{sys.argv[1]}/{name}-{v}.png').convert('RGB')).astype(float); H, W = a.shape[:2]
    bg = np.median(a[-60:].reshape(-1, 3), 0); d = np.abs(a - bg).max(2); lab, m = nd.label(d < 11); edge = np.unique(np.r_[lab[0], lab[-1], lab[:, 0], lab[:, -1]]); out = np.isin(lab, edge[edge > 0])
    # 바탕으로 둘러싸인 구멍(아치 사이 등): 바탕색과 아주 같고 넓은 곳만
    size = np.bincount(lab.ravel()); holes = [i for i in range(1, m + 1) if size[i] > 700 and i not in edge and np.abs(np.median(a[lab == i], 0) - bg).max() < 4 and a[lab == i].std(0).max() < 3]; out |= np.isin(lab, holes)
    if soft:
        lum = a.mean(2); flat = (np.ptp(a, 2) < 14) & (lum > (100 if soft == "s2" else 150)); fy = np.nonzero((~out).sum(1) > 20)[0].max(); flat[:int(fy - W * .36)] = 0; m1 = nd.uniform_filter(lum, 7); sd = np.sqrt(np.maximum(nd.uniform_filter(lum * lum, 7) - m1 * m1, 0)); flat |= (np.ptp(a, 2) < 12) & (d < 46) & (sd < 2.2); l3, _ = nd.label(nd.binary_opening(flat | out, iterations=3) | out); k = np.unique(l3[out]); out |= np.isin(l3, k[k > 0]) & flat; out = nd.binary_dilation(out, iterations=2)
        l4, _ = nd.label(nd.binary_opening((lum > 212) & (np.ptp(a, 2) < 12) & ~out))  # 어두운 난간으로 둘러싸인 고른 흰 틈만
        for i, b in enumerate(nd.find_objects(l4), 1):
            b = tuple(slice(max(0, t.start - 14), t.stop + 14) for t in b); g = l4[b] == i; ring = nd.binary_dilation(g, iterations=12) & ~nd.binary_dilation(g, iterations=5)
            if 150 < g.sum() < 60000 and lum[b][g].std() < 9 and np.percentile(lum[b][ring & ~out[b]] if (ring & ~out[b]).any() else [255], 70) < 120: out[b] |= nd.binary_dilation(g, iterations=4)
    f = nd.binary_opening(~out, iterations=2); l2, _ = nd.label(f); s = np.bincount(l2.ravel()); s[0] = 0; f = nd.binary_erosion(l2 == s.argmax(), iterations=1)  # 가장 큰 덩어리만(왼쪽 위 표시는 빠짐)
    al = nd.gaussian_filter(f.astype(float), .8); near = nd.distance_transform_edt(~nd.binary_erosion(f, iterations=2), return_distances=False, return_indices=True); rgb = np.where(f[..., None], a, a[near[0], near[1]])
    ys = np.nonzero(f.sum(1) > 6)[0]; bot = ys.max(); low = f[int(bot - W * .25):]; xs = np.nonzero(low.sum(0) > 6)[0]; L, R = xs.min(), xs.max(); w = R - L; z = BASE / w; cy = bot - w * .2962
    q = Image.fromarray(np.dstack([rgb, al * 255]).round().clip(0, 255).astype('uint8'), 'RGBA').convert('RGBa').resize((round(W * z), round(H * z)), Image.LANCZOS).convert('RGBA'); o = Image.new('RGBA', (640, 640)); o.paste(q, (round(CX - (L + R) / 2 * z), round(CY - cy * z)))
    p = f'{OUT}/{DIR.get(name, "cities")}/{name}'; os.makedirs(p, exist_ok=True); o.save(p + '/mini.webp', 'WEBP', quality=90, method=6); print(name, v, 'w', w, 'holes', len(holes), 'box', o.getbbox(), os.path.getsize(p + '/mini.webp') // 1024, 'KB')
