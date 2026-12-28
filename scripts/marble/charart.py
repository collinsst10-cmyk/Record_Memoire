# 새 직업 그림판 한 장을 게임 그림 여섯 장으로 자름
#   python scripts/marble/charart.py {직업 id} {그림판.png}   →  assets/marble/characters/{id}/{full,joy,sad,portrait,token,token-back}.webp
#   python scripts/marble/charart.py --ref {폴더}              →  그림을 만들 때 함께 넣을 참고 그림 두 장
#   python scripts/marble/charart.py --test                   →  지금 있는 직업으로 그림판을 만들어 다시 잘라 원본과 견줌(파일은 안 바꿈)
# 그림판: 정사각형, 분홍(#FF00FF) 바탕, 가로 3 × 세로 2. 윗줄 전신 · 기쁨 · 슬픔 / 아랫줄 상반신 · 말 앞 · 말 뒤
# 자른 뒤: seatart.py 로 자리 색 옷을 굽고, assets.js 의 DRAWN 으로 이름을 옮기고 LEND 에서 뺌
import os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/marble/characters')
CELLS = ('full', 'joy', 'sad', 'portrait', 'token', 'token-back')
PINK = (255, 0, 255)
OLD = ('architect', 'investor', 'traveler', 'strategist')


def cut(im):
    """바탕을 지운 RGBA(0~1). 바탕색은 가장자리에서 잼. 가장자리 두세 점만 반투명으로 풀고 바탕색 물을 뺌"""
    p = np.asarray(im.convert('RGB'), float) / 255; edge = np.concatenate([p[:4].reshape(-1, 3), p[-4:].reshape(-1, 3), p[:, :4].reshape(-1, 3), p[:, -4:].reshape(-1, 3)]); b = np.median(edge, 0)
    far = np.linalg.norm(p - b, axis=-1); rb = np.minimum(p[..., 0], p[..., 2]); kb = min(b[0], b[2]) - b[1]
    if kb > .5:  # 분홍 바탕: 그늘져 어두워진 분홍도 바탕으로 봄
        key = np.clip((rb - p[..., 1]) / kb, 0, 1); bg = (key > .82) | ((rb > .2) & ((rb - p[..., 1]) / np.maximum(rb, .01) > .82) & (abs(p[..., 0] - p[..., 2]) < .16))
    else: key = np.clip(1 - far / .28, 0, 1); bg = far < .07
    lab, _ = nd.label(bg); size = np.bincount(lab.ravel()); ok = size >= (4 if kb > .5 else 30); ok[0] = False; bg = ok[lab]
    if kb <= .5: rim = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]])); flat = nd.mean(far, lab, np.arange(len(size))) < .03; bg &= np.isin(lab, rim) | (flat & (size > 400))[lab]  # 회색 바탕은 옷 색과 겹칠 수 있어, 바깥과 이어진 곳과 다리 사이처럼 크고 고른 곳만
    band = nd.binary_dilation(bg, iterations=max(2, round(p.shape[0] / 900))); a = np.where(bg, 0, np.where(band, 1 - key, 1)); a[a < .04] = 0
    rgb = np.where((band & (a > 0))[..., None], (p - (1 - a[..., None]) * b) / np.maximum(a, .25)[..., None], p)
    if kb > .5:  # 가장자리 가까이에 남은 분홍 물 빼기
        near = nd.binary_dilation(bg, iterations=max(4, round(p.shape[0] / 350))) & (rb > p[..., 1] * 1.9) & (abs(p[..., 0] - p[..., 2]) < .12) & (rb > .3); rgb[near, 0] = rgb[near, 2] = np.minimum(rgb[near, 0], rgb[near, 1] * 1.25)
    return np.dstack([np.clip(rgb, 0, 1), a])


def split(q):
    """덩어리마다 가운데가 든 칸에 나눠 담음(던진 주사위처럼 떨어진 것도 함께)"""
    H, W = q.shape[:2]; lab, n = nd.label(nd.binary_dilation(q[..., 3] > .3, iterations=2)); size = np.bincount(lab.ravel(), minlength=n + 1); mid = nd.center_of_mass(lab > 0, lab, range(1, n + 1)); out = {}
    for k, name in enumerate(CELLS):
        r, c = divmod(k, 3); ids = [i + 1 for i, (y, x) in enumerate(mid) if int(y * 2 / H) == r and int(x * 3 / W) == c and size[i + 1] > H * W * 2e-5 and not (y < H * .066 and x < W * .072)]  # 캡컷이 바탕 왼쪽 위에 찍는 Ai 표시는 인물이 아님(원본에는 그대로 둠)
        m = np.isin(lab, ids); ys, xs = np.where(m & (q[..., 3] > .3))
        if not len(ys): raise SystemExit(f'{name} 칸이 비었음')
        y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1; g = q[y0:y1, x0:x1].copy(); g[..., 3] *= m[y0:y1, x0:x1]; out[name] = g
        if (x1 - x0) > W / 3 * 1.12: print(f'  확인: {name} 이 옆 칸과 붙었을 수 있음')
    return out


