# 접속 화면의 비행기 창가(객실 벽 · 창틀 · 날개)를 Blender(bpy)로 그림: python cabin.py pc|ph 100 40
import bpy, numpy as np, sys, os
TMP=os.environ.get('OUT','/tmp/')+'/'
from math import *
MODE=sys.argv[1]; SCALE=int(sys.argv[2]); SMP=int(sys.argv[3])
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; col=sc.collection
def mat(n,c,r,spec=.35,emit=None):
    m=bpy.data.materials.new(n);m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(*c,1);b.inputs['Roughness'].default_value=r;b.inputs['Specular IOR Level'].default_value=spec;return m
wall=mat('wall',(.60,.62,.66),.48); inner=mat('inner',(.50,.52,.56),.35); shade=mat('shade',(.62,.62,.63),.55); wing=mat('wing',(.55,.58,.63),.32,.5)
nt=wall.node_tree; nz=nt.nodes.new('ShaderNodeTexNoise');nz.inputs['Scale'].default_value=900;bp=nt.nodes.new('ShaderNodeBump');bp.inputs['Strength'].default_value=.05;bp.inputs['Distance'].default_value=.0004
tc=nt.nodes.new('ShaderNodeTexCoord');nt.links.new(tc.outputs['Object'],nz.inputs['Vector']);nt.links.new(nz.outputs[0],bp.inputs['Height']);nt.links.new(bp.outputs[0],nt.nodes['Principled BSDF'].inputs['Normal'])
def mesh(n,v,f,m,smooth=True):
    me=bpy.data.meshes.new(n);me.from_pydata([tuple(p) for p in v],[],f);me.materials.append(m)
    if smooth: me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    o=bpy.data.objects.new(n,me);col.objects.link(o);return o
N=360
th=np.linspace(0,2*pi,N,endpoint=False)
def contour(a,b,p):
    c,s=np.cos(th),np.sin(th);r=(np.abs(c/a)**p+np.abs(s/b)**p)**(-1/p);return np.stack([r*c,r*s],1)
def rect(hx,z0,z1):
    c,s=np.cos(th),np.sin(th);r=np.minimum(hx/np.maximum(np.abs(c),1e-9),np.where(s>0,z1,-z0)/np.maximum(np.abs(s),1e-9));return np.stack([r*c,r*s],1)
PX=.95; ZU,ZD=1.2,-1.2
def ss(x): x=np.clip(x,0,1);return x*x*(3-2*x)
def unit(cx,closed=False):
    A=(.137,.194)      # 안쪽 구멍(반너비, 반높이)
    rings=[]
    R=rect(PX,ZD,ZU)
    O=contour(A[0]+.050,A[1]+.056,3.0)     # 벽에서 꺾이기 시작하는 테두리
    for k in np.linspace(1,0,26):           # 칸 가장자리 → 테두리
        q=k**1.6; p=O*(1-q)+R*q; y=0.0
        if k>.985: y=.0030
        rings.append((p,y))
    M=20
    for i in range(1,M+1):                  # 오목하게 들어가는 깔때기
        k=i/M; g=.050*(1-k)+.006; gz=.056*(1-k)+.006
        y=.058*(ss(k)*.55+.45*k**2.2)
        rings.append((contour(A[0]+g,A[1]+gz,3.0+.1*k),y))
    for e,y in((.0045,.0585),(.0025,.0582),(.0008,.0592),(0,.0615),(0,.072),(.004,.0735)):
        rings.append((contour(A[0]+e,A[1]+e,3.1),y))
    v=[];f=[]
    for p,y in rings:
        for a,b in p: v.append((cx+a,y,b))
    for i in range(len(rings)-1):
        for j in range(N):
            k=(j+1)%N; f.append((i*N+j,i*N+k,(i+1)*N+k,(i+1)*N+j))
    mesh('unit',v,f,wall)
    # 바깥 창틀(두 번째 유리 테두리)
    rr=[(contour(A[0]+.03,A[1]+.03,3.1),.080),(contour(A[0]-.004,A[1]-.004,3.1),.080),(contour(A[0]-.007,A[1]-.007,3.1),.083),(contour(A[0]-.007,A[1]-.007,3.1),.10)]
    v=[(cx+a,y,b) for p,y in rr for a,b in p]; f=[(i*N+j,i*N+(j+1)%N,(i+1)*N+(j+1)%N,(i+1)*N+j) for i in range(3) for j in range(N)]
    mesh('frame',v,f,inner)
    # 창 덮개: 살짝 내려와 있음
    h=A[1]*(2.0 if closed else .10); zt=A[1]+.03; zb=A[1]-h
    n=40; xs=np.linspace(-A[0]-.02,A[0]+.02,n); 
    prof=[(zt,.0762),(zb+.012,.0762),(zb+.010,.0745),(zb+.003,.0742),(zb,.0752),(zb,.079)]
    v=[(cx+x,y,z) for z,y in prof for x in xs]; f=[(i*n+j,i*n+j+1,(i+1)*n+j+1,(i+1)*n+j) for i in range(len(prof)-1) for j in range(n-1)]
    mesh('shade',v,f,shade)
unit(0)
# 날개: 오른쪽 아래에서 멀리 뻗음(탄 자리는 날개 뒤쪽)
def foil(xc,yc,zc,ch,thk):
    t=np.linspace(0,1,24);h=thk*ch*5*(.2969*np.sqrt(t)-.126*t-.3516*t**2+.2843*t**3-.1036*t**4)
    x=xc+ch*(.5-t); up=np.stack([x,np.full(24,yc),zc+h*1.1],1);lo=np.stack([x,np.full(24,yc),zc-h*.6],1)[::-1];return np.concatenate([up,lo])
