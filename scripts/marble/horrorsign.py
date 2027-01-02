"""공포맵 모서리: shopart.py 가 맞춘 입체 미니어처(corners/hz-*/mini.webp, 간판 없는 것)나 horrorart.py 그림에 세계 여행 · 용원과 같은 이름 간판을 세워 640 으로. 사용: python3 horrorsign.py <그림 폴더> <noto-sans-kr 폴더>"""
import sys, os, re
from PIL import Image, ImageDraw
here = os.path.dirname(os.path.abspath(__file__)); IN = sys.argv[1]; ROOT = os.path.join(here, '../../assets/marble/')
SET = {'hz-start': dict(sign=['자정', 540, 505]), 'hz-backrooms': dict(sign=['백룸', 134, 290]), 'hz-tales': dict(sign=['심야괴담회', 496, 312]), 'hz-doll': dict(sign=['저주 인형', 400, 226])}
src = open(here + '/cornerart.py').read(); g = {'SET': SET, 'FONT': sys.argv[2]}; exec('import os, re, base64, json, subprocess, tempfile\nfrom PIL import Image\n' + src[src.index('def signs()'):src.index('def homo')], g); S4 = g['signs']()
for id, o in SET.items():
    art = Image.open(f'{IN}/{id}.png').convert('RGBA').resize((2560, 2560), Image.LANCZOS); t, x, y = o['sign']; s = S4[id]; s = s.resize((round(s.width * 1.6), round(s.height * 1.6)), Image.LANCZOS); W, H = s.size
    c = Image.new('RGBA', art.size); d = ImageDraw.Draw(c)
    for dx in (-.28, .28): X = (x + dx * W / 4) * 4; b = (y + 10 if y > 480 else 342 + abs(X / 4 - 320) * .5) * 4; d.rectangle([X - 10, y * 4 - 16, X + 10, b], fill=(122, 86, 36, 255)); d.rectangle([X - 10, y * 4 - 16, X - 2, b], fill=(214, 172, 96, 255))
    c.alpha_composite(art); c.alpha_composite(s, (round(x * 4 - W / 2), round(y * 4 - H))); os.makedirs(f'{ROOT}corners/{id}', exist_ok=True); c = c.resize((640, 640), Image.LANCZOS); c.save(f'{ROOT}corners/{id}/mini.webp', quality=90, method=6); print(id, c.getbbox())
# 간판의 남색 · 금테 → 먹색 · 쇠(다른 맵의 색이 남지 않게)
import numpy as np
for n in ('start', 'backrooms', 'tales', 'doll'):
    f = os.path.join(here, f'../../assets/marble/corners/hz-{n}/mini.webp'); a = np.asarray(Image.open(f).convert('RGBA')).astype(float); r, g, b = a[..., 0], a[..., 1], a[..., 2]; l = a[..., :3] @ np.array([.3, .59, .11]); o = a.copy()
    m = (b > r + 18) & (b > g + 10); o[m, :3] = l[m][:, None] * np.array([.72, .9, .92]); y = (r > b + 30) & (r > 140) & (g > 105) & (r - g < 75)
    if n != 'backrooms': o[y, :3] = l[y][:, None] * np.array([.95, 1, .9])
    Image.fromarray(o.clip(0, 255).astype('uint8'), 'RGBA').save(f, quality=92, method=6)
