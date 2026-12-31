"""얼굴이 안 보이는 주민(화면팀 14): 이미 있는 grin-calm 그림에서 목 위만 어둠에 묻음. python3 scripts/elevator/shade.py (저장소 맨 위에서)"""
from PIL import Image
import math
D = "assets/elevator/img/who/"
im = Image.open(D + "grin-calm.webp").convert("RGBA"); W, H = im.size; px = im.load(); cx = .492 * W
for y in range(H):
    for x in range(W):
        r, g, b, a = px[x, y]
        if not a: continue
        u = (x - cx) / W
        edge = 1 - .838 + .006 * math.sin(x * .06 + 1) + .05 * min(1, abs(u) * 6) ** 2        # 빛이 닿는 위 끝(옷깃). 어깨 쪽은 조금 더 낮게
        t = max(0, min(1, (y / H - edge) / .085)); t = t * t * (3 - 2 * t)
        px[x, y] = (int(r * t), int(g * t), int(b * t), a)
im.save(D + "shade.webp", quality=90, method=6)
