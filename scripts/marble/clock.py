"""CREW MARBLE 탁상시계 — 라운드와 남은 시간을 쓰는 바다 위의 시계(board/clock.webp). 숫자는 scene.js 가 얹음.
찬스카드 받침과 같은 아이보리 · 금색 받침 위에 남색 시계. 문자판은 보는 사람 쪽을 똑바로 향함(글자가 기울지 않게).
실행: python scripts/marble/clock.py [나갈 폴더]   (pip install bpy pillow)
"""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from mathutils import Matrix, Vector
import kit
from PIL import Image

OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/marble/board')
SIZE, SPAN = 640, 3.0          # 그림 한 변(px), 그 안에 담는 길이(시계 반지름 = 1)
s = kit.scene(96) or bpy.context.scene


def mt(name, col, rough, metal=0, coat=0):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = kit.lin(col); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = .12
    return m


GOLD, NAVY, FACE, IVORY = mt('gold', '#dcb878', .2, 1), mt('navy', '#12305f', .35, 0, .8), mt('face', '#0b2148', .75), mt('ivory', '#efe6d2', .42, 0, .4)
HZ = 'hz' in sys.argv[2:]  # 공포맵: 녹슨 쇠와 꺼진 문자판 → hz-clock.webp
if HZ: GOLD, NAVY, FACE, IVORY = mt('iron', '#6f7f80', .5, .9), mt('coal', '#141b1d', .5), mt('dark', '#0a1012', .8), mt('stone', '#8b9896', .9)
e = math.radians(kit.ELEV); r2 = math.sqrt(.5)
D = Vector((math.cos(e) * r2, -math.cos(e) * r2, math.sin(e))); R = Vector((r2, r2, 0)); U = D.cross(R)   # 보는 쪽 · 화면 오른쪽 · 화면 위
HEAD = Vector((-r2, r2, 0)) * .34 + Vector((0, 0, 1.06))

m = kit.Model()
# 받침: 아이보리 원판 + 금색 테, 그 위 남색 단
m.lathe([(0, 0), (.9, 0), (.95, .03), (.95, .11), (.92, .14), (.85, .14), (0, .17)], (0, 0, 0), IVORY, seg=96)
m.ring(.9, .03, (0, 0, .145), GOLD, seg=96)
m.lathe([(0, .14), (.64, .14), (.64, .2), (.56, .26), (0, .26)], (0, 0, 0), NAVY, seg=96); m.ring(.62, .026, (0, 0, .21), GOLD, seg=96)
# 시계: 앞(+z)이 보는 쪽
m.T = Matrix.Translation(HEAD) @ Matrix((R, U, D)).transposed().to_4x4()
m.lathe([(0, -.62), (.6, -.6), (.88, -.42), (.98, -.16), (.98, .0), (0, .0)], (0, 0, 0), NAVY, seg=128)
m.lathe([(.98, -.12), (1.03, -.05), (1.035, .03), (1.0, .09), (.96, .1), (.94, .06), (.93, .0)], (0, 0, 0), GOLD, seg=160, ang=80)
m.lathe([(0, .012), (.94, .012)], (0, 0, 0), FACE, seg=128)
for i in range(12):
    a = math.radians(i * 30); L = .08 if i % 3 == 0 else .045; m.box((.034 if i % 3 == 0 else .024, L, .03), (math.sin(a) * .855, math.cos(a) * .855, .02), GOLD, rot=(0, 0, -i * 30), bev=.006)
# 꼭지와 고리
m.cyl(.08, .16, (0, .96, -.1), GOLD, rot=(-90, 0, 0)); m.ball(.09, (0, 1.14, -.1), GOLD)
m.T = Matrix(); m.build('clock')


def area(at, size, power, col='#ffffff'):
    l = bpy.data.lights.new('a', 'AREA'); l.size = size; l.energy = power; l.color = kit.lin(col)[:3]; o = bpy.data.objects.new('a', l); o.location = at
    o.rotation_euler = (Vector((0, 0, .8)) - Vector(at)).to_track_quat('-Z', 'Y').to_euler(); s.collection.objects.link(o)


w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = kit.lin('#bcd6ee'); w.node_tree.nodes['Background'].inputs[1].default_value = .42
area((-5, -3, 7), 3, 270, '#fff3dc'); area((6, -4, 3), 2.5, 70, '#dcecff'); area((2, 5, 6), 2, 120)   # 빛은 왼쪽 위(다른 그림과 같음)
c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = SPAN; o = bpy.data.objects.new('c', c); s.collection.objects.link(o); s.camera = o
mid = HEAD + U * -.17; o.matrix_world = Matrix.Translation(mid + D * 12) @ Matrix((R, U, D)).transposed().to_4x4()
s.render.resolution_x = s.render.resolution_y = SIZE; s.render.filepath = ('/tmp/hz-clock.png' if HZ else '/tmp/clock.png'); bpy.ops.render.render(write_still=True)
Image.open(('/tmp/hz-clock.png' if HZ else '/tmp/clock.png')).save(os.path.join(OUT, 'hz-clock.webp' if HZ else 'clock.webp'), quality=92, alpha_quality=100, method=6)
