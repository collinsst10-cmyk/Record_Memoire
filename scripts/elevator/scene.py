"""심야 승강기 — 복도 · 엘리베이터 안을 Blender(bpy)로 구움
  python scripts/elevator/scene.py <결과 폴더> <hall|ruin|cab|doors> [표본 수] [px/m] [등 번호]
좌표(m): 문 가운데 바닥이 (0,0,0), 복도는 +y, 눈은 y=-EYE_D 높이 EYE_H. 결과는 문 평면을 px/m 로 편 그림이라 게임(js/stage.js)이 같은 값을 씀.
복도는 등마다 한 장씩(등을 따로 깜빡이게) — 게임이 더해서 그림. 밝기는 제곱근으로 저장."""
import bpy, sys, math, random, os
import numpy as np
out, what = sys.argv[1], sys.argv[2]
SPP = int(sys.argv[3]) if len(sys.argv) > 3 else 64
PPM = float(sys.argv[4]) if len(sys.argv) > 4 else 700
ONLY = [int(v) for v in sys.argv[5].split(",")] if len(sys.argv) > 5 else None
EYE_D, EYE_H = 1.9, 1.5
DW, DH = 1.3, 2.15                      # 문 너비 · 높이
LAMPS = [1.9, 5.1, 8.3, 11.5, 14.7]     # 복도 등의 y
W, H, L = 2.4, 2.6, 18.0                # 복도 너비 · 높이 · 길이
random.seed(4)
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene
S.render.engine = "CYCLES"; S.cycles.samples = SPP; S.cycles.use_denoising = True
S.cycles.max_bounces = 6; S.cycles.sample_clamp_indirect = 3; S.render.threads_mode = "AUTO"
S.view_settings.view_transform = "Raw"
w = bpy.data.worlds.new("w"); S.world = w; w.use_nodes = True
w.node_tree.nodes["Background"].inputs[0].default_value = (0, 0, 0, 1)

def mat(name, base, rough=.6, metal=0, dirt=0, peel=None, scale=2.0, tile=None, bump=.0, streak=0, coat=0):
    """때(dirt) · 벗겨짐(peel=속 색) · 타일(tile=(색, 크기)) · 흘러내린 자국(streak)"""
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; n = nt.nodes; k = nt.links; b = n["Principled BSDF"]
    b.inputs["Roughness"].default_value = rough; b.inputs["Metallic"].default_value = metal
    tc = n.new("ShaderNodeTexCoord").outputs["Object"]
    col = n.new("ShaderNodeRGB"); col.outputs[0].default_value = (*base, 1); c = col.outputs[0]
    hgt = None
    def noise(sc, det=8, vec=None, dist=0):
        t = n.new("ShaderNodeTexNoise"); t.inputs["Scale"].default_value = sc; t.inputs["Detail"].default_value = det
        t.inputs["Distortion"].default_value = dist
        k.new(vec or tc, t.inputs["Vector"]); return t.outputs["Fac"]
    def ramp(v, a, z):
        r = n.new("ShaderNodeMapRange"); r.inputs["From Min"].default_value = a; r.inputs["From Max"].default_value = z
        k.new(v, r.inputs["Value"]); return r.outputs[0]
    def mix(f, a, bb):
        x = n.new("ShaderNodeMix"); x.data_type = "RGBA"
        if isinstance(f, float): x.inputs[0].default_value = f
        else: k.new(f, x.inputs[0])
        k.new(a, x.inputs[6])
        if isinstance(bb, tuple): x.inputs[7].default_value = (*bb, 1)
        else: k.new(bb, x.inputs[7])
        return x.outputs[2]
    def mul(a, z):
        x = n.new("ShaderNodeMath"); x.operation = "MULTIPLY"; k.new(a, x.inputs[0])
        if isinstance(z, (int, float)): x.inputs[1].default_value = z
        else: k.new(z, x.inputs[1])
        return x.outputs[0]
    if tile:
        ch = n.new("ShaderNodeTexChecker"); ch.inputs["Scale"].default_value = 1 / tile[1]
        off = n.new("ShaderNodeVectorMath"); off.operation = "ADD"; off.inputs[1].default_value = (.003, .003, .013); k.new(tc, off.inputs[0])
        k.new(off.outputs[0], ch.inputs["Vector"]); c = mix(ch.outputs["Fac"], c, tile[0])
    if peel:
        p = ramp(noise(scale * .55, 10, dist=.6), .565, .58)
        c = mix(p, c, peel); hgt = p
    if streak:
        mp = n.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (5, 5, .35); k.new(tc, mp.inputs[0])
        c = mix(mul(ramp(noise(1.6, 6, mp.outputs[0]), .48, .75), streak), c, (.035, .026, .016))
    if dirt:
        c = mix(mul(ramp(noise(scale, 9), .42, .72), dirt), c, (.03, .025, .018))
        r = n.new("ShaderNodeMapRange"); r.inputs["To Min"].default_value = rough; r.inputs["To Max"].default_value = min(1, rough + .4)
        k.new(ramp(noise(scale * 1.7, 9), .4, .7), r.inputs[0]); k.new(r.outputs[0], b.inputs["Roughness"])
    k.new(c, b.inputs["Base Color"])
    if bump or hgt:
        bp = n.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = max(bump, .35 if hgt else 0); bp.inputs["Distance"].default_value = .01
        if hgt: bp.invert = True
        k.new(hgt or noise(scale * 14, 4), bp.inputs["Height"]); k.new(bp.outputs[0], b.inputs["Normal"])
    b.inputs["Coat Weight"].default_value = coat
    return m

