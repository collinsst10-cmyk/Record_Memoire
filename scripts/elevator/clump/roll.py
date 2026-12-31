"""41 엉켜 붙은 주민들 3판 — 털썩털썩 굴러오는 사람 덩어리(윤곽 움직임 견본). python3 roll.py 결과폴더 [장면번호…]
  새 그림 없음. 3차원 뼈대라 구를 때마다 보이는 팔다리가 다름. 바닥에 닿는 손발은 짚은 자리에 붙어 있고 그 위로 덩어리가 넘어감.
  단위 m. 눈이 원점, x 오른쪽 · y 아래 · z 앞(멀리). 바닥 1.1 · 천장 -1.46 · 벽 ±.8 · 문 1.6"""
import sys, os, numpy as np
sys_argv=sys.argv; sys.argv=['x','out']; import tangle as T; sys.argv=sys_argv
from PIL import Image
from scipy import ndimage as nd
W,H,X0,X1,Y0,Y1,VX,VY=T.W,T.H,T.X0,T.X1,T.Y0,T.Y1,T.VX,T.VY; ss=T.ss
S=2; FO=473.; FL,CE,WA,ZD=1.1,-1.46,.80,1.6; DT=.01; FPS=25; END=8.0
R=np.random.default_rng(int(os.environ.get('SEED','4')))
nrm=lambda v:v/(np.linalg.norm(v)+1e-9)
def rot(ax,a):
    x,y,z=nrm(ax); c,s=np.cos(a),np.sin(a); C=1-c; return np.array([[c+x*x*C,x*y*C-z*s,x*z*C+y*s],[y*x*C+z*s,c+y*y*C,y*z*C-x*s],[z*x*C-y*s,z*y*C+x*s,c+z*z*C]])
# ---- 덩어리: 찌그러진 심 둘레에 엉겨 붙은 어른 열여덟 명. 등은 안쪽, 팔이 다리 자리에서 나오기도 함 ----
EL=np.array([.56,.78,.70]); N=18; BODY=[]
for k in range(N):
    u=1-2*(k+.5)/N; a=k*2.39996; d=np.array([u,np.sqrt(1-u*u)*np.cos(a),np.sqrt(1-u*u)*np.sin(a)]); d=nrm(d+R.normal(0,.16,3))
    p=d*EL*R.uniform(.72,.98); up=R.normal(0,1,3); up=nrm(up-d*(up@d)*.85); f=nrm(d-up*(d@up)); BODY.append(dict(p=p,up=up,f=f,r=np.cross(up,f),ph=R.uniform(0,6.3,4),n=k))
LIMB=[]
for b in BODY:
    for kind in ('arm','leg'):
        for s in (-1,1):
            swap=R.random()<.38; at=(kind=='arm')!=swap; loc=b['up']*.20+b['r']*s*.17 if at else -b['up']*.26+b['r']*s*.09
            a,l=(.30,.27) if kind=='arm' else (.41,.39); out=nrm(nrm(b['p'])*1.1+loc*1.6+R.normal(0,.32,3)); LIMB.append(dict(swap=swap,b=b['n'],kind=kind,s=s,loc=loc,a=a,l=l,out=out,free=True,sf=None,bad=R.random()<.42,ph=R.uniform(0,6.3,3),yaw=R.normal(0,.6),bare=R.random()<.6,dur=R.uniform(.06,.10),an=None,t0=-9,v=np.zeros(3),x=None,rel=-9))
_g=np.random.default_rng(8); FOLD=nd.gaussian_filter(_g.standard_normal((400,400)),(4,11),mode='wrap'); FOLD/=FOLD.std(); _q=nd.gaussian_filter(_g.standard_normal((400,400)),(9,6),mode='wrap'); FOLD=np.maximum(FOLD+.7*_q/_q.std(),-.6)
NS={0:np.array([1.,0,0]),2:np.array([-1.,0,0]),1:np.array([0,1.,0]),3:np.array([0,-1.,0])}
# ---- 구르기: 한 번에 한 모서리씩. 천천히 기울다 와락 넘어가고, 털썩 닿은 뒤 잠깐 멈칫 ----
STOP=2.52; FLOP=[]; _z=STOP; _t=0
for k in range(11):
    ang=np.radians(R.uniform(54,82)); FLOP.append([ang,ang*.86,R.uniform(.36,.50),R.normal(0,.09)])          # 각도 · 나아간 거리 · 걸린 초 · 옆으로 기움
