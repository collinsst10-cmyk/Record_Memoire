"""무한성 캡슐의 「성 속으로 떨어지는 장면」(사용자 2027-01-02 「좀 더 무한성 같은 느낌」)
성을 입체로 짓고(Blender) 카메라를 떨어뜨려 한 장씩 구움. 원작 화면을 본뜨지 않고 기둥 · 창호문 · 누각 · 등불을 새로 지음.
  pip install bpy  →  python build.py 나올폴더 [가로] [샘플] [첫 장:끝 장:걸음]  →  python pack.py 나올폴더
"""
import bpy, math, random, sys
from mathutils import Matrix, Vector, Euler
OUT = sys.argv[1]; WID = int(sys.argv[2]) if len(sys.argv) > 2 else 1152; SPP = int(sys.argv[3]) if len(sys.argv) > 3 else 48
RNG = [int(v) for v in (sys.argv[4] if len(sys.argv) > 4 else "0:64:1").split(":")]
N = 64
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene; R = random.Random(7)

# ---------- 재질 ----------
def mat(name, col, rough=.5, emit=None, power=0, metal=0, grain=0, vary=0):
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; b = t.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*col, 1); b.inputs["Roughness"].default_value = rough; b.inputs["Metallic"].default_value = metal
    if grain:
        tc = t.nodes.new("ShaderNodeTexCoord"); mp = t.nodes.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (2, 9, 9)
        ns = t.nodes.new("ShaderNodeTexNoise"); ns.inputs["Scale"].default_value = 2.2; ns.inputs["Detail"].default_value = 5
        rp = t.nodes.new("ShaderNodeValToRGB"); rp.color_ramp.elements[0].position = .3; rp.color_ramp.elements[1].position = .72
        rp.color_ramp.elements[0].color = (*[c * .35 for c in col], 1); rp.color_ramp.elements[1].color = (*[min(1, c * 1.5) for c in col], 1)
        t.links.new(tc.outputs["Object"], mp.inputs[0]); t.links.new(mp.outputs[0], ns.inputs["Vector"]); t.links.new(ns.outputs[0], rp.inputs[0]); t.links.new(rp.outputs[0], b.inputs["Base Color"])
    if emit:
        b.inputs["Emission Color"].default_value = (*emit, 1); b.inputs["Emission Strength"].default_value = power
        if vary:  # 방마다 밝기가 다르고, 종이 안쪽에서 번지는 빛
            oi = t.nodes.new("ShaderNodeObjectInfo"); ns = t.nodes.new("ShaderNodeTexNoise"); ns.inputs["Scale"].default_value = .55; g = t.nodes.new("ShaderNodeNewGeometry")
            t.links.new(g.outputs["Position"], ns.inputs["Vector"]); rp = t.nodes.new("ShaderNodeMath"); rp.operation = "POWER"; rp.inputs[1].default_value = 2.2; t.links.new(oi.outputs["Random"], rp.inputs[0])
            a = t.nodes.new("ShaderNodeMath"); a.operation = "MULTIPLY"; t.links.new(rp.outputs[0], a.inputs[0]); mr = t.nodes.new("ShaderNodeMapRange"); mr.inputs["From Min"].default_value = .32; mr.inputs["From Max"].default_value = .68; t.links.new(ns.outputs[0], mr.inputs[0]); t.links.new(mr.outputs[0], a.inputs[1])
            c = t.nodes.new("ShaderNodeMath"); c.operation = "MULTIPLY_ADD"; c.inputs[1].default_value = power * 2.4; c.inputs[2].default_value = power * vary; t.links.new(a.outputs[0], c.inputs[0]); t.links.new(c.outputs[0], b.inputs["Emission Strength"])
    return m
M = [mat("wood", (.115, .034, .014), .42, grain=1), mat("dark", (.03, .012, .008), .5, grain=1), mat("tile", (.075, .05, .042), .36),
     mat("lit", (.4, .2, .07), .8, (1, .33, .055), .62, vary=.3), mat("pale", (.2, .2, .18), .8, (.42, .5, .46), .035, vary=.6),
     mat("gold", (.9, .5, .14), .3, metal=1), mat("lamp", (1, .6, .2), .5, (1, .36, .065), 13), mat("deck", (.24, .07, .022), .33, grain=1)]
WOOD, DARK, TILE, LIT, PALE, GOLD, LAMP, DECK = range(8)

