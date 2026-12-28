# 첫 화면 대표 그림(직업 여덟 명)을 구움
#   python scripts/marble/titleart.py <여덟 명 그림 title-v2.png> <네 명 원본 title-v1.png>  →  assets/marble/board/title.webp · title-tall.webp
# 두 그림은 하늘 · 바다가 똑같아서(v1 을 참고 그림으로 만듦) 왼쪽 위 하늘 구석은 사용자가 만든 원본 v1 을 그대로 씀
import os, sys
from PIL import Image, ImageDraw, ImageFilter

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/marble/board')
new, old = [Image.open(p).convert('RGB') for p in sys.argv[1:3]]
m = Image.new('L', new.size, 0); ImageDraw.Draw(m).rectangle((0, 0, 170, 150), fill=255)
full = Image.composite(old.resize(new.size), new, m.filter(ImageFilter.GaussianBlur(10)))
full.resize((2240, 1260), Image.LANCZOS).save(f'{OUT}/title.webp', quality=82, method=6)
# 태블릿(4:3): 하늘을 위로 늘린 기존 그림의 아래에 이음매가 보이지 않게 얹음
tall = Image.open(f'{OUT}/title-tall.webp').convert('RGB'); low = full.resize((2000, 1125), Image.LANCZOS); f = Image.new('L', low.size, 255); d = ImageDraw.Draw(f)
for y in range(34): d.line((0, y, 2000, y), fill=int(255 * y / 34))
tall.paste(low, (0, tall.height - 1125), f); tall.save(f'{OUT}/title-tall.webp', quality=82, method=6)
