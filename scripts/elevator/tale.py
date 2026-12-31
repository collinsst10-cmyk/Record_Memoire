"""세계 귀신 셋(js/tale.js, 캐릭터팀 12): 자홍 배경 원본 두 장 → img/who/ 게임용 그림 둘 + tale.js 의 SIZE 한 줄
  python3 scripts/elevator/tale.py dulla|bolong|chang 처음.png 변한것.png [목높이 .845]
  처음부터 어두운 그림체로 그린 그림만(그림체_붙임글.md). 오려 내기와 크기 맞추기만 하고 색 · 모양은 건드리지 않음. 두 장은 원본의 같은 자리에 겹치게 맞춤"""
import sys, re, json, pathlib
import numpy as np
from PIL import Image
from scipy import ndimage as nd
R = pathlib.Path(__file__).resolve().parents[2] / 'assets/elevator'; TO = {'dulla': 'dulla-z', 'bolong': 'bolong-b', 'chang': 'chang-z'}; H = 640
def mask(p):
    a = np.asarray(Image.open(p).convert('RGB')).astype(np.float32); r, g, b = a[..., 0], a[..., 1], a[..., 2]; m = np.minimum(r, b) - g < 60; m = nd.binary_opening(m, iterations=2); l, n = nd.label(m)
    m = l == 1 + np.argmax(nd.sum(m, l, range(1, n + 1))); m = nd.binary_erosion(m, iterations=max(1, round(2 * a.shape[0] / 1200)), border_value=1); i = nd.distance_transform_edt(~nd.binary_erosion(m, iterations=2, border_value=1), return_distances=False, return_indices=True); return a[i[0], i[1]], m
