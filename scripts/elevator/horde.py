"""심야 승강기 — 36 달려오는 떼(캐릭터팀 7). 어른 주민 그림을 잿빛으로 죽이고 입을 벌림. 캐릭터팀 4 의 dead.py 를 이 떼에 맞춘 것.
  python3 scripts/elevator/horde.py <오려 낸 사람 그림 폴더> → assets/elevator/img/who/z-이름.webp(달려올 때, 피 없음) · z-이름-o.webp(유리에 토한 뒤, 입가와 가슴에 피)"""
import os, sys, numpy as np
from PIL import Image
from scipy import ndimage as nd
P = sys.argv[1].rstrip("/") + "/"; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "assets", "elevator", "img", "who") + "/"
# eyes (x, y, 가로, 세로), mouth (x, y, 가로, 세로), 320점 좌표
S = {
 "dad":     dict(face=(50, 33, 15, 21), eyes=[(43, 29, 5, 4.2), (57, 29, 5, 4.2)], mouth=(50, 44, 7, 8), hair=(34, 66, 17, 12, 4)),
 "florist": dict(face=(51, 33, 15, 21), eyes=[(44, 29.5, 5, 4.2), (58, 29.5, 5, 4.2)], mouth=(52, 45, 6.5, 8.5), hair=(35, 66, 17, 20, 6)),
 "grandpa": dict(face=(60, 41, 16, 21), eyes=[(53, 35, 5, 4), (67, 35, 5, 4)], mouth=(60, 54, 7, 8.5)),
 "coats":   dict(face=(76, 32, 15, 21), eyes=[(69, 28.5, 5, 4.2), (83, 28.5, 5, 4.2)], mouth=(76, 43.5, 7, 8), hair=(60, 92, 17, 12, 7)),
}
def noise(h, w, r, *k):
    return sum(nd.zoom(r.random((h // s + 2, w // s + 2)), s, order=1)[:h, :w] * v for s, v in k) / sum(v for _, v in k)
def ell(yy, xx, e, p=2): return (np.abs((xx - e[0]) / e[2]) ** p + np.abs((yy - e[1]) / e[3]) ** p)
def dead(n):
    s = S[n]; im = Image.open(P + n + ".png").convert("RGBA"); W, H = im.size; g = np.asarray(im.resize((W // 2, H // 2), 0)).astype(float); c, al = g[..., :3] / 255, g[..., 3] / 255
    h, w = al.shape; yy, xx = np.mgrid[:h, :w]; r = np.random.default_rng(sum(map(ord, n))); m = al > .5
    L = c @ [.3, .59, .11]; mx, mn = c.max(-1), c.min(-1); sat = (mx - mn) / np.maximum(mx, .02)
    skin = m & (c[..., 0] > c[..., 1] * 1.06) & (c[..., 1] > c[..., 2] * 1.02) & (L > .28) & (sat > .14)
    if s.get("face"):
        f = ell(yy, xx, s["face"]) < 1.35; skin |= f & (L > .22) & (c[..., 0] > c[..., 2] * 1.05)
    if n.startswith(("grin", "granny")): skin &= (yy < 72) | nd.binary_dilation((sat > .33) & skin, iterations=1) & ((np.abs(xx - w / 2) > w * .3))
    if n.startswith("hand"): skin = m & (c[..., 0] > c[..., 1]) & (L > .2) & ~((c[..., 0] > c[..., 1] * 1.7))
    skin = nd.binary_closing(skin, iterations=1) & m; sk = skin.astype(float)
    # 색: 살 = 잿빛 · 얼룩, 옷 = 바랜 색
    o = np.empty_like(c); q = np.clip((L - .12) / .72, 0, 1) ** 1.35; blot = noise(h, w, r, (11, 1), (5, .8), (2, .5))
    ash = (np.array([.05, .055, .06]) + q[..., None] * np.array([.5, .515, .47])) * (.95 + .55 * blot)[..., None]
    vein = np.abs(noise(h, w, r, (9, 1), (4, .6)) - .5) < .012; ash[vein & skin] *= [.72, .74, .8]
    cloth = (L[..., None] * .75 + c * .25) * .95 * np.array([.98, 1, .97])
    grime = noise(h, w, r, (23, 1), (9, 1), (3, .7)); k = np.clip((grime - .5) * 5, 0, 1) * (.35 + .5 * yy / h); cloth *= (1 - .72 * k)[..., None]; cloth += (k * .035)[..., None] * np.array([1, .72, .4])
    drip = nd.gaussian_filter1d((r.random((1, w)) > .8).astype(float), .6, axis=1) * np.clip(noise(h, w, r, (31, 1)) * 2 - .8, 0, 1); cloth *= (1 - .5 * drip)[..., None]
    o = np.where(skin[..., None], ash, cloth)
    # 빛: 위에서만. 몸의 둥근 정도를 가장자리 거리로 어림
    d = nd.distance_transform_edt(np.pad(m, 1))[1:-1, 1:-1]; z = nd.gaussian_filter(np.sqrt(np.minimum(d, 26)), 2.2); gy, gx = np.gradient(z)
    up = np.clip(.62 + (1 if not n.startswith("ceil") else .3) * gy * 1.5, .18, 1.35); side = np.clip(1.12 - np.abs(gx) * 1.1, .4, 1.12)
    fall = np.interp(yy / h, [0, .2, .45, .8, 1], [1.2, 1.15, .98, .66, .5]) if not n.startswith(("hand", "ceil")) else np.ones((h, w))
    o *= (up * side * fall)[..., None]
    if s.get("face"):                                  # 얼굴: 볼 · 턱 밑을 파고 이마만 밝게
        fx, fy, a, b = s["face"]; v = 1 if not n.startswith("ceil") else -1; t = (yy - fy) / b * v; u = np.abs(xx - fx) / a; f = ell(yy, xx, s["face"]) < 1.3
        sh = np.clip(1.28 - .28 * t - .5 * np.clip(u - .35, 0, 1) - .55 * np.exp(-((u - .62) ** 2 / .035 + (t - .38) ** 2 / .06)), .2, 1.5); o = np.where((f & skin)[..., None], o * sh[..., None], o)
    for e in s.get("dent", []): o *= (1 - .62 * np.exp(-ell(yy, xx, e) * .9) * f)[..., None]
    if s.get("dent"):                                  # 얼굴 없음: 안쪽에서 밀어낸 듯 세로로 당겨진 살
        fx = s["face"][0]; o *= np.where(f & skin & (np.sin((xx - fx) * 1.55 + np.sin(yy * .3) * .9) > .82), .72, 1)[..., None]
    # 눈: 검은 구멍이나 흰 점이 아니라 흐려진 눈동자 · 붉은 눈꺼풀 · 꺼진 눈두덩(콜린스 「너무 만화같다」)
    for i, (ex, ey, ea, eb) in enumerate(s["eyes"]):
        q2 = ell(yy, xx, (ex, ey, ea * 1.25, eb * 1.5)); o *= (1 - .72 * np.exp(-q2 * 1.1))[..., None]
        ball = ell(yy, xx, (ex, ey + .3, 3.4, 1.7)) < 1; o[ball] = np.array([.36, .35, .3]) * (.7 + .5 * noise(h, w, r, (2, 1)))[ball][:, None]
        o[ell(yy, xx, (ex + (.4 if i else -.2), ey, 1.5, 1.5)) < 1] = [.2, .21, .21]; o[int(round(ey)), int(round(ex))] = [.05, .05, .055]
        lid = (ell(yy, xx, (ex, ey + .3, 4.4, 2.8)) < 1) & ~ball; o[lid & (yy > ey)] = o[lid & (yy > ey)] * .5 + np.array([.13, .045, .04]) * .6
    # 입: 턱이 처져 벌어진 모양. 가장자리는 부드럽게 어두워지고 윗니만 흐리게
    mx0, my0, ma, mb = s["mouth"]; wv = noise(h, w, r, (4, 1), (2, .5)); t = (yy - my0) / mb; q2 = ((xx - mx0) / (ma * (.62 + .2 * np.clip(-t, 0, 1)))) ** 2 + t ** 2 + (wv - .5) * .55
    o *= np.where(q2 < 2.2, np.clip(.22 + (q2 - .8) * .56, .12, 1), 1)[..., None]; hole = q2 < .95; o[hole] = (np.array([.05, .02, .018]) * np.clip(1.2 - np.abs(t) * .7, .3, 1.2)[..., None])[hole]
    th = hole & (t < -.52) & ((xx - int(mx0)) % 3 != 0); o[th] = np.array([.12, .1, .075]) * (.6 + .6 * wv)[th][:, None]
    if s.get("grin"):                                  # 귀밑까지 올라간 입, 상처는 없다
        gx0, gy0, ga, gb = s["grin"]; u = (xx - gx0) / ga; top = gy0 - 7.5 * u ** 2 + 1; bot = top + gb * np.clip(1 - u ** 2, 0, 1) ** .6; M = (np.abs(u) < 1) & (yy >= top) & (yy <= bot)
        o *= np.where(nd.binary_dilation(M, iterations=2) & ~M, .42, 1)[..., None]; o[M] = [.02, .015, .015]
        tw = np.array([.6, .57, .45]); mid = (top + bot) / 2; T = M & nd.binary_erosion(M) & (np.abs(yy - mid) > .5) & (xx % 3 != 0); o[T] = (tw * (.62 + .5 * noise(h, w, r, (3, 1)))[..., None] * np.clip(1.1 - np.abs(u) * .7, .2, 1)[..., None])[T]
    if s.get("hair"):                                  # 젖어 얼굴에 붙은 머리카락
        x0, x1, y0, ln, sd = s["hair"]; rr = np.random.default_rng(sd + 5); tone = .3 if n.startswith("granny") else .02
        for i in range(9):
            x = rr.uniform(x0, x1); far = abs(x - (x0 + x1) / 2) / ((x1 - x0) / 2); q3 = int(ln * (.45 + 1.7 * far ** 2) * rr.uniform(.6, 1.35)); yb = y0 - 4 + far * 3
            for t in range(q3):
                X = int(round(x + np.sin(t * .22 + i) * .9)); Y = int(yb + t)
                if 0 <= X < w and Y < h and al[Y, X] > .5: o[Y, X] = np.array([tone, tone * 1.02, tone]) * rr.uniform(.6, 1.1) + .01
    def save(o, name):
        out = np.dstack([np.clip(o, 0, 1) ** .95 * 255, al * 255]).round().astype(np.uint8); R = Image.fromarray(out, "RGBA").resize((w * 2, h * 2), 0); R.crop((0, 0, W, H)).save(OUT + name + ".webp", lossless=True)
    o = np.where(o > .27, .27 + (o - .27) * .28, o); o = np.minimum(o, .35)          # 이마 · 셔츠가 하얗게 뜨지 않게
    save(o, "z-" + n)
    # 토한 뒤: 입에서 턱 · 목 · 가슴으로 흘러내린 검붉은 피
    R0 = np.array([.2, .014, .014]); wob = noise(h, w, r, (7, 1), (3, .6))
    for x in range(int(mx0 - ma * 1.7), int(mx0 + ma * 1.7)):
        u = min(1, abs(x - mx0) / (ma * 1.7)); ln = int((62 * (1 - u) ** 1.3 + 6) * r.uniform(.35, 1.15)); top = int(my0 + (mb * .1 if u < .36 else mb * (.55 + u)))
        for y in range(top, min(h, top + ln)):
            if 0 <= x < w and al[y, x] > .5: k = (1 - (y - top) / ln) ** .45 * (.7 + .5 * wob[y, x]); o[y, x] = o[y, x] * (1 - min(1, k * 1.15)) + R0 * (.55 + .9 * wob[y, x]) * min(1, k * 1.15)
    o[hole] = o[hole] * .5 + np.array([.09, .006, .006]); save(o, "z-" + n + "-o")
if __name__ == "__main__":
    for n in S: dead(n); print(n)
