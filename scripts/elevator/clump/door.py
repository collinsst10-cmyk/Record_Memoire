"""문 앞의 덩어리(243-2). 확대가 아니라 앞에 있는 팔다리가 몸보다 빨리 다가오는 시차로 들어옴"""
import numpy as np, cv2, sys
from scipy import ndimage as nd
from PIL import Image
from door243 import style, step
A=cv2.imread('/mnt/project-files/243-2.png')[:,:,::-1].astype(np.float32); A[:int(.045*A.shape[0]),:int(.09*A.shape[1])]*=.1
A=cv2.resize(A,(765,1360),interpolation=cv2.INTER_AREA); h,w=A.shape[:2]; L=style(A,lines=5)
yy,xx=np.mgrid[:h,:w].astype(np.float32)
def line(pts,r):
    d=np.full((h,w),1e9,np.float32)
    for (ax,ay),(bx,by) in zip(pts[:-1],pts[1:]):
        ax*=w;bx*=w;ay*=h;by*=h; t=np.clip(((xx-ax)*(bx-ax)+(yy-ay)*(by-ay))/((bx-ax)**2+(by-ay)**2+1e-6),0,1); d=np.minimum(d,np.hypot(xx-ax-t*(bx-ax),yy-ay-t*(by-ay)))
    return np.clip(1.5-d/(r*w),0,1)
def along(p0,p1): 
    ax,ay,bx,by=p0[0]*w,p0[1]*h,p1[0]*w,p1[1]*h; return np.clip(((xx-ax)*(bx-ax)+(yy-ay)*(by-ay))/((bx-ax)**2+(by-ay)**2),0,1)
LIMB=[([(.40,.43),(.36,.40),(.32,.365)],.085,((.42,.44),(.30,.34)),.34),        # 허리에서 나온 손
      ([(.48,.44),(.60,.53),(.54,.60),(.48,.67)],.10,((.56,.42),(.47,.69)),.40),  # 스웨터 팔
      ([(.24,.66),(.26,.80),(.37,.91)],.10,((.22,.62),(.40,.93)),.46),            # 허벅지에서 나온 흰 소매
      ([(.68,.21),(.76,.33),(.82,.385)],.09,((.62,.20),(.84,.40)),.36)]           # 어깨 위의 다리
# 손은 통째로 오려 따로 얹음(늘이면 손가락이 잘림). (손목, 손이 있는 칸, 붙은 팔)
HAND=[((.362,.411),(.235,.315,.455,.425),0),((.50,.628),(.36,.622,.59,.725),1),((.318,.860),(.255,.850,.48,.975),2)]
sm=lambda v:v*v*(3-2*v)
MK=[sm(line(p,r)) for p,r,_,_ in LIMB]; AL=[sm(along(*a)) for *_,a,_ in LIMB]
ND=cv2.GaussianBlur(.10*np.clip(1-np.abs(yy/h-.38)/.5,0,1)*np.clip(1-np.abs(xx/w-.5)/.6,0,1),(0,0),30)
HM=list(np.load('hm.npy'))
_al=(np.max([cv2.dilate(m,np.ones((15,15),np.uint8)) for m in HM],0)*255).astype(np.uint8); B0=cv2.inpaint(L.clip(0,255).astype(np.uint8),_al,5,cv2.INPAINT_TELEA).astype(np.float32); LB=np.where(_al>0,cv2.GaussianBlur(np.minimum(B0,40),(0,0),4),L); AB=np.where(_al[...,None]>0,LB[...,None],A)
HA=[cv2.GaussianBlur(m,(0,0),.6) for m in HM]
def warp(ap,reach,ph,sq=1.):
    """ap 다가온 만큼(몸 0~1) · reach 팔다리마다 뻗은 만큼 · ph 꿈틀"""
    dx=np.zeros((h,w),np.float32); dy=dx.copy(); u,v=xx.copy(),yy.copy(); cx,cy=.55*w,.40*h
    for _ in range(9):
        X=np.clip(u,0,w-1).astype(np.float32); Y=np.clip(v,0,h-1).astype(np.float32); f=lambda m:cv2.remap(m,X,Y,cv2.INTER_LINEAR)
        s=1/(1-ap*(.10+f(ND))); ox=(u-cx)*(s-1); oy=(v-cy)*(s-1)
        # 몸통: 등마다 따로 부풀고 비틀림
        ox=ox+sq*w*.009*np.sin(ph*1.7+v/h*9); oy=oy+sq*h*.0045*np.sin(ph*2.3+u/w*7+v/h*5)
        for k,((p,r,_,g),m,a) in enumerate(zip(LIMB,MK,AL)):
            q=f(m)*f(a); rx,ry=p[0][0]*w,p[0][1]*h; z=1/(1-g*reach[k])-1; an=sq*.07*np.sin(ph*(2.1+.4*k)+k*1.9)
            ox=ox+q*((u-rx)*z*.75-(v-ry)*an); oy=oy+q*((v-ry)*z*.6+(u-rx)*an)
        u=.5*u+.5*(xx-ox); v=.5*v+.5*(yy-oy)
    # 손목이 어디로 갔는지: 앞으로 계산
    hs=[]
    for (wx,wy),_,k in HAND:
        X,Y=wx*w,wy*h; i=np.hypot(u-X,v-Y); j=np.unravel_index(i.argmin(),i.shape); hs.append((j[1],j[0],float(i.min())))
    return u.astype(np.float32),v.astype(np.float32),hs
