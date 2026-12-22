"""조안이네 농장 — 과일나무 친구 · 주울 것 · 선물 · 우리 집 가구 · 새 요리 모형 (v6.10).
가구는 발 디딘 칸 한가운데가 원점, 앞이 +z. 집 한 칸 = 1."""
import math, random
from kit import Model, xf, GLOW, PLAIN, LEAF
from models import G, model, trunk, cat, item_clover, xmas
from crops import face
from cafe import plate

C, S = math.cos, math.sin
WOOD, WOOD2, CREAM, PINK, BUTTER, SKY, MINT = '#B98A5E', '#D9B182', '#FFF6E6', '#F4A9B8', '#FFD978', '#A8C6E7', '#A9D3B0'
FRUIT_AT = [(-.5, 1.2, .4), (.52, 1.24, .32), (-.3, 1.88, .3), (.34, 1.82, .26), (.02, 1.0, .58)]   # 열매 자리 — farm-scene.js 의 FRUIT_AT 과 같게


# ---------------- 과일나무 친구 ----------------
def fruit(m, kind, s=1.0, mood=None):
    """원점 = 열매 가운데"""
    q = Model('q', False)
    if kind == 'apple':
        q.fuse([((.2, .185, .2), (0, 0, 0)), ((.12, .1, .12), (-.07, .08, 0)), ((.12, .1, .12), (.07, .08, 0))], '#E0463C', .024, 700, 4, top='#FF8A6E')
        q.cyl(.014, .1, (0, .13, 0), '#7A5A3C', (0, 0, -14), seg=6, bev=0); q.leaf(.09, .16, (.01, .2, 0), G['deep'], 90, 62, 30, top=G['leaf2'], n=4)
    elif kind == 'peach':
        q.fuse([((.2, .2, .19), (0, 0, 0)), ((.13, .16, .15), (-.06, .03, .03)), ((.13, .16, .15), (.06, .03, .03)), ((.06, .07, .06), (0, .19, 0))], '#FFA9A0', .024, 700, 4, top='#FFD9B8')
        q.leaf(.1, .2, (0, .17, -.03), G['deep'], 60, 70, 30, top=G['leaf2'], n=4); q.leaf(.08, .16, (0, .17, -.03), G['deep'], 250, 75, 25, top=G['leaf2'], n=4)
    else:
        q.fuse([((.215, .175, .215), (0, 0, 0))], '#F59A2E', .024, 600, 4, bumpy=.004, top='#FFC25C')
        q.cyl(.022, .03, (0, .16, 0), '#5E8A46', seg=6, bev=0); q.leaf(.1, .2, (0, .17, 0), '#3F7F46', 120, 72, 25, top='#7DB86A', n=4)
    if mood: face(q, -.01, .2, .98, mood, ink='#4A1F2B', blush='#FF8F86' if kind != 'tangerine' else '#F27C4E')
    m.merge(q, xf(scale=s))


def fruit_tree(m, kind):
    c, t, k = dict(apple=('#5C9A54', '#A9D075', LEAF), peach=('#7DB06A', '#CFE39A', LEAF), tangerine=('#3F7F4E', '#7DB86A', PLAIN))[kind]
    trunk(m, .95, .15)
    m.fuse([(.66, (0, 1.42, 0)), (.46, (.42, 1.2, .14)), (.48, (-.42, 1.26, -.06)), (.4, (.06, 1.92, -.04)), (.38, (-.05, 1.2, -.42)), (.36, (-.3, 1.75, .1)), (.34, (.32, 1.72, .08))], c, .09, 1000, 3, .04, top=t, kind=k, sway=lambda y: max(0, (y - .7) / 2.4))
    if kind == 'peach':   # 분홍 꽃
        r = random.Random(4)
        for i in range(16):
            a, b = r.uniform(0, 6.28), r.uniform(-.4, 1); p = (.66 * C(a) * math.sqrt(1 - b * b * .8), 1.45 + .62 * b, .64 * S(a) * math.sqrt(1 - b * b * .8))
            m.ball((.055, .03, .055), p, '#FFC6D0', seg=7); m.ball(.018, (p[0], p[1] + .02, p[2]), BUTTER, seg=5)
    face(m, 1.36, .66, 2.3, 'smile' if kind == 'peach' else 'joy' if kind == 'apple' else 'dozy')


