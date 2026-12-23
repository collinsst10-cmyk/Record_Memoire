"""도시 견본의 건물 · 소품 · 주민 모형 (모두 직접 만든 모양)."""
import math, random
from mathutils import Vector, noise
from kit import Model, mat, M, TOON

PAL = {
    'cream': dict(col='#f3e3c0', var=.05, bump=.25), 'butter': dict(col='#f6d27c', var=.05, bump=.2), 'pink': dict(col='#f4bfae', var=.05, bump=.2),
    'mint': dict(col='#bfe0cc', var=.05, bump=.2), 'white': dict(col='#f7f1e4', var=.03),
    'stone': dict(col='#c6bcae', isl=.14, var=.08, bump=.35, hue=.02), 'stoneD': dict(col='#8d8794', isl=.14, var=.08, bump=.35, hue=.02), 'sand': dict(col='#dcc79a', isl=.12, var=.07, bump=.3),
    'wood': dict(col='#a9713d', isl=.16, var=.10, bump=.2, bscale=14), 'woodD': dict(col='#74472a', isl=.12, var=.10, bump=.2, bscale=14), 'woodL': dict(col='#d9a765', isl=.14, var=.08, bump=.15),
    'navy': dict(col='#2f62b0', isl=.20, hue=.018, rough=.42, coat=.25), 'orange': dict(col='#ee7a35', isl=.20, hue=.018, rough=.5, coat=.12), 'teal': dict(col='#27a59a', isl=.20, hue=.018, rough=.45, coat=.2),
    'rose': dict(col='#e8587a', isl=.18, hue=.015, rough=.45, coat=.2), 'violet': dict(col='#8b62c9', isl=.18, hue=.02, rough=.45, coat=.2), 'straw': dict(col='#e6b94f', isl=.22, hue=.015, bump=.4),
    'gold': dict(col='#ffc22e', rough=.28, metal=.55, var=.03, coat=.4), 'iron': dict(col='#4b5064', rough=.4, metal=.4), 'red': dict(col='#e2403c', rough=.5), 'cloth': dict(col='#fff3dc', rough=.8, var=.04),
    'butterF': dict(col='#ffd34d', rough=.8, var=.04), 'glow': dict(col='#ffcf6a', emit=.9, edge=0, dirt=.2, var=.02), 'glass': dict(col='#8fd0ee', rough=.12, coat=1, var=.10, dirt=.3, edge=0),
    'leaf': dict(col='#6cb52e', isl=.24, hue=.03, var=.12, edge=.25, dirt=.8, sss=0), 'leafD': dict(col='#3f8f3a', isl=.22, hue=.03, var=.12, edge=.25, dirt=.8), 'pine': dict(col='#2f8656', isl=.2, hue=.025, edge=.25, dirt=.8), 'blossom': dict(col='#ff9fbd', isl=.16, hue=.02, edge=.2, dirt=.5),
    'spray': dict(col='#d8f4ff', rough=.1, coat=1, edge=0, dirt=0, var=.02, emit=.12), 'water': dict(col='#3fb7e6', rough=.08, coat=1, var=.12, scale=5, edge=0, dirt=.2), 'coffee': dict(col='#6b3d22', rough=.2, coat=.6), 'china': dict(col='#fffaf0', rough=.18, coat=.8, var=.02),
    'yarn': dict(col='#ff7f9f', rough=.85, var=.05, isl=.08, dirt=.9), 'yarnB': dict(col='#6fb2ee', rough=.85, isl=.08, dirt=.9), 'yarnY': dict(col='#ffd255', rough=.85, isl=.08, dirt=.9),
    'skin': dict(col='#ffd2b0', rough=.55, var=.02, edge=.1, dirt=.35, sss=.15), 'hairN': dict(col='#4a2f24', rough=.45, var=.08, edge=.3), 'hairJ': dict(col='#3a2620', rough=.4, var=.08, edge=.3), 'eye': dict(col='#1f1a22', rough=.15, coat=1, edge=0, dirt=0, var=0),
    'blush': dict(col='#ff9c8e', edge=0, dirt=0, var=0), 'shirt': dict(col='#86b4ef', rough=.8, var=.04), 'pants': dict(col='#2c4470', rough=.8), 'cardi': dict(col='#dc3340', rough=.85), 'skirt': dict(col='#fff3df', rough=.85), 'fur': dict(col='#e8c896', rough=.9, var=.06), 'furW': dict(col='#fff6e6', rough=.9), 'vest': dict(col='#2e8f7f', rough=.8),
    'flR': dict(col='#ff4f6d', isl=.1), 'flY': dict(col='#ffd12e', isl=.1), 'flW': dict(col='#fffdf5', isl=.05), 'flP': dict(col='#b887ff', isl=.1), 'soil': dict(col='#8a5a35', isl=.12, bump=.5), 'wheat': dict(col='#f0bf45', isl=.2, hue=.02),
    'bread': dict(col='#d98a3c', rough=.5, var=.12), 'apple': dict(col='#ee3b34', rough=.25, coat=.6, isl=.12), 'orangeF': dict(col='#ff9a24', rough=.4, isl=.1), 'grape': dict(col='#7a4fc4', rough=.3, coat=.4, isl=.1),
}
if TOON:   # 물감처럼 차분하고 따뜻한 색
    for k, c in dict(leaf='#8dbb4c', leafD='#5f9e55', pine='#3f8565', grass='#b3c95f', stone='#b8aa9d', stoneD='#94867f', sand='#e3c48f', wood='#b9773f', woodD='#7d4d33', woodL='#e0b06f', navy='#4f7fc0', orange='#e8804a', teal='#4fae9f', rose='#e8788a',
                     violet='#9c7bcb', cream='#fbeac8', butter='#fbd98a', straw='#f0c457', gold='#fbc23f', water='#5cbce4', blossom='#f7adbf', cloth='#fff5df', red='#e0584e', soil='#a8683f', stoneP='#c9a27a').items():
        PAL.setdefault(k, {})['col'] = c
    PAL.update(tuft=dict(col='#8fb046'), fW=dict(col='#fffdf2'), fY=dict(col='#ffd640'), fR=dict(col='#f26d7f'), fP=dict(col='#b79ae6'), tileA=dict(col='#e2b987'), tileB=dict(col='#d7a873'))
P = lambda n: mat(**PAL[n])


# ---------- 조각 ----------
def gable(m, lx, ly, z, H, tile, wall='cream', flare=.35, size=(.24, .26), seed=1, inset=.22, trim='woodD', gold=False, thick=.055):
    """용마루가 x 방향인 박공지붕. lx, ly = 처마까지의 크기"""
    c = lambda t: H * ((1 - flare) * t + flare * t * t)
    fr = lambda sg: (lambda s, t: (-lx / 2 + s * lx, sg * (ly / 2) * (1 - t), z + c(t)))
    for sg in (-1, 1):
        m.sheet(fr(sg), 2, 8, .07, P('woodD')); m.shingles(fr(sg), size, P(tile), seed + sg, thick)
    out = [(-(ly / 2 + .03) * (1 - t / 8), z + c(t / 8) + .10) for t in range(9)]; inn = [(y * .93, zz - .23) for y, zz in out]
    for x in (-1, 1):
        for sg in (-1, 1):
            m.prism([(sg * -y, zz) for y, zz in out] + [(sg * -y, zz) for y, zz in reversed(inn)], .11, (x * (lx / 2 + .0) - .055, 0, 0), P(trim), rot=(90, 0, 90), bev=.02)
        m.ball(.10 if gold else .085, (x * (lx / 2), 0, z + H + .13), P('gold' if gold else trim))
    n = max(3, round(lx / .3))
    for i in range(n):
        m.cyl(.105, lx / n * 1.12, (-lx / 2 + i * lx / n - .01, 0, z + H + .05), P('gold' if gold else tile), rot=(0, 86, 0), seg=14, bev=.02)
    w = ly / 2 - inset; k = w / (ly / 2)
    g = [(-w, z - .02)] + [(-(ly / 2) * (1 - t), z + c(t) - .05) for t in [1 - k + k * i / 6 for i in range(7)]]
    g = g + [(-y, zz) for y, zz in reversed(g[:-1])]
    m.prism(g, lx - inset * 2.2, (-(lx - inset * 2.2) / 2, 0, 0), P(wall), rot=(90, 0, 90), bev=0)


def stones(m, lx, ly, z, h, mt='stone', seed=1, d=.16, w=.34, door=None):
    """건물 밑단을 두르는 통통한 돌. door=(가운데 x, 너비) 자리는 비움"""
    rn = random.Random(seed)
    m.box((lx, ly, h * .9), (0, 0, z), P('stoneD'), base=True)
    for a, L, off in ((0, lx, ly / 2), (90, ly, lx / 2), (180, lx, ly / 2), (270, ly, lx / 2)):
        m.push(rot=(0, 0, a)); x = -L / 2 - d * .3
        while x < L / 2:
            ww = min(w * rn.uniform(.75, 1.3), L / 2 + d * .3 - x)
            if ww < .1: break
            if a == 0 and door and x + ww > door[0] - door[1] / 2 - .1 and x < door[0] + door[1] / 2 + .1: x += ww; continue
            m.box((ww * .96, d * rn.uniform(.95, 1.25), h * rn.uniform(.92, 1.12)), (x + ww / 2, -off, z), P(mt), rot=(0, rn.uniform(-2, 2), 0), bev=.05, seg=3, base=True); x += ww
        m.pop()