# ---------- 덩어리 짓기 ----------
class Kit:
    def __init__(s): s.v, s.f, s.m = [], [], []
    def box(s, x0, y0, z0, x1, y1, z1, m=WOOD):
        k = len(s.v); s.v += [(x, y, z) for z in (z0, z1) for y in (y0, y1) for x in (x0, x1)]
        s.f += [tuple(k + i for i in q) for q in ((0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5))]; s.m += [m] * 6
    def quad(s, pts, m): k = len(s.v); s.v += pts; s.f.append(tuple(range(k, k + len(pts)))); s.m.append(m)
    def done(s, name):
        me = bpy.data.meshes.new(name); me.from_pydata(s.v, [], s.f); [me.materials.append(x) for x in M]; me.polygons.foreach_set("material_index", s.m); me.update(); return me
def put(me, mx): o = bpy.data.objects.new(me.name, me); o.matrix_world = mx; S.collection.objects.link(o); return o
def lamp(k, x, y, z, s=.16):
    s *= .8; k.box(x - s, y - s, z, x + s, y + s, z + s * 2.3, LAMP); k.box(x - s * 1.5, y - s * 1.5, z + s * 2.3, x + s * 1.5, y + s * 1.5, z + s * 2.8, DARK); k.box(x - s * 1.3, y - s * 1.3, z - s * .5, x + s * 1.3, y + s * 1.3, z, DARK); [k.box(x + a * s - .02, y + b * s - .02, z, x + a * s + .02, y + b * s + .02, z + s * 2.3, DARK) for a in (-1, 1) for b in (-1, 1)]
BW, BH = 2.6, 3.2
def bay(kind):  # 벽 한 칸: x 가로, z 위, -y 가 바깥
    k = Kit(); k.box(-.15, -.2, 0, .15, .1, BH); k.box(0, -.32, -.02, BW, .1, .3); k.box(0, -.2, BH - .22, BW, .1, BH, DARK); k.box(-.07, -.37, .03, .07, -.31, .27, GOLD); k.box(-.05, -.24, BH - .6, .05, -.19, BH - .4, GOLD)
    sh = PALE if kind in (1, 5) else LIT
    if kind in (0, 1):  # 위는 창호, 아래는 가로 살
        k.box(.15, -.14, 1.1, BW - .15, .05, 1.24); k.quad([(.15, 0, 1.24), (BW - .15, 0, 1.24), (BW - .15, 0, BH - .2), (.15, 0, BH - .2)], sh)
        for x in (BW / 2 - .05, .15, BW - .23): k.box(x, -.08, 1.24, x + .09, 0, BH - .2, DARK)
        for i in range(1, 6): x = .15 + (BW - .3) * i / 6; k.box(x - .014, -.035, 1.24, x + .014, 0, BH - .2, DARK)
        for i in range(1, 5): z = 1.24 + (BH - 1.44) * i / 5; k.box(.15, -.035, z - .014, BW - .15, 0, z + .014, DARK)
        for i in range(8): z = .33 + i * .097; k.box(.15, -.09, z, BW - .15, .0, z + .055)
        k.quad([(.15, .03, .3), (BW - .15, .03, .3), (BW - .15, .03, 1.1), (.15, .03, 1.1)], DARK)
    elif kind in (2, 5):  # 난간이 있는 복도: 안쪽에 불 켜진 방
        k.quad([(0, 1.7, .3), (BW, 1.7, .3), (BW, 1.7, BH - .2), (0, 1.7, BH - .2)], sh); k.quad([(0, 1.7, .3), (0, 0, .3), (BW, 0, .3), (BW, 1.7, .3)][::-1], DECK); k.quad([(0, 0, BH - .2), (BW, 0, BH - .2), (BW, 1.7, BH - .2), (0, 1.7, BH - .2)], DARK)
        for i in range(5): x = BW * i / 4; k.box(x - .04, 1.6, .3, x + .04, 1.7, BH - .2, DARK)
        for z in (1.1, 1.9, 2.6): k.box(0, 1.62, z, BW, 1.7, z + .05, DARK)
        k.box(0, -.14, 1.05, BW, -.04, 1.15); k.box(0, -.12, .62, BW, -.06, .68)
        for i in range(1, 6): x = BW * i / 6; k.box(x - .03, -.12, .3, x + .03, -.06, 1.05)
        lamp(k, BW / 2, .5, BH - .85, .13)
    elif kind == 3:  # 촘촘한 세로 살 너머의 불빛
        k.quad([(.15, .05, .3), (BW - .15, .05, .3), (BW - .15, .05, BH - .2), (.15, .05, BH - .2)], sh)
        for i in range(15): x = .2 + (BW - .4) * i / 14; k.box(x - .035, -.08, .3, x + .035, .0, BH - .2)
        for z in (1.2, 2.2): k.box(.15, -.1, z, BW - .15, .0, z + .1)
    else:  # 널벽
        for i in range(6): x = .15 + (BW - .3) * i / 6; k.box(x + .012, -.05 - .02 * (i % 2), .3, x + (BW - .3) / 6 - .012, .05, BH - .2, DARK if i % 3 == 0 else WOOD)
        k.box(0, -.12, 1.5, BW, 0, 1.62)
    return k.done(f"bay{kind}")