for _k in ('apple', 'peach', 'tangerine'):
    def _t(m, k=_k): fruit_tree(m, k)
    def _f(m, k=_k): fruit(m, k, .62)
    def _i(m, k=_k): fruit(m, k, 1.5, dict(apple='joy', peach='shy', tangerine='smile')[k])
    def _s(m, k=_k):
        fruit_tree(m, k)
        for p in FRUIT_AT: q = Model('q', False); fruit(q, k, .62); m.merge(q, xf(p))
    for n, f in (('tree_' + _k, _t), ('fr_' + _k, _f), ('item_' + _k, _i), ('solo_tree_' + _k, _s)): f.__name__ = n; model(f)


# ---------------- 주울 것 ----------------
@model
def acorn(m):
    m.lathe([(0, 0), (.07, .02), (.115, .1), (.12, .17), (.1, .2), (0, .2)], (0, 0, 0), '#C98A4B', 16, top='#E3AE6E', sharp=180)
    m.fuse([((.135, .075, .135), (0, .215, 0))], '#8A5F3C', .02, 400, 3, bumpy=.006, top='#A87A50'); m.cyl(.016, .07, (0, .27, 0), '#7A5234', (0, 0, -12), seg=6, bev=0)
    face(m, .115, .118, .62, 'joy')


@model
def pinecone(m):
    m.fuse([((.1, .15, .1), (0, .16, 0))], '#7A5234', .03, 200, 2)
    for i in range(7):
        y = .04 + i * .037; r = .125 * math.sin(math.pi * (.16 + .8 * i / 7)) + .02
        for k in range(7): a = k * .898 + i * .45; m.ball((.045, .016, .05), (r * C(a), y, r * S(a)), '#A8744A' if (i + k) % 2 else '#946240', (22 * S(a), 0, -22 * C(a)), seg=7)
    m.cyl(.014, .05, (0, .3, 0), '#6B4732', seg=5, bev=0)


@model
def feather(m):
    q = Model('q', False)
    for k in range(17):
        t = k / 16; w = .1 * math.sin(math.pi * (.12 + .8 * t)) ** .7
        for d in (-1, 1): q.fuse([(.026, (0, .06 + t * .4, 0), (d * w, .1 + t * .42, 0))], '#9CC3E8' if t < .72 else '#FFFDF6', .014, 60, 1, top='#D5E6F7' if t < .72 else '#FFFFFF')
    q.rope([(0, -.04, 0), (0, .2, .012), (0, .5, 0)], .011, CREAM, 6)
    m.merge(q, xf((-.05, .03, 0), (-38, 0, -24), (1, 1, .5)))


@model
def shell(m):
    q = Model('q', False)
    for k in range(9):
        a = math.radians(-68 + k * 17); q.fuse([(.034, (0, 0, 0), (.21 * S(a), .2 * C(a) + .05, 0))], '#FFB9B0' if k % 2 else '#FFE0D6', .016, 140, 2, top='#FFD9D2' if k % 2 else '#FFF3EC')
    q.ball((.06, .04, .04), (0, -.005, .0), '#F79A90', seg=10); face(q, .1, .04, .6, 'smile', ink='#7A3B45')
    m.merge(q, xf((0, .05, 0), (-42, 0, 0)))


@model
def find_clover(m):
    q = Model('q', False); item_clover(q); m.merge(q, xf((0, .2, 0), (-70, 0, 0), .5))


# ---------------- 선물 ----------------
def bow(m, y, c, s=1.0):
    for d in (-1, 1): m.fuse([((.085 * s, .05 * s, .04 * s), (d * .085 * s, y + .03 * s, 0), (0, 0, d * 22))], c, .014, 200, 2); m.rope([(0, y, 0), (d * .06 * s, y - .05 * s, .03 * s), (d * .09 * s, y - .12 * s, .05 * s)], .016 * s, c, 6)
    m.ball(.035 * s, (0, y + .01 * s, .01), c, seg=9)