def span(m, ax): v = np.where(m.any(ax))[0]; return v[0], v[-1] + 1
def grow(a, m, P):
    """원본 왼쪽 위로 잘려 나간 짐승의 뒤통수를 둥글게 이어 그림: 잘린 두 끝(위 · 왼쪽)을 지나는 원 안을 거의 검은 털로 채우고 가장자리는 털끝처럼 들쭉날쭉"""
    h0, w0 = m.shape; xr = np.where(m[3])[0].max(); yb = np.where(m[:h0 // 2, 3])[0].max(); a = np.pad(a, ((P, 0), (P, 0), (0, 0))); m = np.pad(m, ((P, 0), (P, 0))); h, w = m.shape; yy, xx = np.mgrid[:h, :w]; x, y = xx - P, yy - P
    k = .09; cx, cy = xr / 2 + k * yb, yb / 2 + k * xr; r = np.hypot(xr - cx, cy); t = np.arctan2(y - cy, x - cx); g = np.random.default_rng(5); n = 260; f = g.random(n); i = ((t + np.pi) / (2 * np.pi) * n) % n; j = i.astype(int); q = i - j
    edge = r * (1 + .015 * f[j] + .05 * f[(j * 7) % n] * np.maximum(0, 1 - q * 1.6)); d = np.hypot(x - cx, y - cy); o = ((x < 1) | (y < 1)) & (d < edge); v = 7 + 9 * f[(j * 3) % n] * (d / r) ** 3; a[o] = np.stack([v, v * .98, v * .94], -1)[o]; return a, (m | o) & ~((d > edge) & (x < cx) & (y < cy))
def cut(a, m, cx, half, scale):
    t, b = span(m, 1); P = int(half) + 8; a = np.pad(a, ((0, 0), (P, P), (0, 0)), mode='edge'); al = np.pad(m.astype(np.float32), ((0, 0), (P, P)))
    x0 = int(round(cx - half)) + P; x1 = int(round(cx + half)) + P; a = a[t:b, x0:x1]; al = al[t:b, x0:x1]; W, HH = max(1, round((x1 - x0) * scale)), round((b - t) * scale)
    d = lambda v: np.asarray(Image.fromarray(v.astype(np.float32)).resize((W, HH), Image.BOX)); q = d(al); c = np.dstack([d(a[..., i] * al) for i in range(3)]) / np.maximum(q, .02)[..., None]
    z = np.minimum(c[..., 0], c[..., 2]) - c[..., 1] > 8; c[z] = c[z][:, 1:2]                  # 가장자리에 묻은 자홍
    M = q > .5; c = np.asarray(Image.fromarray((np.clip(c, 0, 255) * M[..., None]).astype(np.uint8)).quantize(96, dither=0).convert('RGB')); return Image.fromarray(np.dstack([c, M.astype(np.uint8) * 255]))
def main(k, p1, p2, neck=.845):
    a, m = mask(p1); b, n = mask(p2)
    if b.shape != a.shape: s = a.shape[0] / b.shape[0]; W = round(b.shape[1] * s); b = np.dstack([np.asarray(Image.fromarray(b[..., i]).resize((W, a.shape[0]))) for i in range(3)]); n = np.asarray(Image.fromarray(n).resize((W, a.shape[0])))
    t, e = span(m, 1); s = H / (e - t); l, r = span(m, 0); cx = (l + r) / 2 if k != 'chang' else np.mean(span(m[int(e - .1 * (e - t)):e], 0)); one = k == 'bolong'; P = 0
    if k == 'chang': P = round(a.shape[0] * .3); b, n = grow(b, n, P)
    t2, e2 = span(n, 1); l2, r2 = span(n, 0); c2 = (l2 + r2) / 2 if one else cx + P; s2 = H / (e2 - t2) if one else s
    x = cut(a, m, cx, max(cx - l, r - cx), s); y = cut(b, n, c2, max(c2 - l2, r2 - c2), s2); S = {}
    for name, i, K in ((k, x, 1), (TO[k], y, y.height / H)):
        i.save(R / f'img/who/{name}.webp', lossless=True, method=6); A = np.asarray(i)[..., 3] > 100; row = A[round(i.height - .3 * H)]; g = np.where(row)[0]
        S[name] = {'w': round(i.width / i.height, 3), 'c': round(float(g.mean() / i.width), 3) if len(g) else .5, 'neck': neck if name != 'dulla-z' else round(min(.97, neck / K), 3), 'k': round(K, 3)}
    f = R / 'js/tale.js'; t = f.read_text(); old = json.loads(re.search(r'/\*SIZE\*/(.*?)/\*SIZE\*/', t, re.S).group(1)); old.update(S); f.write_text(re.sub(r'/\*SIZE\*/.*?/\*SIZE\*/', lambda _: '/*SIZE*/' + json.dumps(old) + '/*SIZE*/', t, flags=re.S)); print(S)
# 청년을 문 호랑이: 앞발을 바꿔 디딘 두 장 → 걸음 여덟 장(chang-t0~7). 한 장마다 네 박자: 닿음 · 내려앉음 · 든 발이 나옴 · 내려옴
# 손잡이 (가로, 세로, 가로 반지름, 세로 반지름) = 그림에 대한 비율. up 든 앞발 · sh 디딘 쪽 어깨. 새 그림이 오면 여기만 고침
PAW = {'a': {'up': (.78, .74, .16, .22), 'sh': (.24, .22, .2, .16)}, 'b': {'up': (.22, .74, .16, .22), 'sh': (.76, .22, .2, .16)}}
BEAT = [(-.012, .0), (.0, .012), (.014, .008), (.03, .0)]                  # (든 발이 내려온 높이, 어깨가 내려앉은 높이) 키에 대한 비율
def move(a, m, hs):
    """손잡이 둘레를 위아래로 옮김. 점을 섞지 않고 가까운 점을 그대로 가져와 흐려지지 않음"""
    h, w = m.shape; yy, xx = np.mgrid[:h, :w]; dy = np.zeros((h, w))
    for (cx, cy, rx, ry), d in hs: q = np.hypot((xx / w - cx) / rx, (yy / h - cy) / ry); dy += d * h * np.where(q < .55, 1, np.cos(np.pi / 2 * np.clip((q - .55) / .45, 0, 1)) ** 2)
    sy = np.clip(np.round(yy - dy), 0, h - 1).astype(int); return a[sy, xx], m[sy, xx]
def tiger(p1, p2, man, tall=640):
    """man 그림 속 청년의 키(정수리에서 신발 끝, 그림 높이에 대한 비율). 처음 그림(chang)과 같은 크기로 맞추는 데 씀"""
    P = [mask(p) for p in (p1, p2)]; U = P[0][1] | P[1][1]; t, b = span(U, 1); l, r = span(U, 0); s = tall / (b - t); d = P[0][1].shape[0]
    for j, k in enumerate('ab'):
        a, m = P[j][0][t:b, l:r], P[j][1][t:b, l:r]
        for i, (u, v) in enumerate(BEAT): A, M = move(a, m, [(PAW[k]['up'], u), (PAW[k]['sh'], v)]); im = cut2(A, M, s); im.save(R / f'img/who/chang-t{j * 4 + i}.webp', lossless=True, method=6)
    S = {'chang-t0': {'w': round(im.width / im.height, 3), 'c': .5, 'neck': .95, 'k': round((b - t) / (man * d), 3)}}; f = R / 'js/tale.js'; x = f.read_text(); old = json.loads(re.search(r'/\*SIZE\*/(.*?)/\*SIZE\*/', x, re.S).group(1)); old.update(S); f.write_text(re.sub(r'/\*SIZE\*/.*?/\*SIZE\*/', lambda _: '/*SIZE*/' + json.dumps(old) + '/*SIZE*/', x, flags=re.S)); print(S, im.size)
def cut2(a, m, s):
    al = m.astype(np.float32); W, HH = round(m.shape[1] * s), round(m.shape[0] * s); d = lambda v: np.asarray(Image.fromarray(v.astype(np.float32)).resize((W, HH), Image.BOX)); q = d(al); c = np.dstack([d(a[..., i] * al) for i in range(3)]) / np.maximum(q, .02)[..., None]
    z = np.minimum(c[..., 0], c[..., 2]) - c[..., 1] > 8; c[z] = c[z][:, 1:2]; M = q > .5; c = np.asarray(Image.fromarray((np.clip(c, 0, 255) * M[..., None]).astype(np.uint8)).quantize(96, dither=0).convert('RGB')); return Image.fromarray(np.dstack([c, M.astype(np.uint8) * 255]))
if __name__ == '__main__' and sys.argv[1] == 'tiger': tiger(sys.argv[2], sys.argv[3], float(sys.argv[4]))
elif __name__ == '__main__': main(*sys.argv[1:4], *map(float, sys.argv[4:5]))