BAY = [bay(i) for i in range(6)]
def eave(n, d=1.25):  # 기와 처마
    k = Kit(); L = n * BW; k.quad([(-.3, -d, 0), (L + .3, -d, 0), (L + .3, .1, .62), (-.3, .1, .62)], TILE); k.box(-.3, -d - .05, -.14, L + .3, -d + .05, .05, WOOD); k.quad([(-.3, -d, -.05), (-.3, .1, .3), (L + .3, .1, .3), (L + .3, -d, -.05)], DARK)
    for i in range(int(L / .3) + 2): x = -.25 + i * .3; k.v += [(x - .05, -d, .02), (x + .05, -d, .02), (x + .05, .1, .64), (x - .05, .1, .64), (x, -d, .1), (x, .1, .72)]; b = len(k.v) - 6; k.f += [(b, b + 4, b + 5, b + 3), (b + 4, b + 1, b + 2, b + 5), (b, b + 1, b + 4)]; k.m += [TILE] * 3
    for i in range(n + 1):
        if i % 2 == 0: lamp(k, i * BW, -d + .2, -.62, .12)
    return k.done("eave")
EAVE = {n: eave(n) for n in (2, 3, 4)}
def deck(n):  # 등불 네 개가 켜진 마루
    k = Kit(); L = n * BW / 2; [k.box(-L + 2 * L * i / (n * 5), -L, -.1, -L + 2 * L * (i + 1) / (n * 5) - .02, L, 0, DECK) for i in range(n * 5)]; k.box(-L - .25, -L - .25, -.5, L + .25, L + .25, -.1, DARK)
    for a in (-1, 1): k.box(a * L - .15, -L - .2, -.3, a * L + .15, L + .2, .1, DARK); k.box(-L, a * L - .15, -.3, L, a * L + .15, .1, DARK)
    for a in (-1, 1):
        for b in (-1, 1): lamp(k, a * (L - .45), b * (L - .45), .1, .2)
    return k.done("deck")
DECKS = {n: deck(n) for n in (2, 3, 4)}
def roof(n):  # 네모지붕
    k = Kit(); L = n * BW / 2 + .9; h = L * .5
    for q in range(4):
        c, s = round(math.cos(q * math.pi / 2)), round(math.sin(q * math.pi / 2)); T = lambda x, y, z: (x * c - y * s, x * s + y * c, z)
        k.quad([T(-L, -L, 0), T(L, -L, 0), T(0, 0, h)], TILE); m = int(L / .17)
        for i in range(-m + 1, m): x = i * .34 / 2 * 2; 
        for i in range(-int(L / .34), int(L / .34) + 1):
            x = i * .34; e = L - abs(x); z1 = h * (1 - abs(x) / L)
            if e > .2: b = len(k.v); k.v += [T(x - .05, -L, .03), T(x + .05, -L, .03), T(x + .05, -abs(x), z1 + .03), T(x - .05, -abs(x), z1 + .03), T(x, -L, .12), T(x, -abs(x), z1 + .12)]; k.f += [(b, b + 4, b + 5, b + 3), (b + 4, b + 1, b + 2, b + 5)]; k.m += [TILE] * 2
    k.box(-L, -L, -.2, L, L, -.02, DARK); [lamp(k, a * (L - .1), b * (L - .1), -.7, .15) for a in (-1, 1) for b in (-1, 1)]
    return k.done("roof")