@model
def giftbox(m):
    m.box((.44, .32, .44), (0, .16, 0), BUTTER, bev=.035); m.box((.5, .1, .5), (0, .36, 0), '#FFE6A0', bev=.03)
    m.box((.09, .33, .455), (0, .165, 0), '#E2574C', bev=.01); m.box((.455, .33, .09), (0, .165, 0), '#E2574C', bev=.01); m.box((.1, .11, .51), (0, .36, 0), '#E2574C', bev=.01); m.box((.51, .11, .1), (0, .36, 0), '#E2574C', bev=.01)
    bow(m, .43, '#E2574C', 1.5)
    for d in (-1, 1): q = Model('q', False); face(q, 0, 0, .8, 'joy', gap=.13, flat=True); m.merge(q, xf((0, .19, .222)))


@model
def gballoon(m):   # 선물 풍선: 원점 = 매달린 상자 바닥
    m.lathe([(0, 1.02), (.06, 1.0), (.2, 1.1), (.31, 1.3), (.33, 1.5), (.27, 1.7), (.14, 1.82), (0, 1.85)], (0, 0, 0), '#F27C8A', 22, top='#FFB3BC', sharp=180, kind=230)
    m.cyl(.04, .05, (0, .97, 0), '#E2606E', top_r=.02, seg=8, bev=0); m.rope([(0, .98, 0), (.02, .75, 0), (-.015, .55, 0), (0, .36, 0)], .006, CREAM, 5)
    face(m, 1.46, .33, 1.25, 'joy', ink='#4A1F2B')
    m.box((.26, .2, .26), (0, .1, 0), SKY, bev=.025); m.box((.3, .07, .3), (0, .225, 0), '#C5DAF0', bev=.02); m.box((.06, .21, .27), (0, .105, 0), CREAM, bev=.008); m.box((.27, .21, .06), (0, .105, 0), CREAM, bev=.008); bow(m, .28, CREAM, .9)


@model
def item_basket(m):
    m.lathe([(0, -.22), (.26, -.22), (.36, .05), (.4, .1), (.37, .13), (.3, .02), (0, -.14)], (0, 0, 0), WOOD, 20, top=WOOD2, sharp=60)
    for i in range(5): m.lathe([(.27 + i * .022 + .012, -.18 + i * .055), (.285 + i * .022 + .012, -.165 + i * .055), (.27 + i * .022 + .012, -.15 + i * .055)], (0, 0, 0), WOOD2, 20)
    m.rope([(.38 * C(math.radians(a)), .1 + .42 * S(math.radians(a)), 0) for a in range(0, 181, 15)], .03, WOOD, 7)
    q = Model('q', False); face(q, -.08, .33, 1.0, 'joy'); m.merge(q, xf())


# ---------------- 우리 집 가구 ----------------
@model
def f_rug(m):
    m.lathe([(0, .012), (.95, .012), (.97, .006), (.95, 0)], (0, 0, 0), CREAM, 40, sharp=60)
    for r, c in ((.86, PINK), (.62, BUTTER), (.38, SKY)): m.lathe([(r - .055, .014), (r, .019), (r + .055, .014)], (0, 0, 0), c, 40)
    for k in range(28): a = k * 6.283 / 28; m.ball((.03, .012, .03), (1.0 * C(a), .01, 1.0 * S(a)), CREAM, seg=6)


