"""도시 그래픽 견본 도구 — Blender(bpy · Cycles)로 건물을 빚어 비스듬히 내려다본 그림(스프라이트)으로 굽는다.
좌표: x 오른쪽 아래 · y 오른쪽 위 · z 위. 1 = 도시 한 칸. 화면에 보이는 벽은 -y(왼쪽 아래) 와 +x(오른쪽 아래).
"""
import math, os, random
import bpy, bmesh
from mathutils import Matrix, Vector, Euler

TOON = os.environ.get('TOON') == '1'   # 그림 느낌(외곽선 + 두 단계 색)으로 굽기
GROUND = 99    # 그림자만 남길 바닥의 재질 번호
ELEV = 40                      # 내려다보는 각도
SY = math.sin(math.radians(ELEV))   # 바닥 1 이 화면 세로로 줄어드는 비율
SZ = math.cos(math.radians(ELEV))   # 높이 1 이 화면 세로로 줄어드는 비율


def lin(h):
    h = h.lstrip('#')
    f = lambda c: c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4
    return tuple(f(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4)) + (1,)


_mats = {}
NOLINE = {'#8fb046', '#fffdf2', '#ffd640', '#f26d7f', '#b79ae6'}   # 풀 · 작은 들꽃: 선을 그리지 않는 색


def flat(key, col, isl):
    """그림 느낌 재질: 얼룩 없는 색 하나. isl 이 있으면 조각마다 세 가지 밝기 중 하나"""
    m = bpy.data.materials.new(col); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; N.clear()
    o = N.new('ShaderNodeOutputMaterial'); d = N.new('ShaderNodeBsdfDiffuse'); L.new(d.outputs[0], o.inputs[0]); d.inputs[0].default_value = lin(col); m.pass_index = len(_mats) + (300 if col in NOLINE else 100)
    if isl:
        g = N.new('ShaderNodeNewGeometry'); r = N.new('ShaderNodeValToRGB'); r.color_ramp.interpolation = 'CONSTANT'; L.new(g.outputs['Random Per Island'], r.inputs[0]); L.new(r.outputs[0], d.inputs[0])
        c = lin(col); k = min(isl, .2) * .75; e = r.color_ramp.elements; e[0].color = tuple(x * (1 - k) for x in c[:3]) + (1,); e[1].position = .3; e[1].color = c; e = e.new(.75); e.color = tuple(min(1, x * (1 + k)) for x in c[:3]) + (1,)
    _mats[key] = m; return m