ROOFS = {n: roof(n) for n in (2, 3, 4)}
def base(n):  # 누각의 밑면(뒤집힌 누각은 이쪽이 보임)
    k = Kit(); L = n * BW / 2; k.box(-L, -L, -.25, L, L, .02, DARK); [k.box(-L - .1, -L + 2 * L * i / (n * 2) - .12, -.42, L + .1, -L + 2 * L * i / (n * 2) + .12, -.25) for i in range(n * 2 + 1)]; [k.box(-L + 2 * L * i / n - .1, -L - .1, -.55, -L + 2 * L * i / n + .1, L + .1, -.42, DARK) for i in range(n + 1)]; lamp(k, 0, 0, -1.1, .2); return k.done("base")
BASES = {n: base(n) for n in (2, 3, 4)}
def stair(n=16):
    k = Kit(); [k.box(i * .34, -.9, i * .26, i * .34 + .4, .9, i * .26 + .07, DECK) for i in range(n)]
    for y in (-.95, .9):
        for z0, z1, m in ((-.25, .1, WOOD), (1.0, 1.1, WOOD), (.55, .6, DARK)): L = n * .34; H = n * .26; b = len(k.v); k.v += [(0, y, z0), (L, y, H + z0), (L, y, H + z1), (0, y, z1), (0, y + .07, z0), (L, y + .07, H + z0), (L, y + .07, H + z1), (0, y + .07, z1)]; k.f += [tuple(b + i for i in q) for q in ((0, 1, 2, 3), (7, 6, 5, 4), (3, 2, 6, 7), (0, 4, 5, 1))]; k.m += [m] * 4
        for i in range(0, n, 2): k.box(i * .34, y, i * .26, i * .34 + .06, y + .07, i * .26 + 1.05)
    lamp(k, 0, -.95, 1.1, .14); lamp(k, n * .34, .9, n * .26 + 1.1, .14); return k.done("stair")
STAIR = stair()
def beam(L): k = Kit(); k.box(-.22, -.22, -L / 2, .22, .22, L / 2); [k.box(-.26, -.26, z - .12, .26, .26, z + .12, DARK) for z in (-L / 3, 0, L / 3)]; lamp(k, .34, 0, L / 5, .13); return k.done("beam")
BEAMS = [beam(L) for L in (9, 14, 20)]
Tr, Ro = Matrix.Translation, Matrix.Rotation
KIND = lambda: R.choices(range(6), (30, 16, 20, 14, 9, 11))[0]
def face(mx, n, h, skirt=.45):  # 벽면 하나
    for j in range(h):
        row = KIND()
        for i in range(n): put(BAY[row if R.random() < .7 else KIND()], mx @ Tr((i * BW, 0, j * BH)))
        if n in EAVE and R.random() < skirt: put(EAVE[n], mx @ Tr((0, 0, (j + 1) * BH - .35)))
def tower(mx, n, h, top=None):  # 누각
    L = n * BW / 2
    for q in range(4): face(mx @ Ro(q * math.pi / 2, 4, "Z") @ Tr((-L, -L, 0)), n, h)
    put(BASES[n], mx)
    (put(ROOFS[n], mx @ Tr((0, 0, h * BH))) if (top or R.choice("rd")) == "r" else put(DECKS[n], mx @ Tr((0, 0, h * BH + .3))))
UP = [Matrix.Identity(4), Ro(math.pi, 4, "X"), Ro(math.pi / 2, 4, "X"), Ro(-math.pi / 2, 4, "X"), Ro(math.pi / 2, 4, "Y"), Ro(-math.pi / 2, 4, "Y")]

# ---------- 성 ----------
HALF = 6.2; Z0, Z1 = -14, -84
# 좁은 길의 네 벽: 마주 본 두 벽은 누워 있는 긴 복도(떨어지는 쪽으로 이어짐), 다른 두 벽은 뒤죽박죽 누각
n = int((Z0 - Z1) / BW)
for s in (-1, 1):
    for j in range(-3, 4):  # 위쪽 = y 방향
        kind = KIND(); out = R.choice((0, 0, .5, .9)) if abs(j) < 3 else 0
        base = Matrix(((0, -s, 0, 0), (0, 0, 1, 0), (-1, 0, 0, 0), (0, 0, 0, 1))) if s < 0 else Matrix(((0, 1, 0, 0), (0, 0, 1, 0), (1, 0, 0, 0), (0, 0, 0, 1)))
        for i in range(n):
            if R.random() < .16: kind = KIND()
            mx = Matrix.Identity(4); mx = base.copy(); z = Z0 - i * BW if s < 0 else Z1 + i * BW
            mx.translation = (s * (HALF - out), j * BH - BH / 2, z); put(BAY[kind], mx)
            if i % 4 == 0 and j % 2 == 0 and R.random() < .6: put(EAVE[4], mx @ Tr((0, 0, BH - .35)))
