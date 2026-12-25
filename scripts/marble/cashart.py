"""CREW MARBLE — 사용자가 만든 원화 뭉치 그림을 게임용으로 굽기
쓰는 법: python3 scripts/marble/cashart.py won-stack-v1.png won-fly-v1.png
결과: effects/cash-stack.webp (400x200, 왼쪽 칸 = 원본 방향 · 오른쪽 칸 = 좌우로 뒤집은 방향). cash.py 의 같은 파일을 대신함
      effects/cash.webp (2560x160, 한 줄 16칸 = 반 바퀴 8칸을 두 번). 원본의 8번 자세는 비스듬해서 쓰지 않고, 고르게 돌도록 중간 두 칸은 앞뒤 자세를 눌러 만듦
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

fly = Image.open(sys.argv[2]).convert('RGBA'); W, H = fly.size
def pose(n):   # 1~8번 자세만 잘라 냄
    c, r = (n - 1) % 4, (n - 1) // 4; a = fly.crop((c * W // 4, r * H // 2, (c + 1) * W // 4, (r + 1) * H // 2)); return a.crop(a.getchannel('A').point(lambda v: 255 * (v > 20)).getbbox())
def squash(a, cut, up, down):   # cut 줄 위아래를 따로 늘이고 줄임(윗면 · 옆면의 비율 = 기운 정도)
    o = Image.new('RGBA', (a.width, up + down)); k = round(a.height * cut); o.paste(a.crop((0, 0, a.width, k)).resize((a.width, up), Image.LANCZOS), (0, 0)); o.paste(a.crop((0, k, a.width, a.height)).resize((a.width, down), Image.LANCZOS), (0, up)); return o
turn = [pose(1), pose(2), pose(3), squash(pose(3), .69, 112, 116), pose(4), squash(pose(5), .32, 116, 112), pose(5), pose(7)]
N, WIDE = 160, 146; o = Image.new('RGBA', (N * 16, N))
for i in range(16):
    a = turn[i % 8]; k = WIDE / 580; b = a.convert('RGBa').resize((round(a.width * k), round(a.height * k)), Image.LANCZOS).convert('RGBA'); o.paste(b, (i * N + (N - b.width) // 2, (N - b.height) // 2))
o.save(OUT + '/cash.webp', quality=90, method=6)
