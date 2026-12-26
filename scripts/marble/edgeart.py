"""인기 여행지 불길 · 올림픽 빛 띠(칸 테두리) 굽기.
사용법: python3 scripts/marble/edgeart.py <원본 폴더>   (hot-edge-v1.png · olympic-edge-v1.png, 사용자 제작 2720x1530 검은 바탕)
원본은 가로 680px 마다 같은 무늬가 되풀이되므로 한 마디만 쓴다. 밝기를 투명도로 바꾸고, 불길은 위로 타오르는 12장으로 굽는다.
결과: assets/marble/effects/hot-edge.webp(4x3 장) · olympic-edge.webp(1장). 칸 하나 = W x H, 밝은 선은 위에서 BASE
"""
import sys, os
import numpy as np
from PIL import Image

SRC, OUT = sys.argv[1], os.path.join(os.path.dirname(__file__), "../../assets/marble/effects")
W, H, TOP, SPAN, N = 288, 176, 440, 416, 12  # 원본에서 y 440~856 을 씀
BASE = round((766 - TOP) / SPAN * H)


def cell(name):
    a = np.asarray(Image.open(os.path.join(SRC, name)).convert("RGB")).astype(np.float32)[TOP:TOP + SPAN]
    p, f = 680, 60  # 마디 끝을 다음 마디와 겹쳐 이음새를 없앰
    c = a[:, 680:680 + p].copy(); k = np.linspace(0, 1, f)[None, :, None]
    c[:, -f:] = c[:, -f:] * (1 - k) + a[:, 680 - f:680] * k
    wide = np.concatenate([c, c, c], 1).clip(0, 255).astype(np.uint8)
    return np.asarray(Image.fromarray(wide).resize((W * 3, H), Image.LANCZOS)).astype(np.float32)[:, W:W * 2]


def cut(a, gamma, dark):  # 검은 바탕 → 투명. dark = 밝은 칸 위에서 때처럼 보이는 어두운 번짐을 빼는 값
    m = a.max(2); al = np.clip((m - dark) / (250 - dark), 0, 1) ** gamma * np.clip((H - 1 - np.arange(H)) / 24, 0, 1)[:, None] * np.clip(np.arange(H) / 8, 0, 1)[:, None]
    rgb = np.where(m[..., None] > 0, a / np.maximum(m[..., None], 1) * 255, 0) * (.55 + .45 * np.clip(m / 200, 0, 1))[..., None]
    return np.dstack([rgb.clip(0, 255), al * 255]).astype(np.uint8)


def sample(a, x, y):
    x0, y0 = np.floor(x).astype(int), np.floor(y).astype(int); fx, fy = (x - x0)[..., None], (y - y0)[..., None]
    g = lambda i, j: a[np.clip(j, 0, H - 1), i % W]
    return (g(x0, y0) * (1 - fx) + g(x0 + 1, y0) * fx) * (1 - fy) + (g(x0, y0 + 1) * (1 - fx) + g(x0 + 1, y0 + 1) * fx) * fy


hot = cell("hot-edge-v1.png"); yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); T = 2 * np.pi
sheet = Image.new("RGBA", (W * 4, H * 3))
for n in range(N):
    t = n / N * T; u = xx / W * T; up = np.clip((BASE - yy) / BASE, 0, 1)
    tall = 1 + up ** .5 * (.16 * np.sin(2 * u + t) + .12 * np.sin(5 * u - t + 1) + .08 * np.sin(3 * u + 2 * t + 2))
    y = np.where(yy < BASE, BASE - (BASE - yy) / tall, yy)
    x = xx + up ** .8 * (7 * np.sin(up * 7 - t + 2 * u) + 4 * np.sin(up * 13 - 2 * t + 3 * u + 1))
    sheet.paste(Image.fromarray(cut(sample(hot, x, y), .75, 60)), (n % 4 * W, n // 4 * H))
sheet.save(os.path.join(OUT, "hot-edge.webp"), quality=80, method=6)
Image.fromarray(cut(cell("olympic-edge-v1.png"), .66, 34)).save(os.path.join(OUT, "olympic-edge.webp"), quality=88, method=6)
print("BASE", BASE)
