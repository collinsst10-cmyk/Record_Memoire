"""구운 PNG → assets/marble/ 의 WebP. 최종 그림이 들어온 이름(assets.js READY)은 덮어쓰지 않게 이름을 골라 실행. 사용: python webp.py <bake.py 결과 폴더> [이름…]"""
import sys, os
from PIL import Image
src = sys.argv[1]; dst = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/marble')
only = sys.argv[2:]
for f in sorted(os.listdir(src)):
    n = f[:-4]
    if not f.endswith('.png') or (only and n not in only): continue
    folder, _, rest = n.partition('-')
    if n == 'board': out = 'board/board'
    elif folder in ('cities', 'attractions', 'corners', 'specials'): i, _, k = rest.rpartition('-'); out = f'{folder}/{i}/{k}'
    elif folder == 'buildings': st, _, r = rest.partition('-'); out = f'buildings/{st}/{r}'
    else: out = f'{folder}/{rest}'
    p = f'{dst}/{out}.webp'; os.makedirs(os.path.dirname(p), exist_ok=True)
    Image.open(f'{src}/{f}').save(p, quality=90 if n == 'board' else 88, alpha_quality=92, method=6)
