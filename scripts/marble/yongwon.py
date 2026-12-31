"""CREW MARBLE 용원 맵의 임시 미니어처(최종 그림이 오면 같은 이름의 파일을 바꿈): python scripts/marble/yongwon.py 나올폴더 [이름…]
규격은 최종 도시 그림과 같음(assets.js CITY_ANCHOR): 640, 2:1 기울기, 받침 윗면 너비 434 · 가운데 (320, 448). 굽고 나서 assets/marble/{cities|attractions|specials}/{이름}/mini.webp 로"""
import sys, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kit; kit.ELEV = 30
import models as Q
from kit import Model, mat
from PIL import Image
B, Z = .45, .05  # 받침 반너비 · 윗면 높이
sand, asphalt, conc = lambda: mat('#e8d3a0', var=.08, bump=.3), lambda: mat('#6d7480', var=.05), lambda: mat('#cfd2d0', var=.05)
sea = lambda c='#3fa9d0': Q.water(c)
red, blue, yellow, orange, green = (lambda c=c: mat(c, var=.04, rough=.4) for c in ('#d9483b', '#2f6fc4', '#f2b92e', '#ef7f2d', '#2f9a62'))
rockm = lambda c='#a39a8b': mat(c, var=.14, bump=.7)
pink = '#f7b3c8'


def base(top, split=None, other=None, at=0):
    """받침. split 'x' | 'y' 면 at 을 경계로 앞쪽(+x · -y)을 other 로"""
    m = Model(); m.box((B * 2, B * 2, .12), (0, 0, Z - .13), mat('#efe3c6', var=.03), base=True, bev=.02)
    if not split: m.box((B * 2, B * 2, .03), (0, 0, Z - .03), top, base=True, bev=.004); return m
    a, b = at + B, B - at  # 뒤쪽 · 앞쪽 길이
    if split == 'x': m.box((a, B * 2, .03), (-B + a / 2, 0, Z - .03), top, base=True, bev=.004); m.box((b, B * 2, .024), (B - b / 2, 0, Z - .028), other, base=True, bev=.004)
    else: m.box((B * 2, a, .03), (0, B - a / 2, Z - .03), top, base=True, bev=.004); m.box((B * 2, b, .024), (0, -B + b / 2, Z - .028), other, base=True, bev=.004)
    return m
def boat(m, x, y, s=1, rot=0, hull=None, cab=True):
    m.push((x, y, Z), (0, 0, rot), s); m.prism([(-.15, -.05), (.08, -.05), (.17, 0), (.08, .05), (-.15, .05)], .06, (0, 0, -.01), hull or Q.white(), bev=.008); m.box((.2, .075, .012), (-.03, 0, .045), Q.wood(), base=True, bev=.003)
    if cab: m.box((.07, .06, .07), (-.06, 0, .05), Q.white(), base=True, bev=.008); m.box((.085, .07, .012), (-.06, 0, .12), blue(), base=True, bev=.004); m.cyl(.005, .16, (.02, 0, .05), Q.dark(), bev=0)
    m.pop()
def house(m, x, y, w=.2, d=.16, h=.12, roof=None, rot=0, wall=None):
    m.push((x, y, Z), (0, 0, rot)); m.box((w, d, h), (0, 0, 0), wall or Q.cream(), base=True, bev=.008); Q.hip(m, w, d, .09, (0, 0, h), roof or Q.tile(), .03, .02); m.box((.035, .008, .06), (0, -d / 2 - .002, .03), Q.wood('#7a4a2b'), bev=.002); m.pop()
def lighthouse(m, x, y, s=1, c=None): m.push((x, y, Z), s=s); m.cyl(.06, .05, (0, 0, 0), conc()); m.cyl(.042, .26, (0, 0, .05), c or red(), top=.03); m.cyl(.042, .015, (0, 0, .31), Q.white()); m.cyl(.024, .05, (0, 0, .325), Q.glass('#ffe9a0')); m.cyl(.034, .04, (0, 0, .375), c or red(), top=.004); m.pop()
def hill(m, x, y, r, h, mt=None, seed=0):
    import bmesh; from mathutils import noise, Vector
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=4, radius=1); o = Vector((seed * 7.3, seed * 3.1, seed * 1.7))
    for v in bm.verts: k = 1 + .18 * noise.noise(v.co * 1.6 + o); v.co = Vector((max(.005 - B, min(B - .005, x + v.co.x * k * r)), max(.005 - B, min(B - .005, y + v.co.y * k * r)), Z + max(-.02, v.co.z * k * h)))  # 받침 밖 · 아래로 나가지 않게
    m.add(bm, mt or Q.leaf('#6fae58'), ang=180)
