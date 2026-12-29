# 특별한 칸 뒤에 서는 낮은 벽(핫플레이스 · 올림픽): 사용자가 만든 그림 두 장(투명 배경, 윗선에 불꽃 · 성화가 솟음)
#   python scripts/marble/wallart.py <wall-hot-v1.png> <wall-oly-v1.png>  →  assets/marble/board/wall-hot.webp · wall-oly.webp
# 그림은 가로로 길고 칸은 짧음 → 늘리지 않고 건물에 가리는 가운데(CUT)만 줄여 양쪽 장식을 그대로 살림
import os, sys
import numpy as np
from PIL import Image, ImageEnhance
from scipy import ndimage as nd
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/marble/board/'); W, H = 640, 290
LIFT = {"hot": (1.12, 1.12), "oly": (1.3, 1.5)}  # 작게 줄면 어두워져 진하게 · 밝게
CUT = {'hot': (.375, .625, .0), 'oly': (.375, .625, .0)}  # 가운데 구간(왼쪽 끝, 오른쪽 끝)과 줄인 뒤의 너비(벽 전체에 대한 비율, 0 = 잘라 이음)
for name, p in zip(('hot', 'oly'), sys.argv[1:3]):
    a = np.asarray(Image.open(p).convert('RGBA')).copy(); lab, _ = nd.label(a[..., 3] > 50); s = np.bincount(lab.ravel()); s[0] = 0; keep = nd.binary_dilation(lab == s.argmax(), iterations=10); a[..., 3] = np.where(keep, a[..., 3], 0)  # 배경의 옅은 얼룩을 지움
    ys, xs = np.where(a[..., 3] > 120); im = Image.fromarray(a).crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)); w, h = im.size
    l, r, m = [round(w * v) for v in CUT[name]]; o = Image.new('RGBA', (l + m + w - r, h)); o.paste(im.crop((0, 0, l, h)), (0, 0)); m and o.paste(im.crop((l, 0, r, h)).resize((m, h), Image.LANCZOS), (l, 0)); o.paste(im.crop((r, 0, w, h)), (l + m, 0))
    print(name, im.size, o.size, round(o.width / o.height, 2)); o = o.convert('RGBa').resize((W, H), Image.LANCZOS).convert('RGBA'); al = o.getchannel('A'); o = ImageEnhance.Brightness(ImageEnhance.Color(o.convert('RGB')).enhance(LIFT[name][0])).enhance(LIFT[name][1]); o.putalpha(al)
    o.save(R + f'wall-{name}.webp', quality=90, method=6); print(os.path.getsize(R + f'wall-{name}.webp'))
