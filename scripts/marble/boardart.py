"""힉스필드로 만든 게임판 · 오로라 그림을 게임용으로 굽기. 사용: python boardart.py <board.png> <map.png> <aurora.png>
게임판: 칸 틈 40곳을 재어 scene.js 의 칸 좌표(SIDE 12.8 · DEEP 1.9 · 45도 · 35도)에 맞게 폄 → 가운데 물 위에 대륙만 얹음
오로라: 검은 배경을 밝기로 투명하게 바꿈"""
import sys, os
import numpy as np, cv2
from PIL import Image
board, world, aurora = sys.argv[1:4]; dst = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/marble')
W, H, PPU, OX, OY = 2880, 1760, 150, 1440, 862; K, SY = .5 ** .5, np.sin(np.radians(35))

# 1) 판을 위에서 본 평면(1칸 = 100)으로 펴서 칸 틈을 잼
a = np.array(Image.open(board).convert('RGBA')); f = a.shape[1] / 1376
M = cv2.getPerspectiveTransform(np.float32([[687, 63], [1270, 389], [687, 712], [107, 390]]) * f, np.float32([[0, 0], [1280, 0], [1280, 1280], [0, 1280]]))
flat = cv2.warpPerspective(a, np.array([[1, 0, 0], [0, 1, 0], [0, 0, 1.]]) @ M, (1280, 1280), flags=cv2.INTER_CUBIC)[..., :3].mean(2)
def gaps(sig): return [190 + 100 * k - 35 + int(sig[155 + 100 * k:226 + 100 * k].argmin()) for k in range(10)]
goal = [192.5 + 100 * k for k in range(10)]                            # 칸이 솟아 있어 윗면 가운데가 칸 가운데에 오도록 2.5 아래
def fit(p, q):                                                         # p · q = 양쪽 줄의 틈. 어긋남을 부드러운 면 하나로
    s = np.array([(x, 90) for x in p] + [(x, 1190) for x in q], float); d = np.array(goal * 2) - s[:, 0]
    A = np.c_[np.ones(20), s, s[:, 0] * s[:, 1]]; c = np.linalg.lstsq(A, d, rcond=None)[0]; print('칸 어긋남', round(abs(d).max(), 1), '→ 맞춘 뒤', round(abs(d - A @ c).max(), 1), '(1칸 = 100)'); return c
cu = fit(gaps(flat[50:130].mean(0)), gaps(flat[1150:1230].mean(0))); cv = fit(gaps(flat[:, 50:130].mean(1)), gaps(flat[:, 1150:1230].mean(1)))

# 2) 게임 화면 좌표 → 평면 → 원본 그림
X, Y = np.meshgrid(np.arange(W, dtype=np.float32), np.arange(H, dtype=np.float32)); s = (X - OX) / (K * PPU); t = (Y - OY) / (K * SY * PPU)
U, V = (s + t) * 50 + 640, (t - s) * 50 + 640; u, v = U.copy(), V.copy()
for _ in range(3): u, v = U - (cu[0] + cu[1] * u + cu[2] * v + cu[3] * u * v), V - (cv[0] + cv[1] * v + cv[2] * u + cv[3] * u * v)
N = np.linalg.inv(M); z = N[2, 0] * u + N[2, 1] * v + N[2, 2]; mx = ((N[0, 0] * u + N[0, 1] * v + N[0, 2]) / z).astype(np.float32); my = ((N[1, 0] * u + N[1, 1] * v + N[1, 2]) / z).astype(np.float32)
pm = a.astype(np.float32); pm[..., :3] *= pm[..., 3:] / 255; o = cv2.remap(pm, mx, my, cv2.INTER_LANCZOS4, borderValue=0); al = np.clip(o[..., 3:], 0, 255); rgb = np.clip(o[..., :3] / np.maximum(al / 255, .004), 0, 255)

# 3) 가운데 물 위에 대륙(둘레 얕은 바다까지). 물결과 금테는 판 그림 그대로
w = np.array(Image.open(world).convert('RGB').resize((1840, 1035), Image.LANCZOS)).astype(np.float32); r, g, b = w[..., 0], w[..., 1], w[..., 2]
land = np.clip((r - b + 25) / 40, 0, 1); land = np.maximum(land, np.clip((np.minimum(r, g) - 165) / 35, 0, 1)); land = cv2.morphologyEx(land, cv2.MORPH_CLOSE, np.ones((9, 9)))
n, lab, st, _ = cv2.connectedComponentsWithStats((land > .3).astype(np.uint8)); land = land * (st[:, cv2.CC_STAT_AREA] > 90)[lab] * (lab > 0)   # 점선 항로 부스러기는 뺌
near = np.clip(cv2.GaussianBlur(land, (0, 0), 16) * 1.7, 0, 1); m = np.maximum(cv2.GaussianBlur(land, (0, 0), 1), near * .62)
full = np.zeros((H, W, 4), np.float32); y0, x0 = 868 - 1035 // 2, 1440 - 920; full[y0:y0 + 1035, x0:x0 + 1840, :3] = np.clip(w * 1.08 + 4, 0, 255); full[y0:y0 + 1035, x0:x0 + 1840, 3] = m
pool = np.clip((np.minimum.reduce([U - 250, 1055 - U, V - 250, 1055 - V])) / 40, 0, 1); k = (full[..., 3] * pool)[..., None]; rgb = rgb * (1 - k) + full[..., :3] * k
Image.fromarray(np.dstack([rgb, al]).round().astype(np.uint8), 'RGBA').save(f'{dst}/board/board.webp', quality=90, alpha_quality=95, method=6)

# 4) 오로라
q = np.array(Image.open(aurora).convert('RGB').resize((1360, 765), Image.LANCZOS)).astype(np.float32); l = np.clip((q.max(2) - 10) / 245, 0, 1); c = np.clip(q / np.maximum(q.max(2, keepdims=True), 1) * 255, 0, 255)
c = c * (1 - (l[..., None] ** 3) * .55) + 255 * (l[..., None] ** 3) * .55; al = np.clip(l ** .8 * 1.12, 0, 1) * 255
os.makedirs(f'{dst}/effects', exist_ok=True); im = Image.fromarray(np.dstack([c, al]).round().astype(np.uint8), 'RGBA'); bx = im.getchannel('A').point(lambda v: 255 if v > 6 else 0).getbbox(); im = im.crop(bx); im = im.resize((960, round(960 * im.height / im.width)), Image.LANCZOS); print('오로라', im.size); im.save(f'{dst}/effects/aurora.webp', quality=88, method=6)
