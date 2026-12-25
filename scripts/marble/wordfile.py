"""사용자가 만든 큰 글자 그림(투명 배경) → words/{이름}.webp: 빈 둘레를 잘라 너비 900 으로.
실행: python scripts/marble/wordfile.py 원본.png levelup   (pip install pillow)
"""
import os, sys
from PIL import Image

src, name = sys.argv[1:3]
im = Image.open(src).convert('RGBA')
im = im.crop(im.getchannel('A').point(lambda v: 255 * (v > 90)).getbbox())   # 귀퉁이의 옅은 얼룩은 빼고
im = im.resize((900, round(im.height * 900 / im.width)), Image.LANCZOS)
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/marble/words', name + '.webp')
im.save(out, quality=88, method=6); print(im.size)
