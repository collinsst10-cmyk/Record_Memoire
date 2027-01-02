"""공포맵의 바깥 배경 · 가운데 바닥 그림을 게임에 넣기. 사용: python3 horrorlay.py <바깥 그림> <가운데 정사각형 그림> <판 틀 png(바탕 투명)> <나올 폴더>
바깥: 2720x1530 으로 맞춰 hz-outer.webp. 가운데: 그림을 돌리지 않고 가운데 마름모만 잘라 눕혀 판 틀의 안쪽에 넣음 → hz-base.webp (틀의 그늘은 남김)"""
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
outer, center, frame, out = sys.argv[1:5]
U, CX, CY, SY, R = 117, 1360, 734, .5736, float(sys.argv[5])
Image.open(outer).convert('RGB').resize((2720, 1530), Image.LANCZOS).save(out + '/hz-outer.webp', quality=88, method=6)
f = Image.open(frame).convert('RGBA'); w, h = round(2 * R * U), round(2 * R * U * SY)
c = Image.open(center).convert('RGB').resize((w, h), Image.LANCZOS); lay = Image.new('RGB', f.size); lay.paste(c, (round(CX - w / 2), round(CY - h / 2)))
m = Image.new('L', f.size, 0); ImageDraw.Draw(m).polygon([(CX - w / 2, CY), (CX, CY - h / 2), (CX + w / 2, CY), (CX, CY + h / 2)], fill=255)
shade = m.filter(ImageFilter.GaussianBlur(34)); a = np.asarray(lay, float) * (.45 + .55 * np.clip((np.asarray(shade, float)[..., None] / 255 - .45) / .5, 0, 1))  # 벽 아래 그늘
lay = Image.fromarray(a.astype('uint8')).convert('RGBA'); f.paste(lay, (0, 0), m.filter(ImageFilter.GaussianBlur(.8))); f.save(out + '/hz-base.webp', quality=90, method=6)
