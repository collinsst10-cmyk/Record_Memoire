"""CREW MARBLE — 사용자가 만든 원화 뭉치 그림을 게임용으로 굽기(누운 뭉치 두 방향)
쓰는 법: python3 scripts/marble/cashart.py won-stack-v1.png
결과: effects/cash-stack.webp (400x200, 왼쪽 칸 = 원본 방향 · 오른쪽 칸 = 좌우로 뒤집은 방향). cash.py 의 같은 파일을 대신함
"""
import os, sys
from PIL import Image, ImageChops, ImageDraw
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/marble/effects')
C, WIDE = 200, 186   # 한 칸 크기 · 그 안의 뭉치 너비(scene.js 의 WAD 와 맞음)
im = Image.open(sys.argv[1]).convert('RGBA'); im = im.crop(im.getchannel('A').point(lambda v: 255 * (v > 20)).getbbox()); w, h = im.size
def cell(a):
    k = WIDE / w; s = a.convert('RGBa').resize((WIDE, round(h * k)), Image.LANCZOS).convert('RGBA'); o = Image.new('RGBA', (C, C)); o.paste(s, ((C - s.width) // 2, (C - s.height) // 2)); return o
def tone(a, box, f):   # 옆면 밝기: 뒤집은 그림도 빛이 왼쪽 위에서 오게
    m = Image.new('L', a.size); ImageDraw.Draw(m).polygon([(x * w, y * h) for x, y in box], fill=255); r, g, b, al = a.split(); lit = Image.merge('RGB', [c.point(lambda v: min(255, int(v * f))) for c in (r, g, b)]); rgb = Image.composite(lit, a.convert('RGB'), m); rgb.putalpha(al); return rgb
L, F, R = (.0, .525), (.33, .745), (1, .25)   # 윗면의 왼쪽 · 앞 · 오른쪽 꼭짓점(뭉치 상자 안의 비율)
flip = tone(tone(im, [L, F, (F[0], 1), (0, 1)], .84), [F, R, (1, 1), (F[0], 1)], 1.14).transpose(Image.FLIP_LEFT_RIGHT)
o = Image.new('RGBA', (C * 2, C)); o.paste(cell(im), (0, 0)); o.paste(cell(flip), (C, 0)); o.save(OUT + '/cash-stack.webp', quality=92, method=6)