def cherry(m, x, y, s=1): Q.tree(m, x, y, s, pink, Z)
def stele(m, x, y, h=.34, mt=None, w=.16): m.box((w + .14, .16, .05), (x, y, Z), Q.stone(), base=True); m.box((w, .055, h), (x, y, Z + .05), mt or mat('#59606b', var=.05, rough=.3), base=True, bev=.012); m.box((w * .6, .006, h * .6), (x, y - .031, Z + .05 + h * .5), Q.gold(), bev=.001)
def wall(m, x0, x1, y, h=.16, t=.09, along='x', merlon=True):
    s = rockm('#b9ae98'); n = max(2, round((x1 - x0) / .09)); c = (x0 + x1) / 2
    m.box((x1 - x0, t, h) if along == 'x' else (t, x1 - x0, h), (c, y, Z) if along == 'x' else (y, c, Z), s, base=True, taper=.96, bev=.012)
    if merlon:
        for i in range(n): p = x0 + (i + .5) * (x1 - x0) / n; m.box((.05, .05, .045), (p, y, Z + h) if along == 'x' else (y, p, Z + h), s, base=True, bev=.008)
def pavilion(m, x, y, s=1, roof=None):
    m.push((x, y, Z), s=s); m.box((.3, .26, .06), (0, 0, 0), Q.stone(), base=True)
    for a in (-.11, .11):
        for b in (-.09, .09): m.cyl(.014, .2, (a, b, .06), red(), bev=0, seg=10)
    m.box((.27, .23, .03), (0, 0, .25), green(), base=True); Q.hip(m, .27, .23, .15, (0, 0, .28), roof or Q.dark('#4c5a66'), .07, .06); m.pop()
def crane(m, x, y, s=1, c=None, rot=0):
    """안벽 크레인: 바다(+x)로 팔을 뻗음"""
    c = c or blue(); m.push((x, y, Z), (0, 0, rot), s)
    for a in (-.1, .1):
        for b in (-.09, .09): m.box((.026, .026, .5), (a, b, 0), c, base=True, bev=.004)
        m.box((.026, .2, .026), (a, 0, .26), c, bev=.004); m.box((.026, .2, .03), (a, 0, .5), c, bev=.004)
    m.box((.75, .045, .04), (.12, 0, .52), c, bev=.006); m.box((.1, .1, .07), (-.14, 0, .54), Q.white(), base=True); m.box((.02, .02, .26), (.1, 0, .54), c, base=True, bev=.003)
    m.tube([(.1, 0, .8), (.46, 0, .54)], .006, c); m.tube([(.1, 0, .8), (-.2, 0, .54)], .006, c); m.box((.06, .05, .03), (.3, 0, .48), yellow()); m.tube([(.3, 0, .47), (.3, 0, .3)], .004, Q.dark()); m.box((.05, .12, .045), (.3, 0, .28), red(), bev=.004); m.pop()
def stack(m, x, y, nx, ny, nz, seed=0, l=.13, w=.055, h=.05):
    import random; r = random.Random(seed); C = [red, blue, yellow, orange, green, Q.white]
    for i in range(nx):
        for j in range(ny):
            for k in range(r.randint(max(1, nz - 1), nz)): m.box((w, l, h), (x + i * (w + .008), y + j * (l + .012), Z + k * (h + .002)), r.choice(C)(), base=True, bev=.004)
def ship(m, x, y, s=1, rot=90, c=None):
    m.push((x, y, Z - .02), (0, 0, rot), s); m.prism([(-.4, -.1), (.28, -.1), (.42, 0), (.28, .1), (-.4, .1)], .12, (0, 0, 0), c or mat('#2b4a7d', var=.03), bev=.01); m.prism([(-.4, -.1), (.28, -.1), (.42, 0), (.28, .1), (-.4, .1)], .025, (0, 0, -.004), red(), bev=.004)
    import random; r = random.Random(3)
    for i in range(8):
        for j in range(3):
            for k in range(r.randint(1, 3)): m.box((.062, .055, .048), (-.22 + i * .067, (j - 1) * .06, .12 + k * .05), r.choice([red, blue, yellow, orange, green, Q.white])(), base=True, bev=.003)
    m.box((.07, .16, .22), (-.32, 0, .12), Q.white(), base=True); m.box((.04, .2, .03), (-.31, 0, .32), Q.white(), base=True); m.pop()
def tower(m, x, y, h, w=.045, c=None):  # 다리 주탑(H 모양)
    c = c or Q.white()
    for b in (-.09, .09): m.box((w, w, h), (x, y + b, Z - .02), c, base=True, taper=.8, bev=.006)
    for k in (.45, .92): m.box((w * .8, .18, .03), (x, y, Z + h * k), c, bev=.005)
