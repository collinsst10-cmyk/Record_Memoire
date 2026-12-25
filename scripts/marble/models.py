"""CREW MARBLE 임시 미니어처 모형 — 최종 그림이 오면 같은 이름의 파일로 바뀐다.
바닥은 약 0.85 x 0.85, 높이는 2 이하. 화면에 보이는 앞면은 -y(왼쪽 아래)와 +x(오른쪽 아래). F(각도) = 앞면을 카메라 쪽으로 돌림
"""
import math, random
from kit import Model, mat, M
S, C, R = math.sin, math.cos, math.radians
W = lambda c='#f4ead8', **k: mat(c, var=.05, **k)
stone, cream, white = lambda: W('#e2d3b4'), lambda: W('#f6ead0'), lambda: W('#fbf7ee')
gold = lambda: mat('#e9b949', rough=.3, metal=.6, var=.03)
glass = lambda c='#8fc4e6': mat(c, rough=.15, var=.03, coat=.6, dirt=.2)
grass = lambda: mat('#9cc26a', var=.12, bump=.4)
water = lambda c='#58b3d8': mat(c, rough=.12, var=.06, coat=1, dirt=0, edge=0)
snow = lambda: mat('#f7fbff', var=.03, rough=.5)
wood = lambda c='#a8713f': mat(c, var=.12, isl=.12)
leaf = lambda c='#6fa850': mat(c, var=.18, isl=.1, bump=.6)
tile = lambda c='#d9694a': mat(c, var=.08, isl=.12)
dark = lambda c='#41506a': mat(c, var=.05)


def F(a=22): m = Model(); m.push(rot=(0, 0, a)); return m
def slab(m, mt=None, r=.44, h=.05): m.box((r * 2, r * 2, h), (0, 0, 0), mt or stone(), base=True, bev=.03)
def disc(m, mt=None, r=.46, h=.05): m.cyl(r, h, (0, 0, 0), mt or grass(), seg=48, bev=.02)
def tree(m, x, y, s=1, c='#6fa850', z=.04): m.cyl(.018 * s, .1 * s, (x, y, z), wood(), bev=0, seg=8); m.ball(.085 * s, (x, y, z + .15 * s), leaf(c), lump=.35, seed=x * 9 + y * 5)
def pine(m, x, y, s=1, z=.04):
    for i, (r, h) in enumerate(((.085, .12), (.065, .11), (.042, .1))): m.cyl(r * s, h * s, (x, y, z + (.04 + i * .075) * s), leaf('#3f7f5a'), top=.004, seg=9, bev=0)
def hip(m, w, d, h, at, mt, over=.06, up=.05, gable=.0):
    """처마 끝이 살짝 올라간 우진각 지붕"""
    a, b = w / 2 + over, d / 2 + over; rx = max(.02, w / 2 - d / 2 * (1 - gable))
    def f(sx, sy):
        def g(s, t):
            c = (1 - t) ** 1.0; e = up * (abs(s * 2 - 1) ** 3) * (1 - t) ** 2
            if sy: x = (s * 2 - 1) * (rx + (a - rx) * c); y = sy * b * c
            else: y = (s * 2 - 1) * b * c; x = sx * (rx + (a - rx) * c)
            return (at[0] + x, at[1] + y, at[2] + h * (t ** 1.35) + e)
        return g
    for sx, sy in ((0, 1), (0, -1), (1, 0), (-1, 0)): m.sheet(f(sx, sy), 12, 8, .025, mt, ang=60)
def dome(m, r, at, mt, k=1, seg=36): m.lathe([(r * C(R(a)), r * k * S(R(a))) for a in range(0, 90, 9)] + [(0, r * k)], at, mt, seg=seg, ang=70)
def windows(m, w, rows, cols, z0, z1, y, mt, s=(.035, .05)):
    for i in range(cols):
        for j in range(rows): m.box((s[0], .012, s[1]), ((i - (cols - 1) / 2) * w / cols, y, z0 + (z1 - z0) * (j + .5) / rows), mt, bev=.004, seg=1)
def around(n, r, f, a0=0):
    for i in range(n): a = 2 * math.pi * i / n + a0; f(r * C(a), r * S(a), math.degrees(a))


# ---------- 제1면 ----------
def shanghai():
    m = F(0); disc(m, water('#6db9d6'), .46); m.cyl(.3, .05, (0, 0, .05), cream(), bev=.02); p = W('#d9d4de'); r = mat('#c9476b', rough=.25, coat=.8, var=.04)
    around(3, .16, lambda x, y, a: m.tube([(x * 1.45, y * 1.45, .08), (x * .55, y * .55, .55)], .026, p), .5)
    around(3, .075, lambda x, y, a: m.cyl(.03, 1.05, (x, y, .1), p, bev=0), .5)
    m.ball(.17, (0, 0, .5), r, sub=4); m.ring(.172, .014, (0, 0, .5), gold()); m.ball(.115, (0, 0, 1.12), r, sub=4); m.ring(.117, .012, (0, 0, 1.12), gold())
    m.cyl(.035, .3, (0, 0, 1.2), p, top=.02, bev=0); m.ball(.045, (0, 0, 1.45), r); m.cyl(.012, .32, (0, 0, 1.47), p, top=.003, bev=0)
    around(5, .36, lambda x, y, a: tree(m, x, y, .6)); return m
def taipei():
    m = F(18); slab(m); g = glass('#6fb7a4'); t = W('#dfeee4')
    m.box((.46, .46, .3), (0, 0, .05), g, base=True, taper=.72); m.box((.36, .36, .03), (0, 0, .35), t, base=True)
    for i in range(8):
        z = .38 + i * .125; m.push((0, 0, z)); m.box((.24, .24, .115), (0, 0, 0), g, base=True, taper=1.28, bev=.012); m.box((.315, .315, .018), (0, 0, .11), t, base=True, bev=.006); m.pop()
    m.box((.17, .17, .1), (0, 0, 1.39), g, base=True); m.box((.1, .1, .08), (0, 0, 1.49), t, base=True); m.cyl(.018, .3, (0, 0, 1.56), gold(), top=.004, bev=0)
    for x, y in ((.36, -.36), (-.36, -.36), (.36, .36)): tree(m, x, y, .7)
    return m
def _keep(m, wall, roof, tiers, z, gold_=True):
    for i, (w, h) in enumerate(tiers):
        m.box((w, w * .82, h), (0, 0, z), wall, base=True, bev=.01); windows(m, w * .8, 1, max(2, int(w / .11)), z, z + h, -w * .41 - .002, dark('#3f4f5e'), (.035, .045))
        m.push(rot=(0, 0, 90)); windows(m, w * .62, 1, max(2, int(w / .15)), z, z + h, -w * .5 - .002, dark('#3f4f5e'), (.035, .045)); m.pop()
        last = i == len(tiers) - 1; hip(m, w, w * .82, .2 if last else .11, (0, 0, z + h - .01), roof, .07, .05); z += h + (.03 if not last else 0)
    if gold_:
        for s in (-1, 1): m.tube([(s * .06, 0, z + .17), (s * .1, 0, z + .23), (s * .085, 0, z + .29)], .018, gold(), taper=lambda t: 1 - .7 * t)
def osaka():
    m = F(20); disc(m, water('#7cc1d6'), .47); m.box((.8, .74, .22), (0, 0, .03), mat('#a9a79b', var=.1, isl=.12, bump=.8), base=True, taper=.82, bev=.03)
    m.box((.66, .6, .02), (0, 0, .24), grass(), base=True); m.box((.5, .42, .12), (0, 0, .25), mat('#b8b5a6', var=.1, bump=.8), base=True, taper=.92)
    _keep(m, white(), mat('#3f9c83', var=.06), [(.46, .17), (.38, .15), (.3, .14), (.21, .15)], .37)
    for x, y in ((-.28, -.24), (.29, -.2), (.28, .2)): tree(m, x, y, .75, '#f0a9bd', .25)
    return m
def kyoto():
    m = F(24); disc(m, leaf('#7fae55'), .46, .06); w = wood('#9c5a35')
    for i in range(6):
        for j in range(3): m.cyl(.017, .46, (-.32 + i * .128, -.3 + j * .14, .05), w, seg=8, bev=0)
    for z in (.18, .32):
        for j in range(3): m.box((.7, .016, .022), (0, -.3 + j * .14, z), w)
    m.box((.78, .44, .03), (0, -.14, .5), wood('#c08a58'), base=True, bev=.008)
    m.box((.8, .4, .47), (0, .22, .03), mat('#8c8a6a', var=.12, bump=.8), base=True)
    for i in range(9): m.box((.012, .012, .07), (-.37 + i * .0925, -.35, .53), w, base=True, bev=0)
    m.box((.77, .014, .014), (0, -.35, .6), w); m.box((.5, .34, .2), (0, .05, .53), W('#d9572f'), base=True); windows(m, .44, 1, 5, .55, .7, -.125, white(), (.06, .1))
    hip(m, .54, .4, .34, (0, .05, .71), mat('#6b5648', var=.12), .13, .09, .35)
    for x, y, s in ((-.34, .26, 1.1), (.34, .28, 1.2), (.37, -.22, .7), (-.38, -.2, .7)): tree(m, x, y, s, random.choice(['#e4793f', '#d9503a', '#eab04a']), .1 if y < 0 else .5)
    return m
def singapore():
    m = F(12); disc(m, water('#57b9d6'), .47); m.box((.84, .36, .05), (0, .02, .03), cream(), base=True); g, t = glass('#a7cfe2'), white()
    for x in (-.27, 0, .27):
        m.push((x, .02, .08)); m.box((.14, .1, .86), (0, -.045, 0), g, base=True, bev=.01); m.box((.14, .06, .87), (0, .09, 0), t, base=True, rot=(6, 0, 0), bev=.01)
        for k in range(8): m.box((.15, .106, .012), (0, -.045, .06 + k * .1), t)
        m.pop()
    pts = [(-.5 + i * .05, .012 * S(i)) for i in range(0)]
    m.sheet(lambda s, t: (-.46 + s * .98, .02 + (t - .5) * .21 * (1 - (abs(s * 2 - 1)) ** 4 * .75), .985 + .05 * (abs(s * 2 - 1) ** 3)), 24, 4, .06, t)
    for i in range(7): tree(m, -.36 + i * .12, .06, .42, z=.98)
    m.box((.7, .035, .012), (0, -.045, 1.0), water('#48b7df'))
    around(6, .13, lambda x, y, a: m.tube([(.28, -.3, .05), (.28 + x * .6, -.3 + y * .6, .13), (.28 + x, -.3 + y, .2)], .03, white(), taper=lambda q: .5 + q * .5)); return m


# ---------- 제2면 ----------
def _lattice(m, mt, h, w0, w1, z0=0, n=7, r=.014, k=1.0):
    f = lambda t: w1 + (w0 - w1) * (1 - t) ** k
    P = lambda t, a: (f(t) * [1, 1, -1, -1][a % 4], f(t) * [1, -1, -1, 1][a % 4], z0 + h * t)
    for a in range(4):
        m.tube([P(i / 12, a) for i in range(13)], r * 1.3, mt, n=6)
        for i in range(n):
            t, u = i / n, (i + 1) / n
            m.tube([P(t, a), P(u, a + 1)], r * .7, mt, n=5); m.tube([P(t, a + 1), P(u, a)], r * .7, mt, n=5); m.tube([P(u, a), P(u, a + 1)], r * .8, mt, n=5)
