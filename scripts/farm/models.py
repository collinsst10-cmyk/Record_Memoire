"""조안이네 농장 3D 모형 — 모양은 모두 여기에 코드로 있음(바깥 그림 · 모형을 가져다 쓰지 않음)."""
import math, random
from kit import Model, xf, PLAIN, LEAF, GLOW

G = dict(leaf='#6FA65B', leaf2='#A5CC6E', deep='#4E8A52', stem='#7FAE5A', wood='#A9794F', wood2='#C79A6B', dark='#7A5439',
         cream='#FFF4DA', white='#FFFBF2', navy='#2F4E78', butter='#FFD978', sky='#A8C6E7', red='#E2574C', stone='#C9C3B8',
         soil='#8A6247', skin='#FFDDC2', roof='#5E86B5', orange='#F08A3C', pink='#F4A9B8', ink='#3A3340')
ALL = {}


def model(f):
    ALL[f.__name__] = f
    return f


sw = lambda h, p=1.5: (lambda y: max(0, y / h) ** p)


# ---------------- 작물 (밭 한 칸 = 1.06) ----------------
def spots(n):
    return {1: [(0, 0)], 2: [(-.24, .05), (.24, -.05)], 3: [(-.27, .2), (.27, .14), (0, -.24)], 4: [(-.25, .25), (.25, .23), (-.24, -.24), (.26, -.25)]}[n]


def tuft(m, n, h, col, top, w=.07, lean=12, bend=35, y=0, seed=2):
    r = random.Random(seed)
    for i in range(n): m.leaf(w, h * r.uniform(.8, 1.1), (0, y, 0), col, i * 360 / n + r.uniform(-15, 15), lean + r.uniform(-6, 10), bend, top=top, sway=sw(h + y))


def bloom_tulip(p, y, c, s=1.0, seg=10):
    p.lathe([(0, 0), (.07, .02), (.098, .08), (.09, .15), (.062, .2), (.05, .17), (0, .1)], (0, y, 0), c[0], seg, top=c[1], scale=s, sway=lambda _: .6)


TUL = [('#F07C8C', '#FFB3B8'), ('#FFC94D', '#FFE79A'), ('#F6F0E6', '#FFFFFF'), ('#C58BD6', '#E6BDF0')]


def berry(p, at, s=1.0, rot=(0, 0, 0), seg=10):
    q = Model('q')
    q.lathe([(0, -.13), (.035, -.115), (.075, -.04), (.08, .01), (.05, .045), (0, .05)], (0, 0, 0), '#D93A42', seg, top='#F2616A', sharp=180)
    for t in range(5): q.leaf(.035, .07, (0, .045, 0), G['deep'], t * 72, 80, 40, n=2)
    if seg > 10:   # 크게 보는 아이콘에만 씨
        for y, n, rr in ((.0, 8, .08), (-.035, 7, .076), (-.07, 6, .062), (-.1, 4, .045)):
            for k in range(n): a = k * 6.283 / n + y * 20; q.ball((.004, .0065, .004), (rr * math.cos(a), y, rr * math.sin(a)), '#FFD98A', seg=6)
    p.merge(q, xf(at, rot, s))


def lav(p, h, fl, seed):
    r = random.Random(seed)
    tuft(p, 7, .2, '#6E9468', '#A8C79A', .04, 25, 30, 0, seed)
    for i in range(7):
        a, t = i * 2.399, 7 + 13 * (i / 7); q = Model('q'); hh = h * r.uniform(.85, 1.08)
        q.cyl(.009, hh, (0, 0, 0), '#8DB07C', seg=5, bev=0, sway=sw(h))
        if fl:
            for k in range(4): q.ball((.036 - k * .005, .034, .036 - k * .005), (0, hh * .62 + k * .052, 0), '#8E74C9', seg=5, top='#BBA3EA', sway=lambda y: .8)
        p.merge(q, xf((.05 * math.cos(a), 0, .05 * math.sin(a)), (t * math.cos(a), 0, t * math.sin(a))))


def wheat(p, h, ripe, seed):
    r = random.Random(seed); c, t = ('#D9A640', '#F3CF70') if ripe else (G['leaf'], '#B9D97C')
    for i in range(7):
        a, l = i * 2.4, 5 + 12 * (i / 7); q = Model('q'); hh = h * r.uniform(.85, 1.1); q.cyl(.01, hh, (0, 0, 0), c, seg=5, bev=0, sway=sw(h * 1.3))
        q.leaf(.035, .2, (0, hh * .3, 0), c, i * 80, 30, 60, top=t, n=3, sway=sw(h * 1.3))
        if ripe:
            for k in range(5):
                for s in (-1, 1): q.ball((.02, .034, .018), (s * .018, hh - .02 + k * .036, 0), c, (0, 0, -s * 22), seg=5, top=t, sway=lambda y: .85)
        p.merge(q, xf((.06 * math.cos(a), 0, .06 * math.sin(a)), (l * math.sin(a), 0, -l * math.cos(a))))


# ---------------- 밭 · 땅 ----------------
@model
def soil(m):
    m.box((1.08, .14, 1.08), (0, .01, 0), '#8F6749', bev=.05, seg=3)
    for i in range(4): m.ball((.5, .055, .115), (0, .075, -.375 + .25 * i), '#7D573D', seg=12, top='#A0755A')


@model
def plot_sign(m):
    m.cyl(.035, .62, (0, 0, 0), G['wood'], seg=8); m.box((.62, .36, .06), (0, .58, .03), G['wood2'], bev=.05, seg=3)
    m.box((.24, .055, .03), (0, .58, .065), G['white'], bev=.015); m.box((.055, .24, .03), (0, .58, .065), G['white'], bev=.015)


@model
def grass(m):
    r = random.Random(1)
    for i in range(7): m.leaf(.05, r.uniform(.13, .24), (r.uniform(-.06, .06), 0, r.uniform(-.06, .06)), '#7DB35F', i * 52, 14, 34, top='#B7DB7F', n=3, sway=sw(.3), kind=LEAF)


@model
def daisy(m):
    for i, (x, z) in enumerate(((0, 0), (.13, .08), (-.08, .12))):
        h = .15 + .03 * i; m.cyl(.008, h, (x, 0, z), G['stem'], seg=5, bev=0)
        for t in range(7): m.leaf(.035, .055, (x, h, z), G['white'], t * 51, 80, 0, n=2)
        m.ball((.022, .015, .022), (x, h + .008, z), G['butter'], seg=7)


@model
def rock(m): m.fuse([((.22, .15, .18), (0, .07, 0)), ((.13, .1, .13), (.18, .04, .07)), (.09, (-.16, .04, .1))], '#B9B4AC', .04, 260, 3, top='#DAD5CB')


@model
def stone(m):
    for r, x, z in ((.25, -.17, -.12), (.2, .24, .14), (.13, -.12, .3), (.11, .26, -.3)): m.lathe([(0, .055), (r * .86, .055), (r, .03), (r, -.03)], (x, 0, z), '#CFC9BD', 9, top='#E6E0D4', rot=(0, r * 900, 0))


# ---------------- 집 ----------------
def window(m, x, y, z, rot=0, w=.62, h=.66):
    q = Model('q')
    q.box((w + .16, h + .16, .08), (0, 0, 0), G['white'], bev=.03); q.box((w, h, .05), (0, 0, .035), '#FFE7A8', bev=.01, kind=GLOW)
    q.box((.045, h, .05), (0, 0, .055), G['white'], bev=.01); q.box((w, .045, .05), (0, 0, .055), G['white'], bev=.01)
    q.box((w + .24, .16, .2), (0, -h / 2 - .14, .1), G['wood2'], bev=.03)
    r = random.Random(5)
    for i in range(7): q.ball(r.uniform(.055, .08), (-w / 2 + i * w / 6, -h / 2 - .03 + r.uniform(0, .04), .12 + r.uniform(-.03, .05)), ['#F07C8C', '#FFFBF2', '#FFC94D'][i % 3], seg=8)
    for i in range(6): q.ball(.06, (-w / 2 + .05 + i * w / 5.5, -h / 2 - .08, .14), G['leaf'], seg=7)
    m.merge(q, xf((x, y, z), (0, rot, 0)))


def shingles(m, W, L, pitch, ridge, col, col2, thick=.1):
    """맞배지붕: 용마루는 z 방향이 아니라 x 방향. W 앞뒤 폭 · L 용마루 길이"""
    slope = (W / 2) / math.cos(math.radians(pitch)); rows = 6; step = slope / rows
    for side in (1, -1):
        for i in range(rows):
            t = (i + .5) * step; y = ridge - t * math.sin(math.radians(pitch)); z = side * t * math.cos(math.radians(pitch))
            n = 9; w = L / n
            for j in range(n + (i % 2)):
                x = -L / 2 + w * (j + (0 if i % 2 else .5)); ww = w * .985
                if i % 2 and j in (0, n): ww *= .5; x += w * .25 * (1 if j == 0 else -1)
                m.box((ww, thick, step * 1.22), (x, y + .02, z), col if (i * 3 + j * 5) % 4 else col2, (side * (pitch - 4), 0, 0), bev=.03, seg=1)
    m.cyl(.09, L + .1, (-L / 2 - .05, ridge + .06, 0), col2, (0, 0, -90), seg=10)


@model
def house(m):
    # 몸채: 크림 벽 · 하늘빛 기와 · 나무 데크
    m.box((3.5, .26, 3.0), (0, .13, 0), G['stone'], bev=.06, seg=3)
    m.box((3.2, 1.75, 2.7), (0, 1.1, 0), '#FFF1D2', bev=.07, seg=3)
    for x in (-1, 1): # 박공벽
        q = Model('q'); import bmesh
        bm = bmesh.new(); vs = [bm.verts.new((s * .06, *p)) for s in (-1, 1) for p in ((0, -1.32), (0, 1.32), (1.27, 0))]
        bm.faces.new(vs[:3]); bm.faces.new(vs[3:]); [bm.faces.new((vs[i], vs[(i + 1) % 3], vs[3 + (i + 1) % 3], vs[3 + i])) for i in range(3)]
        q.add(bm, '#FFF1D2'); m.merge(q, xf((x * 1.52, 1.93, 0)))
    shingles(m, 3.5, 3.7, 43, 3.36, G['roof'], '#7BA0CB')
    for x in (-1.6, 1.6):
        for z in (-1.35, 1.35): m.box((.13, 1.8, .13), (x, 1.1, z), G['wood2'], bev=.03)
    m.box((3.3, .12, .1), (0, 1.94, 1.38), G['wood2'], bev=.03)
    # 문 + 작은 지붕
    m.box((.92, 1.42, .1), (-.72, .94, 1.36), G['white'], bev=.04); m.box((.74, 1.28, .1), (-.72, .88, 1.39), G['navy'], bev=.05, seg=3)
    m.box((.34, .34, .06), (-.72, 1.2, 1.43), '#FFE7A8', bev=.03, kind=GLOW); m.ball(.045, (-.47, .82, 1.47), G['butter'], seg=8)
    for i in range(6): m.box((.21, .07, .72), (-1.27 + .22 * i, 1.8, 1.78), [G['butter'], G['white']][i % 2], (24, 0, 0), bev=.025)
    m.lathe([(.2, 0), (.24, .025), (.2, .05), (.13, .05), (.1, .025), (.13, 0)], (-.72, 1.42, 1.47), G['deep'], 14, (90, 0, 0), top=G['leaf2'])
    m.box((1.4, .13, .8), (-.72, .2, 1.75), G['wood2'], bev=.03); m.box((1.0, .12, .3), (-.72, .07, 2.26), G['wood2'], bev=.03)
    window(m, .78, 1.12, 1.37); window(m, 1.62, 1.12, 0, 90); window(m, 1.6, 2.35, 0, 90, .42, .42)
    # 굴뚝 · 화분
    m.box((.46, 1.1, .46), (.95, 3.15, -.55), '#D99B7C', bev=.05); m.box((.58, .16, .58), (.95, 3.7, -.55), G['cream'], bev=.04)
    for x, z, c in ((-1.32, 1.75, '#F4A9B8'), (.02, 1.95, '#FFC94D')):
        m.lathe([(0, 0), (.13, 0), (.17, .24), (.19, .26), (.17, .28), (0, .26)], (x, .26 if x < -1 else 0, z), '#D98C66', 12)
        for k in range(9): a = k * 2.4; m.ball(.075, (x + .1 * math.cos(a) * (k / 6), (.62 if x < -1 else .36) + .05 * (k % 3), z + .1 * math.sin(a) * (k / 6)), c if k % 2 else G['leaf'], seg=8)


