"""힉스필드로 만든 건물 단계 그림 → 주인 색 네 벌. 사용: python buildart.py <원본 폴더> [이름 ...]
원본 {이름}-v1.png 의 자홍색 부분(깃발 · 지붕 · 띠)만 자리 색으로 바꾸고, 받침 자리를 도시 미니어처와 같게(너비 448, 가운데 320·440) 맞춤
에어비앤비는 지붕에 airbnb-mark.png 를 얹음. 마크 없이 구우려면 --no-mark"""
import sys, os
import numpy as np, cv2
from PIL import Image
args = [x for x in sys.argv[1:] if x != '--no-mark']; MARK = '--no-mark' not in sys.argv; src = args[0]; names = args[1:] or ['land', 'airbnb', 'boutique-hotel', 'grand-hotel']
dst = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/marble/buildings'); SEATS = ['#3d7fd6', '#e2574c', '#35a56f', '#e79a1f']  # assets.js 의 SEATS 와 같게
ROOF = np.float32([[837, 525], [1288, 325], [1539, 730], [1065, 955]])  # 에어비앤비 지붕 오른쪽 면(용마루 왼쪽 · 오른쪽 · 처마 오른쪽 · 왼쪽)
for n in names:
    p = np.array(Image.open(f'{src}/{n}-v1.png').convert('RGBA')).astype(np.float32); c, a = p[..., :3], p[..., 3]; a[a < 24] = 0
    _, lab, st, _ = cv2.connectedComponentsWithStats((a > 0).astype(np.uint8)); a[lab != 1 + st[1:, cv2.CC_STAT_AREA].argmax()] = 0
    m = a > 128; xs = np.where(m.sum(0) > 12)[0]; bot = np.where(m.sum(1) > 12)[0].max(); w = xs[-1] - xs[0]; ox, oy = (xs[0] + xs[-1]) / 2, bot - w * .2962; s = 448 / w
    r, g, b = c[..., 0], c[..., 1], c[..., 2]; k = np.clip((b - g - 6) / 18, 0, 1) * np.clip((r - b - 5) / 25, 0, 1) * (a > 0)
    near = np.clip(cv2.GaussianBlur(cv2.dilate((k > .6).astype(np.float32), np.ones((25, 25))), (0, 0), 6), 0, 1); k = np.maximum(k, near * np.clip((b - g + 14) / 10, 0, 1) * np.clip((r - g - 30) / 40, 0, 1) * (a > 0))   # 지붕 밑면 · 굴뚝에 비친 붉은 기
    lum = c @ np.float32([.35, .4, .25]); base = np.median(lum[k > .95]); sh = (lum / base)[..., None]
    for i, h in enumerate(SEATS):
        col = np.float32([int(h[j:j + 2], 16) for j in (1, 3, 5)]); new = np.where(sh < 1, col * sh, col + (255 - col) * np.clip((sh - 1) * .8, 0, 1)); o = c * (1 - k[..., None]) + new * k[..., None]
        if n == 'airbnb' and MARK:
            q = np.array(Image.open(f'{src}/airbnb-mark.png').convert('RGBA'))[..., 3]; z = q.shape[0]; H, V = .325, .43; at = lambda u, v: (ROOF[0] + (ROOF[1] - ROOF[0]) * u) * (1 - v) + (ROOF[3] + (ROOF[2] - ROOF[3]) * u) * v
            M = cv2.getPerspectiveTransform(np.float32([[0, 0], [z, 0], [z, z], [0, z]]), np.float32([at(.5 - H, .5 - V), at(.5 + H, .5 - V), at(.5 + H, .5 + V), at(.5 - H, .5 + V)])); t = cv2.warpPerspective(q, M, (p.shape[1], p.shape[0]), flags=cv2.INTER_AREA).astype(np.float32) / 255
            d = cv2.GaussianBlur(np.roll(t, (10, 5), (0, 1)), (0, 0), 6) * .3 * k; o = o * (1 - d[..., None]) + col * .35 * d[..., None]; o = o * (1 - t[..., None]) + np.float32([255, 253, 248]) * t[..., None]
        im = Image.fromarray(np.dstack([np.clip(o, 0, 255), a]).round().astype(np.uint8), 'RGBA').convert('RGBa').resize((round(p.shape[1] * s), round(p.shape[0] * s)), Image.LANCZOS).convert('RGBA')
        out = Image.new('RGBA', (640, 640)); out.paste(im, (round(320 - ox * s), round(440 - oy * s))); out.save(f'{dst}/{n}-{i}.webp', quality=90, method=6)
    print(n, '받침 너비', w, out.getbbox())