def tokyo():
    m = F(12); disc(m); o = mat('#e8502f', var=.04, rough=.45); w = white()
    m.box((.3, .3, .12), (0, 0, .04), cream(), base=True); _lattice(m, o, .62, .3, .1, .05, 6, .017, 1.5); m.box((.27, .27, .1), (0, 0, .64), w, base=True); windows(m, .24, 1, 5, .65, .73, -.137, glass(), (.04, .05))
    _lattice(m, o, .5, .085, .035, .74, 6, .012); m.box((.12, .12, .07), (0, 0, 1.2), w, base=True); m.cyl(.022, .2, (0, 0, 1.27), o, bev=0, top=.016); m.cyl(.015, .16, (0, 0, 1.47), w, bev=0, top=.01); m.cyl(.009, .16, (0, 0, 1.62), o, top=.003, bev=0)
    around(6, .37, lambda x, y, a: tree(m, x, y, .75, '#f2a8bf' if a % 120 < 60 else '#6fa850'), .3); return m
def istanbul():
    m = F(16); slab(m, W('#d9c9a4')); b = W('#d98f6a'); d = mat('#7d93a6', rough=.4, var=.05)
    m.box((.6, .56, .28), (0, 0, .05), b, base=True); windows(m, .54, 2, 6, .08, .3, -.284, dark(), (.04, .06)); m.box((.44, .44, .16), (0, 0, .33), b, base=True)
    for x, y in ((-.2, -.2), (.2, -.2), (.2, .2), (-.2, .2)): m.box((.1, .1, .3), (x, y, .3), b, base=True); dome(m, .055, (x, y, .6), d)
    for x, y in ((0, -.22), (.22, 0), (-.22, 0)): dome(m, .15, (x, y, .42), d, .8)
    m.cyl(.215, .1, (0, 0, .49), b); around(14, .216, lambda x, y, a: m.box((.02, .02, .05), (x, y, .545), dark(), rot=(0, 0, a))); dome(m, .215, (0, 0, .59), d, .85); m.cyl(.01, .1, (0, 0, .76), gold(), bev=0); m.ring(.03, .008, (0, 0, .88), gold(), rot=(90, 0, 45), a0=-60, a1=240)
    for x, y in ((-.38, -.38), (.38, -.38), (.38, .38), (-.38, .38)):
        m.cyl(.036, .8, (x, y, .04), cream(), top=.03, bev=0); m.cyl(.05, .025, (x, y, .56), cream()); m.cyl(.04, .2, (x, y, .84), d, top=.002, bev=0)
    return m
def athens():
    m = F(24); m.rock((.56, .5, .16), (0, 0, .08), mat('#c9b48c', var=.12, bump=.8), 3); w = W('#f3e6cc')
    for i in range(3): m.box((.86 - i * .05, .6 - i * .05, .04), (0, 0, .16 + i * .038), w, base=True, bev=.008)
    m.box((.5, .26, .34), (0, 0, .27), W('#e4d2b0'), base=True)
    def col(x, y): m.cyl(.034, .34, (x, y, .27), w, top=.028, seg=12, bev=0); m.box((.075, .075, .025), (x, y, .61), w, base=True, bev=.006)
    for i in range(8):
        for s in (-1, 1): col(-.33 + i * .0943, s * .2)
    for j in range(1, 4):
        for s in (-1, 1): col(s * .33, -.2 + j * .1)
    m.box((.76, .5, .06), (0, 0, .635), w, base=True, bev=.01); m.prism([(-.27, 0), (.27, 0), (0, .15)], .78, (-.39, 0, .69), W('#eedbb8'), rot=(90, 0, 90)); tree(m, -.42, .3, .7, '#8a9a5b', .15); tree(m, .44, .26, .8, '#8a9a5b', .13); return m
def dubai():
    m = F(0); disc(m, W('#ecd3a0')); g, t = glass('#a9cbe0'), W('#e8eef2', metal=.2, rough=.35); m.cyl(.36, .02, (0, 0, .05), water()); m.cyl(.24, .04, (0, 0, .05), t)
    for a in range(3):
        m.push(rot=(0, 0, a * 120 + 30))
        for i, (d, h) in enumerate(((.2, .38), (.155, .66), (.11, .95), (.065, 1.2))):
            h -= a * .07; m.cyl(.055, h, (d, 0, .08), g, seg=20, bev=.008)
            for k in range(int(h / .09)): m.cyl(.0585, .01, (d, 0, .12 + k * .09), t, seg=20, bev=0)
        m.pop()
    m.cyl(.06, 1.35, (0, 0, .08), g, bev=.01); m.cyl(.04, .2, (0, 0, 1.42), t, top=.025, bev=0); m.cyl(.02, .34, (0, 0, 1.6), t, top=.003, bev=0)
    around(7, .4, lambda x, y, a: tree(m, x, y, .5, '#7a9e4c')); return m
def sydney():
    m = F(24); disc(m, water('#4aa8d2'), .48); m.box((.84, .5, .09), (0, 0, .04), W('#d9b48f'), base=True, bev=.02); m.box((.76, .42, .05), (0, 0, .13), W('#e6c6a3'), base=True); w = mat('#fdfaf2', rough=.25, coat=.5, var=.02)
    def shell(x, y, s, d=1):
        for e in (-1, 1):
            m.sheet(lambda u, v: (x + d * s * (.62 * u ** 1.2 - .12), y + e * s * .34 * (1 - v) * (1 - .45 * u), .17 + s * (S(v * math.pi / 2) ** .9) * (.25 + .75 * u ** .8)), 10, 10, .018, w, ang=75)
        m.prism([(-.27 * s * .66, 0), (.27 * s * .66, 0), (0, .8 * s)], .02, (x + d * s * .32, y, .16), glass('#c98a55'), rot=(90, 0, 90))
    shell(.08, -.09, .62); shell(-.12, -.09, .5); shell(-.29, -.09, .36); shell(.1, .13, .5); shell(-.08, .13, .4); shell(-.24, .13, .3); shell(-.36, -.02, .2, -1)
    return m


# ---------- 제3면 ----------
def _spire(m, x, y, w, h, top, wall, roof, z=.04, seg=8):
    m.box((w, w, h), (x, y, z), wall, base=True, bev=.008); m.cyl(w * .66, top, (x, y, z + h), roof, top=.004, seg=seg, bev=0); m.ball(.014, (x, y, z + h + top), gold())
def prague():
    m = F(22); slab(m, W('#cbbfa8')); b, d = W('#b7a07c'), mat('#3d4250', var=.05)
    for x in (-.19, .19):
        m.box((.2, .22, .8), (x, .04, .04), b, base=True)
        for k in range(3): windows(m, .18, 1, 2, .3 + k * .18, .42 + k * .18, -.073, dark(), (.03, .09))
        m.cyl(.135, .46, (x, .04, .84), d, top=.012, seg=8, bev=0); m.ball(.022, (x, .04, 1.31), gold())
        for sx in (-.1, .1):
            for sy in (-.08, .16): m.cyl(.033, .2, (x + sx, sy, .83), d, top=.003, seg=8, bev=0)
        m.cyl(.03, .14, (x, -.03, .98), d, top=.003, bev=0)
    m.box((.2, .2, .58), (0, .05, .04), b, base=True); m.prism([(-.12, 0), (.12, 0), (0, .2)], .24, (0, .17, .62), d, rot=(90, 0, 0)); m.cyl(.045, .012, (0, -.052, .5), gold(), rot=(90, 0, 0))
    for i, c in enumerate(('#e8b0a0', '#f0d28c', '#a9cbb5', '#e9c4a0')):
        x = -.3 + i * .2; m.box((.185, .16, .2 + .03 * (i % 2)), (x, -.24, .04), W(c), base=True); windows(m, .16, 1, 3, .1, .2, -.322, white(), (.03, .05)); m.prism([(-.1, 0), (.1, 0), (0, .1)], .17, (x, -.155, .24 + .03 * (i % 2)), tile(), rot=(90, 0, 0))
    return m
def vienna():
    m = F(24); slab(m, grass(), .46); y, w, g = W('#f0cd6e'), white(), mat('#6d8f7e', var=.05); m.box((.86, .3, .02), (0, -.28, .05), W('#eee0bd'), base=True)
    m.box((.8, .2, .3), (0, .12, .05), y, base=True); m.box((.26, .3, .36), (0, .09, .05), y, base=True)
    for x in (-.36, .36): m.box((.14, .34, .28), (x, .06, .05), y, base=True); hip(m, .14, .34, .1, (x, .06, .33), g, .02, 0); windows(m, .12, 2, 2, .08, .32, -.112, w, (.035, .06))
    windows(m, .24, 2, 4, .08, .4, -.062, w, (.036, .08))
    for s in (-.21, .21): m.push((s, 0, 0)); windows(m, .16, 2, 3, .08, .32, .018, w, (.034, .06)); m.pop()
    m.box((.84, .23, .022), (0, .12, .35), w, base=True); m.box((.3, .33, .025), (0, .09, .41), w, base=True); hip(m, .8, .2, .07, (0, .12, .365), g, 0, 0); hip(m, .26, .3, .13, (0, .09, .43), g, .01, 0)
    for i in range(9): m.cyl(.012, .05, (-.4 + i * .1, .01, .37), w, bev=0)
    m.cyl(.09, .04, (0, -.26, .06), w); m.cyl(.075, .01, (0, -.26, .1), water()); m.cyl(.012, .12, (0, -.26, .1), w, bev=0); m.ball(.03, (0, -.26, .23), water())
    for x in (-.3, -.18, .18, .3): m.box((.09, .16, .035), (x, -.27, .07), leaf('#5f9a4c'), base=True); m.cyl(.03, .1, (x, -.38, .06), leaf('#4f8a4a'), top=.004, bev=0)
    return m
def berlin():
    m = F(26); slab(m, W('#cfc4ad'), .46); s = W('#dcc395')
    m.box((.84, .28, .03), (0, 0, .05), s, base=True)
    for i in range(6):
        x = -.35 + i * .14
        for y in (-.1, .1): m.cyl(.036, .5, (x, y, .08), s, top=.03, seg=14, bev=0); m.box((.09, .085, .03), (x, y, .57), s, base=True, bev=.006)
        m.box((.045, .2, .5), (x, 0, .08), W('#cbb082'), base=True)
    m.box((.86, .32, .1), (0, 0, .6), s, base=True, bev=.01); m.box((.89, .35, .025), (0, 0, .7), s, base=True); m.box((.62, .26, .1), (0, 0, .725), s, base=True); m.box((.3, .2, .05), (0, 0, .82), s, base=True); g = mat('#6fae96', var=.08, rough=.4)
    for i in range(4): m.push((-.09 + i * .06, -.06, .87)); m.box((.03, .1, .045), (0, 0, .05), g); m.tube([(0, -.04, .06), (0, -.075, .12)], .016, g); [m.box((.008, .01, .05), (sx, sy, .02), g, bev=0) for sx in (-.01, .01) for sy in (-.035, .035)]; m.pop()
    m.box((.12, .06, .07), (0, .06, .87), g, base=True); m.cyl(.025, .13, (0, .06, .92), g, top=.014); m.ball(.022, (0, .06, 1.07), g); m.cyl(.007, .3, (.04, .06, .92), gold(), bev=0); m.ring(.03, .008, (.04, .06, 1.22), gold(), rot=(90, 0, 0))
    for x in (-.4, .4): tree(m, x, .34, .9)
    return m
