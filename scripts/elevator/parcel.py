"""택배 기사와 상자 속의 것(캐릭터팀 14): python3 parcel.py 원본폴더 결과폴더
  329-2 닫힌 상자 · 331-1 불룩한 상자 · 332c-1 튀어나옴 → parcel.webp(닫힌 상자) + parcel-s.webp(불룩 · 솟음 둘 · 다 나옴을 옆으로 붙인 한 장)
  기사의 몸은 네 장 모두 329 의 것이라 상자만 바뀌고, 솟는 중간 그림은 332 의 괴물을 상자 안쪽으로 내려 상자 앞면에 가린 것(비틀지 않음)"""
import sys,os,numpy as np,haze
from PIL import Image
from scipy import ndimage as nd
P,OUT=sys.argv[1]+'/',sys.argv[2]+'/';H,D=640,320;K=np.array([.3,.59,.11])
raw={}
for n in('329-2','331-1','332c-1'): q,M=haze.cut(P+n+'.png');raw[n]=np.dstack([np.clip(q,0,255),M*255.])
W=raw['332c-1'].shape[1]+16;W+=W%2
def canvas(a,dx,dy=0):
    o=np.zeros((H,W,4));h,w=a.shape[:2];y0=max(0,dy);y1=min(H,h+dy);o[y0:y1,dx:dx+w]=a[y0-dy:y1-dy];return o
c=canvas(raw['332c-1'],8)
def fit(n,ref,y0,y1):                                                       # 신발과 바지가 가장 잘 겹치는 자리
    a=raw[n];w=a.shape[1];Lr=ref[...,:3]@K*(ref[...,3]>0);best=None
    for dy in range(-10,11):
        for dx in range(40,W-w-30):
            b=canvas(a,dx,dy);e=np.abs((b[...,:3]@K*(b[...,3]>0))[y0:y1:3,::2]-Lr[y0:y1:3,::2]).mean()
            if best is None or e<best[0]: best=(e,dx,dy)
    return best
