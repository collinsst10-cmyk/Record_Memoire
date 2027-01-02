"""공포맵의 판 틀(가운데 바닥까지) · 바깥 배경 그리기. 사용: python3.13 horrorboard.py <frame|outer> <나온 png> [표본 수]
칸 단위 = 게임판의 한 칸(scene.js 와 같은 기울기: 45도 방향 · 35도 내려다봄). 판의 가운데 = (0,0), 게임판 테두리와 모든 벽 · 길이 평행
frame: 2720x1530, 1칸 = 117px, 가운데 (1360, 734), 바탕 투명 → board/hz-base.webp
outer: 2720x1530, 그림 너비 = 26칸, 가운데 = 세로 7.45/14.625 → board/hz-outer.webp. 건물은 위쪽 두 모서리에만(돈 · 현황판 · 단추 자리를 비움)
사용자가 캡컷에서 만든 그림이 오면 같은 크기 · 자리로 바꿔 넣음"""
import sys, math, random
import bpy
from mathutils import Vector
what, out = sys.argv[1:3]; spp = int(sys.argv[3]) if len(sys.argv) > 3 else 96
random.seed(4)
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene
def rgb(h): return tuple(((int(h[i:i + 2], 16) / 255) ** 2.2) for i in (1, 3, 5)) + (1,)
def mat(name, col, rough=.7, metal=0, emit=0, ecol=None, noise=None):
    m = bpy.data.materials.new(name); m.use_nodes = True; n = m.node_tree.nodes; l = m.node_tree.links; b = n['Principled BSDF']
    b.inputs['Base Color'].default_value = rgb(col); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if emit: b.inputs['Emission Color'].default_value = rgb(ecol or col); b.inputs['Emission Strength'].default_value = emit
    if noise:  # (다른 색, 크기, 거칠기 낮은 쪽, 거칠기 높은 쪽, 늘임)
        c2, sc, r0, r1, st = noise; tc = n.new('ShaderNodeTexCoord'); mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = st; l.new(tc.outputs['Object'], mp.inputs['Vector'])
        t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = sc; t.inputs['Detail'].default_value = 8; t.inputs['Roughness'].default_value = .62; l.new(mp.outputs['Vector'], t.inputs['Vector'])
        r = n.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .36; r.color_ramp.elements[1].position = .66; r.color_ramp.elements[0].color = rgb(col); r.color_ramp.elements[1].color = rgb(c2); l.new(t.outputs['Fac'], r.inputs['Fac']); l.new(r.outputs['Color'], b.inputs['Base Color'])
        k = n.new('ShaderNodeMapRange'); k.inputs['From Min'].default_value = .38; k.inputs['From Max'].default_value = .62; k.inputs['To Min'].default_value = r0; k.inputs['To Max'].default_value = r1; l.new(t.outputs['Fac'], k.inputs['Value']); l.new(k.outputs['Result'], b.inputs['Roughness'])
    return m
def box(x0, y0, z0, x1, y1, z1, m, bev=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)); o = bpy.context.object; o.scale = (abs(x1 - x0), abs(y1 - y0), abs(z1 - z0)); bpy.ops.object.transform_apply(scale=True)
    o.data.materials.append(m)
    if bev: b = o.modifiers.new('b', 'BEVEL'); b.width = bev; b.segments = 3
    return o
def spot(x, y, z, e, col, size=2.2, r=.15, aim=None):
    d = bpy.data.lights.new('s', 'SPOT'); d.energy = e; d.color = col; d.spot_size = size; d.spot_blend = 1; d.shadow_soft_size = r; o = bpy.data.objects.new('s', d); o.location = (x, y, z); S.collection.objects.link(o)
    if aim: o.rotation_euler = (Vector(aim) - o.location).to_track_quat('-Z', 'Y').to_euler()
def sun(e, col, frm, ang=.3):
    d = bpy.data.lights.new('u', 'SUN'); d.energy = e; d.color = col; d.angle = ang; o = bpy.data.objects.new('u', d); o.rotation_euler = (-Vector(frm)).to_track_quat('-Z', 'Y').to_euler(); S.collection.objects.link(o)
