"""CREW MARBLE 용원 맵의 임시 미니어처(최종 그림이 오면 같은 이름의 파일을 바꿈): python scripts/marble/yongwon.py 나올폴더 [이름…]
규격은 최종 도시 그림과 같음(assets.js CITY_ANCHOR): 640, 2:1 기울기, 받침 윗면 너비 434 · 가운데 (320, 448). 굽고 나서 assets/marble/{cities|attractions|specials|corners}/{이름}/mini.webp 로
FONT = 간판 글자 글꼴 파일(한글이 있는 굵은 ttf)"""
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
def cherry(m, x, y, s=1): Q.tree(m, x, y, s, pink, Z)
def pavilion(m, x, y, s=1, roof=None):
    m.push((x, y, Z), s=s); m.box((.3, .26, .06), (0, 0, 0), Q.stone(), base=True)
    for a in (-.11, .11):
        for b in (-.09, .09): m.cyl(.014, .2, (a, b, .06), red(), bev=0, seg=10)
    m.box((.27, .23, .03), (0, 0, .25), green(), base=True); Q.hip(m, .27, .23, .15, (0, 0, .28), roof or Q.dark('#4c5a66'), .07, .06); m.pop()


# ---------- 바다 · 어시장 ----------
def yuju():
    m = base(Q.grass()); m.box((.2, .5, .006), (.0, -.2, Z), sand(), base=True, bev=0); pavilion(m, 0, .1, 1.35); m.box((.1, .04, .22), (0, .1, Z + .08), mat('#59606b', rough=.3), base=True, bev=.01)
    for x, y in ((-.36, .34), (.36, .34), (-.37, -.1), (.37, -.1)): Q.pine(m, x, y, 1.3, Z)
    for x in (-.16, .16): m.cyl(.02, .12, (x, -.33, Z), Q.stone(), top=.014)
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

# ---------- 가게(용원초 둘레 36칸, 사용자 2026-12-31) ----------
SIGN = []  # 굽고 난 그림에 눕혀 얹는 간판 글자: (글자, 색, 면 'y'|'x', 가운데 x, y, z, 너비, 높이)
def sign(t, col, face, x, y, z, w, h): SIGN.append((t, col, face, x, y, z, w, h))
flat = lambda c, **k: mat(c, var=.03, rough=.45, **k)
def shop(m, name, wall, band, ink='#ffffff', x=-.06, y=.1, w=.62, d=.48, h=.3, top=None, stripe=None, awn=None):
    """앞(-y) · 옆(+x)에 간판 띠와 유리창이 있는 가게. 간판 글자는 name"""
    m.box((w, d, h), (x, y, Z), flat(wall), base=True, bev=.012); m.box((w + .03, d + .03, .12), (x, y, Z + h), flat(band), base=True, bev=.012); m.box((w - .02, d - .02, .02), (x, y, Z + h + .12), flat(top or '#dfe3e6'), base=True, bev=.006)
    if stripe:
        for i, c in enumerate(stripe): m.box((w + .036, d + .036, .016), (x, y, Z + h + .004 + i * .018), flat(c), base=True, bev=.001)
    g = Q.glass('#bfe6f5'); m.box((w * .56, .012, h * .66), (x - w * .16, y - d / 2 - .003, Z + .04), g, base=True, bev=.002); m.box((w * .22, .014, h * .78), (x + w * .3, y - d / 2 - .003, Z), g, base=True, bev=.002); m.box((.012, d * .72, h * .62), (x + w / 2 + .003, y, Z + .05), g, base=True, bev=.002)
    if awn:
        n = 8
        for i in range(n): m.box((w / n, .13, .016), (x - w / 2 + (i + .5) * w / n, y - d / 2 - .06, Z + h - .03), flat(awn[i % 2]), rot=(22, 0, 0), bev=.002)
    sign(name, ink, 'y', x, y - d / 2 - .016, Z + h + .06 + (.022 if stripe else 0), w * .86, .085 if not stripe else .066); sign(name, ink, 'x', x + w / 2 + .016, y, Z + h + .06 + (.022 if stripe else 0), d * .84, .075 if not stripe else .06)
def lamp(m, x, y): m.cyl(.01, .3, (x, y, Z), Q.dark(), bev=0); m.ball(.03, (x, y, Z + .31), mat('#ffeeb0', emit=.7))
def pave(c='#d9d4c8'): return base(mat(c, var=.06))
def cone(m, x, y, z, r, h, c): m.cyl(r, h, (x, y, z), flat(c), top=.003)