def mat(col, rough=.65, var=.10, hue=.012, isl=.0, edge=.45, scale=3.5, dirt=.55, metal=0, emit=0, coat=0, bump=0, bscale=30, sss=0):
    """손으로 칠한 듯한 재질: 얼룩(var) · 조각마다 다른 색(isl) · 밝은 모서리(edge) · 틈의 그늘(dirt)"""
    key = (col, rough, var, hue, isl, edge, scale, dirt, metal, emit, coat, bump, bscale, sss)
    if key in _mats: return _mats[key]
    if TOON: return flat(key, col, isl)
    m = bpy.data.materials.new(col); m.use_nodes = True
    nt = m.node_tree; N, L = nt.nodes, nt.links
    b = N['Principled BSDF']; b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if coat: b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = .15
    if sss: b.inputs['Subsurface Weight'].default_value = sss; b.inputs['Subsurface Radius'].default_value = (.12, .06, .04); b.inputs['Subsurface Scale'].default_value = .5
    geo = N.new('ShaderNodeNewGeometry')
    ns = N.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value = scale; ns.inputs['Detail'].default_value = 4
    L.new(geo.outputs['Position'], ns.inputs['Vector'])

    def math_(op, a, c, d=None):
        n = N.new('ShaderNodeMath'); n.operation = op
        for i, x in enumerate((a, c, d)):
            if x is None: continue
            if isinstance(x, (int, float)): n.inputs[i].default_value = x
            else: L.new(x, n.inputs[i])
        return n.outputs[0]
    v = math_('MULTIPLY_ADD', math_('SUBTRACT', ns.outputs[0], .5), var * 4, 1)
    rnd = geo.outputs['Random Per Island']
    if isl: v = math_('MULTIPLY', v, math_('MULTIPLY_ADD', math_('SUBTRACT', rnd, .5), isl * 2, 1))
    hs = N.new('ShaderNodeHueSaturation'); hs.inputs['Color'].default_value = lin(col)
    L.new(v, hs.inputs['Value'])
    L.new(math_('MULTIPLY_ADD', math_('SUBTRACT', rnd if isl else ns.outputs[0], .5), hue * (2 if isl else 4), .5), hs.inputs['Hue'])
    out = hs.outputs[0]
    if dirt:
        ao = N.new('ShaderNodeAmbientOcclusion'); ao.inputs['Distance'].default_value = .22; ao.samples = 4
        g = math_('POWER', ao.outputs['AO'], 1.3)
        mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'
        L.new(math_('MULTIPLY', math_('SUBTRACT', 1, g), dirt), mx.inputs[0]); L.new(out, mx.inputs[6]); mx.inputs[7].default_value = lin('#6a4a6e'); out = mx.outputs[2]
    if edge:
        bv = N.new('ShaderNodeBevel'); bv.samples = 4; bv.inputs['Radius'].default_value = .035
        dt = N.new('ShaderNodeVectorMath'); dt.operation = 'DOT_PRODUCT'
        L.new(bv.outputs[0], dt.inputs[0]); L.new(geo.outputs['Normal'], dt.inputs[1])
        e = math_('MINIMUM', math_('MULTIPLY', math_('SUBTRACT', 1, dt.outputs['Value']), 7), 1)
        br = N.new('ShaderNodeHueSaturation'); br.inputs['Value'].default_value = 1.75; br.inputs['Saturation'].default_value = .86; L.new(out, br.inputs['Color'])
        mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'
        L.new(math_('MULTIPLY', e, edge), mx.inputs[0]); L.new(out, mx.inputs[6]); L.new(br.outputs[0], mx.inputs[7]); out = mx.outputs[2]
    L.new(out, b.inputs['Base Color'])
    if bump:
        n2 = N.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = bscale; n2.inputs['Detail'].default_value = 3
        L.new(geo.outputs['Position'], n2.inputs['Vector'])
        bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump; bp.inputs['Distance'].default_value = .03
        L.new(n2.outputs[0], bp.inputs['Height']); L.new(bp.outputs[0], b.inputs['Normal'])
    if emit:
        b.inputs['Emission Color'].default_value = lin(col); b.inputs['Emission Strength'].default_value = emit
    _mats[key] = m
    return m


def M(at=(0, 0, 0), rot=(0, 0, 0), s=1):
    if isinstance(s, (int, float)): s = (s,) * 3
    return Matrix.LocRotScale(Vector(at), Euler([math.radians(a) for a in rot], 'XYZ'), Vector(s))


