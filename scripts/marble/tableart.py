"""CREW MARBLE — 사용자가 만든 배경(바닷가 리조트 광장)을 게임용으로 굽기
쓰는 법: python3 scripts/marble/tableart.py table-plaza-v1.png   (원본은 프로젝트 파일 crew-marble/assets/originals, 2720x1530)
결과: board/table-plaza.webp (2560x1440). 쓰는 그림은 css/table.css 의 --table 한 줄
아래쪽 파라솔 · 화단은 게임판 밑에 깔려 잘려 보여서, 같은 그림의 빈 바닥을 줄눈이 맞는 자리에서 가져와 덮음
"""
import os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/marble/board')
im = Image.open(sys.argv[1]).convert('RGB'); K = im.width / 1280; low = np.asarray(im.resize((1280, 720), Image.LANCZOS)).astype(float)
HOLES = [[(352, 560), (398, 542), (445, 560), (510, 575), (548, 650), (535, 684), (450, 676), (380, 640), (350, 600)], [(770, 640), (775, 612), (840, 560), (842, 512), (922, 512), (926, 580), (972, 592), (972, 616), (905, 632), (850, 666), (800, 666)]]
BUSY = [(355, 85, 515, 235), (770, 70, 965, 230), (345, 538, 552, 688), (765, 508, 976, 670)]  # 소품이 있는 곳(가져오지 않음)
def navy(a): return (a[..., 2] > a[..., 0] + 8)  # 남색 상감선 · 물
for hole in HOLES:
    m = Image.new('L', (1280, 720)); ImageDraw.Draw(m).polygon(hole, fill=255); core = np.asarray(m) > 0; wide = np.asarray(m.filter(ImageFilter.MaxFilter(21))) > 0
    ring = wide & ~core & ~navy(low); yy, xx = np.where(ring); cy, cx = np.where(wide); best = None
    for dy in range(-420, 60):
        for dx in range(-420, 421):
            y0, y1, x0, x1 = cy.min() + dy, cy.max() + dy, cx.min() + dx, cx.max() + dx
            if y0 < 75 or y1 > 715 or x0 < 3 or x1 > 1276 or any(x0 < b[2] and x1 > b[0] and y0 < b[3] and y1 > b[1] for b in BUSY): continue
            s = slice(None, None, 7); e = np.abs(low[yy[s] + dy, xx[s] + dx] - low[yy[s], xx[s]]).mean()
            if best is None or e < best[0]: best = (e, dx, dy)
    if best is None: raise SystemExit('가져올 빈 바닥이 없음')
    e, dx, dy = best; print('줄눈 차이', round(e, 2), dx, dy); a = np.asarray(im).astype(float); fine = None
    M = m.resize(im.size, Image.LANCZOS).filter(ImageFilter.MaxFilter(9)); R = np.asarray(M.filter(ImageFilter.MaxFilter(31)).point(lambda v: 255 if v > 40 else 0)).astype(int) - np.asarray(M.point(lambda v: 255 if v > 0 else 0)).astype(int) > 0; ry, rx = [v[::23] for v in np.where(R & ~navy(a))]
    for fy in range(round(dy * K) - 4, round(dy * K) + 5):
        for fx in range(round(dx * K) - 4, round(dx * K) + 5):
            v = np.abs(a[np.clip(ry + fy, 0, im.height - 1), np.clip(rx + fx, 0, im.width - 1)] - a[ry, rx]).mean()
            if fine is None or v < fine[0]: fine = (v, fx, fy)
    src = Image.fromarray(np.roll(a, (-fine[2], -fine[1]), (0, 1)).astype('uint8')); im.paste(src, (0, 0), M.filter(ImageFilter.GaussianBlur(5)))
im.resize((2560, 1440), Image.LANCZOS).save(f'{OUT}/table-plaza.webp', quality=78, method=6)
