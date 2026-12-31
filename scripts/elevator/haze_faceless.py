"""걸어오는 얼굴 없는 회사원: 머리만 코앞 그림(441-1)에서 두 배로 고운 점으로. 걷는 그림판은 가로세로 두 배(자리 값은 비율이라 그대로)"""
import numpy as np
from PIL import Image
from scipy import ndimage as nd
G='/home/user/repo/assets/elevator/img/';pz=Image.open('pz.png')
def small(D):
    a=np.asarray(pz).astype(np.float32);w=round(pz.width*D/1200);d=lambda x:np.asarray(Image.fromarray(x).resize((w,D),Image.BOX));al=a[...,3]/255
    A=d(al);p=np.dstack([d(a[...,k]*al) for k in range(3)])/np.maximum(A,.02)[...,None];l=p@np.array([.3,.59,.11]);u=np.clip(l+(l-nd.gaussian_filter(l,1.2))*.9+(l-nd.gaussian_filter(l,5))*.35,6,118)
    u=np.array([8,16,26,37,49,62,76,91,107,120.])[np.abs(u[...,None]-np.array([8,16,26,37,49,62,76,91,107,120.])).argmin(-1)]
    return np.dstack([np.clip(p*(u/np.maximum(l,3))[...,None],0,255),(A>.5)*255.]).astype(np.uint8)
def paste(o,D):
    s=small(D);t=round(204/1200*D);al=o[...,3]>100;ys=np.where(al.any(1))[0];top=ys[0];x0=np.median(np.where(al[top:top+int(D*.1)])[1]);sx=np.median(np.where(s[:int(D*.1),:,3]>100)[1]);o[:top+int(D*.135),:,3]=0;dx=int(np.floor(x0-sx+.5))
    yy,xx=np.mgrid[:t,:s.shape[1]];h=np.interp(yy/D,[0,.0875,.125,.154,.17],[.067,.061,.044,.03,.018])*D
    for y,x in zip(*np.where((s[:t,:,3]>100)&(np.abs(xx-sx)<=h))):
        v=int(x+dx)
        if 0<=v<o.shape[1]: o[top+y,v]=s[y,x]
    return o
K=2
s=np.asarray((lambda i:i.resize((i.width*K,i.height*K),0))(Image.open('sw/v-park-x.png'))).copy()
for f in range(25): y,x=f//7*288*K,f%7*116*K;s[y:y+288*K,x:x+116*K]=paste(s[y:y+288*K,x:x+116*K].copy(),272*K)
Image.fromarray(s).save(G+'walk/park-x.webp',lossless=True,method=6)
a=Image.open('sw/w-park-x.png').resize((226,640),0);Image.fromarray(paste(np.asarray(a).copy(),640)).save(G+'who/park-x.webp',lossless=True,method=6)
