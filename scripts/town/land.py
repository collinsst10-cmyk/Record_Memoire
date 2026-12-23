"""도시 땅 그림 — 바다 · 절벽 · 숲이 둘러싼 네모난 풀밭 한 장."""
import sys, math, random, time; sys.path.insert(0, __file__.rsplit('/', 1)[0])
import bpy, bmesh, kit, models
from kit import mat, lin, Model
from mathutils import Vector, noise
G = 12.0; SEA = -1.9      # 놀이 땅 반쪽 크기 · 바다 높이


def shore(x): return -G - 1.7 + .7 * noise.noise(Vector((x * .22, 3, 0))) + .3 * noise.noise(Vector((x * .7, 9, 0)))


def height(x, y):
    d = y - shore(x); n = noise.noise(Vector((x * .13, y * .13, 1)))
    edge = max(abs(x), y) - G - .8
    h = max(0, min(1, edge / 5)) * (.5 + .9 * n) if edge > 0 else 0
    if d < 0: h = max(-3.2, h - (min(1, -d / .5) * 1.75 + max(0, -d - .5) * .22))
    return h


def flatten(nt, c):
    d = nt.nodes.new('ShaderNodeBsdfDiffuse'); o = [n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL'][0]; nt.links.new(c, d.inputs[0]); nt.links.new(d.outputs[0], o.inputs[0])


def terrain():
    bm = bmesh.new(); S, n = 46, 460; st = 2 * S / n
    V = [[bm.verts.new((-S + i * st, -S + j * st, height(-S + i * st, -S + j * st))) for i in range(n + 1)] for j in range(n + 1)]
    for j in range(n):
        for i in range(n): bm.faces.new((V[j][i], V[j][i + 1], V[j + 1][i + 1], V[j + 1][i]))
    me = bpy.data.meshes.new('land'); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = True
    m = bpy.data.materials.new('land'); m.use_nodes = True; nt = m.node_tree; N, L = nt.nodes, nt.links; b = N['Principled BSDF']; b.inputs['Roughness'].default_value = .9
    geo = N.new('ShaderNodeNewGeometry'); sp = N.new('ShaderNodeSeparateXYZ'); L.new(geo.outputs['Position'], sp.inputs[0])
    def mt(op, a, c=None):
        k = N.new('ShaderNodeMath'); k.operation = op
        for i, v in enumerate((a, c)):
            if v is None: continue
            if isinstance(v, (int, float)): k.inputs[i].default_value = v
            else: L.new(v, k.inputs[i])
        return k.outputs[0]
    def ns(sc, det=4):
        k = N.new('ShaderNodeTexNoise'); k.inputs['Scale'].default_value = sc; k.inputs['Detail'].default_value = det; L.new(geo.outputs['Position'], k.inputs['Vector']); return k.outputs[0]
    def mix(f, a, c):
        k = N.new('ShaderNodeMix'); k.data_type = 'RGBA'
        for i, v in ((0, f), (6, a), (7, c)):
            if isinstance(v, str): k.inputs[i].default_value = lin(v)
            elif isinstance(v, (int, float)): k.inputs[i].default_value = v
            else: L.new(v, k.inputs[i])
        return k.outputs[2]
    def ramp(v, a, c): 
        k = N.new('ShaderNodeMapRange'); L.new(v, k.inputs[0]); k.inputs[1].default_value = a; k.inputs[2].default_value = c; k.interpolation_type = 'SMOOTHSTEP'; return k.outputs[0]
    x, y, z = sp.outputs
    grass = mix(ramp(ns(.35, 3), .38, .62), '#74b030', '#94c63e'); grass = mix(mt('MULTIPLY', ramp(ns(5, 6), .45, .75), .45), grass, '#5da32c')
    chk = mt('ABSOLUTE', mt('SUBTRACT', mt('FLOORED_MODULO', mt('FLOOR', x), 2), mt('FLOORED_MODULO', mt('FLOOR', y), 2)))
    ins = mt('MULTIPLY', mt('LESS_THAN', mt('ABSOLUTE', x), G), mt('LESS_THAN', mt('ABSOLUTE', y), G))
    grass = mix(mt('MULTIPLY', mt('MULTIPLY', chk, ins), .30), grass, '#abd64e'); grass = mix(mt('MULTIPLY', mt('SUBTRACT', 1, ins), .42), grass, '#4f8f2c')
    up = geo.outputs['Normal']; s2 = N.new('ShaderNodeSeparateXYZ'); L.new(up, s2.inputs[0])
    cliff = mix(ramp(ns(2.2, 5), .35, .65), '#a5846a', '#c7a98a'); c = mix(ramp(s2.outputs[2], .82, .6), grass, cliff)
    c = mix(ramp(z, -1.15, -1.5), c, '#ecd59c')
    if kit.TOON:   # 그림 느낌: 얼룩 두 가지와 옅은 바둑판만
        step = lambda v, t: mt('GREATER_THAN', v, t)
        g = mix(step(ns(.45, 2), .56), '#b4cb62', '#a7c156'); g = mix(mt('MULTIPLY', mt('MULTIPLY', chk, ins), .5), g, '#bfd36f'); g = mix(mt('MULTIPLY', mt('SUBTRACT', 1, ins), .55), g, '#93b355')
        c = mix(mt('LESS_THAN', s2.outputs[2], .72), g, '#c49a72'); c = mix(mt('LESS_THAN', z, -1.25), c, '#f3dfae'); m.pass_index = 201; flatten(nt, c)
    L.new(c, b.inputs['Base Color']); bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .35; bp.inputs['Distance'].default_value = .06; L.new(ns(9, 5), bp.inputs['Height']); L.new(bp.outputs[0], b.inputs['Normal'])
    me.materials.append(m); o = bpy.data.objects.new('land', me); bpy.context.scene.collection.objects.link(o)


def sea():
    bm = bmesh.new(); S, n = 46, 300; lay = bm.verts.layers.float.new('d'); V = []
    for j in range(121):
        row = []
        for i in range(n + 1):
            x = -S + 2 * S * i / n; y = -S + (S - G + 3) * j / 120; v = bm.verts.new((x, y, SEA)); v[lay] = shore(x) - y; row.append(v)
        V.append(row)
    for a, b in zip(V, V[1:]):
        for i in range(n): bm.faces.new((a[i], a[i + 1], b[i + 1], b[i]))
    me = bpy.data.meshes.new('sea'); bm.to_mesh(me); bm.free(); m = bpy.data.materials.new('sea'); m.use_nodes = True; nt = m.node_tree; N, L = nt.nodes, nt.links; b = N['Principled BSDF']
    b.inputs['Roughness'].default_value = .16; at = N.new('ShaderNodeAttribute'); at.attribute_name = 'd'; geo = N.new('ShaderNodeNewGeometry')
    no = N.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = .9; no.inputs['Detail'].default_value = 3; L.new(geo.outputs['Position'], no.inputs['Vector'])
    ad = N.new('ShaderNodeMath'); ad.operation = 'MULTIPLY_ADD'; L.new(no.outputs[0], ad.inputs[0]); ad.inputs[1].default_value = 1.5; L.new(at.outputs['Fac'], ad.inputs[2])
    dv = N.new('ShaderNodeMath'); dv.operation = 'DIVIDE'; L.new(ad.outputs[0], dv.inputs[0]); dv.inputs[1].default_value = 16
    r = N.new('ShaderNodeValToRGB'); L.new(dv.outputs[0], r.inputs[0]); e = r.color_ramp.elements
    e[0].position, e[0].color = .0, lin('#ffffff'); e[1].position, e[1].color = 1, lin('#1b6fb5')
    for p, c in ((.105, '#f4feff'), (.125, '#74dfe2'), (.17, '#58d3dc'), (.182, '#d8fbfb'), (.194, '#4fcbd9'), (.27, '#35b4d6'), (.283, '#8fe3ee'), (.294, '#2fadd3'), (.5, '#2490ca')): k = e.new(p); k.color = lin(c)
    if kit.TOON:
        r.color_ramp.interpolation = 'CONSTANT'; m.pass_index = 202
        for x, c in zip(sorted(e, key=lambda k: k.position), ('#ffffff', '#ffffff', '#a8e2ee', '#8bd4ea', '#ddf6fa', '#7ccbe8', '#6cc0e4', '#c4ecf6', '#62b9e2', '#58b0de', '#4fa6d8')): x.color = lin(c)
        flatten(nt, r.outputs[0])
    L.new(r.outputs[0], b.inputs['Base Color']); w = N.new('ShaderNodeTexNoise'); w.inputs['Scale'].default_value = 1.7; w.inputs['Detail'].default_value = 3; L.new(geo.outputs['Position'], w.inputs['Vector'])
    bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .35; bp.inputs['Distance'].default_value = .2; L.new(w.outputs[0], bp.inputs['Height']); L.new(bp.outputs[0], b.inputs['Normal'])
    me.materials.append(m); o = bpy.data.objects.new('sea', me); bpy.context.scene.collection.objects.link(o)


def inst(lib, at, rz, s):
    for o in lib:
        k = bpy.data.objects.new('i', o.data); k.location = at; k.rotation_euler = (0, 0, rz); k.scale = (s,) * 3; bpy.context.scene.collection.objects.link(k)


def tuft(seed):
    m = Model(); rn = random.Random(seed)
    for i in range(9):
        a = rn.uniform(0, 6.28); l = rn.uniform(.12, .24); b = Vector((rn.uniform(-.08, .08), rn.uniform(-.08, .08), 0)); m.tube([b, b + Vector((math.cos(a) * l * .2, math.sin(a) * l * .2, l * .6)), b + Vector((math.cos(a) * l * .55, math.sin(a) * l * .55, l))], .02, models.P('tuft' if kit.TOON else 'leaf'), n=4, taper=lambda t: 1 - .85 * t)
    return m


def flower(col, seed):
    yc = 'flY' if col != 'flY' else 'orangeF'
    if kit.TOON: yc = 'fY' if col != 'flY' else 'fR'; col = col.replace('fl', 'f')
    m = Model(); rn = random.Random(seed)
    for i in range(5):
        x, y, h = rn.uniform(-.22, .22), rn.uniform(-.22, .22), rn.uniform(.1, .2); m.cyl(.012, h, (x, y, 0), models.P('tuft' if kit.TOON else 'leafD'), seg=5, bev=0)
        for k in range(5): a = k * 1.2566; m.ball((.042, .042, .02), (x + .042 * math.cos(a), y + .042 * math.sin(a), h), models.P(col), sub=1)
        m.ball((.026, .026, .022), (x, y, h + .015), models.P(yc), sub=1)
    return m


def build():
    rn = random.Random(11); terrain(); sea()
    def lib(ms):
        out = []
        for m in ms:
            o = m.build(); [setattr(k, 'location', (0, 0, -60)) for k in o]; out.append(o)
        return out
    leaf = lib([models.tree(0, 1), models.tree(0, 2, 'leafD'), models.tree(1, 3), models.tree(0, 4)]); pin = lib([models.pine(1), models.pine(2)]); blo = lib([models.tree(1, 5, 'blossom')]); bus = lib([models.bush(1), models.bush(2, 'flR'), models.bush(3, 'flW')])
    P0 = []; tries = 0
    while len(P0) < 900 and tries < 60000:      # 숲: 화면에 보이는 곳에만 빽빽이
        tries += 1; x, y = rn.uniform(-40, 40), rn.uniform(-14, 40); X, Y = (x + y) * .7071, (y - x) * .7071 * kit.SY
        if abs(X) > 27 or abs(Y) > 18.5: continue
        e = max(abs(x), y) - G; d = y - shore(x)
        if e < 1.25 + .7 * noise.noise(Vector((x * .3, y * .3, 5))) or d < .8: continue
        gap = 1.0 if e > 2.6 else 1.3
        if any((x - a) ** 2 + (y - b) ** 2 < gap * gap for a, b in P0): continue
        P0.append((x, y)); k = noise.noise(Vector((x * .11, y * .11, 8)))
        L = pin if k > .16 or (k > .05 and rn.random() < .4) else blo if k < -.33 else leaf; inst(rn.choice(L), (x, y, height(x, y) - .05), rn.uniform(0, 6.28), rn.uniform(.95, 1.5) * (1.0 if e < 2.6 else 1.15))
    print('나무', len(P0))
    stone = [Model().rock((.5, .45, .42), (0, 0, 0), models.P('sand' if i % 3 == 0 else 'stone'), 70 + i).build() for i in range(6)]
    for s in stone: [setattr(k, 'location', (0, 0, -60)) for k in s]
    x = -38
    while x < 38:                               # 절벽 돌 두 줄 + 물가의 큰 돌
        for z, dy, s in ((-.55, -.15, 1.05), (-1.35, -.5, 1.25)):
            if rn.random() < .92: inst(rn.choice(stone), (x + rn.uniform(-.2, .2), shore(x) + dy + rn.uniform(-.1, .1), z), rn.uniform(0, 6.28), s * rn.uniform(.8, 1.35))
        if rn.random() < .28: inst(rn.choice(stone), (x, shore(x) - rn.uniform(1.2, 3), SEA - .05), rn.uniform(0, 6.28), rn.uniform(.6, 1.7))
        x += .62
    tf = lib([tuft(i) for i in range(4)]); fl = lib([flower(c, i) for i, c in enumerate(('flW', 'flY', 'flR', 'flP'))])
    for i in range(1500):
        x, y = rn.uniform(-15, 15), rn.uniform(-13.2, 15); ins = max(abs(x), abs(y)) < G
        if ins and rn.random() < .72: continue
        inst(rn.choice(tf), (x, y, height(x, y)), rn.uniform(0, 6.28), rn.uniform(.7, 1.2))
    for i in range(46):
        x, y = rn.uniform(-14, 14), rn.uniform(-13.2, 13.5); c = rn.choice(fl) 
        if max(abs(x), abs(y)) < G - .5 and rn.random() < .5: continue
        for k in range(rn.randint(2, 5)): px, py = x + rn.uniform(-.6, .6), y + rn.uniform(-.6, .6); inst(c, (px, py, height(px, py)), rn.uniform(0, 6.28), rn.uniform(.8, 1.2))
    for i in range(34):
        t = rn.uniform(-13, 13); x, y = rn.choice(((-13 - rn.random() * .3, t), (13.1, t), (t, 13.1), (t, -12.8))); inst(rn.choice(bus) if rn.random() < .6 else rn.choice(stone), (x, y, height(x, y)), rn.uniform(0, 6.28), rn.uniform(.6, 1.1))
    # 선착장
    m = Model(); p = models.pier()
    for o in p.build(): o.rotation_euler = (0, 0, math.radians(-90)); o.location = (-5.5, shore(-5.5) - 2.1, SEA + .42); o.scale = (1.15,) * 3


if __name__ == '__main__':
    out, ppu, spp = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); t = time.time(); s = kit.scene(spp); s.render.film_transparent = False; build(); print('build', time.time() - t)
    kit.shoot(out, ppu, int(50 * ppu), int(32 * ppu), (0, 0)); print('끝', time.time() - t)