for s in (-1, 1):
    z = Z0 - 2
    while z > Z1:
        nn = R.choice((2, 2, 3)); d = R.uniform(1.5, 5); x = R.uniform(-3, 3); o = R.choice(UP); tower(Tr((x, s * (HALF + 3.6 + R.uniform(-.8, 1.6)), z)) @ o @ Tr((0, 0, -BH)), nn, R.choice((1, 2, 2)))
        z -= nn * BW * .72 + R.uniform(0, 1.2)
    for z in range(int(Z0), int(Z1), -6): face(Matrix(((1, 0, 0, -10), (0, -s, 0, s * 11), (0, 0, -s, z), (0, 0, 0, 1))) if False else Tr((-10 if s > 0 else 10, s * 10.5, z)) @ Ro(0 if s > 0 else math.pi, 4, "Z"), 8, 2, 0)
# 길을 가로지르는 들보 · 계단
for i in range(13):
    z = Z0 - 4 - i * 5.3 + R.uniform(-1, 1); e = Euler((math.pi / 2 + R.uniform(-.35, .35), R.uniform(-.3, .3), R.choice((0, math.pi / 2)) + R.uniform(-.5, .5))); p = Vector((R.choice((-1, 1)) * R.uniform(2.6, 5), R.choice((-1, 1)) * R.uniform(2.6, 5), z)); put(R.choice(BEAMS), Tr(p) @ e.to_matrix().to_4x4())
for i in range(9):
    z = Z0 - 6 - i * 7.6; a = R.uniform(0, 6.28); put(STAIR, Tr((math.cos(a) * 4.6, math.sin(a) * 4.6, z)) @ Euler((R.choice((0, math.pi, math.pi / 2)), R.uniform(-.4, .4), a + 1.7)).to_matrix().to_4x4())
# 들머리: 내려다보이는 누각들(가운데는 비어 있음)
for gx in range(-5, 6):
    for gy in range(-4, 5):
        x, y = gx * 8.6 + R.uniform(-1, 1), gy * 8.6 + R.uniform(-1, 1)
        if max(abs(x), abs(y)) < 9.5: continue
        nn = R.choice((2, 2, 3, 3)); h = R.choice((1, 2, 2, 3)); tower(Tr((x, y, Z0 - 7 + R.uniform(-4, 5) - min(4, math.hypot(x, y) * .07))) @ (UP[0] if R.random() < .7 else R.choice(UP)), nn, h)
for i in range(16): a = i / 16 * 6.28 + R.uniform(-.15, .15); d = R.uniform(9, 22); put(STAIR, Tr((math.cos(a) * d, math.sin(a) * d, Z0 - 2 + R.uniform(-3, 4))) @ Ro(a + 1.4, 4, "Z"))
for a, d, z, t in ((.5, 9.2, -16, 2), (2.4, 9, -17, 3), (3.9, 8.2, -11, 2), (5.3, 9.5, -21, 2)): tower(Tr((math.cos(a) * d, math.sin(a) * d, z - 5)), t, 2, "d" if t == 3 else "r")
# 깊은 곳: 넓게 트인 어둠과 붉게 타는 바닥
for i in range(95):
    a, d, z = R.uniform(0, 6.28), 9 + 30 * R.random() ** .8, Z1 - 4 - 52 * R.random(); d += max(0, (-z + Z1) * -.02); tower(Tr((math.cos(a) * d, math.sin(a) * d, z)) @ R.choice(UP), R.choice((2, 3, 3)), R.choice((1, 2, 3)))
