# 접속 화면의 구름 위 하늘 한 장면을 그림 (numpy · scipy · numba · Pillow) — 만드는 순서는 README.md
import numpy as np, numba as nb, sys, os
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter
from PIL import Image
TMP=os.environ.get('OUT','/tmp/')+'/'
L=8.0                       # 옆으로 이어 붙는 거리(km) → 영상이 끊김 없이 돌아감
def noise(shape,lo,beta,seed):  # 이어 붙는 fbm
    r=np.random.default_rng(seed); f=np.meshgrid(*[np.fft.fftfreq(n)*n*(1024/n if len(shape)==2 else 1) for n in shape],indexing='ij')
    k=np.sqrt(sum(x*x for x in f)); a=np.where(k>=lo,np.maximum(k,1e-6)**-beta,0)
    n=np.fft.ifftn(np.fft.fftn(r.normal(size=shape))*a).real; return ((n-n.mean())/n.std()).astype(np.float32)
def worley(n,c,seed):
    r=np.random.default_rng(seed); g=(np.stack(np.meshgrid(*[np.arange(c)]*3,indexing='ij'),-1)+r.random((c,c,c,3)))/c
    q=np.stack(np.meshgrid(*[(np.arange(n)+.5)/n]*3,indexing='ij'),-1).reshape(-1,3)
    d,_=cKDTree(g.reshape(-1,3)%1,boxsize=1).query(q,workers=-1); return 1-np.clip(d*c,0,1).reshape(n,n,n).astype(np.float32)
if not os.path.exists(TMP+'tex.npz'):
    N=128
    w=.55*worley(N,5,1)+.28*worley(N,11,2)+.17*worley(N,23,3)
    w=(w-w.min())/(w.max()-w.min())
    n2=noise((512,1024),2,1.55,5); hi=noise((512,1024),9,1.6,8)
    np.savez(TMP+'tex.npz',w=w,h=(.62*n2+.38*hi).astype(np.float32))
T=np.load(TMP+'tex.npz'); W3=T['w'].astype(np.float32); H2=T['h'].astype(np.float32)
F=nb.float32
@nb.njit(fastmath=True,inline='always')
def t3(x,y,z):
    n=128; x*=n;y*=n;z*=n
    xf=np.floor(x);yf=np.floor(y);zf=np.floor(z);i=int(xf)&127;j=int(yf)&127;k=int(zf)&127;x-=xf;y-=yf;z-=zf
    a=(i+1)&127;b=(j+1)&127;c=(k+1)&127
    return ((W3[i,j,k]*(1-x)+W3[a,j,k]*x)*(1-y)+(W3[i,b,k]*(1-x)+W3[a,b,k]*x)*y)*(1-z)+((W3[i,j,c]*(1-x)+W3[a,j,c]*x)*(1-y)+(W3[i,b,c]*(1-x)+W3[a,b,c]*x)*y)*z
@nb.njit(fastmath=True,inline='always')
def hgt(x,z):
    x=x/8.*512;z=z/16.*1024;xf=np.floor(x);zf=np.floor(z);i=int(xf)&511;k=int(zf)&1023;x-=xf;z-=zf;a=(i+1)&511;c=(k+1)&1023
    return (H2[i,k]*(1-x)+H2[a,k]*x)*(1-z)+(H2[i,c]*(1-x)+H2[a,c]*x)*z
TOP=1.7
@nb.njit(fastmath=True,inline='always')
def dens(x,y,z,det):
    h=.50+.34*hgt(x,z)
    b=h-y
    if b<-.42: return 0.
    n=t3(x/4,y/4,z/4)
    d=b+(n-.52)*1.3
    if det and d>-.2: d+=(t3(x/1.,y/1.,z/1.)-.5)*.34
    if d<=0: return 0.
    return min(d*3.2,1.)
