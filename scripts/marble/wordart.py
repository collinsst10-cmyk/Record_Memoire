"""CREW MARBLE 금속 글자 — 레벨 숫자 1~4(words/lv-1~4.webp). 다른 큰 글자(words/win · mono)와 같은 재질:
금색 앞면 + 남색 홈 + 금색 옆면. 글꼴은 게임과 같은 Bebas Neue.
실행: python scripts/marble/wordart.py [나갈 폴더]   (pip install bpy pillow fonttools brotli)
"""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from mathutils import Vector
import kit
from PIL import Image
from fontTools.ttLib import TTFont

HERE = os.path.dirname(os.path.abspath(__file__)); MARBLE = os.path.join(HERE, '../../assets/marble')
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(MARBLE, 'words')
f = TTFont(os.path.join(MARBLE, 'fonts/bebas-neue.woff2')); f.flavor = None; f.save('/tmp/bebas.ttf')
TILT = math.radians(-17)   # 아래 옆면이 보이게 살짝 젖힘


def mt(name, col, rough, metal):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = kit.lin(col); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    return m


def render(text, name, size, space, save=True):
    s = kit.scene(48) or bpy.context.scene; font = bpy.data.fonts.load('/tmp/bebas.ttf')
    face, side, navy = mt('face', '#f3cf83', .3, .45), mt('side', '#b98a45', .34, .8), mt('navy', '#081633', .9, 0); navy.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value = .1
    q = face.node_tree; co, sp, rp = q.nodes.new('ShaderNodeTexCoord'), q.nodes.new('ShaderNodeSeparateXYZ'), q.nodes.new('ShaderNodeValToRGB')   # 앞면: 위아래로 흐르는 금빛
    q.links.new(co.outputs['Object'], sp.inputs[0]); fold = q.nodes.new('ShaderNodeMapRange'); fold.inputs['From Min'].default_value, fold.inputs['From Max'].default_value = -.36, .36
    q.links.new(sp.outputs['Y'], fold.inputs['Value']); q.links.new(fold.outputs[0], rp.inputs[0]); q.links.new(rp.outputs[0], q.nodes['Principled BSDF'].inputs['Base Color'])
    x = rp.color_ramp.elements; x[0].position, x[0].color = 0, kit.lin('#b07f36'); x[1].position, x[1].color = 1, kit.lin('#d9ab5b')
    for at, col in ((.3, '#dcb264'), (.62, '#fff0c4'), (.74, '#fff7dc')): x.new(at).color = kit.lin(col)

    def layer(mat, off, deep, z, bevel):
        c = bpy.data.curves.new(name, 'FONT'); c.body = text; c.font = font; c.align_x = 'CENTER'; c.align_y = 'CENTER'; c.space_character = space; c.resolution_u = 24
        c.offset = off; c.extrude = deep; c.bevel_depth = bevel; c.bevel_resolution = 4; c.materials.append(mat)
        o = bpy.data.objects.new(name, c); o.rotation_euler = (TILT, 0, 0); o.location = Vector((0, -math.sin(TILT) * z, math.cos(TILT) * z)); s.collection.objects.link(o); return o
    back = layer(side, .052, .13, -.15, .012); layer(navy, .036, .02, .0, .004); layer(face, -.004, .025, .045, .016)

    def area(at, w, h, power, col='#ffffff'):
        l = bpy.data.lights.new('a', 'AREA'); l.shape = 'RECTANGLE'; l.size = w; l.size_y = h; l.energy = power; l.color = kit.lin(col)[:3]; o = bpy.data.objects.new('a', l); o.location = at
        o.rotation_euler = (-Vector(at)).to_track_quat('-Z', 'Y').to_euler(); s.collection.objects.link(o)
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; n = w.node_tree; bg = n.nodes['Background']   # 위는 밝고 아래는 어두운 하늘 → 금속에 위아래 결이 생김
    t, g, r = n.nodes.new('ShaderNodeTexCoord'), n.nodes.new('ShaderNodeSeparateXYZ'), n.nodes.new('ShaderNodeValToRGB')
    n.links.new(t.outputs['Generated'], g.inputs[0]); n.links.new(g.outputs['Y'], r.inputs[0]); n.links.new(r.outputs[0], bg.inputs[0])
    e = r.color_ramp.elements; e[0].position, e[0].color = .0, kit.lin('#7a5a30'); e[1].position, e[1].color = 1, kit.lin('#fff6dc')
    for p, col in ((.38, '#b99763'), (.5, '#fff2cf'), (.62, '#ecd7a8')): k = e.new(p); k.color = kit.lin(col)
    bg.inputs[1].default_value = 1.0
    area((-4, 5, 7), 5, 1.4, 200, '#fff8e8'); area((3, -5, 4), 6, 1, 90, '#ffd9a0'); area((0, 1, 9), 7, .5, 110)
    c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; o = bpy.data.objects.new('c', c); o.location = (0, 0, 12); s.collection.objects.link(o); s.camera = o
    bpy.context.view_layer.update(); W = back.dimensions.x + .3; H = 1.15; c.ortho_scale = max(W, H); s.render.resolution_x = size; s.render.resolution_y = int(size * H / W)
    if H > W: c.sensor_fit = 'HORIZONTAL'; c.ortho_scale = W
    p = f'/tmp/word-{name}.png'; s.render.filepath = p; bpy.ops.render.render(write_still=True)
    if not save: return
    im = Image.open(p); im = im.crop(im.getbbox()); im.save(os.path.join(OUT, f'{name}.webp'), quality=92, alpha_quality=100, method=6); print(name, im.size)


only = sys.argv[2:] or ['1', '2', '3', '4']
for k in only:
    render(k, f'lv-{k}', 300, 1)