def window(m, w=.42, h=.56, arch=True, box=True, shut=None, glass='glow', frame='white', seed=0):
    """-y 를 보는 벽(y=0)에 붙는 창"""
    n = 8; top = h - w / 2 if arch else h
    arc = lambda r, z0: [(r * math.cos(math.pi * i / n), z0 + r * math.sin(math.pi * i / n)) for i in range(n + 1)] if arch else [(r, z0), (-r, z0)]
    m.prism([(-w / 2 - .06, -.02), (w / 2 + .06, -.02)] + arc(w / 2 + .06, top + (0 if arch else .06)), .09, (0, .03, 0), P(frame), rot=(90, 0, 0), bev=.02)
    m.prism([(-w / 2 + .01, .04), (w / 2 - .01, .04)] + arc(w / 2 - .01, top - (0 if arch else .02)), .05, (0, -.025, 0), P(glass), rot=(90, 0, 0), bev=0)
    m.box((.045, .05, h - .06), (0, -.08, h / 2), P(frame), bev=.012); m.box((w - .04, .05, .045), (0, -.08, top * .55), P(frame), bev=.012)
    if shut:
        for s in (-1, 1):
            m.push((s * (w / 2 + .17), -.05, 0), (0, 0, s * 9)); m.box((.2, .05, h * .95), (0, 0, h * .46), P(shut), bev=.02)
            for i in range(4): m.box((.13, .03, .05), (0, -.035, h * (.16 + .2 * i)), P(shut), bev=.012)
            m.pop()
    if box:
        rn = random.Random(seed); m.box((w + .2, .2, .15), (0, -.15, -.1), P('wood'), bev=.03)
        for i in range(11):
            x = rn.uniform(-w / 2 - .05, w / 2 + .05); m.ball(rn.uniform(.055, .08), (x, -.15 + rn.uniform(-.07, .05), rn.uniform(-.02, .03)), P('leaf'), sub=2)
        for i in range(9): m.ball(rn.uniform(.04, .058), (rn.uniform(-w / 2 - .06, w / 2 + .06), -.18 + rn.uniform(-.07, .05), rn.uniform(.03, .1)), P(rn.choice(['flR', 'flY', 'flW', 'flR'])), sub=2)
    else: m.box((w + .18, .13, .07), (0, -.08, -.04), P('woodL'), bev=.02)


def door(m, w=.62, h=1.0, col='wood', frame='stone', gold=True, step=True, two=False):
    n = 10; top = h - w / 2; arc = lambda r: [(r * math.cos(math.pi * i / n), top + r * math.sin(math.pi * i / n)) for i in range(n + 1)]
    for i in range(9):   # 문틀 돌
        a = math.pi * (i + .5) / 9; r = w / 2 + .09; m.box((.19, .17, .15), (r * math.cos(a), -.03, top + r * math.sin(a)), P(frame), rot=(0, 90 - math.degrees(a) + 90, 0), bev=.035)
    for s in (-1, 1):
        for i in range(3): m.box((.17, .17, top / 3 * .97), (s * (w / 2 + .09), -.03, top / 3 * i), P(frame), bev=.035, base=True)
    m.prism([(-w / 2, 0), (w / 2, 0)] + arc(w / 2), .06, (0, .0, 0), P('woodD'), rot=(90, 0, 0), bev=0)
    k = 5
    for i in range(k):
        x = -w / 2 + w * (i + .5) / k; hh = top + math.sqrt(max(0, (w / 2) ** 2 - x * x)) - .03; m.box((w / k * .93, .06, hh), (x, -.075, .01), P(col), bev=.015, base=True)
    for zz in (.22, top - .02): m.box((w * .9, .03, .07), (0, -.115, zz), P('gold' if gold else 'iron'), bev=.012)
    for x in ((-.06, .06) if two else (w * .28,)): m.ball(.045, (x, -.15, h * .42), P('gold'), sub=2)
    if step:
        m.box((w + .5, .34, .1), (0, -.2, -.1), P('stone'), base=True, bev=.04); m.box((w + .8, .3, .1), (0, -.42, -.2), P('stone'), base=True, bev=.04)


def beams(m, w, h, z, mt='woodD', x=(), cross=()):
    """-y 벽(y=0) 나무 골조"""
    m.box((w + .1, .1, .13), (0, -.03, z + h), P(mt)); m.box((w + .1, .1, .12), (0, -.03, z + .04), P(mt))
    for s in (-1, 1): m.box((.15, .13, h), (s * (w / 2), -.02, z + h / 2), P(mt))
    for i in x: m.box((.11, .09, h), (i, -.03, z + h / 2), P(mt))
    for x0, x1 in cross:
        l = math.hypot(x1 - x0, h); m.box((l * .97, .07, .09), ((x0 + x1) / 2, -.025, z + h / 2), P(mt), rot=(0, -math.degrees(math.atan2(h, x1 - x0)), 0))


def flag(m, at, h=.9, col='butterF', s=1):
    m.cyl(.03, h, at, P('woodL'), seg=10); x, y, z = at; m.ball(.065, (x, y, z + h), P('gold'), sub=2)
    f = lambda u, v: (x + u * .62 * s, y + u * .1 + .07 * math.sin(u * 6), z + h - .08 - (.36 * s * v) * (1 - .55 * u) - .10 * s * u - .04 * math.sin(u * 5))
    m.sheet(f, 12, 4, .025, P(col))


def scallop(m, x0, x1, y, z, up, mt):
    r = (x1 - x0) / 2; m.prism([(x0, z + up), (x0, z)] + [((x0 + x1) / 2 - r * math.cos(math.pi * i / 10), z - r * .8 * math.sin(math.pi * i / 10)) for i in range(1, 10)] + [(x1, z), (x1, z + up)], .05, (0, y, 0), P(mt), rot=(90, 0, 0), bev=.012)


def barrel(m, at, s=1):
    x, y, z = at; m.lathe([(0, 0), (.15 * s, 0), (.19 * s, .15 * s), (.19 * s, .22 * s), (.15 * s, .37 * s), (0, .37 * s)], at, P('wood'), seg=14)
    for h in (.08, .28): m.ring(.178 * s, .018 * s, (x, y, z + h * s), P('iron'), seg=20, n=6)


def crate(m, at, fill, s=.42, seed=0, rot=0):
    m.push(at, (0, 0, rot)); rn = random.Random(seed)
    m.box((s, s * .8, s * .4), (0, 0, 0), P('woodL'), base=True, bev=.02)
    for y in (-1, 1): m.box((s * 1.08, .05, .09), (0, y * s * .4, s * .36), P('wood'), bev=.012); m.box((s * 1.08, .05, .07), (0, y * s * .4, s * .12), P('wood'), bev=.012)
    for i in range(14): m.ball(rn.uniform(.075, .095), (rn.uniform(-.36, .36) * s, rn.uniform(-.28, .28) * s, s * .42 + rn.uniform(0, .07)), P(fill), sub=2)
    m.pop()


def pot(m, at, fl='flR', s=1, seed=0):
    m.push(at, s=s); rn = random.Random(seed); m.lathe([(0, 0), (.12, 0), (.17, .22), (.2, .22), (.2, .28), (.15, .28), (.14, .22), (0, .22)], (0, 0, 0), P('orange'), seg=18)
    for i in range(12): m.ball(rn.uniform(.07, .1), (rn.uniform(-.13, .13), rn.uniform(-.13, .13), .3 + rn.uniform(0, .16)), P('leaf'), sub=2)
    for i in range(12): m.ball(.05, (rn.uniform(-.19, .19), rn.uniform(-.19, .19), .38 + rn.uniform(0, .16)), P(fl), sub=2)
    m.pop()


def lampost(m, at=(0, 0, 0)):
    x, y, z = at; m.cyl(.12, .1, at, P('stone'), seg=10); m.cyl(.045, 1.15, at, P('iron'), seg=10, top=.032)
    m.cyl(.09, .05, (x, y, z + 1.12), P('gold'), seg=8); m.ball((.12, .12, .14), (x, y, z + 1.29), P('glow'), sub=3); m.cyl(.16, .13, (x, y, z + 1.4), P('iron'), top=.02, seg=8); m.ball(.035, (x, y, z + 1.55), P('gold'), sub=2)


