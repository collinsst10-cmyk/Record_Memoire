"""조안이네 농장 작물 친구들 — 모두 얼굴이 있음(사용자 「걔들이 다 귀여우면 좋겠어. 귀여움이 핵심이야」).
이름_1 = 자는 아기(눈 감음) · 이름_2 = 다 자라 눈을 뜬 모습. 얼굴은 +z 를 봄. 아이콘은 이름_2 한 명을 크게 그림(solo_이름).
"""
import math, random
from kit import Model, xf, GLOW
from models import model, G, sw, ALL

INK, BLUSH = G['ink'], '#F79AA0'
cos, sin = math.cos, math.sin


def face(m, y, z, s=1.0, mood='smile', gap=.085, blush=BLUSH, x=0, tilt=0, ink=INK, flat=False):
    """s 1 = 얼굴 너비 약 .3. mood: smile · joy(^ ^ 활짝) · sleep · shy(작은 입) · cool(한쪽 눈썹) · dozy(반쯤 감음) · wow"""
    q = Model('f'); R = z / s
    bend = lambda u: 0 if flat else (math.sqrt(max(.0004, R * R - u * u)) - R) * .85   # 둥근 볼을 따라 붙게
    yaw = lambda u: 0 if flat else math.degrees(math.asin(max(-.95, min(.95, u / R))))
    for d in (-1, 1):
        if mood in ('sleep', 'joy'):
            k = -1 if mood == 'sleep' else 1
            q.rope([(d * gap + .032 * cos(a), k * .026 * sin(a) - (.01 if k > 0 else -.012), .004 + bend(d * gap + .032 * cos(a))) for a in (0, .63, 1.26, 1.88, 2.51, 3.14)], .0085, ink, 5)
        else:
            h = .55 if mood == 'dozy' else 1.18
            q.ball((.031, .031 * h, .018), (d * gap, 0, bend(gap)), ink, (0, d * yaw(gap), 0), seg=10)
            q.ball((.011, .011, .006), (d * gap + .01, .013 * h, .016 + bend(gap)), '#FFFFFF', seg=7); q.ball((.0055, .0055, .004), (d * gap - .011, -.012 * h, .016 + bend(gap)), '#FFFFFF', seg=6)
            if mood == 'dozy': q.rope([(d * (gap + u), .021 - u * .25, .012 + bend(gap + u)) for u in (-.036, 0, .036)], .0075, ink, 5)
        q.ball((.034, .021, .008), (d * (gap + .05), -.046, bend(gap + .05) + .001), blush, (0, d * yaw(gap + .05), 0), seg=9)
    if mood in ('joy', 'wow'): q.ball((.026, .024 if mood == 'joy' else .03, .012), (0, -.044, .006), '#A8424A', seg=10); q.ball((.015, .01, .008), (0, -.056, .013), '#F58E93', seg=7)
    elif mood == 'sleep': q.ball((.011, .009, .007), (0, -.036, .006), '#A8424A', seg=7)
    else:
        w = .016 if mood == 'shy' else .024
        q.rope([(w * t, -.036 - (.014 if mood != 'shy' else .008) * (1 - t * t), .006) for t in (-1, -.5, 0, .5, 1)], .0065, ink, 5)
    if mood == 'cool': q.rope([(-gap - .03, .062, bend(gap + .03)), (-gap, .068, bend(gap)), (-gap + .034, .054, bend(gap - .034))], .008, ink, 5); q.rope([(gap - .034, .054, bend(gap - .034)), (gap, .068, bend(gap)), (gap + .03, .062, bend(gap + .03))], .008, ink, 5)
    m.merge(q, xf((x, y, z), (tilt, 0, 0), s))


def arms(m, y, x, col, up=30, l=.12, z=.03):
    for d in (-1, 1):
        a = math.radians(up); m.fuse([(.026, (d * x, y, z), (d * (x + l * cos(a)), y + l * sin(a), z + .03))], col, .014, 120, 1)