@model
def coop(m):
    m.box((1.7, 1.0, 1.25), (0, .72, 0), '#F2C9A0', bev=.05); m.box((1.8, .22, 1.35), (0, .12, 0), G['stone'], bev=.05)
    for i in range(7): m.box((.035, .98, .03), (-.72 + .24 * i, .72, .63), '#DDAE82', bev=.01)
    shingles(m, 1.75, 2.0, 38, 1.98, '#E08A6E', '#EFA68B', .08)
    for x in (-1, 1):
        import bmesh
        bm = bmesh.new(); vs = [bm.verts.new((s * .05, *p)) for s in (-1, 1) for p in ((0, -.62), (0, .62), (.52, 0))]
        bm.faces.new(vs[:3]); bm.faces.new(vs[3:]); [bm.faces.new((vs[i], vs[(i + 1) % 3], vs[3 + (i + 1) % 3], vs[3 + i])) for i in range(3)]
        m.add(bm, '#F2C9A0', m=xf((x * .8, 1.2, 0)))
    m.cyl(.36, .06, (-.3, .62, .6), G['white'], (90, 0, 0), seg=20); m.cyl(.29, .07, (-.3, .62, .61), '#5A4038', (90, 0, 0), seg=20)
    m.box((.42, .05, .9), (-.3, .2, 1.0), G['wood2'], (24, 0, 0), bev=.015)
    m.box((.4, .4, .06), (.48, .82, .63), G['white'], bev=.03); m.box((.3, .3, .06), (.48, .82, .65), '#FFE7A8', bev=.02, kind=GLOW)
    for i in range(3): m.ball((.24, .15, .2), (-1.15 + .14 * i, .1 + .06 * (i % 2), .35 - .3 * i), '#F0D27E', seg=10, top='#FFE9A6')


@model
def fence(m):
    for x in (-.36, 0, .36): m.box((.12, .62, .06), (x, .3, 0), G['white'], bev=.035, seg=3)
    for y in (.2, .43): m.box((1.02, .075, .045), (0, y, -.03), '#F1E7D3', bev=.02)


@model
def mailbox(m):
    m.cyl(.05, .7, (0, 0, 0), G['wood'], seg=9); m.box((.34, .06, .5), (0, .72, 0), G['wood2'], bev=.02)
    m.box((.32, .2, .5), (0, .83, 0), '#E2675C', bev=.04); m.cyl(.16, .5, (0, .92, -.25), '#E2675C', (90, 0, 0), seg=18, top='#F28A7E'); m.box((.2, .03, .02), (0, .87, .255), G['white'], bev=.005)
    m.box((.03, .2, .04), (.19, .98, .02), G['butter'], bev=.01); m.box((.03, .09, .14), (.19, 1.06, .07), G['butter'], bev=.01)


@model
def board(m):
    for x in (-.55, .55): m.cyl(.055, 1.35, (x, 0, 0), G['wood'], seg=9)
    m.box((1.3, .8, .08), (0, .88, .02), '#D9AF7F', bev=.03); m.box((1.42, .1, .14), (0, 1.3, .02), G['wood'], bev=.03); m.box((1.42, .08, .12), (0, .46, .02), G['wood'], bev=.03)
    for s in (-1, 1): m.box((.85, .07, .46), (s * .39, 1.52, .03), [G['roof'], '#7BA0CB'][s > 0], (0, 0, -s * 20), bev=.03)
    for x, y, c, r in ((-.36, .92, G['white'], 5), (.03, .86, '#FFF2B2', -4), (.4, .93, '#DCEAF8', 6)):
        m.box((.3, .38, .02), (x, y, .075), c, (0, 0, r), bev=.006); m.ball(.03, (x, y + .16, .095), G['red'], seg=8)
        for k in range(3): m.box((.18, .018, .01), (x, y + .04 - .07 * k, .088), '#A9B4C2', (0, 0, r), bev=0)


def gable(m, x, W, y, rise, col):
    import bmesh
    for s in (-1, 1):
        bm = bmesh.new(); vs = [bm.verts.new((t * .05, *p)) for t in (-1, 1) for p in ((0, -W / 2), (0, W / 2), (rise, 0))]
        bm.faces.new(vs[:3]); bm.faces.new(vs[3:]); [bm.faces.new((vs[i], vs[(i + 1) % 3], vs[3 + (i + 1) % 3], vs[3 + i])) for i in range(3)]
        m.add(bm, col, m=xf((s * x, y, 0)))


def hut(m, wall, roof, roof2, door, w=1.8, d=1.45, h=1.05):
    m.box((w + .16, .18, d + .16), (0, .09, 0), G['stone'], bev=.05); m.box((w, h, d), (0, .15 + h / 2, 0), wall, bev=.05, seg=3); gable(m, w / 2 - .06, d, .15 + h, d / 2 * .84, wall)
    shingles(m, d + .32, w + .26, 40, .15 + h + d / 2 * .84 + .16, roof, roof2, .08)
    for x in (-1, 1): m.box((.09, h, .09), (x * w / 2, .15 + h / 2, d / 2), G['wood2'], bev=.02)
    m.box((.5, .84, .08), (-w * .24, .55, d / 2), G['white'], bev=.03); m.box((.38, .74, .08), (-w * .24, .52, d / 2 + .02), door, bev=.04, seg=3); m.ball(.03, (-w * .24 + .12, .5, d / 2 + .07), G['butter'], seg=8)
    m.box((.6, .1, .34), (-w * .24, .06, d / 2 + .2), G['wood2'], bev=.03)
    window(m, w * .24, .74, d / 2 + .01, 0, .4, .4); window(m, w / 2 + .01, .76, 0, 90, .36, .38)


def signboard(m, x, y, z, art):
    m.box((.05, .05, .4), (x, y + .2, z - .1), G['wood'], bev=.01); q = Model('q'); q.lathe([(0, .025), (.17, .025), (.2, .015), (.2, -.015), (.17, -.025), (0, -.025)], (0, 0, 0), G['cream'], 18, (0, 0, 90)); art(q); m.merge(q, xf((x, y - .03, z)))


@model
def kitchen(m):   # 부엌: 벽돌 화덕 굴뚝 · 빵 간판
    m.soft = .65; hut(m, '#FFE9CF', '#D9795B', '#E99777', '#8B5B3E')
    m.box((.4, .9, .4), (.52, 1.9, -.3), '#C98568', bev=.04); m.box((.5, .12, .5), (.52, 2.36, -.3), G['cream'], bev=.03)
    signboard(m, -.98, 1.15, .95, lambda q: [q.ball((.03, .06, .1), (s * .03, 0, 0), '#D9934A', seg=10) for s in (-1, 1)])
    m.lathe([(0, 0), (.16, 0), (.2, .16), (.21, .3), (.17, .34), (0, .32)], (1.2, 0, .5), '#E9D6B0', 12, top='#FFF4DC'); m.rope([(1.11, .33, .5), (1.2, .37, .5), (1.29, .33, .5)], .02, G['wood'], 5)
    m.cyl(.06, .4, (1.15, .07, .05), G['wood'], (90, 0, 0), seg=8); m.cyl(.06, .4, (1.28, .07, .05), G['wood2'], (90, 0, 0), seg=8); m.cyl(.06, .4, (1.21, .18, .05), G['wood'], (90, 0, 0), seg=8)


@model
def florist(m):   # 꽃집: 유리 온실 느낌의 연둣빛 지붕 · 화분
    m.soft = .65; hut(m, '#FBF3E4', '#8DB88A', '#AFD3A6', '#5E8FA8')
    for i in range(6): m.box((.17, .05, .5), (-.02 + .17 * i, 1.12, .92), ['#F4A9B8', '#FFFBF2'][i % 2], (22, 0, 0), bev=.015)
    signboard(m, -.98, 1.1, .95, lambda q: [q.ball((.03, .045, .045), (0, .06 * math.cos(a * 1.257), .06 * math.sin(a * 1.257)), '#F4A9B8', seg=8) for a in range(5)] + [q.ball(.035, (0, 0, 0), G['butter'], seg=8)])
    m.box((.95, .3, .3), (.5, .15, 1.0), G['wood2'], bev=.03); r = random.Random(4)
    for i in range(14): m.ball(r.uniform(.05, .075), (.1 + .062 * i, .33 + r.uniform(0, .1), 1.0 + r.uniform(-.1, .1)), ['#F07C8C', '#FFC94D', '#B79AE0', '#FFFBF2', G['leaf']][i % 5], seg=8)
    for x, c in ((1.12, '#B79AE0'), (1.3, '#F07C8C')): m.lathe([(0, 0), (.08, 0), (.11, .16), (0, .15)], (x, 0, .3), '#D98C66', 10); [m.ball(.055, (x + .06 * math.cos(k * 2.1), .25 + .03 * (k % 2), .3 + .06 * math.sin(k * 2.1)), c if k % 2 else G['leaf'], seg=7) for k in range(6)]


@model
def knithut(m):   # 뜨개방: 문 앞 커다란 실뭉치
    m.soft = .65; hut(m, '#F6DDE0', '#8A7DB5', '#A99CD0', '#B45A6A')
    signboard(m, -.98, 1.1, .95, lambda q: [q.ball(.075, (0, 0, 0), '#E58FA2', seg=12)])
    def yarn(x, z, r, c, t):
        m.ball(r, (x, r * .97, z), c, seg=16)
        for k in range(3):
            for i in range(-2, 3): o = i * r * .3; rr = math.sqrt(max(.001, (r * 1.03) ** 2 - o * o)); q = Model('q'); q.lathe([(rr - r * .06, -r * .1), (rr + r * .05, 0), (rr - r * .06, r * .1)], (0, o, 0), t, 14); m.merge(q, xf((x, r * .97, z), ((90, 0, 30), (20, 0, -50), (60, 0, 110))[k], 1 - .012 * k))
    yarn(.75, 1.05, .3, '#D9778C', '#F2A3B5'); yarn(1.2, .72, .2, '#7FA8D6', '#A8C6E7'); yarn(.32, 1.15, .15, '#F0C24D', '#FFE08A')
    for s in (-1, 1): m.cyl(.018, .75, (.78 + s * .02, .35, 1.0), G['wood2'], (12, 0, -s * 24), seg=7, bev=0); m.ball(.035, (.78 + s * .33, 1.02, 1.15), G['wood'], seg=8)