def emit(name, col, power):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (0, 0, 0, 1); b.inputs["Emission Color"].default_value = (*col, 1); b.inputs["Emission Strength"].default_value = power
    return m

def box(x, y, z, sx, sy, sz, m, bev=0, rot=(0, 0, 0)):
    """가운데 (x, y) · 바닥 z · 크기"""
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z + sz / 2), rotation=rot)
    o = bpy.context.object; o.scale = (sx, sy, sz); bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    o.data.materials.append(m)
    if bev:
        d = o.modifiers.new("b", "BEVEL"); d.width = bev; d.segments = 2
    return o

def cyl(x, y, z, r, h, m, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=h, location=(x, y, z), rotation=rot, vertices=24)
    o = bpy.context.object; o.data.materials.append(m)
    if h > r * 2: bpy.ops.object.shade_smooth()
    return o

def text(s, x, y, z, size, m, rot, align="CENTER"):
    c = bpy.data.curves.new("t", "FONT"); c.body = s; c.size = size; c.align_x = align; c.align_y = "CENTER"; c.extrude = .001
    c.font = FONT
    o = bpy.data.objects.new("t", c); o.location = (x, y, z); o.rotation_euler = rot; o.data.materials.append(m); S.collection.objects.link(o); return o
FONT = bpy.data.fonts.load(os.environ["EV_FONT"])

def shoot(x0, x1, z0, z1, path, alpha=False):
    """문 평면의 사각형 [x0,x1]×[z0,z1] 을 그대로 찍음"""
    c = bpy.data.cameras.new("c"); o = bpy.data.objects.new("c", c); S.collection.objects.link(o); S.camera = o
    o.location = (0, -EYE_D, EYE_H); o.rotation_euler = (math.pi / 2, 0, 0)
    ww, hh = x1 - x0, z1 - z0; m = max(ww, hh)
    c.sensor_width = 36; c.lens = 36 * EYE_D / m; c.clip_start = .05
    c.shift_x = (x0 + x1) / 2 / m; c.shift_y = ((z0 + z1) / 2 - EYE_H) / m
    S.render.resolution_x = round(ww * PPM); S.render.resolution_y = round(hh * PPM)
    S.render.film_transparent = alpha
    f = S.render.image_settings; f.file_format = "OPEN_EXR"; f.color_depth = "16"; f.color_mode = "RGBA"
    S.render.filepath = path; bpy.ops.render.render(write_still=True)