def leafball(m, r, at, mt, seed, n=150, s=.13):
    """잎 뭉치 — 동그란 속 위에 도톰한 잎 조각을 빼곡히"""
    if TOON:   # 그림 느낌: 잎 조각 대신 뭉게뭉게한 덩어리
        c = Vector(at); m.ball(r * .92, at, mt)
        for i in range(15):
            zz = 1 - 1.7 * (i + .5) / 15; a = i * 2.39996 + seed; q = math.sqrt(1 - zz * zz); m.ball(r * .40, c + Vector((q * math.cos(a), q * math.sin(a), zz)) * r * .72, mt)
        return
    rn = random.Random(seed); c = Vector(at); m.ball(tuple(r * .93 for _ in range(3)), at, mt, lump=.12, seed=seed)
    for i in range(n):
        zz = 1 - 1.75 * (i + .5) / n; a = i * 2.39996 + rn.uniform(-.2, .2); q = math.sqrt(1 - zz * zz); d = Vector((q * math.cos(a), q * math.sin(a), zz))
        e = d.to_track_quat('Z', 'Y').to_euler(); k = s * rn.uniform(.8, 1.25)
        m.ball((k * 1.2, k * .7, k * .3), c + d * r * rn.uniform(.93, 1.04), mt, rot=[math.degrees(x) + rn.uniform(-24, 24) for x in e], sub=1)


# ---------- 나무 · 돌 · 풀 ----------
def tree(kind=0, seed=1, mt='leaf'):
    m = Model(); rn = random.Random(seed)
    m.lathe([(.26, 0), (.15, .14), (.12, .5), (.15, .9), (0, .95)], (0, 0, 0), P('wood'), seg=12, wob=lambda a, z: .035 * math.sin(a * 4) * (1 - z))
    for r, at in ([(.56, (0, 0, 1.25)), (.42, (-.36, -.2, 1.02)), (.44, (.34, -.1, 1.05)), (.36, (.05, -.38, .98)), (.38, (.02, .3, 1.05))] if kind == 0 else [(.5, (0, 0, 1.0)), (.42, (.05, -.02, 1.5)), (.3, (-.2, -.25, .92)), (.3, (.28, -.1, .95))]):
        leafball(m, r, at, P(mt), rn.random() * 99, n=int(230 * r), s=.12)
    return m


def pine(seed=1):
    m = Model(); rn = random.Random(seed); m.cyl(.13, .5, (0, 0, 0), P('woodD'), seg=10)
    for k, (r, z, h) in enumerate([(.62, .32, .6), (.5, .7, .58), (.37, 1.07, .55), (.23, 1.42, .52)]):
        f = lambda s, t, r=r, z=z, h=h: (r * (1 - t) ** .85 * math.cos(s * 2 * math.pi), r * (1 - t) ** .85 * math.sin(s * 2 * math.pi), z + h * t - .06 * (1 - t) ** 2)
        m.cyl(r * .92, h, (0, 0, z), P('pine'), top=.01, seg=16, bev=0); m.shingles(f, (.17, .17), P('pine'), seed + k, .045, 1.6, jit=3)
    return m


def bush(seed=1, fl=None):
    m = Model(); rn = random.Random(seed)
    for r, at in [(.3, (0, 0, .2)), (.23, (.26, -.08, .15)), (.22, (-.24, -.1, .14))]: leafball(m, r, at, P('leaf'), rn.random() * 99, n=int(210 * r), s=.095)
    if fl:
        for i in range(16):
            a, q = rn.uniform(0, 6.28), rn.uniform(.05, .34); m.ball(.048, (q * math.cos(a) * 1.2, q * math.sin(a) - .05, .5 - q * .75), P(fl), sub=2)
    return m


def rocks(seed=1, n=3, s=1):
    m = Model(); rn = random.Random(seed)
    for i in range(n):
        r = rn.uniform(.22, .4) * s * (1 if i == 0 else .6); a = rn.uniform(0, 6.28); d = 0 if i == 0 else .42 * s
        m.rock((r, r * .9, r * .75), (d * math.cos(a), d * math.sin(a), r * .35), P('stone'), seed * 9 + i, (0, 0, rn.uniform(0, 90)))
    return m