el = math.radians(35); r = Vector((1, 1, 0)).normalized(); back = Vector((1, -1, 0)).normalized()  # 화면 오른쪽 · 보는 사람 쪽
up = Vector((-1, 1, 0)).normalized() * math.sin(el) + Vector((0, 0, math.cos(el)))
def camera(width, px, py):  # 그림의 (px, py) 비율 자리에 판의 가운데가 오게
    c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = width; c.clip_end = 200; o = bpy.data.objects.new('c', c); S.collection.objects.link(o); S.camera = o
    d = back * math.cos(el) + Vector((0, 0, math.sin(el))); h = width * 1530 / 2720
    o.location = d * 60 + r * (.5 - px) * width + up * (py - .5) * h; o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
S.render.engine = 'CYCLES'; S.cycles.samples = spp; S.cycles.use_denoising = True; S.render.resolution_x, S.render.resolution_y = 2720, 1530; S.view_settings.view_transform = 'Standard'; S.render.image_settings.color_mode = 'RGBA'
W = bpy.data.worlds.new('w'); S.world = W; W.use_nodes = True; bg = W.node_tree.nodes['Background']
COLD = (.72, .92, 1)

if what == 'frame':
    camera(2720 / 117, .5, 734 / 1530); S.render.film_transparent = True; bg.inputs[0].default_value = rgb('#7f9aa0'); bg.inputs[1].default_value = .55; sun(1.9, COLD, (-.9, .35, 1.1), .5)
    E, I, D = 6.9, 6.46, .7  # 바깥 · 안쪽 · 두께
    steel = mat('steel', '#8a9ea0', .5, .25, noise=('#6f8487', 2.2, .4, .65, (1, 1, 1))); edge = mat('edge', '#e2eae4', .5, 0, .25); floor = mat('floor', '#33464b', .85, noise=('#2d3e43', 1.6, .7, .9, (1, 1, 1)))
    box(-E, -E, -D, E, E, 0, steel, .07); g = .035
    for a in (I + .02, E - .07):  # 위쪽의 가는 밝은 선 둘
        for s in (-1, 1): box(-a, s * a - g / 2, 0, a, s * a + g / 2, .012, edge); box(s * a - g / 2, -a, 0, s * a + g / 2, a, .012, edge)
    C = 4.5; box(-I, -I, -.01, I, I, .008, mat('groove', '#101a1d', .8)); box(-C - .04, -C - .04, 0, C + .04, C + .04, .014, edge); box(-C, -C, 0, C, C, .02, floor)
    # 앞쪽 두 옆면의 작은 등(하나는 꺼짐)
    on, off = mat('on', '#dff5f2', .3, 0, 3.2, '#d8f4f0'), mat('off', '#1a2528', .5); rim = mat('rim', '#54686c', .4, .6)
    for k in range(9):
        a = -5.6 + k * 1.4
        for s, (x, y) in enumerate(((a, -E), (E, a))):
            for rad, dep, m in ((.1, .03, rim), (.065, .05, off if (s, k) == (1, 2) else on)):
                bpy.ops.mesh.primitive_cylinder_add(radius=rad, depth=dep * 2, vertices=40, location=(x, y, -.33), rotation=(math.pi / 2, 0, 0) if s == 0 else (0, math.pi / 2, 0)); bpy.context.object.data.materials.append(m)
    spot(0, 0, 7, 1500, COLD, .5, .5)  # 가운데 손전등 빛 같은 둥근 빛
    # 왼쪽 아래(화면)에서 걸어와 빛 한가운데에서 끊긴 젖은 발자국
    wet = mat('wet', '#182326', .12); d = Vector((.0, 1, 0)); 
    for k in range(9):
        p = Vector((-.05, -4.1, 0)) + d * k * .5; s = 1 if k % 2 else -1; p.x += s * .17
        for dx, dy, rx, ry in ((0, .1, .085, .12), (.0, -.12, .062, .075)):
            bpy.ops.mesh.primitive_cylinder_add(radius=1, depth=.004, vertices=40, location=(p.x + dx, p.y + dy, .024)); o = bpy.context.object; o.scale = (rx, ry, 1); o.data.materials.append(wet)