def corridor(ruin):
    if ruin:
        up = mat("up", (.34, .32, .25), .85, dirt=.9, peel=(.13, .1, .075), scale=2.6, streak=.95)
        lo = mat("lo", (.10, .14, .11), .5, dirt=.95, peel=(.2, .17, .13), scale=3.2, streak=.8)
        fl = mat("fl", (.17, .155, .13), .16, dirt=.9, scale=2.2, tile=((.03, .03, .028), .3), bump=.12)
        ce = mat("ce", (.3, .28, .22), .9, dirt=.95, peel=(.05, .045, .04), scale=1.8)
        dr = mat("dr", (.16, .13, .10), .45, .3, dirt=.95, scale=5, streak=.9)
    else:
        up = mat("up", (.52, .52, .45), .8, dirt=.5, peel=(.3, .27, .21), scale=1.7, streak=.6)
        lo = mat("lo", (.13, .23, .19), .4, dirt=.6, peel=(.38, .36, .3), scale=2.1, streak=.45)
        fl = mat("fl", (.36, .34, .29), .14, dirt=.6, scale=1.8, tile=((.045, .05, .047), .3), bump=.08)
        ce = mat("ce", (.42, .41, .36), .9, dirt=.7, scale=1.4)
        dr = mat("dr", (.17, .25, .25), .38, .35, dirt=.6, scale=4, streak=.5)
    tr = mat("tr", (.1, .1, .09), .5, .6, dirt=.7, scale=6); dark = mat("dk", (.012, .012, .012), .6)
    met = mat("met", (.45, .43, .38), .35, 1, dirt=.7, scale=9)
    y0 = .22; cy = y0 + L / 2
    box(0, .1, -.1, W, .24, .1, met)                                     # 문턱
    box(0, cy, -.1, W, L, .1, fl); box(0, cy, H, W, L, .1, ce)
    for s in (-1, 1):
        box(s * (W / 2 + .05), cy, 0, .1, L, 1.12, lo); box(s * (W / 2 + .05), cy, 1.12, .1, L, H - 1.12, up)
        box(s * (W / 2 - .004), cy, 1.1, .02, L, .035, tr); box(s * (W / 2 - .008), cy, 0, .024, L, .11, tr)
    # 끝 벽 — 비상구
    box(0, y0 + L, 0, W, .1, H, up); box(0, y0 + L - .07, 0, 1.0, .06, 2.1, dr, .01); box(0, y0 + L - .12, 1.0, .8, .04, .05, met)
    # 옆집 문
    no = 1; doors = [(1, 3.3), (-1, 3.7), (1, 6.7), (-1, 7.0), (1, 9.9), (-1, 10.3), (1, 13.2), (-1, 13.5)]
    for s, y in doors:
        x = s * (W / 2)
        box(x, y, 0, .09, 1.12, 2.14, tr, .008)
        ajar = ruin and no in (2, 5)
        if ajar:
            box(x - s * .02, y, .01, .1, .95, 2.07, dark)
            d = box(x - s * .3, y - .28, .01, .045, .86, 2.06, dr, .008, rot=(0, 0, s * .62))
        else:
            box(x - s * .036, y, .01, .045, .98, 2.07, dr, .008)
            for z in (.28, 1.2): box(x - s * .06, y, z, .012, .72, .74 if z < 1 else .66, dr, .012)
            cyl(x - s * .1, y - .38, 1.02, .025, .09, met, (0, math.pi / 2, 0)); cyl(x - s * .13, y - .33, 1.02, .014, .13, met, (math.pi / 2, 0, 0))
            cyl(x - s * .064, y, 1.52, .014, .02, met, (0, math.pi / 2, 0)); box(x - s * .064, y, .92, .012, .26, .05, met, .003)
        box(x - s * .012, y - .78, 1.38, .03, .1, .15, met, .004)          # 초인종
        text(f"{no:02d}", x - s * .068, y, 1.72, .13, met, (math.pi / 2, 0, -s * math.pi / 2)); no += 1
    # 천장 배관 · 등 틀
    for x, r in ((-.98, .045), (-.86, .028), (1.02, .035)):
        cyl(x, cy, H - .12, r, L, tr, (math.pi / 2, 0, 0))
        for i in range(9): box(x, 1 + i * 2, H - .17, r * 2.6, .05, .17, tr)
    # 소화기 · 상자 · 신문 · 우산꽂이
    red = mat("red", (.32, .02, .015), .3, dirt=.6, scale=9)
    cyl(-W / 2 + .14, 5.35, .25, .075, .42, red); cyl(-W / 2 + .14, 5.35, .5, .03, .1, dark)
    card = mat("card", (.3, .19, .1), .9, dirt=.6, scale=5); paper = mat("pp", (.5, .48, .4), .9, dirt=.5, scale=9)
    box(W / 2 - .24, 8.5, 0, .42, .5, .36, card, .004, (0, 0, .12)); box(W / 2 - .2, 8.45, .36, .3, .34, .24, card, .004, (0, 0, -.2))
    for i in range(16 if ruin else 4):
        x = random.uniform(-1, 1) if ruin else random.choice([-1, 1]) * random.uniform(.75, 1.05)
        box(x, random.uniform(1, 14), .001, .21, .29, .002, paper, 0, (0, 0, random.uniform(0, 3)))
    if ruin:
        bag = mat("bag", (.012, .012, .014), .25, bump=.8, scale=2)
        for x, y, r in ((-.92, 2.3, .23), (-.8, 11.9, .26), (-.95, 12.4, .2)):
            bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=(x, y, r * .8)); o = bpy.context.object; o.scale = (1, 1, .85); o.data.materials.append(bag); bpy.ops.object.shade_smooth()
    # 비상구 표지
    sign = box(0, y0 + L - .5, 2.2, .52, .06, .22, tr, .005)
    # 등: 틀은 늘 있고 빛은 하나씩
    tubes = []
    cap = mat("cap", (.5, .5, .46), .5, dirt=.6, scale=5)
    for i, y in enumerate(LAMPS):
        a = .16 if (ruin and i == 2) else 0
        box(0, y, H - .07 - a / 2, .2, 1.25, .06, cap, .006, (a, 0, 0))
        for dx in (-.05, .05): 
            t = cyl(dx, y, H - .1 - a / 2, .018, 1.16, dark, (math.pi / 2 + a, 0, 0)); tubes.append((i, t))
    ex = box(0, y0 + L - .54, 2.225, .46, .01, .17, dark)
    text("비상구", 0, y0 + L - .55, 2.31, .12, dark, (math.pi / 2, 0, 0))
    # 문턱 앞 벽(엘리베이터 겉틀)
    for s in (-1, 1): box(s * (DW / 2 + .6), .16, 0, 1.2, .12, H, up)
    box(0, .16, DH, 3.4, .12, H - DH, up)
    on = emit("on", (1, .97, .88), 26); g = emit("g", (.08, 1, .35), 14)
    m = .07                                                              # 눈이 흔들릴 때 보일 여유
    for i in range(6):
        if ONLY and i not in ONLY: continue
        for j, t in tubes: t.data.materials[0] = on if j == i else dark
        ex.data.materials[0] = g if i == 5 else dark
        if i == 5:
            for o in bpy.data.objects:
                if o.type == "FONT" and o.data.body == "비상구": o.data.materials[0] = dark
        shoot(-DW / 2 - m, DW / 2 + m, -m, DH + m, f"{out}/{'ruin' if ruin else 'hall'}{i}.exr")

