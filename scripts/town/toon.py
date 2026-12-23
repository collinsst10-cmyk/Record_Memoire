"""구운 자료(색 · 빛 · 방향 · 깊이 · 재질 번호)를 손그림처럼 칠함: 두 단계 그늘 + 안쪽은 제 색보다 짙은 선, 바깥은 굵은 밤색 선."""
import numpy as np, OpenEXR
from PIL import Image
GROUND = 99
INK = np.array([74, 47, 42], np.float32) / 255


def grow(m, r):
    """동그랗게 r 픽셀 부풀림"""
    o = m.copy()
    for dy in range(-r, r + 1):
        for dx in range(-r, r + 1):
            if (dx or dy) and dx * dx + dy * dy <= r * r + .5:
                a = np.roll(m, (dy, dx), (0, 1)); o |= a
    return o


def paint(exr, out):
    P = {p.name().split('.')[-1]: [v.pixels for v in p.channels.values()] for p in OpenEXR.File(exr).parts}
    one = lambda n: (P[n][0] if P[n][0].ndim == 2 else P[n][0][..., 0]).astype(np.float32); rgb = lambda n: (P[n][0] if P[n][0].ndim == 3 else np.stack(P[n], -1)).astype(np.float32)
    col, li, nor, z, idx = rgb('Diffuse Color'), one('Diffuse Direct'), rgb('Normal'), np.minimum(one('Depth'), 1e4), np.round(one('Material Index'))
    col = np.clip(col, 0, 1); col = np.where(col <= .0031308, col * 12.92, 1.055 * col ** (1 / 2.4) - .055)
    ground = idx == GROUND; empty = idx < 50; obj = ~(ground | empty)
    t = np.clip((li - .15) / .08, 0, 1)[..., None]; hi = np.clip((li - .955) / .025, 0, 1)[..., None]
    shade = col * np.array([.86, .79, .87], np.float32)
    c = shade + (col - shade) * t; c = c + (1 - c) * .13 * hi
    # 선
    def nb(f):   # 오른쪽 · 아래 이웃과의 차이
        a = np.zeros(idx.shape, bool); a[:, :-1] |= f((slice(None), slice(None, -1)), (slice(None), slice(1, None))); a[:-1] |= f((slice(None, -1),), (slice(1, None),)); return a
    outer = nb(lambda a, b: obj[a] != obj[b])
    dz = np.zeros_like(z); dz[1:-1, 1:-1] = np.maximum(np.abs(2 * z[1:-1, 1:-1] - z[1:-1, :-2] - z[1:-1, 2:]), np.abs(2 * z[1:-1, 1:-1] - z[:-2, 1:-1] - z[2:, 1:-1])); far = (dz > .16) & obj
    inner = (nb(lambda a, b: idx[a] != idx[b]) | nb(lambda a, b: (nor[a] * nor[b]).sum(-1) < .35) | (dz > .045)) & obj
    nl = grow(idx >= 300, 2); inner &= ~nl; far &= ~nl
    line = c * .42 + INK * .25
    c = np.where(grow(inner, 1)[..., None], line, c); c = np.where(grow(far, 1)[..., None], c * .25 + INK * .75, c)
    o = grow(outer, 3); a = np.where(obj | o, 1., 0.); c = np.where(o[..., None], INK, c)
    sh = ground & ~o & (li < .3); a = np.where(sh, .30, a); c = np.where(sh[..., None], np.array([.13, .16, .26]), c)
    h, w = a.shape; p = np.concatenate([c * a[..., None], a[..., None]], -1).reshape(h // 2, 2, w // 2, 2, 4).mean((1, 3)); p[..., :3] /= np.maximum(p[..., 3:], 1e-4)
    Image.fromarray((np.clip(p, 0, 1) * 255 + .5).astype(np.uint8), 'RGBA').save(out)
