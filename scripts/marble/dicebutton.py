# 던지기 단추: 캡컷 단추(dice-button-v2.png, 자주 바탕)를 오려 새 주사위 둘(diceart.js 의 나올 png)을 얹음 → ui/dice-button.webp (900x557, 단추는 810x467 알약 모양)
#   python scripts/marble/dicebutton.py <오린 단추 png> <diceart 나올 png>
import os, sys
from PIL import Image, ImageFilter
b = Image.open(sys.argv[1]).convert('RGBA').resize((818, 468), Image.LANCZOS); d = Image.open(sys.argv[2]).convert('RGBA'); o = Image.new('RGBA', (900, 557)); o.alpha_composite(b, (41, 41))
def die(n, k, r, x, y):  # n 눈(첫 줄) 또는 구르는 장면 k, r 도 기울임, 가운데 (x, y)
    i = d.crop(((k % 6) * 256, k // 6 * 256, (k % 6 + 1) * 256, (k // 6 + 1) * 256)); z = 330 / 256; i = i.resize((round(256 * z),) * 2, Image.LANCZOS).rotate(r, Image.BICUBIC, expand=True)
    s = Image.new('RGBA', i.size, (3, 12, 34, 255)); s.putalpha(i.getchannel('A').point(lambda v: v * .55)); s = s.filter(ImageFilter.GaussianBlur(9)); w = i.width // 2; o.alpha_composite(s, (x - w + 4, y - w + 16)); o.alpha_composite(i, (x - w, y - w))
die(5, 4, 9, 326, 262); die(1, 0, -10, 574, 290)
p = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/marble/ui/dice-button.webp'); o.save(p, 'WEBP', quality=90, method=6); print(os.path.getsize(p) // 1024, 'KB')
