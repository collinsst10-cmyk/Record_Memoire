"""공포맵의 임시 미니어처(사용자가 캡컷에서 만든 그림이 오면 바꿈): 모서리 넷 · SCP 격리실 · 빈 건물. 사용: python3.13 horrorart.py <start|backrooms|tales|doll|cell|house> <나온 png(1280)>
   받침 한 변 = 1, 뒤쪽 두 변 = x 가 작은 쪽(화면 왼쪽 위) · y 가 큰 쪽(오른쪽 위). 640 그림에서 받침 반너비 217 · 뒤 꼭짓점 y 340 · 앞 꼭짓점 y 557(scene.js PLOT). 모서리 이름 간판은 cornerart.py 와 같은 것(horrorsign.py)"""
import sys, math
sys.argv, (what, out) = ['x', 'none', '/tmp/none.png', '4'], sys.argv[1:3]
import os; src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'horrorboard.py')).read().split("if what == 'frame':")[0].replace('what, out = sys.argv[1:3]', 'pass')
exec(src)
el = math.radians(30); up = Vector((-1, 1, 0)).normalized() * math.sin(el) + Vector((0, 0, math.cos(el))); S.render.resolution_x = S.render.resolution_y = 1280; S.cycles.samples = 64; S.render.film_transparent = True
W2 = 640 / (434 / math.sqrt(2)); c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = W2; o = bpy.data.objects.new('c', c); S.collection.objects.link(o); S.camera = o; d = back * math.cos(el) + Vector((0, 0, math.sin(el))); o.location = d * 20 + up * ((448.5 - 320) / 640 * W2); o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
bg.inputs[0].default_value = rgb('#a9c3c8'); bg.inputs[1].default_value = .75; sun(2.2, (.86, .96, 1), (.3, -.9, 1.5), .4)
def cyl(x, y, z, r, h, m, rot=(0, 0, 0), r2=None):
    (bpy.ops.mesh.primitive_cone_add(radius1=r, radius2=r2, depth=h, vertices=40, location=(x, y, z), rotation=rot) if r2 is not None else bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=h, vertices=40, location=(x, y, z), rotation=rot)); bpy.context.object.data.materials.append(m)
def ball(x, y, z, r, m): bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=(x, y, z), segments=32, ring_count=16); bpy.context.object.data.materials.append(m); bpy.ops.object.shade_smooth()
def point(x, y, z, e, col, r=.05): d = bpy.data.lights.new('p', 'POINT'); d.energy = e; d.color = col; d.shadow_soft_size = r; o = bpy.data.objects.new('p', d); o.location = (x, y, z); S.collection.objects.link(o)
E = .53
def base(m): box(-E, -E, -.05, E, E, 0, m)
def tiles(n, m, g=.006):
    for i in range(1, n): a = -E + 2 * E * i / n; box(a - g / 2, -E, 0, a + g / 2, E, .002, m); box(-E, a - g / 2, 0, E, a + g / 2, .002, m)
