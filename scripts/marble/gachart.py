# 용원 캡슐 뽑기방 그림(힉스필드 Nano Banana 3, 3061 × 1312) → assets/marble/town/gacha-room.webp · gacha-knob.webp, 타마요 캡슐이 열리는 그림(2048, 투명) → items/cure.webp
#   python3 scripts/marble/gachart.py <뽑기방.png> <타마요.png>      원본: 프로젝트 폴더 crew-marble/assets/yongwon/originals/gacha-room-v2.png · gacha/originals/cure.png
import os, sys
import numpy as np
from PIL import Image, ImageDraw
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/marble'); Q = Image.LANCZOS
room = Image.open(sys.argv[1]).convert('RGB'); room.resize((2400, 1029), Q).save(OUT + '/town/gacha-room.webp', 'WEBP', quality=86, method=6)
X, Y, R = 1402.4, 909.5, 84.6  # 손잡이 가운데와 반지름(원본 픽셀, 검은 테두리까지). 이 원만 돌아감
n = 320; k = room.transform((n, n), Image.AFFINE, (2 * R / n, 0, X - R, 0, 2 * R / n, Y - R), Image.BICUBIC).convert('RGBA'); m = Image.new('L', (n * 2, n * 2)); ImageDraw.Draw(m).ellipse((3, 3, n * 2 - 4, n * 2 - 4), fill=255); k.putalpha(m.resize((n, n), Q)); k.save(OUT + '/town/gacha-knob.webp', 'WEBP', quality=90, method=6)
c = Image.open(sys.argv[2]).convert('RGBA').convert('RGBa').resize((640, 640), Q).convert('RGBA'); a = np.array(c); a[a[..., 3] < 20] = 0; Image.fromarray(a).save(OUT + '/items/cure.webp', 'WEBP', quality=90, method=6)
