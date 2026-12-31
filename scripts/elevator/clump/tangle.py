"""41 엉켜 붙은 주민들 — 움직임 견본(새 그림 없이). python3 tangle.py 결과폴더 [still]
  얼굴 · 손은 128e-1~4 · 128c-1 의 칠을 빌리고, 몸은 한 덩어리 높이 지도로 빚어 거의 까맣게 칠함(오려 붙인 종이가 되지 않게).
  좌표: 복도 소실점 기준. 바닥이 소실점에서 f 점 아래에 보이는 거리에 덩어리를 세움. 복도 반너비 .73f, 천장 1.33f, 사람 키 1.52f"""
import sys, numpy as np
from PIL import Image
from scipy import ndimage as nd
out=sys.argv[1]; G='/mnt/project-files/'; HP=G+'elevator/people/hang/'
W,H,S=268,583,3; X0,X1,Y0,Y1=16,190,12,533; VX,VY=104,210
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def lum(c): return c[...,0]*.3+c[...,1]*.59+c[...,2]*.11
def noise(sh,sg,seed):
    n=nd.gaussian_filter(np.random.default_rng(seed).standard_normal(sh).astype(np.float32),sg); return n/n.std()
# ---- 얼굴 다섯: 바로 세우고, 눈은 검은 구멍으로 ----
TW,TH=240,300                                                     # 얼굴 칸: 눈 가운데 (120,130), 눈 사이 72
def tex(name,el,er,chin,flip,warp=(1,1),mir=False,seed=0,half=.55,eye=1.):
    im=Image.open(G+name).convert('RGB'); w,h=im.size
    if flip: im=im.transpose(Image.ROTATE_180); el,er,chin=(1-er[0],1-er[1]),(1-el[0],1-el[1]),(1-chin[0],1-chin[1])
    a=np.asarray(im.resize((900,900*h//w),Image.LANCZOS)).astype(np.float32); hh,ww=a.shape[:2]
    L=np.array([el[0]*ww,el[1]*hh]); R=np.array([er[0]*ww,er[1]*hh]); M=(L+R)/2; ax=(R-L)/72.; C=np.array([chin[0]*ww,chin[1]*hh]); dn=(C-M)/100.
    y,x=np.mgrid[:TH,:TW].astype(np.float32); u=(x-120)*(-1 if mir else 1); v=(y-130)
    u=u/warp[0]*(1+.0012*(warp[1]-1)*100*np.clip(v,0,100)/100); v=np.where(v>0,v/warp[1],v)
    px=M[0]+ax[0]*u+dn[0]*v; py=M[1]+ax[1]*u+dn[1]*v
    c=np.stack([nd.map_coordinates(a[...,k],[py,px],order=1,mode='nearest') for k in range(3)],-1)
    r,g,b=c[...,0],c[...,1],c[...,2]; mg=np.minimum(r,b)-g; al=1-ss(25,90,mg); r=np.where(mg>0,np.minimum(r,g*1.1+3),r); b=np.where(mg>0,np.minimum(b,g),b); c=np.stack([r,g,b],-1)
    e=np.hypot((x-120)/(np.where(y<150,96,88)*warp[0]),np.where(y>150,(y-150)/(98*warp[1]),(y-150)/146)); al=al*(1-ss(.84,1.04,e)); ed=1-.8*ss(.62,1.,e)
    q=lum(c)/255; q=np.where(q>.5,.5+(q-.5)*.75,q)
    n=noise((TH,TW),9,seed); n2=noise((TH,TW),3,seed+1)
    k=q**1.35*1.25*(1-.34*ss(.3,1.4,n))*(1-.14*ss(.4,1.5,n2))
    k*=1-half*ss(120,185,x) if seed%2 else 1-half*ss(120,55,x)      # 한쪽은 어둠에
    k*=(1-.45*ss(75,30,y))*ed
    st=np.zeros_like(k)
    for ex in (-36,36):
        dx=(x-120-ex*warp[0]); dy=(y-131); d=np.hypot(dx/(23*eye),dy/(18*eye)); d+=.10*n2*.6; st=np.maximum(st,1-ss(.72,1.25,d))
        rg=np.random.default_rng(seed*7+int(ex)+50)
        for _ in range(3):
            c0=rg.uniform(-11,11); ln=rg.uniform(18,62); t=dy/ln; st=np.maximum(st,np.where((t>0)&(t<1),(1-ss(.6,1.6,np.abs(dx-c0-2*np.sin(dy*.1))/(1.6*(1.2-t))))*.75,0))
    k*=1-.98*st; gy=np.maximum(lum(c),1)[...,None]; t=1+(c/gy-1)*.36
    return np.concatenate([k[...,None]*t*np.array([246,252,240]),al[...,None]],-1)
F=[tex('128e-4.png',(.378,.6125),(.632,.6125),(.50,.357),True,(1,1),False,3),
   tex('128e-1.png',(.375,.643),(.657,.643),(.50,.414),True,(.84,1.14),True,4,.7),           # 길고 좁은 얼굴
   tex('128e-2.png',(.378,.584),(.641,.584),(.50,.325),True,(1.0,.94),False,5,.6,1.12),
   tex('128e-3.png',(.378,.598),(.616,.598),(.49,.36),True,(.9,1.02),True,6,.75),
   tex('128c-1.png',(.42+.28*.415,.2+.2*.48),(.42+.28*.655,.2+.2*.515),(.42+.28*.47,.2+.2*.87),False,(1.08,1.),False,7,.5,1.15)]  # 살집 있는 얼굴
def handtex(name,box,flip,mir):
    im=Image.open(G+name).convert('RGB'); w,h=im.size; im=im.crop([int(box[0]*w),int(box[1]*h),int(box[2]*w),int(box[3]*h)])
    if mir: im=im.transpose(Image.FLIP_LEFT_RIGHT)
    a=np.asarray(im.resize((160,160),Image.LANCZOS)).astype(np.float32); r,g,b=a[...,0],a[...,1],a[...,2]
    al=ss(34,58,lum(a))*(1-ss(25,90,np.minimum(r,b)-g))*ss(3,9,r-b); yy,xx=np.mgrid[:160,:160]; al=al*(1-((xx>104)&(yy>126)))*(1-((xx>112)&(yy<(46 if '3.png' in name else 30)))); al=nd.gaussian_filter(nd.grey_closing(al,5),.8); gy=lum(a)[...,None]; return np.concatenate([(gy+(a-gy)*.42)*.95,al[...,None]],-1)
HT=[handtex('128e-1.png',(0,.30,.32,.62),0,0),handtex('128e-1.png',(.68,.30,1,.62),0,1),handtex('128e-3.png',(0,.26,.24,.56),0,0)]
def samp(t,u,v): 
    return np.stack([nd.map_coordinates(t[...,k],[v,u],order=1,cval=0) for k in range(4)],-1)
# ---- 사람들: 머리 자리(x,y) · 기울기(도) · 얼굴 · 앞뒤(z) · 크기 ----
P=[(-.02,-.34,-9,0,.30,1),(-.40,-.30,14,1,.22,1),(.36,-.36,17,2,.25,1),(-.20,-.78,-34,3,.24,1),(.20,-.72,28,4,.20,1),
   (-.52,-.70,-62,2,.12,1),(.55,-.76,71,0,.12,1),(.02,-1.10,163,1,.22,1),(-.36,-1.10,-118,4,.14,1),(.42,-1.12,128,3,.15,1),
   (-.60,-.02,-20,3,.12,1),(.60,.02,24,1,.13,1),(.11,.09,-16,3,.24,1),(-.23,.08,22,2,.20,1),(.38,.20,-30,4,.14,1),(-.02,.36,38,1,.14,1),(-.44,.36,-41,0,.10,1),
   (.20,-.47,24,2,.13,1),(-.21,-.50,-31,3,.12,1),(.17,.46,29,2,.12,1),(-.15,.60,-13,3,.10,1)]
LINK=[(0,2),(0,12),(1,13),(2,4),(3,0),(3,5),(4,7),(5,1),(6,2),(7,3),(8,5),(9,6),(10,1),(11,2),(12,14),(13,16),(14,11),(15,13),(16,10),(12,2),(1,0),(8,7),(9,4),(15,14),(17,0),(18,17),(19,12),(20,13)]
COL=np.array([[20,21,18],[22,20,17],[18,20,20],[22,22,20],[18,18,15],[23,21,18]],np.float32)
def mass(f,n=17,lit=((0,1.),),amb=.10,jit=0.,seed=0,cloth=1.,tilt=0.,faces={},fa=1.,hd_=.93):
    w,h=(X1-X0)*S,(Y1-Y0)*S; y,x=np.mgrid[:h,:w].astype(np.float32); x=((x+.5)/S+X0-VX)/f; y=((y+.5)/S+Y0-VY)/f
    Hh=np.full((h,w),-1.,np.float32); own=np.zeros((h,w),np.int32); K=.035
    GX,GY=x,y
    def box(x0,x1,y0,y1):
        f_=lambda q,o,V,m:int(np.clip(((q*f+V)-o)*S,0,m)); return np.s_[f_(y0,Y0,VY,h):f_(y1,Y0,VY,h)+1,f_(x0,X0,VX,w):f_(x1,X0,VX,w)+1]
    def put(z,i,b):
        H0=Hh[b]; own[b]=np.where(z>H0,i,own[b]); d=np.clip(.5+.5*(z-H0)/K,0,1); Hh[b]=np.where(z>-.9,np.where(H0>-.9,H0*(1-d)+z*d+K*d*(1-d),z),H0)
    def cap(ax,ay,az,bx,by,bz,ra,rb,i,wob=0):
        m_=max(ra,rb)+abs(wob)+.005; b=box(min(ax,bx)-m_,max(ax,bx)+m_,min(ay,by)-m_,max(ay,by)+m_); x,y=GX[b],GY[b]
        if x.size==0: return
        vx,vy=bx-ax,by-ay; t=np.clip(((x-ax)*vx+(y-ay)*vy)/(vx*vx+vy*vy+1e-6),0,1); L=np.hypot(vx,vy)+1e-6
        off=((x-ax)*vy-(y-ay)*vx)/L-wob*np.sin(np.pi*t); r=ra+(rb-ra)*t; d=np.where((t>0)&(t<1),np.abs(off),np.hypot(x-ax-vx*t,y-ay-vy*t)); q=d/r
        put(np.where(q<1,az+(bz-az)*t+r*np.sqrt(np.clip(1-q*q,0,1)),-1.),i,b)
    rg=np.random.default_rng(90+seed); ps=[]
    for i,p in enumerate(P):
        j=rg.uniform(-1,1,3); ps.append((p[0]+j[0]*.05*(seed>0),p[1]+j[1]*.05*(seed>0),p[2]+j[2]*9*(seed>0)+jit*(1 if i%2 else -1)*(6+i%3*3)+tilt*(1 if p[0]<0 else -1),faces.get(i,(p[3]+seed*(i%3))%5),p[4],p[5]))
    ps_=[p for i,p in enumerate(ps) if i<n]
    # 몸통 · 다리
    for i,(px,py,a,_,z,s) in enumerate(ps_):
        an=np.radians(a*.62); dx,dy=-np.sin(an),np.cos(an); nx,ny=dy,-dx                      # 목에서 몸이 뻗는 쪽
        cx,cy=px+dx*.24,py+dy*.24; ex,ey=cx+dx*.42,min(cy+dy*.42,.70)
        cap(cx-nx*.13,cy-ny*.13,z-.13,cx+nx*.13,cy+ny*.13,z-.13,.085,.085,i); cap(cx,cy,z-.17,ex,ey,z-.24,.17,.14,i,.02)
        cap(px+dx*.13,py+dy*.13,z-.13,cx,cy,z-.12,.055,.075,i)
        if py>-.5:
            for q_ in (-1,1):                                                                   # 다리와 구두: 걸음마다 어긋난 자리
                kx,ky=ex+q_*rg.uniform(.05,.09),ey+(1-ey)*.45; fx,fy=ex+q_*rg.uniform(.03,.15)+rg.uniform(-.06,.06),rg.uniform(.90,.99)
                cap(ex+q_*.05,ey,z-.27,kx,ky,z-.24,.095,.066,i); cap(kx,ky,z-.24,fx,fy-.03,z-.29,.064,.043,i); cap(fx,fy-.02,z-.27,fx+q_*.02,fy,z-.22,.036,.040,i)
    hs=[]
    for k,(i,j) in enumerate(LINK):                                                            # 팔: 남의 어깨 · 머리를 감쌈
        if i>=n or j>=n: continue
        A,B=ps[i],ps[j]; an=np.radians(A[2]*.62); s=1 if (B[0]-A[0])*np.cos(an)+(B[1]-A[1])*np.sin(an)>0 else -1
        ax,ay=A[0]-np.sin(an)*.25+np.cos(an)*.16*s,A[1]+np.cos(an)*.25+np.sin(an)*.16*s
        r=np.random.default_rng(k); bx,by=B[0]+r.uniform(-.10,.10),B[1]+.21+r.uniform(-.03,.06); mx,my=(ax+bx)/2+(by-ay)*.22,(ay+by)/2+.10-(bx-ax)*.12
        z=max(A[4],B[4]); cap(ax,ay,A[4]-.08,mx,my,z+.0,.068,.055,i,.01); cap(mx,my,z+.0,bx,by,z+.03,.056,.040,i,.01)
        hs.append((bx,by,np.arctan2(by-my,bx-mx),z+.06,k%3,k))
    pxs=f*S; fold=noise((h,w),(max(1.2,.035*pxs),max(.8,.014*pxs)),5+seed)+.6*noise((h,w),(max(.8,.012*pxs),max(1.,.03*pxs)),6)
    HH=np.where(Hh>-.9,Hh+.0065*fold,-.3); gy,gx=np.gradient(nd.gaussian_filter(HH,.004*pxs)); gx*=pxs; gy*=pxs
    nz=1/np.sqrt(1+gx*gx+gy*gy); dif=np.clip((-gy*-.80*-1+.0*gx+.38)*nz,0,1.3); dif=np.clip((gy*.85+.32)*nz,0,1.2)
    ao=np.clip(1+(Hh-nd.gaussian_filter(np.where(Hh>-.9,Hh,-.05),.055*pxs))*9,.04,1.25)
    a=ss(-.95,-.9,Hh)
    LF=np.zeros((h,w),np.float32); lk=dict(lit)
    for i,g in lit: LF+=g*np.exp(-(np.hypot((x-ps[i][0]),(y-ps[i][1]-.04)/1.15)/.21)**2)
    top=.12+.88*ss(.75,-.35,y)
    c=COL[own%6]*(dif*ao*(amb*12*top+LF*1.25)*cloth)[...,None]
    G_=(Hh,LF,top,c,a)
    for i in np.argsort([p[4] for p in ps_]):                                                  # 얼굴
        px,py,a_,ti,z,s=ps_[i]; an=np.radians(a_); hw=.098*s; bb=box(px-.42,px+.42,py-.42,py+.42); x,y=GX[bb],GY[bb]
        if x.size==0: continue
        dx,dy=x-px,y-py; Hh,LF,top,c,a=G_[0][bb],G_[1][bb],G_[2][bb],G_[3][bb],G_[4][bb]
        u=(dx*np.cos(an)+dy*np.sin(an))/hw*72+120; v=(-dx*np.sin(an)+dy*np.cos(an))/hw*72+140
        t=samp(F[ti],u,v); hz=z+.05*np.sqrt(np.clip(1-((u-120)/86)**2-((v-150)/115)**2,0,1))+.055; vis=t[...,3]*ss(-.012,.012,hz-Hh)
        # 머리카락: 사람마다 다른 모양(짧고 삐죽 · 옆으로 늘어진 긴 머리 · 숱 없는 머리). 윤곽이 원판이 되지 않게 가닥마다 길이가 다름
        th=np.arctan2(v-120,u-120); hk=i%3; w_=(.10*np.sin(th*5+i*2.1)+.09*np.sin(th*11+i*3.7)+.07*np.sin(th*23+i))
        R_=np.hypot((u-120)/84,(v-118)/(104 if hk<2 else 92)); hair=(1-ss(.86,.98,R_+w_*(.9 if hk<2 else .3)))*ss(150,118,v)
        vis=vis*(1-ss(.90,1.0,R_+w_*.6)*ss(140,110,v))
        if hk==1:
            sd=np.abs(u-120-6*np.sin(v/31+i)); ln=215+38*np.sin(u*.35+i)+22*np.sin(u*.9); hair=np.maximum(hair,ss(56,66,sd)*(1-ss(88,99,sd+6*np.sin(v/17+i)))*ss(70,95,v)*(1-ss(-14,4,v-ln)))
        hair=hair*ss(-.03,.0,z+.03-Hh); c=c*(1-hd_*hair[...,None]); a=np.maximum(a,hair*.97)
        g=lk.get(i,0); L_=amb*fa*(.75+.5*((i*37)%5)/5)*np.maximum(top,.72*(fa>1))*.95+np.minimum(LF,1.)*(.95 if g else .30); fc=t[...,:3]*L_[...,None]; c=c*(1-vis[...,None])+fc*vis[...,None]; a=np.maximum(a,vis); G_[3][bb]=c; G_[4][bb]=a
    for bx,by,an,z,ti,k in hs:                                                                  # 손
        hw=.088; bb=box(bx-.24,bx+.24,by-.24,by+.24); x,y=GX[bb],GY[bb]
        if x.size==0: continue
        dx,dy=x-bx,y-by; Hh,LF,top,c=G_[0][bb],G_[1][bb],G_[2][bb],G_[3][bb]; m=-1 if k%2 else 1
        u=(dx*np.cos(an)+dy*np.sin(an))/hw*80+44; v=(-dx*np.sin(an)+dy*np.cos(an))*m/hw*80+80
        t=samp(HT[ti],u,v); vis=t[...,3]*ss(-.05,-.02,z+.03-Hh)*ss(4,52,u)*ss(2,22,v)*ss(158,138,v); fc=t[...,:3]*(amb*1.0*top+np.minimum(LF,1)*.5)[...,None]; c=c*(1-vis[...,None])+fc*vis[...,None]; G_[3][bb]=c
    c,a=G_[3],G_[4]
    c=c*a[...,None]; q=lambda z:z.reshape(Y1-Y0,S,X1-X0,S,-1).mean((1,3)); R=np.zeros((H,W,4),np.float32); R[Y0:Y1,X0:X1,:3]=q(c); R[Y0:Y1,X0:X1,3]=q(a[...,None])[...,0]
    return R
# ---- 문틀을 쥐는 손(손톱 끝까지 문틀 앞면 안에서 끝남) ----
GAP=np.asarray(Image.open(HP+'gap-hand.webp').convert('RGBA')).astype(np.float32)
def grip(side,hy,hh,sk,g,seed,vf=False):
    s=4; y,x=np.mgrid[:H*s,:W*s].astype(np.float32); x=(x+.5)/s; y=(y+.5)/s; gh,gw=GAP.shape[:2]
    lx=(x-1.4)/18.2 if side==0 else (204.8-x)/17.4; ly=(y-hy)/hh+(lx-.5)*sk; ly=1-ly if vf else ly
    lx=lx-np.interp(ly,[.12,.39,.65,.88],np.random.default_rng(seed).uniform(-.02,.13,4)); u,v=lx*gw-.5,ly*gh-.5
    t=np.stack([nd.map_coordinates(GAP[...,k],[v,u],order=1,cval=0) for k in range(4)],-1); al=t[...,3]/255; L=lum(t)/255; n=noise(x.shape,7,seed)
    k=L**2.5*(1-.4*ss(.2,1.3,n))*(1-.8*ss(.74,1,lx))*g; gy=np.maximum(L*255,1)[...,None]; c=k[...,None]*(1+(t[...,:3]/gy-1)*.35)*np.array([214,212,198])
    q=lambda z:z.reshape(H,s,W,s,-1).mean((1,3)); return np.concatenate([q(c*al[...,None]),q(al[...,None])],-1)
GR=[(0,132,40,.02,1.05,1),(1,168,37,-.17,.95,2),(0,236,34,-.16,.8,3,True),(1,262,42,.10,.9,4,True),(0,322,38,.14,.75,5),(1,87,33,.12,.65,6),(1,372,36,-.10,.6,7)]
GP=[grip(*g) for g in GR]
hall=np.asarray(Image.open(HP+'빈복도.png').convert('RGB').resize((W,H),Image.BOX)).astype(np.float32)
door=np.zeros((H,W,1),np.float32); door[Y0:Y1,X0:X1]=1
Q=lambda c:np.clip(np.round(c/4)*4,0,255)
def comp(m=None,dim=1.,cab=1.,hands=(),fl=1.):
    c=hall*(door*dim+(1-door)*cab)
    if m is not None:
        # 덩어리 둘레 바닥 · 벽에 그늘
        sh=nd.gaussian_filter(m[...,3],7)[...,None]*.55*door; c=c*(1-sh); c=c*(1-m[...,3:])+Q(m[...,:3]*fl)
    for i,g in hands:
        p=GP[i]; o=1 if GR[i][0]==0 else -1
        if g<1: p=nd.shift(p,(0,-o*7*(1-g),0),order=0)
        s=np.maximum(nd.shift(nd.gaussian_filter(p[...,3],1.),(2.5,o)),nd.shift(p[...,3],(2,o),order=0)*.9)[...,None]*.88
        c=c*(1-s*(1-p[...,3:])); c=c*(1-p[...,3:])+Q(p[...,:3]*fl)
    return np.clip(c,0,255)
def im(a,k=2): return Image.fromarray(a.round().astype(np.uint8)).resize((W*k,H*k),0)
B=[dict(f=78,n=12,lit=((0,1.15),),amb=.085,seed=0,faces={0:1},cloth=.42,fa=.55,hd_=.6),dict(f=132,n=15,lit=((4,1.1),),amb=.085,seed=1,faces={4:2},cloth=.65,fa=.8,hd_=.75),dict(f=212,n=17,lit=((13,1.05),),amb=.10,seed=2,faces={13:3}),
   dict(f=318,n=21,fa=2.1,lit=((0,1.),),amb=.14,seed=0,faces={0:0,12:1}),dict(f=322,n=21,fa=2.1,lit=((12,1.),),amb=.14,seed=0,faces={0:0,12:1},tilt=13)]
DIM=[.8,.62,.5,.4,.4]
def run(b): return mass(**b)
if __name__=='__main__':
    from multiprocessing import Pool
    J=(1.,-.5,.2); jobs=[dict(b,jit=j) for b in B for j in (0.,)+J]
    with Pool() as p: RR=p.map(run,jobs,chunksize=1)
    ms=RR[::4]; six=[(i,1) for i in range(6)]; sev=[(i,1) for i in range(7)]
    fs=[comp(ms[0],DIM[0]),comp(ms[1],DIM[1]),comp(ms[2],DIM[2]),comp(ms[3],DIM[3],.95,six),comp(ms[4],DIM[4],.95,sev)]
    s=Image.new('RGB',(W*2*5,H*2)); [s.paste(im(a),(k*W*2,0)) for k,a in enumerate(fs)]; s.save(out+'/넷.png'); im(fs[3],3).save(out+'/엉킨주민들-문앞.png')
    # 게임에 넣을 조각: 문 안쪽(174x521점)만 잘라 투명으로. s단계-떨림번호(0 = 굳은 모습, 1~3 = 켜진 첫 세 장)
    import os,json; pd=out+'/조각'; os.makedirs(pd,exist_ok=True)
    def piece(p,n,b):
        p=p[b[1]:b[3],b[0]:b[2]]; al=p[...,3:]; Image.fromarray(np.concatenate([np.clip(p[...,:3]/np.maximum(al,.02),0,255)*(al>.004),al*255],-1).round().astype(np.uint8),'RGBA').save(f'{pd}/{n}.webp',lossless=True)
    for k in range(5):
        for j in range(4): piece(RR[k*4+j],f'tangle-{k+1}-{j}',(X0,Y0,X1,Y1))
    pos=[]
    for i,p in enumerate(GP):
        yy,xx=np.nonzero(p[...,3]>.02); b=(int(xx.min()),int(yy.min()),int(xx.max())+1,int(yy.max())+1); piece(p,f'tangle-hand-{i}',b); pos.append(dict(side='LR'[GR[i][0]],x=round((b[0]-X0)/(X1-X0),4),y=round((b[1]-Y0)/(Y1-Y0),4),w=round((b[2]-b[0])/(X1-X0),4),h=round((b[3]-b[1])/(Y1-Y0),4)))
    json.dump(dict(door='문 안쪽을 0~1로 본 자리',hands=pos,hall=DIM),open(pd+'/자리.json','w'),ensure_ascii=False,indent=1)
    if 'still' in sys.argv: sys.exit()
    fr=[]; du=40
    def add(a,ms_): fr.extend([im(a)]*round(ms_/du))
    def off(ms_,m=None,h=()): add(comp(m,.05,.30,h,.10),ms_)
    def on(k,ms_,h=()):                                                                       # 켜진 첫 세 장: 막 멈춘 듯 고개가 떨리다 굳음
        for j in (1.,-.5,.2): add(comp(RR[k*4+1+J.index(j)],DIM[k],.95,h),40)
        add(fs[k],ms_-120)
    add(comp(None,1.),1000); off(240); on(0,760); off(240,ms[0]); on(1,640); off(240,ms[1]); on(2,560); off(120,ms[2]); off(160,ms[3],six)
    on(3,720,six)
    for g in (.4,.8): add(comp(ms[3],DIM[3],.95,six+[(6,g)]),40)                              # 늦게 온 손 하나가 더
    add(comp(ms[3],DIM[3],.95,sev),640); off(200,ms[3],sev); on(4,1400,sev); add(np.zeros_like(hall),800)
    # 같은 장면도 40ms 한 장씩(초당 25장) 유지
    for i,x in enumerate(fr): x.save(f'{out}/fr/{i:04d}.png')
    print(len(fr),len(fr)*du)