def shot(ap,reach,ph,W=174,H=521,x0=.215,x1=.88,gain=1.,sq=1.,dim=1.):
    u,v,hs=warp(ap,reach,ph,sq); a,b=int(x0*w),int(x1*w); R=lambda m:cv2.resize(m[:,a:b],(W,H),interpolation=cv2.INTER_AREA); WP=lambda m:cv2.remap(m,u,v,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE); P_,C_,LM=WP(LB),WP(AB),np.max([WP(m*q) for m,q in zip(MK,AL)],0)
    for ((wx,wy),_,k),m,(X,Y,_e) in zip(HAND,HA,hs):
        z=(1/(1-LIMB[k][3]*reach[k]))**1.15/(1-ap*.14); an=np.degrees(sq*.10*np.sin(ph*(2.1+.4*k)+k*1.9+.5)); M=cv2.getRotationMatrix2D((wx*w,wy*h),an,z); M[:,2]+=(X-wx*w,Y-wy*h); g=lambda q:cv2.warpAffine(q,M,(w,h),flags=cv2.INTER_LINEAR)
        al=g(m); sh=cv2.GaussianBlur(np.roll(al,(int(8*z),0),(0,1)),(0,0),5*z)*.6; P_=P_*(1-sh)*(1-al)+g(L*m); LM=np.maximum(LM,al); C_=C_*((1-sh)*(1-al))[...,None]+g(A*m[...,None])
    p,c=R(P_),R(C_); lim=R(LM)
    y=np.linspace(0,1,H)[:,None]; x=np.linspace(-1,1,W)[None]
    skin=np.clip((c[...,0]/(c[...,2]+8)-1.28)/.25,0,1)*np.clip((p-70)/30,0,1)*np.clip((c[...,0]-110)/40,0,1); skin=nd.gaussian_filter(nd.median_filter(skin,3),.6)
    lit=np.interp(y,[0,.08,.25,.45,.7,1],[.5,.95,1,.74,.52,.32])*(1-.5*np.abs(x)**2.4); lit=lit+(np.maximum(lit,.8)-lit)*lim*.75
    q=np.clip((p-14)/150,0,1.1); z=5+94*q**1.45*lit; z=z*(1-skin)+np.maximum(z,(16+98*np.clip((p-50)/150,0,1)**1.3)*np.interp(y,[0,.6,1],[1,.97,.97]))*skin
    z=step(z*gain*dim); hue=np.dstack([z*1.03,z,z*.93]); hue=hue*(1-skin[...,None]*.5)+np.dstack([z*1.09,z*.99,z*.88])*skin[...,None]*.5
    return np.clip(hue,0,255).round().astype(np.uint8)
if __name__=='__main__':
    P=[(0,[0]*4,0),(.5,[.1,.2,.2,.15],.8),(1.1,[.45,.5,.5,.5],1.6),(1.7,[.9,.8,.8,.8],2.6)]
    ims=[shot(*p) for p in P]; o=np.hstack([np.pad(i,((0,0),(0,4),(0,0))) for i in ims]); Image.fromarray(np.clip(o*1.5,0,255).astype(np.uint8)).resize((o.shape[1]*2,o.shape[0]*2),0).save('d.png')