f=fit('329-2',c,540,636);print('329 자리',f,W);dx=f[1];dy=f[2]
c=canvas(raw['332c-1'],8,-dy) if dy else c;A=canvas(raw['329-2'],dx);B=canvas(raw['331-1'],dx)
yy,xx=np.mgrid[:H,:W];X=xx-dx
def bake(a,live=1.):
    M=a[...,3]>120;i=nd.distance_transform_edt(~M,return_distances=False,return_indices=True);return np.asarray(haze.core(a[...,:3][i[0],i[1]].astype(np.float32),M,D=D,live=live,hands=False).resize((W//2,D),0)).astype(float)
dn=lambda x:np.asarray(Image.fromarray(x.astype(np.float32)).resize((W//2,D),Image.BOX))
LV=np.array([8,16,26,37,49,62,76,91,107,125.])
def step(t,m,hue,sharp=.8):
    ms=dn(m.astype(float));q=dn(np.where(m,t,0))/np.maximum(ms,.1);q=q+(q-nd.gaussian_filter(q,1.1))*sharp;g=LV[np.abs(q[...,None]-LV).argmin(-1)];return np.dstack([g*hue[0],g,g*hue[1],np.full(g.shape,255.)]),ms>.5
CARD=(1.05,.89);SKIN=(1.03,.93)
def hands(a): return (a[...,3]>120)&(((X<62)&(X>8))|((X>197)&(X<252)))&(yy>268)&(yy<340)&(a[...,0]>a[...,1]*1.33)&(a[...,0]>70)
def card(a,y0=178,x0=28,x1=230):                                            # 골판지: 위가 밝고 아래가 어두운 큰 빛 + 구겨진 결을 살림
    L=a[...,:3]@K;z=(X>x0)&(X<x1)&(yy>=y0)&(yy<333);m=z&(a[...,0]>a[...,2]*1.35)&(L>42)&(a[...,3]>120);hd=nd.binary_dilation(hands(a),iterations=1)
    m=nd.binary_closing(nd.binary_opening(m&~hd,iterations=2),iterations=5)&z&~hd;m=nd.binary_fill_holes(m)
    base=np.interp(yy,[185,205,212,250,300,333],[76,72,60,55,44,33])*np.interp(np.abs(X-129.5),[0,60,98],[1.04,1,.8]);loc=nd.gaussian_filter(L,1)-nd.gaussian_filter(L,16)
    return base*np.clip(L/138,.05,1.6)**2*(1+np.clip(loc/70,-.45,.5)),m
def put(o,t,m,hue): g,s=step(t,m,hue);o=o.copy();o[s]=g[s];return o
def grip(o,a): h=nd.binary_closing(hands(a),iterations=1);return put(o,18+58*np.clip((a[...,:3]@K-50)/120,0,1)**1.2,h,SKIN)      # 상자를 받친 손
body=bake(A);f0=grip(put(body,*card(A),CARD),A);f1=grip(put(body,*card(B),CARD),B)
# ---- 332: 기사(놀란 얼굴) + 상자 + 괴물
C=c;L=C[...,:3]@K;fig=C[...,3]>120;R,G,Bl=C[...,0],C[...,1],C[...,2];scared=bake(C);cx=W/2+3;ax=np.abs(xx-cx)
face=(ax<46)&(yy<128)                                                        # 기사의 놀란 얼굴
warm=fig&(R>Bl*1.18)&(L>62)&~face
flap=warm&(yy>172)&(yy<250)&(ax>66);front=(yy>200)&(yy<333)&(ax<96)
CR,cm=card(C,198);cm=(cm&(yy>=200))|flap;L16=nd.gaussian_filter(L,16);cr=np.where(flap,74*np.clip(L/150,.1,1.4)**2,CR)
hair=nd.binary_opening(fig&(L<78)&(ax<60)&(yy>166)&(yy<298)&(R<G*1.35)|fig&(ax<40)&(yy>172)&(yy<240),iterations=1)
rag=fig&(ax<np.where(yy<176,46,76))&(yy>136)&(yy<232)&~cm&~hair&~warm
skin=warm&~cm&(yy<200)&~((yy<150)&(ax<52)&(yy<128))
skin=nd.binary_opening(skin,iterations=1);l,n=nd.label(skin);keep=[k for k in range(1,n+1) if (l==k).sum()>90];skin=np.isin(l,keep)
skin=nd.binary_closing(skin,iterations=3)&fig&~face&~hair
loc=nd.gaussian_filter(L,1)-nd.gaussian_filter(L,9);far=np.interp(ax,[20,70,110,190],[.62,.8,1.05,1.15])      # 앞으로 뻗은 손이 가장 밝고 상자 속의 몸은 어두움
st=(12+88*np.clip((L-48)/135,0,1)**.95)*far*(1+np.clip(loc/45,-.5,.45));hl=np.clip((L-nd.gaussian_filter(L,5))/22,0,1);ht=8+46*np.clip((L-24)/62,0,1)**1.1+44*hl*np.interp(yy,[165,200,260,300],[1,.9,.6,.3]);rt=9+30*np.clip((L-20)/80,0,1)
hair=nd.median_filter(nd.binary_closing(hair,iterations=2),5);skin&=~hair;thing=skin|hair|rag;st=np.where((ax<42)&(yy>125),np.minimum(st,8+10*np.clip((L-60)/135,0,1)),st)      # 가슴 한가운데는 어둠에 묻음
tt=np.where(skin,st,np.where(hair,ht,rt))
RIM=206
def show(base,t,m,dx,dy):                                                    # 조각을 (dx, dy) 옮겨 상자 앞면 뒤에 둠
    m=np.roll(m,(dy,dx),(0,1))&(yy<RIM);return put(base,np.roll(t,(dy,dx),(0,1)),m,SKIN)
palm=lambda k:skin&(((xx-cx)*k)>72)
def rise(base,d,near,head):                                                  # 괴물을 d 만큼 내리고 손을 near 만큼 가운데로 모음. head 정수리를 옮기는 만큼
    o=base
    if not near: o=show(o,tt,rag|(skin&(ax<=72)),0,d)
    if head is not None: o=show(o,tt,hair,0,head)
    for k in(-1,1): o=show(o,tt,palm(k),-k*near,d)
    return o
hd=dn(face.astype(float))>.5;calm=f1.copy();f1s=f1.copy();f1s[hd]=scared[hd]
inside=(ax<84)&(yy>186)&(yy<204)
opened=lambda o:put(put(o,np.full((H,W),8.),inside,SKIN),cr,flap,CARD)
u1=rise(opened(calm),62,70,None);u2=rise(opened(f1s),30,0,-14)
cm=flap                                                                      # 상자 앞면은 네 장 모두 331 그대로라 갑자기 바뀌지 않음
last=put(f1s,cr,cm&~hair,CARD);last=put(last,np.full((H,W),9.),inside&~thing&~cm,SKIN);last=put(last,tt,thing,SKIN);last=grip(last,C) if 0 else last
rng=np.random.default_rng(14)
def blood(o,dy=0):                                                           # 뜯긴 자리의 피: 찢어진 윗변을 따라 번지고 앞면으로 몇 줄 흐름. 선명한 빨강은 여기만
    v=np.zeros((D,W//2));y=np.arange(D)[:,None];x=np.arange(W//2)[None];c2=cx/2;r=np.random.default_rng(14)
    for x0,y0,ln,w in((-33,104,30,1.1),(-28,105,11,1.3),(31,104,17,1.2),(37,105,36,1.)):
        q=(y-y0)/ln;wd=w*np.where(q>.86,1.25,1-.45*q);v=np.maximum(v,((q>=0)&(q<=1)&(np.abs(x-(c2+x0+.8*np.sin(y*.3+x0)))<wd))*(1-.35*np.abs(x-(c2+x0))/2.8)*(1-.3*q))
    n=nd.gaussian_filter(r.standard_normal((D,W//2)),1.6);n/=n.std();e=np.exp(-((np.abs(x-c2)-33)/9)**2)*np.exp(-((y-105)/5.)**2);v=np.maximum(v,np.where((e+.34*n>.72)&(np.abs(y-105)<11),.75+.25*np.clip(n,-1,1),0))
    ok=(v>.12)&(o[...,3]>120)&~(dn(hair.astype(float))>.5);lit=np.clip(o[...,1]/80,.25,1.15);R=v*lit*175;V=np.array([30,46,70,98,130,162.]);R=V[np.abs(R[...,None]-V).argmin(-1)];o=o.copy();o[ok]=np.dstack([R,R*.11,R*.1,np.full(R.shape,255.)])[ok];return o
def lunge(d,near):                                                            # 다 나온 채 손과 머리만 조각째 조금 옮긴 것(번갈아 보여 허우적거림)
    o=put(f1s,cr,cm&~hair,CARD);o=put(o,np.full((H,W),9.),inside&~thing&~cm,SKIN);o=put(o,tt,(rag|skin)&~palm(1)&~palm(-1),SKIN)
    for k in(-1,1): o=put(o,np.roll(tt,(d*(1 if k>0 else -1),-k*near),(0,1)),np.roll(palm(k),(d*(1 if k>0 else -1),-k*near),(0,1)),SKIN)
    return put(o,np.roll(tt,(6,3),(0,1)),np.roll(hair,(6,3),(0,1)),SKIN)
F=[f0,f1,u1,blood(u2),blood(last),blood(lunge(6,4))];ims=[Image.fromarray(np.clip(o,0,255).astype(np.uint8),'RGBA').resize((W,H),0) for o in F]
S=Image.new('RGBA',(W*5,H))
for k,i in enumerate(ims[1:]): S.paste(i,(k*W,0))
ims[0].save(OUT+'parcel.webp',lossless=True,quality=90,method=6);S.save(OUT+'parcel-s.webp',lossless=True,quality=90,method=6)
print('너비/키',W/H,'가운데',cx/W)
if len(sys.argv)>3:
    V=Image.new('RGB',(W*6,H),(34,36,34))
    for k,i in enumerate(ims): V.paste(i,(k*W,0),i)
    V.save(sys.argv[3])