FLOP[-1][2]=.46; FLOP[-2][2]=.30; FLOP[-3][2]=.32
TS=np.cumsum([0]+[f[2] for f in FLOP]); ZS=STOP+np.cumsum([0]+[f[1] for f in FLOP][::-1])[::-1]; AS=np.cumsum([0]+[f[0] for f in FLOP]); GS=np.cumsum([0]+[f[3] for f in FLOP]); T0=.25; TE=T0+TS[-1]
HUSH=.62; BURST=TE+HUSH                                                                          # 문 앞의 정적 → 한꺼번에 펴짐
def roll(t):
    k=int(np.clip(np.searchsorted(TS,t-T0,'right')-1,0,len(FLOP)-1)); u=np.clip((t-T0-TS[k])/FLOP[k][2],0,1); q=np.clip(u/.74,0,1); e=.18*q+.82*q**2.6; e+=.045*np.sin(np.clip((u-.74)/.26,0,1)*np.pi)*(-1)
    land=np.clip((u-.74)/.26,0,1); hop=.10*np.sin(np.pi*min(1,q**1.35))*(u<.74); sq=np.exp(-land*3.2)*np.sin(land*np.pi)*(u>.74)
    return ZS[k]+(ZS[k+1]-ZS[k])*e,AS[k]+FLOP[k][0]*e,GS[k]+FLOP[k][3]*e,hop,sq
RF=None
def frame(t):
    z,a,g,hop,sq=roll(t); w=.5+.5*np.sin(a*.7); Rb=rot([0,0,1],g*.8)@rot([1,0,0],a); C=np.array([.05*np.sin(a*.8+1),FL-.82-hop+.05*sq,z]); return C,Rb,sq,z
def pose(b,t,C,Rb,sq):
    p=b['ph']; live=1 if t<TE else (.0 if t<BURST else 1.); w=np.array([np.sin(t*11+p[0]),np.sin(t*9.3+p[1]),np.sin(t*10+p[2])])*.014*live; q=Rb@(b['p']*(1+.05*np.sin(t*6+p[3])*live)); q=q*np.array([1+.06*sq,1-.11*sq,1]); q=np.array([np.clip(q[0],-.62,.62),q[1],q[2]]); return C+q+w,Rb
def ik(A,C,a,l,pole):
    d=C-A; D=np.linalg.norm(d); u=d/(D+1e-9); D2=min(D,(a+l)*.995); D2=max(D2,abs(a-l)+.02); h=(a*a-l*l+D2*D2)/(2*D2); e=np.sqrt(max(a*a-h*h,0)); p=pole-u*(pole@u); return A+u*h+nrm(p)*e,A+u*D2
def hold(p): return np.array([np.clip(p[0],-WA+.03,WA-.03),np.clip(p[1],CE+.03,FL-.03),max(p[2],.75)])
SPOTS={}
def spot(t):
    k=int(np.searchsorted(TS,t-T0,'right')-1)
    if t>=BURST: return -1
    if k>=len(FLOP): return SPOTS.get(len(FLOP)-1,-1)
    if k<0: return -1
    u=(t-T0-TS[k])/FLOP[k][2]
    return SPOTS.get(k,-1) if u>.74 else SPOTS.get(k-1,-1) if u<.22 else -1                      # 털썩 닿은 때부터 다시 기울기까지
def ids(a): return render(a,True)
def choose(fr):                                                                                   # 가장 많이 보이는 것 가운데 엉뚱한 자리에서 나온 팔다리
    from multiprocessing import Pool
    F=[min(fr,key=lambda f:abs(f[0]-(T0+TS[k]+FLOP[k][2]*.95))) for k in range(len(FLOP))]; used=[]
    with Pool() as p: IM=p.map(ids,F)
    for k,I in enumerate(IM):
        n=np.bincount(I[I>=0].ravel()%1000 if False else I[(I>=0)&(I<1000)].ravel(),minlength=len(LIMB)).astype(float); b=np.array([(I==1000+L['b']).sum() for L in LIMB],float); n=n/n.max()+.35*np.minimum(1,b/(b.max()+1))
        yy,xx=np.mgrid[:I.shape[0],:I.shape[1]]
        for i in range(len(LIMB)): n[i]=-1 if not LIMB[i]['swap'] or i in used[-3:] or (LIMB[i]['kind']=='arm')!=(k%2==1) else n[i]
        SPOTS[k]=int(n.argmax()); used.append(SPOTS[k])
    print('보이는 것:',['팔이 다리 자리' if LIMB[i]['kind']=='arm' else '다리가 어깨 자리' for i in used])