else:
    camera(26, .5, 7.45 / 14.625); S.render.film_transparent = False; bg.inputs[0].default_value = rgb('#5f8088'); bg.inputs[1].default_value = .42; sun(.55, (.6, .82, 1), (-.5, .9, 1.2), .6)
    ground = mat('asphalt', '#3d545b', .7, noise=('#384e55', .9, .5, .75, (1, 1, 1))); box(-40, -40, -.2, 40, 40, 0, ground)
    wall = [mat('w%d' % i, c, .8) for i, c in enumerate(('#7c9095', '#6d8287', '#87999b'))]; slab = mat('slab', '#9aaaab', .7); dark = mat('glass', '#16242a', .15); lit = mat('lit', '#ffe9b0', .5, 0, 5, '#ffdf94'); stair = mat('stair', '#bfe9e6', .5, 0, 1.1, '#a9dcd9'); roof = mat('roof', '#4a5d62', .9)
    curb = mat('curb', '#8fa0a2', .8); road = mat('road', '#26343a', .5, noise=('#1f2c32', .8, .2, .5, (1, 1, 1))); line = mat('line', '#c9d2ce', .7); pole = mat('pole', '#55676b', .5, .5); lamp = mat('lamp', '#f2fffd', .3, 0, 14, '#dffaf6'); dead = mat('dead', '#39484c', .5); leaf = mat('leaf', '#2b4442', .95, noise=('#1d3231', 2, .9, .95, (1, 1, 1)))
    def flat(x, y0, y1, floors, deep=1.1, only=None, w=wall[0]):  # 복도식 아파트: 앞면이 판 쪽(+x)을 봄
        h = floors * .34; box(x - deep, y0, 0, x, y1, h, w); box(x - deep - .05, y0 - .05, h, x + .05, y1 + .05, h + .09, roof); n = round((y1 - y0) / .5); st = (y1 - y0) / n
        box(x - deep * .75, y0 + .5, h, x - deep * .25, y0 + 1.1, h + .42, w); box(x - deep * .8, y1 - 1.3, h, x - deep * .2, y1 - .8, h + .36, roof)
        for f in range(floors):
            z = f * .34; box(x, y0, z + .3, x + .1, y1, z + .345, slab); box(x + .07, y0, z + .0, x + .1, y1, z + .12, slab)
            for k in range(n):
                a = y0 + k * st
                if k == n // 2: box(x, a + st * .36, z + .13, x + .012, a + st * .64, z + .28, stair if (f * 7 + floors) % 5 else dark); continue
                box(x, a + st * .14, z + .1, x + .012, a + st * .86, z + .285, lit if only == (f, k) else dark)
            for k in range(3): box(x - deep * (.24 + .28 * k), y0 - .012, z + .12, x - deep * (.1 + .28 * k), y0, z + .27, dark)
    flat(-12.9, -3.9, 1.3, 8, only=(5, 7)); flat(-13.3, 2.3, 6.2, 6, w=wall[1]); flat(-15.6, -1.6, 2.6, 11, w=wall[2]); flat(-16.1, 3.6, 7.4, 9, w=wall[0])
    box(-12.62, -6, 0, -12.5, 7, .05, curb)  # 단지 앞 낮은 연석
    for k in range(9): box(-12.5, -4.6 + k * .62, .002, -11.9, -4.57 + k * .62, .006, line) if k < 0 else None
    def post(x, y, on=True, dx=0, dy=-.5):
        box(x - .025, y - .025, 0, x + .025, y + .025, 1.7, pole); box(min(x, x + dx) - .02, min(y, y + dy) - .02, 1.68, max(x, x + dx) + .02, max(y, y + dy) + .02, 1.72, pole); box(x + dx - .09, y + dy - .16, 1.64, x + dx + .09, y + dy + .06, 1.69, lamp if on else dead)
        if on: spot(x + dx, y + dy, 1.6, 150, (.8, .96, 1), 2.3)
    box(-11, 13.0, .001, 14, 14.5, .012, road)  # 판과 나란한 빈 길
    for y in (12.9, 14.5): box(-11, y, 0, 14, y + .1, .07, curb)
    for k in range(18): box(-10.6 + k * 1.3, 13.73, .012, -10 + k * 1.3, 13.79, .016, line)
    for k, x in enumerate((-5.1, -2.2, .7, 3.6, 6.5)): post(x, 14.75, k != 3)
    post(-12.2, -2.2, True, .4, 0); post(-12.2, 2.1, True, .4, 0)
    random.seed(7)
    for k in range(34):  # 길 뒤의 나무
        x = -7 + random.random() * 14; y = 15.4 + random.random() * 2.6; s = .42 + random.random() * .3
        box(x - .04, y - .04, 0, x + .04, y + .04, .6, pole); bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=4, radius=s, location=(x, y, .5 + s)); o = bpy.context.object; o.scale.z = 1.25; o.data.materials.append(leaf); t = bpy.data.textures.new('t', 'CLOUDS'); t.noise_scale = .22; d = o.modifiers.new('d', 'DISPLACE'); d.texture = t; d.strength = .28
S.render.filepath = out; bpy.ops.render.render(write_still=True)
