"""세계 귀신 셋(js/tale.js, 캐릭터팀 12): 자홍 배경 원본 두 장 → img/who/ 게임용 그림 둘 + tale.js 의 SIZE 한 줄
  python3 scripts/elevator/tale.py dulla|bolong|chang 처음.png 변한것.png [목높이 .845]
  처음부터 어두운 그림체로 그린 그림만(그림체_붙임글.md). 오려 내기와 크기 맞추기만 하고 색 · 모양은 건드리지 않음. 두 장은 원본의 같은 자리에 겹치게 맞춤"""
import sys, re, json, pathlib
import numpy as np
from PIL import Image
from scipy import ndimage as nd
R = pathlib.Path(__file__).resolve().parents[2] / 'assets/elevator'; TO = {'dulla': 'dulla-z', 'bolong': 'bolong-b', 'chang': 'chang-z', 'slim': 'slim-z', 'vamp': 'vamp-z', 'medu': 'medu-z', 'wolf': 'wolf-z'}; H = 640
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
# 청년을 문 호랑이 (493 왼발로 디딤 · 494 오른발로 디딤)
TIGER = 2.4 / 1.74                                                          # 호랑이 키(m) / 처음 청년의 키
MAN = [(318, 440), (345, 412), (400, 425), (420, 480), (500, 510), (560, 560), (620, 515), (655, 550), (625, 620), (530, 630), (545, 740), (535, 800), (575, 1040), (575, 1122), (438, 1117), (380, 790), (345, 842), (310, 800)]          # 493-2 속 청년(900 x 1200 자리)
def shade(a):
    """다른 귀신과 같은 어둠으로: 털은 절반쯤, 뒤로 갈수록 더. 청년은 거의 그대로, 피는 그대로"""
    from PIL import ImageDraw
    h, w = a.shape[:2]; i = Image.new('L', (w, h)); ImageDraw.Draw(i).polygon([(x * w / 900, y * h / 1200) for x, y in MAN], fill=255); q = nd.gaussian_filter(np.asarray(i) / 255., w / 220)
    yy, xx = np.mgrid[:h, :w]; X, Y = xx * 900 / w, yy * 1200 / h; far = np.clip((X - 560) / 180, 0, 1) * np.clip((760 - Y) / 120, 0, 1); top = np.clip((230 - Y) / 160, 0, 1); f = .56 * (1 - .5 * np.maximum(far, .7 * top)) * (1 - .3 * np.clip((Y - 700) / 450, 0, 1)); f = f * (1 - q) + .92 * q
    red = np.clip((a[..., 0] - 1.6 * np.maximum(a[..., 1], a[..., 2]) - 8) / 25, 0, 1); return np.clip(a * (f * (1 - red) + 1.25 * red)[..., None], 0, 255)