for i in range(7): a = R.uniform(0, 6.28); put(BEAMS[2], Tr((math.cos(a) * R.uniform(4, 16), math.sin(a) * R.uniform(4, 16), Z1 - 6 - i * 2)) @ Euler((R.uniform(0, 3), R.uniform(0, 3), 0)).to_matrix().to_4x4())
red = mat("red", (0, 0, 0), 1, (1, .085, .012), 2.6, grain=0); rt = red.node_tree; gg = rt.nodes.new("ShaderNodeNewGeometry"); ln = rt.nodes.new("ShaderNodeVectorMath"); ln.operation = "DISTANCE"; ln.inputs[1].default_value = (0, 0, Z1 - 74); rt.links.new(gg.outputs["Position"], ln.inputs[0]); gm = rt.nodes.new("ShaderNodeMapRange"); gm.inputs["From Min"].default_value = 2; gm.inputs["From Max"].default_value = 30; gm.inputs["To Min"].default_value = 7; gm.inputs["To Max"].default_value = .12; gm.interpolation_type = "SMOOTHERSTEP"; rt.links.new(ln.outputs["Value"], gm.inputs[0]); rt.links.new(gm.outputs[0], rt.nodes["Principled BSDF"].inputs["Emission Strength"])
k = Kit(); k.quad([(-46, -46, 0), (46, -46, 0), (46, 46, 0), (-46, 46, 0)], 0); fl = k.done("fl"); fl.materials.clear(); fl.materials.append(red); put(fl, Tr((0, 0, Z1 - 74)))
for i in range(110): a, d = R.uniform(0, 6.28), 30 * R.random() ** .6; tower(Tr((math.cos(a) * d, math.sin(a) * d, Z1 - 73 + R.uniform(0, 14) * (d / 30))) @ Ro(R.choice((0, .5, .9)), 4, "Z"), 2, R.choice((1, 1, 2)))  # 붉은 바닥 위에 까맣게 선 누각들
# 허공의 작은 등불들
kk = Kit(); lamp(kk, 0, 0, 0, .13); LM = kk.done("lm")
for i in range(420):
    z = R.uniform(Z1 - 50, 2); a = R.uniform(0, 6.28); d = R.uniform(4.6, 6.4) if Z0 > z > Z1 else R.uniform(8, 42); put(LM, Tr((math.cos(a) * d, math.sin(a) * d, z)) @ Ro(R.uniform(0, 6), 4, "Z"))

for i in range(330): a, d = R.uniform(0, 6.28), 3 + 32 * R.random(); put(LM, Tr((math.cos(a) * d, math.sin(a) * d, Z0 + R.uniform(-2, 9))))
sky = bpy.data.lights.new("sky", "AREA"); sky.energy = 9500; sky.color = (1, .42, .15); sky.size = 46; so = bpy.data.objects.new("sky", sky); so.location = (0, 0, 24); S.collection.objects.link(so)

# ---------- 카메라 ----------
cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); S.collection.objects.link(cam); S.camera = cam; cam.data.lens_unit = "FOV"; cam.data.clip_end = 400
sm = lambda v: (lambda x: x * x * (3 - 2 * x))(max(0, min(1, v)))
def pose(u):  # 0 높은 곳에서 내려다봄 → 좁은 길로 빨려 듦 → 붉은 바닥이 차오름
    z = 13 - 24 * u - 62 * u ** 1.9; x = 1.6 * math.sin(u * 5.2); y = -4.5 * (1 - sm(u / .3)) + 1.3 * math.cos(u * 4.1) * sm(u * 3)
    pit = .34 * (1 - sm(u / .35)) + .36 * sm((u - .2) / .25) * (1 - sm((u - .68) / .3)); yaw = .55 - 1.5 * sm(u) - .5 * u; roll = .18 * math.sin(u * 6)
    return Vector((x, y, z)), Matrix.Rotation(yaw, 3, "Z") @ Matrix.Rotation(pit, 3, "X") @ Matrix.Rotation(roll, 3, "Z"), math.radians(78 + 16 * sm((u - .25) / .5))
for f in range(-1, N + 1):
    p, r, fov = pose(max(0, f) / (N - 1)); cam.location = p; cam.rotation_mode = "QUATERNION"; cam.rotation_quaternion = r.to_quaternion(); cam.data.angle = fov
    for d in ("location", "rotation_quaternion"): cam.keyframe_insert(d, frame=f)
    cam.data.keyframe_insert("lens", frame=f)
# 떨어지는 사람을 따라가는 옅은 불빛
l = bpy.data.lights.new("near", "POINT"); l.energy = 700; l.color = (1, .45, .16); l.shadow_soft_size = 1.5; lo = bpy.data.objects.new("near", l); lo.parent = cam; lo.location = (0, 0, -7); S.collection.objects.link(lo)
w = bpy.data.worlds.new("w"); S.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (.35, .13, .05, 1); w.node_tree.nodes["Background"].inputs[1].default_value = .05