def cobble(seed=1):
    """길 한 칸"""
    m = Model(); rn = random.Random(seed); m.box((1.0, 1.0, .05), (0, 0, -.022), P('soil'), bev=0)
    k = 4
    if TOON:
        for i in range(4): m.box((.485, .485, .06), (-.25 + (i % 2) * .5, -.25 + (i // 2) * .5, 0), P('tileA' if (i % 2 + i // 2) % 2 else 'tileB'), bev=.03, base=True)
        return m
    for j in range(k):
        x = -.5
        while x < .48:
            w = rn.uniform(.19, .34); w = min(w, .5 - x) if .5 - x - w > .1 else .5 - x
            m.box((w * .93, 1 / k * .91, .07), (x + w / 2, -.5 + (j + .5) / k, 0), P('sand'), rot=(rn.uniform(-3, 3), rn.uniform(-3, 3), rn.uniform(-3, 3)), bev=.045, seg=3, base=True); x += w
    return m


# ---------- 건물 ----------
def townhall():
    m = Model(); m.box((4.7, 4.5, .12), (0, 0, 0), P('stoneD'), base=True, bev=.05); stones(m, 4.5, 4.3, 0, .16, 'sand', 2, .2, .5)
    m.box((4.5, 4.3, .17), (0, 0, 0), P('sand'), base=True)
    m.push((.1, .35, .15))
    stones(m, 3.5, 2.7, 0, .42, 'stone', 5); m.box((3.4, 2.6, 1.95), (0, 0, 0), P('cream'), base=True)
    for sx, sy in ((-1, -1), (1, -1), (1, 1)):   # 모서리 돌
        for i in range(6): m.box((.36 if i % 2 else .28, .28 if i % 2 else .36, .29), (sx * 1.68, sy * 1.28, .02 + i * .315), P('stone'), base=True, bev=.05, seg=3)
    m.box((3.6, 2.8, .13), (0, 0, 1.9), P('white'), bev=.04)
    gable(m, 4.0, 3.5, 1.93, 1.75, 'navy', 'cream', .4, (.27, .27), 3, .42, 'white', True)
    m.push((1.7, 0, 0), (0, 0, 90))
    for x in (-.62, .62): m.push((x, 0, .75)); window(m, .46, .72, shut='navy', seed=int(x * 9)); m.pop()
    m.push((0, .1, 2.35)); window(m, .5, .7, box=False); m.pop(); m.pop()
    for x in (-1.25, 1.25): m.push((x, -1.3, .75)); window(m, .46, .72, shut='navy', seed=int(x * 7)); m.pop()
    # 굴뚝
    m.box((.42, .42, 1.2), (1.2, .75, 2.5), P('stone'), base=True, bev=.05); m.box((.54, .54, .14), (1.2, .75, 3.68), P('stoneD'), base=True, bev=.04)
    # 시계탑
    m.push((0, -1.55, 0)); stones(m, 1.5, 1.2, 0, .42, 'stone', 8, door=(0, .78)); m.box((1.4, 1.1, 3.75), (0, 0, 0), P('cream'), base=True)
    for sx in (-1, 1):
        for i in range(11): m.box((.3 if i % 2 else .22, .22 if i % 2 else .3, .3), (sx * .68, -.53, .02 + i * .335), P('stone'), base=True, bev=.045, seg=3)
        for i in range(11):
            if sx > 0 and i > 4: m.box((.22, .22, .3), (sx * .68, .5, .02 + i * .335), P('stone'), base=True, bev=.045, seg=3)
    m.push((0, -.55, .02)); door(m, .78, 1.2, 'wood', 'sand', two=True, step=False); m.box((1.5, .42, .1), (0, -.24, -.02), P('stone'), base=True, bev=.04); m.box((1.15, .24, .1), (0, -.15, .07), P('stone'), base=True, bev=.04); m.pop()
    m.push((0, -.56, 2.66))
    m.cyl(.5, .12, (0, .02, .45), P('gold'), rot=(90, 0, 0), seg=36, bev=.04); m.cyl(.41, .05, (0, -.08, .45), P('china'), rot=(90, 0, 0), seg=36, bev=.01)
    for i in range(12): a = i * math.pi / 6; m.box((.035, .03, .08 if i % 3 else .11), (.33 * math.sin(a), -.135, .45 + .33 * math.cos(a)), P('navy'), rot=(0, math.degrees(a), 0), bev=.008)
    m.box((.05, .03, .27), (.0, -.15, .56), P('iron'), bev=.01, rot=(0, 0, 0)); m.box((.05, .03, .2), (.08, -.15, .47), P('iron'), rot=(0, 75, 0), bev=.01); m.ball(.045, (0, -.16, .45), P('gold'), sub=2); m.pop()
    m.push((.7, 0, 2.72), (0, 0, 90)); window(m, .4, .62, box=False); m.pop()
    # 현수막
    m.push((0, -.57, 1.72)); f = lambda u, v: (-.52 + 1.04 * u, -.03 - .05 * math.sin(v * 3.1), .56 - .1 * math.sin(math.pi * u) - v * (.34 + .08 * math.cos(u * 6.28 * 1.5)))
    m.sheet(f, 16, 4, .03, P('butterF')); m.pop()
    m.box((1.68, 1.38, .16), (0, 0, 3.75), P('white'), base=True, bev=.05)
    R = lambda s, t: None
    for i in range(4):   # 네모 뾰족지붕
        m.push(rot=(0, 0, 90 * i)); g = lambda s, t: ((s - .5) * 1.86 * (1 - t) ** 1.0, -.93 * (1 - t), 3.89 + 1.85 * (.55 * t + .45 * t * t))
        m.sheet(g, 6, 8, .06, P('woodD')); m.shingles(g, (.25, .25), P('navy'), 20 + i, .055)
        m.tube([Vector(g(0, k / 10)) + Vector((0, 0, .09)) for k in range(11)], .06, P('gold'), n=8); m.pop()
    m.ball(.14, (0, 0, 5.77), P('gold')); flag(m, (0, 0, 5.83), .8, 'butterF', 1.15); m.pop()
    m.pop()
    for x in (-1.25, 1.3): pot(m, (x, -1.95, .16), 'flR' if x < 0 else 'flY', 1.15, 3)
    for i in range(6): m.push((1.95, -.95 + i * .5, .15)); [m.ball(.17, (random.Random(i * 5 + j).uniform(-.1, .1), random.Random(i * 7 + j).uniform(-.2, .2), .12), P('leaf'), sub=2, lump=.3, seed=i + j) for j in range(3)]; m.ball(.06, (.1, 0, .3), P('flW'), sub=2); m.ball(.06, (.0, .2, .3), P('flR'), sub=2); m.pop()
    return m


def cafe():
    m = Model(); m.box((3.7, 3.7, .1), (0, 0, 0), P('woodD'), base=True)
    for i in range(12): m.box((.295, 3.72, .08), (-1.7 + i * .309, 0, .06), P('woodL'), base=True, bev=.02)
    m.push((.25, .45, .12)); W, D = 2.7, 2.2
    stones(m, W + .08, D + .08, 0, .3, 'stone', 3, door=(-.72, .62)); m.box((W, D, 1.62), (0, 0, 0), P('butter'), base=True)
    for a, w in ((0, W), (90, D)):
        m.push(rot=(0, 0, a)); m.push((0, -(D if a == 0 else W) / 2, 0)); beams(m, w, 1.36, .28, 'woodD'); m.pop(); m.pop()
    # 찻잔을 얹은 지붕(모임지붕)
    m.box((W + .3, D + .3, .12), (0, 0, 1.62), P('woodD'), base=True)
    hx, hy, tx, ty = W / 2 + .38, D / 2 + .38, .72, .5
    for i in range(4):
        a = 90 * i; ex, ey, ux, uy = (hx, hy, tx, ty) if i % 2 == 0 else (hy, hx, ty, tx)
        g = lambda s, t, ex=ex, ey=ey, ux=ux, uy=uy: ((s * 2 - 1) * (ex + (ux - ex) * t), -(ey + (uy - ey) * t), 1.70 + 1.0 * (.6 * t + .4 * t * t))
        m.push(rot=(0, 0, a)); m.sheet(g, 6, 8, .07, P('woodD')); m.shingles(g, (.25, .25), P('teal'), 40 + i, .055)
        m.tube([Vector(g(0, k / 8)) + Vector((0, 0, .09)) for k in range(9)], .065, P('teal'), n=8); m.pop()
    m.box((tx * 2 + .16, ty * 2 + .16, .16), (0, 0, 2.66), P('woodL'), base=True, bev=.05)
    m.push((0, 0, 2.82), s=1.12)   # 큰 찻잔
    m.lathe([(0, .02), (.55, .02), (.86, .12), (.9, .16), (.86, .18), (.5, .1), (0, .1)], (0, 0, 0), P('china'), seg=44)
    m.lathe([(0, .1), (.3, .1), (.34, .16), (.52, .4), (.6, .78), (.63, .8), (.6, .83), (.56, .8), (.5, .5), (0, .5)], (0, 0, 0), P('china'), seg=44)
    m.lathe([(.603, .6), (.615, .6), (.622, .7), (.608, .7)], (0, 0, 0), P('teal'), seg=44); m.cyl(.555, .02, (0, 0, .74), P('coffee'), seg=40, bev=0)
    m.tube([(.53, 0, .68), (.78, 0, .72), (.9, 0, .56), (.8, 0, .36), (.5, 0, .33)], .062, P('china'), M(rot=(0, 0, 20)), n=12)
    m.ball((.2, .17, .05), (-.05, -.05, .77), P('furW'), sub=3); m.ball((.1, .1, .04), (.12, .1, .77), P('furW'), sub=3); m.pop()
    # 줄무늬 차양
    n = 9
    for i in range(n):
        x0, x1 = -W / 2 - .02 + i * (W + .04) / n, -W / 2 - .02 + (i + 1) * (W + .04) / n
        g = lambda s, t, x0=x0, x1=x1: (x0 + (x1 - x0) * s, -D / 2 - .02 - .78 * (1 - t), 1.12 + .42 * t - .10 * math.sin(math.pi * (1 - t)) * 0 - (0 if t > 0 else 0))
        m.sheet(g, 2, 6, .04, P('red' if i % 2 == 0 else 'cloth'))
        scallop(m, x0, x1, -D / 2 - .77, 1.06, .07, 'red' if i % 2 == 0 else 'cloth')
    m.push((-.72, -D / 2, .02)); door(m, .62, 1.02, 'teal', 'woodL', step=False); m.pop()
    m.push((.45, -D / 2, .5)); window(m, 1.1, .6, arch=False, seed=3); m.pop()
    m.push((W / 2, 0, .58), (0, 0, 90)); window(m, .95, .66, arch=False, seed=5); m.pop()
    m.box((.3, .3, .8), (-.95, .75, 1.9), P('stone'), base=True); m.pop()
    # 자리 · 파라솔 · 입간판
    for x, y in ((-1.1, -1.45), (1.05, -1.4)):
        m.cyl(.035, .42, (x, y, .13), P('iron'), seg=8); m.cyl(.34, .05, (x, y, .52), P('white'), seg=28); m.cyl(.09, .1, (x + .1, y - .05, .57), P('china'), top=.12, seg=16); m.ball((.09, .06, .05), (x - .12, y + .06, .6), P('bread'), sub=2)
        for a in (200, 20):
            q = math.radians(a); m.cyl(.14, .06, (x + .5 * math.cos(q), y + .32 * math.sin(q), .38), P('teal'), seg=18); m.cyl(.07, .26, (x + .5 * math.cos(q), y + .32 * math.sin(q), .13), P('woodD'), seg=8)
    x, y = 1.05, -1.4; m.cyl(.03, 1.75, (x, y, .13), P('woodL'), seg=8)
    for i in range(8):
        a0 = i * 45; f = lambda s, t, a0=a0: ((.92 * (1 - t)) * math.cos(math.radians(a0 + 45 * s)) * (1 - .06 * math.sin(math.pi * s)) + x, (.92 * (1 - t)) * math.sin(math.radians(a0 + 45 * s)) * (1 - .06 * math.sin(math.pi * s)) + y, 1.42 + .42 * (1 - (1 - t) ** 1.8))
        m.sheet(f, 5, 6, .03, P('red' if i % 2 else 'cloth'))
    m.ball(.06, (x, y, 1.87), P('gold'), sub=2); pot(m, (-1.72, -.75, .1), 'flY', .95, 5); pot(m, (1.72, -.7, .1), 'flR', .85, 6)
    return m


def yarnball(m, r, at, mt, seed=1, k=1):
    rn = random.Random(seed); m.ball(r * .95, at, P(mt)); c = Vector(at)
    for b in range(9 * k):
        ax = Vector((rn.gauss(0, 1), rn.gauss(0, 1), rn.gauss(0, 1))).normalized(); q = ax.to_track_quat('Z', 'Y'); u, v = q @ Vector((1, 0, 0)), q @ Vector((0, 1, 0)); off0 = rn.uniform(-.55, .4)
        for j in range(5):
            o = off0 + j * .105
            if abs(o) > .92: continue
            rr = math.sqrt(1 - o * o) * r * 1.0; m.tube([c + ax * o * r + u * rr * math.cos(i * 6.2832 / 36) + v * rr * math.sin(i * 6.2832 / 36) for i in range(36)], r * .058, P(mt), n=6, loop=True)


def yarnshop():
    """뜨개방 — 둥근 벽, 버섯 같은 지붕, 큰 털실"""
    m = Model(); R = 1.28; m.cyl(1.85, .1, (0, 0, 0), P('sand'), seg=40, bev=.04)
    rn = random.Random(4)
    for i in range(30): a = i * math.pi / 15; m.box((.36, .2, .17), (1.8 * math.cos(a), 1.8 * math.sin(a), 0), P('stone'), rot=(0, 0, math.degrees(a) + 90), base=True, bev=.05, seg=3)
    m.push((0, .15, .08))
    for i in range(24): a = i * math.pi / 12; m.box((.35, .22, .34), (R * math.cos(a), R * math.sin(a), 0), P('stone'), rot=(0, 0, math.degrees(a) + 90), base=True, bev=.06, seg=3)
    m.lathe([(0, 0), (R, 0), (R * .97, .8), (R * 1.03, 2.0), (0, 2.0)], (0, 0, 0), P('pink'), seg=48)
    for a in range(-150, 60, 42): q = math.radians(a + 6); m.box((.13, .12, 1.95), (R * math.cos(q), R * math.sin(q), .05), P('woodD'), rot=(0, 0, a + 96), base=True)
    prof = lambda t: (1.74 * (1 - t) ** .62 * (1 - .10 * t), 1.87 + 1.7 * t ** 1.25 - .12 * (1 - t) ** 6)
    f = lambda s, t: (prof(t)[0] * math.cos(s * 6.28318 - 2.2), prof(t)[0] * math.sin(s * 6.28318 - 2.2), prof(t)[1])
    m.sheet(f, 48, 14, .09, P('woodD')); m.shingles(lambda s, t: f(s, t * .97), (.27, .25), P('violet'), 9, .06)
    m.ring(1.7, .06, (0, 0, 1.75), P('woodL'), seg=48)
    yarnball(m, .52, (0, 0, 3.9), 'yarn', 2, 2)
    for a, b in ((-38, 20), (35, -10)):
        m.push((0, 0, 3.88), (b, a, 0)); m.cyl(.045, 1.9, (0, 0, -.55), P('woodL'), seg=12, top=.04); m.ball(.1, (0, 0, 1.38), P('gold'), sub=3); m.pop()
    m.push((0, 0, 0), (0, 0, 8)); m.push((0, -R + .01, .02)); door(m, .66, 1.08, 'rose', 'woodL', step=False); m.box((1, .4, .1), (0, -.2, -.05), P('stone'), base=True, bev=.04)
    m.pop(); m.pop()
    for a in (56, -44): m.push(rot=(0, 0, a)); m.push((0, -R + .02, .68)); window(m, .5, .62, seed=a, shut=None); m.pop(); m.pop()
    m.push(rot=(0, 0, 98)); m.push((0, -R + .02, .68)); window(m, .46, .6, seed=9); m.pop(); m.pop()
    m.pop()
    # 바구니와 털실
    m.lathe([(0, 0), (.3, 0), (.38, .3), (.41, .32), (.36, .34), (.3, .2), (0, .2)], (1.0, -1.35, .1), P('woodL'), seg=24)
    for r, at, c in ((.2, (.9, -1.4, .42), 'yarnB'), (.19, (1.17, -1.3, .42), 'yarnY'), (.17, (1.02, -1.18, .55), 'yarn'), (.2, (.45, -1.6, .28), 'yarnY')): yarnball(m, r, at, c, int(r * 100))
    m.tube([(.4, -1.75, .14), (.2, -1.9, .13), (-.1, -1.72, .13), (-.4, -1.85, .13), (-.7, -1.6, .13)], .028, P('yarnY'), n=6)
    return m


def house1():
    m = Model(); stones(m, 1.75, 1.75, 0, .22, 'stone', 2, door=(0, .5)); m.box((1.65, 1.65, .85), (0, 0, 0), P('woodL'), base=True)
    for a in (0, 90):
        m.push(rot=(0, 0, a)); [m.box((.27, .1, .8), (-.7 + i * .28, -.84, .12), P('wood'), base=True, bev=.025) for i in range(6)]; m.pop()
    m.push(rot=(0, 0, 90)); gable(m, 2.1, 2.3, .85, 1.05, 'straw', 'woodL', .25, (.2, .3), 3, .33, 'woodD', thick=.075); m.pop()
    m.push((0, -.87, .02)); door(m, .5, .82, 'wood', 'woodL', gold=False, step=False); m.pop()
    m.push((.87, 0, .38), (0, 0, 90)); window(m, .4, .38, arch=False, box=False); m.pop()
    barrel(m, (1.12, -.65, 0), .95); m.box((.3, .3, .3), (-.75, -1.2, 0), P('woodD'), base=True); return m


def house2():
    m = Model(); stones(m, 2.3, 2.0, 0, .32, 'stone', 6, door=(-.65, .54)); m.box((2.2, 1.9, 1.35), (0, 0, 0), P('cream'), base=True)
    for a, w, d in ((0, 2.2, 1.9), (90, 1.9, 2.2)):
        m.push(rot=(0, 0, a)); m.push((0, -d / 2, 0)); beams(m, w, 1.0, .32, 'woodD', x=(-.2,) if a == 0 else (), cross=((-.95, -.45), (.95, .45)) if a else ()); m.pop(); m.pop()
    gable(m, 2.7, 2.6, 1.35, 1.3, 'orange', 'cream', .35, (.24, .25), 7, .35, 'woodD')
    m.box((.36, .36, 1.05), (-.6, .3, 2.0), P('stone'), base=True); m.box((.46, .46, .12), (-.6, .3, 3.0), P('stoneD'), base=True)
    m.push((-.65, -.95, .06)); door(m, .54, .95, 'teal', 'stone', step=False); m.box((.95, .4, .1), (0, -.22, -.06), P('stone'), base=True, bev=.04); m.pop()
    m.push((.45, -.97, .62)); window(m, .5, .55, shut='teal', arch=False, seed=2); m.pop()
    m.push((1.1, 0, .62), (0, 0, 90)); window(m, .5, .55, arch=False, seed=4); m.pop(); m.push((1.02, 0, 1.68), (0, 0, 90)); window(m, .32, .42, box=False); m.pop()
    barrel(m, (1.3, -.8, 0)); pot(m, (-1.25, -1.1, 0), 'flR', .9, 2); return m


def house3():
    m = Model(); m.box((2.9, 2.8, .12), (0, 0, 0), P('sand'), base=True, bev=.04); m.push((0, .1, .1))
    stones(m, 2.4, 2.05, 0, .4, 'stone', 6, door=(.4, .6)); m.box((2.3, 1.95, 2.3), (0, 0, 0), P('white'), base=True)
    m.box((2.5, 2.15, .15), (0, 0, 1.32), P('woodD'), bev=.03)
    for a, w, d in ((0, 2.3, 1.95), (90, 1.95, 2.3)):
        m.push(rot=(0, 0, a)); m.push((0, -d / 2, 0)); beams(m, w, .82, 1.44, 'woodD', x=(0,) if a else (.25,), cross=((-.95, -.55), (.95, .55)) if a else ()); m.pop(); m.pop()
    gable(m, 2.85, 2.65, 2.3, 1.45, 'rose', 'white', .4, (.24, .25), 11, .35, 'white', True)
    m.box((.38, .38, 1.1), (-.3, .45, 3.1), P('stone'), base=True); m.box((.5, .5, .13), (-.3, .45, 4.15), P('stoneD'), base=True)
    # 모퉁이 탑
    m.push((-.95, -.9, 0)); 
    for i in range(16): a = i * math.pi / 8; m.box((.3, .18, .4), (.62 * math.cos(a), .62 * math.sin(a), 0), P('stone'), rot=(0, 0, math.degrees(a) + 90), base=True, bev=.05, seg=3)
    m.cyl(.6, 3.0, (0, 0, 0), P('white'), seg=32); m.ring(.61, .06, (0, 0, 1.36), P('woodD')); m.ring(.63, .07, (0, 0, 2.95), P('gold'))
    f = lambda s, t: (.84 * (1 - t) * math.cos(6.28318 * s), .84 * (1 - t) * math.sin(6.28318 * s), 2.95 + 1.45 * (.55 * t + .45 * t * t))
    m.sheet(f, 32, 8, .06, P('woodD')); m.shingles(f, (.23, .24), P('rose'), 13, .055); m.ball(.1, (0, 0, 4.42), P('gold')); flag(m, (0, 0, 4.45), .55, 'butterF', .8)
    for a, z in ((-12, .75), (-12, 1.95), (62, 1.95)): m.push(rot=(0, 0, a)); m.push((0, -.585, z)); window(m, .34, .56, box=z < 1, seed=3); m.pop(); m.pop()
    m.pop()
    m.push((.4, -.98, .04)); door(m, .6, 1.08, 'navy', 'sand', step=False); m.box((1.1, .4, .1), (0, -.22, -.06), P('stone'), base=True, bev=.04); m.pop()
    m.push((.72, -1.0, 1.62)); window(m, .4, .5, arch=False, seed=2); m.pop()
    m.push((1.15, 0, .62), (0, 0, 90)); window(m, .6, .58, arch=False, seed=4, shut='rose'); m.pop()
    for y in (-.5, .5): m.push((1.15, y, 1.62), (0, 0, 90)); window(m, .36, .5, arch=False, box=False); m.pop()
    m.push((1.05, 0, 2.7), (0, 0, 90)); window(m, .36, .5, box=False); m.pop(); m.pop()
    pot(m, (1.2, -1.2, .1), 'flY', 1, 2); pot(m, (-.1, -1.25, .1), 'flR', .8, 7); return m


def windmill(ang=0, part='all'):
    """풍차 빵집. part='body' | 'sail' (날개만 따로 여러 장 구워 돌림)"""
    m = Model(); hub = Vector((.0, -1.02, 3.05))
    if part != 'sail':
        m.cyl(1.55, .1, (0, 0, 0), P('sand'), seg=40, bev=.04); rn = random.Random(3)
        rows = 10
        for j in range(rows):
            t = j / rows; r = 1.12 - .36 * t; n = round(6.283 * r / .36)
            for i in range(n):
                a = (i + (j % 2) * .5) * 6.28318 / n; m.box((6.283 * r / n * .97, .2, .285), (r * math.cos(a), r * math.sin(a), .08 + j * .28), P('stoneD' if j == 0 else 'stone' if j < 3 or rn.random() < .16 else 'cream'), rot=(0, 0, math.degrees(a) + 90), base=True, bev=.045, seg=3)
        m.cyl(1.08, 2.8, (0, 0, .05), P('stoneD'), top=.72, seg=32); m.ring(.86, .09, (0, 0, 2.88), P('woodD'))
        f = lambda s, t: (1.05 * (1 - t) ** .8 * math.cos(6.28318 * s), 1.05 * (1 - t) ** .8 * math.sin(6.28318 * s), 2.85 + 1.15 * t ** 1.1)
        m.sheet(f, 36, 8, .07, P('woodD')); m.shingles(f, (.24, .24), P('orange'), 5, .055); m.ball(.12, (0, 0, 4.05), P('gold'))
        m.box((.5, .5, .5), (0, -.68, 2.8), P('wood'), base=True)
        m.push(rot=(0, 0, 0)); m.push((0, -1.12, .1)); door(m, .6, 1.0, 'wood', 'sand', step=False); m.pop(); m.pop()
        for a, z in ((82, .75), (75, 1.85)): m.push(rot=(0, 0, a)); m.push((0, -1.2 + .13 * z, z)); window(m, .36, .52, box=z < 1, seed=2); m.pop(); m.pop()
        # 빵 간판과 밀가루 자루
        m.push((-.72, -1.35, 0)); m.cyl(.04, 1.05, (0, 0, 0), P('woodD'), seg=8); m.push((0, -.05, 1.05), (0, 0, 0)); m.box((.62, .08, .44), (0, 0, 0), P('woodL')); m.ball((.2, .07, .12), (0, -.06, 0), P('bread'))
        for x in (-.09, 0, .09): m.box((.025, .03, .13), (x, -.125, .03), P('cloth'), rot=(0, 25, 0), bev=.008)
        m.pop(); m.pop()
        for x, y, z in ((.85, -1.2, .08), (1.15, -.95, .08), (1.0, -1.08, .38)):
            m.ball((.2, .18, .22), (x, y, z + .16), P('cloth'), lump=.15, seed=x * 9); m.cyl(.07, .1, (x, y, z + .32), P('cloth'), top=.1, seg=12)
    if part != 'body':
        m.push(tuple(hub), (0, 0, 0)); m.push(rot=(0, ang, 0)); m.cyl(.15, .3, (0, .15, 0), P('woodD'), rot=(90, 0, 0), seg=16); m.ball(.13, (0, -.18, 0), P('gold'))
        for i in range(4):
            m.push(rot=(0, 90 * i, 0)); m.box((.09, .09, 1.75), (0, -.08, .87), P('woodD'), bev=.02)
            m.sheet(lambda s, t: (.06 + .42 * s, -.07 - .05 * math.sin(math.pi * s), .38 + 1.28 * t), 6, 8, .03, P('cloth'))
            for k in range(5): m.box((.5, .05, .045), (.25, -.115, .4 + k * .31), P('woodL'), bev=.01)
            m.box((.045, .05, 1.32), (.48, -.11, 1.02), P('woodL'), bev=.01); m.pop()
        m.pop(); m.pop()
    return m


def wheat():
    m = Model(); rn = random.Random(2); m.box((1.9, 1.9, .14), (0, 0, -.02), P('soil'), base=True, bev=.06)
    for j in range(5):
        m.cyl(.13, 1.8, (-.9, -.76 + j * .38, .08), P('soil'), rot=(0, 90, 0), seg=10)
        for i in range(13):
            for k in range(2):
                x, y = -.84 + i * .14 + rn.uniform(-.03, .03), -.76 + j * .38 + rn.uniform(-.07, .07); h = rn.uniform(.36, .5); lx = rn.uniform(-10, 10)
                m.push((x, y, .15), (rn.uniform(-10, 10), lx, 0)); m.cyl(.014, h, (0, 0, 0), P('straw'), seg=5, bev=0); m.ball((.045, .045, .13), (0, 0, h + .06), P('wheat'), sub=2); m.pop()
    return m


def fountain():
    m = Model(); m.cyl(1.4, .08, (0, 0, 0), P('sand'), seg=48, bev=.03)
    for i in range(20): a = i * math.pi / 10; m.box((.37, .3, .36), (1.12 * math.cos(a), 1.12 * math.sin(a), .05), P('stone'), rot=(0, 0, math.degrees(a) + 90), base=True, bev=.07, seg=3)
    m.cyl(1.04, .04, (0, 0, .28), P('water'), seg=48, bev=0); [m.ring(q, .012, (0, 0, .32), P('spray'), seg=48, n=6) for q in (.5, .72, .97)]
    m.lathe([(.34, .1), (.2, .3), (.15, .7), (.2, .9), (.66, 1.02), (.72, 1.1), (.68, 1.14), (.5, 1.08), (0, 1.06)], (0, 0, 0), P('white'), seg=40); m.cyl(.6, .02, (0, 0, 1.09), P('water'), seg=36, bev=0)
    m.lathe([(.14, 1.08), (.08, 1.25), (.09, 1.42), (.3, 1.5), (.33, 1.55), (.3, 1.57), (0, 1.55)], (0, 0, 0), P('white'), seg=32)
    m.push((0, 0, 1.86), (90, 0, 45)); m.prism([((.3 if i % 2 == 0 else .14) * math.sin(i * math.pi / 5), (.3 if i % 2 == 0 else .14) * math.cos(i * math.pi / 5)) for i in range(10)], .13, (0, 0, -.065), P('gold'), bev=.04); m.pop()
    for i in range(8):
        a = i * math.pi / 4 + .2; m.tube([((.62 + .4 * t) * math.cos(a), (.62 + .4 * t) * math.sin(a), 1.12 + .2 * t - 1.05 * t * t) for t in [k / 8 for k in range(9)]], .032, P('spray'), n=7); m.ball((.11, .11, .035), (1.0 * math.cos(a), 1.0 * math.sin(a), .33), P('china'), sub=2)
    return m


def market():
    m = Model(); m.box((2.3, 1.0, .5), (0, .1, 0), P('wood'), base=True)
    for i in range(8): m.box((.27, .06, .46), (-1.0 + i * .287, -.42, .02), P('woodL'), base=True, bev=.02)
    m.box((2.5, 1.2, .08), (0, .05, .5), P('woodD'), base=True, bev=.03)
    for i, c in enumerate(('apple', 'orangeF', 'grape', 'leaf')): crate(m, (-.88 + i * .585, -.12, .57), c, .52, i)
    for x in (-1.15, 1.15):
        for y in (-.5, .6): m.cyl(.05, 1.75 if y > 0 else 1.5, (x, y, 0), P('woodD'), seg=10)
    n = 9
    for i in range(n):
        x0, x1 = -1.35 + i * .3, -1.05 + i * .3; g = lambda s, t, x0=x0, x1=x1: (x0 + .3 * s, -.85 + 1.6 * t, 1.38 + .5 * t - .1 * math.sin(math.pi * t)); c = 'navy' if i % 2 == 0 else 'cloth'
        m.sheet(g, 2, 8, .05, P(c)); scallop(m, x0, x1, -.83, 1.31, .08, c)
    crate(m, (1.5, -.7, 0), 'apple', .5, 7, 15); barrel(m, (-1.55, -.35, 0), 1.1); return m


def bench():
    m = Model()
    for y, z in ((-.12, .3), (.02, .3), (.15, .42), (.18, .56)): m.box((.95, .11, .045) if z < .4 else (.95, .045, .11), (0, y, z), P('wood'), bev=.015)
    for x in (-.38, .38): m.box((.06, .34, .3), (x, .02, 0), P('iron'), base=True); m.box((.05, .05, .6), (x, .2, 0), P('iron'), base=True)
    return m


def lamp():
    m = Model(); lampost(m); return m


# ---------- 주민 ----------
def person(who='junho', ph=0.0, walk=True):
    """걷는 자세 ph 0~1. 앞 = -y"""
    m = Model(); sw = math.sin(ph * 2 * math.pi) if walk else 0; bob = abs(math.cos(ph * 2 * math.pi)) * .03 if walk else 0
    J, N, B = who == 'joan', who == 'junho', who == 'rabbit'
    leg = {'junho': 'pants', 'joan': 'skin', 'rabbit': 'fur'}[who]; top = {'junho': 'shirt', 'joan': 'cardi', 'rabbit': 'vest'}[who]; sk = 'fur' if B else 'skin'
    for s in (-1, 1):
        a = s * sw * 38; m.push((s * .09, 0, .27 + bob), (a, 0, 0)); m.cyl(.075, .22, (0, 0, -.2), P(leg), seg=14); m.ball((.085, .12, .065), (0, -.035, -.22), P('woodD' if not B else 'furW')); m.pop()
        m.push((s * .2, 0, .56 + bob), (-a * .9, s * -16, 0)); m.cyl(.062, .22, (0, 0, -.22), P(top if not B else 'fur'), seg=14, top=.07); m.ball(.068, (0, 0, -.24), P(sk), sub=2); m.pop()
    m.push((0, 0, bob)); m.lathe([(0, .22), (.17, .22), (.19, .3), (.17, .48), (.11, .6), (0, .63)], (0, 0, 0), P(top), seg=26)
    if J: m.lathe([(0, .2), (.26, .17), (.27, .2), (.17, .36), (0, .36)], (0, 0, 0), P('skirt'), seg=26, wob=lambda a, z: .018 * math.sin(a * 9)); m.box((.05, .02, .22), (0, -.175, .47), P('skirt'), bev=.008)
    if N: m.box((.04, .02, .24), (0, -.182, .42), P('cloth'), bev=.008); [m.box((.09, .03, .05), (s * .05, -.12, .6), P('cloth'), rot=(20, s * 25, 0), bev=.01) for s in (-1, 1)]
    z = .87; m.ball((.29, .27, .27), (0, 0, z), P(sk), sub=4)
    for s in (-1, 1):
        m.ball((.036, .022, .05), (s * .105, -.252, z - .01), P('eye'), sub=3); m.ball(.013, (s * .105 + .012, -.275, z + .012), P('china'), sub=2)
        m.ball((.045, .015, .028), (s * .175, -.222, z - .075), P('blush'), sub=2)
    m.tube([(-.04, -.262, z - .085), (0, -.266, z - .1), (.04, -.262, z - .085)], .009, P('hairN'), n=6)
    if B:
        m.ball((.1, .05, .07), (0, -.245, z - .06), P('furW')); m.ball((.026, .02, .02), (0, -.3, z - .03), P('flR'), sub=2)
        for s in (-1, 1): m.push((s * .12, .02, z + .2), (-6, s * 13, 0)); m.ball((.07, .045, .25), (0, 0, .2), P('fur')); m.ball((.04, .03, .19), (0, -.028, .19), P('blush')); m.pop()
        m.ball(.085, (0, .2, .32), P('furW')); m.ball((.07, .03, .035), (-.055, -.14, .6), P('red')); m.ball((.07, .03, .035), (.055, -.14, .6), P('red'))
    else:
        h = P('hairN' if N else 'hairJ'); H = [((.315, .285, .27), (0, .055, z + .06), (0, 0, 0))]
        if N:
            for x, rr, k in ((-.2, -30, .1), (-.09, -16, .12), (.05, 8, .125), (.18, 26, .11)): H.append(((.1, .075, k), (x, -.19 + abs(x) * .4, z + .185), (26, rr, 0)))
            for s in (-1, 1): H.append(((.05, .1, .12), (s * .275, -.02, z + .04), (0, 0, 0))); m.ball((.03, .045, .055), (s * .3, -.07, z - .03), P('skin'), sub=2)
            H += [((.16, .12, .07), (.05, -.05, z + .31), (0, 14, 0)), ((.1, .1, .06), (-.1, .05, z + .31), (0, -14, 0))]
        else:
            for s in (-1, 1):
                H.append(((.15, .075, .17), (s * .15, -.185, z + .15), (20, s * 40, 0)))
                for i in range(5): H.append(((.095 - i * .008, .1 - i * .006, .11), (s * (.275 + .022 * math.sin(i * 1.7)), -.03 + .02 * (i % 2), z + .02 - i * .11), (0, 0, 0)))
            for i in range(5): H.append(((.25 - .02 * i, .1, .11), (0, .19 + .02 * (i % 2), z - .04 - i * .1), (0, 0, 0)))
            m.ball((.06, .04, .035), (.2, -.17, z + .24), P('butterF'), sub=2); m.ball((.06, .04, .035), (.28, -.12, z + .19), P('butterF'), sub=2)
        m.fuse(H, h, .02, 5)
    m.pop(); return m


def boat():
    m = Model(); L = 1.7
    f = lambda sg: (lambda s, t: ((s * 2 - 1) * L * (.82 + .18 * t), sg * (.62 * (.45 + .55 * t)) * (1 - abs(s * 2 - 1) ** 2.4), .08 + .55 * t + .35 * abs(s * 2 - 1) ** 2.5))
    for sg in (-1, 1): m.sheet(f(sg), 24, 5, .06, P('wood')); m.tube([Vector(f(sg)(k / 20, 1)) for k in range(21)], .07, P('gold'), n=8); m.tube([Vector(f(sg)(k / 20, .55)) for k in range(21)], .045, P('woodD'), n=8)
    m.sheet(lambda s, t: ((s * 2 - 1) * L * .92, (t * 2 - 1) * .5 * (1 - abs(s * 2 - 1) ** 2.4), .45), 20, 4, .05, P('woodL')); m.cyl(.07, 2.5, (.1, 0, .4), P('woodD'), seg=10)
    m.tube([(.1, -.95, 2.55), (.1, .95, 2.55)], .05, P('woodD'), n=8); m.tube([(.1, -.8, 1.15), (.1, .8, 1.15)], .045, P('woodD'), n=8)
    for i in range(5): m.sheet(lambda s, t, i=i: (.14 + .42 * math.sin(math.pi * t) * (.7 + .3 * math.sin(math.pi * (i + s) / 5)), -.85 + (i + s) * .34, 2.5 - 1.32 * t), 4, 10, .035, P('navy' if i % 2 == 0 else 'cloth'))
    flag(m, (.1, 0, 2.85), .4, 'butterF', .6); crate(m, (-.75, 0, .47), 'apple', .42, 3); barrel(m, (-1.15, .05, .5), .8); return m


def pier():
    m = Model()
    for i in range(13): m.box((.29, 1.1, .08), (-1.95 + i * .31, 0, .1), P('woodL'), rot=(0, 0, random.Random(i).uniform(-2, 2)), bev=.02)
    for x in (-1.8, -.4, 1.0):
        for y in (-.55, .55): m.cyl(.09, 1.3, (x, y, -.85), P('woodD'), seg=10); m.ring(.095, .03, (x, y, .25), P('cloth'), seg=14, n=6)
    lampost(m, (-1.75, .5, .1)); return m


# ---------- 화면 아이콘 ----------
def icon(k):
    m = Model(); m.push(rot=(0, 0, 45)); m.push(rot=(-40, 0, 0))   # 카메라를 똑바로 보게: 앞 = -y, 위 = z
    if k == 'coin':
        m.push(rot=(0, 0, 14)); m.cyl(.5, .16, (0, .08, 0), P('gold'), rot=(90, 0, 0), seg=48, bev=.05); m.ring(.41, .035, (0, -.09, 0), P('gold'), rot=(90, 0, 0), seg=48)
        m.prism([(.26 * (1 if i % 2 == 0 else .48) * math.sin(i * math.pi / 5), .26 * (1 if i % 2 == 0 else .48) * math.cos(i * math.pi / 5)) for i in range(10)], .1, (0, -.03, 0), P('gold'), rot=(90, 0, 0), bev=.025); m.pop()
    elif k == 'wood':
        for x, z in ((-.24, -.22), (.24, -.22), (0, .2)):
            m.push((x, 0, z), (0, 0, 24)); m.cyl(.235, .8, (0, .4, 0), P('wood'), rot=(90, 0, 0), seg=20, bev=.03); m.cyl(.19, .03, (0, -.4, 0), P('woodL'), rot=(90, 0, 0), seg=20); m.ring(.11, .014, (0, -.435, 0), P('wood'), rot=(90, 0, 0), seg=20, n=6); m.pop()
    elif k == 'star':
        m.prism([(.6 * (1 if i % 2 == 0 else .55) * math.sin(i * math.pi / 5), .6 * (1 if i % 2 == 0 else .55) * math.cos(i * math.pi / 5)) for i in range(10)], .24, (0, .12, 0), P('navy'), rot=(90, 0, 0), bev=.08)
    elif k == 'hammer':
        m.push(rot=(0, 38, 0)); m.cyl(.075, 1.05, (0, 0, -.55), P('wood'), seg=16); m.box((.72, .3, .3), (0, 0, .42), P('iron'), bev=.06, seg=3); [m.box((.1, .34, .34), (x, 0, .42), P('gold'), bev=.04) for x in (-.24, .24)]; m.pop()
    elif k == 'map':
        for i in range(3):
            f = lambda s, t, i=i: (-.6 + (i + s) * .4, .12 * abs((i + s) % 2 - 1), -.4 + .8 * t); m.sheet(f, 4, 4, .03, P('cloth')); m.prism([(x, z) for x, z in ((-.56 + i * .4, -.34), (-.24 + i * .4, -.34), (-.24 + i * .4, .34), (-.56 + i * .4, .34))], .02, (0, -.03, 0), P(('water', 'leaf', 'butterF')[i]), rot=(90, 0, 0), bev=0)
        m.ball(.15, (.1, -.2, .3), P('red')); m.cyl(.13, .3, (.1, -.2, -.02), P('red'), top=.13, seg=20) if 0 else m.lathe([(0, -.05), (.13, .24), (0, .3)], (.1, -.2, 0), P('red'), seg=20); m.ball(.06, (.1, -.33, .32), P('china'), sub=2)
    m.pop(); m.pop(); return m


# ---------- 동물 · 연못 · 울타리 ----------
def cow(m, at, rot=0, s=1, seed=0, eat=False):
    PAL.setdefault('cowB', dict(col='#5b4640')); PAL.setdefault('snout', dict(col='#f6b9a6')); m.push(at, (0, 0, rot), s)
    m.fuse([((.34, .27, .27), (0, 0, .46), (0, 0, 0)), ((.27, .27, .26), (.2, 0, .47), (0, 0, 0))], P('china'), .03, 6)
    for x, y in ((-.18, -.14), (-.18, .14), (.28, -.14), (.28, .14)): m.cyl(.075, .26, (x, y, 0), P('china'), seg=14); m.cyl(.08, .07, (x, y, 0), P('cowB'), seg=14)
    for r, p in (((.17, .1, .15), (.12, -.215, .53)), ((.12, .13, .07), (-.12, -.06, .705)), ((.1, .12, .1), (.42, .08, .55)), ((.17, .1, .13), (.05, .22, .5))): m.ball(r, p, P('cowB'))
    z = .28 if eat else .6; x = -.42; m.ball((.2, .21, .19), (x, 0, z), P('china')); m.ball((.12, .1, .07), (x + .03, .07, z + .145), P('cowB')); m.ball((.11, .16, .1), (x - .14, 0, z - .08), P('snout'))
    for sg in (-1, 1): m.ball((.025, .022, .035), (x - .175, sg * .12, z + .05), P('eye')); m.ball((.05, .1, .05), (x + .06, sg * .23, z + .08), P('china'), rot=(sg * 15, 0, 0)); m.cyl(.035, .1, (x + .02, sg * .1, z + .15), P('woodL'), top=.012, seg=8); m.ball((.02, .015, .018), (x - .245, sg * .05, z - .07), P('cowB'))
    m.tube([(.46, 0, .55), (.55, 0, .5), (.57, 0, .3)], .022, P('china'), n=6); m.ball(.05, (.57, 0, .27), P('cowB')); m.pop()


def hen(m, at, rot=0, s=1, chick=False):
    m.push(at, (0, 0, rot), s); c = P('butterF' if chick else 'china'); m.ball((.2, .16, .17), (0, 0, .2), c); m.ball((.11, .11, .12), (-.14, 0, .36), c)
    if not chick: m.ball((.1, .07, .13), (.18, 0, .29), c, rot=(0, 35, 0)); [m.ball(.04, (-.17 + i * .05, 0, .475 - abs(i - 1) * .012), P('red'), sub=2) for i in range(3)]; m.ball((.03, .03, .045), (-.24, 0, .28), P('red'), sub=2)
    m.cyl(.035, .08, (-.24, 0, .36), P('gold'), rot=(0, -90, 0), top=.005, seg=8)
    for sg in (-1, 1): m.ball((.018, .015, .024), (-.21, sg * .075, .39), P('eye'), sub=2); m.ball((.11, .035, .08), (.03, sg * .155, .21), c)
    m.pop()


def fence(m, pts, gate=None):
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        L = math.hypot(x1 - x0, y1 - y0); n = max(1, round(L / .62)); a = math.degrees(math.atan2(y1 - y0, x1 - x0))
        for z in (.2, .4): m.box((L, .06, .09), ((x0 + x1) / 2, (y0 + y1) / 2, z), P('woodL'), rot=(0, 0, a), bev=.02)
        for i in range(n + 1): m.box((.13, .13, .56), (x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, 0), P('woodL'), base=True, bev=.04)


def pen():
    """목장 4 × 4"""
    m = Model(); PAL.setdefault('dirt', dict(col='#e9bf7c')); PAL.setdefault('hay', dict(col='#f3cb5c', isl=.12))
    m.lathe([(0, .02), (1.0, .02), (1.05, 0)], (.55, .45, 0), P('dirt'), wob=lambda a, z: .12 * math.sin(a * 3) + .06 * math.sin(a * 5)); m.lathe([(0, .02), (.8, .02), (.85, 0)], (-.85, -.95, 0), P('hay'), wob=lambda a, z: .1 * math.sin(a * 4))
    fence(m, [(-1.85, -1.85), (-1.85, 1.85), (1.85, 1.85), (1.85, -1.85), (-1.85, -1.85)])
    cow(m, (.5, .35, 0), 62, 1.1); cow(m, (.75, -.85, 0), 20, 1.05, eat=True); cow(m, (-.3, 1.2, 0), 75, .66)
    m.push((1.1, 1.3, 0)); m.cyl(.36, .8, (.4, 0, .36), P('hay'), rot=(0, -90, 0), seg=30, bev=.05); [m.ring(.365, .022, (x, 0, .36), P('woodL'), rot=(0, 90, 0), seg=30, n=6) for x in (-.2, .2)]; m.pop()
    m.push((-1.15, .55, 0)); rn = random.Random(2)
    dome = lambda s, t: (.62 * (1 - t) ** .55 * math.cos(6.28318 * s), .62 * (1 - t) ** .55 * math.sin(6.28318 * s), .04 + .92 * t)
    m.ball((.56, .56, .8), (0, 0, .05), P('hay')); m.shingles(dome, (.13, .22), P('hay'), 4, .05, 1.5, jit=5); m.ball((.13, .13, .1), (0, 0, .93), P('hay'))
    m.pop()
    hen(m, (-1.0, -.75, 0), 20, .95); hen(m, (-.35, -1.3, 0), 150, .95)
    for x, y, a in ((-.75, -1.35, 40), (-1.35, -1.25, 200), (-.45, -.7, 90)): hen(m, (x, y, 0), a, .5, True)
    m.box((.95, .38, .26), (.95, -1.5, 0), P('wood'), base=True, bev=.04); m.box((.8, .24, .04), (.95, -1.5, .235), P('water'), base=True, bev=0); return m


def pond():
    """오리 연못 3 × 3"""
    m = Model(); PAL.setdefault('lily', dict(col='#6fae52')); wob = lambda a, z: .09 * math.sin(a * 2 + 1) + .05 * math.sin(a * 5); rn = random.Random(5)
    m.lathe([(0, .05), (1.12, .05), (1.2, .0)], (0, 0, 0), P('water'), wob=wob, seg=48); PAL.setdefault('waterL', dict(col='#a5e0f2')); m.ring(.62, .02, (-.2, .1, .05), P('waterL'), seg=40, a0=20, a1=150, n=6); m.ring(.86, .02, (0, 0, .05), P('waterL'), seg=40, a0=200, a1=300, n=6)
    n = 19
    for i in range(n): a = i * 6.28318 / n; r = 1.22 + wob(a, 0); k = rn.uniform(.17, .25); m.ball((k, k * .85, k * .7), (r * math.cos(a), r * math.sin(a), .07), P('stone'), rot=(0, 0, math.degrees(a)))
    for x, y, r in ((.55, .5, .2), (.72, .1, .14), (-.65, -.55, .17)): m.cyl(r, .025, (x, y, .05), P('lily'), seg=24, bev=0)
    m.ball((.09, .09, .07), (.55, .5, .11), P('blossom')); hen(m, (-.15, -.15, -.02), 25, 1.15, True); hen(m, (.35, -.5, -.02), 25, .7, True); hen(m, (.62, -.32, -.02), 25, .7, True)
    for x, y in ((-1.1, .75), (-1.25, .5), (-.9, .95)): m.cyl(.025, .75, (x, y, 0), P('leafD'), seg=6, bev=0); m.ball((.055, .055, .15), (x, y, .8), P('woodD'))
    return m