STAT=[]
def sim():
    fr=[]; hits=[]; oz=None
    for k in range(int(END/DT)):
        t=k*DT; C,Rb,sq,z=frame(t); st=[]; P=[pose(b,t,C,Rb,sq) for b in BODY]; hush=TE<=t<BURST
        for i,L in enumerate(LIMB):
            q,_=P[L['b']]; root=hold(q+Rb@L['loc']); reach=L['a']+L['l']; o=Rb@L['out']; n=None; lift=.12; vz=0 if oz is None else (oz-z)/DT
            if L['sf'] is not None:
                A=L['to']; gone=np.linalg.norm(A-root)>reach*1.0 and t-L['t0']>L['dur']+.02
                if gone and not hush: L['sf']=None; L['rel']=t; L['x']=L['tip'].copy(); L['v']=np.array([0,-1.2,.6])
            if L['sf'] is None and not hush and t-L['rel']>.10 and t<BURST:
                # 바닥(앞쪽에서 내려오는 손발) → 벽 · 천장
                cand=[]
                if FL-root[1]<reach*.93 and o[1]>-.15 and root[2]<z+.18: cand.append((3,np.array([root[0]+o[0]*.22,FL,root[2]-.16-max(vz,0)*L['dur']-.12*R.random()])))
                for sf,x in ((0,-WA),(2,WA)):
                    if abs(x-root[0])<reach*.8 and o[0]*np.sign(x)>.35: cand.append((sf,np.array([x,root[1]+o[1]*.25,root[2]-.10-max(vz,0)*L['dur']])))
                if root[1]-CE<reach*.92 and o[1]<-.45: cand.append((1,np.array([root[0]+o[0]*.2,CE,root[2]-.15-max(vz,0)*L['dur']])))
                if cand:
                    sf,to=cand[0]; to[0]=np.clip(to[0],-WA+(.06 if sf in(1,3) else 0),WA-(.06 if sf in(1,3) else 0)); to[1]=np.clip(to[1],CE,FL)
                    if np.linalg.norm(to-root)<reach*.99: L['sf']=sf; L['an']=L['tip'].copy() if 'tip' in L else to; L['to']=to; L['t0']=t; hits.append((t+L['dur'],L['kind'],z,sf))
            if L['sf'] is not None:
                n=NS[L['sf']]; u=np.clip((t-L['t0'])/L['dur'],0,1); lift=.10*(1-u); tg=L['an']*(1-u)+L['to']*u+n*(.022 if L['kind']=='arm' else .045)
            else:
                # 매달린 팔다리: 구르는 쪽을 뒤늦게 따라오며 축 늘어짐
                if L['x'] is None: L['x']=root+o*reach*.8
                want=root+o*reach*.80+np.array([0,.16,0]); K_=150 if L['kind']=='arm' else 105; acc=(want-L['x'])*K_-L['v']*13+np.array([0,5.,0]); 
                if t>=BURST:                                                                     # 펴짐: 앞쪽 팔다리가 문 쪽으로
                    if root[2]<z+.12:
                        e=np.clip((t-BURST-.03*(i%4))/.09,0,1); w=np.array([np.sin(t*4.3+L['ph'][0]),np.cos(t*3.7+L['ph'][1]),.6*np.sin(t*5+L['ph'][2])])*.045*(t>BURST+.35); go=root+nrm(np.array([o[0]*.8+root[0]*.7,o[1]*.8+(root[1]-.1)*.5,-1.0]))*reach*.93+w; want=want*(1-e)+go*e; acc=(want-L['x'])*900-L['v']*44
                L['v']=L['v']+acc*DT; L['x']=L['x']+L['v']*DT; d=L['x']-root; D=np.linalg.norm(d); L['x']=root+d*min(1,reach*.99/(D+1e-9)); L['x']=hold(L['x']); tg=L['x']
            pole=nrm((n if n is not None else o)*1.0+np.array([0,0,.8 if (L['kind']=='arm')!=L['bad'] else -.8])+Rb@BODY[L['b']]['r']*L['s']*.6)
            kn,e=ik(root,tg,L['a'],L['l'],pole); L['tip']=e; st.append((root,kn,e,lift,n))
            if n is not None and t-L['t0']>L['dur']: STAT.append(np.linalg.norm(e-tg))
        oz=z
        if k%int(1/DT/FPS)==0: fr.append((t,z,P,st))
    return fr,hits