class Model:
    """재질마다 메시 하나로 모아 두었다가 build() 에서 장면에 올린다. push/pop 으로 묶음째 옮기고 돌린다."""
    def __init__(self): self.b, self.T, self.st = {}, Matrix(), []
    def push(self, at=(0, 0, 0), rot=(0, 0, 0), s=1): self.st.append(self.T.copy()); self.T = self.T @ M(at, rot, s); return self
    def pop(self): self.T = self.st.pop(); return self

    def add(self, bm, mt, m=None, ang=40):
        bm.transform(self.T @ m if m else self.T)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        me = bpy.data.meshes.new('t'); bm.to_mesh(me); bm.free()
        self.b.setdefault((mt.name, ang), (mt, bmesh.new()))[1].from_mesh(me); bpy.data.meshes.remove(me)
        return self

    def box(self, s, at, mt, rot=(0, 0, 0), bev=.03, seg=2, taper=1, base=False, **k):
        """base=True 이면 at 이 바닥 가운데"""
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
        for v in bm.verts:
            f = taper if v.co.z > 0 else 1
            v.co = Vector((v.co.x * s[0] * f, v.co.y * s[1] * f, (v.co.z + (.5 if base else 0)) * s[2]))
        if bev: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(bev, min(s) * .45), segments=seg, profile=.6, affect='EDGES')
        return self.add(bm, mt, M(at, rot), **k)

    def ball(self, r, at, mt, rot=(0, 0, 0), sub=3, lump=0, seed=0, **k):
        bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1)
        if lump:
            from mathutils import noise
            o = Vector((seed * 7.3, seed * 3.1, seed * 1.7))
            for v in bm.verts: v.co *= 1 + lump * noise.noise(v.co * 1.6 + o)
        return self.add(bm, mt, M(at, rot, r), ang=180, **k)

    def rock(self, r, at, mt, seed=0, rot=(0, 0, 0)):
        """모난 돌"""
        from mathutils import noise
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.5); rn = random.Random(seed)
        for v in bm.verts: v.co += Vector([rn.uniform(-.28, .28) for _ in range(3)])
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=.32, segments=3, profile=.5, affect='EDGES')
        return self.add(bm, mt, M(at, rot, r), ang=50)

    def fuse(self, balls, mt, vox=.022, smooth=8):
        """둥근 덩어리들을 한 몸으로 이어 붙임(머리카락 등). balls = (반지름3, 자리, 회전)"""
        bm = bmesh.new()
        for r, at, rot in balls: bmesh.ops.create_icosphere(bm, subdivisions=3, radius=1, matrix=M(at, rot, r))
        me = bpy.data.meshes.new('f'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('f', me); bpy.context.scene.collection.objects.link(o)
        a = o.modifiers.new('r', 'REMESH'); a.mode = 'VOXEL'; a.voxel_size = vox; a = o.modifiers.new('s', 'SMOOTH'); a.iterations = smooth; a.factor = .5
        dg = bpy.context.evaluated_depsgraph_get(); dg.update(); bm = bmesh.new(); bm.from_mesh(o.evaluated_get(dg).to_mesh())
        bpy.data.objects.remove(o); bpy.data.meshes.remove(me)
        return self.add(bm, mt, ang=180)

    def cyl(self, r, h, at, mt, rot=(0, 0, 0), top=None, seg=24, bev=.02, **k):
        """at = 바닥 가운데"""
        bm = bmesh.new()
        bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=max(.001, r if top is None else top), depth=h, matrix=Matrix.Translation((0, 0, h / 2)))
        if bev:
            es = [e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > .8]
            if es: bmesh.ops.bevel(bm, geom=es, offset=min(bev, h * .4), segments=2, profile=.6, affect='EDGES')
        return self.add(bm, mt, M(at, rot), **k)

    def lathe(self, prof, at, mt, seg=36, rot=(0, 0, 0), ang=45, wob=None):
        bm = bmesh.new(); rings = []
        for r, z in prof:
            if r < 1e-4: rings.append([bm.verts.new((0, 0, z))])
            else:
                rings.append([bm.verts.new(((r + (wob(a, z) if wob else 0)) * math.cos(a), (r + (wob(a, z) if wob else 0)) * math.sin(a), z)) for a in [2 * math.pi * i / seg for i in range(seg)]])
        for a, b in zip(rings, rings[1:]):
            for i in range(seg):
                j = (i + 1) % seg
                bm.faces.new([a[0], b[j], b[i]] if len(a) == 1 else ([a[i], a[j], b[0]] if len(b) == 1 else [a[i], a[j], b[j], b[i]]))
        return self.add(bm, mt, M(at, rot), ang=ang)

    def ring(self, R, r, at, mt, rot=(0, 0, 0), seg=36, a0=0, a1=360, n=10):
        full = a1 - a0 >= 360; k = seg if full else seg + 1
        self.tube([Vector((R * math.cos(math.radians(a0 + (a1 - a0) * i / seg)), R * math.sin(math.radians(a0 + (a1 - a0) * i / seg)), 0)) for i in range(k)], r, mt, M(at, rot), n, full)
        return self

    def tube(self, pts, r, mt, m=None, n=10, loop=False, taper=None):
        bm = bmesh.new(); rings = []; pts = [Vector(p) for p in pts]; c = len(pts)
        for i, p in enumerate(pts):
            d = (pts[(i + 1) % c] - pts[i - 1]) if loop else (pts[min(i + 1, c - 1)] - pts[max(i - 1, 0)])
            q = d.normalized(); u = q.cross(Vector((.13, .21, .97))).normalized(); w = q.cross(u); rr = r * (taper(i / (c - 1)) if taper else 1)
            rings.append([bm.verts.new(p + (u * math.cos(2 * math.pi * j / n) + w * math.sin(2 * math.pi * j / n)) * rr) for j in range(n)])
        for a, b in (zip(rings, rings[1:] + rings[:1]) if loop else zip(rings, rings[1:])):
            for j in range(n): bm.faces.new([a[j], a[(j + 1) % n], b[(j + 1) % n], b[j]])
        if not loop: bm.faces.new(rings[0]); bm.faces.new(rings[-1])
        return self.add(bm, mt, m, ang=60)

    def prism(self, pts, h, at, mt, rot=(0, 0, 0), bev=.02, ang=40):
        """xy 다각형을 z 로 h 만큼 밀어 올림"""
        bm = bmesh.new(); f = bm.faces.new([bm.verts.new((x, y, 0)) for x, y in pts])
        r = bmesh.ops.extrude_face_region(bm, geom=[f]); bmesh.ops.translate(bm, verts=[v for v in r['geom'] if isinstance(v, bmesh.types.BMVert)], vec=(0, 0, h))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        if bev:
            es = [e for e in bm.edges if e.calc_face_angle(0) > .6]
            bmesh.ops.bevel(bm, geom=es, offset=bev, segments=2, profile=.6, affect='EDGES')
        return self.add(bm, mt, M(at, rot), ang=ang)

    def sheet(self, f, nu, nv, thick, mt, ang=50):
        """f(s, t) 면을 아래로 thick 두께의 판으로"""
        bm = bmesh.new()
        def grid(dz): return [[bm.verts.new(Vector(f(i / nu, j / nv)) - Vector((0, 0, dz))) for i in range(nu + 1)] for j in range(nv + 1)]
        A, B = grid(0), grid(thick)
        for j in range(nv):
            for i in range(nu):
                bm.faces.new([A[j][i], A[j][i + 1], A[j + 1][i + 1], A[j + 1][i]]); bm.faces.new([B[j][i], B[j + 1][i], B[j + 1][i + 1], B[j][i + 1]])
        rim = [(0, i) for i in range(nu)] + [(j, nu) for j in range(nv)] + [(nv, i) for i in range(nu, 0, -1)] + [(j, 0) for j in range(nv, 0, -1)]
        for (j, i), (q, p) in zip(rim, rim[1:] + rim[:1]): 
            try: bm.faces.new([A[j][i], B[j][i], B[q][p], A[q][p]])
            except ValueError: pass
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
        return self.add(bm, mt, ang=ang)

    def shingles(self, f, size, mt, seed=1, thick=.05, over=1.5, round_=True, jit=1, lift=.012):
        """곡면 f(s, t) (s 처마 따라 0~1 · t 처마 0 → 용마루 1) 위에 기와를 한 장씩 겹쳐 얹음. size=(너비, 길이)"""
        rn = random.Random(seed); w0, l0 = size
        if TOON: w0, l0, thick, jit = w0 * 1.55, l0 * 1.5, thick * 1.1, jit * .6
        F = lambda s, t: Vector(f(s, t))
        L = sum((F(.5, (i + 1) / 20) - F(.5, i / 20)).length for i in range(20)); rows = max(2, round(L / l0))
        for j in range(rows):
            t = (j + .02) / rows; tm = min(1, t + 1 / rows)
            W = sum((F((i + 1) / 24, t) - F(i / 24, t)).length for i in range(24)); n = max(1, round(W / w0)); off = .5 if j % 2 else 0
            for i in range(-1 if off else 0, n):
                s0, s1 = max(0, (i + off) / n), min(1, (i + 1 + off) / n)
                if s1 - s0 < .2 / n: continue
                s = (s0 + s1) / 2; p = F(s, t); up = (F(s, tm) - p); l = up.length * over
                if l < 1e-4: continue
                up.normalize(); d = .5 / n
                u = (F(min(1, s + d), t) - F(max(0, s - d), t)); w = (F(s1, t) - F(s0, t)).length * .95
                if u.length < 1e-5: continue
                u.normalize(); nrm = u.cross(up).normalized()
                if nrm.z < 0: nrm = -nrm; u = -u
                pts = [(-w / 2, l)] ; c = min(w * .42, l * .3)
                if round_:
                    pts += [(-w / 2 + c - c * math.cos(a), c - c * math.sin(a)) for a in (0, .5, 1.05, 1.57)]
                    pts += [(w / 2 - c + c * math.sin(a), c - c * math.cos(a)) for a in (0, .5, 1.05, 1.57)]
                else: pts += [(-w / 2, 0), (w / 2, 0)]
                pts += [(w / 2, l)]
                bm = bmesh.new(); fc = bm.faces.new([bm.verts.new((x, y, 0)) for x, y in pts])
                r = bmesh.ops.extrude_face_region(bm, geom=[fc]); bmesh.ops.translate(bm, verts=[v for v in r['geom'] if isinstance(v, bmesh.types.BMVert)], vec=(0, 0, thick))
                bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
                bmesh.ops.bevel(bm, geom=[e for e in bm.edges if e.calc_face_angle(0) > .7], offset=thick * .32, segments=2, profile=.6, affect='EDGES')
                R = Matrix((u, up, nrm)).transposed().to_4x4()
                tilt = Matrix.Rotation(-math.atan2(thick * .9, l), 4, 'X') @ Matrix.Rotation(math.radians(rn.uniform(-2.2, 2.2) * jit), 4, 'Z')
                self.add(bm, mt, Matrix.Translation(p + nrm * (lift + thick * .9 + rn.uniform(0, .012) * jit) - up * rn.uniform(0, .025) * jit) @ R @ tilt, ang=45)
        return self

    def build(self, name='m', col=None):
        obs = []
        for (n, ang), (mt, bm) in self.b.items():
            me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); me.materials.append(mt)
            for p in me.polygons: p.use_smooth = True
            if ang < 180: me.set_sharp_from_angle(angle=math.radians(ang))
            o = bpy.data.objects.new(name, me); (col or bpy.context.scene.collection).objects.link(o); obs.append(o)
        return obs


