"""산 칸의 마당을 덮는 잔디(board/lawn.webp). 토지 그림(buildings/land-0.webp)의 윗면만 씀. 실행: python scripts/marble/yardart.py  (Pillow)"""
import os
from PIL import Image, ImageOps

R = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "assets", "marble")
B = os.path.join(R, "buildings")
CX, CY, HALF = 320, 448.5, 217          # 받침 윗면의 가운데 · 반너비(세로는 절반)
# 잔디: 토지 그림의 윗면을 바로 편 뒤 깨끗한 곳만 접어 이어 붙임(디딤돌은 건물과 이어지지 않아 뺌)
S = 560
land = Image.open(os.path.join(B, "land-0.webp")).convert("RGB")
flat = land.transform((S, S), Image.AFFINE, (HALF / S, -HALF / S, CX, HALF / 2 / S, HALF / 2 / S, CY - HALF / 2), Image.BICUBIC)
p = flat.crop((290, 120, 510, 500)); W, H = 440, 640
out = Image.new("RGB", (W, H)); two = Image.new("RGB", (W, 380)); two.paste(p, (0, 0)); two.paste(ImageOps.mirror(p), (220, 0))
out.paste(two, (0, 0)); out.paste(ImageOps.flip(two), (0, 380))
out.save(os.path.join(R, "board", "lawn.webp"), quality=84, method=6)