def cable_bridge(m, y, tw, z=.2, fan=5, c=None, deck=None):
    m.box((B * 2, .15, .03), (0, y, Z + z), deck or asphalt(), base=True, bev=.004); m.box((B * 2, .006, .005), (0, y, Z + z + .03), Q.white(), base=True, bev=0)
    for b in (-.075, .075): m.box((B * 2, .012, .03), (0, y + b, Z + z + .025), Q.white(), base=True, bev=.002)
    for x, h in tw:
        tower(m, x, y, h, c=c)
        for b in (-.08, .08):
            for i in range(1, fan + 1):
                for s in (-1, 1):
                    e = x + s * i * .055
                    if abs(e) < B: m.tube([(x, y + b, Z + h * .93), (e, y + b, Z + z + .03)], .0035, Q.white())


# ---------- 1면 용원 마을 ----------
def yongwon_port():
    m = base(conc(), 'x', sea(), -.02); m.box((.05, B * 2, .05), (-.03, 0, Z - .01), Q.stone(), base=True)
    for i, c in enumerate((Q.tile(), Q.tile('#3f7fc0'), Q.tile('#4aa37a'))): house(m, -.27, .28 - i * .27, .2, .19, .15, c, 90)
    boat(m, .12, .25, 1, 0); boat(m, .16, -.02, 1.1, 0, blue()); boat(m, .13, -.3, 1, 0, red()); lighthouse(m, .37, .36, 1); return m
def yongwon_bridge():
    m = base(sea()); 
    for x in (-.42, .42): m.box((.1, B * 2, .05), (x * .95, 0, Z - .03), Q.grass(), base=True)
    f = lambda t: .1 + .17 * math.sin(math.pi * t); m.sheet(lambda s, t: (-B + s * B * 2, -.09 + t * .18, Z + f(s)), 20, 2, .03, asphalt())
    for y in (-.09, .09): m.tube([(-B + i / 20 * B * 2, y, Z + f(i / 20) + .05) for i in range(21)], .01, red()); m.tube([(-B * .8 + i / 20 * B * 1.6, y, Z + .02 + .5 * math.sin(math.pi * i / 20)) for i in range(21)], .02, red())
    for y in (-.09, .09):
        for i in range(3, 18): x = -B * .8 + i / 20 * B * 1.6; m.tube([(x, y, Z + .02 + .5 * math.sin(math.pi * i / 20)), (x, y, Z + f((x + B) / (B * 2)))], .005, Q.white())
    boat(m, .05, -.33, .9, 20); return m
def jinhae_cc():
    m = base(mat('#7cc25a', var=.06)); hill(m, -.25, .28, .24, .16, seed=2); m.cyl(.17, .012, (.1, -.12, Z), mat('#a6de72', var=.03), seg=40); m.cyl(.09, .012, (-.22, -.22, Z), sand(), seg=30); m.cyl(.1, .012, (.3, .24, Z), sea(), seg=30)
    m.cyl(.007, .42, (.12, -.12, Z), Q.white(), bev=0); m.prism([(0, 0), (.15, -.045), (0, -.09)], .008, (.12, -.112, Z + .41), red(), rot=(90, 0, 0), bev=0); m.ball(.02, (.02, -.2, Z + .03), Q.white()); house(m, .02, .28, .26, .15, .1, Q.tile('#8a5a3a'))
    for x, y in ((-.36, -.02), (-.38, -.36), (.37, -.35), (.38, .03), (.2, .39)): Q.pine(m, x, y, 1.1, Z)
    return m
def yuju():
    m = base(Q.grass()); m.box((.2, .5, .006), (.0, -.2, Z), sand(), base=True, bev=0); pavilion(m, 0, .1, 1.35); m.box((.1, .04, .22), (0, .1, Z + .08), mat('#59606b', rough=.3), base=True, bev=.01)
    for x, y in ((-.36, .34), (.36, .34), (-.37, -.1), (.37, -.1)): Q.pine(m, x, y, 1.3, Z)
    for x in (-.16, .16): m.cyl(.02, .12, (x, -.33, Z), Q.stone(), top=.014)
    return m
def songjeong_park():
    m = base(Q.grass()); m.cyl(.22, .008, (0, 0, Z), sand(), seg=40); m.cyl(.12, .05, (0, 0, Z), Q.stone(), seg=40); m.cyl(.1, .01, (0, 0, Z + .045), sea(), seg=40); m.cyl(.018, .16, (0, 0, Z + .05), Q.white(), top=.01)
    for i in range(8): a = i * .785; m.tube([(0, 0, Z + .22), (.05 * math.cos(a), .05 * math.sin(a), Z + .25), (.085 * math.cos(a), .085 * math.sin(a), Z + .06)], .008, sea('#9adcf0'))
    for x, y, s in ((-.34, .34, 1.5), (0, .37, 1.3), (.34, .34, 1.5), (-.37, 0, 1.3), (.37, .02, 1.2), (-.34, -.34, 1.3), (.33, -.33, 1.1)): Q.tree(m, x, y, s, '#6fa850', Z)
    for x in (-.12, .12): m.box((.13, .045, .035), (x, -.33, Z), Q.wood(), base=True)
    return m