# ---------- 장면 · 굽기 ----------
def scene(samples=48):
    bpy.ops.wm.read_factory_settings(use_empty=True); _mats.clear()
    s = bpy.context.scene; s.render.engine = 'CYCLES'; c = s.cycles
    c.samples = samples; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.use_adaptive_sampling = True; c.adaptive_threshold = .03
    c.max_bounces = 5; c.diffuse_bounces = 3; c.glossy_bounces = 2; c.transparent_max_bounces = 6; c.sample_clamp_indirect = 4
    s.render.film_transparent = True; s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA'
    s.view_settings.view_transform = 'Standard'; s.view_settings.look = 'None'; s.view_settings.exposure = 0
    s.render.use_persistent_data = True
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True
    N, L = w.node_tree.nodes, w.node_tree.links; bg = N['Background']
    tc = N.new('ShaderNodeTexCoord'); sp = N.new('ShaderNodeSeparateXYZ'); r = N.new('ShaderNodeValToRGB')
    L.new(tc.outputs['Generated'], sp.inputs[0]); L.new(sp.outputs['Z'], r.inputs[0]); L.new(r.outputs[0], bg.inputs[0])
    r.color_ramp.elements[0].color = lin('#d8c9a8'); r.color_ramp.elements[1].color = lin('#9cc4f2'); r.color_ramp.elements[1].position = .7
    bg.inputs[1].default_value = .78
    if TOON:
        bg.inputs[1].default_value = 0; c.use_denoising = False; c.samples = 12; c.use_adaptive_sampling = False; c.max_bounces = 0; c.pixel_filter_type = 'BOX'; c.filter_width = 1
        v = s.view_layers[0]
        for k in ('diffuse_color', 'diffuse_direct', 'normal', 'z', 'material_index'): setattr(v, 'use_pass_' + k, True)
        s.render.image_settings.media_type = 'MULTI_LAYER_IMAGE'; s.render.image_settings.file_format = 'OPEN_EXR_MULTILAYER'; s.render.image_settings.color_depth = '32'
        l = bpy.data.lights.new('s', 'SUN'); l.energy = math.pi; l.angle = .01; o = bpy.data.objects.new('s', l); o.rotation_euler = Vector((.52, .46, -1.35)).to_track_quat('-Z', 'Y').to_euler(); s.collection.objects.link(o)
        return s

    def sun(d, e, col, ang):
        l = bpy.data.lights.new('s', 'SUN'); l.energy = e; l.color = lin(col)[:3]; l.angle = math.radians(ang)
        o = bpy.data.objects.new('s', l); o.rotation_euler = Vector(d).to_track_quat('-Z', 'Y').to_euler(); s.collection.objects.link(o)
    sun((.95, .62, -1.35), 4.3, '#ffecc8', 5)        # 해: 화면 왼쪽 위에서 → 그림자는 오른쪽으로
    sun((-1, .55, -.7), 1.0, '#dfe4ff', 40)          # 오른쪽 벽을 살리는 하늘빛
    return s


