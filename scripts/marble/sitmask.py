# 순간 승부에서 진 상대의 주저앉은 모습: 용원 동아리 sad 그림에서 둥근 받침을 뺀 모양만 assets/marble/play/sit-{직업}.webp 로(색은 자리마다 다른 sad-N.webp 를 그대로 씀)
import sys,numpy as np
from PIL import Image
from scipy import ndimage as N
C='assets/marble/characters/club/'
for c in ['architect','strategist','gambler','traveler','investor','lawyer','negotiator','fortuneteller']:
    a=np.asarray(Image.open(f'{C}{c}/seat/sad-0.webp').convert('RGBA')).astype(int); H,W=a.shape[:2]; k=W/600; rgb=a[...,:3]; al=a[...,3]>40
    kh=c in ('investor','negotiator') # 바지가 받침과 비슷한 색
    ys,xs=np.where(al); y1=ys.max(); y0=ys.min(); bx=int(np.median(xs[ys>y1-30*k])); hist=rgb[int(y0+(y1-y0)*.62):y1][al[int(y0+(y1-y0)*.62):y1]]; h=hist[(hist.min(1)>190)&(hist[:,0]-hist[:,2]>12)]; top=np.median(h,0); print(c,top)
    warm=rgb[...,0]-rgb[...,2]; cream=al&(np.abs(rgb-top).max(2)<17)&(warm>top[0]-top[2]-9)|al&(np.abs(rgb-top*[.9,.875,.83]).max(2)<(6 if kh else 22))|al&(not kh)&(warm>22)&(np.abs(rgb-top*[.76,.72,.68]).max(2)<26); cream[:int(y0+(y1-y0)*.62)]=False
    cream=N.binary_closing(cream,iterations=1); l,n=N.label(cream); s=N.sum(cream,l,range(1,n+1)); disc=np.isin(l,1+np.where(s>W*H*.0006)[0]); r=max(1,round(3*k))
    m=al&~N.binary_dilation(disc,iterations=r); m=N.binary_dilation(N.binary_erosion(m,iterations=r),iterations=r+1)&al&~disc
    l,n=N.label(m); s=N.sum(m,l,range(1,n+1)); keep=[i+1 for i in range(n) if s[i]>W*H*.0008 and not (s[i]<W*H*.012 and np.ptp(np.median(rgb[l==i+1],0))<70 and 120<np.median(rgb[l==i+1])<225 and np.percentile(np.ptp(rgb[l==i+1],1),90)<80)]; m=np.isin(l,keep); m=N.gaussian_filter(m.astype(float),.7)
    o=np.zeros((H,W,4),'uint8'); o[...,:3]=255; o[...,3]=(m*255).astype('uint8'); Image.fromarray(o).save(f'assets/marble/play/sit-{c}.webp',quality=40,alpha_quality=80); print(c,W,H)