def mugunghwa_park():
    m = base(Q.grass()); m.box((.14, .9, .008), (0, 0, Z), sand(), base=True, bev=0)
    for i in range(5): m.push((0, .32 - i * .16, Z)); m.ring(.13, .012, (0, 0, 0), Q.white(), (90, 0, 0), a0=0, a1=180); m.pop()
    for i in range(5):
        for s in (-1, 1): x, y = s * .28, .34 - i * .17; m.ball((.12, .08, .1), (x, y, Z + .06), Q.leaf('#5c9a4c'), lump=.2, seed=i); [m.ball(.026, (x + a, y + b, Z + h), mat('#e58fc0' if (i + k) % 2 else '#fbe9f4', var=.03)) for k, (a, b, h) in enumerate(((-.05, -.05, .13), (.03, -.05, .15), (.08, -.02, .1), (-.01, 0, .17)))]
    return m
def fish_market():
    m = base(conc(), 'x', sea(), .18)
    for i in range(3): x = -.3 + i * .16; m.push((x, .06, Z)); [m.cyl(.012, .3, (0, y, 0), Q.white(), bev=0, seg=8) for y in (-.3, 0, .3)]; m.pop()
    m.sheet(lambda s, t: (-.42 + s * .54, -.32 + t * .74, Z + .32 + .1 * math.sin(math.pi * s)), 14, 2, .025, mat('#2f86c9', var=.05)); 
    for j in range(4):
        for i in range(3):
            x, y = -.3 + i * .15, -.2 + j * .16; m.box((.11, .09, .05), (x, y, Z), Q.wood('#c98d4e') if (i + j) % 2 else mat('#58b6c9'), base=True, bev=.005); [m.ball((.03, .012, .012), (x, y + d, Z + .06), mat('#e07a5a' if (i + j + k) % 2 else '#b9c8d4', rough=.25)) for k, d in enumerate((-.025, 0, .025))]
    m.box((.5, .02, .09), (-.15, -.335, Z + .3), red(), base=True); [m.ball(.03, (-.35 + i * .13, -.34, Z + .26), mat('#ffd36a', emit=.6)) for i in range(4)]
    boat(m, .32, -.2, .95, 90, red()); boat(m, .32, .22, .95, 90, blue()); return m
def mangsando():
    m = base(sea()); [m.rock(r, (x, y, Z + z), rockm(), seed=k) for k, (r, x, y, z) in enumerate(((.17, -.02, .1, .02), (.13, .2, .04, .0), (.12, -.22, .02, 0), (.1, .06, -.16, 0), (.08, .3, -.14, 0), (.07, -.3, -.16, 0)))]
    m.ball((.2, .16, .09), (0, .1, Z + .17), Q.grass(), lump=.2); [Q.pine(m, x, y, 1.9, Z + .2) for x, y in ((-.08, .13), (.07, .15), (0, .03))]; m.box((.035, .03, .1), (.16, .04, Z + .12), Q.stone(), base=True)
    m.push((-.28, -.33, Z)); m.prism([(-.12, -.04), (.08, -.04), (.14, 0), (.08, .04), (-.12, .04)], .045, (0, 0, 0), Q.wood(), bev=.006); m.cyl(.007, .26, (0, 0, .04), Q.wood(), bev=0); m.box((.15, .006, .15), (0, -.006, .2), red(), bev=.002); m.pop(); return m
# ---------- 2면 안골 · 웅동 ----------
def angol():
    m = base(Q.grass(), 'y', sea(), .06); [house(m, x, y, .19, .15, .11, r) for x, y, r in ((-.28, .3, Q.tile()), (0, .33, Q.tile('#3f7fc0')), (.28, .3, Q.tile('#d9833a')), (-.13, .13, Q.tile('#4a8f6a')), (.15, .13, Q.tile()))]
    for j in range(3): m.box((.8, .012, .012), (0, -.1 - j * .13, Z + .05), Q.wood()); [m.cyl(.006, .09, (x, -.1 - j * .13, Z - .02), Q.wood(), bev=0) for x in (-.4, -.2, 0, .2, .4)]; [m.ball((.02, .02, .03), (-.35 + i * .1, -.1 - j * .13, Z + .02), rockm('#6f7480')) for i in range(8)]
    return m
def gulgang():
    m = base(Q.grass()); m.cyl(.36, .012, (0, 0, Z), sea(), seg=48)
    import random; r = random.Random(2)
    for i in range(30):
        a = -.6 + i * (2 * math.pi - .75) / 29
        for k in range(2): m.rock(.055, (.36 * math.cos(a), .36 * math.sin(a), Z + .03 + k * .055), rockm('#b3a68f'), seed=i * 3 + k)
    m.push((-.02, .02, Z + .01), (0, 0, 20), 1.25); m.prism([(-.18, -.07), (.13, -.07), (.2, 0), (.13, .07), (-.18, .07)], .08, (0, 0, 0), Q.wood('#8d5a35'), bev=.01); m.box((.3, .13, .02), (-.02, 0, .08), Q.wood(), base=True); m.box((.12, .1, .08), (-.06, 0, .1), Q.wood('#9d3b2c'), base=True); Q.hip(m, .12, .1, .06, (-.06, 0, .18), Q.dark(), .03, .02); m.cyl(.008, .36, (.06, 0, .08), Q.wood(), bev=0); m.box((.006, .18, .17), (.068, 0, .3), Q.cream(), bev=.002); m.pop()
    return m
