"""심야 승강기 — 문틈을 벌리는 주민 그림 만들기: python3 pry.py <410> <411> <412> [411 의 다른 장]
  410 초록 문 두 짝 · 파란 빈자리 / 411 파란 바탕 / 412 자홍 바탕(두 사람). img/pry/*.webp 를 만들고 js/pry.js 의 CELL 을 고쳐 적음. 그림을 비틀지 않고 통째로 줄이기만 함"""
import sys, os, re, json
import numpy as np
from PIL import Image
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/elevator')
IN, W, H, SIDE = 174, 268, 583, 200                     # 문 너비 · 화면 가득 칸 · 창밖 두 사람 그림의 폭(점)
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
a = load(sys.argv[1]); h0, w0 = a.shape[:2]; hh = round(IN * h0 / w0)
gr = a[..., 1] - np.maximum(a[..., 0], a[..., 2]) > 90; col = gr.mean(0) > .5; m = w0 // 2
EL = max(i for i in range(m) if col[i]) + 1; ER = min(i for i in range(m, w0) if col[i])
o, g1 = key(a, 'green'); o, b1 = key(o, 'blue'); p = small(o, g1 * b1, IN, hh); k = IN / w0; el, er = round(EL * k), round(ER * k); print('문틈', el, er, er - el)
body = p.copy(); body[:, :el] = 0; body[:, er:] = 0; n = 46                                                                       # 아래는 어둠에 묻음
for i in range(n): body[hh - n + i, :, :3] = body[hh - n + i, :, :3] * (1 - (i + 1) / n)
IN_ = 3; L = p.copy(); L[:, el + IN_:] = 0; Rr = p.copy(); Rr[:, :er - IN_] = 0
def only(q, side):                                                                        # 손이 초록 위에 걸친 높이만 남김(옷자락의 검은 줄은 뺌)
    y = np.where((side[..., 3] > 0).sum(1) > 1)[0]; q[:y.min()] = 0; q[y.max() + 1:] = 0
only(L, L[:, :el - 2]); only(Rr, Rr[:, er + 2:])
# 문틈 안쪽에 보이는 손바닥도 손 조각으로 옮김: 몸에 남기면 문이 좁아질 때 창 너머로 손이 하나 더 보임
lum = p[..., :3].max(-1).astype(int)
for q, xs in ((L, range(el, el + 14)), (Rr, range(er - 14, er))):
    y = np.where(q[..., 3].any(1))[0]; y0, y1 = max(0, y.min() - 4), y.max() + 4
    for x in xs:
        for j in range(y0, y1):
            if p[j, x, 3] and lum[j, x] > 50: q[j, x] = p[j, x]
    for x in xs:
        for j in range(y0, y1 + 8):
            if body[j, x, 3] and lum[j, x] > 24: body[j, x, :3] = (14, 14, 13)
parts = [('body', body), ('l', L), ('r', Rr)]
q, al = key(load(sys.argv[3]), 'mag'); q = small(q, al, SIDE, round(SIDE * q.shape[0] / q.shape[1])); c = SIDE // 2; wl, wr = q.copy(), q.copy(); wl[:, c:] = 0; wr[:, :c] = 0; parts += [('wl', wl), ('wr', wr)]
def pack(ps, name):
    cell = {}; x = 0; cs = []
    for n, im in ps:
        x0, y0, x1, y1 = map(int, box(im)); cs.append((x, im[y0:y1, x0:x1])); cell[n] = [x, 0, x1 - x0, y1 - y0, x0, y0]; x += x1 - x0 + 2
    sh = np.zeros((max(i.shape[0] for _, i in cs), x, 4), np.uint8)
    for x, i in cs: sh[:i.shape[0], x:x + i.shape[1]] = i
    os.makedirs(R + '/img/pry', exist_ok=True); Image.fromarray(sh).save(f'{R}/img/pry/{name}.webp', quality=90, method=6, exact=True); return cell
cell = {'el': el, 'er': er, 'mid': (el + er) / 2, **pack(parts, 'pry')}
near = []
for i, f in enumerate([sys.argv[2], sys.argv[2], (sys.argv[4:] or [sys.argv[2]])[0]]):
    q, al = key(load(f), 'blue'); rat = q.shape[0] / q.shape[1]
    if i == 0: im = small(q, al, IN, round(IN * rat))
    else: w = round(H / rat); im = small(q, al, w, H); x = max(0, (w - W) // 2); im = im[:, x:x + W]
    im = im.copy(); im[0, 0, 3] = im[-1, -1, 3] = 255; near.append(('n%d' % (i + 1), im))
cell.update(pack(near, 'near')); s = open(R + '/js/pry.js').read(); s = re.sub(r'/\*cells\*/.*?/\*end\*/', '/*cells*/' + json.dumps(cell) + '/*end*/', s); open(R + '/js/pry.js', 'w').write(s); print(cell)
