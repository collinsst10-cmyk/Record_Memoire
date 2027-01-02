"""공포맵의 작은 건물 셋(임시, 캡컷 그림이 오면 바꿈): 1 소문 = 벽보 붙은 창고 · 2 목격담 = 창 하나에 불 켜진 이층집 · 3 영상 = 감시 카메라와 안테나가 선 삼층 건물
   사용: python3.13 horrorhouse.py <1|2|3> <자리 색 #rrggbb> <나온 png(1280)>   받침 없음 · 바닥 가운데 = 640 그림의 (320, 448). 시점과 빛은 horrorart.py 그대로"""
import sys, os
lv, tint, dst = int(sys.argv[1]), sys.argv[2], sys.argv[3]; sys.argv = ['x', 'house', dst]
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'horrorart.py')).read().split("if what == 'start':")[0]; __file__ = os.path.abspath(__file__); exec(src)
S.cycles.samples = 48
wall = mat('w', '#a9b3ae', .9, noise=('#7f8b88', 5, .8, .95, (1, 1, .25))); roof = mat('rf', tint, .75); dk = mat('dk', '#131c1f', .25); lit = mat('lit', '#ffe6a8', .5, 0, 4, '#ffd98a'); paper = mat('pa', '#ece7d3', .9); rim = mat('rim', '#4b585b', .8)
def win(x, y, z, m=dk, w=.1, h=.1, side=0): # side 0 = 왼쪽 아래 벽(-y) · 1 = 오른쪽 아래 벽(+x)
    if side: box(x, y - w / 2 - .012, z - .012, x + .004, y + w / 2 + .012, z + h + .012, rim); box(x, y - w / 2, z, x + .008, y + w / 2, z + h, m)
    else: box(x - w / 2 - .012, y - .004, z - .012, x + w / 2 + .012, y, z + h + .012, rim); box(x - w / 2, y - .008, z, x + w / 2, y, z + h, m)
def gable(a, b, c, d, z, h, m, o=.035):  # 박공지붕: 용마루는 x 방향
    a -= o; b -= o; c += o; d += o; v = [(a, b, z), (c, b, z), (c, d, z), (a, d, z), (a, (b + d) / 2, z + h), (c, (b + d) / 2, z + h)]
    me = bpy.data.meshes.new('g'); me.from_pydata(v, [], [(0, 1, 5, 4), (2, 3, 4, 5), (1, 2, 5), (3, 0, 4), (0, 3, 2, 1)]); me.materials.append(m); me.update(); ob = bpy.data.objects.new('g', me); S.collection.objects.link(ob); sol = ob.modifiers.new('s', 'SOLIDIFY'); sol.thickness = .02
if lv == 1:
    a, b, c, d, h = -.27, -.22, .25, .22, .27; box(a, b, 0, c, d, h, wall); gable(a, b, c, d, h, .17, roof); box(a + .1, b - .008, 0, a + .24, b, .2, dk); box(a + .09, b - .012, .2, a + .25, b, .215, rim)
    for x, z, t in ((.02, .13, .07), (.1, .11, .06), (.17, .15, .06), (.06, .05, .05)): box(x, b - .006, z, x + t, b, z + t * 1.3, paper)
    for y, z in ((-.08, .13), (.02, .09), (.1, .14)): box(c, y, z, c + .006, y + .06, z + .08, paper)
elif lv == 2:
    a, b, c, d = -.26, -.25, .25, .25; box(a, b, 0, c, d, .52, wall, .006); box(a - .015, b - .015, .255, c + .015, d + .015, .275, rim); gable(a, b, c, d, .52, .2, roof); box(-.14, .08, .6, -.06, .16, .8, rim)
    box(-.06, b - .01, 0, .06, b, .18, dk); win(-.16, b, .1); win(.16, b, .1); win(-.16, b, .35); win(.0, b, .35); win(.16, b, .35)
    for y in (-.13, .03, .17): win(c, y, .1, side=1); win(c, y, .35, lit if y == .03 else dk, side=1)
    point(c + .12, .03, .42, .8, (1, .8, .45), .04); box(c, .0, .36, c + .01, .055, .455, dk)  # 불 켜진 창에 선 것
else:
    a, b, c, d = -.29, -.27, .28, .27; box(a, b, 0, c, d, .74, wall, .006); box(a - .02, b - .02, .74, c + .02, d + .02, .8, roof); box(a + .02, b + .02, .8, c - .02, d - .02, .802, con)
    for f in range(3):
        for k in range(4): win(-.21 + k * .14, b, .1 + f * .22, lit if (f, k) in ((2, 1), (1, 3)) else dk, .085, .11)
        for k in range(3): win(c, -.17 + k * .17, .1 + f * .22, lit if (f, k) == (2, 2) else dk, .09, .11, 1)
    box(-.16, .02, .8, .02, .2, .9, wall); cyl(-.07, .11, 1.06, .008, .32, metal); [box(-.07 - w, .106, z, -.07 + w, .114, z + .01, metal) for w, z in ((.09, 1.16), (.065, 1.1), (.045, 1.2))]
    cyl(.17, -.16, .87, .012, .14, metal); box(.12, -.25, .93, .2, -.13, .98, paper); cyl(.16, -.262, .955, .022, .03, black, (math.pi / 2, 0, 0)); point(0, -.5, .5, .6, (1, .85, .6), .1)
S.render.filepath = dst; bpy.ops.render.render(write_still=True)
