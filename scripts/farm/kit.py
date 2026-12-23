"""조안이네 농장 3D 모형 도구 — Blender(bpy)로 모양을 빚고 농장 화면이 읽는 작은 파일로 묶음.
좌표는 화면(three.js)과 같음: x 오른쪽 · y 위 · z 앞(보는 사람 쪽). 1 = 농장 한 칸.
"""
import json, math, random, struct
import bpy, bmesh
from mathutils import Matrix, Vector, Euler
from mathutils.bvhtree import BVHTree

PLAIN, GLOSS, FUZZ, LEAF, GLOW = 255, 230, 205, 128, 0   # 색의 알파 칸: 보통 · 반들반들(과일 · 눈동자 · 도자기) · 보송보송(털 · 머리카락) · 계절 따라 색이 바뀌는 잎 · 밤에 빛나는 곳
SHINY = {'#3a3340', '#ffffff'}   # 눈동자 · 눈 속 반짝임처럼 작은 공은 늘 반들반들


def rgb(h):
    h = h.lstrip('#')
    return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))


def xf(at=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1)):
    if isinstance(scale, (int, float)): scale = (scale,) * 3
    e = Euler([math.radians(a) for a in rot], 'XYZ')
    return Matrix.LocRotScale(Vector(at), e, Vector(scale))


def mods(bm, fns):
    """bmesh → 모디파이어를 입힌 새 bmesh"""
    me = bpy.data.meshes.new('t'); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new('t', me); bpy.context.scene.collection.objects.link(ob)
    for f in fns: f(ob)
    dg = bpy.context.evaluated_depsgraph_get()
    out = bmesh.new(); out.from_mesh(ob.evaluated_get(dg).to_mesh())
    bpy.data.objects.remove(ob); bpy.data.meshes.remove(me)
    return out