def place(g, s, cx, bottom, size, top=None):
    """g 를 s 배로 하고, 그림 안의 가로 cx 가 가운데에, 아래 끝이 bottom 에 오게(top 이 있으면 위 끝을 맞춤)"""
    h, w = g.shape[:2]; pre = np.dstack([g[..., :3] * g[..., 3:], g[..., 3]]); nw, nh = max(1, round(w * s)), max(1, round(h * s))
    big = np.dstack([np.asarray(Image.fromarray(pre[..., i].astype('float32')).resize((nw, nh), Image.LANCZOS)) for i in range(4)])
    W, H = size; out = np.zeros((H, W, 4)); x = round(W / 2 - cx * s); y = top if top is not None else bottom - nh
    ax, ay, bx, by = max(0, x), max(0, y), min(W, x + nw), min(H, y + nh); out[ay:by, ax:bx] = big[ay - y:by - y, ax - x:bx - x]
    a = np.clip(out[..., 3:], 0, 1); return Image.fromarray((np.dstack([np.clip(out[..., :3] / np.maximum(a, 1e-3), 0, 1), a]) * 255).round().astype('uint8'), 'RGBA')


def foot(g, part):  # 아래쪽 part 만큼의 좌우 끝 가운데 = 받침(또는 두 발)의 가운데
    xs = np.where((g[-max(2, round(g.shape[0] * part)):, :, 3] > .5).any(0))[0]; return (xs[0] + xs[-1] + 1) / 2


def bake(c):
    f = c['full']; s = 1061 / f.shape[0]; out = {'full': place(f, s, foot(f, .055), 1141, (800, 1200))}
    for k in ('joy', 'sad'):  # 전신과 같은 배율. 든 팔 · 물건이 넘칠 때만 줄임
        g = c[k]; cx = foot(g, .055); t = min(s, 1081 / g.shape[0], 392 / max(cx, g.shape[1] - cx)); out[k] = place(g, t, cx, 1141, (800, 1200))
        if t < s * .93: print(f'  확인: {k} 가 전신보다 {round((1 - t / s) * 100)}% 작아짐')
    if s < .85: g, t = f, s * 1.35; out['portrait'] = place(g, t, foot(g, .055), 0, (640, 640), top=39)  # 그림이 충분히 크면 지금 네 명처럼 전신에서 자름
    else: g = c['portrait']; xs = np.where(g[: g.shape[0] // 2, :, 3].sum(0) > 2)[0]; out['portrait'] = place(g, 601 / g.shape[0], (xs[0] + xs[-1] + 1) / 2, 640, (640, 640))
    for k in ('token', 'token-back'): g = c[k]; out[k] = place(g, 464 / g.shape[0], foot(g, .06), 540, (640, 640))
    return out


def sheet(char, side=2048, bg=PINK):
    """지금 있는 직업으로 만든 그림판(참고 그림 · 시험)"""
    W = Image.new('RGB', (side, side), bg); cw, ch = side / 3, side / 2
    for k, name in enumerate(CELLS):
        im = Image.open(f'{ROOT}/{char}/{name}.webp').convert('RGBA'); im = im.crop(im.getchannel('A').point(lambda v: 255 * (v > 8)).getbbox())
        s = ch * .9 / 1062 if k < 3 else ch * .8 / im.height if k > 3 else cw * .86 / im.width; im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
        r, c = divmod(k, 3); W.paste(im, (round((c + .5) * cw - im.width / 2), round((r + .95) * ch - im.height)), im)
    return W


def main(a):
    if a[:1] == ['--ref']:
        sheet('strategist').save(f'{a[1]}/참고1-그림판.png'); L = Image.new('RGB', (2400, 1000), PINK)
        for i, c in enumerate(OLD): im = Image.open(f'{ROOT}/{c}/full.webp').convert('RGBA').resize((600, 900), Image.LANCZOS); L.paste(im, (i * 600, 60), im)
        return L.save(f'{a[1]}/참고2-네명.png')
    if a[:1] == ['--test']:
        for c in OLD:
            made = bake(split(cut(sheet(c)))); row = []
            for k in CELLS:
                o, m = (np.asarray(i.convert('RGBA'), float) / 255 for i in (Image.open(f'{ROOT}/{c}/{k}.webp'), made[k])); A, B = o[..., 3] > .5, m[..., 3] > .5; row.append(f'{k} {(A & B).sum() / (A | B).sum():.3f}')
            print(c, ' · '.join(row))
        return
    char, src = a; d = f'{ROOT}/{char}'; os.makedirs(d, exist_ok=True)
    for k, im in bake(split(cut(Image.open(src)))).items(): im.save(f'{d}/{k}.webp', quality=90, method=6); print(' ', k, im.size, im.getbbox())


if __name__ == '__main__': main(sys.argv[1:])