def rome():
    m = F(0); disc(m, W('#d8c08e'), .48); s, d = W('#e6c793'), dark('#7a5636')
    def arc(z, h, r, a0, a1, n):
        for i in range(n):
            a = R(a0 + (a1 - a0) * (i + .5) / n); x, y, w = r * C(a), r * S(a), 2 * math.pi * r / 360 * (a1 - a0) / n
            m.box((.07, w * 1.04, h), (x, y, z), s, rot=(0, 0, math.degrees(a)), base=True, bev=.004); m.box((.076, w * .5, h * .55), (x, y, z + h * .1), d, rot=(0, 0, math.degrees(a)), base=True, bev=0); m.cyl(w * .25, .076, (x + .038 * C(a), y + .038 * S(a), z + h * .64), d, rot=(0, -90, math.degrees(a)), bev=0, seg=14)
        m.ring(r + .008, .018, (0, 0, z + h), s, a0=a0, a1=a1 - .01, seg=60)
    arc(.05, .2, .42, 0, 360, 26); arc(.25, .19, .415, -20, 285, 22); arc(.44, .17, .41, 60, 250, 13)
    m.lathe([(.385, .4), (.33, .3), (.26, .16), (.2, .06), (0, .06)], (0, 0, 0), W('#cda873'), ang=30); m.box((.3, .12, .02), (0, 0, .07), W('#b98d58'))
    for x, y in ((.5, -.18), (.28, -.44), (-.1, -.5)): m.cyl(.035, .24, (x * .9, y * .9, .05), leaf('#4f7f46'), top=.006, bev=0)
    return m
def barcelona():
    m = F(20); slab(m, W('#cfc2a2')); s = mat('#cf9f66', var=.12, bump=.7, bscale=60); t = W('#e6bf83')
    def tw(x, y, r, h, c): m.lathe([(r, 0), (r * 1.02, h * .3), (r * .86, h * .62), (r * .5, h * .88), (r * .16, h), (0, h)], (x, y, .05), s, seg=16); [m.cyl(r * (1.03 - k * .05), .012, (x, y, .05 + h * (.3 + k * .1)), t, seg=16, bev=0) for k in range(4)]; m.ball(.03, (x, y, .05 + h + .015), mat(c, var=.02)); m.cyl(.007, .06, (x, y, .05 + h + .03), gold(), bev=0)
    m.box((.5, .5, .34), (0, .06, .05), s, base=True); m.box((.3, .7, .28), (0, .02, .05), s, base=True)
    for i, h in enumerate((.86, 1.04, 1.04, .86)): tw(-.21 + i * .14, -.22, .068, h, ['#e8b93c', '#d9503a', '#d9503a', '#e8b93c'][i])
    tw(0, .08, .1, 1.42, '#f0c64a')
    for x, y, h in ((-.17, .02, 1.08), (.17, .02, 1.08), (-.17, .28, .95), (.17, .28, .95)): tw(x, y, .065, h, '#7fb35a')
    m.prism([(-.2, 0), (.2, 0), (0, .34)], .05, (0, -.27, .05), t, rot=(90, 0, 0)); windows(m, .3, 1, 3, .05, .22, -.325, dark(), (.05, .11)); tree(m, .38, -.36, .7); tree(m, -.38, -.36, .7); return m
def amsterdam():
    m = F(16); disc(m, grass(), .47); m.box((.92, .15, .02), (0, -.3, .042), water(), base=True); b = mat('#8a4f38', var=.1, isl=.1); th = mat('#6a5a3e', var=.12, bump=.8)
    m.cyl(.2, .36, (.1, .06, .05), b, top=.16, seg=8); m.cyl(.25, .025, (.1, .06, .4), white(), seg=8); m.cyl(.165, .36, (.1, .06, .42), th, top=.11, seg=8); m.ball((.125, .125, .1), (.1, .06, .8), th)
    m.push((.1, -.12, .8), (0, 18, 0)); m.cyl(.022, .12, (0, .1, 0), wood(), rot=(90, 0, 0), bev=0)
    for a in range(4):
        m.push(rot=(0, a * 90, 0)); m.box((.022, .016, .56), (0, 0, .28), wood('#6d3f26'), bev=0); m.box((.095, .008, .4), (.052, 0, .34), white(), bev=0)
        for k in range(6): m.box((.1, .013, .01), (.05, -.004, .16 + k * .073), wood('#9c5a35'), bev=0)
        m.pop()
    m.pop()
    for i, (c, h) in enumerate((('#c25a43', .3), ('#e9d6ae', .34), ('#5b7f95', .28))):
        x = -.36 + i * .12; m.box((.115, .16, h), (x, .02 , .05), W(c), base=True); windows(m, .1, 2, 2, .1, h, -.062, white(), (.026, .05)); m.prism([(-.0575, 0), (.0575, 0), (.0575, .03), (.02, .11), (-.02, .11), (-.0575, .03)], .16, (x, .1, .05 + h), W(c), rot=(90, 0, 0))
    m.lathe([(.0, 0), (.05, .01), (.06, .04)], (.2, -.3, .05), wood('#a24b34'), seg=16); m.box((.16, .06, .03), (.2, -.3, .07), wood('#a24b34'))
    for i in range(12): m.ball(.02, (-.36 + i * .065, -.42 + .02 * (i % 2), .07), mat(['#e8504a', '#f2c14a', '#e88ab0'][i % 3], var=.02), sub=2)
    return m


# ---------- 제4면 ----------
def paris():
    m = F(14); disc(m, grass(), .47); m.box((.16, .9, .012), (0, 0, .045), W('#ead9b4'), base=True); b = mat('#a9743f', var=.05, rough=.45, metal=.25)
    for x in (-1, 1):
        for y in (-1, 1): m.box((.13, .13, .05), (x * .29, y * .29, .05), stone(), base=True)
    f = lambda t: .035 + .27 * (1 - t) ** 2.3; H = 1.42
    P = lambda t, a, o=0: ((f(t) - o) * [1, 1, -1, -1][a % 4], (f(t) - o) * [1, -1, -1, 1][a % 4], .08 + H * t)
    for a in range(4):
        m.tube([P(i / 20, a) for i in range(21)], .026, b, n=6, taper=lambda t: 1.25 - .75 * t)
        for sx, sy in ((1, 0), (0, 1)):   # 다리 안쪽 기둥
            q = [(p[0] - (.09 * (1 - i / 6) * [1, 1, -1, -1][a] if sx else 0), p[1] - (.09 * (1 - i / 6) * [1, -1, -1, 1][a] if sy else 0), p[2]) for i in range(7) for p in [P(i * .045, a)]]
            m.tube(q, .017, b, n=6)
        N = 13
        for i in range(4, N):
            t, u = i / N, (i + 1) / N; m.tube([P(t, a), P(u, a + 1)], .009, b, n=5); m.tube([P(t, a + 1), P(u, a)], .009, b, n=5); m.tube([P(u, a), P(u, a + 1)], .009, b, n=5)
        m.push(rot=(0, 0, 90 * a)); m.tube([(-.2 * C(R(q)), -.245, .1 + .19 * S(R(q))) for q in range(0, 181, 15)], .013, b, n=6); m.pop()
    for t, w in ((.27, .06), (.52, .045)): s = f(t) * 2 + w; m.box((s, s, .035), (0, 0, .08 + H * t), b, base=True, bev=.006); m.box((s + .02, s + .02, .012), (0, 0, .08 + H * t + .035), gold(), base=True, bev=.003)
    m.box((.1, .1, .05), (0, 0, .08 + H), b, base=True); m.cyl(.012, .2, (0, 0, .12 + H), b, top=.003, bev=0)
    for x, y in ((.4, 0), (-.4, 0), (.2, -.4), (-.2, -.4)): tree(m, x, y, .7)
    return m
def london():
    m = F(20); slab(m, W('#cfc6b0')); s, g = W('#dcb878'), dark('#4d5a63'); m.box((.92, .1, .02), (0, -.39, .045), water('#6aa9c4'), base=True)
    m.box((.5, .3, .26), (.17, .1, .05), s, base=True); windows(m, .46, 2, 8, .09, .29, -.052, dark(), (.025, .06)); hip(m, .5, .3, .13, (.17, .1, .31), g, .01, 0)
    for i in range(7): m.cyl(.016, .1, (-.05 + i * .075, -.05, .3), s, top=.003, seg=6, bev=0)
    x = -.22; m.box((.21, .21, .92), (x, 0, .05), s, base=True, bev=.01)
    for a in range(4):
        m.push((x, 0, 0), (0, 0, a * 90)); [m.box((.014, .014, .9), (q, -.107, .05), W('#f0d298'), base=True, bev=0) for q in (-.095, -.035, .035, .095)]; m.box((.235, .02, .24), (0, -.112, .93), s, base=True, bev=.005)
        m.cyl(.085, .012, (0, -.121, 1.05), white(), rot=(90, 0, 0), bev=0, seg=30); m.ring(.087, .01, (0, -.13, 1.05), gold(), rot=(90, 0, 0)); m.box((.01, .006, .06), (0, -.136, 1.075), dark(), bev=0); m.box((.04, .006, .01), (.018, -.136, 1.05), dark(), bev=0); m.pop()
    m.box((.25, .25, .24), (x, 0, .93), s, base=True, bev=.01); m.box((.28, .28, .03), (x, 0, 1.17), gold(), base=True); m.box((.24, .24, .14), (x, 0, 1.2), g, base=True, taper=.62); m.box((.15, .15, .06), (x, 0, 1.34), gold(), base=True); m.cyl(.095, .24, (x, 0, 1.4), g, top=.004, seg=4, rot=(0, 0, 45), bev=0); m.ball(.018, (x, 0, 1.65), gold())
    m.box((.17, .07, .09), (.2, -.27, .07), mat('#d3352f', var=.02), base=True, bev=.012); m.box((.15, .074, .022), (.2, -.27, .125), white()); m.box((.15, .074, .02), (.2, -.27, .09), white()); return m
