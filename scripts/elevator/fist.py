"""심야 승강기 - 막은 괴물이 주먹으로 창을 치는 그림(화면팀 5, 콜린스 2026-12-31 「주먹이 아니고 손바닥이면 어색하지」)
주먹 그림(420-2)을 오려 그 괴물의 살빛에 맞추고, 괴물 자기 팔의 팔꿈치 아래를 들어 올려 주먹까지 이음. 팔은 어깨부터 이어진 한 장의 그림.
  python3 scripts/elevator/fist.py <420-2.png>   ->  assets/elevator/img/bang/<이름>-{up,hit,head}.webp , fist.webp(자국 모양)
한 장의 크기와 얼굴 가운데는 모두 같음(SIZE, C). 얼굴 폭 = U 점. 주먹은 화면 왼쪽, 반대쪽은 js/bang.js 가 뒤집어 씀"""
import os, sys
import numpy as np
from PIL import Image, ImageFilter
R = os.path.join(os.path.dirname(__file__), '../../assets/elevator/img/')
U, SIZE, C = 150, (780, 1330), (500, 215)
# c 얼굴 가운데 · w 얼굴 폭 · e 팔꿈치 · h 손목(소매 끝) · r 팔 반 너비 · sleeve 소매가 있으면 True · fx 주먹 자리(얼굴 폭의 배수) · tint 살빛 · top 소매 팔의 밝기
LOOK = {
    'park-x-z': dict(src='pounce/park-x-z', c=(98, 62), w=78, e=(21, 232), h=(18, 334), r=17, sleeve=True, top=2.3, fx=-1.98, tint=(146, 148, 141), hand=386),
    'grin-z': dict(src='pounce/grin-z', c=(100, 60), w=74, e=(19, 232), h=(18, 334), r=16, sleeve=True, fx=-1.98, tint=(148, 150, 144), hand=388),
    'guard-x-z': dict(src='pounce/guard-x-z', c=(102, 58), w=76, e=(21, 232), h=(20, 336), r=17, sleeve=True, top=2.3, fx=-1.98, tint=(138, 141, 135), hand=388),
    'crawl-reach': dict(src='who/crawl-reach', c=(180, 95), w=118, e=(28, 352), h=(78, 512), r=33, sleeve=False, fx=-1.68, tint=(150, 158, 150), hand=640),
}
arr = lambda im: np.asarray(im.convert('RGBA')).astype(np.float32)
img = lambda a: Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGBA')
ss = lambda v: np.clip(v, 0, 1) ** 2 * (3 - 2 * np.clip(v, 0, 1))
Y, X = np.mgrid[0:SIZE[1], 0:SIZE[0]].astype(np.float32)

def cut(path):
    """초록 배경을 빼고 검은 테두리 선만큼 깎음"""
    a = arr(Image.open(path)); a[:200, :200, 3] = 0; r, g, b = a[..., 0], a[..., 1], a[..., 2]
    m = ((g - np.maximum(r, b)) < 40) & (a[..., 3] > 0); m[:200, :200] = False
    al = Image.fromarray((m * 255).astype(np.uint8)).resize((416, 624), Image.LANCZOS).filter(ImageFilter.MinFilter(5)).filter(ImageFilter.GaussianBlur(1.1))
    a[..., 1] = np.minimum(g, np.maximum(r, b)); s = arr(img(a).resize((416, 624), Image.LANCZOS)); s[..., 3] = np.asarray(al)
    return s

def sample(a, x, y):
    h, w = a.shape[:2]; p = a.copy(); p[..., :3] *= p[..., 3:] / 255; x0, y0 = np.floor(x).astype(int), np.floor(y).astype(int); fx, fy = (x - x0)[..., None], (y - y0)[..., None]
    def at(i, j): ok = (i >= 0) & (i < w) & (j >= 0) & (j < h); return p[np.clip(j, 0, h - 1), np.clip(i, 0, w - 1)] * ok[..., None]
    o = (at(x0, y0) * (1 - fx) + at(x0 + 1, y0) * fx) * (1 - fy) + (at(x0, y0 + 1) * (1 - fx) + at(x0 + 1, y0 + 1) * fx) * fy
    return o          # 알파를 곱해 둔 값

over = lambda d, s: s + d * (1 - s[..., 3:] / 255)

def limb(a, p0, p1, r, q0, q1, w0, w1, cap=.0):
    """그림 a 의 팔 p0→p1(반 너비 r)을 q0→q1(반 너비 w0→w1)로 옮겨 그림. cap 팔꿈치 쪽을 둥글게 넘김"""
    p0, p1, q0, q1 = (np.array(v, np.float32) for v in (p0, p1, q0, q1)); d = q1 - q0; L = np.hypot(*d); d /= L; n = np.array([-d[1], d[0]]); e = p1 - p0; l = np.hypot(*e); e /= l; m = np.array([-e[1], e[0]])
    s = ((X - q0[0]) * d[0] + (Y - q0[1]) * d[1]) / L; t = (X - q0[0]) * n[0] + (Y - q0[1]) * n[1]; w = w0 + (w1 - w0) * np.clip(s, 0, 1); k = -t / w * r          # 뒤집어 접히므로 좌우도 바뀜
    u = np.where(s < 0, 0, s); o = sample(a, p0[0] + e[0] * u * l + m[0] * k, p0[1] + e[1] * u * l + m[1] * k)
    edge = np.where(s < 0, 1 - ss((np.hypot(s * L, t) - w0 * .82) / (w0 * .22)), 1 - ss((np.abs(t) - w * .93) / (w * .12))); return o * (edge * (s <= 1))[..., None]