class Model:
    def __init__(self, name, ground=True):
        self.name, self.ground, self.parts, self.soft = name, ground, [], 1   # soft: 그늘 세기(얼굴이 어두워지지 않게 줄임)

    def add(self, bm, col, kind=PLAIN, sway=None, top=None, sharp=38, m=None):
        """col 아래 색 · top 위 색(없으면 같음) · sway(y) → 0~1 바람에 흔들리는 정도"""
        if m is not None: bm.transform(m)
        if kind == PLAIN and getattr(self, 'fuzzy', False) and getattr(self, '_fusing', False): kind = FUZZ
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        self.parts.append((bm, rgb(col), rgb(top or col), kind, sway, sharp))
        return self

    def box(self, s, at, col, rot=(0, 0, 0), bev=.03, seg=2, taper=1, **k):
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
        for v in bm.verts:
            f = taper if v.co.y > 0 else 1
            v.co = Vector((v.co.x * s[0] * f, v.co.y * s[1], v.co.z * s[2] * f))
        if bev: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(bev, min(s) * .45), segments=seg, profile=.5, affect='EDGES')
        return self.add(bm, col, m=xf(at, rot), **k)

    def ball(self, r, at, col, rot=(0, 0, 0), seg=16, **k):
        if isinstance(r, (int, float)): r = (r,) * 3
        bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=max(6, seg * 2 // 3), radius=1, matrix=Matrix.Rotation(math.pi / 2, 4, 'X'))
        if max(r) < .04 and col.lower() in SHINY and 'kind' not in k: k['kind'] = GLOSS
        return self.add(bm, col, m=xf(at, rot, r), sharp=180, **k)

    def cyl(self, r, h, at, col, rot=(0, 0, 0), top_r=None, seg=14, bev=.02, **k):
        """at = 바닥 가운데"""
        bm = bmesh.new()
        bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r if top_r is None else max(top_r, .001), depth=h,
                              matrix=Matrix.Translation((0, h / 2, 0)) @ Matrix.Rotation(-math.pi / 2, 4, 'X'))
        if bev:
            es = [e for e in bm.edges if e.is_manifold and e.calc_face_angle(0) > .9]
            if es: bmesh.ops.bevel(bm, geom=es, offset=bev, segments=2, profile=.5, affect='EDGES')
        return self.add(bm, col, m=xf(at, rot), **k)

    def lathe(self, prof, at, col, seg=16, rot=(0, 0, 0), sharp=45, scale=1, **k):
        bm = bmesh.new(); rings = []
        for r, y in prof:
            if r < 1e-4: rings.append([bm.verts.new((0, y, 0))])
            else: rings.append([bm.verts.new((r * math.cos(2 * math.pi * i / seg), y, r * math.sin(2 * math.pi * i / seg))) for i in range(seg)])
        for a, b in zip(rings, rings[1:]):
            for i in range(seg):
                j = (i + 1) % seg
                f = [a[0], b[j], b[i]] if len(a) == 1 else ([a[i], a[j], b[0]] if len(b) == 1 else [a[i], a[j], b[j], b[i]])
                bm.faces.new(f)
        return self.add(bm, col, m=xf(at, rot, scale), sharp=sharp, **k)

    def fuse(self, balls, col, vox=.035, keep=1200, smooth=6, bumpy=0, m=None, **k):
        """둥근 덩어리들을 점토처럼 한 몸으로 이어 붙임. balls = (반지름, 자리[, 회전]) 또는 (반지름, 시작, 끝) 캡슐"""
        bm = bmesh.new()
        for b in balls:
            r = b[0]
            if len(b) == 3 and isinstance(r, (int, float)):
                a, c = Vector(b[1]), Vector(b[2]); n = max(2, int((c - a).length / (r * .5)) + 1)
                spots = [((r,) * 3, a.lerp(c, i / (n - 1)), (0, 0, 0)) for i in range(n)]
            else:
                spots = [((r,) * 3 if isinstance(r, (int, float)) else r, b[1], b[2] if len(b) > 2 else (0, 0, 0))]
            for rr, at, rot in spots: bmesh.ops.create_icosphere(bm, subdivisions=3, radius=1, matrix=xf(at, rot, rr))

        def remesh(o):
            x = o.modifiers.new('r', 'REMESH'); x.mode = 'VOXEL'; x.voxel_size = vox
        def soften(o):
            x = o.modifiers.new('s', 'SMOOTH'); x.iterations = smooth; x.factor = .5
        bm = mods(bm, [remesh, soften])
        if bumpy:
            for v in bm.verts:
                v.co += v.normal * bumpy * (math.sin(v.co.x * 23) + math.sin(v.co.y * 27 + 1) + math.sin(v.co.z * 25 + 2)) / 3
        tris = sum(len(f.verts) - 2 for f in bm.faces)
        if tris > keep:
            def dec(o):
                x = o.modifiers.new('d', 'DECIMATE'); x.ratio = keep / tris
            bm = mods(bm, [dec])
        self._fusing = True; self.add(bm, col, m=m, sharp=180, **k); self._fusing = False
        return self

    def leaf(self, w, l, at, col, turn=0, lean=40, bend=40, thick=.012, n=5, fold=.25, **k):
        """잎 하나: turn 방향(도) · lean 처음 기울기(위=0) · bend 끝으로 갈수록 더 눕는 정도"""
        bm = bmesh.new(); p = Vector((0, 0, 0)); rows = []
        for i in range(n + 1):
            t = i / n; a = math.radians(lean + bend * t); d = Vector((0, math.cos(a), math.sin(a))); up = Vector((0, math.sin(a), -math.cos(a)))
            ww = w * .5 * math.sin(math.pi * min(1, .12 + .88 * t)) ** .8 if t < 1 else 0.002
            rows.append([bm.verts.new(p + Vector((-ww, 0, 0)) + up * ww * fold), bm.verts.new(p), bm.verts.new(p + Vector((ww, 0, 0)) + up * ww * fold)])
            p = p + d * (l / n)
        for a, b in zip(rows, rows[1:]):
            bm.faces.new([a[0], a[1], b[1], b[0]]); bm.faces.new([a[1], a[2], b[2], b[1]])
        def solid(o):
            x = o.modifiers.new('s', 'SOLIDIFY'); x.thickness = thick
        return self.add(mods(bm, [solid]), col, m=xf(at, (0, turn, 0)), sharp=80, **k)

    def rope(self, pts, r, col, seg=6, **k):
        bm = bmesh.new(); prev = None
        pts = [Vector(p) for p in pts]
        for i, p in enumerate(pts):
            d = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
            q = d.to_track_quat('Z', 'Y')
            ring = [bm.verts.new(p + q @ Vector((r * math.cos(2 * math.pi * j / seg), r * math.sin(2 * math.pi * j / seg), 0))) for j in range(seg)]
            if prev:
                for j in range(seg): bm.faces.new([prev[j], prev[(j + 1) % seg], ring[(j + 1) % seg], ring[j]])
            else: bm.faces.new(ring)
            prev = ring
        bm.faces.new(prev)
        return self.add(bm, col, sharp=60, **k)

    def merge(self, other, m):
        for bm, *rest in other.parts:
            c = bm.copy(); c.transform(m); self.parts.append((c, *rest))
        return self

    # ---------- 굽기: 그늘(주변광 가림)을 색에 스며들게 하고 삼각형으로 풀기 ----------
    def bake(self, rays=40):
        verts, tris, shade = [], [], []
        for bm, c0, c1, kind, sway, sharp in self.parts:
            for _ in range(4):   # 넓은 면은 잘게 나눠 그늘이 모서리 근처에만 지도록
                big = [e for e in bm.edges if e.calc_length() > .45]
                if not big or max(max(f.calc_area() for f in bm.faces), 0) < .3: break
                bmesh.ops.subdivide_edges(bm, edges=big, cuts=1, use_grid_fill=True)
            bmesh.ops.triangulate(bm, faces=bm.faces)
            me = bpy.data.meshes.new('b'); bm.to_mesh(me)
            for p in me.polygons: p.use_smooth = True
            me.set_sharp_from_angle(angle=math.radians(sharp))
            base = len(verts); verts += [v.co.copy() for v in me.vertices]
            ys = [v.co.y for v in me.vertices]; lo, hi = min(ys), max(ys)
            ns = me.corner_normals
            for p in me.polygons:
                tris.append([base + i for i in p.vertices])
                shade.append((c0, c1, kind, sway, lo, hi, [ns[i].vector.copy() for i in p.loop_indices]))
            bpy.data.meshes.remove(me)
        bvh = BVHTree.FromPolygons(verts, tris)
        rnd = random.Random(3); dirs = []
        for i in range(rays):
            u, a = (i + .5) / rays, i * 2.399963
            dirs.append(Vector((math.sqrt(u) * math.cos(a), math.sqrt(u) * math.sin(a), math.sqrt(1 - u))))
        cache = {}
        def ao(p, n):
            key = (round(p.x, 3), round(p.y, 3), round(p.z, 3), round(n.x, 1), round(n.y, 1), round(n.z, 1))
            if key in cache: return cache[key]
            q = n.to_track_quat('Z', 'Y'); o = p + n * .012; hit = 0
            for d in dirs:
                w = q @ d; r = bvh.ray_cast(o, w, .9)
                if r[0] is not None: hit += 1 - r[3] / .9 * .6
                elif self.ground and w.y < -.01:
                    t = o.y / -w.y
                    if t < .9: hit += (1 - t / .9) * .45
            cache[key] = 1 - hit / rays
            return cache[key]
        uniq, idx, V = {}, [], []
        for t, (c0, c1, kind, sway, lo, hi, ns) in zip(tris, shade):
            for i, n in zip(t, ns):
                p = verts[i]; a = 1 if kind == GLOW else max(.12, ao(p, n)) ** 1.1
                a = 1 - (1 - a) * self.soft
                f = (p.y - lo) / (hi - lo) if hi - lo > 1e-5 else 0
                col = [c0[j] + (c1[j] - c0[j]) * f for j in range(3)]
                dark = (.40, .36, .50)   # 그늘은 회색 대신 따뜻한 보랏빛으로
                col = [c * (d + (1 - d) * a) for c, d in zip(col, dark)]
                sw = max(0, min(1, sway(p.y))) if sway else 0
                key = (round(p.x, 4), round(p.y, 4), round(p.z, 4), *[round(x * 60) for x in n], *[round(c * 255) for c in col], kind)
                if key not in uniq:
                    uniq[key] = len(V); V.append((p, n, col, kind, sw))
                idx.append(uniq[key])
        self.V, self.I = V, idx
        return self


