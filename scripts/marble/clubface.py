#!/usr/bin/env python3
"""용원 동아리 여덟 명의 얼굴 그림(portrait · seat/portrait-*)을 눈 자리와 얼굴 크기가 모두 같게 맞춤(현황판 동그라미 기준, 사용자 2027-01-01 「크기 현황판 원에 맞추라고 해」)
  python scripts/marble/clubface.py {손대기 전 characters/club 폴더}   (charart.py · seatart.py 로 새로 구운 것에 한 번만. 이미 맞춘 그림에 또 쓰지 말 것)
EYES = 손대기 전 그림(640 을 480 으로 본 자리)의 두 눈 가운데 x · y, 두 눈 사이. TO = 맞출 자리와 간격
"""
import os, sys
from PIL import Image
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/marble/characters/club')
EYES = {'architect': (280, 202, 80), 'investor': (260, 239, 70), 'traveler': (158, 256, 78), 'strategist': (266, 216, 86), 'lawyer': (215, 214, 86), 'negotiator': (230, 210, 80), 'gambler': (230, 237, 80), 'fortuneteller': (224, 238, 78)}
TO = (240, 226, 74); NUDGE = {'traveler': (-34, 0)}  # NUDGE: 머리 묶음이 큰 쪽으로 몰리지 않게

def fit(p, q, k):
    im = Image.open(p).convert('RGBA'); u = im.width / 480; x, y, d = EYES[k]; nx, ny = NUDGE.get(k, (0, 0)); s = TO[2] / d
    im = im.convert('RGBa').transform(im.size, Image.AFFINE, (1 / s, 0, (x - (TO[0] + nx) / s) * u, 0, 1 / s, (y - (TO[1] + ny) / s) * u), Image.BICUBIC).convert('RGBA'); im.save(q, quality=88, method=6)

if __name__ == '__main__':
    for k in EYES:
        for f in ['portrait.webp'] + [f'seat/portrait-{i}.webp' for i in range(4)]: fit(f'{sys.argv[1]}/{k}/{f}', f'{OUT}/{k}/{f}', k)