def crown(m, n, w, l, y, seed=1, lean=20, bend=45, col=None, top=None):
    r = random.Random(seed)
    for i in range(n): m.leaf(w * r.uniform(.85, 1.1), l * r.uniform(.85, 1.1), (0, y, 0), col or G['deep'], i * 360 / n + r.uniform(-12, 12), lean + r.uniform(-8, 8), bend, top=top or G['leaf2'], sway=sw(l + y + .1))


def lathe(m, p, c, t, seg=18, at=(0, 0, 0), **k):
    q = []   # 점 사이를 부드러운 곡선으로 이음
    for i in range(len(p) - 1):
        a, b, d, e = p[max(i - 1, 0)], p[i], p[i + 1], p[min(i + 2, len(p) - 1)]
        for u in (0, .5): q.append(tuple(max(0, .5 * (2 * b[j] + (d[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * d[j] - e[j]) * u * u + (3 * b[j] - a[j] - 3 * d[j] + e[j]) * u ** 3)) if j == 0 else .5 * (2 * b[j] + (d[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * d[j] - e[j]) * u * u + (3 * b[j] - a[j] - 3 * d[j] + e[j]) * u ** 3) for j in (0, 1)))
    p = q + [p[-1]]
    m.lathe(p, at, c, seg, top=t, sharp=180, **k)


# ---------- 다 자란 친구(한 명) ----------
def carrot(m, mood='joy'):
    lathe(m, [(0, -.12), (.12, -.06), (.175, .08), (.195, .24), (.17, .36), (.09, .42), (0, .43)], '#EF7D2C', '#FFA24F')
    for a, y in ((2.2, .12), (-2.4, .3), (.95, .33), (-.95, .1), (2.9, .34)): m.ball((.05, .008, .012), (.18 * sin(a), y, .18 * cos(a)), '#D9661E', (0, math.degrees(a), 0), seg=6)
    crown(m, 8, .1, .34, .4, 2, 8, 42); face(m, .235, .182, 1, mood); arms(m, .17, .17, '#F58A38', 38)


def wheat(m, mood='smile'):
    lathe(m, [(0, 0), (.19, 0), (.16, .12), (.105, .2), (.15, .3), (.21, .42), (0, .5)], '#E0B04E', '#F6D27A')
    m.lathe([(.11, .16), (.145, .2), (.11, .24)], (0, 0, 0), G['red'], 16); m.ball((.05, .03, .02), (.05, .2, .14), G['red'], (0, 0, 25), seg=7); m.ball((.05, .03, .02), (-.05, .2, .14), G['red'], (0, 0, -25), seg=7)
    face(m, .36, .185, .95, mood, .075)
    for i in range(13):
        a = i * 2.399; d = .17 * math.sqrt(i / 12); q = Model('q'); q.cyl(.01, .16, (0, 0, 0), '#D9A941', seg=5, bev=0)
        for k in range(4):
            for s in (-1, 1): q.ball((.021, .032, .021), (s * .02, .15 + k * .042, 0), '#EDBB4F', (0, 0, -s * 24), seg=5, top='#FFE08F', sway=lambda y: .9)
        q.ball((.016, .03, .016), (0, .33, 0), '#FFE08F', seg=5, sway=lambda y: 1); m.merge(q, xf((d * cos(a), .4, d * sin(a)), (sin(a) * d * 140, 0, -cos(a) * d * 140)))


def radish(m, mood='cool'):
    lathe(m, [(0, -.06), (.13, -.03), (.205, .1), (.21, .24), (.165, .37), (.08, .42), (0, .43)], '#FFFFFF', '#F1F6DF'); m.fuse([((.12, .05, .12), (0, .39, 0))], '#A9CF78', .03, 160, 2)
    crown(m, 7, .15, .34, .4, 4, 12, 50); face(m, .23, .208, 1.05, mood)
    for d in (-1, 1): m.fuse([(.034, (d * .19, .2, .02), (d * .3, .21, .04)), (.044, (d * .3, .21, .04), (d * .3, .24, .04)), (.03, (d * .3, .24, .04), (d * .27, .33, .05))], '#FBFBF4', .016, 260, 2)


TUL = [('#F07C8C', '#FFC2C6'), ('#FFC94D', '#FFEBA8'), ('#C58BD6', '#EBCBF3')]


def tulip(m, mood='smile', c=0):
    m.cyl(.024, .26, (0, 0, 0), G['stem'], seg=8, bev=0)
    for t in (70, 290, 180): m.leaf(.13, .32, (0, 0, 0), G['deep'], t, 14, 40, top=G['leaf2'], sway=sw(.5))
    q = Model('q'); lathe(q, [(0, 0), (.13, .03), (.19, .13), (.185, .24), (.13, .33), (0, .35)], *TUL[c % 3])
    for k in range(6): a = k * 1.047 + .52; q.fuse([((.085, .13, .035), (.135 * sin(a), .24, .135 * cos(a)), (-8 * cos(a), math.degrees(a), 0))], TUL[c % 3][0], .022, 200, 2, top=TUL[c % 3][1])
    face(q, .15, .19, .95, mood, .08); m.merge(q, xf((0, .22, 0)))


def strawberry(m, mood='shy'):
    lathe(m, [(0, -.02), (.08, .0), (.17, .13), (.215, .27), (.18, .37), (.08, .41), (0, .41)], '#D9343E', '#FF6B73', 20)
    for y, n, rr in ((.33, 11, .207), (.25, 10, .213), (.17, 9, .188), (.09, 7, .14)):
        for k in range(n):
            a = k * 6.283 / n + y * 31
            if cos(a) > .8 and .18 < y < .32: continue
            m.ball((.008, .014, .008), (rr * sin(a), y, rr * cos(a)), '#FFE09A', seg=5)
    for k in range(7): m.leaf(.1, .2, (0, .4, 0), G['deep'], k * 51.4, 74, 34, top=G['leaf2'], n=4)
    m.cyl(.018, .09, (0, .4, 0), G['stem'], (0, 0, 14), seg=6, bev=0); face(m, .245, .208, .95, mood, .078, '#FF9EA6', ink='#4A1F2B')
    for d in (-1, 1): m.fuse([(.026, (d * .17, .17, .1), (d * .1, .165, .205))], '#EE5560', .014, 120, 1)


def potato(m, mood='sleep'):
    m.fuse([((.2, .2, .17), (0, .17, 0)), ((.16, .15, .15), (.05, .28, 0)), ((.12, .1, .11), (-.1, .08, .02))], '#C99A62', .028, 700, 4, top='#E8C48C')
    for x, y, z in ((.13, .33, .1), (-.15, .22, .1), (.17, .12, .08), (-.05, .37, .08)): m.ball((.018, .011, .008), (x, y, z + .02), '#A87845', seg=6)
    for t in (30, 200): m.leaf(.09, .14, (.03, .41, 0), G['deep'], t, 40, 40, top=G['leaf2'], n=4)
    face(m, .22, .185, 1.1, mood); arms(m, .13, .17, '#D9AC72', -30, .08)


def tomato(m, mood='joy'):
    m.fuse([((.215, .175, .205), (0, .17, 0)), ((.13, .15, .19), (-.1, .17, 0)), ((.13, .15, .19), (.1, .17, 0))], '#DC3E33', .028, 700, 4, top='#FF7C60')
    for k in range(6): m.leaf(.075, .19, (0, .335, 0), G['deep'], k * 60, 72, 42, top=G['leaf2'], n=4)
    m.cyl(.02, .09, (0, .33, 0), G['stem'], (0, 0, -16), seg=6, bev=0); face(m, .175, .2, 1.05, mood, ink='#4A1F2B', blush='#FFA08E'); arms(m, .12, .2, '#EE5A48', 25, .1)


def pea(m, mood=None):
    q = Model('q'); r = .125
    for i, mo in enumerate(('smile', 'joy', 'wow')): q.ball(r, (0, i * .2, .03), '#8CCB58', seg=14, top='#BFE88C'); face(q, i * .2 + .01, r + .028, .62, mo, .085)
    for d in (-1, 1): q.fuse([((.05, .37, .13), (d * .125, .2, -.02), (0, d * -24, 0))], '#5E9F4A', .026, 420, 3, top='#86C262')
    q.fuse([((.12, .36, .05), (0, .2, -.09))], '#5E9F4A', .03, 300, 2, top='#86C262'); q.ball((.05, .035, .05), (0, .57, -.03), G['deep'], seg=8); q.rope([(0, .57, -.03), (.03, .66, -.02), (.1, .68, 0), (.11, .62, .02), (.07, .62, .03)], .012, G['leaf'], 6)
    m.merge(q, xf((0, .13, 0), (-4, 0, 7), .92))


def corn(m, mood='wow'):
    lathe(m, [(0, 0), (.14, .02), (.17, .16), (.16, .36), (.115, .5), (.05, .57), (0, .58)], '#F5BC32', '#FFE684')
    for r in range(11):
        y = .1 + r * .042; rr = .172 if y < .3 else .172 - (y - .3) ** 1.6 * .55
        for k in range(16):
            a = (k + .5 * (r % 2)) * .3927
            if cos(a) > .72 and .2 < y < .42: continue
            if y < .3 and abs(sin(a)) > .75: continue
            m.ball((.027, .022, .02), (rr * sin(a), y, rr * cos(a)), '#FBCB45', (0, math.degrees(a), 0), seg=5, top='#FFE684')
    for t, h, y in ((78, .2, .16), (282, .2, .16), (180, .27, .22), (30, .09, .04), (330, .09, .04)): a = math.radians(t); m.fuse([((.1, h, .035), (.165 * sin(a), y, .165 * cos(a)), (9 * cos(a), t, -9 * sin(a)))], '#7DB558', .02, 260, 2, top='#C2E292'); m.leaf(.1, .12, (.2 * sin(a), y + h * .72, .2 * cos(a)), '#A9D47C', t, 20, 80, top='#D3EBA2', n=3) if h > .1 else None
    for k in range(9): m.leaf(.022, .15, (0, .55, 0), '#E8A95A', k * 40, 16, 60, n=3, top='#F6D08C', sway=lambda y: .9)
    face(m, .32, .165, 1, mood, .075)


def eggplant(m, mood='cool'):
    m.fuse([((.19, .2, .185), (0, .17, 0)), ((.14, .17, .14), (.0, .33, 0)), (.09, (.02, .45, 0))], '#5C3E8C', .028, 700, 5, top='#8B66C4')
    for k in range(6): m.leaf(.1, .19, (.02, .5, 0), G['deep'], k * 60, 66, 60, top=G['leaf2'], n=4)
    m.rope([(.02, .49, 0), (.03, .57, 0), (.09, .62, .0)], .024, G['stem'], 7); face(m, .235, .185, 1.05, 'smile' if mood == 'cool' else mood, blush='#D98BC4', ink='#231735')
    q = Model('q'); q.lathe([(0, .02), (.05, .015), (.052, 0), (0, -.01)], (0, 0, 0), '#FFE48C', 12, kind=GLOW); m.merge(q, xf((.115, .36, .115), (68, 0, -38), .75)); arms(m, .14, .17, '#7450AA', 20, .09)


def blueberry(m, mood=None):
    for i, (x, y, z, r, mo, tl) in enumerate(((-.13, .14, .05, .155, 'smile', 6), (.14, .13, .07, .145, 'joy', -6), (0, .34, 0, .15, 'wow', 0))):
        q = Model('q'); q.ball(r, (0, 0, 0), '#3F5BA9', seg=16, top='#87A3E6')
        for k in range(6): a = k * 1.047; q.leaf(.06, .075, (.035 * sin(a), r - .015, .035 * cos(a)), '#2F468C', k * 60, 36, 30, n=3, top='#6E8AD0')
        face(q, .0, r - .008, .78, mo, .078, '#C99AE0', ink='#1D2545'); m.merge(q, xf((x, y, z), (0, 0, tl)))
    for t in (110, 250, 180): m.leaf(.12, .22, (0, .24, -.08), G['deep'], t, 50, 40, top=G['leaf2'])


def cabbage(m, mood='sleep'):
    m.fuse([((.18, .175, .175), (0, .2, 0))], '#DDF0AE', .028, 420, 3, top='#F4FADB')
    def wrap(a, tilt, w, h, d, y, c, t): a = math.radians(a); m.fuse([((w, h, .03), (d * sin(a), y, d * cos(a)), (tilt * cos(a), math.degrees(a), -tilt * sin(a)))], c, .02, 300, 2, top=t)
    for a in (75, 285, 180): wrap(a, -4, .15, .17, .185, .2, '#A5D27A', '#DDF0B0')
    for a in (40, 320, 125, 235): wrap(a, 18, .16, .12, .235, .11, '#83BE63', '#C6E699')
    wrap(0, 24, .15, .07, .235, .06, '#83BE63', '#C6E699')
    m.fuse([((.13, .03, .13), (.02, .375, -.02), (8, 0, -10))], '#B5DB86', .02, 300, 2, top='#E8F5C6'); m.leaf(.09, .1, (.02, .39, -.02), '#8FC46A', 60, 30, 60, top='#D3EBA2', n=4)
    face(m, .25, .178, .95, mood)


def lavender(m, mood='joy'):
    m.cyl(.026, .2, (0, 0, 0), '#8DB07C', seg=8, bev=0); crown(m, 6, .055, .24, 0, 3, 28, 30, '#6E9468', '#A8C79A')
    r = random.Random(4); m.fuse([((.115, .1, .11), (0, .3, 0)), ((.12, .1, .115), (0, .4, 0)), ((.09, .1, .09), (0, .52, 0)), (.05, (0, .63, 0))], '#8E74C9', .026, 500, 2, top='#C9B2F2')
    for i in range(44):
        y = .24 + i * .0098; a = i * 2.399; rr = .125 - max(0, y - .42) * .33
        if cos(a) > .6 and .28 < y < .48: continue
        m.ball((.038, .032, .038), (rr * sin(a), y, rr * cos(a)), '#8468C4', seg=6, top='#CDB6F5', sway=lambda y: .5)
    face(m, .375, .118, .85, mood, .068, '#F2A6D0')


def watermelon(m, mood='smile'):
    m.ball((.235, .215, .225), (0, .2, 0), '#4E9E4A', seg=22, top='#8FD070')
    for k in range(8):
        a = k * .785 + .39; m.rope([((.238 * cos(t)) * sin(a + .06 * sin(t * 6)), .2 + .218 * sin(t), .228 * cos(t) * cos(a + .06 * sin(t * 6))) for t in [-1.2 + .3 * j for j in range(9)]], .017, '#2F6E38', 5)
    m.rope([(0, .4, 0), (.01, .47, 0), (.06, .5, .01), (.09, .46, .03), (.06, .44, .04)], .016, G['stem'], 6); m.leaf(.15, .18, (0, .42, 0), G['deep'], 230, 60, 40, top=G['leaf2']); m.ball((.15, .1, .03), (0, .185, .208), '#8CCB6C', seg=14); face(m, .205, .238, 1.1, mood); arms(m, .13, .22, '#5FAF56', 20, .08)


def mushroom(m, mood='smile'):
    m.fuse([((.12, .17, .115), (0, .14, 0)), ((.14, .07, .13), (0, .05, 0))], '#FFF0DA', .026, 420, 3, top='#FFF9EC')
    lathe(m, [(0, .24), (.2, .23), (.265, .27), (.25, .36), (.16, .47), (0, .51)], '#E8605A', '#FF9A84', 22)
    for a, y, r in ((.0, .42, .05), (1.1, .35, .045), (-1.0, .36, .04), (2.4, .4, .05), (-2.3, .38, .045), (.45, .315, .026), (-.5, .31, .024)):
        d = .27 if y < .33 else .262 - (y - .3) * .75; m.ball((r, r * .85, r * .6), (d * sin(a), y, d * cos(a)), '#FFF3C4', seg=9, kind=GLOW)
    face(m, .155, .118, .85, mood, .062); arms(m, .1, .11, '#FFF3E0', 25, .07)


def sunflower(m, mood='joy'):
    m.cyl(.028, .32, (0, 0, 0), G['stem'], seg=8, bev=0, sway=sw(.9))
    for t in (75, 285): m.leaf(.17, .27, (0, .05, 0), G['deep'], t, 48, 44, top=G['leaf2'], sway=sw(.6))
    q = Model('q', False)
    for ring, n, l in ((0, 15, .17), (1, 15, .15)): [q.leaf(.095, l, (0, .01 * ring, 0), ['#F7A928', '#FFC233'][ring], k * 24 + ring * 12, 84, 6, top='#FFE06A', n=3) for k in range(n)] if 0 else [q.merge(_petal(l, ['#F7A928', '#FFC83A'][ring]), xf((.13 * sin(k * .4189 + ring * .21), .13 * cos(k * .4189 + ring * .21), .012 * ring), (0, 0, -math.degrees(k * .4189 + ring * .21)))) for k in range(n)]
    q.ball((.165, .165, .05), (0, 0, .012), '#8A5530', seg=20, top='#B97B45'); face(q, .01, .058, 1.05, mood, .07, '#F58B7E', ink='#2B1A14', flat=True); m.merge(q, xf((0, .5, .03), (-12, 0, 0)))


def _petal(l, c): p = Model('p', False); p.fuse([((.036, l * .55, .014), (0, l * .45, 0))], c, .014, 60, 1, top='#FFE377'); return p


def pumpkin(m, mood='joy'):
    for k in range(9): a = k * .698; m.ball((.105, .165, .15), (.13 * sin(a), .16, .115 * cos(a)), '#E8792B' if k % 2 else '#EF8735', (0, math.degrees(a), 0), seg=12, top='#FFB05C')
    m.rope([(0, .29, 0), (.0, .37, 0), (.05, .43, .0)], .034, '#7E9A4E', 8); m.leaf(.17, .2, (0, .31, 0), G['deep'], 110, 60, 40, top=G['leaf2']); m.rope([(0, .32, 0), (-.08, .38, .03), (-.14, .34, .06), (-.12, .3, .08), (-.17, .29, .09)], .01, G['leaf'], 5)
    m.ball((.15, .1, .03), (0, .17, .24), '#F6943F', seg=14); face(m, .185, .27, 1.05, mood, .088, '#FF8E7A', ink='#4A2418', flat=True)


def star(m, mood='joy'):
    m.cyl(.022, .3, (0, 0, 0), '#7FB9A8', seg=8, bev=0, sway=sw(.8))
    for t in (70, 290): m.leaf(.12, .24, (0, .02, 0), '#4F9C92', t, 36, 46, top='#A9E0CE', sway=sw(.6))
    q = Model('q', False); q.fuse([((.12, .12, .075), (0, 0, 0))] + [(.052 if j else .078, (.13 * sin(k * 1.2566) * (1 + .55 * j), .13 * cos(k * 1.2566) * (1 + .55 * j), 0)) for k in range(5) for j in (0, 1)], '#FFCF4A', .022, 800, 4, top='#FFF0A0', kind=GLOW)
    face(q, .005, .076, .95, mood, .066, '#FF9F9A', ink='#4A3420', flat=True); m.merge(q, xf((0, .46, .02), (-8, 0, 8)))
    for x, y, r in ((-.24, .62, .022), (.25, .33, .018), (.22, .66, .014)): m.ball(r, (x, y, .02), '#FFF3B0', seg=6, kind=GLOW)


def heartberry(m, mood='joy'):
    m.rope([(-.13, .3, 0), (-.1, .5, -.02), (0, .62, -.03)], .015, G['stem'], 6); m.rope([(.13, .3, 0), (.1, .5, -.02), (0, .62, -.03)], .015, G['stem'], 6)
    for t in (100, 260): m.leaf(.15, .23, (0, .6, -.03), G['deep'], t, 66, 34, top=G['leaf2'])
    for d, c, t, mo in ((-1, '#E8577A', '#FF9DB2', 'joy'), (1, '#F27A93', '#FFC0CC', 'smile')):
        q = Model('q'); q.fuse([(.085, (-.065, .29, 0)), (.085, (.065, .29, 0)), ((.13, .1, .085), (0, .21, 0)), (.075, (0, .13, 0)), (.045, (0, .06, 0))], c, .022, 600, 4, top=t); face(q, .23, .085, .82, mo, .066, '#FFB3BF', ink='#4A1F2B', flat=True); m.merge(q, xf((d * .135, .0, .02 * d), (0, 0, d * 9)))


# ---------- 새 작물로 만드는 음식 ----------
@model
def item_muffin(m):
    m.soft = .6; m.lathe([(0, -.3), (.2, -.3), (.27, -.02), (0, 0)], (0, 0, 0), '#A8C6E7', 24, top='#D6E5F5')
    for k in range(16): a = k * .3927; m.rope([(.205 * cos(a), -.3, .205 * sin(a)), (.278 * cos(a), -.02, .278 * sin(a))], .014, '#7FA8D6', 5)
    m.fuse([((.33, .17, .33), (0, .06, 0)), ((.22, .16, .22), (0, .15, 0))], '#D99A4E', .03, 700, 3, top='#F6CE86')
    for x, y, z in ((.05, .29, .1), (-.16, .2, .2), (.2, .18, .18), (-.04, .13, .31), (-.24, .13, .05), (.12, .27, -.1)): m.ball(.055, (x, y, z), '#3F5BA9', seg=11, top='#87A3E6')


@model
def item_stew(m):
    from models import bowl
    def tops(m):
        for x, z, r in ((-.13, .1, -14), (.15, -.04, 10)): q = Model('q', False); mushroom(q); m.merge(q, xf((x, .0, z), (0, 0, r), .52))
        for x, z in ((.08, .2), (-.16, -.14), (.0, -.2), (-.02, .06)): m.fuse([((.06, .045, .05), (x, .075, z))], '#E8C48C', .016, 120, 1, top='#F6DDAE')
    bowl(m, '#C98F5E', tops)


@model
def item_punch(m):
    from models import bowl
    def tops(m):
        for k in range(9): a = k * 2.4; d = .27 * math.sqrt(k / 9); m.ball(.075, (d * cos(a), .1 + .03 * (k % 2), d * sin(a)), '#F0606A', seg=12, top='#FF949A')
        for x, z in ((.17, .17), (-.2, .08)): m.box((.09, .09, .09), (x, .12, z), '#E6F6FF', (20, 30, 10), bev=.02)
        q = Model('q', False); strawberry(q); m.merge(q, xf((.02, .1, .02), (0, 0, 8), .55))
    bowl(m, '#FF9FA6', tops)


@model
def item_starcandy(m):
    m.soft = .5; m.lathe([(0, -.32), (.2, -.32), (.29, -.2), (.29, .02), (.2, .14), (.2, .18), (0, .18)], (0, 0, 0), '#D9ECFA', 26, top='#F2FAFF'); m.cyl(.215, .07, (0, .17, 0), G['butter'], seg=22); m.ball((.09, .05, .03), (0, .2, .21), '#F4A9B8', seg=9)
    for i, c in enumerate(('#FFD45A', '#F7A3B4', '#A8C6E7', '#BFE68E', '#D2C0F5', '#FFD45A', '#F7A3B4', '#A8C6E7')):
        x, y = ((i * 37) % 40 - 20) / 100, -.24 + .055 * i; q = Model('q', False); q.fuse([((.035, .035, .03), (0, 0, 0))] + [(.02, (.045 * sin(k * 1.2566), .045 * cos(k * 1.2566), 0)) for k in range(5)], c, .011, 200, 2, top='#FFFFFF'); m.merge(q, xf((x, y, .27 - abs(x) * .4), (0, x * 160, i * 25), 1.25))
    q = Model('q', False); q.fuse([((.09, .09, .06), (0, 0, 0))] + [(.05, (.12 * sin(k * 1.2566), .12 * cos(k * 1.2566), 0)) for k in range(5)], '#FFCF4A', .018, 500, 3, top='#FFF0A0'); face(q, .0, .06, .75, 'joy', .062, flat=True); m.merge(q, xf((.0, .36, .02), (0, 0, -8)))


FRIENDS = dict(carrot=carrot, wheat=wheat, radish=radish, tulip=tulip, strawberry=strawberry, potato=potato, tomato=tomato, pea=pea, corn=corn, eggplant=eggplant, blueberry=blueberry, cabbage=cabbage, lavender=lavender, watermelon=watermelon, mushroom=mushroom, sunflower=sunflower, pumpkin=pumpkin, star=star, heartberry=heartberry)
# 아기 때 몸 색: 어떤 친구가 될지 살짝 보임
BABY = dict(carrot='#FFB27A', wheat='#F3DA96', radish='#FFFFFF', tulip='#FFC2C6', strawberry='#FF9FA4', potato='#E5C595', tomato='#FFA08C', pea='#BFE68E', corn='#FFE28A', eggplant='#B79BE0', blueberry='#A5B9EE', cabbage='#D8EDB0', lavender='#D2C0F5', watermelon='#A8DB8C', mushroom='#FFB8A6', sunflower='#FFD66B', pumpkin='#FFBC7C', star='#FFF0A6', heartberry='#FFB3C2')
SPOTS = [(0, .15, 1, 0), (-.31, -.17, .7, 12), (.31, -.19, .66, -14)]


def baby(m, c, k):
    m.soft = .4; lathe(m, [(0, -.03), (.1, .0), (.13, .07), (.1, .15), (0, .185)], c, c, 14); face(m, .085, .118, .72, 'sleep', .075)
    for t in (80, 280): m.leaf(.1, .15, (0, .17, 0), G['deep'], t, 36, 42, top=G['leaf2'], sway=sw(.4))


def _make(name, fn):
    def one(m):
        for i, (x, z, s, r) in enumerate(SPOTS):
            p = Model('p'); baby(p, BABY[name], i); m.merge(p, xf((x, 0, z), (0, r, 0), s * 1.25))
    def two(m):
        for i, (x, z, s, r) in enumerate(SPOTS):
            p = Model('p'); fn(p, c=i) if name == 'tulip' else fn(p); m.merge(p, xf((x, 0, z), (0, r, 0), s * 1.12))
    def solo(m): fn(m)
    ALL[name + '_1'], ALL[name + '_2'], ALL['solo_' + name] = one, two, solo


for _n, _f in FRIENDS.items(): _make(_n, _f)


@model
def sprout(m):
    m.soft = .4
    for x, z, s, r in SPOTS:
        p = Model('p'); p.ball((.075, .06, .07), (0, .025, 0), '#CFE8A0', seg=12, top='#E6F4C4'); face(p, .04, .062, .5, 'sleep', .07)
        for t in (80, 280): p.leaf(.12, .16, (0, .075, 0), G['stem'], t, 40, 40, top=G['leaf2'], sway=sw(.3))
        m.merge(p, xf((x, 0, z), (0, r, 0), s * 1.3))
