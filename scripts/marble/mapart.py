"""맵 고르기의 맵 그림 굽기: 캡컷 원본(2496x1664) -> assets/marble/board/map-{맵}.webp (1280x901)
   python3 scripts/marble/mapart.py 원본폴더   (세계여행.png · 용원.png)
   섬이 위쪽 3/4 에 오도록 자르고, 모자란 아래 물은 뒤집어 흐리게 이음(그 자리는 이름과 설명의 짙은 바탕이 덮음)"""
import sys
from PIL import Image, ImageEnhance, ImageFilter, ImageOps

SRC = sys.argv[1]
K = 2496 / 800  # 아래 숫자는 가로 800 으로 줄여 잰 것
# 맵: (파일, 왼쪽, 위, 너비, 채도, 대비, 빨강 곱하기: 용원 물빛을 세계 여행의 옥색에 맞춤)
JOBS = {"world": ("세계여행.png", 50, 18, 726, 1.08, 1.0, 1), "yongwon": ("용원.png", 0, 44, 800, 1.3, 1.06, .93)}
W, H = 1280, 901
for name, (f, x, y, w, sat, con, red) in JOBS.items():
    im = Image.open(f"{SRC}/{f}").convert("RGB")
    need = int((y + w * H / W) * K) + 1 - im.height
    if need > 0:  # 아래 물 잇기
        flip = ImageOps.flip(im.crop((0, im.height - need, im.width, im.height))).filter(ImageFilter.GaussianBlur(14))
        big = Image.new("RGB", (im.width, im.height + need)); big.paste(im, (0, 0)); big.paste(flip, (0, im.height)); im = big
    im = im.crop((int(x * K), int(y * K), int((x + w) * K), int((y + w * H / W) * K))).resize((W, H), Image.LANCZOS)
    im = ImageEnhance.Contrast(ImageEnhance.Color(im).enhance(sat)).enhance(con)
    r, g, b = im.split(); im = Image.merge("RGB", (r.point(lambda v: v * red), g, b))
    im.save(f"assets/marble/board/map-{name}.webp", quality=84, method=6)