@nb.njit(fastmath=True,parallel=True)
def render(W,H,camx,camy,pitch,fov,sx,sy,sz,out,seed,NS):
    asp=W/H; hor=np.array([1.0,.74,.44]); 
    for j in nb.prange(H):
        for i in range(W):
            u=((i+.5)/W-.5)*fov*asp; v=(.5-(j+.5)/H)*fov-pitch
            l=1/np.sqrt(1+u*u+v*v); dx=u*l;dy=v*l;dz=l
            mu=dx*sx+dy*sy+dz*sz
            e=max(dy,0.)
            # 하늘: 수평선 살구빛 → 하늘 → 네이비
            a=1-np.exp(-e*11.); b=1-np.exp(-e*3.6)
            g=np.exp((mu-1)*22.); g2=np.exp((mu-1)*140.); sun=np.exp((mu-1)*9000.)
            r=.80*(1-a)+.13*a; gg=.48*(1-a)+.27*a; bb=.33*(1-a)+.50*a
            r=r*(1-b)+.018*b; gg=gg*(1-b)+.062*b; bb=bb*(1-b)+.18*b
            r+=.20*g+.5*g2+5*sun; gg+=.12*g+.30*g2+4*sun; bb+=.03*g+.10*g2+2.4*sun
            T_=1.;cr=0.;cg=0.;cb=0.
            if dy<-.0005:
                t0=(TOP-camy)/dy; t1=min((-.25-camy)/dy,t0+26.)
                if t0<75:
                    n1=(i*12.9898+j*78.233+seed); n1=52.9829189*((.06711056*i+.00583715*j)%1.); n1-=np.floor(n1)
                    st=(t1-t0)/NS; st=max(st,.02); t=t0+st*n1
                    ph=.32+1.5*np.exp((mu-1)*5.)+1.6*np.exp((mu-1)*40.)
                    while t<t1 and T_>.012:
                        x=camx+dx*t;y=camy+dy*t;z=dz*t
                        d=dens(x,y,z,t<30)
                        if d>0:
                            od=0.;s=.05
                            for q in range(6):
                                od+=dens(x+sx*s,y+sy*s,z+sz*s,False)*s*1.5; s*=1.75
                            sig=9.
                            li=.8*np.exp(-od*sig*.5)+.2*np.exp(-od*sig*.1)
                            pw=1-.6*np.exp(-d*5)
                            hh=min(max(y/1.5,0.),1.)
                            Lr=li*ph*pw*3.0+(.040+.10*hh); Lg=li*ph*pw*1.80+(.066+.145*hh); Lb=li*ph*pw*1.04+(.15+.26*hh)
                            fog=1-np.exp(-(t*.05)**1.5)
                            fr=.80+.30*g+.2*g2;fg=.48+.14*g+.12*g2;fb=.33+.03*g+.03*g2
                            Lr=Lr*(1-fog)+fr*fog;Lg=Lg*(1-fog)+fg*fog;Lb=Lb*(1-fog)+fb*fog
                            al=1-np.exp(-d*sig*st); cr+=T_*al*Lr;cg+=T_*al*Lg;cb+=T_*al*Lb;T_*=1-al
                        t+=st if d>0 else st*1.3
                else: pass
                # 구름 아래 · 아주 먼 곳
                fog=1-np.exp(-((max(t0,0.)+9.)*.05)**1.5); 
                br=.05*(1-fog)+(.80+.30*g+.2*g2)*fog; bg=.09*(1-fog)+(.48+.14*g+.12*g2)*fog; bv=.2*(1-fog)+(.33+.03*g)*fog
                k=min(1.,(-dy)*45.)
                r=r*(1-k)+br*k;gg=gg*(1-k)+bg*k;bb=bb*(1-k)+bv*k
            out[j,i,0]=r*T_+cr;out[j,i,1]=gg*T_+cg;out[j,i,2]=bb*T_+cb
def frame(W,H,t,pitch,fov,az=6.5,el=5.5,cy=2.2,NS=200,ex=.82):
    az=np.deg2rad(az);el=np.deg2rad(el); s=(np.sin(az)*np.cos(el),np.sin(el),np.cos(az)*np.cos(el))
    o=np.zeros((H,W,3),np.float32); render(W,H,L*t,cy,pitch,fov,*s,o,0.,NS)
    k=int(H*(.5-pitch/fov))-2; o[k:]=gaussian_filter(o[k:],(.75,.75,0))   # 구름만 살짝 부드럽게
    x=o*ex; x=x*(2.51*x+.03)/(x*(2.43*x+.59)+.14)
    return (np.clip(x,0,1)**(1/2.2)*255+np.random.default_rng(3).random((H,W,1))).clip(0,255).astype(np.uint8)
VIEWS={'wide':(1440,810,dict(pitch=-.13,fov=.72,az=-37,el=7,cy=2.15)),'tall':(540,1170,dict(pitch=-.24,fov=1.0,az=-19,el=8,cy=2.15))}
