"""41 굴러오는 덩어리 — 242 그림을 오린 조각(pieces.py)을 roll.py 의 3차원 뼈대에 입힘. python3 paint.py 결과폴더 [장면번호…]"""
import sys, numpy as np, cv2
_a=sys.argv; sys.argv=['x','o']; import roll as Q, pieces as PC; sys.argv=_a
from scipy import ndimage as nd
from PIL import Image
S=3; W,H,X0,X1,Y0,Y1,VX,VY,FO=Q.W,Q.H,Q.X0,Q.X1,Q.Y0,Q.Y1,Q.VX,Q.VY,Q.FO; ss=Q.ss; nrm=Q.nrm; PM=PC.PM
cv2.setNumThreads(1)
def mip(g):
    if 'm' in g: return
    t=g['t'].copy(); t[...,:3]*=t[...,3:]; g['m']=[t]
    for k in range(4): t=g['m'][-1]; g['m'].append(cv2.resize(t,(max(2,t.shape[1]//2),max(2,t.shape[0]//2)),interpolation=cv2.INTER_AREA))
def sink(g,w,lo):                                                                                  # 오린 가장자리를 어둠에 묻음
    a=(g['t'][...,3]>.5).astype(np.uint8); d=cv2.distanceTransform(cv2.copyMakeBorder(a,1,1,1,1,cv2.BORDER_CONSTANT),cv2.DIST_L2,5)[1:-1,1:-1]; g['t'][...,:3]*=(lo+(1-lo)*np.clip(d/w,0,1)**.8)[...,None]
[sink(v,42,.12) for _,v in PC.TOR]; [sink(v,34,.12) for v in PC.SEAT]; [sink(v,16,.3) for v in PC.HEAD]
for w,l in PC.ARM+PC.LEG:
    for v in l:
        if w: L_=v['t'][...,:3].mean(-1); v['t'][...,:3]*=np.where((L_>95)&(v is not l[2]),.74,1.)[...,None]
for w,v in PC.TOR:
    if w: v['t'][...,:3]*=.72
_k=PC.LEG[6][1][1]; _k['t'][:int(_k['e0']-6),:,3]=0; _k['t'][...,:3]*=.5
_k=PC.LEG[6][1][0]; _k['t'][int(_k['e0']+_k['L']+4):,:,3]=0                                    # 치마 밑단에서 끝냄
for _,l in PC.ARM+PC.LEG: [mip(v) for v in l]
[mip(v) for _,v in PC.TOR]; [mip(v) for v in PC.SEAT+PC.HEAD]
for k in (7,8): PC.ARM[k][1][2]=PC.ARM[4 if k==7 else 6][1][2]                                    # 주먹이 잘린 손은 온전한 손으로
for k in (0,1): PC.LEG[k][1][2]['al']=np.radians(108)
g=np.random.default_rng(3); WA_=[k for k,(w,_) in enumerate(PC.ARM) if w]; DA=[k for k,(w,_) in enumerate(PC.ARM) if not w]
SHOULDERLEG={L['b'] for L in Q.LIMB if L['swap'] and L['kind']=='leg'}
for i,L in enumerate(Q.LIMB):
    L['pc']=(PC.ARM[g.choice(WA_ if L['swap'] else DA)] if L['kind']=='arm' else PC.LEG[g.integers(len(PC.LEG))])[1]; L['fl']=g.choice((-1,1)); L['dm']=g.uniform(.65,1)*(1 if L['swap'] else .85)
for b in Q.BODY:
    n=b['n']; b['pt']=PC.TOR[g.integers(0,2) if n in SHOULDERLEG and g.random()<.6 else g.integers(2,6)][1]; b['ps']=PC.SEAT[int(g.random()<.3)]; b['ph_']=PC.HEAD[n%3] if n%3==0 else None; b['fl']=g.choice((-1,1)); b['dm']=g.uniform(.6,1)
def angles(fr):
    out=[]; pv=None
    for t,z,P,st in fr:
        v=[]
        for i,(L,(ro,kn,e,lift,n)) in enumerate(zip(Q.LIMB,st)):
            p=L['pc']; dx=e[:2]/e[2]-kn[:2]/kn[2]; free=np.arctan2(dx[1],dx[0])
            if n is None: g_=free+.25*np.sin(t*5+L['ph'][0]); k=.42
            else: al=p[2]['al'] if L['fl']>0 else np.pi-p[2]['al']; g_=al+(0 if n[1]<-.5 else np.pi if n[1]>.5 else np.pi/2 if n[0]>.5 else -np.pi/2); k=.62
            v.append(g_ if pv is None else pv[i]+((g_-pv[i]+np.pi)%(2*np.pi)-np.pi)*k)
        pv=v; out.append((t,z,P,st,v))
    return out
def render(a):
    t,z,P,st,AN=a; w,h=(X1-X0)*S,(Y1-Y0)*S; D=np.full((h,w),99.,np.float32); C=np.zeros((h,w,3),np.float32); I=np.full((h,w),-1,np.int16); E=np.zeros((h,w),np.float32); RM=np.zeros((h,w),np.float32); SP=Q.spot(t)
    ox,oy=(VX-X0)*S,(VY-Y0)*S
    def put(A,B,g,r,fl,dm,idn,mn=0.,ang=None,ln=None,k0=0.,k1=0.,bw=None):
        A,B=np.array(A,float),np.array(B,float)
        if A[2]<.5 and B[2]<.5: return
        for p,q in ((A,B),(B,A)):
            if p[2]<.5: p[:]=q+(p-q)*(q[2]-.5)/(q[2]-p[2])
        ka,kb=FO/A[2]*S,FO/B[2]*S; p=np.array([A[0]*ka+ox,A[1]*ka+oy]); q=np.array([B[0]*kb+ox,B[1]*kb+oy]); sc=(ka+kb)/2/PM; d=q-p; Ls=np.hypot(*d)
        if ang is not None:
            Ls=max(ln*g['L']*sc,1); u=np.array([np.cos(ang),np.sin(ang)])
        else: u=d/(Ls+1e-6) if Ls>1e-3 else np.array([0,1.]); Ls=max(Ls,mn*g['L']*sc,1.)
        f=2 if sc<.5 else 1; lv=int(np.clip(np.floor(np.log2(1/max(sc,1e-3))+.3),0,4)); T=g['m'][lv]; n=np.array([-u[1],u[0]])*fl; hw=g['hw']*sc; e0=g['e0']*sc; e1=(g['t'].shape[0]-g['e0']-g['L'])*sc
        c=[p-u*e0+n*s*hw for s in (-1,1)]+[p+u*(Ls+e1)+n*s*hw for s in (-1,1)]; c=np.array(c); x0,y0=np.maximum(np.floor(c.min(0)).astype(int),0); x1,y1=np.minimum(np.ceil(c.max(0)).astype(int)+1,(w,h))
        if x1<=x0 or y1<=y0: return
        y,x=np.mgrid[y0:y1,x0:x1].astype(np.float32); x=x+.5-p[0]; y=y+.5-p[1]; s=x*u[0]+y*u[1]; v=(x*n[0]+y*n[1]); tt=np.clip(s/Ls,0,1); k=(ka+(kb-ka)*tt)/PM if ang is None else sc
        ys=np.where(s<0,s/sc,np.where(s<Ls,s*g['L']/Ls,g['L']+(s-Ls)/sc))+g['e0']; xs=v/k+g['hw']; fy,fx=T.shape[0]/g['t'].shape[0],T.shape[1]/g['t'].shape[1]
        c=cv2.remap(T,((xs+.5)*fx-.5).astype(np.float32),((ys+.5)*fy-.5).astype(np.float32),cv2.INTER_LINEAR,borderValue=(0,0,0,0)); al=c[...,3]; vm=np.clip(np.abs(v/k)/PM/r,0,1)
        zz=1/((1-tt)/A[2]+tt/B[2]) if ang is None else A[2]+(B[2]-A[2])*tt; dd=zz-r*np.sqrt(1-vm**2)+(.05*np.clip(-s/sc/(PM*r),0,1) if ang is None and idn<1000 else 0); s_=np.s_[y0:y1,x0:x1]; m=(al>.5)&(dd<D[s_]); sh=(.55+.45*np.sqrt(1-(vm*.9)**2))*dm*(1 if ang is not None or idn>=1000 else (1-k1*np.clip(((s-Ls)/sc)/(PM*r*1.3),0,1))*(1-k0*np.clip((-s/sc)/(PM*r*1.3),0,1)))
        C[s_]=np.where(m[...,None],c[...,:3]/np.maximum(al,.5)[...,None]*sh[...,None],C[s_]); D[s_]=np.where(m,dd,D[s_]); I[s_]=np.where(m,idn,I[s_]); E[s_]=np.where(m,bw or 0,E[s_]); RM[s_]=np.where(m,0 if bw is None else vm**2*np.clip(-np.sign(v)*n[1]*fl*fl+.25,0,1),RM[s_])
    Cc,Rb0,sq,_=Q.frame(t)
    # 검은 속: 틈을 메움
    ky=FO/z*S; yy,xx=np.mgrid[:h,:w]; e=((xx-ox-Cc[0]*ky)/(.60*ky))**2+((yy-oy-Cc[1]*ky)/(.60*ky))**2; D=np.where(e<1,z-.42*np.sqrt(np.clip(1-e,0,1)),D).astype(np.float32); C[e<1]=5; I[e<1]=-2
    for b,(q,Rb) in zip(Q.BODY,P):
        up,f,r=Rb@b['up'],Rb@b['f'],Rb@b['r']; n=1000+b['n']
        if b['ph_'] is not None: hd=q+up*.24-f*.03; put(hd,hd+up*.17+r*.04*np.sin(b['ph'][2]+t*3),b['ph_'],.09,b['fl'],b['dm'],n,.8)
        put(q-up*.12,q-up*.40,b['ps'],.13,b['fl'],b['dm'],n,.5); put(q+up*.22,q-up*.20,b['pt'],.15,b['fl'],b['dm'],n,.6)
    for i,(L,(ro,kn,e,lift,n)) in enumerate(zip(Q.LIMB,st)):
        arm=L['kind']=='arm'; p=L['pc']; dm=L['dm']; wh=1. if arm and L['swap'] else .25; sp=lambda v:v[:2]/v[2]; d0=sp(kn)-sp(ro); d1=sp(e)-sp(kn); fd=.85*np.clip((.35-(d0@d1)/(np.hypot(*d0)*np.hypot(*d1)+1e-6))/.7,0,1); ff=lambda A,B,ln:.32+.68*np.clip(np.hypot(*(sp(B)-sp(A)))*A[2]/ln/.55,0,1); put(ro,kn,p[0],.05 if arm else .075,L['fl'],dm*ff(ro,kn,L['a']),i,.25,k1=fd,k0=.6,bw=wh); put(kn,e,p[1],.045 if arm else .06,L['fl'],dm*ff(kn,e,L['l']),i,.25,k0=fd,bw=wh)
        ang=AN[i]
        put(e,e+np.array([0,0,-.05]),p[2],.04,L['fl'],dm*(1.0 if arm else .9),i,ang=ang,ln=.95,bw=1. if arm else .4)
    for gr in Q.GRIPS:
        u=np.clip((t-gr['t'])/.10,0,1)
        if u<=0: continue
        q,Rb=P[gr['b']]; b=Q.BODY[gr['b']]; ro=q+Rb@(b['up']*.20+b['r']*.15*gr['s']); tg=ro*(1-u)+gr['p']*u; kn,e=Q.ik(ro,tg,.40,.42,np.array([-gr['s']*.6,gr['k'],.2])); p=PC.ARM[DA[gr['i']%len(DA)]][1]; put(ro,kn,p[0],.05,1,.8,-3); put(kn,e,p[1],.045,1,.8,-3)
    A=(D<90).astype(np.float32); pz=FO/max(z,1.)*S; Dd=np.where(D<90,D,z+1.3); yy=(yy-oy)/ky-Cc[1]
    ao=np.clip(1-(Dd-nd.minimum_filter(nd.uniform_filter(Dd,3),size=max(3,int(.07*pz))|1))*1.9,.16,1); ao=cv2.GaussianBlur(ao.astype(np.float32),(0,0),max(.6,.008*pz)); dp=.18+.82*ss(1.15,.15,Dd-(z-.95)); lt=np.clip(.74-.36*yy,.38,1.08); far=.62+.38*ss(11,4,z)
    k=.88*ao*dp*lt*far
    if SP>=0: lit=(I==SP)*1.+(I==1000+Q.LIMB[SP]['b'])*.5; k=k*(1+.55*cv2.GaussianBlur(lit.astype(np.float32),(0,0),1.))
    fw=ss(3.2,5.,z); g_=lambda v:cv2.GaussianBlur(v,(0,0),.8); c=(C*(1+.38*fw*g_(E))[...,None]*(1+(.86/far-1)*fw*np.clip(g_(E),0,1)*(far<.86))[...,None]+(24*fw*g_(RM))[...,None])*k[...,None]; Lm=c@np.array([.3,.59,.11],np.float32); c=c*np.array([.95,1.0,.93],np.float32); c=c*(1/(1+np.maximum(Lm-60,0)/110))[...,None]
    q=lambda v:v.reshape(Y1-Y0,S,X1-X0,S,-1).mean((1,3)); o=np.zeros((H,W,4),np.float32); o[Y0:Y1,X0:X1,:3]=q(c); o[Y0:Y1,X0:X1,3]=q(A[...,None])[...,0]; return o
def one(a): return Q.compose(a,render(a))
if __name__=='__main__':
    from multiprocessing import Pool
    out=sys.argv[1]; fr,hits=Q.sim(); Q.choose(fr); fr=angles(fr); pick=[int(v) for v in sys.argv[2:]] or range(len(fr))
    with Pool() as p: im=p.map(one,[fr[i] for i in pick],chunksize=2)
    if len(sys.argv)>2:
        s=Image.new('RGB',(348*len(im),1040)); [s.paste(Q.T.im(a).crop((32,24,380,1064)),(k*348,0)) for k,a in enumerate(im)]; s.save(out+'/v.png')
    else: [Q.T.im(a).save(f'{out}/fr/{i:04d}.png') for i,a in enumerate(im)]