def kimdaljin():
    m = base(Q.grass()); m.box((.12, .4, .006), (0, -.25, Z), sand(), base=True, bev=0); m.box((.6, .3, .2), (0, .16, Z), mat('#c9673f', var=.08, isl=.1), base=True); m.box((.66, .36, .03), (0, .16, Z + .2), Q.white(), base=True); m.box((.18, .06, .26), (0, 0, Z), Q.white(), base=True); m.box((.08, .02, .13), (0, -.035, Z), Q.wood('#7a4a2b'), base=True)
    for x in (-.24, -.15, .15, .24): m.box((.055, .01, .1), (x, .005, Z + .11), Q.glass())
    for t in (-1, 1): m.box((.17, .2, .02), (t * .083, .16, Z + .26), Q.cream(), rot=(0, -t * 12, 0))  # 지붕 위 펼친 책
    m.push((.3, -.26, Z)); m.box((.16, .11, .07), (0, 0, 0), mat('#c9a266'), base=True); Q.hip(m, .16, .11, .09, (0, 0, .07), mat('#d8b565', var=.12, bump=.6), .04, .0); m.pop(); [Q.tree(m, x, y, 1.1, '#6fa850', Z) for x, y in ((-.36, -.2), (-.25, -.36), (.38, -.08))]; return m
def dudong():
    m = base(Q.grass()); hill(m, 0, .38, .3, .26, seed=4); m.box((.9, .1, .006), (0, -.28, Z), asphalt(), base=True, bev=0)
    for x, h, c in ((-.29, .5, '#f4ead8'), (-.08, .64, '#e8eef5'), (.13, .56, '#f4ead8'), (.33, .44, '#e8eef5')): m.box((.15, .13, h), (x, .05, Z), Q.W(c), base=True, bev=.008); Q.windows(m, .15, int(h / .08), 2, Z + .02, Z + h, .05 - .067, Q.glass(), (.045, .035)); m.push(rot=(0, 0, 0)); m.box((.16, .14, .02), (x, .05, Z + h), mat('#ea8a5a'), base=True); m.pop()
    [Q.tree(m, x, -.14, .8, '#6fa850', Z) for x in (-.38, -.18, .02, .23, .4)]; return m
def sosa():
    m = base(sand()); [house(m, x, y, .23, .18, .13, r, a, w) for x, y, r, a, w in ((-.26, .27, Q.dark('#5a6570'), 0, None), (.06, .3, Q.tile('#5b7f9a'), 0, mat('#e9c35c')), (.32, .2, Q.tile(), 90, mat('#9fc7b7')), (-.3, -.08, Q.tile('#b5523d'), 90, mat('#e7dcc6')), (.3, -.14, Q.dark('#5a6570'), 90, mat('#d99a7c')))]
    m.cyl(.035, .3, (0, 0, Z), Q.wood()); m.box((.1, .04, .1), (0, 0, Z + .3), Q.white(), base=True); m.box((.16, .1, .07), (-.02, -.25, Z), green(), base=True); m.box((.09, .09, .06), (-.03, -.25, Z + .06), Q.glass(), base=True); [m.cyl(.025, .02, (x, -.3, Z + .02), Q.dark(), (90, 0, 0)) for x in (-.07, .03)]
    [Q.tree(m, x, y, 1, '#6fa850', Z) for x, y in ((-.38, -.36), (.38, -.38), (-.1, .12))]; return m
def hwangpo():
    m = base(Q.grass(), 'x', sea(), .08); stele(m, -.2, .12, .38, w=.24); [m.cyl(.018, .16, (x, -.12, Z), Q.stone()) for x in (-.36, -.2, -.04)]; Q.pine(m, -.36, .36, 1.6, Z); Q.pine(m, -.05, .38, 1.4, Z); Q.tree(m, -.33, -.34, 1.2, '#6fa850', Z)
    m.push((.28, -.02, Z - .01), (0, 0, 80), 1.3); m.prism([(-.2, -.06), (.13, -.06), (.2, 0), (.13, .06), (-.2, .06)], .07, (0, 0, 0), Q.wood('#8d5a35'), bev=.01)
    for x, h in ((-.07, .34), (.08, .28)): m.cyl(.008, h + .08, (x, 0, .06), Q.wood(), bev=0); m.sheet(lambda s, t, x=x, h=h: (x + .012 + .035 * math.sin(math.pi * s), -.11 + t * .22, .12 + s * h * .85), 8, 6, .008, mat('#d9a036', var=.08))
    m.pop(); return m
