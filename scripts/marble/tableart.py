"""CREW MARBLE — 사용자가 만든 테이블 배경을 게임용으로 굽기
쓰는 법: python3 scripts/marble/tableart.py table-walnut-v1.png   (원본은 프로젝트 파일 crew-marble/assets/originals)
결과: board/table-navy.webp (2560x1440). 갈색 실사 나무가 게임판과 따로 놀아(사용자 2026-12-29 「배경이 지금 게임판이랑 안어울리는데」) 게임판의 네이비 · 금색으로 물들임. 쓰는 그림은 css/table.css 의 --table 한 줄
"""
import os, sys
import numpy as np
from PIL import Image
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/marble/board')
TONE = [(0, (4, 10, 26)), (.25, (14, 34, 72)), (.5, (34, 70, 124)), (.8, (196, 160, 92)), (1, (255, 236, 190))]  # 밝기 → 색: 결은 네이비, 밝은 상감선만 금색
a = np.asarray(Image.open(sys.argv[1]).convert('RGB').resize((2560, 1440), Image.LANCZOS)).astype(float) / 255
l = a @ [.3, .59, .11]; m = np.median(l); l = np.clip(m + (l - m) * .8, 0, 1)
o = np.stack([np.interp(l, [t[0] for t in TONE], [t[1][c] for t in TONE]) for c in range(3)], -1)
Image.fromarray(o.round().astype('uint8')).save(f'{OUT}/table-navy.webp', quality=74, method=6)