# 등이 꺼질 때마다 가까워지는 네 모습(콜린스 2027-01-02 「호랑이부분 안무섭고 어색하다. 어렵지도 않고」 → 걷는 그림을 억지로 움직이지 않고, 원본 두 자세만 씀)
# (그림 번호, 털의 밝기, 얼굴 · 이빨의 밝기, 청년의 밝기, 눈빛). 눈 EYE 는 (가로, 세로, 반지름) = 그림에 대한 비율
LOOK = [(0, 1, 1.15, 1, .8), (0, .1, .3, .45, 1), (1, .5, .8, .8, .9), (0, .95, 1.25, 1, .8)]
EYE = [(.399, .239, .0085), (.558, .247, .0085)]
def tiger(p1, p2, tall=640):
    from PIL import ImageDraw
    P = [mask(p) for p in (p1, p2)]; U = P[0][1] | P[1][1]; t, b = span(U, 1); l, r = span(U, 0); s = tall / (b - t)
    for i, (j, fur, face, man, eye) in enumerate(LOOK):
        a0, m = P[j]; h, w = m.shape; a = shade(a0); yy, xx = np.mgrid[:h, :w]; q = Image.new('L', (w, h)); ImageDraw.Draw(q).polygon([(x * w / 900, y * h / 1200) for x, y in MAN], fill=255); q = nd.gaussian_filter(np.asarray(q) / 255., w / 260)
        u, v = (xx - l) / (r - l), (yy - t) / (b - t); f = np.clip(1.5 - np.hypot((u - .47) / .24, (v - .29) / .19), 0, 1); k = (fur + (face - fur) * f) * (1 - q) + man * q; red = np.clip((a[..., 0] - 1.6 * np.maximum(a[..., 1], a[..., 2]) - 8) / 25, 0, 1); a = np.clip(a * (k * (1 - red) + 1.15 * red)[..., None], 0, 255)
        im = cut2(a[t:b, l:r], m[t:b, l:r], s); A = np.asarray(im).copy(); H, W = A.shape[:2]; y, x = np.mgrid[:H, :W]
        for cx, cy, R0 in EYE:
            d = np.hypot(x - cx * W, (y - cy * H) * 1.25) / (R0 * H); o = d < 1; A[o, :3] = (np.array([236, 226, 176]) * eye * (1 - .25 * d[o, None])).astype(np.uint8); A[(d < .36)] = (6, 6, 5, 255)          # 어둠 속에서 되비치는 눈
        im = Image.fromarray(A); im.save(R / f'img/who/chang-t{i}.webp', lossless=True, method=6)
    size({'chang-t0': {'w': round(im.width / im.height, 3), 'c': .5, 'neck': .95, 'k': round(TIGER, 3)}}); print(im.size)
def size(S): f = R / 'js/tale.js'; x = f.read_text(); old = json.loads(re.search(r'/\*SIZE\*/(.*?)/\*SIZE\*/', x, re.S).group(1)); old.update(S); f.write_text(re.sub(r'/\*SIZE\*/.*?/\*SIZE\*/', lambda _: '/*SIZE*/' + json.dumps(old) + '/*SIZE*/', x, flags=re.S)); print(S)
def stand(k, p, deg):
    """기운 그림을 통째로 돌려 바로 세움(비틀지 않음). 창귀: 멀리서는 평범한 청년이고 발끝만 바닥에 끌림"""
    a, m = mask(p); i = Image.fromarray(np.dstack([a, m * 255.]).astype(np.uint8)).rotate(-float(deg), Image.BICUBIC, expand=True); A = np.asarray(i).astype(np.float32); m = A[..., 3] > 127; t, b = span(m, 1); l, r = span(m, 0); im = cut2(A[t:b, l:r, :3], m[t:b, l:r], H / (b - t)); im.save(R / f'img/who/{k}.webp', lossless=True, method=6)
    g = np.where(np.asarray(im)[round(.55 * H), :, 3] > 100)[0]; size({k: {'w': round(im.width / H, 3), 'c': round(float(g.mean() / im.width), 3), 'neck': .845, 'k': 1}})
def cut2(a, m, s):
    al = m.astype(np.float32); W, HH = round(m.shape[1] * s), round(m.shape[0] * s); d = lambda v: np.asarray(Image.fromarray(v.astype(np.float32)).resize((W, HH), Image.BOX)); q = d(al); c = np.dstack([d(a[..., i] * al) for i in range(3)]) / np.maximum(q, .02)[..., None]
    z = np.minimum(c[..., 0], c[..., 2]) - c[..., 1] > 8; c[z] = c[z][:, 1:2]; M = q > .5; o = np.clip(c, 0, 255) * M[..., None]; c = np.asarray(Image.fromarray(o.astype(np.uint8)).quantize(96, dither=0).convert('RGB')).copy(); v = o[..., 0] > 1.6 * np.maximum(o[..., 1], o[..., 2]) + 10; c[v] = (np.round(o[v] / 12) * 12).astype(np.uint8); return Image.fromarray(np.dstack([c, M.astype(np.uint8) * 255]))
if __name__ == '__main__' and sys.argv[1] == 'tiger': tiger(*sys.argv[2:4])
elif __name__ == '__main__' and sys.argv[1] == 'stand': stand(*sys.argv[2:5])
elif __name__ == '__main__': main(*sys.argv[1:4], *map(float, sys.argv[4:5]))
