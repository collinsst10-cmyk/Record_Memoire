"""사용자가 만든 큰 글자 그림(투명 배경) → words/{이름}.webp: 빈 둘레를 잘라 너비 900 으로. 한 장에 여러 낱말이면 뒤에 자를 칸을 적음.
실행: python scripts/marble/wordfile.py 원본.png levelup [왼쪽 위 오른쪽 아래]   (pip install pillow)
  word-landmark-payday-v1.png: landmark 180 260 1499 740 · build 1499 260 2320 740 · payday 680 950 1810 1440
"""
import os, sys
from PIL import Image

src, name = sys.argv[1:3]
im = Image.open(src).convert('RGBA')
if len(sys.argv) > 3: im = im.crop(tuple(map(int, sys.argv[3:7])))
im = im.crop(im.getchannel('A').point(lambda v: 255 * (v > 90)).getbbox())   # 귀퉁이의 옅은 얼룩은 빼고
im = im.resize((900, round(im.height * 900 / im.width)), Image.LANCZOS)
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/marble/words', name + '.webp')
im.save(out, quality=88, method=6); print(im.size)