con = mat('con', '#8d9a9c', .85, noise=('#7b898b', 3, .7, .95, (1, 1, 1))); seam = mat('seam', '#6b787a', .9); metal = mat('metal', '#55656a', .45, .5); black = mat('black', '#20282b', .5); white = mat('white', '#e6eeec', .6); glow = mat('glow', '#f3fffd', .3, 0, 5, '#e2fbf7'); wood = mat('wood', '#6e4f3a', .7, noise=('#5a3f2e', 5, .6, .8, (1, 6, 1)))
# 옆 칸 이름을 가리지 않게: 높은 벽은 옆 칸이 없는 쪽에만(왼쪽 모서리 = 왼쪽 위 변, 오른쪽 모서리 = 오른쪽 위 변), 아래 모서리는 전부 낮게
if what == 'start':  # 자정: 열두 시에 멈춘 시계가 선 빈 광장
    base(con); tiles(5, seam); box(-E, -E, 0, -.49, E, .07, metal); box(-E, .49, 0, E, E, .07, metal); box(-E, -.4, .07, -.5, .4, .078, glow); box(-.4, .5, .07, .4, E, .078, glow)
    box(-.42, .4, 0, -.4 + .016, .424, .62, metal); cyl(-.4, .385, .7, .17, .06, black, (math.pi / 2, 0, math.pi / 4)); r2 = Vector((1, -1, 0)).normalized(); q = Vector((-.4, .385, .7)) + r2 * .034; cyl(q.x, q.y, .7, .15, .01, glow, (math.pi / 2, 0, math.pi / 4))
    for w, h in ((.011, .125), (.017, .085)): bpy.ops.mesh.primitive_cube_add(size=1, location=(q.x + r2.x * .01, q.y + r2.y * .01, .7 + h / 2), rotation=(0, 0, math.pi / 4)); bpy.context.object.scale = (w, .008, h); bpy.context.object.data.materials.append(black)
    point(-.2, .2, .5, 5, (.85, 1, 1), .1); box(-.36, -.3, .05, -.28, .0, .065, wood); box(-.35, -.27, 0, -.29, -.25, .05, metal); box(-.35, -.05, 0, -.29, -.03, .05, metal)
elif what == 'backrooms':  # 백룸: 노란 벽과 형광등
    yel = mat('yel', '#d3c168', .85, noise=('#c6b257', 4, .8, .9, (1, 1, 6))); rug = mat('rug', '#a99a58', .95, noise=('#98894b', 9, .9, 1, (1, 1, 1))); skirt = mat('skirt', '#8c7e44', .8); hole = mat('hole', '#2a2617', .9)
    base(rug); H = .46; box(-E, -E, 0, -E + .05, E, H, yel); box(-E + .05, -E, 0, -E + .056, E, .035, skirt); box(-E, E - .05, 0, E, E, .1, yel); box(-E, E - .056, 0, E, E - .05, .035, skirt)
    box(-.48, .2, 0, -.2, .25, H, yel); box(-.48, .194, 0, -.2, .2, .035, skirt); box(-.48, -.22, 0, -.3, -.17, H, yel)
    for a in (-.46, -.1, .3): box(-E + .05, a, 0, -E + .058, a + .16, .34, hole)
    for a in (-.13, .0): box(-E + .05, a, H - .03, -E + .062, a + .2, H - .012, glow)
    point(-.2, -.1, .5, 3, (1, .95, .65), .2)
elif what == 'tales':  # 심야괴담회: 커튼 앞 이야기하는 자리
    cur = mat('cur', '#7c2f3c', .9); fl = mat('fl', '#5d4a41', .55, noise=('#4d3c35', 4, .45, .7, (1, 8, 1))); base(fl)
    for k in range(26): a = -.5 + k * .04; cyl(-.5, a, .2, .024, .4, cur); cyl(a, .5, .2, .024, .4, cur)
    box(-E, -E, .4, -.47, E, .425, wood); box(-E, .47, .4, E, E, .425, wood); box(-.44, .14, 0, -.14, .44, .05, wood)
    cyl(-.29, .29, .13, .07, .16, wood); cyl(-.29, .29, .215, .1, .015, wood); cyl(-.29, .29, .26, .012, .07, white); ball(-.29, .29, .305, .014, mat('fire', '#ffd98a', .4, 0, 20, '#ffcf70')); point(-.29, .25, .36, 3.4, (1, .78, .45), .03)
    def chair(x, y): box(x - .05, y - .05, .09, x + .05, y + .05, .11, black); box(x - .05, y + .04, .11, x + .05, y + .05, .24, black); [box(x + i - .006, y + j - .006, 0, x + i + .006, y + j + .006, .09, metal) for i in (-.043, .043) for j in (-.043, .043)]
    for x in (.02, .18, .34): chair(x, .38)
    for y in (-.1, -.28): box(-.44, y - .05, .09, -.34, y + .05, .11, black); box(-.45, y - .05, .11, -.44, y + .05, .24, black); [box(-.39 + i - .006, y + j - .006, 0, -.39 + i + .006, y + j + .006, .09, metal) for i in (-.043, .043) for j in (-.043, .043)]