# ---------------- 나무 · 장식 ----------------
def crown(m, balls, c, t, keep=900, kind=LEAF): m.fuse(balls, c, .09, keep, 3, .05, top=t, kind=kind, sway=lambda y: max(0, (y - .7) / 2.2))


def trunk(m, h, r=.13):
    m.rope([(0, -.02, 0), (.01, h * .3, .01), (-.02, h * .7, 0), (.02, h, 0)], r, G['wood'], 9)
    for a in (0, 2.1, 4.2): m.rope([(.02, .1, 0), (.17 * math.cos(a), .02, .17 * math.sin(a)), (.27 * math.cos(a), -.05, .27 * math.sin(a))], r * .5, G['wood'], 6)


@model
def tree(m):
    trunk(m, 1.0); crown(m, [(.62, (0, 1.45, 0)), (.44, (.4, 1.2, .16)), (.46, (-.4, 1.28, -.08)), (.42, (.02, 1.25, .42)), (.4, (.08, 1.95, -.06)), (.36, (-.05, 1.2, -.42))], '#5C9A54', '#A9D075')


@model
def pine(m):
    trunk(m, .5, .11)
    for i, (r, y) in enumerate(((.66, .42), (.54, .88), (.4, 1.32), (.25, 1.74))): m.lathe([(0, .62), (r * .32, .36), (r * .78, .1), (r, 0), (r * .9, -.05), (0, .06)], (0, y, 0), '#3F7A58', 13, top='#7DB37D', sway=sw(3), rot=(0, i * 20, 0))


@model
def cherry(m):
    trunk(m, 1.05, .12); m.rope([(0, .75, 0), (.25, 1.05, .1), (.42, 1.3, .12)], .06, G['wood'], 7)
    crown(m, [(.55, (0, 1.5, 0)), (.45, (.48, 1.36, .16)), (.45, (-.46, 1.38, -.02)), (.4, (.03, 1.32, .44)), (.38, (.1, 1.92, -.08)), (.36, (-.1, 1.3, -.42))], '#F2A3B5', '#FFDCE2', kind=PLAIN)
    r = random.Random(2)
    for i in range(16):
        a, d = r.uniform(0, 6.3), r.uniform(.2, .75); m.ball((.035, .008, .03), (d * math.cos(a), .012, d * math.sin(a)), '#FFC9D3', seg=6)


@model
def bush(m):
    m.fuse([(.3, (0, .24, 0)), (.23, (.25, .2, .08)), (.24, (-.24, .2, .02)), (.22, (.03, .2, .24))], '#4E8A52', .06, 500, 3, .03, top='#8FC06C', kind=LEAF, sway=sw(.9))
    for i, (x, y, z) in enumerate(((.02, .5, .1), (.27, .37, .2), (-.24, .4, .16), (.05, .3, .42), (-.12, .42, -.2), (.33, .33, -.08), (-.38, .27, .02))):
        q = Model('q')
        for k in range(11):
            a = k * 2.4; f = 1 - k / 11; rr = math.sqrt(max(0, 1 - f * f * .9)); q.ball(.034, (.1 * rr * math.cos(a), .08 * f, .1 * rr * math.sin(a)), ['#8FB3E3', '#B9A7E6', '#F3B6CC'][i % 3], seg=5, top='#EAF1FC')
        m.merge(q, xf((x, y, z), (z * 60, 0, -x * 60)))


