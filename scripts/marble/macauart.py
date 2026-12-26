"""마카오 홀짝의 사용자 그림(힉스필드) → 게임용. 원본: 프로젝트 파일 crew-marble/assets/originals/macau-*.png
버튼: 한 장에 나란히 있는 홀 · 짝을 잘라 board/macau-buttons.webp 두 칸(512x398, 왼쪽 홀 · 오른쪽 짝)
글자: 세 줄로 놓인 2배! · 4배! · 8배! 를 잘라 board/macau-words.webp 세 칸(720x360, 위에서부터)
잭팟!: 세 줄 그림의 맨 아랫줄을 board/macau-jackpot.webp 한 칸(640x336)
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



def words():
    im = Image.open(os.path.join(SRC, 'macau-words-v1.png')).convert('RGBA'); w, h = 720, 360; out = Image.new('RGBA', (w, h * 3)); a = im.getchannel('A').point(lambda v: 255 if v > 24 else 0)
    rows = [a.crop((0, y, im.width, y + 1)).getbbox() is not None for y in range(im.height)]; cuts = [y for y in range(1, im.height) if rows[y] != rows[y - 1]]   # 줄마다 시작 · 끝
    for i in range(3):
        top, end = cuts[i * 2], cuts[i * 2 + 1]; box = a.crop((0, top, im.width, end)).getbbox(); one = im.crop((box[0], top, box[2], end)); k = min((w - 8) / one.width, (h - 8) / one.height); one = one.resize((round(one.width * k), round(one.height * k)), Image.LANCZOS)
        out.paste(one, ((w - one.width) // 2, h * i + (h - one.height) // 2))
    out.save(os.path.join(OUT, 'macau-words.webp'), quality=90, alpha_quality=95, method=6)


def jackpot():
    im = Image.open(os.path.join(SRC, 'word-double-shield-jackpot-v1.png')).convert('RGBA'); w, h = 640, 336; a = im.getchannel('A').point(lambda v: 255 if v > 24 else 0)
    y = im.height
    while a.crop((0, y - 1, im.width, y)).getbbox() is None: y -= 1
    end = y
    while a.crop((0, y - 1, im.width, y)).getbbox() is not None: y -= 1
    box = a.crop((0, y, im.width, end)).getbbox(); one = im.crop((box[0], y, box[2], end)); k = min((w - 8) / one.width, (h - 8) / one.height); one = one.resize((round(one.width * k), round(one.height * k)), Image.LANCZOS)
    out = Image.new('RGBA', (w, h)); out.paste(one, ((w - one.width) // 2, (h - one.height) // 2)); out.save(os.path.join(OUT, 'macau-jackpot.webp'), quality=90, alpha_quality=95, method=6)


buttons(); words(); jackpot()