elif what == 'doll':  # 저주 인형: 진열장과 빈 자리 하나
    base(mat('pl', '#7d7068', .7, noise=('#6b5f58', 4, .6, .8, (8, 1, 1)))); skin = mat('skin', '#f0e4d6', .5); hair = mat('hair', '#2b2422', .6); ds = [mat('d%d' % i, c, .8) for i, c in enumerate(('#b04a52', '#5f7fa6', '#d8cfc0', '#7f9a72'))]
    def doll(x, y, z, m, k=1): cyl(x, y, z + .045 * k, .045 * k, .09 * k, m, r2=.014 * k); ball(x, y, z + .112 * k, .03 * k, skin); ball(x - .006 * k, y + .006 * k, z + .12 * k, .031 * k, hair); [cyl(x + sx * .011 * k + .018 * k, y - .024 * k + sx * .0, z + .112 * k, .004 * k, .004, hair, (math.pi / 2, 0, .7)) for sx in (-1, 1)]
    box(-.48, .5, 0, .5, .52, .52, wood); box(-.5, .34, 0, -.48, .52, .52, wood); box(.48, .34, 0, .5, .52, .52, wood); box(-E, -.5, 0, -.49, .3, .07, wood)
    for z in (0, .25, .5): box(-.48, .34, z, .48, .52, z + .018, wood)
    for j, z in enumerate((.018, .268)):
        for k in range(5):
            if (j, k) != (1, 2): doll(-.37 + k * .185, .42, z, ds[(j * 2 + k + 1) % 4], 1.35)
    spot(.05, -.05, 1, 30, (.9, 1, 1), .5)
elif what == 'cell':  # SCP 격리실
    base(con); tiles(4, seam); box(-.42, -.3, 0, .3, .42, .5, mat('cw', '#97a5a7', .75), .012); box(-.45, -.33, .5, .33, .45, .55, metal); hz = mat('hz', '#e2b63a', .7)
    cyl(.3, .06, .24, .17, .04, metal, (0, math.pi / 2, 0)); cyl(.325, .06, .24, .135, .03, mat('door', '#b9c5c6', .35, .5), (0, math.pi / 2, 0)); [box(.34, .06 - .09, .235, .352, .06 + .09, .245, black) if k == 0 else box(.34, .055, .15, .352, .065, .33, black) for k in (0, 1)]
    for k in range(6): box(-.4 + k * .12, -.304, .03, -.34 + k * .12, -.3, .08, hz)
    box(-.16, -.306, .2, .08, -.3, .38, mat('win', '#1c2a2e', .15)); box(-.2, -.35, .42, -.1, -.3, .46, glow); cyl(-.25, .3, .63, .05, .16, metal); point(.5, .06, .5, 3, (.8, 1, .97))
else:  # 빈 건물(땅 미니어처가 오기 전)
    base(con); tiles(4, seam); w = mat('hw', '#a3adab', .85); dk = mat('hg', '#1d2a2e', .2); lit = mat('hl', '#ffe6a8', .5, 0, 3, '#ffdc90'); box(-.44, -.28, 0, .26, .44, .56, w); box(-.47, -.31, .56, .29, .47, .6, metal); box(-.34, .1, .6, -.1, .34, .72, w)
    for f in range(3):
        for k in range(3): box(.26, -.2 + k * .2, .08 + f * .17, .264, -.07 + k * .2, .19 + f * .17, lit if (f, k) == (2, 1) else dk); box(-.37 + k * .21, -.284, .08 + f * .17, -.24 + k * .21, -.28, .19 + f * .17, dk)
S.render.filepath = out; bpy.ops.render.render(write_still=True)
