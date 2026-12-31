"""키 큰 여자(캐릭터팀 13): 자홍 배경 원본 → img/who/이름.webp(키 640). 처음부터 정해진 그림체로 그려져 haze.py 는 돌리지 않음. 형태는 건드리지 않음
  python3 scripts/elevator/tall.py 300-1.png tall [301-n.png tall-x]   둘째 그림은 첫 그림의 자리(폭 · 가운데)에 맞춰 자름"""
import sys, os, numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../assets/elevator/img/who/"); H = 640; ref = None
def load(p):
    a = np.asarray(Image.open(p).convert("RGB")).astype(np.float32); h, w = a.shape[:2]; a[:int(.06 * h), :int(.1 * w)] = (255, 0, 255)      # 왼쪽 위 Ai 표시
    m = np.minimum(a[..., 0], a[..., 2]) - a[..., 1] < 45; l, n = nd.label(m); m = l == 1 + np.argmax(nd.sum(m, l, range(1, n + 1)))
    core = nd.binary_erosion(m, iterations=9); i = nd.distance_transform_edt(~core, return_distances=False, return_indices=True); c = a[i[0], i[1]]; e = np.maximum(0, np.minimum(c[..., 0], c[..., 2]) - c[..., 1])[..., None]; return c - e * (1, 0, 1), nd.binary_erosion(m, iterations=2)          # 가장자리에 남은 자홍은 잿빛으로
def ashen(o):          # 귀신의 두 손을 얼굴과 같은 어두운 잿빛으로(코앞에서 손만 밝게 뜨지 않게)
    b = o[355:490, :, :3].astype(np.float32); g = b.mean(2, keepdims=True); s = np.clip((g - 50) / 25, 0, 1); o[355:490, :, :3] = (b + ((g + (b - g) * .4) * .7 - b) * s).clip(0, 255).astype(np.uint8)
for p, name in zip(sys.argv[1::2], sys.argv[2::2]):
    a, m = load(p); ys = np.where(m.any(1))[0]; xs = np.where(m.any(0))[0]; box = [xs[0] - 8, ys[0], xs[-1] + 9, ys[-1] + 1]
    if ref: box = ref
    ref = box; x0, y0, x1, y1 = box; W = round((x1 - x0) * H / (y1 - y0)); d = lambda v: np.asarray(Image.fromarray(v[y0:y1, x0:x1].astype(np.float32)).resize((W, H), Image.BOX)); al = d(m)
    c = np.dstack([d(a[..., i] * m) for i in range(3)]) / np.maximum(al, .02)[..., None]; o = np.dstack([np.clip(c, 0, 255), (al > .5) * 255.]).astype(np.uint8)
    if name.startswith("hat-"):          # 숙인 모자 여자: 굽은 등이 후드처럼 보이지 않게 모자 · 어깨 앞모습만 남기고 뒤쪽은 어둡게 묻음
        q = Image.new("L", (W, H), 0); X = lambda x: W / 2 + (x - 320) * .873; Y = lambda y: (y - 212) * .873
        ImageDraw.Draw(q).polygon([(X(x), Y(y)) for x, y in [(276, 268), (290, 250), (350, 250), (364, 268), (370, 304), (408, 324), (400, 338), (374, 340), (412, 362), (424, 400), (426, 450), (450, 460), (450, 950), (190, 950), (190, 460), (214, 450), (216, 400), (228, 362), (266, 340), (240, 338), (232, 324), (270, 304)]], fill=1)
        k = np.where(np.asarray(q) > 0, 1, .3)[..., None]; o[..., :3] = (o[..., :3] * k).astype(np.uint8)
        if name == "hat-x": ashen(o)
    Image.fromarray(o, "RGBA").save(OUT + name + ".webp", quality=90, alpha_quality=100, method=6); M = al > .5
    print(name, "w", round(W / H, 3), "c", round(float(np.where(M[:90])[1].mean() / W), 3), "폭(높이%)", [(round(1 - y / H, 2), int(M[y].sum())) for y in range(20, 340, 20)])
    if name == "hat-x":          # 덮치는 장면(js/pounce.js)의 윗몸
        x0, y0, x1, y1 = 480, 530, 1184, 1500; al = Image.fromarray((m[y0:y1, x0:x1] * 255).astype(np.uint8)); z = Image.fromarray(a[y0:y1, x0:x1].clip(0, 255).astype(np.uint8)); z.putalpha(al); z.resize((352, 485), Image.NEAREST).save(OUT + "../pounce/hat-z.webp", quality=90, method=6)