# ---- 그리기 ----
def render(a,only=False):
    t,z,P,st=a; w,h=(X1-X0)*S,(Y1-Y0)*S; GY,GX=np.mgrid[:h,:w].astype(np.float32); GX=(GX+.5)/S+X0-VX; GY=(GY+.5)/S+Y0-VY
    D=np.full((h,w),99.,np.float32); M=np.zeros((h,w),np.float32); 
    nn=[0]; cur=[-1]; I=np.full((h,w),-1,np.int16)
    def cap(A,B,ra,rb,m,K=.012,fo=None):
        zc=.35; nn[0]+=1; fo=(.0075 if m<.7 else .0) if fo is None else fo; LL=np.linalg.norm(np.subtract(B,A))
        if A[2]<zc and B[2]<zc: return
        A,B=np.array(A,float),np.array(B,float)
        if A[2]<zc: A=B+(A-B)*(B[2]-zc)/(B[2]-A[2])
        if B[2]<zc: B=A+(B-A)*(A[2]-zc)/(A[2]-B[2])
        ax,ay,bx,by=A[0]*FO/A[2],A[1]*FO/A[2],B[0]*FO/B[2],B[1]*FO/B[2]; pa,pb=ra*FO/A[2],rb*FO/B[2]; m_=max(pa,pb)+1
        x0,x1,y0,y1=min(ax,bx)-m_,max(ax,bx)+m_,min(ay,by)-m_,max(ay,by)+m_
        f=lambda q,o,V,mm:int(np.clip((q+V-o)*S,0,mm)); s=np.s_[f(y0,Y0,VY,h):f(y1,Y0,VY,h)+1,f(x0,X0,VX,w):f(x1,X0,VX,w)+1]; x,y=GX[s],GY[s]
        if x.size==0: return
        if LL>1e-4 and np.hypot(bx-ax,by-ay)<1.1*max(pa,pb): cap(A if A[2]<B[2] else B,(A if A[2]<B[2] else B),*((ra,ra) if A[2]<B[2] else (rb,rb)),m,K,0)
        vx,vy=bx-ax,by-ay; tt=np.clip(((x-ax)*vx+(y-ay)*vy)/(vx*vx+vy*vy+1e-6),0,1); r=pa+(pb-pa)*tt; q=np.hypot(x-ax-vx*tt,y-ay-vy*tt)/r
        zz=1/((1-tt)/A[2]+tt/B[2]); d=np.where(q<1,zz-(ra+(rb-ra)*tt)*np.sqrt(np.clip(1-q*q,0,1)),99.)
        if fo: d=np.where(d<90,d-fo*nd.map_coordinates(FOLD,[(tt*LL*260+nn[0]*37)%400,((((x-ax)*vy-(y-ay)*vx)/(np.hypot(vx,vy)+1e-3)/r)*30+nn[0]*53)%400],order=1,mode='wrap'),d)
        D0=D[s]; M[s]=np.where(d<D0,m,M[s]); I[s]=np.where(d<D0,cur[0],I[s])
        g=np.clip(.5+.5*(D0-d)/K,0,1); D[s]=np.where(d<90,np.where(D0<90,D0*(1-g)+d*g-K*g*(1-g),d),D0)
    def hand(kn,e,n,L,lift,k):
        # 손바닥과 다섯 손가락. 짚은 면에 납작하게, 들면 오므라듦
        if n is None: n=nrm(np.array([0,-.3,1.])) if L['s']>0 else nrm(np.array([.2,.3,1.]))
        fwd=np.array([0,0,-1.]) if abs(n[2])<.5 else np.array([0,-1.,0]); fo=nrm(e-kn); fwd=nrm(fwd*.8+(fo-n*(fo@n))*.7); fwd=nrm(fwd-n*(fwd@n)); fwd=rot(n,L['yaw'])@fwd; sd=np.cross(n,fwd); [cap(e+fwd*.012+sd*q*.7,e+fwd*.072+sd*q,.021,.0175,.9,.035) for q in (-.022,0,.022)]; cu=min(1,lift/.12); 
        pc=e+fwd*.045; [cap(e+sd*q*.6,pc+fwd*.035+sd*q,.017,.015,1.,.03) for q in (-.030,-.010,.010,.030)]
        for i,(q,ln,sp) in enumerate(((-.034,.066,-.30),(-.012,.080,-.08),(.012,.077,.10),(.034,.060,.32))):
            b=pc+fwd*.038+sd*q; dr=nrm(fwd+sd*sp); m=b+dr*ln*.52+n*(.012+.02*cu); tp=b+dr*ln*(1-.35*cu)-n*(.008-.0*cu); cap(b,m,.0112,.0102,1.,.014); cap(m,tp,.0102,.0080,1.,.012)
        g=-L['s']; b=e+fwd*.02+sd*g*.030; m=b+nrm(fwd*.6+sd*g)*.036; cap(b,m,.0115,.010,1.,.006); cap(m,m+nrm(fwd+sd*g*.5)*.030,.010,.0078,1.,.004)
    def foot(kn,e,n,L,lift):
        if n is None: n=np.array([0,-.5,.85])
        sh=nrm(kn-e); fwd=np.array([0,0,-1.]); fwd=nrm(fwd-n*(fwd@n)); fwd=rot(n,L['yaw']*.7)@fwd; fwd=nrm(fwd+n*min(1,lift/.1)*.35); sd=np.cross(n,fwd); hl=e-fwd*.045-n*.012; to=e+fwd*.15-n*.020
        if L['bare']:
            cap(hl,to,.030,.030,.95,.01); cap(e,to-fwd*.04,.034,.026,.95,.02)
            for i,q in enumerate((-.030,-.014,.002,.016,.030)): cap(to+sd*q*.8,to+sd*q+fwd*(.040-.004*i),.0105,.0095,.95,.003)
        else: cap(hl,to+fwd*.02,.038,.036,.30,.01); cap(e,to-fwd*.03,.042,.032,.30,.02)
    C,Rb0,sq,_=frame(t); cap(C-Rb0@np.array([.20,0,0]),C+Rb0@np.array([.20,0,0]),.50,.53,.10,.06,.02)
    for b,(q,Rb) in zip(BODY,P):
        cur[0]=1000+b['n']
        up,f,r=Rb@b['up'],Rb@b['f'],Rb@b['r']; c=.42+.16*(b['n']%3)/2
        cap(q+up*.17-r*.13,q+up*.17+r*.13,.085,.085,c,.05); cap(q+up*.14,q-up*.16,.150,.125,c,.05); cap(q-up*.22-r*.07,q-up*.22+r*.07,.115,.115,c*.8,.05)
        nk=q+up*.25; hd=nk+up*.13-f*.05+r*.05*np.sin(b['ph'][2]+t*3); cap(nk,hd-up*.05,.050,.050,.8,.02); cap(hd-up*.02,hd+up*.055,.078,.090,.20,.02,.010)        # 뒤통수 · 정수리만
    for i,(L,(ro,kn,e,lift,n)) in enumerate(zip(LIMB,st)):
        cur[0]=i; b=BODY[L['b']]; c=.42+.16*(b['n']%3)/2
        if L['kind']=='arm':
            cap(ro,kn,.058,.046,c,.03); m=kn+(e-kn)*(.45 if L['bare'] else .80); cap(kn,m,.046,.047 if L['bare'] else .041,c,.02); cap(m,e,.036,.026,1.,.004); hand(kn,e,n,L,lift,i)
        else:
            cap(ro,kn,.084,.058,c*.8,.04); m=kn+(e-kn)*.80; cap(kn,m,.058,.054,c*.8,.02); cap(m,e,.040,.034,.95,.004); foot(kn,e,n,L,lift)
    cur[0]=-1
    for g in GRIPS:                                                                               # 문틀로 뻗은 팔(손은 따로)
        u=np.clip((t-g['t'])/.10,0,1)
        if u<=0: continue
        q,Rb=P[g['b']]; ro=q+Rb@(BODY[g['b']]['up']*.20+BODY[g['b']]['r']*.15*g['s']); tg=ro*(1-u)+g['p']*u; kn,e=ik(ro,tg,.40,.42,np.array([-g['s']*.6,g['k'],.2])); cap(ro,kn,.062,.052,.5,.03); cap(kn,kn+(e-kn)*.75,.052,.046,.5,.02); cap(kn+(e-kn)*.75,e,.034,.028,1.,.004)
    if only: return I
    SPOT=spot(t); a=(D<90).astype(np.float32); pz=FO/max(z,1.)*S; Dd=np.where(D<90,D,z+1.2)
    gy,gx=np.gradient(Dd); px=Dd/FO/S; gx/=px; gy/=px; nz=1/np.sqrt(1+gx*gx+gy*gy)
    # 약한 가장자리 빛: 위를 보는 비스듬한 면만. 멀리서는 뒤쪽 등이, 가까이서는 승강기 불빛이 살짝
    upf=np.clip(gy*nz,0,1); side=np.clip(np.abs(gx)*nz,0,1); rim=upf**2.2*.95+side**4*.34; nearL=ss(4.2,2.3,Dd)*(.022+.085*np.clip(nz,0,1)**2*np.clip(.30+gy*nz,0,1)); ao=np.clip(1-(nd.gaussian_filter(-Dd,.05*pz)*0+Dd-nd.minimum_filter(nd.gaussian_filter(Dd,1),size=max(3,int(.05*pz))|1))*2.2,.12,1)
    dp=ss(1.7,.1,Dd-(z-.95)); k=(rim*(.42+.70*ss(12,3.,Dd))+nearL)*M*ao*dp; k=.42*(1-np.exp(-k/.42)); lit=(I==SPOT)*(SPOT>=0)*1.+((I==1000+LIMB[SPOT]['b'])*.38 if SPOT>=0 else 0); lit=nd.gaussian_filter(lit.astype(np.float32),.8); k=k+lit*(.13+.36*np.clip(nz,0,1)**1.5*np.clip(.42+gy*nz*.9,0,1.1))*np.where(M>.7,1.15,.62)*ao*(1.25-.35*ss(7,3,z))
    c=k[...,None]*np.array([116,125,115],np.float32)
    FD=R_.T@nrm(np.array([-.22,.30,-1.])); fd=Rb0@FD                                             # 묻힌 얼굴 하나. 앞으로 돌아올 때만 스침
    if fd[2]<-.45:
        Cc=C+fd*.86; up=Rb0@(R_.T@np.array([.2,1.,0])); sc=FO/Cc[2]*.098; an=np.arctan2(up[0],-up[1]); dx=GX-Cc[0]*FO/Cc[2]; dy=GY-Cc[1]*FO/Cc[2]; u=(dx*np.cos(an)+dy*np.sin(an))/sc*72+120; v=(-dx*np.sin(an)+dy*np.cos(an))/sc*72+140
        tx=T.samp(T.F[1],u,v); vis=(tx[...,3]*ss(-.10,.0,D-Cc[2]))[...,None]; c=c*(1-vis)+tx[...,:3]*.26*ss(7.,2.6,z)*ss(-.45,-.8,fd[2])*vis
    q=lambda v:v.reshape(Y1-Y0,S,X1-X0,S,-1).mean((1,3)); out=np.zeros((H,W,4),np.float32); out[Y0:Y1,X0:X1,:3]=q(c); out[Y0:Y1,X0:X1,3]=q(a[...,None])[...,0]; return out