def emart24():
    m = pave(); shop(m, 'emart24', '#4a4d52', '#ffb81c', '#2b2b2b'); m.box((.16, .1, .1), (-.3, -.33, Z), flat('#ffb81c'), base=True); [m.ball(.03, (-.34 + i * .045, -.33, Z + .11), flat(c)) for i, c in enumerate(('#e2574c', '#f2a93b', '#6fae58'))]; m.box((.07, .07, .16), (.34, -.3, Z), flat('#ffffff'), base=True); m.box((.075, .075, .05), (.34, -.3, Z + .06), flat('#ffb81c'), base=True); return m
def seven_eleven():
    m = pave(); shop(m, '7-ELEVEN', '#f6f6f2', '#ffffff', '#0a7d4b', stripe=('#0a8f57', '#f58220', '#ee3338')); m.cyl(.055, .15, (.34, -.3, Z), flat('#ffffff'), top=.075); m.cyl(.078, .012, (.34, -.3, Z + .15), flat('#0a8f57')); m.ball((.07, .07, .06), (.34, -.3, Z + .17), flat('#ff7a59')); m.tube([(.35, -.3, Z + .18), (.39, -.31, Z + .32)], .008, red()); return m
def cu():
    m = pave(); shop(m, 'CU', '#f7f4fb', '#652f8d', '#c1e04a', stripe=('#a8cf38',)); m.prism([(-.1, 0), (.1, 0), (0, .17)], .09, (-.27, -.29, Z), flat('#fbfbf6'), rot=(90, 0, 0), bev=.012); m.box((.09, .094, .07), (-.27, -.335, Z), flat('#26352a'), base=True, bev=.004); lamp(m, .36, -.32); return m
def gs25():
    m = pave(); shop(m, 'GS25', '#f4f8fb', '#1b75d0', '#ffffff', stripe=('#33c5e8',)); m.cyl(.045, .15, (-.33, -.32, Z), flat('#63b8f0')); m.cyl(.045, .15, (-.21, -.34, Z), flat('#63b8f0')); [m.cyl(.02, .025, (x, y, Z + .15), flat('#ffffff')) for x, y in ((-.33, -.32), (-.21, -.34))]; sign('1+1', '#ffffff', 'y', .33, -.336, Z + .15, .15, .12); m.box((.19, .03, .19), (.33, -.32, Z + .05), flat('#ee3a48'), base=True); return m
def hanaro():
    m = pave(); shop(m, '하나로마트', '#fbfaf3', '#169a4a', x=0, y=.14, w=.78, d=.44, h=.34, awn=('#169a4a', '#ffffff'))
    for i, c in enumerate(('#e2453a', '#f39a2d', '#7cc04b', '#f4d23a')): x = -.32 + i * .19; m.box((.15, .12, .08), (x, -.27, Z), Q.wood('#c98d4e'), base=True, bev=.005); [m.ball(.024, (x + a, -.27 + b, Z + .09), flat(c)) for a in (-.045, 0, .045) for b in (-.03, .025)]
    return m
def yw_books():
    m = pave('#dfd3bd'); shop(m, '용원서점', '#f3e7cf', '#7a4a2a', '#ffe9b8')
    for i, c in enumerate(('#d9483b', '#2f6fc4', '#f2b92e', '#2f9a62')): m.box((.24 - i * .015, .16, .042), (-.27, -.31, Z + i * .046), flat(c), rot=(0, 0, (-1) ** i * 7), base=True, bev=.005); m.box((.225 - i * .015, .165, .026), (-.263, -.313, Z + i * .046 + .008), flat('#fff8e6'), rot=(0, 0, (-1) ** i * 7), base=True, bev=.002)
    m.prism([(-.12, .02), (0, 0), (.12, .02), (.12, .15), (0, .12), (-.12, .15)], .02, (.3, -.32, Z + .04), flat('#fff8e6'), rot=(62, 0, 0), bev=.004); return m
def alpha():
    m = pave(); shop(m, '알파문구', '#ffffff', '#e4002b'); m.push((-.3, -.31, Z), (0, 0, 0)); m.cyl(.045, .3, (0, 0, .07), flat('#f7b52c'), seg=6); m.cyl(.045, .05, (0, 0, .36), flat('#f08ca0'), seg=16); m.cyl(.004, .07, (0, 0, 0), flat('#f0d2a8'), top=.045, seg=6); m.pop(); m.box((.035, .22, .02), (.3, -.31, Z), flat('#5fc0e8'), base=True, bev=.002); m.box((.1, .06, .05), (.12, -.33, Z), flat('#f3f6fa'), base=True); m.box((.05, .062, .052), (.095, -.33, Z), flat('#2f6fc4'), base=True); return m
