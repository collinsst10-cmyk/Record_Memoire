"""키 큰 여자(캐릭터팀 13): 자홍 배경 원본 → img/who/이름.webp(키 640). 처음부터 정해진 그림체로 그려져 haze.py 는 돌리지 않음. 형태는 건드리지 않음
  python3 scripts/elevator/tall.py 300-1.png tall [301-n.png tall-x]   둘째 그림은 첫 그림의 자리(폭 · 가운데)에 맞춰 자름"""
import sys, os, numpy as np
from PIL import Image
from scipy import ndimage as nd
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../assets/elevator/img/who/"); H = 640; ref = None
def load(p):
    a = np.asarray(Image.open(p).convert("RGB")).astype(np.float32); h, w = a.shape[:2]; a[:int(.06 * h), :int(.1 * w)] = (255, 0, 255)      # 왼쪽 위 Ai 표시
    m = np.minimum(a[..., 0], a[..., 2]) - a[..., 1] < 45; l, n = nd.label(m); m = l == 1 + np.argmax(nd.sum(m, l, range(1, n + 1)))
    core = nd.binary_erosion(m, iterations=9); i = nd.distance_transform_edt(~core, return_distances=False, return_indices=True); c = a[i[0], i[1]]; e = np.maximum(0, np.minimum(c[..., 0], c[..., 2]) - c[..., 1])[..., None]; return c - e * (1, 0, 1), nd.binary_erosion(m, iterations=2)          # 가장자리에 남은 자홍은 잿빛으로
for p, name in zip(sys.argv[1::2], sys.argv[2::2]):
    a, m = load(p); ys = np.where(m.any(1))[0]; xs = np.where(m.any(0))[0]; box = [xs[0] - 8, ys[0], xs[-1] + 9, ys[-1] + 1]
    if ref: box = ref
    ref = box; x0, y0, x1, y1 = box; W = round((x1 - x0) * H / (y1 - y0)); d = lambda v: np.asarray(Image.fromarray(v[y0:y1, x0:x1].astype(np.float32)).resize((W, H), Image.BOX)); al = d(m)
    c = np.dstack([d(a[..., i] * m) for i in range(3)]) / np.maximum(al, .02)[..., None]; o = np.dstack([np.clip(c, 0, 255), (al > .5) * 255.]).astype(np.uint8)
    Image.fromarray(o, "RGBA").save(OUT + name + ".webp", quality=90, alpha_quality=100, method=6); M = al > .5
    print(name, "w", round(W / H, 3), "c", round(float(np.where(M[:90])[1].mean() / W), 3), "폭(높이%)", [(round(1 - y / H, 2), int(M[y].sum())) for y in range(20, 340, 20)])
