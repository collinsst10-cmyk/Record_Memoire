"""마카오 홀짝의 사용자 그림(힉스필드) → 게임용. 원본: 프로젝트 파일 crew-marble/assets/originals/macau-*.png
버튼: 한 장에 나란히 있는 홀 · 짝을 잘라 board/macau-buttons.webp 두 칸(512x398, 왼쪽 홀 · 오른쪽 짝)
실행: python scripts/marble/macauart.py <원본 폴더>
"""
import os, sys
from PIL import Image

SRC, OUT = sys.argv[1], os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/marble/board')


def buttons():
    im = Image.open(os.path.join(SRC, 'macau-buttons-v1.png')).convert('RGBA'); w, h = 512, 398; out = Image.new('RGBA', (w * 2, h))
    for i in range(2):
        half = im.crop((im.width // 2 * i, 0, im.width // 2 * (i + 1), im.height)); box = half.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox()
        out.paste(half.crop(box).resize((w, h), Image.LANCZOS), (w * i, 0))
    out.save(os.path.join(OUT, 'macau-buttons.webp'), quality=90, alpha_quality=95, method=6)


buttons()
