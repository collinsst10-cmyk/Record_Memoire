"""칸 마당에 맞추는 그림 굽기: 작은 건물 세 종류의 흰 받침을 떼어 낸 그림(cut-*.webp)과 칸 전체를 덮는 잔디(board/lawn.webp).
원본은 이미 있는 buildings/*.webp 만 씀(새로 만든 그림 없음). 실행: python scripts/marble/yardart.py  (Pillow · numpy)"""
import os
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageOps

R = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "assets", "marble")
B = os.path.join(R, "buildings")
CX, CY, HALF = 320, 448.5, 217          # 받침 윗면의 가운데 · 반너비(세로는 절반)
KEEP = {"airbnb": (180, 505, .89), "boutique-hotel": (182, 460, .93), "grand-hotel": (124, 518, .93),
        "store-1": (160, 498, .93), "store-2": (146, 494, .93), "store-3": (140, 500, .93)}  # 벽의 왼쪽 · 오른쪽 끝, 남길 마당 비율


def mask(lo, hi, keep):
    y, x = np.mgrid[0:2560, 0:2560] / 4 + .125
    u, v = (x - CX) / HALF + (y - CY) / HALF * 2, -(x - CX) / HALF + (y - CY) / HALF * 2   # 받침 윗면 = |u|, |v| <= 1
    r = .16; qx, qy = np.maximum(np.abs(u) - (keep - r), 0), np.maximum(np.abs(v) - (keep - r), 0)
    yard = np.hypot(qx, qy) <= r                                                          # 모서리를 둥글린 마당
    back = CY - HALF / 2 + np.abs(x - CX) / 2                                             # 받침의 뒤쪽 가장자리 선
    house = (x > lo) & (x < hi) & (np.minimum(u, v) < 0) & (np.maximum(u, v) <= keep)
    m = yard | house | (y < back - 20)
    return Image.fromarray((m * 255).astype("uint8")).resize((640, 640), Image.BOX)


ONLY = sys.argv[1:]                     # 이름을 적으면 그것만(잔디도 안 만듦): python scripts/marble/yardart.py store-3
for name, k in KEEP.items():
    if ONLY and name not in ONLY: continue
    if not os.path.exists(os.path.join(B, f"{name}-0.webp")): continue
    m = mask(*k)
    for seat in range(4):
        a = Image.open(os.path.join(B, f"{name}-{seat}.webp")).convert("RGBA")
        a.putalpha(Image.fromarray(np.minimum(np.array(a.getchannel("A")), np.array(m))))
        a.save(os.path.join(B, f"cut-{name}-{seat}.webp"), quality=88, method=6)

if ONLY: sys.exit()
# 잔디: 토지 그림의 윗면을 바로 편 뒤 깨끗한 곳만 접어 이어 붙임(디딤돌은 건물과 이어지지 않아 뺌)
S = 560
land = Image.open(os.path.join(B, "land-0.webp")).convert("RGB")
flat = land.transform((S, S), Image.AFFINE, (HALF / S, -HALF / S, CX, HALF / 2 / S, HALF / 2 / S, CY - HALF / 2), Image.BICUBIC)
p = flat.crop((290, 120, 510, 500)); W, H = 440, 640
out = Image.new("RGB", (W, H)); two = Image.new("RGB", (W, 380)); two.paste(p, (0, 0)); two.paste(ImageOps.mirror(p), (220, 0))
out.paste(two, (0, 0)); out.paste(ImageOps.flip(two), (0, 380))
out.save(os.path.join(R, "board", "lawn.webp"), quality=84, method=6)
