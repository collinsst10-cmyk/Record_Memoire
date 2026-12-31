"""진짜 수녀(nun)와 주민인 척하는 수녀(nun-p)를 게임 그림으로. 원본은 캐릭터팀 6 의 people/nun5/게임. 이미 어두운 그림이라 haze 를 돌리지 않음
nun 멀리 · nun-1 · nun-2 살빛이 도는 중간 · nun-3 가까이 · nun-4 눈 감고 인사 · nun-p · nun-p-m1 · nun-p-m2 척(js/turn.js)"""
import sys
from PIL import Image
S = sys.argv[1] if len(sys.argv) > 1 else "/mnt/project-files/elevator/people/nun5/게임/"; D = "assets/elevator/img/who/"
o = lambda n: Image.open(f"{S}{n}.png").convert("RGBA"); a, b = o("nun-h"), o("nun-h-near")
for n, i in {"nun": a, "nun-1": Image.blend(a, b, .35), "nun-2": Image.blend(a, b, .7), "nun-3": b, "nun-4": o("nun-h-bow"), "nun-p": o("nun-p"), "nun-p-m1": o("nun-p-m1"), "nun-p-m2": o("nun-p-m2")}.items(): i.save(f"{D}{n}.webp", quality=86, method=6)
# 뒷모습(끝 장면에서 걸어 나감): 얼굴 · 목 · 두 손을 베일과 치마 천으로 덮음
import numpy as np
from PIL import ImageFilter
m = np.asarray(a).copy(); H, W = m.shape[:2]; yy, xx = np.mgrid[:H, :W]; cl = m[int(H * .52):int(H * .86), int(W * .3):int(W * .7), :3]; t = np.asarray(Image.fromarray(cl).resize((W, int(H * .42)))).astype(float)
k = np.zeros((H, W), "uint8"); k[(((xx - W * .5) / (W * .19)) ** 2 + ((yy - H * .115) / (H * .115)) ** 2 < 1) & (yy > 9) | (abs(xx - W * .5) < W * .2) & (yy > H * .17) & (yy < H * .53)] = 255
k = np.asarray(Image.fromarray(k).filter(ImageFilter.GaussianBlur(3))).astype(float)[..., None] / 255; T = np.zeros((H, W, 3)); T[:t.shape[0]] = t; T[t.shape[0]:] = t[-1]; T *= (1.25 - .35 * abs(xx - W * .5) / (W * .5))[..., None]
m[..., :3] = (m[..., :3] * (1 - k) + T * k).clip(0, 255); Image.fromarray(m).save(f"{D}nun-b.webp", quality=86, method=6)