def lucerne():
    m = F(24); disc(m, water('#5fb2cf'), .48); w, r = wood('#8f5c36'), tile('#b9573a')
    for i in range(7): m.cyl(.016, .13, (-.4 + i * .135, -.1, .03), w, bev=0, seg=8); m.cyl(.016, .13, (-.4 + i * .135, .04, .03), w, bev=0, seg=8)
    m.box((.94, .19, .025), (0, -.03, .15), w, base=True)
    for i in range(15): m.box((.012, .012, .15), (-.44 + i * .063, -.115, .17), w, base=True, bev=0)
    m.box((.93, .012, .07), (0, -.118, .17), w, base=True, bev=0)
    for i in range(12): m.box((.045, .02, .035), (-.41 + i * .075, -.135, .2), mat(['#e8504a', '#f08ab0', '#f2c14a'][i % 3], var=.1, bump=.8), bev=.01)
    m.prism([(-.15, 0), (.15, 0), (0, .12)], .96, (-.48, -.03, .32), r, rot=(90, 0, 90), bev=.006)
    m.cyl(.15, .52, (.13, .2, .03), mat('#cdbd9c', var=.1, isl=.1, bump=.6), seg=8); m.cyl(.17, .09, (.13, .2, .55), w, seg=8); m.cyl(.2, .36, (.13, .2, .64), r, top=.004, seg=8, bev=0); m.ball(.018, (.13, .2, 1.01), gold())
    m.ball((.05, .03, .025), (-.2, -.33, .06), white()); m.tube([(-.24, -.33, .06), (-.26, -.33, .12), (-.29, -.33, .12)], .01, white()); return m
def santorini():
    m = F(18); m.rock((.55, .52, .26), (0, .04, .13), mat('#b98a67', var=.14, bump=.9), 5); w, b = mat('#fdfcf8', var=.02, rough=.6), mat('#2f74c4', rough=.3, coat=.4, var=.04)
    for x, y, z, s, h in ((-.24, -.2, .14, .26, .16), (.08, -.25, .14, .3, .13), (.32, -.06, .16, .22, .22), (-.3, .06, .26, .24, .2), (0, .02, .26, .3, .2), (.24, .22, .3, .26, .24), (-.1, .26, .4, .3, .26)):
        m.box((s, s * .85, h), (x, y, z), w, base=True, bev=.03, seg=3); m.box((.05, .012, .08), (x, y - s * .425 - .002, z + .01), b, base=True, bev=0); m.box((.03, .012, .03), (x + s * .28, y - s * .425 - .002, z + .1), b, bev=0)
    dome(m, .125, (0, .02, .46), b); m.cyl(.13, .025, (0, .02, .44), w); dome(m, .1, (.24, .22, .54), b); dome(m, .13, (-.1, .26, .69), b); m.cyl(.135, .035, (-.1, .26, .66), w)
    for x, y, z in ((0, .02, .58), (-.1, .26, .82), (.24, .22, .63)): m.box((.01, .01, .08), (x, y, z), w, base=True, bev=0); m.box((.04, .01, .01), (x, y, z + .055), w, bev=0)
    m.box((.2, .05, .22), (.3, .22, .5), w, base=True, bev=.015); m.cyl(.025, .03, (.3, .22, .62), gold(), bev=0); m.ball((.07, .05, .05), (-.36, -.16, .32), mat('#d6418e', var=.15, bump=.9), lump=.5); m.ball((.07, .05, .05), (.2, -.12, .34), mat('#d6418e', var=.15, bump=.9), lump=.5)
    for i in range(6): m.box((.12, .035, .025), (.2 - i * .01, -.36 + i * .036, .1 + i * .024), w, base=True, bev=.004)
    return m
def new_york():
    m = F(38); disc(m, water('#5aa7cd'), .48); g = mat('#74b7a0', var=.07, rough=.5)
    m.prism([(.36 * (1 if i % 2 == 0 else .74) * C(R(i * 22.5 + 11)), .36 * (1 if i % 2 == 0 else .74) * S(R(i * 22.5 + 11))) for i in range(16)], .09, (0, 0, .04), W('#cbb795')); m.box((.3, .3, .1), (0, 0, .13), stone(), base=True, taper=.85); m.box((.22, .22, .3), (0, 0, .23), stone(), base=True, taper=.82); m.box((.23, .23, .025), (0, 0, .52), stone(), base=True)
    wob = lambda a, z: .011 * S(a * 9 + z * 8) * (1 if z < .55 else .3)
    m.lathe([(.11, 0), (.115, .05), (.1, .25), (.085, .42), (.09, .5), (.06, .57), (.03, .6), (.028, .63), (0, .63)], (0, 0, .545), g, seg=54, wob=wob)
    m.ball((.045, .048, .058), (0, 0, 1.21), g); m.cyl(.052, .018, (0, 0, 1.23), g, bev=0); [m.cyl(.007, .085, (0, 0, 1.24), g, rot=(a, 0, 0) if 0 else (12, a, 0), top=.001, bev=0, seg=6) for a in (-75, -50, -25, 0, 25, 50, 75)]
    m.tube([(-.075, 0, 1.08), (-.13, -.02, 1.2), (-.13, -.02, 1.38)], .027, g); m.cyl(.032, .03, (-.13, -.02, 1.38), g, top=.045); m.ball((.034, .034, .055), (-.13, -.02, 1.45), mat('#f6c544', emit=.7, var=.02))
    m.tube([(.075, 0, 1.08), (.12, -.03, .96), (.07, -.09, .93)], .026, g); m.box((.06, .02, .11), (.09, -.11, .97), g, rot=(10, 0, -12)); m.tube([(-.06, -.05, 1.1), (.03, -.095, .9), (.09, -.08, .75)], .02, g); return m


# ---------- 관광지 ----------
def uyuni():
    m = F(0); disc(m, mat('#cfe8f6', rough=.05, var=.02, coat=1, dirt=0, edge=0), .48, .04); w = mat('#ffffff', var=.02, rough=.6)
    m.ring(.47, .02, (0, 0, .03), w, seg=48)
    for i in range(7):
        for j in range(7):
            x, y = -.42 + i * .14 + (.07 if j % 2 else 0), -.36 + j * .12
            if x * x + y * y < .17: m.ring(.078, .004, (x, y, .042), w, seg=6, n=5)
    for x, y, s in ((-.22, .2, 1), (-.08, .3, .7), (.3, .14, .8), (.2, .3, .6)): m.cyl(.09 * s, .13 * s, (x, y, .03), w, top=.01, bev=0)
    def cloud(x, y, z, s): [m.ball((.09 * s * a, .06 * s * a, .055 * s * a), (x + dx * s, y, z + dz * s), w) for dx, dz, a in ((0, 0, 1.2), (.09, -.01, .9), (-.1, -.01, .85), (.03, .05, .9))]
    cloud(-.15, .1, .62, 1.2); cloud(.24, .05, .82, .9); cloud(.05, .3, 1.0, .7)
    c = mat('#d8433f', var=.02, coat=.6, rough=.3); m.push((.04, -.14, .04), (0, 0, 20)); m.box((.22, .11, .06), (0, 0, .03), c, base=True, bev=.015); m.box((.13, .1, .055), (-.01, 0, .088), glass('#3f5d75'), base=True, taper=.85); m.box((.12, .095, .012), (-.01, 0, .14), c, base=True); [m.cyl(.026, .02, (sx, sy, .026), dark('#2f3440'), rot=(90, 0, 0)) for sx in (-.065, .07) for sy in (-.045, .065)]; m.pop()
    return m
def grand_canyon():
    m = F(12); cs = ['#c4603a', '#e08a52', '#b9502f', '#eaa468', '#c96a40', '#dd8850']; rn = random.Random(4)
    m.cyl(.47, .04, (0, 0, 0), mat('#d58a55', var=.1), seg=40)
    def mesa(x, y, r, n, h, sd):
        for i in range(n):
            q = r * (1 - i * .09) * (1.04 if i % 2 else 1); pts = [(q * (1 + .16 * S(a * 2 + sd) + .09 * S(a * 5 + sd * 2)) * C(a), q * (1 + .16 * S(a * 2 + sd) + .09 * S(a * 5 + sd * 2)) * S(a)) for a in [2 * math.pi * k / 22 for k in range(22)]]
            m.prism(pts, h * 1.02, (x, y, .03 + i * h), mat(cs[i % 6], var=.12, bump=.7), bev=.012)
    mesa(-.23, .16, .24, 7, .1, 1); mesa(.24, .2, .2, 5, .1, 2); mesa(-.3, -.2, .14, 3, .09, 3); mesa(.3, -.2, .15, 4, .09, 4.5); mesa(.02, .36, .12, 8, .1, 6)
    m.sheet(lambda s, t: (.02 + .09 * S(s * 7) + (t - .5) * .11, -.44 + s * .75, .055), 20, 2, .01, water('#3fa7bd')); [m.ball(.022, (x, y, .05), leaf('#7f9a4a')) for x, y in ((.12, -.36), (-.12, -.3), (.1, -.05), (-.1, -.42))]; return m
def jungfrau():
    m = F(0); disc(m, grass(), .48); r = mat('#77879c', var=.14, bump=.9)
    from mathutils import noise, Vector
    def peak(x, y, w, h, sd):
        def z(px, py): d = max(0, 1 - math.hypot(px, py) / w); return h * d ** 1.15 * (1 + .35 * noise.noise(Vector((px * 7 + sd, py * 7, sd)))) + .02
        def f(lo): return lambda s, t: ((x + (s * 2 - 1) * w * C(R(0))), y + (t * 2 - 1) * w, .03 + z((s * 2 - 1) * w, (t * 2 - 1) * w) + lo((s * 2 - 1) * w, (t * 2 - 1) * w))
        m.sheet(f(lambda a, b: 0), 26, 26, .02, r, ang=25); m.sheet(f(lambda a, b: .022 if z(a, b) > h * (.42 + .16 * noise.noise(Vector((a * 14, b * 14, sd)))) else -.05), 40, 40, .01, snow(), ang=40)
    peak(-.06, .12, .34, 1.12, 1); peak(.24, .16, .22, .72, 2); peak(-.3, .06, .18, .56, 4)
    m.tube([(.42 * C(R(a)), .42 * S(R(a)) * .98, .1) for a in range(-150, 20, 10)], .012, wood('#7a5638')); m.tube([(.42 * C(R(a)), .42 * S(R(a)) * .98, .06) for a in range(-150, 20, 10)], .02, stone())
    # 열차는 화면 코드(scene.js 의 train 효과)가 움직이며 그림
    for x, y in ((-.2, -.26), (-.1, -.32), (.05, -.27), (-.32, -.2), (.16, -.2)): pine(m, x, y, .85)
    m.box((.12, .1, .07), (-.02, -.18, .05), wood('#9a6238'), base=True); m.prism([(-.08, 0), (.08, 0), (0, .06)], .13, (-.02, -.115, .12), tile('#7d4a30'), rot=(90, 0, 0)); return m