@model
def f_plush(m):
    c, w = '#D9A877', '#FFF1DC'
    m.fuse([((.19, .2, .17), (0, .2, 0)), (.07, (.13, .1, .1), (.2, .05, .2)), (.07, (-.13, .1, .1), (-.2, .05, .2)), (.06, (.17, .3, .03), (.26, .2, .1)), (.06, (-.17, .3, .03), (-.26, .2, .1))], c, .022, 1300, 4, top='#E9C093')
    m.fuse([((.2, .17, .17), (0, .5, .03))], c, .02, 700, 4, top='#E9C093')
    for s in (-1, 1): m.ball((.075, .075, .04), (s * .15, .64, .0), c, seg=10); m.ball((.045, .045, .02), (s * .15, .64, .025), '#F3B8A8', seg=8); m.ball((.05, .035, .03), (s * .2, .05, .255), w, seg=8)
    m.ball((.085, .06, .05), (0, .45, .18), w, seg=10); m.ball((.024, .018, .014), (0, .475, .225), G['ink'], seg=7); m.ball((.11, .12, .04), (0, .2, .15), w, seg=10)
    for s in (-1, 1): m.ball((.024, .028, .016), (s * .08, .53, .18), G['ink'], seg=9); m.ball(.008, (s * .08 + .008, .54, .194), '#FFFFFF', seg=6); m.ball((.035, .02, .01), (s * .13, .47, .165), '#F79AA0', seg=8)
    m.lathe([(.12, -.02), (.145, 0), (.12, .02)], (0, .385, .02), '#E2574C', 14); q = Model('q', False); bow(q, 0, '#E2574C', .7); m.merge(q, xf((0, .37, .16)))


@model
def f_table(m):
    m.cyl(.42, .06, (0, .34, 0), WOOD2, seg=28, bev=.02); m.cyl(.4, .012, (0, .4, 0), '#E7C79C', seg=28, bev=0)
    for k in range(4): a = k * 1.571 + .785; m.cyl(.035, .35, (.28 * C(a), 0, .28 * S(a)), WOOD, top_r=.045, seg=8, bev=0)
    m.lathe([(0, .41), (.06, .41), (.085, .47), (.09, .5), (.075, .5), (0, .43)], (.12, 0, .1), '#FFFDF6', 14, top='#FFFFFF', kind=230); m.lathe([(0, .485), (.07, .485)], (.12, 0, .1), '#C98F5E', 12)
    m.lathe([(0, .41), (.05, .41), (.07, .47), (.035, .54), (.045, .56), (0, .56)], (-.14, 0, -.06), SKY, 12, top='#D5E6F7', kind=230)
    for k, c in enumerate((PINK, BUTTER, '#FFFFFF')): m.cyl(.006, .16, (-.14 + (k - 1) * .02, .54, -.06), G['stem'], (0, 0, (k - 1) * -14), seg=4, bev=0); m.ball(.035, (-.14 + (k - 1) * .055, .7 - abs(k - 1) * .012, -.06), c, seg=8)


@model
def f_lamp(m):
    m.cyl(.17, .04, (0, 0, 0), WOOD, seg=18, bev=.015); m.cyl(.02, 1.2, (0, .04, 0), WOOD2, seg=8, bev=0)
    m.lathe([(.14, 1.2), (.27, 1.2), (.27, 1.22), (.16, 1.56), (.14, 1.56)], (0, 0, 0), '#FFF1C9', 20, top='#FFE9A8', sharp=60); m.ball(.09, (0, 1.3, 0), '#FFF6D6', seg=10, kind=GLOW)
    m.lathe([(.265, 1.2), (.285, 1.215), (.265, 1.23)], (0, 0, 0), PINK, 20)


def cushion(m, s, at, c, rot=(0, 0, 0), t=None): m.fuse([((s[0] / 2, s[1] / 2, s[2] / 2), at, rot)], c, .03, 260, 3, top=t or c)


@model
def f_sofa(m):
    c, t = '#F6B9C2', '#FBD3DA'
    m.box((1.8, .3, .82), (0, .23, 0), c, bev=.09, seg=3); m.box((1.8, .62, .26), (0, .57, -.3), c, bev=.11, seg=3)
    for s in (-1, 1): m.box((.26, .44, .84), (s * .82, .42, 0), c, bev=.11, seg=3); m.box((.62, .16, .52), (s * .33, .43, .09), t, bev=.07, seg=3)
    for x in (-.78, .78):
        for z in (-.3, .3): m.cyl(.04, .09, (x, 0, z), WOOD, top_r=.05, seg=8, bev=0)
    cushion(m, (.34, .3, .14), (-.42, .66, -.1), BUTTER, (-14, 12, 8), '#FFE9A8'); cushion(m, (.32, .28, .14), (.46, .65, -.1), CREAM, (-14, -10, -6))
    q = Model('q', False); face(q, 0, 0, 1.0, 'joy', gap=.1, flat=True); m.merge(q, xf((-.42, .67, -.02), (-14, 12, 8)))