def catcher(size=40, z=0):
    me = bpy.data.meshes.new('c'); me.from_pydata([(-size, -size, z), (size, -size, z), (size, size, z), (-size, size, z)], [], [(0, 1, 2, 3)])
    o = bpy.data.objects.new('c', me); bpy.context.scene.collection.objects.link(o); o.is_shadow_catcher = not TOON
    if TOON: m = flat('ground', '#ffffff', 0); m.pass_index = GROUND; me.materials.append(m); return o
    me.materials.append(mat('#8f9a78', edge=0, dirt=0, var=0))
    return o


def shoot(path, ppu, w, h, center=(0, 0), z=0):
    """center = 바닥의 어느 점을 그림 한가운데에 둘지(화면 단위 dx, dy 를 더함). 돌려주는 값 없음 — 그림 가운데 = 바닥 원점 + center"""
    s = bpy.context.scene; cam = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', cam); s.collection.objects.link(o); s.camera = o
    cam.type = 'ORTHO'; cam.ortho_scale = max(w, h) / ppu; cam.clip_end = 400
    e = math.radians(ELEV); a = math.radians(-45)
    d = Vector((math.cos(e) * math.cos(a), math.cos(e) * math.sin(a), math.sin(e)))
    R = Vector((1, 1, 0)).normalized(); U = d.cross(R)
    if U.z < 0: U = -U
    o.location = d * 120 + R * center[0] + U * center[1]; o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
    k = 2 if TOON else 1; out = path
    if TOON: path = path[:-4] + '.exr'
    s.render.resolution_x, s.render.resolution_y = w * k, h * k; s.render.resolution_percentage = 100; s.render.filepath = path
    bpy.ops.render.render(write_still=True)
    bpy.data.objects.remove(o)
    if TOON: import toon; toon.paint(path, out); os.remove(path)