def lofoten():
    m = F(16); disc(m, water('#2f6f94'), .48); r = mat('#5b6b80', var=.14, bump=.9)
    from mathutils import noise, Vector
    for x, y, w, h, sd in ((-.2, .22, .26, .85, 1), (.12, .26, .22, 1.02, 3), (.33, .2, .14, .56, 6)):
        z = lambda a, b: h * max(0, 1 - math.hypot(a, b) / w) ** .9 * (1 + .4 * noise.noise(Vector((a * 9 + sd, b * 9, sd))))
        m.sheet(lambda s, t: (x + (s * 2 - 1) * w, y + (t * 2 - 1) * w * .8, .02 + z((s * 2 - 1) * w, (t * 2 - 1) * w)), 24, 24, .02, r, ang=22); m.sheet(lambda s, t: (x + (s * 2 - 1) * w, y + (t * 2 - 1) * w * .8, .02 + z((s * 2 - 1) * w, (t * 2 - 1) * w) + (.02 if z((s * 2 - 1) * w, (t * 2 - 1) * w) > h * (.5 + .3 * noise.noise(Vector((s * 11, t * 11, sd)))) else -.05)), 36, 36, .01, snow(), ang=40)
    m.rock((.4, .13, .07), (0, -.06, .05), mat('#6f7a6a', var=.1, bump=.8), 2); red = mat('#cf3b30', var=.05)
    for x, y, a in ((-.32, -.12, 8), (-.14, -.17, -5), (.06, -.16, 6), (.26, -.12, -8)):
        m.push((x, y, .1), (0, 0, a)); m.box((.14, .12, .09), (0, 0, 0), red, base=True, bev=.006); m.prism([(-.09, 0), (.09, 0), (0, .08)], .15, (0, .075, .085), dark('#4a4f58'), rot=(90, 0, 0), bev=.004); windows(m, .12, 1, 2, .01, .08, -.062, mat('#ffe9a8', emit=.9, var=0), (.03, .035)); [m.cyl(.008, .11, (sx, -.05, -.1), wood(), bev=0) for sx in (-.05, .05)]; m.pop()
    m.box((.8, .05, .014), (0, -.25, .1), wood(), base=True); m.box((.12, .05, .03), (.1, -.37, .04), white(), base=True, bev=.012); m.cyl(.006, .12, (.1, -.37, .06), wood(), bev=0); return m
def ryokan():
    m = F(24); disc(m, leaf('#86ad62'), .48); w, r = wood('#8a5836'), mat('#4b5661', var=.1)
    m.box((.66, .34, .03), (-.02, .16, .05), w, base=True); m.box((.6, .28, .22), (-.02, .16, .08), W('#f2e6cb'), base=True); windows(m, .56, 1, 6, .1, .27, .016, mat('#ffdf9a', emit=.5, var=0), (.07, .13)); hip(m, .62, .32, .16, (-.02, .16, .29), r, .09, .05, .3)
    m.box((.34, .2, .15), (-.02, .19, .42), W('#f2e6cb'), base=True); windows(m, .32, 1, 4, .43, .54, .085, mat('#ffdf9a', emit=.5, var=0), (.055, .08)); hip(m, .36, .24, .17, (-.02, .19, .56), r, .09, .05, .3)
    m.cyl(.21, .03, (.1, -.24, .045), water('#74cfd0'), bev=0, seg=30); around(13, .22, lambda x, y, a: m.rock(.04 + .012 * S(a), (.1 + x, -.24 + y, .07), mat('#8b8d8c', var=.12, bump=.6), int(a)))
    for x, y, z, s in ((.05, -.24, .2, 1), (.13, -.2, .3, .8), (.08, -.24, .4, .6)): m.ball((.05 * s, .04 * s, .05 * s), (x, y, z), mat('#ffffff', var=0, dirt=0), lump=.3)
    for x, y, s, c in ((-.34, -.14, 1.1, '#f2a8bf'), (.4, .1, 1, '#d9503a'), (-.22, -.32, .6, '#6fa850')): tree(m, x, y, s, c)
    for x in (-.2, .3): m.cyl(.012, .1, (x, -.06, .05), stone(), bev=0); m.box((.05, .05, .045), (x, -.06, .15), mat('#ffd98a', emit=.6, var=0), base=True); m.cyl(.045, .03, (x, -.06, .195), stone(), top=.01, seg=4, rot=(0, 0, 45))
    return m