def ungdong():
    m = base(Q.grass()); m.cyl(.3, .01, (.04, -.06, Z), sea('#4fb3cf'), seg=48); hill(m, -.3, .34, .2, .22, seed=5); hill(m, .05, .4, .22, .27, seed=6); hill(m, .34, .36, .16, .2, seed=7)
    for i in range(13): a = math.radians(25 + i * 25); x, y = .04 + .36 * math.cos(a), -.06 + .34 * math.sin(a); abs(x) < .42 and abs(y) < .42 and cherry(m, x, y, 1.25)
    m.box((.13, .11, .1), (.05, .02, Z), Q.stone(), base=True); Q.hip(m, .13, .11, .08, (.05, .02, Z + .1), Q.dark(), .03, .03); m.box((.03, .22, .012), (.05, -.12, Z + .03), Q.wood()); return m
# ---------- 3면 웅천 · 삼포 ----------
def ungcheon():
    m = base(Q.grass()); wall(m, -.4, .4, .36, .15); wall(m, -.4, .4, -.36, .15, along='y'); wall(m, -.4, -.1, -.36, .17); wall(m, .1, .4, -.36, .17); wall(m, -.4, .4, .38, .15, along='y'); m.box((.24, .12, .2), (0, -.36, Z), rockm('#b9ae98'), base=True); m.box((.1, .14, .13), (0, -.36, Z), Q.dark('#3a3530'), base=True)
    m.push((0, -.36, .2)); pavilion(m, 0, 0, .75); m.pop(); house(m, -.12, .1, .24, .17, .12, Q.dark('#4c5a66')); house(m, .18, .14, .17, .14, .1, Q.dark('#4c5a66')); Q.tree(m, .17, -.1, 1.2, '#6fa850', Z); Q.tree(m, -.22, -.13, 1.1, '#6fa850', Z); return m
def cespedes():
    m = base(Q.grass()); m.cyl(.3, .01, (0, 0, Z), mat('#d98f5a', var=.08, isl=.1), seg=48); m.cyl(.17, .05, (0, 0, Z), Q.stone(), seg=36); m.box((.15, .1, .5), (0, 0, Z + .05), Q.white(), base=True, taper=.75); m.box((.025, .02, .16), (0, -.05, Z + .36), Q.gold()); m.box((.09, .02, .025), (0, -.05, Z + .39), Q.gold())
    for s in (-1, 1): m.ring(.22, .022, (s * .02, .14, Z), Q.tile('#c9553a'), (90, 0, 0), a0=0 if s > 0 else 110, a1=70 if s > 0 else 180)
    [Q.tree(m, x, y, 1.3, '#6fa850', Z) for x, y in ((-.36, .34), (.36, .34), (-.37, -.33), (.37, -.06), (.05, .39))]; [m.ball(.03, (x, y, Z + .02), mat('#e8584a')) for x, y in ((-.2, -.3), (-.1, -.35), (.0, -.36), (.1, -.35), (.2, -.3))]; return m
def jepo():
    m = base(Q.grass(), 'y', sea(), -.18); hill(m, 0, .18, .36, .2, Q.grass(), 8)
    for i in range(15): a = math.radians(180 + i * 13); m.rock(.06, (.3 * math.cos(a), .14 + .24 * math.sin(a), Z + .09), rockm('#b3a68f'), seed=i); m.rock(.05, (.3 * math.cos(a) + .02, .14 + .24 * math.sin(a), Z + .15), rockm('#b3a68f'), seed=i + 40)
    pavilion(m, 0, .16, .95); m.push((0, 0, .0)); m.pop(); [Q.pine(m, x, y, 1.3, Z) for x, y in ((-.38, .36), (.38, .36), (-.4, 0), (.4, -.02))]; boat(m, -.1, -.33, 1, 0); return m
def suchi():
    m = base(sand(), 'x', sea(), 0); [m.rock(r, (x, y, Z), rockm('#8f7d6c'), seed=k) for k, (r, x, y) in enumerate(((.13, .3, .3), (.09, .16, .34), (.08, .36, .12), (.07, .05, -.36)))]; hill(m, -.32, .34, .2, .2, seed=3)
    [Q.pine(m, x, y, 1.6, Z) for x, y in ((-.36, .1), (-.38, -.12))]; m.tube([(.02 + .02 * math.sin(i), -.43 + i * .087, Z + .003) for i in range(11)], .012, Q.white())
    for x, y, c in ((-.18, -.12, '#e8584a'), (-.24, -.33, '#f2b92e'), (-.12, .1, '#2f86c9')): m.cyl(.006, .17, (x, y, Z), Q.white(), bev=0); m.cyl(.095, .05, (x, y, Z + .15), mat(c), top=.005, seg=16, bev=0); m.box((.11, .04, .02), (x, y - .06, Z + .01), Q.white())
    boat(m, .26, -.18, .9, 60); return m