def cab(doors):
    st = mat("st", (.5, .47, .42), .42, .75, dirt=.5, scale=3, bump=.05, streak=.35)
    st2 = mat("st2", (.33, .31, .28), .36, .8, dirt=.65, scale=4, streak=.5)
    dk = mat("dk", (.015, .015, .015), .35); fl = mat("fl", (.05, .048, .044), .35, dirt=.7, scale=4, bump=.2)
    wood = mat("wood", (.1, .052, .03), .32, dirt=.6, scale=3, streak=.5); br = mat("br", (.42, .3, .14), .35, 1, dirt=.7, scale=8)
    ce = mat("ce", (.2, .19, .17), .7, dirt=.8, scale=2)
    X = 1.55; CH = 2.55; D = 2.6                                          # 안쪽 반 너비 · 천장 · 깊이
    if doors:
        for s in (-1, 1):
            box(s * DW / 4, .08, 0, DW / 2 - .003, .04, DH + .02, st, .004)
            for z, h in ((.1, .9), (1.12, .92)): box(s * DW / 4, .056, z, DW / 2 - .12, .012, h, st, .008)
    else:
        bpy.context.view_layer.update()
        hold = bpy.data.materials.new("hold"); hold.use_nodes = True; nt = hold.node_tree
        h = nt.nodes.new("ShaderNodeHoldout"); nt.links.new(h.outputs[0], nt.nodes["Material Output"].inputs[0])
        box(0, .14, -.02, DW + .1, .02, DH + .1, hold)
    for s in (-1, 1):
        box(s * (DW / 2 + (X - DW / 2) / 2), 0, 0, X - DW / 2, .1, CH, st)                    # 앞벽
        box(s * (DW / 2 + .035), -.055, 0, .07, .03, DH + .07, st2, .006)                       # 문틀
        box(s * (DW / 2 + .004), .06, 0, .02, .16, DH, st2)
        box(s * (X + .05), -D / 2, 0, .1, D, .16, st2); box(s * (X + .05), -D / 2, .16, .1, D, .9, wood); box(s * (X + .05), -D / 2, 1.06, .1, D, CH - 1.06, st)
        cyl(s * (X - .06), -D / 2, .98, .02, D, br, (math.pi / 2, 0, 0))
        for y in (-.5, -1.6): cyl(s * (X - .02), y, .98, .012, .1, br, (0, math.pi / 2, 0))
        for y in (-.85, -1.75): box(s * (X - .003), y, .16, .01, .02, CH - .16, st2)
    box(0, 0, DH, DW, .1, CH - DH, st); box(0, -.055, DH, DW - .002, .028, .068, st2, .006); box(0, .06, DH, DW, .16, .02, st2)
    # 층 표시판
    box(0, -.07, DH + .1, .62, .06, .24, dk, .02); box(0, -.085, DH + .085, .66, .035, .27, br, .015); box(0, -.1, DH + .11, .58, .03, .22, dk, .01)
    box(0, -D / 2, CH, 2 * X, D, .08, ce)
    box(0, -D / 2, -.08, 2 * X, D - .06, .08, fl); box(0, .06, -.06, DW + .1, .176, .06, br)
    for y in (-.02, .05, .11): box(0, y, -.004, DW + .2, .012, .008, dk)
    box(0, -D, 0, 2 * X, .1, CH, st)
    # 조작판(오른쪽): 층 단추
    px = DW / 2 + .4
    box(px, -.06, .72, .36, .03, 1.05, st2, .012); 
    glow = emit("gl", (1, .5, .12), 3); face = mat("fc", (.5, .48, .42), .4, .6, dirt=.6, scale=20)
    labels = ["30", "29", "27", "25", "22", "19", "17", "14", "12", "9", "7", "6", "4", "1"]
    for i, t in enumerate(labels):
        x = px + (-.08 if i % 2 == 0 else .08); z = 1.66 - (i // 2) * .125
        cyl(x, -.082, z, .045, .02, br, (math.pi / 2, 0, 0)); cyl(x, -.09, z, .036, .022, face, (math.pi / 2, 0, 0))
        text(t, x, -.103, z, .038, dk, (math.pi / 2, 0, 0))
    # 근무 수칙 종이(왼쪽) — 글씨는 작게
    pp = mat("pp", (.55, .51, .38), .9, dirt=.35, scale=7); ink = mat("ink", (.02, .02, .02), .9)
    lx = -px
    box(lx, -.054, 1.2, .4, .006, .56, pp, 0, (0, .02, 0))
    text("야간 근무 수칙", lx, -.06, 1.69, .045, ink, (math.pi / 2, 0, 0))
    for i in range(7): box(lx - random.uniform(0, .03), -.0585, 1.6 - i * .052, .3 - random.uniform(0, .06), .002, .011, ink)
    for dx in (-.17, .17): cyl(lx + dx, -.06, 1.74, .008, .008, br, (math.pi / 2, 0, 0))
    # 천장 등
    lamp = box(0, -1.05, CH - .03, .9, .5, .03, emit("cl", (1, .8, .52), 13)); box(0, -1.05, CH - .035, .98, .58, .03, st2)
    lamp.location.z -= .012
    if doors: shoot(-DW / 2, DW / 2, -.0, DH, f"{out}/doors.exr")
    else: shoot(-2.7, 2.7, -.75, 2.85, f"{out}/cab.exr", True)

{"hall": lambda: corridor(False), "ruin": lambda: corridor(True), "cab": lambda: cab(False), "doors": lambda: cab(True)}[what]()