secs=[(5.0,2.0,-2.75,6.2,.11),(3.35,8.0,-2.2,3.9,.10),(1.75,14.5,-1.45,2.1,.095),(1.22,16.2,-1.2,1.62,.09),(1.05,16.7,-1.0,1.35,.08),(.85,17.1,-.48,1.0,.07),(.60,17.3,.28,.62,.07)]
v=[];f=[];m=48
for s_ in secs: v+=list(foil(*s_))
for i in range(len(secs)-1):
    for j in range(m-1): f.append((i*m+j,i*m+j+1,(i+1)*m+j+1,(i+1)*m+j))
w=mesh('wing',v,f,wing)
n=wing.node_tree;P=n.nodes['Principled BSDF'];g=n.nodes.new('ShaderNodeNewGeometry');x=n.nodes.new('ShaderNodeSeparateXYZ');n.links.new(g.outputs['Normal'],x.inputs[0])
ab=n.nodes.new('ShaderNodeMath');ab.operation='ABSOLUTE';n.links.new(x.outputs[2],ab.inputs[0])
rp=n.nodes.new('ShaderNodeValToRGB');rp.color_ramp.elements[0].color=(.045,.055,.09,1);rp.color_ramp.elements[1].color=(.135,.15,.20,1);n.links.new(ab.outputs[0],rp.inputs[0])
lw=n.nodes.new('ShaderNodeLayerWeight');lw.inputs[0].default_value=.12;mx=n.nodes.new('ShaderNodeMix');mx.data_type='RGBA';n.links.new(lw.outputs['Facing'],mx.inputs[0]);n.links.new(rp.outputs[0],mx.inputs[6]);mx.inputs[7].default_value=(.75,.54,.36,1)
n.links.new(mx.outputs[2],P.inputs['Emission Color']);P.inputs['Emission Strength'].default_value=1.0
# 빛: 창밖 구름빛(카메라에는 안 보임) + 해 + 객실의 희미한 푸른빛
im=bpy.data.images.load(TMP+'t.png');e=bpy.data.materials.new('sky');e.use_nodes=True;n=e.node_tree;n.nodes.clear()
ti=n.nodes.new('ShaderNodeTexImage');ti.image=im;em=n.nodes.new('ShaderNodeEmission');em.inputs[1].default_value=5.4;out=n.nodes.new('ShaderNodeOutputMaterial');n.links.new(ti.outputs[0],em.inputs[0]);n.links.new(em.outputs[0],out.inputs[0])
for k in (0,):
    me=bpy.data.meshes.new('p');c=k*PX*2;me.from_pydata([(c-.25,.16,-.3),(c+.25,.16,-.3),(c+.25,.16,.3),(c-.25,.16,.3)],[],[(0,1,2,3)]);uv=me.uv_layers.new();uv.data.foreach_set('uv',[0,0,1,0,1,1,0,1]);me.materials.append(e);o=bpy.data.objects.new('p',me);col.objects.link(o);o.visible_camera=False;o.visible_shadow=False;o.visible_transmission=False
def sun(n,rot,e_,c,ang):
    l=bpy.data.lights.new(n,'SUN');l.energy=e_;l.color=c;l.angle=ang;o=bpy.data.objects.new(n,l);col.objects.link(o)
    from mathutils import Vector
    o.rotation_euler=Vector(rot).to_track_quat('-Z','Y').to_euler();return o
sun('sun',(-.62,-1,-.20),5.5,(1,.70,.42),radians(1.2))
def area(loc,rot,size,p,c):
    l=bpy.data.lights.new('a','AREA');l.size=size;l.energy=p;l.color=c;o=bpy.data.objects.new('a',l);col.objects.link(o);o.location=loc
    from mathutils import Vector
    o.rotation_euler=(Vector(rot)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
area((.5,-1.3,1.5),(0,0,-.1),1.2,3.2,(.42,.60,1.0)); area((1.6,-1.6,-.6),(.8,0,0),1.5,.9,(.45,.60,1.0))
wd=bpy.data.worlds.new('w');sc.world=wd;wd.use_nodes=True;wd.node_tree.nodes['Background'].inputs[0].default_value=(.05,.09,.18,1);wd.node_tree.nodes['Background'].inputs[1].default_value=.25
cam=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',cam);col.objects.link(co);co.rotation_euler=(pi/2,0,0);co.location=(0,-.55,0);sc.camera=co;cam.sensor_width=36;cam.clip_start=.01
# 화면 높이(벽 위 m)와 창 중심의 화면 자리(0~1, 왼쪽 위부터)
W,H,FH,cx,cy={'pc':(2400,1350,.555,.29,.50),'ph':(1900,2532,1.0,.5,.32)}[MODE]
FW=FH*W/H; big=max(FW,FH); cam.sensor_fit='AUTO'; cam.lens=36*.55/big; cam.shift_x=(.5-cx)*FW/big; cam.shift_y=(cy-.5)*FH/big
r=sc.render;r.engine='CYCLES';sc.cycles.samples=SMP;sc.cycles.use_denoising=True;sc.cycles.device='CPU';sc.cycles.max_bounces=6;r.film_transparent=True;r.resolution_x=W;r.resolution_y=H;r.resolution_percentage=SCALE;r.image_settings.file_format='PNG';r.image_settings.color_mode='RGBA';r.image_settings.color_depth='8';sc.view_settings.view_transform='AgX';sc.view_settings.look='None';r.filepath=f'{TMP}cabin-{MODE}.png'
bpy.ops.render.render(write_still=True)
# 영상 자리(%): 카메라에서 본 시야 .80 x .60 → 벽 위 .44 x .33 m
vh=.80*.55/FH*100; vw=.60*.55/FW*100; print('VIDEO',MODE,round(cx*100-vw/2,3),round(cy*100-vh/2,3),round(vw,3),round(vh,3))