@model
def f_bed(m):
    m.box((1.72, .26, 1.9), (0, .2, 0), WOOD2, bev=.04); m.box((1.76, .95, .12), (0, .5, -.93), WOOD2, bev=.05, seg=3); m.box((1.76, .4, .1), (0, .25, .94), WOOD2, bev=.04, seg=3)
    for s in (-1, 1): m.ball(.075, (s * .8, 1.0, -.93), WOOD, seg=10)
    m.box((1.62, .24, 1.78), (0, .42, 0), '#FFFDF6', bev=.09, seg=3)
    m.box((1.68, .2, 1.18), (0, .5, .32), BUTTER, bev=.09, seg=3); m.box((1.69, .21, .2), (0, .5, -.2), CREAM, bev=.08, seg=3)
    for i in range(4):
        for j in range(3): m.ball((.06, .02, .06), (-.6 + i * .4, .605, .0 + j * .36), '#FFF6D6', seg=7)
    for s in (-1, 1): cushion(m, (.66, .2, .38), (s * .4, .6, -.6), '#FFFFFF', (8, 0, 0)); m.cyl(.045, .1, (s * .78, 0, .86), WOOD, seg=8, bev=0); m.cyl(.045, .1, (s * .78, 0, -.86), WOOD, seg=8, bev=0)
    q = Model('q', False); face(q, 0, 0, 1.2, 'sleep', gap=.1, flat=True); m.merge(q, xf((.4, .71, -.56), (-78, 0, 0)))


@model
def f_shelf(m):
    m.box((.9, 1.5, .34), (0, .75, -.2), CREAM, bev=.03)
    for y in (.1, .56, 1.02): m.box((.78, .4, .3), (0, y + .2, -.17), '#EADBC4', bev=.008)
    r = random.Random(11)
    for y in (.1, .56):
        x = -.36
        while x < .3:
            w, h = r.uniform(.05, .09), r.uniform(.24, .33); m.box((w, h, .2), (x + w / 2, y + .02 + h / 2, -.1), r.choice([PINK, SKY, BUTTER, MINT, '#C9B2EA', '#F6C6A0']), bev=.012); x += w + .008
    m.lathe([(0, 1.04), (.08, 1.04), (.1, 1.14), (0, 1.14)], (-.2, 0, -.1), '#E9A27C', 12)
    for k in range(7): m.leaf(.07, .2, (-.2, 1.14, -.1), G['deep'], k * 51, 20 + k % 3 * 14, 50, top=G['leaf2'], n=4)
    m.box((.2, .24, .03), (.18, 1.17, -.08), WOOD, (-8, 0, 0), bev=.01); m.box((.15, .19, .035), (.18, 1.17, -.075), SKY, (-8, 0, 0), bev=.005); m.ball(.035, (.18, 1.15, -.055), BUTTER, seg=8)
    m.fuse([((.1, .08, .09), (.1, 1.56, -.2)), ((.07, .07, .07), (.19, 1.6, -.17))], '#F3B469', .02, 300, 3)   # 선반 위에서 자는 고양이
    for s in (-1, 1): m.cyl(.025, .05, (.19 + s * .04, 1.65, -.17), '#F3B469', top_r=.004, seg=5, bev=0)
    q = Model('q', False); face(q, 0, .07, .42, 'sleep'); m.merge(q, xf((.19, 1.6, -.17)))


