"""심야 승강기 — 문틈을 벌리는 괴물 그림 만들기: python3 pry.py <480 몸> <481 덮침> <410 손> [482 눈 뜬 얼굴들] [483 유리에 눌린 얼굴들]
  480 · 481 자홍 바탕 / 410 초록 문 두 짝 · 파란 빈자리(여기서는 손만 오림). img/pry/*.webp 를 만들고 js/pry.js 의 CELL 을 고쳐 적음. 그림을 비틀지 않고 통째로 줄이기만 함"""
import sys, os, re, json
import numpy as np
from PIL import Image
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/elevator')
IN, W, H, HAND, BIG, BODY = 218, 268, 583, 222, 1.42, 226          # 문 너비 · 화면 가득 칸 · 손을 오릴 그림의 폭 · 손을 키우는 배수 · 괴물 몸의 폭(점)
load = lambda p: np.asarray(Image.open(p).convert('RGB'), np.float32)
def key(a, c):
    """단색 바탕 → 투명. 바탕빛이 번진 가장자리는 그 빛을 덜어 냄"""
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    s = {'green': g - np.maximum(r, b), 'blue': b - np.maximum(r, g), 'mag': np.minimum(r, b) - g}[c]
    al = 1 - np.clip((s - 26) / 70, 0, 1); o = a.copy(); sp = np.maximum(0, s) * (s > 14)
    if c == 'green': o[..., 1] -= sp
    if c == 'blue': o[..., 2] -= sp
    if c == 'mag': o[..., 0] -= sp; o[..., 2] -= sp
    return o, al
def small(o, al, w, h):
    f = lambda x: np.asarray(Image.fromarray(x.astype(np.float32), 'F').resize((w, h), Image.LANCZOS))
    A = np.clip(f(al), 0, 1); C = np.stack([f(o[..., i] * al) for i in range(3)], -1) / np.maximum(A, .05)[..., None]
    return np.dstack([np.clip(C, 0, 255), (A > .5) * 255.]).astype(np.uint8)
def box(p): y, x = np.where(p[..., 3] > 0); return x.min(), y.min(), x.max() + 1, y.max() + 1
a = load(sys.argv[3]); h0, w0 = a.shape[:2]; HW = round(HAND * BIG); hh = round(HW * h0 / w0)
gr = a[..., 1] - np.maximum(a[..., 0], a[..., 2]) > 90; col = gr.mean(0) > .5; m = w0 // 2
EL = max(i for i in range(m) if col[i]) + 1; ER = min(i for i in range(m, w0) if col[i])
o, g1 = key(a, 'green'); o, b1 = key(o, 'blue'); p = small(o, g1 * b1, HW, hh); k = HW / w0; el, er = round(EL * k), round(ER * k)
IN_ = 3; L = p.copy(); L[:, el + IN_:] = 0; Rr = p.copy(); Rr[:, :er - IN_] = 0
def only(q, side):                                                                        # 손이 초록 위에 걸친 높이만 남김(옷자락의 검은 줄은 뺌)
    y = np.where((side[..., 3] > 0).sum(1) > 1)[0]; q[:y.min()] = 0; q[y.max() + 1:] = 0
only(L, L[:, :el - 2]); only(Rr, Rr[:, er + 2:])
# 문틈 안쪽에 보이는 손바닥도 손 조각으로 옮김
lum = p[..., :3].max(-1).astype(int)
for q, xs in ((L, range(el, el + 24)), (Rr, range(er - 24, er))):
    y = np.where(q[..., 3].any(1))[0]; y0, y1 = max(0, y.min() - 5), y.max() + 5
    for x in xs:
        for j in range(y0, y1):
            if p[j, x, 3] and lum[j, x] > 50: q[j, x] = p[j, x]
for q in (L, Rr):                                                                          # 떨어져 남은 점은 버리고 손 한 덩어리만
    lab = np.zeros(q.shape[:2], int); best = (0, 0); c = 0
    for y0, x0 in zip(*np.where(q[..., 3] > 0)):
        if lab[y0, x0]: continue
        c += 1; st = [(y0, x0)]; lab[y0, x0] = c; n = 0
        while st:
            y, x = st.pop(); n += 1
            for j, i in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
                if 0 <= j < q.shape[0] and 0 <= i < q.shape[1] and q[j, i, 3] and not lab[j, i]: lab[j, i] = c; st.append((j, i))
        best = max(best, (n, c))
    q[lab != best[1]] = 0
for q in (L, Rr): q[..., :3] = np.clip(q[..., :3] * np.array([.66, .62, .61]), 0, 255)          # 괴물 살빛에 맞춤
def body(f):
    b, al = key(load(f), 'mag'); m = small(b, al, BODY, round(BODY * b.shape[0] / b.shape[1])); n = 90
    for i in range(n): m[-n + i, :, :3] = m[-n + i, :, :3] * (1 - (i + 1) / n)          # 아래는 어둠에 묻음
    return m
mon = body(sys.argv[1]); SIDE = 86; more = []                                            # SIDE: 옆 얼굴만 바꿔 끼우는 띠의 폭(안쪽과 아래 끝은 흐려져 몸에 이어짐)
for n, f in zip(('eye', 'press'), sys.argv[4:]):
    m = body(f)[:180].copy(); a = m[..., 3] * np.clip((179 - np.arange(180)) / 30, 0, 1)[:, None]; r = np.clip((SIDE - 1 - np.arange(BODY)) / 16, 0, 1); m[..., 3] = a * np.maximum(r, r[::-1])
    more += [(n + 'l', m[:, :SIDE]), (n + 'r', m[:, -SIDE:])]
parts = [('mon', mon), ('l', L), ('r', Rr)]
def pack(ps, name, top=None):
    cell = {}; x = 0; cs = []
    for n, im in ps:
        x0, y0, x1, y1 = map(int, box(im)) if top is None else (0, top, im.shape[1], im.shape[0]); cs.append((x, im[y0:y1, x0:x1])); cell[n] = [x, 0, x1 - x0, y1 - y0, x0, y0]; x += x1 - x0 + 2
    sh = np.zeros((max(i.shape[0] for _, i in cs), x, 4), np.uint8)
    for x, i in cs: sh[:i.shape[0], x:x + i.shape[1]] = i
    os.makedirs(R + '/img/pry', exist_ok=True); Image.fromarray(sh).save(f'{R}/img/pry/{name}.webp', quality=90, method=6, exact=True); return cell
cell = {'el': el, 'er': er, 'big': BIG, **pack(parts, 'pry')}
if more: cell.update(pack(more, 'side', cell['mon'][5]))
near = []
for i, f in enumerate([sys.argv[2], sys.argv[2], sys.argv[2]]):
    q, al = key(load(f), 'mag'); rat = q.shape[0] / q.shape[1]
    if i == 0: im = small(q, al, IN, round(IN * rat))
    else: w = round(H / rat); im = small(q, al, w, H); x = max(0, (w - W) // 2); im = im[:, x:x + W]
    im = im.copy(); im[0, 0, 3] = im[-1, -1, 3] = 255; near.append(('n%d' % (i + 1), im))
cell.update(pack(near, 'near')); s = open(R + '/js/pry.js').read(); s = re.sub(r'/\*cells\*/.*?/\*end\*/', '/*cells*/' + json.dumps(cell) + '/*end*/', s); open(R + '/js/pry.js', 'w').write(s); print(cell)