def pack(models, path):
    """모형 전부를 파일 하나로: [머리 길이 u32][머리 JSON][자료]. 자리 u16×3(+채움) · 방향 i8×3 + 흔들림 i8 · 색 u8×4 · 삼각형 u16"""
    head, blob = {}, bytearray()
    for m in models:
        P = [v[0] for v in m.V]; lo = [min(p[i] for p in P) for i in range(3)]; hi = [max(p[i] for p in P) for i in range(3)]
        sz = [max(h - l, 1e-5) for h, l in zip(hi, lo)]
        assert len(P) < 65536, m.name
        o = len(blob)
        for p, *_ in m.V: blob += struct.pack('<4H', *[round((p[i] - lo[i]) / sz[i] * 65535) for i in range(3)], 0)
        for _, n, _, _, s in m.V: blob += struct.pack('<4b', *[max(-127, min(127, round(x * 127))) for x in n], round(s * 127))
        for _, _, c, k, _ in m.V: blob += struct.pack('<4B', *[max(0, min(255, round(x * 255))) for x in c], k)
        blob += struct.pack('<%dH' % len(m.I), *m.I)
        while len(blob) % 4: blob += b'\0'
        head[m.name] = {'o': o, 'v': len(P), 'i': len(m.I), 'lo': [round(x, 4) for x in lo], 'sz': [round(x, 4) for x in sz]}
    h = json.dumps(head, separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4)
    raw = struct.pack('<I', len(h)) + h + blob
    open(path, 'wb').write(raw)
    # 받는 양을 줄이려고 눌러 담은 것도 같이(farm-scene.js 가 먼저 받고, 못 풀면 원본을 받음) — mtime=0 이라 같은 모형이면 같은 파일
    import gzip
    with open(path + '.gz', 'wb') as f:
        with gzip.GzipFile(fileobj=f, mode='wb', compresslevel=9, mtime=0, filename='') as g: g.write(raw)
    print('모형', len(models), '개 · 삼각형', sum(len(m.I) for m in models) // 3, '·', (len(h) + len(blob)) // 1024, 'KB')