# 문틀을 쥐는 손: 자리는 tangle.py 의 GR 그대로
C_,R_,_,_=frame(END); _p=[(i,C_+R_@b['p']) for i,b in enumerate(BODY)]; _f=[v for v in _p if v[1][2]<C_[2]+.15]
GB=[min(_f,key=lambda v:abs(v[1][1]-((g[1]+g[2]*.5-VY)/FO*ZD))+.9*abs(v[1][0]-(-.3 if g[0]==0 else .3)))[0] for g in T.GR]
GRIPS=[]
for i,(g,tt,b,k) in enumerate(zip(T.GR,[BURST+v for v in (.02,.05,.0,.07,.04,.09,.72)],GB,(-.8,.7,.8,-.8,.7,-.9,.6))):
    s=-1 if g[0]==0 else 1; y=g[1]+g[2]*.5; GRIPS.append(dict(t=tt,b=b,s=s,k=k,i=i,p=np.array([(X0-4-VX if s<0 else X1+4-VX)/FO*ZD,(y-VY)/FO*ZD,ZD+.03])))
LZ=(13.3,8.2,3.56); y,x=np.mgrid[:H,:W].astype(np.float32); HZ=np.minimum(np.minimum(FL*FO/np.maximum(y-VY,.1),-CE*FO/np.maximum(VY-y,.1)),WA*1.0*FO/np.maximum(np.abs(x-VX),.1))
BZ=(1.8,2.6,2.6); GL=[np.exp(-((HZ-l)/b)**2) for l,b in zip(LZ,BZ)]; FULL=.10+sum(GL)+.25*ss(5.,1.6,HZ)
BR=[next(t for t in np.arange(0,END,.01) if roll(t)[0]<l+.35) for l in LZ]
def compose(a,m):
    t,z=a[0],a[1]; g=[(1 if t<b else (1.5 if t<b+.04 else .0 if t<b+.10 else .45 if t<b+.14 else 0)) for b in BR]; lv=(.10+sum(v*q for v,q in zip(g,GL))+.25*ss(5.,1.6,HZ))/FULL
    hall=T.hall; c=hall*(T.door*.74*np.clip(lv,0,1.5)[...,None]+(1-T.door)*.95); fz=1.1*FO/max(z,1.); y,x=np.mgrid[:H,:W]
    fy=VY+fz; sh=np.exp(-(((x-VX)/(fz*.62))**2+((y-fy)/(fz*.13))**2))[...,None]*.85*T.door; c=c*(1-sh); c=c*(1-m[...,3:])+np.clip(np.round(m[...,:3]/3)*3,0,255); L=1
    for gr in GRIPS:
        u=(t-gr['t'])/.10
        if u<.6: continue
        p=T.GP[gr['i']]; o=1 if gr['s']<0 else -1
        if u<1: p=nd.shift(p,(0,-o*5,0),order=0)
        s=np.maximum(nd.shift(nd.gaussian_filter(p[...,3],1.),(2.5,o)),nd.shift(p[...,3],(2,o),order=0)*.9)[...,None]*.88; c=c*(1-s*(1-p[...,3:])); c=c*(1-p[...,3:])+np.clip(p[...,:3]*.62*(1 if L==1 else .12),0,255)
    k=sum(np.exp(-(t-g['t']-.08)*22)*(t>g['t']+.08) for g in GRIPS)*.6+sum(np.exp(-(t-h)*18)*(t>=h)*ss(9,2.5,z) for h in [T0+TS[i]+FLOP[i][2]*.74 for i in range(len(FLOP))]); return np.roll(np.clip(c,0,255),int(round(1.6*min(k,1.3)*np.sin(t*90))),0)
def one(a): return compose(a,render(a))
if __name__=='__main__':
    from multiprocessing import Pool
    out=sys.argv[1]; fr,hits=sim(); choose(fr); pick=[int(v) for v in sys.argv[2:]] or range(len(fr)); print(len(fr),'장, 짚은 수',len(hits),'초당',[sum(1 for h in hits if s<=h[0]<s+1) for s in range(8)])
    print('멈춤',round(TE,2),'펴짐',round(BURST,2),'등 꺼짐',np.round(BR,2),'9m 지난 때',next(round(v,2) for v in np.arange(0,END,.01) if roll(v)[0]<9)); print('짚은 손발이 미끄러진 비율(3cm 넘게)',np.mean(np.array(STAT)>.03).round(3))
    with Pool() as p: im=p.map(one,[fr[i] for i in pick],chunksize=2)
    if len(sys.argv)>2:
        s=Image.new('RGB',(W*2*len(im),H*2)); [s.paste(T.im(a),(k*W*2,0)) for k,a in enumerate(im)]; s.save(out+'/v.png')
    else: [T.im(a).save(f'{out}/fr/{i:04d}.png') for i,a in enumerate(im)]
