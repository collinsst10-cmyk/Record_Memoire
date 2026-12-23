# 접속 화면 배경(해 질 녘 바다)을 그림 — 저장소 맨 위에서: python scripts/login-sea.py (numpy · scipy · Pillow 필요)
# STOPS = 수평선에서 위로 갈수록의 하늘색, 물은 잔물결이 그 하늘을 비춘 것
import numpy as np
from PIL import Image
def hexc(h): return np.array([int(h[i:i+2],16) for i in(0,2,4)],np.float32)/255
STOPS=[(0,'E9C99C'),(.022,'D8B79B'),(.06,'A79CA6'),(.13,'6C7F9E'),(.27,'3F5C82'),(.5,'243F63'),(.85,'142A47'),(1.6,'0B1A2E')]
xs=np.array([s[0] for s in STOPS],np.float32); cs=np.stack([hexc(s[1])**2.2 for s in STOPS])
from scipy.interpolate import PchipInterpolator
lut=PchipInterpolator(xs,cs)(np.linspace(0,1.6,4096)).astype(np.float32)
def sky(el,az):   # el = 높이(0 수평선), az = 가로 각
    c=lut[np.clip(el/1.6*4095,0,4095).astype(np.int32)]
    g=np.exp(-(az/.55)**2-(el/.11)**2)[...,None]
    return c+g*np.array([.20,.13,.05],np.float32)
def render(W,H0,hor,sx,name):
    H=H0+8
    rng=np.random.default_rng(7)
    out=np.zeros((H,W,3),np.float32); hy=int(H*hor); S=max(W,H); V=1.75*max(W,H)/2532 if H>W else 2.7
    X=(np.arange(W,dtype=np.float32)/W-sx)*W/S
    ys=np.arange(hy,dtype=np.float32)
    el=((hy-ys)/S*V)[:,None]*np.ones((1,W),np.float32)
    out[:hy]=sky(el,np.broadcast_to(X*1.6,el.shape))
    ss=3; n=(H-hy)*ss
    waves=[]
    for i in range(70):
        k=1.1*1.105**i*rng.uniform(.95,1.05); a=rng.normal(0,.6)+np.pi/2; waves.append((k*np.cos(a),k*np.sin(a),rng.uniform(0,6.28),.0105))
    acc=np.zeros((H-hy,W,3),np.float32)
    for y0 in range(0,n,ss*60):
        yy=(np.arange(y0,min(n,y0+ss*60),dtype=np.float32)+.5)/ss
        d=yy/S*V+1e-4; dist=(.9/d)[:,None]; px=X[None,:]*V*dist; pz=dist*np.ones_like(px)
        px,pz=px+.22*np.sin(.5*pz+1.3),pz+.22*np.sin(.45*px+.5)
        foot=dist*dist*V/S/.9/ss      # 화소 하나가 덮는 길이 → 잔물결 흐리기
        nx=np.zeros_like(px);nz=np.zeros_like(px)
        for kx,kz,ph,am in waves:
            fade=np.exp(-(kz*foot)**2*.6-(kx*dist*V/S)**2*.6)
            c=np.cos(kx*px+kz*pz+ph)*am*fade
            nx+=c*kx/np.hypot(kx,kz); nz+=c*kz/np.hypot(kx,kz)
        dd=d[:,None]
        el=np.abs(dd-2*nz)+.004+.03*np.minimum(dist*.02,1)
        az=X[None,:]*1.6+2*nx
        fr=.10+.86*np.exp(-np.maximum(dd+nz,0)*2.3)
        col=sky(el,az)*fr[...,None]+np.array([.004,.014,.032],np.float32)*(1-fr[...,None])
        col=col.reshape(-1,ss,W,3).mean(1); acc[y0//ss:y0//ss+len(col)]=col
    out[hy:]=acc
    # 수평선을 아주 살짝 흐리게
    band=out[hy-3:hy+3].copy(); out[hy-1:hy+1]=band.mean(0)
    img=np.clip(out,0,1)**(1/2.2)
    img+=rng.normal(0,.008,(H,W,1)).astype(np.float32)
    Image.fromarray((np.clip(img,0,1)*255).astype(np.uint8)[:H0]).save(name,quality=90)
render(2560,1440,.56,.5,'assets/img/login/sea-desktop.webp')
render(1170,2532,.52,.5,'assets/img/login/sea-mobile.webp')