def make(name, F):
    K = LOOK[name]; a = arr(Image.open(R + K['src'] + '.webp')); h, w = a.shape[:2]; cx, cy = K['c']; e, wr, r = np.array(K['e'], np.float32), np.array(K['h'], np.float32), K['r']
    # 살빛: 주먹의 밝기만 두고 색은 그 괴물의 것으로
    f = F.copy(); lum = f[..., :3].mean(-1); q = np.clip(lum / 150, 0, 1.45) ** 1.35; f[..., :3] = np.array(K['tint'])[None, None] * q[..., None]
    fx, fy = K['fx'], -.12; out = {}
    body = a.copy(); yy, xx = np.mgrid[0:h, 0:w].astype(np.float32); d = (wr - e) / np.hypot(*(wr - e)); al = (xx - e[0]) * d[0] + (yy - e[1]) * d[1]; ac = np.abs(-(xx - e[0]) * d[1] + (yy - e[1]) * d[0])
    gone = (al > 0) & (np.hypot(al, ac) > r * .8) & (ac < r * (1.12 if K['sleeve'] else 1.5)); gone |= (yy > wr[1] - 6) & (xx < (44 if K['sleeve'] else 122)) & (yy < K['hand']); gone |= K['sleeve'] & (yy > e[1] + r) & (xx < 9) | (not K['sleeve']) & (yy > 522) & (xx < 200); body[..., 3] *= 1 - gone
    for mode in ('up', 'hit', 'head'):
        z = (1 if mode == 'head' else .86) * U / K['w']; oy = 0 if mode == 'head' else -.05 * U
        P = lambda p: ((p[0] - cx) * z + C[0], (p[1] - cy) * z + C[1] + oy)
        o = sample(body, (X - C[0]) / z + cx, (Y - C[1] - oy) / z + cy)
        rad = np.hypot(X - C[0], Y - C[1] - oy) / U * (1 if mode == 'head' else 1.1); dk = np.interp(rad, [.55, 1.35, 2.3], [0, .42, .84])          # 얼굴에서 멀수록 어둠에 묻힘(bang.js 의 body 와 같음)
        o[..., :3] = o[..., :3] * (1 - dk[..., None]) * (.8 if mode != 'head' else 1) + np.array([3, 5, 6]) * (dk * o[..., 3] / 255)[..., None]
        size = .92 if mode != 'up' else .7; Fx, Fy = C[0] + (fx + (.3 if mode == 'up' else 0)) * U, C[1] + (fy - (.42 if mode == 'up' else 0)) * U; E = P(e)
        k = size * U / 270; W0 = np.array([181., 452.]); M = np.array([211., 262.]); wrist = np.array([Fx, Fy]) + (W0 - M) * k; v = np.array(E) - wrist; ang = np.clip(np.arctan2(-v[0], v[1]) * -1, -.7, .7) * .85          # 주먹은 팔 쪽으로 조금 기욺
        ca, sa = np.cos(ang), np.sin(ang); wrist = np.array([Fx, Fy]) + np.array([(W0 - M)[0] * ca + (W0 - M)[1] * sa, -(W0 - M)[0] * sa + (W0 - M)[1] * ca]) * k; n = np.hypot(*(np.array(E) - wrist)); dr = (wrist - np.array(E)) / n
        hw = 74 * k * (1.28 if K['sleeve'] else 1.08); arm = limb(a, e, wr, r, E, wrist + dr * (0 if K['sleeve'] else 6), r * z * 1.08, hw)
        s = np.clip(((X - E[0]) * dr[0] + (Y - E[1]) * dr[1]) / n, 0, 1); lit = (.3 + .5 * ss(s)) if K['sleeve'] else (.24 + .58 * ss(s)); arm[..., :3] *= (lit * (1 if mode != 'up' else .62) * K.get('top', 1.25 if K['sleeve'] else 1))[..., None]
        gx, gy = X - Fx, Y - Fy; fi = sample(f, (gx * ca - gy * sa) / k + M[0], (gx * sa + gy * ca) / k + M[1]); down = ((gx * sa + gy * ca) / k + M[1]); fi *= (1 - ss((down - (500 if K['sleeve'] else 470)) / (20 if K['sleeve'] else 110)))[..., None]
        fi[..., :3] *= ((.9 if mode != 'up' else .5) * (1 - .5 * ss((down - 380) / 130)))[..., None]
        o = over(over(o, fi), arm) if K['sleeve'] else over(over(o, arm), fi)          # 소매는 손목을 덮고, 맨팔은 손목 안으로 이어짐
        A = o[..., 3:] / 255; o[..., :3] = np.where(A > .01, o[..., :3] / np.maximum(A, .01), 0); out[mode] = img(o); print(name, mode, 'fist', round((Fx - C[0]) / U, 3), round((C[1] - Fy) / U, 3))
    return out

if __name__ == '__main__':
    F = cut(sys.argv[1]); os.makedirs(R + 'bang', exist_ok=True); s = img(F).crop((60, 100, 360, 470)); s.resize((150, 185), Image.LANCZOS).save(R + 'bang/fist.webp', quality=88)
    for n in sys.argv[2:] or LOOK:
        for m, i in make(n, F).items(): i.save(R + f'bang/{n}-{m}.webp', quality=86, alpha_quality=90)