r = S.render; r.engine = "CYCLES"; c = S.cycles; c.device = "CPU"; c.samples = SPP; c.use_adaptive_sampling = True; c.adaptive_threshold = .04; c.use_denoising = True; c.max_bounces = 4; c.diffuse_bounces = 2; c.glossy_bounces = 2; c.use_light_tree = True; c.sample_clamp_indirect = 4; c.caustics_reflective = c.caustics_refractive = False
r.resolution_x = WID; r.resolution_y = round(WID * .4625 / 2) * 2; r.use_motion_blur = True; r.motion_blur_shutter = .24; r.use_persistent_data = True
S.view_settings.view_transform = "Standard"; r.image_settings.file_format = "OPEN_EXR_MULTILAYER" if False else "OPEN_EXR"; r.image_settings.color_depth = "16"; r.image_settings.color_mode = "RGB"
# 깊이: 멀수록 붉은 안개(재질 대신 나중에 섞기 어려우므로 렌즈 앞 거리로 직접) — 재질마다 거리 안개를 더함
for m in list(M) + [red]:
    t = m.node_tree; o = t.nodes["Material Output"]; src = o.inputs[0].links[0].from_socket; cd = t.nodes.new("ShaderNodeCameraData"); g = t.nodes.new("ShaderNodeNewGeometry"); sp = t.nodes.new("ShaderNodeSeparateXYZ"); t.links.new(g.outputs["Position"], sp.inputs[0])
    if m.name in ("lit", "pale"):  # 창호를 뒤에서 보면 어두운 나무
        bk = t.nodes.new("ShaderNodeBsdfDiffuse"); bk.inputs[0].default_value = (.06, .02, .01, 1); bm = t.nodes.new("ShaderNodeMixShader"); t.links.new(g.outputs["Backfacing"], bm.inputs[0]); t.links.new(src, bm.inputs[1]); t.links.new(bk.outputs[0], bm.inputs[2]); src = bm.outputs[0]
    d = t.nodes.new("ShaderNodeMath"); d.operation = "MULTIPLY"; d.inputs[1].default_value = -.0105; t.links.new(cd.outputs["View Distance"], d.inputs[0]); e = t.nodes.new("ShaderNodeMath"); e.operation = "EXPONENT"; t.links.new(d.outputs[0], e.inputs[0]); inv = t.nodes.new("ShaderNodeMath"); inv.operation = "SUBTRACT"; inv.inputs[0].default_value = 1; t.links.new(e.outputs[0], inv.inputs[1])
    rp = t.nodes.new("ShaderNodeValToRGB"); mr = t.nodes.new("ShaderNodeMapRange"); mr.inputs["From Min"].default_value = Z1 - 60; mr.inputs["From Max"].default_value = 0; t.links.new(sp.outputs[2], mr.inputs[0]); t.links.new(mr.outputs[0], rp.inputs[0]); E = rp.color_ramp.elements; E[0].color = (.75, .05, .008, 1); E[1].color = (.2, .062, .014, 1); q = E.new(.45); q.color = (.42, .085, .012, 1)
    em = t.nodes.new("ShaderNodeEmission"); em.inputs[1].default_value = .42; t.links.new(rp.outputs[0], em.inputs[0]); mx = t.nodes.new("ShaderNodeMixShader"); lp = t.nodes.new("ShaderNodeLightPath"); k2 = t.nodes.new("ShaderNodeMath"); k2.operation = "MULTIPLY"; t.links.new(inv.outputs[0], k2.inputs[0]); t.links.new(lp.outputs["Is Camera Ray"], k2.inputs[1])
    t.links.new(k2.outputs[0], mx.inputs[0]); t.links.new(src, mx.inputs[1]); t.links.new(em.outputs[0], mx.inputs[2]); t.links.new(mx.outputs[0], o.inputs[0])
print("objects", len(S.objects), flush=True)
import time
for f in range(*RNG): t0 = time.time(); S.frame_set(f); r.filepath = f"{OUT}/{f:03d}.exr"; bpy.ops.render.render(write_still=True); print("frame", f, round(time.time() - t0, 1), flush=True)