@model
def flowers(m):
    r = random.Random(8); cols = ['#F07C8C', '#FFC94D', '#FFFBF2', '#B79AE0', '#FF9F6B']
    m.box((.86, .1, .86), (0, .02, 0), '#8F6749', bev=.05)
    for i in range(12):
        a = i * 2 * math.pi / 12
        m.ball((.09, .08, .07), (.44 * max(-1, min(1, 1.3 * math.cos(a))), .05, .44 * max(-1, min(1, 1.3 * math.sin(a)))), '#D8D1C4', seg=8)
    for i in range(13):
        x, z = (i % 4 - 1.5) * .2 + r.uniform(-.04, .04), (i // 4 - 1.4) * .22 + r.uniform(-.04, .04); h = r.uniform(.2, .36); c = cols[i % 5]
        m.cyl(.012, h, (x, .05, z), G['stem'], seg=5, bev=0); m.leaf(.06, .14, (x, .07, z), G['leaf'], i * 80, 40, 40, n=3)
        for t in range(6): m.leaf(.065, .085, (x, h + .05, z), c, t * 60, 70, 10, n=2, sway=lambda y: .5)
        m.ball((.03, .022, .03), (x, h + .065, z), G['butter'] if c != '#FFC94D' else '#B5713B', seg=7)


@model
def bench(m):
    for x in (-.36, .36): m.box((.07, .3, .32), (x, .15, 0), G['navy'], bev=.02); m.box((.07, .42, .06), (x, .5, -.17), G['navy'], (-10, 0, 0), bev=.02)
    for z in (-.1, .02, .14): m.box((.94, .05, .1), (0, .32, z), G['wood2'], bev=.02)
    for y in (.46, .6): m.box((.94, .1, .045), (0, y, -.165 - (y - .46) * .17), G['wood2'], (-10, 0, 0), bev=.02)
    m.box((.24, .2, .09), (.27, .44, -.09), G['butter'], (-18, 0, 8), bev=.05, seg=3)


@model
def lamp(m):
    m.lathe([(0, .1), (.1, .1), (.13, .05), (.15, 0)], (0, 0, 0), G['navy'], 12); m.cyl(.035, 1.35, (0, .05, 0), G['navy'], seg=9)
    m.lathe([(0, 0), (.1, .0), (.13, .22), (0, .23)], (0, 1.42, 0), '#FFE9A8', 8, kind=GLOW); m.lathe([(.17, 0), (.1, .1), (.03, .14), (0, .2)], (0, 1.64, 0), G['navy'], 8); m.cyl(.12, .04, (0, 1.39, 0), G['navy'], seg=8)
    m.rope([(0, 1.12, 0), (.14, 1.16, 0), (.2, 1.09, 0)], .014, G['navy'], 5); m.ball((.09, .07, .09), (.2, 1.0, 0), '#F4A9B8', seg=8); m.ball((.08, .06, .08), (.22, .95, .02), G['leaf'], seg=8)


@model
def scarecrow(m):
    m.cyl(.035, 1.15, (0, 0, 0), G['wood'], seg=8); m.cyl(.03, 1.0, (-.5, .8, 0), G['wood'], (0, 0, -90), seg=8)
    m.lathe([(.2, .45), (.17, .7), (.13, .9), (0, .93)], (0, 0, 0), G['roof'], 12, top='#8FB2DA')
    for s in (-1, 1): m.cyl(.085, .34, (s * .1, .82, 0), G['roof'], (0, 0, -s * 92), top_r=.1, seg=10); [m.leaf(.03, .13, (s * .43, .81, 0), '#F0D27E', k * 72, 80 if k % 2 else 60, 10, n=2) for k in range(5)]
    m.ball((.19, .18, .18), (0, 1.1, 0), '#F3DDB0', seg=14); m.lathe([(0, .27), (.09, .25), (.13, .08), (.31, .03), (.31, 0), (0, .02)], (0, 1.19, 0), '#E3B45F', 16, rot=(-6, 0, 5))
    m.cyl(.137, .05, (0, 1.27, 0), G['red'], (-6, 0, 5), seg=16)
    for s in (-1, 1): m.ball(.022, (s * .07, 1.12, .17), G['ink'], seg=7); m.ball((.035, .02, .01), (s * .12, 1.06, .155), '#F2A58E', seg=7)
    m.rope([(-.05, 1.045, .172), (0, 1.025, .18), (.05, 1.045, .172)], .009, G['ink'], 5)


@model
def picnic(m):
    for i in range(6):
        for j in range(6): m.box((.158, .03, .158), (-.395 + .158 * i, .015, -.395 + .158 * j), ['#F3A3A3', '#FFF8EC', '#F9CFCB'][(i % 2) + (j % 2)] if (i % 2) + (j % 2) < 2 else '#E77F7F', bev=0)
    m.box((.32, .16, .22), (-.18, .12, -.16), '#C79A6B', bev=.04, seg=3); m.rope([(-.32, .18, -.16), (-.27, .34, -.16), (-.09, .34, -.16), (-.04, .18, -.16)], .016, G['wood'], 6)
    m.lathe([(0, 0), (.09, 0), (.13, .025), (0, .02)], (.17, .03, .14), G['white'], 14)
    for i in range(3): a = i * 2.1; berry(m, (.17 + .045 * math.cos(a), .1, .14 + .045 * math.sin(a)), .5, (180, 0, 0))
    m.cyl(.045, .09, (.22, .03, -.18), G['sky'], seg=10); m.cyl(.045, .09, (.05, .03, .3), G['butter'], seg=10)


@model
def swing(m):
    for x in (-.44, .44):
        for s in (-1, 1): m.cyl(.04, 1.5, (x, 0, s * .34), G['wood2'], (-s * 13, 0, 0), seg=8)
    m.cyl(.045, 1.1, (-.55, 1.45, 0), G['wood'], (0, 0, -90), seg=9)
    for x in (-.24, .24): m.cyl(.012, 1.05, (x, .42, .0), '#E9DDC4', seg=5, bev=0)
    m.box((.6, .055, .24), (0, .42, 0), G['butter'], bev=.02)
    for i in range(9): m.ball(.05, (-.45 + .112 * i, 1.5 + .02 * (i % 2), .03), [G['leaf'], '#F4A9B8', G['leaf2'], '#FFFBF2'][i % 4], seg=7)


@model
def tent(m):
    import bmesh
    for s in (-1, 1): m.box((.045, 1.06, .92), (s * .245, .44, 0), [G['cream'], '#FBE3A6'][s > 0], (0, 0, s * 28), bev=.015)
    bm = bmesh.new(); a = [bm.verts.new(p) for p in ((-.44, .02, -.42), (.44, .02, -.42), (0, .86, -.42))]; bm.faces.new(a)
    m.add(bm, '#EBCB88'); m.box((.86, .03, .9), (0, .015, 0), G['navy'], bev=.01); m.box((.3, .1, .62), (-.12, .07, .02), '#F4A9B8', bev=.045, seg=3); m.box((.24, .09, .16), (-.12, .13, -.26), G['white'], bev=.04)
    m.cyl(.02, 1.0, (0, .87, -.5), G['wood'], (90, 0, 0), seg=7)
    for i in range(7): t = i / 6; m.ball(.028, (.24 - .02, .12 + .7 * t, .47) if 0 else ((1 - t) * .43, .06 + .82 * t, .475), '#FFE39A', seg=7, kind=GLOW); m.ball(.028, (-(1 - t) * .43, .06 + .82 * t, .475), '#FFE39A', seg=7, kind=GLOW)


@model
def windmill(m):
    m.cyl(.42, 1.5, (0, .1, 0), G['cream'], top_r=.27, seg=12); m.cyl(.46, .16, (0, 0, 0), G['stone'], seg=12); m.lathe([(.36, 0), (.2, .22), (0, .4)], (0, 1.58, 0), G['roof'], 12, top='#8FB2DA')
    m.box((.26, .46, .06), (0, .36, .4), G['navy'], (-6, 0, 0), bev=.04, seg=3); m.box((.18, .2, .05), (0, 1.05, .335), '#FFE7A8', (-6, 0, 0), bev=.02, kind=GLOW)
    m.cyl(.05, .2, (0, 1.5, .24), G['wood'], (90, 0, 0), seg=9)


@model
def blades(m):   # 풍차 날개(돌아감) — 가운데가 원점
    for a in range(4):
        q = Model('q', False); q.box((.05, .82, .03), (0, .42, 0), G['wood'], bev=.01); q.box((.2, .56, .02), (.1, .5, 0), G['white'], bev=.01)
        for k in range(4): q.box((.2, .015, .03), (.1, .28 + .15 * k, .004), G['sky'], bev=0)
        m.merge(q, xf((0, 0, 0), (0, 0, a * 90)))
    m.ball((.07, .07, .05), (0, 0, .02), G['butter'], seg=10)


@model
def snowman(m):
    m.fuse([((.33, .3, .33), (0, .26, 0)), (.23, (0, .68, 0))], '#EEF4FB', .04, 700, 2, top='#FFFFFF'); m.cyl(.03, .19, (0, .68, .2), G['orange'], (90, 0, 0), top_r=.004, seg=8, bev=0)
    for s in (-1, 1): m.ball(.025, (s * .085, .75, .2), G['ink'], seg=7); m.ball((.035, .02, .012), (s * .14, .66, .185), '#F7B7B7', seg=7); m.rope([(s * .24, .45, 0), (s * .45, .6, .04), (s * .54, .72, .06)], .016, G['dark'], 5)
    m.lathe([(.18, -.045), (.225, 0), (.18, .045)], (0, .5, 0), G['red'], 16); m.box((.09, .26, .04), (.12, .37, .23), G['red'], (-14, 0, -8), bev=.02); m.lathe([(0, .2), (.15, .16), (.17, .03), (.2, 0), (0, 0)], (0, .85, 0), G['navy'], 14); m.ball(.055, (0, 1.07, 0), G['white'], seg=8)
    for y in (.2, .33): m.ball(.022, (0, y, .33), G['ink'], seg=7)


@model
def xmas(m):
    p = Model('p'); pine(p); m.merge(p, xf((0, 0, 0), (0, 0, 0), .86)); r = random.Random(5); cols = ['#E2574C', '#FFD35C', '#FFFBF2', '#7FA8D6']
    for i in range(30):
        t = i / 30; y = .42 + 1.42 * t; rr = (.6 - .5 * t) * (1 - .18 * ((t * 4) % 1)); a = i * 2.4
        m.ball(.05 if i % 3 else .035, (rr * math.cos(a), y, rr * math.sin(a)), cols[i % 4] if i % 3 else '#FFE9A0', seg=8, kind=PLAIN if i % 3 else GLOW)
    for k in range(5): m.leaf(.075, .17, (0, 2.08, 0), '#FFD35C', 0, k * 72, 0, .05, 2, 0, kind=GLOW)
    for x, z, c, d in ((.4, .35, G['red'], G['white']), (-.36, .42, G['sky'], G['butter'])): m.box((.22, .2, .22), (x, .1, z), c, (0, 20, 0), bev=.015); m.box((.05, .21, .23), (x, .1, z), d, (0, 20, 0), bev=.005); m.box((.23, .21, .05), (x, .1, z), d, (0, 20, 0), bev=.005)


@model
def lily(m):
    m.lathe([(0, .02), (.2, .03), (.22, .015), (0, 0)], (0, 0, 0), '#6FAE6B', 12, top='#9CCB7C'); m.lathe([(0, .02), (.12, .03), (.13, .015), (0, 0)], (.28, 0, .12), '#6FAE6B', 10)
    for k in range(12): m.leaf(.055, .1, (0, .03, 0), '#F7B6C6' if k < 7 else '#FFE3EA', k * 51, 60 - 30 * (k > 6), 10, n=2)


# ---------------- 동물 ----------------
def eyes(m, x, y, z, r=.024, cheek=None, cy=-.05, cx=.045):
    for s in (-1, 1):
        m.ball((r, r * 1.15, r * .7), (s * x, y, z), G['ink'], seg=9); m.ball(r * .34, (s * x + r * .3, y + r * .45, z + r * .6), '#FFFFFF', seg=6)
        if cheek: m.ball((r * 1.4, r * .8, r * .4), (s * (x + cx), y + cy, z - .012), cheek, seg=8)


@model
def hen(m):
    m.soft = .7
    m.fuse([((.2, .185, .24), (0, .27, -.02)), (.125, (0, .42, .13)), (.115, (0, .5, .15)), ((.1, .12, .11), (0, .4, -.24), (35, 0, 0))], '#FFF9EC', .024, 1100, 5, top='#FFFFFF')
    for s in (-1, 1): m.fuse([((.05, .1, .15), (s * .19, .28, -.03), (15, 0, 0))], '#F6E4C4', .02, 160, 2); m.cyl(.016, .12, (s * .075, 0, 0), G['orange'], seg=6, bev=0); m.box((.09, .02, .12), (s * .075, .01, .03), G['orange'], bev=.008)
    for z, y, r in ((.2, .61, .034), (.15, .635, .042), (.1, .615, .034)): m.ball((.022, r, r), (0, y, z), '#E5534A', seg=8)
    m.cyl(.034, .085, (0, .49, .255), '#F5A53A', (90, 0, 0), top_r=.004, seg=8, bev=0); m.ball((.02, .035, .018), (0, .435, .255), '#E5534A', seg=7)
    eyes(m, .066, .53, .242, .017, '#F9C6BB', -.035, .018)


@model
def sheep(m):
    m.soft = .8
    r = random.Random(3); b = [((.3, .26, .36), (0, .47, -.04))]
    for i in range(34):
        y = 1 - 2 * (i + .5) / 34; a = i * 2.4; q = math.sqrt(1 - y * y); b.append((.115, (.27 * q * math.cos(a), .48 + .22 * y, -.04 + .33 * q * math.sin(a))))
    m.fuse(b, '#F3E9DA', .03, 1900, 2, top='#FFFDF7')
    m.fuse([((.135, .15, .15), (0, .6, .37)), ((.1, .09, .1), (0, .55, .45))], '#5B4A4C', .024, 420, 4, top='#6E5B5C')
    for i in range(7): a = i * .9; m.ball(.07, (.075 * math.cos(a), .745 + .02 * (i % 2), .33 + .075 * math.sin(a)), '#FFFDF7', seg=8)
    for s in (-1, 1):
        m.ball((.09, .035, .05), (s * .18, .63, .33), '#5B4A4C', (0, 0, -s * 20), seg=9)
        m.ball((.03, .034, .02), (s * .062, .625, .505), '#FFFFFF', seg=8); m.ball((.018, .022, .016), (s * .06, .623, .52), G['ink'], seg=8); m.ball((.025, .014, .01), (s * .085, .565, .525), '#E9A3A0', seg=7)
        for z in (-.2, .14): m.cyl(.05, .27, (s * .14, 0, z), '#5B4A4C', top_r=.045, seg=9)
    m.ball(.07, (0, .55, -.42), '#FFFDF7', seg=9)


@model
def cow(m):
    m.soft = .7
    m.fuse([((.27, .27, .42), (0, .58, -.06)), (.2, (0, .72, .3))], '#FFFAF0', .035, 900, 5, top='#FFFFFF'); m.fuse([((.19, .2, .19), (0, .9, .42)), ((.15, .11, .12), (0, .81, .53))], '#FFFAF0', .028, 700, 4)
    m.ball((.14, .095, .1), (0, .795, .575), '#F6BFB4', seg=14)
    for s in (-1, 1): m.ball((.018, .022, .01), (s * .05, .82, .668), '#B96F6A', seg=6); m.ball((.12, .05, .07), (s * .25, .95, .37), '#5C4A45' if s < 0 else '#FFFAF0', (0, 0, -s * 18), seg=9); m.cyl(.035, .11, (s * .1, 1.06, .38), '#E9D6B0', (0, 0, -s * 18), top_r=.012, seg=8, bev=0)
    for at, r in (((.215, .64, -.14), (.05, .14, .16)), ((-.21, .56, .06), (.055, .13, .13)), ((-.1, .83, -.2), (.15, .05, .14)), ((.13, .8, .1), (.1, .06, .1)), ((-.12, .98, .5), (.075, .085, .085)), ((-.15, .55, -.36), (.09, .11, .09))): m.ball(r, at, '#5C4A45', seg=12)
    eyes(m, .1, .925, .588, .024, '#F9C6BB', -.05, .05)
    for s in (-1, 1):
        for z in (-.32, .18): m.cyl(.07, .5, (s * .14, .02, z), '#FFFAF0', top_r=.095, seg=10); m.cyl(.076, .09, (s * .14, 0, z), '#5C4A45', seg=10)
    m.ball((.12, .07, .12), (0, .33, -.16), '#F6BFB4', seg=10); m.rope([(0, .68, -.47), (.03, .5, -.54), (.02, .36, -.54)], .018, '#FFFAF0', 6); m.ball((.04, .07, .04), (.02, .32, -.54), '#5C4A45', seg=8)
    m.lathe([(.16, -.02), (.19, 0), (.16, .02)], (0, .72, .4), G['red'], 16, (62, 0, 0)); m.ball(.05, (0, .6, .52), G['butter'], seg=10)


@model
def cat(m):   # 앉아 있는 치즈 고양이
    c, w = '#F3B469', '#FFF6E6'
    m.fuse([((.17, .2, .17), (0, .19, -.03)), ((.14, .15, .13), (0, .32, .02)), ((.075, .06, .12), (.11, .05, .06)), ((.075, .06, .12), (-.11, .05, .06)), (.052, (.055, .22, .12), (.055, .04, .155)), (.052, (-.055, .22, .12), (-.055, .04, .155))], c, .02, 1200, 4, top='#F8C684')
    m.fuse([((.17, .145, .145), (0, .5, .07)), (.05, (.055, .455, .17)), (.05, (-.055, .455, .17))], c, .018, 800, 4, top='#F8C684')
    m.fuse([((.1, .1, .05), (0, .28, .13))], w, .018, 120, 2); m.ball((.075, .045, .035), (0, .455, .2), w, seg=10)
    for s in (-1, 1): m.cyl(.065, .13, (s * .1, .585, .06), c, (0, 0, -s * 14), top_r=.006, seg=6, bev=0); m.cyl(.04, .09, (s * .1, .59, .085), '#F6BFB4', (0, 0, -s * 14), top_r=.004, seg=5, bev=0); m.ball((.05, .032, .06), (s * .055, .032, .17), w, seg=9)
    for x in (-.05, 0, .05): m.ball((.014, .05, .03), (x, .61, .11), '#DF9446', (-35, 0, 0), seg=7)
    m.ball((.018, .013, .012), (0, .475, .235), '#E8837A', seg=7); eyes(m, .072, .515, .197, .023, '#F9B9A8', -.045, .04)
    m.rope([(0, .07, -.17), (.14, .05, -.24), (.26, .06, -.13), (.27, .1, .0)], .042, c, 9); m.ball(.045, (.27, .115, .015), w, seg=9)
    m.lathe([(.1, -.015), (.12, 0), (.1, .015)], (0, .385, .04), G['navy'], 14); m.ball(.025, (0, .36, .165), G['butter'], seg=8)


# ---------------- 준호 · 조안 (둥근 점토 인형, 키 1.15) ----------------
# 생김새는 사이트에 이미 있는 두 사람 그림(assets/img/capital/faces)을 따름:
#   준호 = 갈색 머리를 옆으로 넘김 · 하늘색 줄무늬 셔츠 / 조안 = 가운데 가르마 긴 웨이브 머리 · 빨간 카디건
def person(m, girl):
    from crops import face
    m.soft = .28
    skin = '#FFDFC8' if girl else '#FFD9BB'; hair, hair2 = ('#46332E', '#76564A') if girl else ('#4E3426', '#80573F')
    top_c, bot = ('#CC3B3B', '#FFF6E6') if girl else ('#BFD4EE', '#3D5478')
    for s in (-1, 1):
        m.cyl(.06, .22, (s * .085, .06, 0), skin if girl else bot, seg=10); m.ball((.075, .06, .105), (s * .085, .05, .02), '#8B4A3E' if girl else '#7A5138', seg=11)
        if girl: m.cyl(.062, .06, (s * .085, .08, 0), '#FFFFFF', seg=10)
        m.fuse([(.056, (s * .155, .56, 0), (s * .235, .38, .045))], top_c, .02, 160, 2); m.ball(.05, (s * .247, .345, .05), skin, seg=9)
        m.lathe([(.05, -.018), (.062, 0), (.05, .018)], (s * .238, .385, .046), '#B03030' if girl else '#FFFFFF', 10, (0, 0, s * 22))
    m.lathe([(0, .63), (.09, .62), (.15, .55), (.172, .42), (.178, .3), (0, .28)], (0, 0, 0), top_c, 18, sharp=180)
    if girl:
        m.lathe([(.17, .33), (.19, .3), (.262, .19), (.25, .175), (0, .22)], (0, 0, 0), bot, 20, top='#FFFDF6')
        m.fuse([((.06, .13, .03), (0, .49, .145), (-8, 0, 0))], '#FFFDF6', .015, 120, 1)
        for k in range(4): m.ball(.013, (.066, .56 - .062 * k, .153 + .008 * k), '#FFE9B8', seg=7)
        m.lathe([(.176, -.02), (.186, 0), (.176, .02)], (0, .315, 0), '#B03030', 18)
    else:
        for k in range(12):
            a = k * math.pi / 6 + .26; m.rope([(.092 * math.sin(a), .615, .092 * math.cos(a)), (.152 * math.sin(a), .55, .152 * math.cos(a)), (.174 * math.sin(a), .42, .174 * math.cos(a)), (.18 * math.sin(a), .3, .18 * math.cos(a))], .0055, '#FFFFFF', 4)
        for s in (-1, 1): m.box((.085, .05, .025), (s * .048, .6, .105), '#D5E3F5', (-20, 0, s * 26), bev=.01)
        for k in range(3): m.ball(.011, (0, .53 - .07 * k, .165 + .005 * k), '#FFFFFF', seg=7)
        m.lathe([(.178, .31), (.185, .28), (.172, .19), (0, .18)], (0, 0, 0), bot, 18, sharp=60); m.lathe([(.18, -.016), (.189, 0), (.18, .016)], (0, .305, 0), '#7A5138', 18); m.box((.04, .035, .015), (0, .305, .187), G['butter'], bev=.005)
    head = len(m.parts)   # 여기부터 머리 — 끝에서 살짝 위를 보게 젖힘(카메라가 위에서 봄)
    # 얼굴
    m.fuse([((.232, .215, .21), (0, .83, 0)), ((.185, .15, .17), (0, .755, .03))] if girl else [((.235, .22, .212), (0, .83, 0)), ((.198, .155, .175), (0, .75, .03))], skin, .025, 700, 4)
    face(m, .8, .222, 1.18, 'smile', .078, '#F9AFA2'); m.ball((.014, .011, .012), (0, .782, .226), '#F6C4A4', seg=7)
    for s in (-1, 1): # 눈썹 · 귀 · 속눈썹
        m.rope([(s * .062, .874, .2), (s * .095, .882, .192), (s * .13, .868, .176)], .006 if girl else .0095, hair2, 5); m.ball((.035, .05, .035), (s * .23, .79, 0), skin, seg=8)
        if girl: m.rope([(s * .12, .826, .192), (s * .138, .838, .178)], .0055, G['ink'], 4); m.ball(.014, (s * .238, .745, .015), G['butter'], seg=7)
    if girl:
        cap = [((.256, .212, .235), (0, .895, -.045)), ((.24, .22, .13), (0, .74, -.145))]
        for s in (-1, 1): # 이마를 드러내며 양옆으로 흐르는 가르마 + 어깨 아래까지 물결
            cap += [(.052, (s * .02, 1.075, .06), (s * .15, .985, .165)), (.056, (s * .15, .985, .165), (s * .222, .87, .11)), (.06, (s * .222, .87, .11), (s * .245, .74, .06)), (.066, (s * .245, .74, .06), (s * .2, .64, .085)), (.064, (s * .2, .64, .085), (s * .245, .54, .08)), (.056, (s * .245, .54, .08), (s * .195, .45, .115)), (.04, (s * .195, .45, .115), (s * .215, .38, .115)),
                    (.075, (s * .13, .66, -.17), (s * .17, .54, -.15)), (.07, (s * .17, .54, -.15), (s * .12, .42, -.17)), (.05, (s * .12, .42, -.17), (s * .15, .34, -.15))]
        cap += [(.08, (0, .6, -.18), (0, .4, -.18))]
        m.fuse(cap, hair, .02, 2400, 2, top=hair2)
    else:
        cap = [((.25, .2, .232), (0, .905, -.045)), ((.21, .13, .11), (0, .8, -.14)), (.05, (.205, .92, .06), (.225, .81, .02)), (.05, (-.205, .92, .06), (-.225, .81, .02))]
        # 왼쪽(보는 쪽 오른쪽) 가르마에서 이마 위로 풍성하게 넘긴 앞머리
        for x0, y0, x1, y1, z1, r in ((.09, 1.06, -.05, 1.06, .16, .07), (.09, 1.05, -.13, 1.01, .16, .066), (.08, 1.04, -.19, .95, .13, .056), (.1, 1.05, .15, .99, .15, .056), (.12, 1.03, .2, .93, .12, .048)): cap.append((r, (x0, y0, .04), (x1, y1, z1)))
        cap += [(.045, (-.19, .95, .13), (-.205, .885, .145)), (.04, (-.12, 1.0, .175), (-.1, .955, .2)), (.06, (.0, 1.06, -.05), (-.05, 1.075, -.02))]
        m.fuse(cap, hair, .02, 2000, 2, top=hair2)
    for part in m.parts[head:]: part[0].transform(xf((0, .66, 0), (-9, 0, 0)) @ xf((0, -.66, 0)))


@model
def junho(m): person(m, False)


@model
def joan(m): person(m, True)


# ---------------- 동물 이웃 (키 1 안팎) ----------------
def folk(m, fur, belly, wear, ears, extra=None, muzzle=None):
    m.soft = .6
    for s in (-1, 1):
        m.ball((.085, .06, .115), (s * .095, .055, .025), fur, seg=11); m.fuse([(.056, (s * .17, .46, 0), (s * .25, .31, .05))], wear[0], .02, 160, 2); m.ball(.056, (s * .262, .28, .055), fur, seg=9)
    m.fuse([((.2, .22, .185), (0, .3, 0)), ((.15, .13, .14), (0, .47, 0))], wear[0], .024, 600, 4, top=wear[1])
    m.fuse([((.265, .235, .24), (0, .76, 0)), ((.21, .15, .19), (0, .68, .035))], fur, .025, 900, 4); ears(m)
    m.ball(muzzle or (.105, .075, .07), (0, .685, .2), belly, seg=14); m.ball((.03, .022, .02), (0, .72, .268), G['ink'], seg=9)
    m.rope([(.036 * math.sin(math.radians(a)), .69 - .024 * math.cos(math.radians(a)), .262 + .008 * math.cos(math.radians(a))) for a in range(-80, 81, 20)], .006, G['ink'], 5)
    eyes(m, .115, .765, .222, .028, '#F7A9A0', -.06, .045)
    if extra: extra(m)


@model
def rabbit(m):   # 토끼 할머니: 안경 · 숄
    f = '#F4EADF'
    def ears(m):
        for s in (-1, 1): m.fuse([((.062, .2, .045), (s * .11, 1.1, -.03), (0, 0, -s * 12))], f, .018, 260, 2); m.ball((.035, .14, .02), (s * .112, 1.1, .008), '#F6BFC0', (0, 0, -s * 12), seg=9)
    def ex(m):
        for s in (-1, 1): m.lathe([(.05, -.006), (.057, 0), (.05, .006)], (s * .112, .752, .252), '#C79A3B', 16, (90, 0, 0))
        m.rope([(-.058, .755, .262), (0, .765, .272), (.058, .755, .262)], .006, '#C79A3B', 4)
        m.lathe([(.14, .56), (.21, .5), (.235, .4), (.225, .385), (.13, .5)], (0, 0, 0), '#B79AE0', 14, top='#D8C6F2'); m.ball(.03, (0, .47, .2), G['butter'], seg=8); m.ball(.07, (0, .22, -.2), '#FFFFFF', seg=9)
    folk(m, f, '#FFFFFF', ('#8FA9D8', '#A9C0E6'), ears, ex)


@model
def bear(m):   # 곰 아저씨: 체크 조끼 · 밀짚모자
    f = '#A9764C'
    def ears(m):
        for s in (-1, 1): m.ball((.085, .085, .05), (s * .19, .95, -.01), f, seg=12); m.ball((.05, .05, .02), (s * .19, .95, .035), '#D9AC7F', seg=10)
    def ex(m):
        m.lathe([(0, .17), (.1, .16), (.14, .06), (.3, .015), (.3, -.01), (0, 0)], (0, .97, -.03), '#E3B45F', 20, (-8, 0, 6), top='#F6D58E'); m.lathe([(.135, .02), (.146, .045), (.13, .07)], (0, .97, -.03), G['red'], 18, (-8, 0, 6))
        for k in range(3): m.ball(.018, (0, .47 - .09 * k, .16 + .022 * k), G['butter'], seg=7)
    folk(m, f, '#E3BE93', ('#4E8A52', '#6FA65B'), ears, ex, (.12, .085, .08))


@model
def squirrel(m):   # 다람쥐 제빵사: 요리사 모자 · 큰 꼬리
    f = '#D98B4F'
    def ears(m):
        for s in (-1, 1): m.cyl(.06, .14, (s * .17, .92, 0), f, (0, 0, -s * 12), top_r=.012, seg=9, bev=0)
    def ex(m):
        m.fuse([(.12, (0, .22, -.2), (0, .42, -.36)), (.16, (0, .42, -.36), (0, .74, -.36)), (.13, (0, .8, -.32), (0, .9, -.22))], '#C5743C', .035, 700, 4, top='#EBAE76')
        m.cyl(.125, .09, (0, .97, -.01), '#FFFFFF', seg=16); m.fuse([(.1, (.07, 1.1, 0)), (.1, (-.07, 1.1, 0)), (.1, (0, 1.12, .06)), (.1, (0, 1.12, -.06)), (.1, (0, 1.14, 0))], '#FFFFFF', .025, 500, 3)
        m.fuse([((.13, .17, .03), (0, .33, .18), (-4, 0, 0))], '#FFFFFF', .018, 160, 2); m.ball((.045, .02, .02), (0, .52, .16), G['red'], (0, 0, 20), seg=8); m.ball((.045, .02, .02), (0, .52, .16), G['red'], (0, 0, -20), seg=8)
    folk(m, f, '#FFF1DC', ('#F6E3C2', '#FFF4DE'), ears, ex)


@model
def lamb(m):   # 뜨개방 양 선생님
    f = '#FBEFDF'
    def ears(m):
        for s in (-1, 1): m.ball((.1, .042, .055), (s * .29, .78, 0), f, (0, 0, -s * 22), seg=10); m.ball((.06, .02, .03), (s * .3, .772, .022), '#F6BFC0', (0, 0, -s * 22), seg=8)
        b = [((.23, .12, .2), (0, .94, -.05))]
        for i in range(16): a = i * 2.4; q = math.sqrt((i + .5) / 16); b.append((.085, (.22 * q * math.cos(a), .97 + .07 * (1 - q), -.05 + .2 * q * math.sin(a))))
        m.fuse(b, '#F1E4D0', .025, 900, 2, top='#FFFDF7')
    def ex(m):
        m.lathe([(.15, -.045), (.2, 0), (.15, .045)], (0, .53, 0), '#E58FA2', 16, top='#F7B6C2'); m.box((.09, .22, .04), (.1, .4, .19), '#E58FA2', (-8, 0, -6), bev=.02)
        m.ball(.075, (-.27, .3, .12), G['sky'], seg=12); m.rope([(-.27, .37, .12), (-.2, .36, .2), (-.1, .28, .24)], .009, G['sky'], 5)
        for s in (-1, 1): m.cyl(.008, .22, (-.27, .3, .12), G['wood2'], (0, 0, s * 28), seg=5, bev=0)
    folk(m, f, '#FFFAF2', ('#7E9C8C', '#A3BBAA'), ears, ex)


@model
def fox(m):   # 여우 우체부: 모자 · 가방
    f = '#E9803E'
    def ears(m):
        for s in (-1, 1): m.cyl(.085, .19, (s * .165, .9, 0), f, (0, 0, -s * 14), top_r=.01, seg=9, bev=0); m.cyl(.05, .12, (s * .165, .91, .045), '#5B3A34', (0, 0, -s * 14), top_r=.006, seg=7, bev=0)
    def ex(m):
        m.fuse([(.075, (0, .18, -.17), (.12, .2, -.34)), (.1, (.12, .2, -.34), (.2, .36, -.42))], f, .03, 300, 3); m.ball((.085, .1, .085), (.225, .43, -.43), '#FFF6EA', (0, 0, -20), seg=10)
        for s in (-1, 1): m.ball((.1, .07, .06), (s * .12, .68, .165), '#FFF6EA', seg=11)
        m.cyl(.15, .1, (0, .96, .0), G['navy'], (-6, 0, 0), top_r=.17, seg=16); m.fuse([((.14, .02, .09), (0, .965, .15), (12, 0, 0))], '#22395C', .014, 160, 1); m.ball(.022, (0, 1.02, .165), G['butter'], seg=8)
        m.box((.2, .16, .09), (-.2, .27, .12), '#A9683F', (0, -20, 0), bev=.03); m.rope([(-.2, .34, .13), (-.05, .47, .17), (.13, .55, .06)], .014, '#8A5231', 5); m.box((.1, .07, .012), (-.19, .36, .13), '#FFFFFF', (0, -20, 10), bev=.003)
    folk(m, f, '#FFF6EA', (G['roof'], '#8FB2DA'), ears, ex, (.085, .062, .085))


@model
def puppy(m):
    m.soft = .7; c = '#F7E3C6'; b = '#B9804F'
    m.fuse([((.15, .14, .21), (0, .25, -.05)), (.11, (0, .33, .1))], c, .022, 800, 4, top='#FFF3DF'); m.fuse([((.17, .15, .155), (0, .47, .17)), ((.095, .07, .09), (0, .43, .29))], c, .02, 800, 4, top='#FFF3DF')
    for s in (-1, 1):
        m.fuse([((.05, .11, .075), (s * .175, .45, .13), (0, 0, s * 16))], b, .018, 180, 3)
        for z in (-.17, .07): m.cyl(.045, .17, (s * .085, .01, z), c, top_r=.05, seg=9); m.ball((.05, .03, .06), (s * .085, .03, z + .015), '#FFFAF0', seg=8)
    m.ball((.1, .05, .1), (.03, .37, -.12), b, seg=11); m.ball((.034, .026, .024), (0, .465, .375), G['ink'], seg=9); m.ball((.022, .035, .012), (0, .385, .365), '#EE8A8A', seg=7)
    eyes(m, .075, .51, .305, .023, '#F7B9AE', -.045, .045); m.rope([(0, .32, -.23), (.02, .42, -.3), (.03, .5, -.26)], .035, b, 8)
    m.lathe([(.1, -.015), (.125, 0), (.1, .015)], (0, .355, .11), G['red'], 14, (35, 0, 0)); m.ball(.028, (0, .315, .22), G['butter'], seg=8)


@model
def beehive(m):
    for x in (-.24, .24):
        for z in (-.16, .16): m.cyl(.03, .22, (x, 0, z), G['wood'], seg=7)
    m.box((.66, .06, .5), (0, .24, 0), G['wood2'], bev=.02)
    for y, r in ((.32, .25), (.43, .27), (.54, .25), (.64, .19), (.72, .11)): m.lathe([(0, .06), (r * .85, .055), (r, 0), (r * .85, -.055), (0, -.06)], (0, y, 0), '#EFB84B', 18, top='#FFD97A', sharp=180)
    m.ball((.07, .055, .03), (0, .36, .25), '#6B4527', seg=11)
    for x, y, z in ((.33, .75, .12), (-.3, .62, .22), (.12, .5, .4)):
        m.ball((.045, .04, .055), (x, y, z), '#FFD03E', seg=8); m.lathe([(.036, -.01), (.046, 0), (.036, .01)], (x, y, z), G['ink'], 8, (90, 0, 0)); m.ball((.05, .008, .03), (x, y + .04, z), '#FFFFFF', seg=7)


@model
def can(m):   # 물뿌리개
    m.cyl(.1, .15, (0, 0, 0), G['sky'], top_r=.085, seg=14, top='#CFE1F4'); m.rope([(0, .04, .08), (0, .1, .18), (0, .17, .24)], .018, G['sky'], 7); m.lathe([(0, .02), (.05, .02), (.02, -.02)], (0, .18, .25), G['sky'], 10, (50, 0, 0)); m.rope([(0, .13, -.06), (0, .22, -.05), (0, .23, .03), (0, .15, .07)], .014, '#7FA8D6', 6)


# ---------------- 물건 (아이콘 · 튀어 오르는 그림) ----------------
@model
def item_egg(m): m.lathe([(0, -.32), (.16, -.28), (.25, -.12), (.245, .05), (.17, .24), (.08, .33), (0, .35)], (0, 0, 0), '#FFE6C9', 22, (0, 0, -10), top='#FFF6EA', sharp=180)


@model
def item_wool(m):
    m.ball(.3, (0, 0, 0), '#F1E4D0', seg=20)
    for k in range(3):
        for i in range(-3, 4):
            o = i * .075; r = math.sqrt(max(.01, .315 ** 2 - o * o)); q = Model('q', False); q.lathe([(r - .02, -.03), (r + .018, 0), (r - .02, .03)], (0, o, 0), '#FFF8EA', 22); m.merge(q, xf((0, 0, 0), ((90, 0, 30), (20, 0, -50), (60, 0, 110))[k], 1 - .012 * k))
    m.rope([(.18, -.25, .1), (.32, -.31, .16), (.42, -.29, .05)], .022, '#FFF8EA', 7)


@model
def item_milk(m):
    m.lathe([(0, -.36), (.18, -.36), (.2, -.33), (.2, .02), (.1, .2), (.1, .3), (0, .3)], (0, 0, 0), '#FFFFFF', 18); m.cyl(.115, .09, (0, .29, 0), G['roof'], seg=16); m.lathe([(.203, -.22), (.207, -.21), (.207, -.05), (.203, -.04)], (0, 0, 0), G['sky'], 18)


@model
def item_coin(m):
    q = Model('q', False); q.lathe([(0, .035), (.24, .035), (.26, .06), (.31, .055), (.32, 0), (.31, -.055), (0, -.05)], (0, 0, 0), '#F5BE3B', 26, top='#FFDF7C'); 
    [q.leaf(.12, .17, (0, .05, .02), '#D8931C', t, 88, 0, .03, 5, 0) for t in (128, 232)]; q.box((.025, .03, .15), (0, .05, .07), '#D8931C', bev=.008); m.merge(q, xf((0, 0, 0), (78, 0, -14)))


@model
def item_heart(m):
    b = []
    for i in range(14):
        t = i / 13; r = .175 * (1 - t) ** .75 + .03
        for s in (-1, 1): b.append(((r, r, r * .8), (s * .15 * (1 - t) ** 1.0, .12 - .42 * t, 0)))
    m.fuse(b, '#E85C68', .02, 1500, 3, top='#FF949B')


@model
def item_drop(m): m.lathe([(0, -.26), (.13, -.23), (.2, -.1), (.19, .04), (.1, .22), (0, .4)], (0, 0, 0), '#6FA6DE', 30, top='#C6E0F8', sharp=180)


@model
def item_windmill(m): windmill(m); b = Model('b', False); blades(b); m.merge(b, xf((0, 1.5, .46), (0, 0, 20)))


# ---------------- 퀘스트로 받는 장식 · 큰 장식 ----------------
@model
def teatable(m):   # 토끼 할머니
    m.cyl(.04, .36, (0, 0, 0), G['white'], seg=10); m.lathe([(0, .03), (.16, .02), (.19, 0)], (0, 0, 0), G['white'], 14); m.cyl(.34, .04, (0, .36, 0), G['white'], seg=22)
    m.lathe([(.2, .405), (.345, .405), (.36, .3), (.35, .3)], (0, 0, 0), '#F7B6C2', 16)
    m.lathe([(0, .41), (.07, .41), (.1, .46), (.08, .53), (0, .55)], (-.08, 0, -.05), G['sky'], 14, top='#DCE8F5'); m.ball(.02, (-.08, .56, -.05), G['butter'], seg=7); m.rope([(.0, .46, -.05), (.05, .48, -.05), (.07, .53, -.05)], .016, G['sky'], 6)
    for x, z in ((.14, .12), (-.12, .17)): m.lathe([(0, .41), (.06, .41), (.075, .42), (0, .425)], (x, 0, z), G['white'], 12); m.cyl(.035, .05, (x, .42, z), G['white'], top_r=.045, seg=11)
    for x in (-.42, .42): m.cyl(.13, .05, (x, .24, 0), G['wood2'], seg=14); [m.cyl(.018, .25, (x + .08 * math.cos(k * 2.1), 0, .08 * math.sin(k * 2.1)), G['wood2'], seg=6, bev=0) for k in range(3)]


@model
def campfire(m):   # 곰 아저씨
    for i in range(10): a = i * .628; m.ball((.09, .07, .07), (.33 * math.cos(a), .04, .33 * math.sin(a)), G['stone'], (0, i * 40, 0), seg=8)
    for i in range(5): a = i * 1.257; m.cyl(.045, .42, (.24 * math.cos(a), .03, .24 * math.sin(a)), [G['wood'], G['dark']][i % 2], (52 * math.sin(a) * -1, 0, 52 * math.cos(a)), seg=8)
    for r, h, c in ((.15, .44, '#FF9A3C'), (.1, .33, '#FFC54D'), (.055, .2, '#FFF0A8')): m.lathe([(0, 0), (r, .08), (r * .75, h * .5), (r * .28, h * .8), (0, h)], (0, .1, r * .5), c, 10, kind=GLOW, sway=sw(.6, 1), sharp=180)
    m.cyl(.09, .7, (-.35, .1, -.46), G['wood'], (0, 0, -90), seg=10)


@model
def breadcart(m):   # 다람쥐 빵집
    m.box((.84, .3, .46), (0, .38, 0), G['wood2'], bev=.03); m.box((.9, .05, .52), (0, .55, 0), G['white'], bev=.02)
    for z in (-.25, .25): m.lathe([(.11, -.02), (.15, -.02), (.15, .02), (.11, .02), (.11, -.02)], (-.2, .15, z), G['wood'], 16, (90, 0, 0)); [m.box((.018, .24, .018), (-.2, .15, z), G['wood'], (0, 0, k * 45), bev=0) for k in range(4)]
    m.cyl(.025, .24, (.3, 0, 0), G['wood'], seg=7)
    for x in (-.4, .4): m.cyl(.018, .62, (x, .55, -.2), G['white'], seg=6, bev=0)
    for i in range(6): m.box((.158, .04, .56), (-.395 + .158 * i, 1.16, -.02), [G['red'], G['white']][i % 2], (16, 0, 0), bev=.015)
    for i in range(5): m.fuse([((.05, .045, .1), (-.3 + .15 * i, .62, .06), (0, 20, 0))], '#D9934A', .016, 90, 1, top='#F0BE77')
    for i in range(3): m.lathe([(.03, -.03), (.06, 0), (.03, .03)], (-.22 + .22 * i, .61, -.12), '#E8AE64', 12, top='#FFD79A')


@model
def yarnbasket(m):   # 양 선생님
    m.lathe([(0, 0), (.26, 0), (.33, .24), (.35, .27), (.31, .27), (.27, .1), (0, .08)], (0, 0, 0), G['wood2'], 18)
    for k in range(3): m.lathe([(.275 + .025 * k, -.015), (.3 + .025 * k, 0), (.275 + .025 * k, .015)], (0, .05 + .08 * k, 0), '#E3BC8C', 18)
    for x, z, r, c in ((-.12, .08, .16, '#E58FA2'), (.13, .06, .15, G['sky']), (0, -.13, .16, G['butter']), (.02, .08, .13, '#B7CFA8')): m.ball(r, (x, .27 + (.09 if r < .14 else 0), z), c, seg=12); [m.lathe([(r * .98 * math.cos(o), -.012), (r * 1.06 * math.cos(o), 0), (r * .98 * math.cos(o), .012)], (x, .27 + (.09 if r < .14 else 0) + r * math.sin(o), z), '#FFFBF2', 12) for o in (-.2, .35)]
    for s in (-1, 1): m.cyl(.014, .55, (0, .3, 0), G['wood'], (14, 0, s * 26), seg=6, bev=0)


@model
def balloon(m):   # 여우 우체부: 작은 열기구
    b = [(0, 1.95), (.2, 1.92), (.38, 1.78), (.46, 1.55), (.42, 1.32), (.28, 1.08), (.14, .92), (0, .92)]
    import bmesh
    for k in range(8):
        bm = bmesh.new(); rows = [[bm.verts.new((r * math.cos(a), y, r * math.sin(a))) for a in (k * math.pi / 4, (k + .5) * math.pi / 4, (k + 1) * math.pi / 4)] for r, y in [(max(r, .001), y) for r, y in b]]
        for p, q in zip(rows, rows[1:]):
            for i in range(2): bm.faces.new((p[i], p[i + 1], q[i + 1], q[i]))
        m.add(bm, [G['roof'], G['cream'], '#F4A9B8', G['cream']][k % 4], sharp=180)
    for x in (-.11, .11):
        for z in (-.11, .11): m.cyl(.008, .5, (x, .45, z), G['wood'], seg=5, bev=0)
    m.box((.32, .24, .32), (0, .36, 0), G['wood2'], bev=.05, seg=3); m.box((.35, .05, .35), (0, .48, 0), G['wood'], bev=.02); [m.ball(.045, (x, .36, .17), '#E9D6B0', seg=7) for x in (-.1, .1)]


@model
def fountain(m):
    m.lathe([(0, 0), (.46, 0), (.48, .2), (.44, .24), (.4, .2), (.38, .1), (0, .1)], (0, 0, 0), G['stone'], 22, top='#EFEAE0'); m.lathe([(0, .17), (.4, .17)], (0, 0, 0), '#9AD0EA', 22)
    m.lathe([(.1, .1), (.06, .3), (.06, .5), (.1, .56), (0, .56)], (0, 0, 0), '#EFEAE0', 14); m.lathe([(0, .54), (.22, .58), (.26, .66), (.22, .65), (0, .62)], (0, 0, 0), '#EFEAE0', 18); m.lathe([(0, .64), (.22, .64)], (0, 0, 0), '#9AD0EA', 16)
    m.fuse([(.06, (0, .74, 0)), (.045, (0, .84, .02))], '#FFFDF7', .015, 200, 2)
    for k in range(8): a = k * .785; m.rope([(.05 * math.cos(a), .72, .05 * math.sin(a)), (.17 * math.cos(a), .8, .17 * math.sin(a)), (.27 * math.cos(a), .66, .27 * math.sin(a)), (.33 * math.cos(a), .2, .33 * math.sin(a))], .014, '#D3EEFA', 5)


@model
def gazebo(m):
    m.cyl(.5, .1, (0, 0, 0), G['white'], seg=8)
    for k in range(6): a = k * 1.047 + .5; m.cyl(.026, .92, (.42 * math.cos(a), .1, .42 * math.sin(a)), G['white'], seg=8); m.rope([(.42 * math.cos(a), .1 + .13 * i, .42 * math.sin(a) + .03 * math.sin(i * 2)) for i in range(8)], .018, G['leaf'], 5); m.ball(.045, (.44 * math.cos(a), .5 + .2 * (k % 3), .44 * math.sin(a)), '#F4A9B8', seg=8); m.ball(.045, (.44 * math.cos(a), .92, .44 * math.sin(a)), '#FFE9A8', seg=8, kind=GLOW)
    m.lathe([(.56, 0), (.4, .14), (.18, .32), (0, .46)], (0, 1.02, 0), G['roof'], 12, top='#A8C6E7'); m.lathe([(.5, 0), (.57, .0), (.57, .05), (.5, .04)], (0, .98, 0), G['white'], 12); m.ball(.05, (0, 1.5, 0), G['butter'], seg=9)
    m.box((.5, .05, .16), (0, .3, -.2), G['wood2'], bev=.02); [m.box((.05, .2, .14), (x, .2, -.2), G['white'], bev=.01) for x in (-.2, .2)]


@model
def bobber(m):
    m.ball(.08, (0, .03, 0), G['red'], seg=12); m.lathe([(0, .03), (.083, .03), (.07, -.03), (0, -.055)], (0, 0, 0), '#FFFFFF', 12); m.cyl(.012, .1, (0, .1, 0), '#FFFFFF', seg=6, bev=0)


# ---------------- 만든 물건 · 모은 것 아이콘 ----------------
@model
def item_bread(m):
    m.fuse([((.4, .19, .2), (0, 0, 0)), ((.3, .2, .2), (0, .03, 0))], '#CB8138', .025, 1500, 4, top='#F2BC72')
    for i in range(4): m.fuse([((.028, .02, .14), (-.21 + .14 * i, .205 - .02 * abs(i - 1.5), .03), (10, 24, 0))], '#FFE3B0', .012, 160, 1)


@model
def item_jam(m):
    m.lathe([(0, -.32), (.24, -.32), (.27, -.27), (.27, .06), (.22, .14), (0, .14)], (0, 0, 0), '#C9303C', 24, top='#EE5D68', sharp=60); m.cyl(.23, .1, (0, .14, 0), G['white'], seg=22); m.lathe([(0, .1), (.24, .09), (.3, -.03), (.25, -.01), (.23, .02)], (0, .19, 0), '#F7B6C2', 14)
    m.box((.3, .2, .02), (0, -.12, .262), G['cream'], bev=.008); m.ball((.05, .055, .02), (0, -.12, .28), '#E2475A', seg=10)


def cake(m, body, cream, tops):
    m.lathe([(0, -.24), (.33, -.24), (.35, -.2), (.35, .1), (0, .1)], (0, 0, 0), body, 28, sharp=60); m.lathe([(.352, -.08), (.356, -.07), (.356, -.03), (.352, -.02)], (0, 0, 0), cream, 28)
    m.lathe([(0, .17), (.3, .165), (.37, .12), (.365, .05), (.35, .04), (0, .06)], (0, 0, 0), cream, 28, sharp=180); m.lathe([(0, -.27), (.44, -.25), (.46, -.23), (0, -.24)], (0, 0, 0), G['white'], 26)
    for k in range(8): a = k * .785; m.ball((.06, .055, .06), (.25 * math.cos(a), .2, .25 * math.sin(a)), '#FFFFFF', seg=10)
    tops(m)


@model
def item_carrotcake(m): cake(m, '#C98247', '#FFF3DD', lambda m: [m.merge(_mini_carrot(), xf((.13 * math.cos(a), .24, .13 * math.sin(a)), (0, 0, 160), .5)) for a in (.3, 2.4, 4.5)])


def _mini_carrot():
    q = Model('q', False); q.lathe([(0, -.3), (.04, -.24), (.13, .1), (.1, .2), (0, .22)], (0, 0, 0), '#EE7F2D', 14, top='#FFA552', sharp=180); [q.leaf(.07, .2, (0, -.28 + .5, 0), G['deep'], i * 72, 14, 30) for i in range(5)]
    return q


def bowl(m, soup, tops):
    m.lathe([(0, -.24), (.18, -.24), (.2, -.2), (.36, .02), (.38, .08), (.34, .08), (.31, .02), (0, .0)], (0, 0, 0), G['sky'], 28, top='#DCE8F5', sharp=60); m.lathe([(0, .055), (.33, .05)], (0, 0, 0), soup, 28); tops(m)


@model
def item_cornsoup(m): bowl(m, '#FBD567', lambda m: [m.ball(.035, (.18 * math.cos(k * 2.4) * (k / 9) ** .5, .065, .18 * math.sin(k * 2.4) * (k / 9) ** .5), '#F2B52F', seg=9) for k in range(10)] + [m.leaf(.06, .1, (.02 * k, .07, .05), G['deep'], k * 120, 80, 10, n=3) for k in range(3)] + [m.rope([(.1 * math.cos(a) * 1.8, .06, .1 * math.sin(a) * 1.8) for a in (0, .7, 1.4, 2.1, 2.8)], .012, '#FFFDF2', 5)])


@model
def item_pizza(m):
    m.lathe([(0, -.03), (.42, -.03), (.45, .03), (.41, .07), (.37, .03), (0, .03)], (0, 0, 0), '#E3A555', 30, (22, 0, 0), top='#F6C880', sharp=180); q = Model('q', False); q.lathe([(0, .055), (.36, .045), (.37, .02)], (0, 0, 0), '#FFE08A', 24)
    for k in range(8): a = k * 2.4; d = .29 * math.sqrt((k + .5) / 8); q.cyl(.07, .02, (d * math.cos(a), .05, d * math.sin(a)), '#E04A3C', seg=14)
    for k in range(6): q.leaf(.06, .1, (.17 * math.cos(k * 1.05 + .4), .07, .17 * math.sin(k * 1.05 + .4)), G['deep'], k * 70, 82, 10, n=3)
    m.merge(q, xf((0, 0, 0), (22, 0, 0)))


@model
def item_pie(m):
    m.lathe([(0, -.16), (.3, -.16), (.4, .05), (.43, .07), (.4, .11), (0, .1)], (0, 0, 0), '#D9954C', 28, top='#F2BC72', sharp=60); m.lathe([(0, .1), (.35, .1)], (0, 0, 0), '#EE8A35', 26)
    for i in range(-2, 3): l = math.sqrt(.36 ** 2 - (i * .13) ** 2) * 2; m.box((l, .03, .055), (0, .125, i * .13), '#F2BC72', bev=.012); m.box((.055, .03, l), (i * .13, .14, 0), '#F2BC72', bev=.012)
    for k in range(20): a = k * .314; m.ball((.05, .035, .05), (.41 * math.cos(a), .1, .41 * math.sin(a)), '#E9AC60', seg=8)


@model
def item_bouquet(m):
    m.lathe([(0, -.45), (.06, -.45), (.27, .02), (.31, .1), (.24, .03), (0, -.1)], (0, 0, 0), '#F7DDE0', 9, top='#FFF6F2'); m.lathe([(.09, -.03), (.12, 0), (.09, .03)], (0, -.27, 0), G['red'], 14)
    for k in range(9): a = k * 2.4; d = .2 * math.sqrt(k / 8); q = Model('q', False); bloom_tulip(q, 0, TUL[k % 4], 1.35, 16); m.merge(q, xf((d * math.cos(a), .03 + .1 * (1 - k / 9), d * math.sin(a)), (38 * d * 4 * math.sin(a), 0, -38 * d * 4 * math.cos(a))))
    for k in range(7): m.leaf(.12, .24, (.18 * math.sin(k * .9), .02, .18 * math.cos(k * .9)), G['leaf'], k * 51, 38, 20)


@model
def item_candle(m):
    m.lathe([(0, -.3), (.25, -.3), (.27, -.27), (.27, .08), (.23, .1), (0, .06)], (0, 0, 0), '#C9B4F0', 26, top='#E4D8FA', sharp=60); m.cyl(.012, .1, (0, .06, 0), G['ink'], seg=6, bev=0); m.lathe([(0, 0), (.05, .06), (.035, .13), (0, .21)], (0, .13, 0), '#FFB84D', 14, top='#FFF0A8', kind=GLOW, sharp=180)
    m.lathe([(.275, -.12), (.285, -.1), (.275, -.08)], (0, 0, 0), G['cream'], 26)
    for i in range(3): q = Model('q', False); q.cyl(.008, .25, (0, -.12, 0), '#8DB07C', seg=5, bev=0); [q.ball((.026, .03, .026), (0, .08 + k * .042, 0), '#7F63C0', seg=7) for k in range(4)]; m.merge(q, xf((0, -.12, .29), (0, 0, 24 - 24 * i)))


@model
def item_wreath(m):
    for k in range(26): a = k * .2417; m.leaf(.1, .2, (.27 * math.cos(a), .27 * math.sin(a), .02 * (k % 3)), [G['leaf'], G['deep'], G['leaf2']][k % 3], 90 if k % 2 else -90, 60 + k * 14, 20, n=3)
    m.lathe([(.2, 0), (.27, .05), (.33, 0), (.27, -.05), (.2, 0)], (0, 0, 0), G['deep'], 26, (90, 0, 0), sharp=180)
    for k in range(5):
        a = k * 1.257 + 1.57; q = Model('q', False); [q.leaf(.085, .15, (0, 0, 0), '#F9B62B', i * 32.7, 84, 8, top='#FFDB5C', n=3) for i in range(11)]; q.ball((.08, .04, .08), (0, .02, 0), '#7A4B2B', seg=12); m.merge(q, xf((.27 * math.cos(a), .27 * math.sin(a), .08), (80, 0, 0)))


def knit_tube(pts, r, c1, c2, m, n=5):
    for i, (a, b) in enumerate(zip(pts, pts[1:])): m.fuse([(r, a, b)], c1 if i % 2 else c2, r * .28, 260, 2)


@model
def item_scarf(m):
    m.lathe([(.16, -.09), (.3, 0), (.16, .1)], (0, .12, 0), '#D9667C', 26, (14, 0, 0), top='#F08FA2', sharp=180)
    for x, l, a in ((-.1, .5, 8), (.12, .4, -8)):
        for k in range(5): m.box((.19, l / 5, .07), (x + math.sin(math.radians(a)) * -k * l / 5, .02 - (k + .5) * l / 5, .24), ['#D9667C', '#FFF6E6'][k % 2], (0, 0, -a), bev=.025)
        for j in range(4): m.cyl(.012, .1, (x - .07 + .046 * j - math.sin(math.radians(a)) * l, -.07 - l, .24), '#D9667C', seg=5, bev=0)


@model
def item_beanie(m):
    m.lathe([(0, .3), (.14, .27), (.26, .13), (.31, -.08), (0, -.08)], (0, 0, 0), G['roof'], 26, top='#8FB2DA', sharp=180); m.lathe([(.29, -.17), (.345, -.14), (.35, -.06), (.31, -.03)], (0, 0, 0), G['cream'], 26, sharp=180)
    for k in range(26): a = k * .2417; m.ball((.03, .07, .022), (.345 * math.cos(a), -.1, .345 * math.sin(a)), '#FFFBF2', (0, 0, 0), seg=7)
    for k in range(14): a = k * .449; m.ball((.028, .035, .028), (.3 * math.cos(a), .03, .3 * math.sin(a)), '#FFF6E6', seg=7)
    m.fuse([(.075, (.05 * math.cos(k * 2.4), .36 + .03 * (k % 3), .05 * math.sin(k * 2.4))) for k in range(9)], '#FFFBF2', .02, 500, 1)


@model
def item_blanket(m):
    for k, (c, t) in enumerate((('#B79AE0', '#CDB6EE'), ('#FFF6E6', '#FFFBF2'), ('#8FB2DA', '#A8C6E7'))): m.fuse([((.4 - .01 * k, .085, .27), (0, -.16 + .12 * k, 0)), ((.34, .08, .25), (0, -.16 + .12 * k, 0))], c, .02, 700, 1, top=t)
    m.lathe([(0, .02), (.05, .015), (.06, 0)], (0, .15, .0), G['butter'], 14); q = Model('q', False); lav(q, .3, 1, 2); m.merge(q, xf((-.05, .18, .08), (0, 0, -72), .8))


@model
def item_honey(m):
    m.fuse([((.27, .25, .27), (0, -.06, 0))], '#F0A728', .025, 1200, 2, top='#FFD15C'); m.cyl(.2, .06, (0, .15, 0), '#F9C64A', seg=20); m.cyl(.215, .07, (0, .2, 0), G['wood2'], seg=20); m.box((.26, .17, .02), (0, -.07, .268), G['cream'], bev=.008)
    m.ball((.05, .04, .015), (0, -.07, .285), '#FFD03E', seg=9); [m.box((.012, .075, .012), (x, -.07, .3), G['ink'], bev=0) for x in (-.015, .018)]; m.cyl(.018, .36, (.09, .2, .05), G['wood'], (0, 0, -24), seg=7)


@model
def item_clover(m):
    for k in range(4):
        q = Model('q', False); q.fuse([((.12, .03, .1), (-.07, 0, .2)), ((.12, .03, .1), (.07, 0, .2)), ((.09, .03, .13), (0, 0, .11))], '#4E9A52', .02, 420, 2, top='#8FCB74'); m.merge(q, xf((0, .06, 0), (75, 0, 45 + k * 90)))
    m.rope([(0, .02, 0), (.03, -.2, .0), (.0, -.42, .02)], .022, G['leaf'], 7)


def fish(m, c, t, fin, L=.36, H=.2, spots=None, stripe=None):
    m.soft = .6; m.fuse([((L, H, H * .72), (0, 0, 0)), ((L * .5, H * .62, H * .5), (-L * .62, 0, 0))], c, .024, 1300, 4, top=t)
    m.fuse([((.05, .13, .03), (-L - .13, .08, 0), (0, 0, 38)), ((.05, .13, .03), (-L - .13, -.08, 0), (0, 0, -38))], fin, .018, 260, 2); m.fuse([((.14, .09, .025), (-.02, H + .02, 0), (0, 0, 14))], fin, .018, 180, 2); m.fuse([((.09, .055, .02), (.02, -.06, H * .74), (30, -20, -30))], fin, .015, 120, 1)
    m.ball((.045, .05, .03), (L * .6, .04, H * .52), '#FFFFFF', seg=11); m.ball((.028, .034, .02), (L * .62, .04, H * .62), G['ink'], seg=9); m.ball((.03, .018, .012), (L * .5, -.05, H * .6), '#F7A9A0', seg=7); m.ball((.02, .03, .04), (L * .98, -.03, 0), '#F2A39A', seg=8)
    for x, y in spots or []: m.ball((.05, .042, .02), (x, y, H * .66), stripe, seg=9)


@model
def item_fish_bung(m): fish(m, '#EE7F35', '#FFB06A', '#FFD08A', .3, .2)


@model
def item_fish_song(m): fish(m, '#6F9A6A', '#C9C27A', '#D98A6A', .38, .15, [(-.18, .04), (-.05, .06), (.08, .05), (-.12, -.04), (.02, -.04)], '#D96A55')


@model
def item_fish_cat(m): fish(m, '#6B6F86', '#9BA0B8', '#575B70', .4, .17); [m.rope([(.36, -.02, s * .06), (.46, .02 + .03 * s, s * .1), (.55, -.03, s * .13)], .009, '#575B70', 5) for s in (-1, 1)]


@model
def item_fish_koi(m): fish(m, '#FBF4EA', '#FFFFFF', '#FFE3D8', .38, .18, [(-.2, .05), (-.02, .1), (.12, .06), (-.08, .0)], '#E2543F')


@model
def item_fish_moon(m): fish(m, '#7C8FD6', '#C5D2F7', '#F6E7A8', .3, .22, [(-.14, .06), (.0, .1), (-.04, -.04)], '#FFF0A8')


@model
def item_boot(m):
    m.fuse([(.12, (-.08, .28, 0), (-.08, -.12, 0)), (.115, (-.08, -.14, 0), (.17, -.17, 0))], '#7FA05E', .025, 900, 3, top='#A9C47F'); m.lathe([(.1, -.03), (.145, 0), (.1, .03)], (-.08, .37, 0), '#F2E3BF', 16); m.box((.46, .05, .25), (.05, -.29, 0), '#5F7A48', bev=.02); m.ball((.05, .03, .02), (-.08, .12, .125), G['butter'], seg=9)
