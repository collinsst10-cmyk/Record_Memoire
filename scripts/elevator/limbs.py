"""심야 승강기 — 옆문에서 뻗은 팔(캐릭터팀 10)의 조각을 한 장으로 묶음
  python3 scripts/elevator/limbs.py <조각 폴더>   →  assets/elevator/img/hang/limbs.webp + js/limbs.js 의 PIC 에 넣을 표(화면에 찍음)
  조각은 프로젝트 폴더 elevator/people/src/limbs.py 가 만듦(그림 239 · 244-2). 손가락이 들린 정도 0 · 2 · 4 · 6 만 씀"""
import sys, json, os
from PIL import Image
d = sys.argv[1]; pos = json.load(open(d + '/자리.json'))['자리']; W = 512; x = y = h = 0; out = Image.new('RGBA', (W, 900)); T = {}
for k in ('arm-1', 'arm-2', 'arm-3', 'arm-4', 'arm-hand'):
    for f in (0, 2, 4, 6):
        i = Image.open(f'{d}/{k}-{f}.webp').convert('RGBA')
        if x + i.width > W: x, y, h = 0, y + h, 0
        out.paste(i, (x, y)); T.setdefault(k.split('-')[1], []).append([x, y, i.width, i.height, *pos[f'{k}-{f}']]); x += i.width; h = max(h, i.height)
out.crop((0, 0, W, y + h)).save(os.path.join(os.path.dirname(__file__), '../../assets/elevator/img/hang/limbs.webp'), lossless=True, method=6)
print(json.dumps(T).replace(' ', ''))