@model
def f_tv(m):
    m.box((.92, .34, .4), (0, .23, -.1), WOOD2, bev=.03); m.box((.38, .2, .02), (-.22, .23, .1), WOOD, bev=.008); m.box((.38, .2, .02), (.22, .23, .1), WOOD, bev=.008)
    for s in (-1, 1): m.ball(.02, (s * .08, .23, .115), BUTTER, seg=7); m.cyl(.035, .07, (s * .38, 0, .04), WOOD, seg=7, bev=0); m.cyl(.035, .07, (s * .38, 0, -.24), WOOD, seg=7, bev=0)
    m.box((.62, .46, .3), (0, .64, -.1), MINT, bev=.07, seg=3); m.box((.44, .34, .02), (-.05, .65, .05), '#DCEBFA', bev=.05, seg=3, kind=GLOW)
    for k in range(2): m.cyl(.022, .02, (.24, .72 - k * .1, .05), CREAM, (90, 0, 0), seg=8, bev=0)
    for s in (-1, 1): m.rope([(0, .86, -.1), (s * .12, 1.0, -.1), (s * .2, 1.1, -.1)], .008, '#9AA4B0', 5); m.ball(.018, (s * .2, 1.1, -.1), '#E2574C', seg=6)
    q = Model('q', False); face(q, 0, 0, 1.1, 'joy', gap=.09, flat=True, ink='#2F4E78'); m.merge(q, xf((-.05, .66, .062)))


@model
def f_wardrobe(m):
    m.box((.92, 1.72, .5), (0, .9, -.14), CREAM, bev=.04); m.box((.98, .08, .56), (0, 1.78, -.14), WOOD2, bev=.03)
    for s in (-1, 1):
        m.box((.4, 1.2, .02), (s * .215, 1.08, .115), '#FFFDF6', bev=.012); m.box((.3, .5, .012), (s * .215, 1.36, .128), '#FBE3E8', bev=.02); m.box((.3, .42, .012), (s * .215, .82, .128), '#E3EEF9', bev=.02)
        m.ball(.026, (s * .045, 1.06, .135), BUTTER, seg=8); m.cyl(.045, .08, (s * .38, 0, .04), WOOD, seg=7, bev=0); m.cyl(.045, .08, (s * .38, 0, -.32), WOOD, seg=7, bev=0)
    m.box((.84, .28, .02), (0, .28, .115), '#FFFDF6', bev=.012); [m.ball(.024, (s * .16, .28, .135), BUTTER, seg=8) for s in (-1, 1)]
    m.fuse([((.16, .1, .12), (-.15, 1.9, -.14))], PINK, .02, 200, 2); m.lathe([(.1, 1.82), (.17, 1.84), (.1, 1.86)], (-.15, 0, -.14), '#E2606E', 14); m.box((.3, .14, .3), (.2, 1.89, -.14), SKY, bev=.03); m.box((.32, .04, .32), (.2, 1.97, -.14), '#C5DAF0', bev=.015)


@model
def f_cattower(m):
    m.box((.8, .08, .8), (0, .04, 0), CREAM, bev=.03)
    m.cyl(.07, .78, (-.22, .08, -.2), '#E7CFA8', seg=12, bev=0); m.cyl(.07, 1.3, (.22, .08, .1), '#E7CFA8', seg=12, bev=0)
    for y in range(9): m.lathe([(.072, .14 + y * .07), (.08, .155 + y * .07), (.072, .17 + y * .07)], (-.22, 0, -.2), '#D9B88A', 12)
    for y in range(16): m.lathe([(.072, .14 + y * .07), (.08, .155 + y * .07), (.072, .17 + y * .07)], (.22, 0, .1), '#D9B88A', 12)
    m.box((.56, .07, .5), (-.14, .89, -.14), PINK, bev=.03); m.box((.52, .07, .48), (.16, 1.4, .06), SKY, bev=.03)
    m.lathe([(0, 1.44), (.2, 1.44), (.25, 1.5), (.23, 1.53), (.18, 1.47), (0, 1.47)], (.16, 0, .06), CREAM, 16)
    m.box((.34, .3, .34), (-.14, .23, .16), BUTTER, bev=.05, seg=3); m.cyl(.1, .02, (-.14, .25, .335), '#6B4732', (90, 0, 0), seg=14, bev=0)
    m.rope([(-.1, .86, .12), (-.09, .7, .13), (-.1, .58, .12)], .006, CREAM, 4); m.ball(.045, (-.1, .54, .12), '#E2574C', seg=9)
    q = Model('q', False); q.fuzzy = True; cat(q); m.merge(q, xf((-.16, .925, -.14), (0, 20, 0), .62))