def globe_park(turn=0):
    """글자 · 상표 없는 지구본 놀이공원"""
    m = F(0); disc(m, W('#d9cdb8'), .48); m.cyl(.34, .05, (0, 0, .05), white()); m.cyl(.3, .02, (0, 0, .09), water()); m.cyl(.09, .16, (0, 0, .08), gold(), top=.05); m.ball(.34, (0, 0, .56), mat('#2f86c9', rough=.25, coat=.7, var=.04), sub=5)
    import json, os; g = json.load(open(os.path.join(os.path.dirname(__file__), 'land.json'))); a = mat('#7fc06a', var=.08); o = -20 + turn
    import bmesh; from mathutils import Vector
    for ring in g:
        if len(ring) < 7: continue
        pts = [(x + o, y) for x, y in ring]; bm = bmesh.new()
        xs = [p[0] for p in pts]; ys = [p[1] for p in pts]; step = 5
        for i in range(int(min(xs) // step), int(max(xs) // step) + 1):
            for j in range(int(min(ys) // step), int(max(ys) // step) + 1):
                cx, cy = (i + .5) * step, (j + .5) * step; inside = False
                for (x1, y1), (x2, y2) in zip(pts, pts[1:] + pts[:1]):
                    if (y1 > cy) != (y2 > cy) and cx < (x2 - x1) * (cy - y1) / (y2 - y1) + x1: inside = not inside
                if not inside: continue
                q = lambda u, v, r: Vector((r * C(R(v)) * C(R(u)), r * C(R(v)) * S(R(u)), .56 + r * S(R(v))))
                u0, u1, v0, v1 = i * step, (i + 1) * step, max(-88, j * step), min(88, (j + 1) * step); T = [bm.verts.new(q(u, v, .356)) for u, v in ((u0, v0), (u1, v0), (u1, v1), (u0, v1))]; D = [bm.verts.new(q(u, v, .33)) for u, v in ((u0, v0), (u1, v0), (u1, v1), (u0, v1))]
                bm.faces.new(T); [bm.faces.new([T[k], D[k], D[(k + 1) % 4], T[(k + 1) % 4]]) for k in range(4)]
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4); m.add(bm, a, ang=30)
    m.ring(.42, .018, (0, 0, .56), gold(), rot=(18, 14, 0), seg=60); around(8, .4, lambda x, y, d: (m.cyl(.008, .12, (x, y, .05), gold(), bev=0), m.ball(.022, (x, y, .18), mat('#fff0b8', emit=.6, var=0)))); return m
def castle():
    """상표 없는 동화 속 성"""
    m = F(20); disc(m, grass(), .48); w, b, p = mat('#fbeef2', var=.03), mat('#4a74c9', var=.05, rough=.4), W('#f3c9d6')
    def tw(x, y, r, h, k=2.6, z=.05): m.cyl(r, h, (x, y, z), w, seg=20, bev=.006); m.cyl(r * 1.22, .035, (x, y, z + h - .02), p, seg=20); m.cyl(r * 1.25, r * k * 1.15, (x, y, z + h + .012), b, top=.003, seg=20, bev=0); m.ball(.013, (x, y, z + h + r * k * 1.15 + .01), gold()); m.box((r * .5, .012, r * .9), (x, y - r - .001, z + h * .7), dark('#5a5f86'), bev=0)
    m.box((.56, .36, .24), (0, .06, .05), w, base=True); [m.box((.04, .04, .045), (-.25 + i * .0715, -.12, .29), w, base=True, bev=.004) for i in range(8)]
    for x in (-.3, .3): tw(x, -.12, .08, .36); tw(x * .95, .24, .075, .5)
    m.box((.34, .26, .3), (0, .1, .28), w, base=True); tw(-.15, 0, .062, .72); tw(.15, 0, .062, .72); tw(0, .16, .1, 1.0); tw(-.1, .22, .045, 1.05); tw(.12, .2, .04, .95)
    m.prism([(-.09, 0), (.09, 0), (.09, .11), (0, .2), (-.09, .11)], .03, (0, -.11, .05), wood('#7d5540'), rot=(90, 0, 0)); m.box((.13, .32, .015), (0, -.3, .045), W('#efd9b0'), base=True); windows(m, .24, 1, 3, .4, .54, -.034, dark('#5a5f86'), (.035, .08))
    for x, y, c in ((-.2, -.34, '#f2a8bf'), (.22, -.34, '#f2a8bf'), (-.4, .05, '#6fa850'), (.42, .06, '#6fa850')): tree(m, x, y, .7, c)
    return m


# ---------- 모서리(1.6배 크게 그림) · 특수 칸 ----------
def start():
    m = F(0); slab(m, grass(), .47); rail = lambda r: m.tube([(-.44 + i * .088, -.06 + r - .1 * S(i * .35), .065) for i in range(11)], .009, mat('#8d8f96', metal=.6, rough=.4))
    rail(-.035); rail(.035)
    for i in range(16): m.box((.025, .13, .014), (-.43 + i * .058, -.06 - .1 * S((i * .058 + .01) / .088 * .35), .055), wood(), bev=.003)
    for i, (x, c) in enumerate(((.2, '#2f6db3'), (.0, '#f6f1e4'), (-.2, '#f6f1e4'))):
        q = (x + .44) / .088; m.push((x, -.06 - .1 * S(q * .35), .07), (0, 0, -math.degrees(math.atan(.1 * .35 / .088 * C(q * .35))))); m.box((.18, .1, .1), (0, 0, .015), mat(c, var=.02, coat=.4), base=True, bev=.02); m.box((.15, .104, .035), (0, 0, .078), glass('#3f5d75')); m.box((.17, .085, .014), (0, 0, .113), mat('#e37fa0', var=.02), base=True); [m.cyl(.018, .11, (sx, .055, .015), dark('#333333'), rot=(90, 0, 0), bev=0) for sx in (-.05, .05)]
        if i == 0: m.box((.02, .07, .05), (.09, 0, .045), mat('#ffe39a', emit=.3, var=0))
        m.pop()
    pk = '#f7a9c4'
    for x, y, s in ((-.35, .3, 1.7), (-.12, .34, 1.95), (.13, .33, 1.8), (.36, .3, 1.6), (-.4, -.4, .62), (.4, -.4, .62)):
        m.tube([(x, y, .04), (x + .01, y, .09 * s)], .017 * s, wood('#6d4a3a'), n=8); [m.ball(.075 * s * k, (x + dx * s, y + dy * s, (.13 + dz) * s), mat(pk if (dx + x) * 9 % 1 < .6 else '#fbc9da', var=.14, isl=.06, bump=.9, bscale=60), lump=.4, seed=x * 7 + dx) for dx, dy, dz, k in ((0, 0, .06, 1.1), (.07, .02, 0, .85), (-.07, -.01, .01, .9), (.02, -.05, .01, .8))]
    rn = random.Random(2); [m.ball((.012, .012, .005), (rn.uniform(-.44, .44), rn.uniform(-.44, .44), .055), mat('#f9bcd0', var=0), sub=1) for _ in range(50)]; return m
def _palm(m, x, y, s=1, z=.05):
    pts = [(x + .05 * s * t * t, y, z + .42 * s * t) for t in (0, .25, .5, .75, 1)]; m.tube(pts, .02 * s, wood('#b08254'), taper=lambda t: 1.2 - .5 * t); ex, ey, ez = pts[-1]
    for i in range(8):
        a = i * math.pi / 4; m.sheet(lambda u, v: (ex + C(a) * u * .2 * s - S(a) * (v - .5) * .07 * s * S(u * 3.0 + .1), ey + S(a) * u * .2 * s + C(a) * (v - .5) * .07 * s * S(u * 3.0 + .1), ez + s * (.07 * S(u * 2.2) - .13 * u * u - .06 * abs(v - .5))), 8, 4, .006, leaf('#58a656'))
def resort():
    m = F(0); slab(m, W('#f2dca8'), .47); w = white()
    m.prism([(.05 + .24 * (1 + .22 * S(2 * a)) * C(a), -.12 + .2 * (1 + .22 * S(2 * a)) * S(a)) for a in [2 * math.pi * i / 36 for i in range(36)]], .012, (0, 0, .05), white(), bev=0); m.prism([(.05 + .215 * (1 + .22 * S(2 * a)) * C(a), -.12 + .175 * (1 + .22 * S(2 * a)) * S(a)) for a in [2 * math.pi * i / 36 for i in range(36)]], .016, (0, 0, .05), water('#3fc3dc'), bev=0)
    m.box((.56, .2, .3), (-.08, .3, .05), w, base=True)
    for k in range(3): m.box((.6, .25, .018), (-.08, .28, .05 + .1 * (k + 1)), W('#e7c79a'), base=True); m.push((-.08, 0, 0)); windows(m, .54, 1, 6, .05 + .1 * k, .14 + .1 * k, .196, glass('#79b9d6'), (.06, .06)); m.pop()
    m.box((.2, .22, .12), (-.2, .3, .37), w, base=True); hip(m, .2, .22, .12, (-.2, .3, .49), tile('#e0804f'), .05, 0)
    for x, y, c in ((-.3, -.12, '#ee6f5c'), (-.28, -.34, '#f4c14d'), (.36, -.3, '#4fb3c9')):
        m.cyl(.008, .2, (x, y, .05), wood(), bev=0); m.cyl(.11, .06, (x, y, .23), mat(c, var=.02), top=.006, seg=8, bev=0); m.box((.06, .14, .025), (x + .06, y - .02, .065), white(), base=True, rot=(0, 0, 20))
    _palm(m, .34, .22, 1.25); _palm(m, -.38, .08, 1.05); _palm(m, .06, -.4, .8); return m
def olympics():
    m = F(0); slab(m, grass(), .47); s, w = W('#e6dccb'), white()
    def oval(r0, r1, z0, z1, mt, n=48, h=0): m.sheet(lambda u, v: ((r0 + (r1 - r0) * v) * 1.18 * C(u * 2 * math.pi), .05 + (r0 + (r1 - r0) * v) * .92 * S(u * 2 * math.pi), z0 + (z1 - z0) * v), n, 3, .02, mt, ang=50)
    for k in range(5): oval(.235 + k * .03, .265 + k * .03, .09 + k * .045, .09 + k * .045, mat(['#4c9adb', '#f2f2ef', '#4c9adb', '#f2f2ef', '#4c9adb'][k], var=.06, bump=.4)); oval(.264 + k * .03, .266 + k * .03, .08 + k * .045, .135 + k * .045, s)
    oval(.384, .4, .05, .31, s); around(26, 1, lambda x, y, a: m.box((.016, .016, .28), (x * .465, .05 + y * .365, .05), w, base=True, bev=0)); oval(.3, .41, .37, .33, w)
    oval(.15, .235, .062, .062, mat('#d9653f', var=.04)); oval(.0, .15, .064, .064, mat('#69b157', var=.08)); m.ring(.19, .003, (0, .05, .066), w, n=4)
    m.cyl(.05, .3, (.3, -.34, .05), s, top=.03); m.cyl(.04, .05, (.3, -.34, .35), gold(), top=.085); m.ball((.05, .05, .09), (.3, -.34, .45), mat('#ff8a2b', emit=1.5, var=.05), lump=.4); m.ball((.03, .03, .05), (.31, -.35, .46), mat('#ffe14d', emit=2, var=0))
    for i, c in enumerate(('#d8433f', '#f2c14a', '#4caf7a', '#4c9adb')): x = -.38 + i * .13; m.cyl(.007, .26, (x, -.4 + .02 * (i % 2), .05), w, bev=0); m.box((.085, .006, .055), (x + .045, -.4 + .02 * (i % 2), .275), mat(c, var=.02), bev=0)
    return m
def airport():
    m = F(0); slab(m, W('#c6ccd2'), .47); m.box((.24, .94, .008), (.2, 0, .05), dark('#5e6875'), base=True); [m.box((.016, .07, .004), (.2, -.4 + i * .13, .06), white(), bev=0) for i in range(7)]
    m.sheet(lambda s, t: (-.45 + .34 * t, -.42 + .84 * s, .06 + .2 * S(t * math.pi) ** .6 + .03 * S(s * 9.4) ** 2), 40, 10, .02, mat('#e9eef2', rough=.35, var=.02)); m.box((.3, .8, .13), (-.28, 0, .05), glass('#7fb2cf'), base=True)
    m.cyl(.035, .44, (-.05, .36, .05), white(), top=.03); m.cyl(.06, .07, (-.05, .36, .48), glass('#5fa0c4'), top=.085); m.cyl(.09, .02, (-.05, .36, .55), white()); m.cyl(.006, .1, (-.05, .36, .57), mat('#d8433f'), bev=0)
    plane(m, (.2, -.06, .2), (0, -12, 90), .95); return m
def plane(m, at, rot, s):
    w, b = mat('#fbfcfd', rough=.25, coat=.6, var=.01), mat('#2f7fc1', var=.02, coat=.5); m.push(at, rot, s)
    m.push(rot=(0, 90, 0)); m.lathe([(0, -.3), (.012, -.29), (.04, -.2), (.055, -.08), (.055, .14), (.045, .22), (.025, .265), (0, .28)], (0, 0, 0), w, seg=24, ang=80); m.pop()
    for e in (-1, 1): m.prism([(-.02, 0), (.08, 0), (-.07, e * .33), (-.11, e * .33)][:: e], .012, (0, 0, -.02), w, bev=.003); m.prism([(-.24, 0), (-.18, 0), (-.25, e * .12), (-.28, e * .12)][:: e], .01, (0, 0, .015), w, bev=.003); m.cyl(.022, .08, (.045, e * .13, -.04), b, rot=(0, -90, 0))
    m.prism([(-.29, 0), (-.17, 0), (-.26, .14), (-.31, .14)], .012, (0, .006, .03), b, rot=(90, 0, 0), bev=.003); [m.box((.012, .1125, .014), (-.12 + i * .032, 0, .018), dark('#48617a'), bev=0) for i in range(10)]; m.box((.02, .07, .02), (.225, 0, .02), dark('#48617a')); m.pop()
def tax():
    m = F(22); slab(m, stone(), .44); s = W('#e9e3d6')
    for i in range(4): m.box((.8 - i * .04, .16 - i * .03, .03), (0, -.28 + i * .02, .05 + i * .028), s, base=True, bev=.004)
    m.box((.72, .46, .5), (0, .06, .05), s, base=True); [m.cyl(.033, .36, (-.28 + i * .112, -.24, .16), white(), top=.028, seg=14, bev=0) for i in range(6)]; m.box((.76, .12, .06), (0, -.24, .52), s, base=True); m.prism([(-.38, 0), (.38, 0), (0, .2)], .5, (0, .22, .58), W('#d8cfbd'), rot=(90, 0, 0)); m.cyl(.06, .02, (0, -.28, .66), gold(), rot=(90, 0, 0)); windows(m, .6, 1, 5, .18, .46, -.172, dark(), (.05, .2))
    for x, y, n in ((.34, -.34, 4), (.26, -.38, 2), (-.34, -.36, 3)): [m.cyl(.045, .02, (x, y, .05 + k * .021), gold()) for k in range(n)]
    return m
def casino():
    m = F(24); disc(m, mat('#a72c44', var=.05), .46, .06); m.ring(.45, .015, (0, 0, .06), gold(), seg=48); w, r = mat('#fffdf6', rough=.25, coat=.7, var=.01), mat('#c92d3d', var=.02)
    def die(x, y, z, s, rot, tops):
        m.push((x, y, z), rot, s); m.box((.4, .4, .4), (0, 0, 0), w, bev=.06, seg=4)
        P = {1: [(0, 0)], 2: [(-1, -1), (1, 1)], 3: [(-1, -1), (0, 0), (1, 1)], 5: [(-1, -1), (1, 1), (-1, 1), (1, -1), (0, 0)], 4: [(-1, -1), (1, 1), (-1, 1), (1, -1)], 6: [(-1, -1), (-1, 0), (-1, 1), (1, -1), (1, 0), (1, 1)]}
        for n, q in zip(tops, ((0, 0, 0), (90, 0, 0), (90, 0, 90))): m.push(rot=q); [m.cyl(.055 if n == 1 else .038, .012, (a * .105, b * .105, .192), r if n == 1 else dark('#2f3a55'), bev=0) for a, b in P[n]]; m.pop()
        m.pop()
    die(-.12, .08, .28, 1.05, (0, 0, 12), (6, 5, 4)); die(.2, -.16, .22, .78, (0, 0, -20), (3, 1, 2))
    for x, y, c, n in ((.3, .18, '#3b6fb5', 5), (-.3, -.22, '#e0a93a', 3), (.02, -.36, '#4caf7a', 2)): [(m.cyl(.075, .026, (x, y, .06 + k * .028), mat(c, var=.02), seg=28), m.ring(.055, .004, (x, y, .087 + k * .028), w)) for k in range(n)]
    return m
def chance():
    m = F(16); disc(m, W('#f6d66a'), .44, .05); b, g = mat('#7a56c2', var=.04, coat=.4, rough=.35), gold()
    m.box((.5, .5, .34), (0, 0, .05), b, base=True, bev=.03); m.box((.56, .56, .1), (0, 0, .37), mat('#8f6bd6', var=.04, coat=.4, rough=.35), base=True, bev=.025); m.box((.1, .57, .36), (0, 0, .05), g, base=True, bev=.01); m.box((.57, .1, .36), (0, 0, .05), g, base=True, bev=.01); m.box((.11, .575, .11), (0, 0, .368), g, base=True, bev=.01); m.box((.575, .11, .11), (0, 0, .368), g, base=True, bev=.01)
    for a in (0, 180): m.push((0, 0, .49), (0, 0, a + 40)); m.ring(.075, .028, (.1, 0, .05), g, rot=(70, 0, 0)); m.pop()
    m.ball(.045, (0, 0, .51), g); m.push((0, 0, .86), (90, 0, 28)); m.tube([(-.09, .09, 0), (-.06, .15, 0), (.02, .175, 0), (.09, .12, 0), (.07, .04, 0), (.0, -.01, 0), (0, -.08, 0)], .038, mat('#fff7dc', emit=.25, var=0)); m.ball(.045, (0, -.17, 0), mat('#fff7dc', emit=.25, var=0)); m.pop(); return m


# ---------- 건물(주인 색) · 말 ----------
OWN = ['#3d7fd6', '#e2574c', '#35a56f', '#f0a92e']   # assets.js 의 SEAT 색과 같게
# 나라별 건물 네 묶음(asia · europe · medi · modern) x 세 단계. 지붕 · 띠 = 주인 색, 앞면은 -y 와 +x
own = lambda c: mat(c, var=.05, coat=.35)
lamp = lambda: glass('#ffdf8e')
def _faces(m, f):
    """같은 모양을 보이는 두 면(-y, +x)에"""
    for a in (0, 90): m.push(rot=(0, 0, a)); f(); m.pop()
def _arch(m, x, y, w, h, mt, z=0):
    m.prism([(-w / 2, 0), (w / 2, 0)] + [(w / 2 * C(R(a)), h - w / 2 + w / 2 * S(R(a))) for a in range(0, 181, 20)], .014, (x, y, z), mt, rot=(90, 0, 0), bev=0)
def _bush(m, *p):
    for x, y, s in p: m.ball(.05 * s, (x, y, .035 * s), leaf(), lump=.35, seed=x * 9 + y * 5)


def asia(lv, c):
    m = F(0); k, w, p = own(c), wood('#8a5634'), W('#fbf3e2')
    def tier(d, z, h, over=.075, rh=.13, n=3):
        m.box((d, d * .86, h), (0, 0, z), p, base=True, bev=.01)
        def f(e, q):
            for i in range(n + 1): m.box((.018, .018, h), ((i / n - .5) * (e - .018), -q / 2, z), w, base=True, bev=.003)
            m.box((e, .018, .018), (0, -q / 2, z + h * .72), w, bev=.003); windows(m, e, 1, n, z + h * .12, z + h * .72, -q / 2 - .004, lamp(), (e / n * .55, h * .4))
        f(d, d * .86); m.push(rot=(0, 0, 90)); f(d * .86, d); m.pop(); hip(m, d, d * .86, rh, (0, 0, z + h), k, over, .035, .35)
    if lv == 1:
        m.box((.6, .54, .05), (0, 0, 0), stone(), base=True, bev=.012); tier(.44, .05, .2, .09, .21); m.box((.1, .02, .15), (0, -.198, .05), w, base=True); m.cyl(.022, .045, (.14, -.24, .15), mat('#f2b632', emit=.2), bev=.008, seg=12); _bush(m, (-.25, -.24, .9), (.26, .2, 1))
    elif lv == 2:
        m.box((.56, .5, .05), (0, 0, 0), stone(), base=True, bev=.012); tier(.44, .05, .2); tier(.36, .32, .16); tier(.27, .54, .14, .08, .19, 2); m.cyl(.012, .1, (0, 0, .85), gold(), bev=0)
    else:
        m.box((.7, .62, .06), (0, 0, 0), stone(), base=True, bev=.012); tier(.58, .06, .2, .08, .12, 5); tier(.46, .34, .18, .075, .11, 4); tier(.38, .59, .16, .07, .1, 3); tier(.3, .82, .15, .085, .22, 3); m.lathe([(.022, 0), (.03, .03), (.012, .06), (.02, .09), (0, .16)], (0, 0, 1.17), gold(), seg=12)
        for x in (-.16, .16): m.cyl(.024, .05, (x, -.3, .17), mat('#f2b632', emit=.2), bev=.008, seg=12)
    return m


def europe(lv, c):
    m = F(0); k, p, t = own(c), W('#f6e6c8'), W('#fffaf0')
    def mansard(w, d, h, z, n):
        m.box((w + .05, d + .05, .03), (0, 0, z), t, base=True, bev=.008); m.box((w, d, h), (0, 0, z + .03), k, base=True, bev=.012, taper=.72); m.box((w * .74, d * .74, .02), (0, 0, z + .03 + h), t, base=True, bev=.006)
        def f(e, q):
            for i in range(n): x = (i - (n - 1) / 2) * e * .8 / n; m.box((.07, .07, .09), (x, -q / 2 + .035, z + .05), t, base=True, bev=.006); m.box((.04, .012, .06), (x, -q / 2 - .004, z + .1), lamp(), bev=.004); m.prism([(-.045, 0), (.045, 0), (0, .035)], .075, (x, -q / 2 + .072, z + .14), k, rot=(90, 0, 0), bev=.004)
        f(w, d); m.push(rot=(0, 0, 90)); f(d, w); m.pop()
    if lv == 1:
        m.box((.42, .42, .3), (0, 0, 0), p, base=True, bev=.012); m.prism([(-.25, 0), (.25, 0), (0, .34)], .5, (0, .25, .29), k, rot=(90, 0, 0), bev=.012); m.prism([(-.2, 0), (.2, 0), (0, .27)], .02, (0, -.2, .3), p, rot=(90, 0, 0), bev=0)
        b = wood('#7a4a2c')
        for a in (0, 90):
            m.push(rot=(0, 0, a))
            for x in (-.2, -.07, .07, .2): m.box((.02, .016, .3), (x, -.213, 0), b, base=True, bev=.003)
            for z in (.01, .15, .285): m.box((.42, .016, .02), (0, -.213, z), b, bev=.003)
            m.box((.07, .016, .09), (.135, -.214, .22), lamp(), bev=.004); m.box((.07, .016, .09), (-.135, -.214, .22), lamp(), bev=.004); m.pop()
        m.box((.02, .02, .22), (0, -.222, .3), b, base=True, bev=.003); m.box((.09, .02, .14), (0, -.216, 0), wood('#a34a38'), base=True); m.box((.07, .07, .2), (.12, .1, .44), tile('#b8654a'), base=True); _bush(m, (-.24, -.23, .9), (.25, .18, .9), (.24, -.22, .8))
    elif lv == 2:
        m.box((.46, .46, .6), (0, 0, 0), p, base=True, bev=.012); m.box((.48, .48, .025), (0, 0, .17), t, base=True, bev=.006)
        _faces(m, lambda: (windows(m, .42, 2, 4, .2, .58, -.232, glass('#7fb2d8'), (.05, .1)), [m.box((.42, .03, .012), (0, -.243, z), dark(), bev=.003) for z in (.23, .42)], [_arch(m, x, -.232, .08, .13, lamp()) for x in (-.14, 0, .14)], m.box((.42, .06, .012), (0, -.25, .155), k, rot=(14, 0, 0), bev=.003)))
        mansard(.46, .46, .2, .6, 3); m.box((.05, .1, .1), (.09, .1, .84), tile('#b8654a'), base=True)
    else:
        m.box((.66, .6, .5), (0, 0, 0), p, base=True, bev=.012); m.box((.68, .62, .025), (0, 0, .17), t, base=True, bev=.006)
        def f(e, y): windows(m, e, 2, 6, .2, .48, y, glass('#7fb2d8'), (.045, .085)); [_arch(m, (i - 2) * e / 5.6, y, .075, .13, lamp()) for i in range(5)]
        f(.6, -.302); m.push(rot=(0, 0, 90)); f(.54, -.332); m.pop(); mansard(.66, .6, .15, .5, 4)
        m.box((.34, .34, .4), (0, .02, .66), p, base=True, bev=.01); m.push((0, .02, 0)); _faces(m, lambda: windows(m, .32, 2, 3, .7, 1.04, -.172, lamp(), (.05, .1))); m.pop(); m.box((.38, .38, .03), (0, .02, 1.05), t, base=True, bev=.008); m.lathe([(.18, 0), (.185, .05), (.15, .14), (.09, .2), (.05, .22), (.05, .27), (0, .31)], (0, .02, 1.08), k, seg=28); m.cyl(.01, .16, (0, .02, 1.37), gold(), bev=0)
        for x, y in ((-.31, -.28), (.31, -.28), (.31, .28)): m.cyl(.075, .62, (x, y, 0), t, seg=20, bev=.006); m.cyl(.092, .22, (x, y, .62), k, top=.004, seg=20, bev=0); m.ball(.014, (x, y, .85), gold())
    return m


def medi(lv, c):
    m = F(0); k, w = own(c), W('#fffaf0'); blue = lambda: glass('#5d9cc8')
    def low(x, y, d, e, z): hip(m, d, e, .11, (x, y, z), k, .04, 0, .4)
    if lv == 1:
        m.box((.5, .46, .22), (0, 0, 0), w, base=True, bev=.03, seg=3); m.box((.28, .28, .16), (-.08, .07, .21), w, base=True, bev=.03, seg=3); dome(m, .115, (-.08, .07, .365), k, 1.05); m.ball(.016, (-.08, .07, .495), gold())
        _arch(m, -.1, -.232, .1, .16, k); _arch(m, .1, -.232, .06, .09, blue(), .07); m.push(rot=(0, 0, 90)); _arch(m, .02, -.252, .07, .1, blue(), .07); m.pop(); m.box((.17, .15, .02), (.14, -.13, .3), k, rot=(6, 0, 0), bev=.005); [m.box((.012, .012, .09), (.14 + a * .07, -.19, .21), wood(), base=True, bev=0) for a in (-1, 1)]
        for x, y in ((-.2, -.27), (.3, .1)): m.cyl(.024, .04, (x, y, 0), tile(), top=.03, seg=12, bev=0); m.ball(.036, (x, y, .065), leaf('#d86f9c'), lump=.4)
    elif lv == 2:
        m.box((.48, .48, .3), (0, 0, 0), W('#fbe3bd'), base=True, bev=.016); m.box((.42, .42, .3), (0, .02, .3), W('#fbe3bd'), base=True, bev=.016); m.box((.5, .5, .025), (0, 0, .295), w, base=True, bev=.006); low(0, .02, .42, .42, .6)
        _faces(m, lambda: [_arch(m, x, -.243, .105, .2, lamp()) for x in (-.15, 0, .15)])
        def f(y): windows(m, .4, 1, 3, .37, .56, y, blue(), (.06, .11)); [m.box((.022, .014, .12), ((i - 1) * .4 / 3 + s * .044, y - .003, .465), k, bev=.003) for i in range(3) for s in (-1, 1)]
        f(-.192); m.push(rot=(0, 0, 90)); m.push((.02, 0, 0)); f(-.212); m.pop(); m.pop(); m.box((.15, .15, .2), (.02, .05, .62), W('#fbe3bd'), base=True, bev=.01); low(.02, .05, .15, .15, .82)
    else:
        m.box((.68, .62, .28), (0, 0, 0), W('#fbe3bd'), base=True, bev=.016); m.box((.71, .65, .03), (0, 0, .275), w, base=True, bev=.006); m.box((.52, .5, .44), (.04, .03, .3), W('#fbe3bd'), base=True, bev=.016); low(.04, .03, .52, .5, .74)
        def g(e, y): [_arch(m, (i - 2) * e / 5, y, .09, .19, lamp()) for i in range(5)]
        g(.64, -.313); m.push(rot=(0, 0, 90)); g(.58, -.343); m.pop()
        m.push((.04, .03, 0)); windows(m, .48, 2, 4, .34, .72, -.253, blue(), (.055, .1)); m.push(rot=(0, 0, 90)); windows(m, .46, 2, 4, .34, .72, -.263, blue(), (.055, .1)); m.pop(); m.pop()
        m.box((.2, .2, .95), (-.21, -.17, .28), W('#f3cf9c'), base=True, bev=.012); m.push((-.21, -.17, 0)); _faces(m, lambda: (_arch(m, 0, -.103, .1, .16, lamp(), 1.0), windows(m, .1, 2, 1, .62, .94, -.103, blue(), (.045, .09)))); m.box((.24, .24, .03), (0, 0, .95), w, base=True, bev=.006); m.pop(); low(-.21, -.17, .2, .2, 1.23); m.cyl(.009, .12, (-.21, -.17, 1.32), gold(), bev=0)
        dome(m, .11, (.13, .1, .86), k, 1.05); m.ball(.015, (.13, .1, .985), gold())
    return m


def modern(lv, c):
    m = F(0); k, w, g = own(c), W('#fbf7ee'), glass('#79b8e0')
    if lv == 1:
        m.box((.56, .5, .03), (0, 0, 0), stone(), base=True, bev=.01); m.box((.4, .34, .19), (.04, .06, .03), g, base=True, bev=.008); m.box((.12, .36, .2), (-.12, .06, .03), wood('#b07a48'), base=True, bev=.008); m.box((.52, .46, .035), (.02, .02, .22), w, base=True, bev=.01); m.box((.32, .3, .16), (.07, .06, .255), g, base=True, bev=.008); m.box((.1, .31, .16), (-.06, .06, .255), w, base=True, bev=.008); m.box((.46, .4, .045), (.04, .03, .415), k, base=True, bev=.012); m.box((.24, .1, .012), (.12, -.17, .028), water(), base=True, bev=.004); m.box((.12, .09, .03), (.05, .08, .46), dark(), rot=(16, 0, 0), bev=.004); _bush(m, (-.23, -.2, 1), (-.13, -.21, .7))
    elif lv == 2:
        m.box((.42, .42, .67), (0, 0, 0), g, base=True, bev=.008)
        for i in range(5):
            z = .13 + i * .135; m.box((.5, .5, .035), (0, 0, z), k if i in (0, 4) else w, base=True, bev=.012)
            if 0 < i < 4: _faces(m, lambda: (m.box((.46, .012, .035), (0, -.236, z + .05), glass('#cfeaf5'), bev=.003), m.ball(.026, (.13 if i % 2 else -.1, -.215, z + .06), leaf(), lump=.35, seed=i)))
        m.box((.18, .16, .09), (.06, .07, .7), w, base=True, bev=.01); m.box((.22, .2, .025), (.06, .07, .79), k, base=True, bev=.008)
        for x, y in ((-.15, -.15), (-.05, -.17), (.17, -.13)): m.ball(.038, (x, y, .72), leaf(), lump=.35, seed=x)
    else:
        m.box((.64, .58, .16), (0, 0, 0), lamp(), base=True, bev=.01); m.box((.68, .62, .035), (0, 0, .16), k, base=True, bev=.012); m.box((.44, .42, .6), (.02, .02, .19), g, base=True, bev=.012); m.box((.32, .3, .42), (.04, .04, .78), g, base=True, bev=.012)
        for z in [.27 + i * .085 for i in range(6)]: m.box((.455, .435, .018), (.02, .02, z), w, base=True, bev=.004)
        for z in [.86 + i * .085 for i in range(4)]: m.box((.335, .315, .018), (.04, .04, z), w, base=True, bev=.004)
        m.box((.47, .45, .035), (.02, .02, .775), k, base=True, bev=.01); m.box((.35, .33, .035), (.04, .04, 1.19), k, base=True, bev=.01); m.box((.06, .06, 1.12), (-.19, -.18, .1), k, base=True, bev=.012); m.cyl(.055, .05, (.04, .04, 1.225), w, seg=20, bev=.006); m.cyl(.012, .22, (.04, .04, 1.27), gold(), bev=0, top=.003); [m.ball(.034, (x, y, .215), leaf(), lump=.35, seed=x) for x, y in ((.28, -.24), (.29, -.1), (.05, -.26))]
    return m


def traveler(seat, back):
    """여행자 말 — 색 외투 · 모자가 다른 네 사람(특정 인물 아님)"""
    c = OWN[seat]; m = F(45 if not back else 225); skin, coat, hair = mat('#f6cfa8', sss=.1, var=.02, rough=.5), mat(c, var=.05, rough=.6), mat(['#4a332a', '#2f2a33', '#8a5836', '#3a2a24'][seat], var=.08); w = white()
    m.push(rot=(0, 0, -28))
    m.cyl(.2, .035, (0, 0, 0), mat(c, var=.02, coat=.6, rough=.3), seg=36); m.ring(.19, .014, (0, 0, .035), gold(), seg=40)
    for x in (-.055, .055): m.cyl(.042, .14, (x, 0, .03), dark('#3f4a63')); m.ball((.052, .075, .035), (x, -.02, .06), wood('#7a4a30'))
    m.lathe([(.0, 0), (.15, .0), (.15, .04), (.115, .2), (.075, .28), (0, .3)], (0, 0, .15), coat, seg=30, ang=70); m.box((.018, .02, .2), (0, -.118, .26), w, rot=(-12, 0, 0), bev=.004)
    for x in (-1, 1): m.tube([(x * .085, 0, .39), (x * .15, -.02, .3), (x * .14, -.06, .23)], .034, coat); m.ball(.035, (x * .14, -.065, .215), skin)
    m.ring(.075, .03, (0, 0, .43), mat(['#f4d06f', '#f7f1e2', '#f2a65a', '#4c9adb'][seat], var=.05))
    m.ball((.165, .155, .155), (0, 0, .6), skin, sub=4); m.ball((.172, .16, .15), (0, .022, .63), hair, sub=4)
    for x in (-.06, .06): m.ball((.018, .012, .026), (x, -.15, .595), dark('#33261f')); m.ball((.028, .01, .018), (x * 1.6, -.135, .55), mat('#f2a08a', var=0))
    m.ring(.022, .005, (0, -.155, .56), mat('#b5624a', var=0), rot=(90, 0, 0), a0=200, a1=340, seg=10)
    if seat == 0: m.cyl(.175, .02, (0, 0, .69), coat, seg=36); m.lathe([(.14, 0), (.135, .08), (.1, .12), (0, .13)], (0, 0, .7), coat); m.ring(.142, .012, (0, 0, .72), w)                       # 여행 모자
    if seat == 1: m.lathe([(.16, 0), (.17, .04), (.13, .1), (0, .13)], (-.02, .02, .7), coat, rot=(0, -12, 0)); m.ball(.02, (-.04, .02, .835), coat); m.push((0, .06, 0)); [m.ball((.06, .06, .12), (x, .04, .5), hair) for x in (-.13, .13)]; m.pop()   # 베레모
    if seat == 2: m.lathe([(.162, 0), (.155, .06), (.1, .125), (0, .14)], (0, .01, .68), coat); m.box((.2, .13, .016), (0, -.18, .69), coat, rot=(8, 0, 0), bev=.02)   # 야구 모자
    if seat == 3: m.lathe([(.168, 0), (.16, .08), (.1, .15), (0, .165)], (0, .01, .67), coat); m.ring(.165, .026, (0, .01, .68), w); m.ball(.04, (0, .01, .86), w, lump=.3)      # 털모자
    m.push((.23, .02, .035)); m.box((.09, .15, .17), (0, 0, .015), mat(['#c98a4b', '#7d5aa8', '#d8433f', '#3a569f'][seat], var=.06), base=True, bev=.02); m.box((.094, .02, .174), (0, .04, .013), gold(), base=True, bev=0); m.ring(.03, .009, (0, 0, .19), dark(), rot=(90, 0, 90)); m.pop()
    m.pop(); return m
def die3(rot=(0, 0, 0)):
    """주사위: 위 1, 앞(-y) 2, 오른쪽(+x) 3 (마주 보는 면의 합 7)"""
    m = Model(); m.push(rot=rot); w, d, r, g = mat('#fff8ea', rough=.12, coat=1, var=.008, dirt=.1, sss=.25), mat('#1f3f7a', rough=.15, coat=1, var=.01, dirt=0), mat('#e23b3b', rough=.1, coat=1, var=.01, dirt=0, emit=.08), gold(); m.box((.7, .7, .7), (0, 0, 0), w, bev=.15, seg=6)
    P = {1: [(0, 0)], 2: [(-1, -1), (1, 1)], 3: [(-1, -1), (0, 0), (1, 1)], 4: [(-1, -1), (1, 1), (-1, 1), (1, -1)], 5: [(-1, -1), (1, 1), (-1, 1), (1, -1), (0, 0)], 6: [(-1, -1), (-1, 0), (-1, 1), (1, -1), (1, 0), (1, 1)]}
    for n, q in ((1, (0, 0, 0)), (6, (180, 0, 0)), (2, (90, 0, 0)), (5, (-90, 0, 0)), (3, (90, 0, 90)), (4, (90, 0, -90))):   # 눈 = 금테 두른 에나멜 구슬(1 은 큰 루비)
        m.push(rot=q); [(m.cyl(.15 if n == 1 else .088, .012, (a * .185, b * .185, .34), g, seg=28, bev=0), m.ball((.125, .125, .06) if n == 1 else (.07, .07, .04), (a * .185, b * .185, .35), r if n == 1 else d, sub=3)) for a, b in P[n]]; m.pop()
    m.pop(); return m


# ---------- 게임판 ----------
SIDE, DEEP = 12.8, 1.9     # 한 변 · 칸 깊이(모서리 칸도 DEEP x DEEP). assets/marble/js/scene.js 의 SIDE · DEEP 과 같게
def board():
    m = Model(); h, d = SIDE / 2, DEEP; edge, line = mat('#24406b', rough=.35, coat=.5, var=.04), gold(); t = mat('#d9cbab', rough=.6, var=.03, dirt=.35, edge=.2)
    m.box((SIDE + .5, SIDE + .5, .5), (0, 0, -.62), edge, base=True, bev=.12, seg=4); m.box((SIDE + .22, SIDE + .22, .03), (0, 0, -.14), line, base=True, bev=.01); m.box((SIDE + .14, SIDE + .14, .03), (0, 0, -.135), mat('#1c3154', var=.03), base=True, bev=.01)
    for a in range(4):
        m.push(rot=(0, 0, 90 * a)); m.box((d - .05, d - .05, .12), (h - d / 2, -h + d / 2, -.12), t, base=True, bev=.035, seg=3)
        for k in range(9): m.box((.955, d - .05, .12), (h - d - k - .5, -h + d / 2, -.12), t, base=True, bev=.03, seg=3)
        m.pop()
    q = SIDE - 2 * d; m.box((q - .06, q - .06, .05), (0, 0, -.12), line, base=True, bev=.02); m.box((q - .2, q - .2, .05), (0, 0, -.105), mat('#4d9cbd', rough=.35, var=.05, coat=.3, dirt=0, edge=0, scale=.8), base=True, bev=.02)
    import json, os; g = json.load(open(os.path.join(os.path.dirname(__file__), 'land.json'))); A, B = 4.1, 3.0; land = mat('#d3bf88', var=.05, scale=1.5, rough=.7, dirt=.3)
    for ring in g:
        if len(ring) < 7 or sum(y for x, y in ring) / len(ring) < -60: continue
        P = [((x / 180 * A), (y - 18) / 90 * B) for x, y in ring[:-1]]; P = [((u - v) * .7071, (u + v) * .7071) for u, v in P]
        m.prism(P, .06, (0, 0, -.06), land, bev=0)
    return m