def bowl(m, x, y, r, c, fill): m.lathe([(r * .45, 0), (r * .8, r * .25), (r, r * .62), (r * .94, r * .62), (r * .72, r * .3), (0, r * .2)], (x, y, Z), flat(c)); m.cyl(r * .9, .02, (x, y, Z + r * .46), flat(fill))
def ire():
    m = pave(); shop(m, '떡볶이', '#fff4e2', '#d8322a', awn=('#d8322a', '#ffffff')); bowl(m, -.22, -.28, .16, '#5fb56d', '#e2401f'); [m.cyl(.017, .1, (-.27 + (i % 3) * .05, -.31 + (i // 3) * .055, Z + .1), flat('#ffb08a'), rot=(90, 0, i * 37), bev=.008) for i in range(6)]; m.box((.05, .045, .012), (-.18, -.33, Z + .11), flat('#f3d28a'), rot=(12, 0, 30)); return m
def hotdog():
    m = pave(); shop(m, '명랑핫도그', '#fffdf4', '#ffc400', '#7a2b12'); m.push((-.24, -.28, Z), (0, -12, 0)); m.cyl(.011, .17, (0, 0, 0), Q.wood('#e7c48a'), bev=0); m.cyl(.062, .27, (0, 0, .13), mat('#d98b34', var=.16, bump=.8), bev=.05); m.tube([(.062 * math.cos(a) if a % 1 else 0, -.064, .19 + i * .022) if 0 else (.03 * (-1) ** i, -.06, .18 + i * .026) for i, a in enumerate(range(8))], .008, red()); m.pop(); m.cyl(.03, .12, (.3, -.33, Z), red()); cone(m, .3, -.33, Z + .12, .03, .05, '#ffffff'); m.cyl(.03, .12, (.38, -.3, Z), yellow()); cone(m, .38, -.3, Z + .12, .03, .05, '#ffffff'); return m
def bucket(m, x, y, s, c='#e4002b'):
    m.push((x, y, Z), s=s); [m.prism([(.075 * math.cos(math.radians(a)), .075 * math.sin(math.radians(a))) for a in range(k * 30, k * 30 + 31, 10)] + [(0, 0)], .17, (0, 0, 0), flat(c if k % 2 else '#ffffff'), bev=0) for k in range(12)]; m.cyl(.084, .014, (0, 0, .165), flat('#ffffff')); [m.ball((.035, .035, .045), (.045 * math.cos(a), .045 * math.sin(a), .19), mat('#c9782c', var=.2, bump=.9), lump=.3, seed=i) for i, a in enumerate((0, 1.3, 2.5, 3.8, 5))]; m.ball(.04, (0, 0, .22), mat('#c9782c', var=.2, bump=.9), lump=.3, seed=8); m.pop()
def bbq():
    m = pave(); shop(m, 'BBQ', '#fdf6ec', '#1d1d1f', '#ff4a36', stripe=('#e2231a',)); bucket(m, -.23, -.29, 1.15, '#e2231a'); lamp(m, .37, -.32); return m
def kfc():
    m = pave(); shop(m, 'KFC', '#ffffff', '#e4002b', w=.6, awn=('#e4002b', '#ffffff')); [m.box((.05, .5, .3), (-.06 + (i - 2) * .12, .1, Z + .003), flat('#e4002b'), base=True, bev=.002) for i in ()]; bucket(m, .27, -.3, 1.25); return m
def pizza(m, x, y, r, tilt=58):
    m.push((x, y, Z + r * .84), (tilt, 0, 0)); m.cyl(r, .025, (0, 0, 0), mat('#dba055', var=.1), bev=.012, seg=40); m.cyl(r * .87, .01, (0, 0, .024), mat('#ffd45e', var=.12), seg=40, bev=.003); [m.cyl(r * .15, .008, (r * .55 * math.cos(a), r * .55 * math.sin(a), .033), flat('#d2412c'), bev=.002) for a in (.3, 1.4, 2.5, 3.6, 4.7, 5.7)]; m.cyl(r * .15, .008, (0, 0, .033), flat('#d2412c'), bev=.002); [m.cyl(r * .06, .008, (r * .32 * math.cos(a), r * .32 * math.sin(a), .034), flat('#4f9a3c'), bev=.001) for a in (.9, 2.1, 3.1, 4.3, 5.3)]; m.pop()
def dominos():
    m = pave(); shop(m, "Domino's", '#ffffff', '#0b6fb3', stripe=('#e31837',)); pizza(m, -.24, -.31, .15); m.box((.2, .2, .03), (.3, -.32, Z), flat('#0b6fb3'), base=True); m.box((.2, .2, .03), (.3, -.32, Z + .032), flat('#e31837'), base=True); return m
def yongjae_park():
    m = base(Q.grass()); m.box((.7, .56, .01), (0, -.06, Z), flat('#d8683c'), base=True, bev=.002); m.box((.02, .5, .004), (0, -.06, Z + .01), Q.white(), base=True, bev=0); m.ring(.09, .006, (0, -.06, Z + .012), Q.white())
    for s in (-1, 1): m.box((.2, .22, .004), (s * .24, -.06, Z + .01), flat('#2f7fc0'), base=True, bev=0); m.cyl(.014, .42, (s * .37, -.06, Z), Q.dark(), bev=0); m.box((.014, .2, .14), (s * .34, -.06, Z + .34), Q.white(), base=True, bev=.004); m.ring(.045, .007, (s * .285, -.06, Z + .37), orange()); m.cyl(.042, .07, (s * .285, -.06, Z + .3), flat('#f4f4f4'), top=.028)
    m.ball(.04, (.1, -.2, Z + .05), orange()); [Q.tree(m, x, y, s, '#6fa850', Z) for x, y, s in ((-.34, .35, 1.6), (-.08, .37, 1.4), (.18, .36, 1.6), (.38, .34, 1.3))]; m.box((.16, .05, .04), (-.05, -.4, Z), Q.wood(), base=True); return m
def gongcha():
    m = pave(); shop(m, 'Gong cha', '#fbf3ec', '#8f1f33'); m.cyl(.075, .24, (-.25, -.29, Z), flat('#e2b98c'), top=.1, seg=30); m.cyl(.077, .075, (-.25, -.29, Z - .001), flat('#5a3524'), top=.085, seg=30); m.cyl(.106, .02, (-.25, -.29, Z + .24), Q.white()); m.tube([(-.24, -.29, Z + .25), (-.21, -.3, Z + .4)], .014, flat('#8f1f33')); [m.ball(.018, (-.25 + .088 * math.cos(a), -.29 + .088 * math.sin(a), Z + .03 + (i % 2) * .035), flat('#2a1712')) for i, a in enumerate(-2.6 + j * .42 for j in range(8))]; lamp(m, .36, -.32); return m
def paris_baguette():
    m = pave(); shop(m, 'PARIS BAGUETTE', '#fdfbf5', '#0b3b8c', awn=('#0b3b8c', '#ffffff')); m.cyl(.15, .015, (.24, -.3, Z), Q.white(), seg=36); m.cyl(.12, .1, (.24, -.3, Z + .015), flat('#fff3f3'), seg=36); m.cyl(.123, .02, (.24, -.3, Z + .1), flat('#f7a6b8'), seg=36); [m.ball((.022, .022, .028), (.24 + .085 * math.cos(a), -.3 + .085 * math.sin(a), Z + .13), flat('#e0263c')) for a in (i * .785 for i in range(8))]; m.cyl(.008, .08, (.24, -.3, Z + .12), flat('#6ac0f0'), bev=0); m.ball((.01, .01, .02), (.24, -.3, Z + .215), mat('#ffb43a', emit=1)); [m.cyl(.026, .3, (-.33 + i * .065, -.32, Z + .03), mat('#d99a4e', var=.15), rot=(12, 0, 0), bev=.02) for i in range(3)]; return m
def mcdonalds():
    m = pave(); shop(m, "McDonald's", '#fff3d6', '#d7261e', '#ffcf2e', top='#7a1510'); m.box((.16, .09, .15), (-.25, -.3, Z), flat('#d7261e'), base=True, taper=1.18, bev=.008); [m.box((.02, .02, .13 + (i * 37 % 5) * .012), (-.315 + (i % 6) * .026, -.32 + (i // 6) * .035, Z + .1), flat('#ffd766'), rot=((i % 3 - 1) * 4, (i % 5 - 2) * 3, 0), base=True, bev=.002) for i in range(12)]; m.cyl(.09, .045, (.26, -.3, Z), mat('#d99243'), bev=.02); m.cyl(.096, .014, (.26, -.3, Z + .045), flat('#74b84a')); m.cyl(.092, .03, (.26, -.3, Z + .056), flat('#7a4324')); m.box((.15, .15, .01), (.26, -.3, Z + .086), flat('#ffc62e'), rot=(0, 0, 20), base=True, bev=.002); m.ball((.092, .092, .07), (.26, -.3, Z + .1), mat('#dd9a48')); return m
def slide(m, x, y, s, c, rot=0):
    m.push((x, y, Z), (0, 0, rot), s); [m.cyl(.014, .5, (a, b, 0), flat('#3c86d8'), bev=0) for a in (-.09, .09) for b in (-.09, .09)]; m.box((.22, .22, .025), (0, 0, .28), flat('#ffd24a'), base=True); Q.hip(m, .2, .2, .12, (0, 0, .48), flat('#e2574c'), .04, .0); m.sheet(lambda u, t: (.1 + .34 * t, -.06 + u * .12, .3 - .28 * (t * t * (3 - 2 * t)) + .03 * abs(u * 2 - 1) ** 3), 6, 14, .014, flat(c)); [m.box((.012, .13, .012), (-.12 - .03 * (4 - k) / 4, 0, .05 + k * .055), flat('#e2574c')) for k in range(5)]; m.pop()
def culture_park():
    m = base(Q.grass()); m.cyl(.36, .008, (.02, -.06, Z), sand(), seg=48); slide(m, -.12, -.02, 1.05, '#f08a2c'); m.push((.2, -.26, Z)); [m.tube([(a, -.07, 0), (a, 0, .26), (a, .07, 0)], .011, flat('#7c57c8')) for a in (-.13, .13)]; m.tube([(-.13, 0, .26), (.13, 0, .26)], .011, flat('#7c57c8')); [(m.tube([(a, 0, .26), (a, 0, .08)], .004, Q.dark()), m.box((.07, .045, .012), (a, 0, .07), red(), base=True)) for a in (-.06, .06)]; m.pop(); [Q.tree(m, x, y, s, c, Z) for x, y, s, c in ((-.36, .35, 1.6, '#6fa850'), (0, .38, 1.4, pink), (.36, .33, 1.7, '#6fa850'), (-.39, -.32, 1.1, pink))]; return m
def kidspang():
    m = base(flat('#bfe8f7')); m.box((.76, .34, .42), (0, .24, Z), flat('#ffe27a'), base=True, bev=.02); m.box((.79, .37, .11), (0, .24, Z + .4), flat('#ff7aa8'), base=True, bev=.02); sign('키즈팡팡', '#ffffff', 'y', 0, .05, Z + .455, .66, .095); sign('KIDS', '#ffffff', 'x', .4, .24, Z + .455, .28, .08); m.box((.3, .012, .26), (.18, .067, Z), Q.glass('#bfe6f5'), base=True); m.cyl(.23, .07, (-.18, -.2, Z), flat('#7c57c8'), seg=40); import random; r = random.Random(4)
    for i in range(46): a, k = r.random() * 6.28, math.sqrt(r.random()) * .19; m.ball(.027, (-.18 + k * math.cos(a), -.2 + k * math.sin(a), Z + .08), flat(r.choice(('#e2574c', '#3d7fd6', '#ffd24a', '#5fc27a', '#ff8fc0'))), sub=2)
    slide(m, .14, -.2, .62, '#3dbb7a'); return m
def bowling():
    m = pave(); shop(m, '볼링장', '#e8ecf4', '#23408f', '#ffd95a', x=0, y=.17, w=.76, d=.38, h=.36)
    def pin(x, y, s): m.lathe([(.028 * s, 0), (.05 * s, .08 * s), (.052 * s, .12 * s), (.024 * s, .22 * s), (.022 * s, .25 * s), (.032 * s, .3 * s), (0, .335 * s)], (x, y, Z), Q.white()); m.ring(.024 * s, .005 * s, (x, y, Z + .225 * s), red())
    m.box((.8, .24, .008), (0, -.27, Z), Q.wood('#e0b06a'), base=True, bev=0); [pin(x, y, 1.05) for x, y in ((-.34, -.22), (-.25, -.28), (-.34, -.34), (-.15, -.24), (-.16, -.35))]; m.ball(.075, (.2, -.29, Z + .08), mat('#3b56c4', rough=.15)); return m
def daiso():
    m = pave(); shop(m, 'DAISO', '#ffffff', '#e60020', x=-.02, y=.12, w=.74, d=.5, h=.52); [m.box((.75, .51, .02), (-.02, .12, Z + z), flat('#e60020'), base=True, bev=.002) for z in (.25,)]; [m.box((.09, .012, .13), (-.02 + (i - 2.5) * .115, -.134, Z + .32), Q.glass('#bfe6f5'), base=True, bev=.002) for i in range(6)]; m.cyl(.055, .11, (-.28, -.32, Z), flat('#5fc0e8'), top=.07); m.box((.1, .09, .1), (-.1, -.33, Z), flat('#ffd24a'), base=True); m.box((.09, .08, .07), (.08, -.33, Z), flat('#ff8fc0'), base=True); m.ball(.045, (.24, -.32, Z + .045), flat('#5fc27a')); return m
# 모서리
def yw_school():
    m = base(sand()); m.box((.8, .24, .2), (0, .26, Z), flat('#fff3dc'), base=True, bev=.01); m.box((.83, .27, .035), (0, .26, Z + .2), flat('#e07a4a'), base=True); m.box((.2, .26, .3), (0, .25, Z), flat('#ffe2b0'), base=True, bev=.01); m.box((.23, .29, .035), (0, .25, Z + .3), flat('#e07a4a'), base=True); m.cyl(.036, .012, (0, .118, Z + .255), Q.white(), rot=(90, 0, 0)); [m.box((.06, .01, .07), (s * (.16 + i * .085), .138, Z + z), Q.glass(), base=True, bev=.002) for s in (-1, 1) for i in range(3) for z in (.06,)]
    m.box((.66, .035, .13), (0, -.12, Z + .16), flat('#1f3d7a'), base=True); [m.box((.05, .05, .29), (x, -.12, Z), flat('#c9724a'), base=True) for x in (-.34, .34)]; sign('용원초등학교', '#ffe6a0', 'y', 0, -.139, Z + .225, .6, .1); m.ring(.3, .006, (0, -.12, Z + .004), Q.white()); [cherry(m, x, y, s) for x, y, s in ((-.38, -.32, 1.0), (.39, .0, .9), (.12, -.37, .9))]; m.cyl(.008, .4, (.3, -.33, Z), Q.white(), bev=0); m.box((.13, .006, .085), (.365, -.33, Z + .31), flat('#4aa3e0'), base=True); m.ball(.03, (-.05, -.32, Z + .03), Q.white()); return m
def yw_library():
    m = base(Q.grass()); m.box((.74, .42, .34), (0, .14, Z), flat('#f1ece2'), base=True, bev=.01); m.box((.78, .46, .04), (0, .14, Z + .34), flat('#7a4a2a'), base=True); [m.box((.1, .012, .22), (-.27 + i * .135, -.073, Z + .06), Q.glass(), base=True, bev=.002) for i in range(5)]; [m.box((.012, .09, .2), (.373, .01 + i * .13, Z + .07), Q.glass(), base=True, bev=.002) for i in range(3)]; m.box((.6, .035, .12), (0, .1, Z + .38), flat('#1f3d7a'), base=True); sign('동부도서관', '#ffe6a0', 'y', 0, .081, Z + .44, .54, .095)
    for i, c in enumerate(('#d9483b', '#2f6fc4', '#f2b92e')): m.box((.26, .17, .045), (-.24, -.29, Z + i * .05), flat(c), rot=(0, 0, (-1) ** i * 6), base=True, bev=.005); m.box((.245, .175, .028), (-.233, -.293, Z + i * .05 + .008), flat('#fff8e6'), rot=(0, 0, (-1) ** i * 6), base=True, bev=.002)
    m.box((.16, .06, .045), (.2, -.31, Z), Q.wood(), base=True); Q.tree(m, .38, -.2, 1.2, '#6fa850', Z); Q.tree(m, -.4, -.12, 1.1, '#6fa850', Z); return m
def yw_bus():
    m = base(Q.grass()); m.box((.9, .4, .012), (0, -.14, Z), asphalt(), base=True, bev=0); [m.box((.08, .012, .004), (-.36 + i * .18, -.31, Z + .012), Q.white(), base=True, bev=0) for i in range(5)]; c = flat('#2fa866'); m.box((.62, .22, .22), (-.04, -.14, Z + .05), c, base=True, bev=.025); m.box((.63, .225, .05), (-.04, -.14, Z + .07), flat('#ffffff'), base=True, bev=.004); m.box((.6, .226, .085), (-.04, -.14, Z + .16), Q.glass('#a9d8ee'), base=True, bev=.004); m.box((.014, .19, .12), (.268, -.14, Z + .13), Q.glass('#a9d8ee'), base=True); [m.cyl(.045, .03, (x, -.245, Z + .045), Q.dark(), rot=(90, 0, 0)) for x in (-.24, .14)]; [m.ball(.018, (.275, y, Z + .09), mat('#ffe79a', emit=.8)) for y in (-.21, -.07)]
    m.box((.6, .16, .03), (0, .24, Z), conc(), base=True); [m.cyl(.011, .36, (x, .29, Z), Q.dark(), bev=0) for x in (-.27, .27)]; m.box((.62, .2, .025), (0, .24, Z + .36), flat('#2f6fc4'), base=True); m.box((.62, .03, .12), (0, .16, Z + .385), flat('#1f3d7a'), base=True); sign('마을버스', '#ffe6a0', 'y', 0, .144, Z + .445, .56, .09); m.box((.4, .06, .05), (0, .27, Z + .03), Q.wood(), base=True); Q.tree(m, -.39, .37, 1.3, '#6fa850', Z); cherry(m, .39, .36, 1.3); return m


def taekwondo():
    m = pave('#d8e2e8'); shop(m, '극동태권도', '#f4f4f0', '#d9483b', stripe=('#1f3d7a', '#ffffff')); m.box((.34, .24, .02), (.18, -.3, Z), flat('#2f6fc4'), base=True); m.box((.14, .24, .022), (.03, -.3, Z), flat('#d9483b'), base=True)
    m.push((.14, -.3, Z + .02)); [m.cyl(.018, .1, (a, 0, 0), Q.white(), bev=0) for a in (-.025, .025)]; m.box((.09, .06, .1), (0, 0, .09), Q.white(), base=True, bev=.02); m.box((.095, .065, .018), (0, 0, .105), flat('#1c1c1c'), base=True); m.tube([(.03, 0, .17), (.12, -.03, .2)], .016, Q.white()); m.tube([(-.03, 0, .17), (-.08, -.05, .13)], .016, Q.white()); m.ball(.042, (0, 0, .24), mat('#f1c7a0')); m.ball((.044, .044, .03), (0, .006, .258), flat('#2b2018')); m.pop(); return m
def artclass():
    m = pave('#efe3d2'); shop(m, 'ART & HEART', '#fff6e4', '#ef6f8f', stripe=('#ffd24a', '#5fc27a', '#3d9be8'))
    m.push((.2, -.28, Z)); [m.tube([(a, 0, 0), (0, .03, .34)], .009, Q.wood()) for a in (-.1, .1)]; m.box((.2, .014, .16), (0, -.012, .12), Q.white(), base=True); [m.ball((.03, .008, .03), (a, -.022, b), flat(c)) for a, b, c in ((-.05, .2, '#e2574c'), (.03, .23, '#ffd24a'), (.04, .16, '#3d9be8'), (-.03, .15, '#5fc27a'))]; m.pop()
    [(m.cyl(.03, .06, (-.32 + k * .08, -.33, Z), flat(c)),) for k, c in enumerate(('#e2574c', '#ffd24a', '#3d9be8'))]; return m
def piano():
    m = pave('#e4dcec'); shop(m, 'PIANO', '#f7f2fb', '#5a3d8a', '#ffe6a0', stripe=('#1c1c1c', '#ffffff')); k = mat('#1d1b22', rough=.2)
    m.push((.16, -.29, Z), s=1.15); m.box((.3, .1, .2), (0, .05, 0), k, base=True); m.box((.3, .08, .025), (0, -.03, .09), k, base=True); m.box((.27, .055, .008), (0, -.036, .115), Q.white(), base=True, bev=.001); [m.box((.012, .03, .008), (-.115 + i * .026, -.026, .123), k, base=True, bev=0) for i in range(10) if i % 7 not in (2, 6)]; [m.box((.02, .02, .09), (x, -.05, 0), k, base=True) for x in (-.13, .13)]; m.pop(); return m
def bar_bell(m, z, s=1):
    m.push((0, 0, z), s=s); r = lambda x, rad, w, c: m.cyl(rad, w, (x, 0, 0), flat(c), rot=(0, 90, 0)); r(-.42, .012, .84, '#c9ced6')
    for d in (-1, 1): r(d * .3 - .02, .13, .04, '#d9483b'); r(d * .35 - .017, .1, .034, '#2f6fc4'); r(d * .39 - .012, .07, .024, '#f2b92e')
    m.pop()
def yw_gym():
    m = base(mat('#b9c2cc', var=.05)); shop(m, 'GYM 404', '#30343c', '#ff6a2c', x=0, y=.17, w=.76, d=.42, h=.4); m.box((.62, .3, .02), (0, -.25, Z), flat('#3b4048'), base=True); [m.cyl(.012, .17, (x, -.25, Z + .02), Q.dark(), bev=0) for x in (-.17, .17)]; m.push((0, -.25, Z)); bar_bell(m, .2, .72); m.pop(); return m
def tome(c, d):
    m = Model(); m.push((0, 0, Z), (0, 0, 0)); m.box((.62, .2, .8), (0, 0, 0), flat(c), base=True, bev=.02); m.box((.6, .15, .77), (.025, 0, .015), flat('#fff8e6'), base=True, bev=.004); m.box((.5, .012, .66), (0, -.102, .07), flat(d), base=True, bev=.004); m.pop(); return m
def comic(): m = tome('#e8503a', '#ffcf3f'); sign('만화', '#c22a1a', 'y', 0, -.11, Z + .4, .42, .3); return m
def econ(): m = tome('#2f9a62', '#e8f6e4'); sign('경제', '#1d6b42', 'y', 0, -.11, Z + .4, .42, .3); return m
def sci(): m = tome('#2f6fc4', '#dcecff'); sign('과학', '#1f4a8f', 'y', 0, -.11, Z + .4, .42, .3); return m
def math_(): m = tome('#7a4fc0', '#eee4ff'); sign('수학', '#51309a', 'y', 0, -.11, Z + .4, .42, .3); return m
def hero(): m = tome('#b9822a', '#fff0c8'); sign('위인', '#7a4f10', 'y', 0, -.11, Z + .4, .42, .3); return m
def barbell(): m = Model(); m.push(rot=(0, 0, 45)); bar_bell(m, Z + .3, 1.9); m.pop(); return m  # 화면에서 가로로 눕게


F = {k: globals().get(k.replace('-', '_') + ('_' if k == 'math' else '')) for k in 'yuju mangsando fish-market emart24 seven-eleven cu gs25 hanaro yw-books alpha ire hotdog bbq dominos taekwondo artclass piano kfc yongjae-park gongcha paris-baguette mcdonalds culture-park kidspang bowling daiso yw-school yw-library yw-gym comic econ sci math hero barbell yw-bus'.split()}
def letters(path, ppu, font):
    """간판 글자: 3D 글자 대신 굽고 난 그림에 그 면의 기울기로 눕혀 얹음"""
    from PIL import ImageDraw, ImageFont
    im = Image.open(path).convert('RGBA'); K = math.sqrt(.5); at = lambda x, y, z: (320 + (x + y) * K * ppu, 448 + (x - y) * K * .5 * ppu - (z - Z) * math.cos(math.radians(30)) * ppu)
    for t, col, face, x, y, z, w, h in SIGN:
        f = ImageFont.truetype(font if any(ord(c) > 0x3000 for c in t) else font.replace('.ttf', '-latin.ttf'), 200); b = f.getbbox(t); tw, th = b[2] - b[0], b[3] - b[1]; s = Image.new('RGBA', (tw + 8, th + 8)); ImageDraw.Draw(s).text((4 - b[0], 4 - b[1]), t, font=f, fill=col)
        k = min(w / tw, h / th); ux, uy = K * ppu * k, K * .5 * ppu * k * (1 if face == 'y' else -1); vy = math.cos(math.radians(30)) * ppu * k; cx, cy = at(x, y, z); ox, oy = cx - ux * s.width / 2, cy - uy * s.width / 2 - vy * s.height / 2
        q = 4; big = s.transform((640 * q, 640 * q), Image.AFFINE, (1 / ux / q, 0, -ox / ux, -uy / ux / vy / q, 1 / vy / q, (-oy + uy * ox / ux) / vy), Image.BICUBIC); im.alpha_composite(big.resize((640, 640), Image.LANCZOS))
    im.save(path)
if __name__ == '__main__':
    out = sys.argv[1]; ppu = 217 / (B * math.sqrt(2)); os.makedirs(out, exist_ok=True); font = os.environ['FONT']
    for n in sys.argv[2:] or F:
        SIGN.clear(); kit.scene(int(os.environ.get('SPP', 40))); F[n]().build(); kit.shoot(f'{out}/{n}.png', ppu, 640, 640, (0, 128.5 / ppu + Z * math.cos(math.radians(30)))); letters(f'{out}/{n}.png', ppu, font); Image.open(f'{out}/{n}.png').save(f'{out}/{n}.webp', quality=88, method=6); print(n, flush=True)