# ---------------- 새 요리 ----------------
@model
def item_applepie(m):
    plate(m, .47); m.lathe([(0, -.02), (.3, -.02), (.37, .12), (.4, .14), (.37, .17), (0, .16)], (0, 0, 0), '#D9954C', 28, top='#F2BC72', sharp=60); m.lathe([(0, .165), (.33, .165)], (0, 0, 0), '#F6D08A', 26)
    for i in range(-2, 3): l = math.sqrt(.34 ** 2 - (i * .125) ** 2) * 2; m.box((l, .028, .05), (0, .185, i * .125), '#F2BC72', bev=.012); m.box((.05, .028, l), (i * .125, .198, 0), '#F2BC72', bev=.012)
    for k in range(20): a = k * .314; m.ball((.048, .034, .048), (.385 * C(a), .16, .385 * S(a)), '#E9AC60', seg=8)
    q = Model('q', False); fruit(q, 'apple', .5); m.merge(q, xf((.05, .3, -.02), (0, 0, 8)))
    q = Model('q', False); face(q, .07, .385, .95, 'joy'); m.merge(q, xf())


@model
def item_peachice(m):
    m.lathe([(0, -.42), (.2, -.42), (.21, -.38), (.06, -.34), (.06, -.26), (.32, -.1), (.4, .05), (.37, .06), (.28, -.07), (0, -.12)], (0, 0, 0), '#F9D2D8', 26, top='#FFF0F2', sharp=60)
    m.fuse([((.33, .16, .33), (0, .06, 0)), ((.25, .19, .25), (0, .2, 0)), ((.13, .13, .13), (0, .36, 0))], '#FFF6EC', .03, 900, 3, top='#FFFFFF')
    for k in range(5): a = k * .82 + 2.85; m.fuse([((.085, .05, .05), (.27 * C(a), .17, .27 * S(a)), (0, -math.degrees(a) + 90, 30))], '#FFB08E', .02, 120, 2, top='#FFD9B0')
    m.lathe([(0, .46), (.09, .45), (.17, .35), (.2, .27), (.17, .29), (0, .39)], (0, 0, 0), '#FFC2A6', 11)
    q = Model('q', False); fruit(q, 'peach', .48); m.merge(q, xf((0, .54, 0)))
    q = Model('q', False); face(q, .2, .27, .95, 'shy'); m.merge(q, xf((0, -.02, .02)))


@model
def item_tangtart(m):
    plate(m, .47); m.lathe([(0, -.02), (.3, -.02), (.36, .13), (.39, .15), (.36, .17), (.31, .12), (0, .12)], (0, 0, 0), '#E0A25C', 30, top='#F4C987', sharp=60)
    m.lathe([(0, .13), (.31, .13), (.3, .15), (0, .16)], (0, 0, 0), '#FFF3D6', 26)
    for k in range(7):
        a = k * .898; q = Model('q', False)
        q.cyl(.105, .03, (0, 0, 0), '#F59A2E', seg=14, bev=.008); q.cyl(.09, .034, (0, 0, 0), '#FFC25C', seg=14, bev=0)
        for j in range(7): q.box((.006, .037, .085), (.045 * C(j * .898), .018, .045 * S(j * .898)), '#FFE3A8', (0, -math.degrees(j * .898) + 90, 0), bev=0)
        m.merge(q, xf((.19 * C(a), .16, .19 * S(a)), (12 * S(a), 0, -12 * C(a))))
    m.ball(.07, (0, .2, 0), '#FFFFFF', seg=10); [m.leaf(.04, .09, (0, .25, 0), G['leaf'], k * 120, 60, 20, n=3) for k in range(3)]
    q = Model('q', False); face(q, .06, .375, .95, 'smile'); m.merge(q, xf())
