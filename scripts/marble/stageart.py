# 컷신 · 관광지 배경(캡컷 16:9) → 1600x810 WebP. 휴대폰 가로 화면에 맞춰 위쪽 하늘을 조금 잘라 냄
#   python scripts/marble/stageart.py hot|oly|lead|sight <원본.png>  →  assets/marble/board/stage-{이름}.webp
import os, sys
from PIL import Image

k, path = sys.argv[1:3]; im = Image.open(path).convert('RGB'); W, H = im.size; im = im.crop((0, round(H * .1), W, H)); s = (1600, 810)
f = os.path.join(os.path.dirname(os.path.abspath(__file__)), f'../../assets/marble/board/stage-{k}.webp'); im.resize(s, Image.LANCZOS).save(f, quality=80, method=6); print(k, s, os.path.getsize(f) // 1024, 'KB')