def hwindolme():
    m = base(sea()); m.box((.72, .72, .06), (-.09, .09, Z - .03), Q.grass(), base=True); hill(m, -.1, .12, .33, .26, Q.grass(), 9); [m.rock(.09 + .03 * (k % 2), (x, y, Z + z), mat('#f5f2ea', var=.05, bump=.4), seed=k) for k, (x, y, z) in enumerate(((.13, -.12, .06), (-.02, -.18, .07), (.24, .02, .04), (-.2, -.2, .04)))]
    m.push((-.1, .13, .24)); m.cyl(.13, .025, (0, 0, Z), Q.wood()); pavilion(m, 0, 0, .75, Q.dark()); m.pop(); [Q.pine(m, x, y, 1.4, Z) for x, y in ((-.38, .38), (.2, .38), (-.4, .02))]; boat(m, .33, -.33, .8, 45); return m
def sampo():
    m = base(Q.grass(), 'x', sea(), .1); [house(m, x, y, .19, .15, .12, r) for x, y, r in ((-.32, .33, Q.tile('#d9833a')), (-.07, .34, Q.tile()), (-.33, .1, Q.tile('#3f7fc0')))]; stele(m, -.12, -.12, .3); m.box((.42, .08, .03), (.24, .1, Z), Q.wood(), base=True); boat(m, .26, .28, .9, 0, red()); boat(m, .28, -.08, .9, 0); lighthouse(m, .36, -.34, 1, Q.white()); Q.tree(m, -.36, -.3, 1.3, '#6fa850', Z); return m
def marine_park():
    m = base(sea()); m.cyl(.36, .05, (0, 0, Z - .02), Q.grass(), seg=40); m.box((.3, .26, .1), (-.02, .06, Z + .02), Q.white(), base=True)
    m.sheet(lambda s, t: (-.16 + .3 * s * (1 - t) + .16 * t * .3, .06 + .05 * math.sin(math.pi * s) * (1 - t), Z + .1 + t * 1.05), 12, 16, .035, mat('#2a4f8f', rough=.15, coat=1, var=.05)); m.sheet(lambda s, t: (-.17 + .06 * t, .09, Z + .1 + t * 1.07 + s * .001), 2, 8, .02, Q.white()); m.tube([(-.17, .07, Z + .1), (-.12, .07, Z + 1.16)], .02, Q.white()); m.cyl(.09, .05, (-.1, .08, Z + .8), Q.glass(), seg=24)
    m.box((.3, .06, .02), (.34, -.12, Z + .04), Q.wood()); boat(m, -.25, -.36, .9, 0); boat(m, .33, .3, .8, 30, red()); [Q.tree(m, x, y, .9, '#6fa850', Z) for x, y in ((.2, -.18), (-.2, -.2), (.02, -.28), (.25, .12))]; return m
# ---------- 4면 가덕 · 신항 ----------
def daehang():
    m = base(sea()); m.box((.36, .9, .05), (-.27, 0, Z - .03), Q.grass(), base=True); hill(m, -.34, .28, .2, .38, seed=11); hill(m, -.38, -.04, .16, .24, seed=12); [house(m, x, y, .15, .12, .09, r, 90) for x, y, r in ((-.17, -.1, Q.tile()), (-.18, -.29, Q.tile('#3f7fc0')), (-.13, .13, Q.tile('#d9833a')))]
    m.box((.34, .06, .05), (.12, .36, Z - .02), conc(), base=True); m.box((.06, .3, .05), (.32, .24, Z - .02), conc(), base=True); lighthouse(m, .32, .08, .95); [boat(m, x, y, .9, a, c) for x, y, a, c in ((.1, .2, 0, None), (.1, .02, 0, red()), (.14, -.24, 30, blue()))]; return m
def gadeok_bridge():
    m = base(sea()); m.box((.14, .9, .05), (-.38, 0, Z - .03), Q.grass(), base=True)
    for x in (-.24, 0, .24): m.box((.05, .16, .3), (x, .02, Z - .03), conc(), base=True, taper=.8)
    m.box((B * 2, .22, .045), (0, .02, Z + .27), conc(), base=True, bev=.006); m.box((B * 2, .19, .008), (0, .02, Z + .312), asphalt(), base=True, bev=0); [m.box((.05, .007, .004), (-.4 + i * .1, .02, Z + .32), Q.white(), base=True, bev=0) for i in range(9)]; [m.box((B * 2, .012, .035), (0, .02 + s * .1, Z + .315), Q.white(), base=True, bev=.002) for s in (-1, 1)]
    for x, y, c in ((-.2, -.03, red), (.12, .06, blue), (.3, -.03, yellow)): m.box((.08, .04, .03), (x, y, Z + .325), c(), base=True); m.box((.045, .035, .02), (x, y, Z + .35), Q.glass(), base=True)
    boat(m, .1, -.32, 1.1, 10); Q.pine(m, -.38, -.3, 1.4, Z); Q.pine(m, -.38, .33, 1.5, Z); return m
def geoga():
    m = base(sea('#2f98c6')); cable_bridge(m, .04, ((-.2, .95), (.2, .95)), .26, 4); m.rock(.13, (-.38, .36, Z), Q.leaf(), 3); m.rock(.1, (.36, .38, Z), Q.leaf(), 5); boat(m, -.05, -.32, 1.1, 0, red()); [m.box((.07, .035, .03), (x, y, Z + .29), c(), base=True) for x, y, c in ((-.05, .07, red), (.32, .0, yellow), (-.34, .0, blue))]; return m
def customs(): return Q.tax()
def yeondaebong():
    m = base(Q.grass(), 'y', sea(), -.2); hill(m, -.03, .14, .29, .62, seed=14); hill(m, .26, .22, .17, .34, seed=15); hill(m, -.29, .2, .15, .28, seed=16); [m.rock(.07, (x, y, Z + z), rockm(), seed=k) for k, (x, y, z) in enumerate(((-.04, .1, .57), (.04, .08, .52), (-.12, .06, .5)))]
    m.push((-.04, .11, .58)); m.cyl(.055, .1, (0, 0, Z), rockm('#b9ae98'), top=.045); m.cyl(.035, .03, (0, 0, Z + .1), mat('#ff9a3a', emit=.8), top=.004); m.pop(); [Q.pine(m, x, y, 1.1, Z + z) for x, y, z in ((.12, -.12, .1), (-.22, -.1, .12), (.33, .02, .06), (-.38, .03, .04), (0, -.17, .05))]; boat(m, .15, -.34, .9, 0); return m
def jinhae_newport():
    m = base(conc(), 'x', sea(), .1); crane(m, -.02, .2, 1.05, orange()); stack(m, -.4, .1, 3, 2, 2, 5)
    m.box((.24, .2, .03), (-.28, -.22, Z), yellow(), base=True); m.cyl(.018, .62, (-.28, -.22, Z), yellow(), bev=0); m.box((.6, .03, .03), (-.12, -.22, Z + .62), yellow()); m.tube([(-.28, -.22, Z + .74), (.14, -.22, Z + .63)], .005, yellow()); m.box((.02, .02, .12), (-.28, -.22, Z + .62), yellow(), base=True); m.tube([(.1, -.22, Z + .6), (.1, -.22, Z + .3)], .004, Q.dark()); m.box((.12, .12, .1), (.1, -.22, Z + .2), conc()); [m.box((.13, .13, .08), (.24, -.36 + i * .15, Z - .02), conc(), base=True) for i in range(2)]; return m
def west_terminal():
    m = base(asphalt()); [stack(m, -.4 + i * .26, -.32, 3, 5, 3, 20 + i) for i in range(3)]; c = red()
    for x in (-.05,): 
        for a in (-.2, .19):
            for b in (.0, .16): m.box((.03, .03, .42), (x + a, b, Z), c, base=True)
        m.box((.46, .05, .045), (x, 0, Z + .43), c); m.box((.46, .05, .045), (x, .16, Z + .43), c); m.box((.1, .2, .05), (x + .02, .08, Z + .46), Q.white()); m.tube([(x + .02, .08, Z + .44), (x + .02, .08, Z + .32)], .005, Q.dark()); m.box((.055, .13, .05), (x + .02, .08, Z + .29), yellow())
    return m
def busan_newport():
    m = base(conc(), 'x', sea(), .02); stack(m, -.42, -.36, 3, 5, 3, 9); crane(m, -.1, .24, 1.2, blue()); crane(m, -.1, -.08, 1.2, blue()); ship(m, .28, -.02, 1.02, 90); return m


F = {k: globals()[k.replace('-', '_')] for k in 'yongwon-port yongwon-bridge jinhae-cc yuju songjeong-park mugunghwa-park fish-market mangsando angol gulgang kimdaljin dudong sosa hwangpo ungdong ungcheon cespedes jepo suchi hwindolme sampo marine-park daehang gadeok-bridge geoga yeondaebong jinhae-newport west-terminal busan-newport'.split()}
if __name__ == '__main__':
    out = sys.argv[1]; ppu = 217 / (B * math.sqrt(2)); os.makedirs(out, exist_ok=True)
    for n in sys.argv[2:] or F:
        kit.scene(int(os.environ.get('SPP', 40))); F[n]().build(); kit.shoot(f'{out}/{n}.png', ppu, 640, 640, (0, 128.5 / ppu + Z * math.cos(math.radians(30)))); Image.open(f'{out}/{n}.png').save(f'{out}/{n}.webp', quality=88, method=6); print(n, flush=True)
