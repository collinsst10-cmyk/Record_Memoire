"""주민 얼굴을 새로 그린 주민(340 · 344 · 341)으로 바꿈: 몸 · 걸음은 그대로 두고, 같은 자리 · 같은 점 크기로 머리만 갈아 끼움"""
import haze,json,numpy as np
from PIL import Image
G='/home/user/repo/assets/elevator/img/';P='/mnt/project-files/';C=json.load(open('haze.json'))
WHO={'park':('340-1',.153,.135),'park-x':('440-3',.153,.135),'hood':('344-1',.165,.15),'walker':('341-1',.145,.128)}      # 새 그림 · 턱끝 · 여기까지 옛 머리를 지움(키에 대한 비율)
NARROW={'344-1':[.085,.078,.042,.026],'341-1':[.075,.066,.036,.022],'342-1':[.075,.072,.056,.026]}
PLAIN={'440-3':dict(gain=.95,punch=1.3,mid=92),'263c-6':dict(gain=.62,punch=1.35,mid=125)}      # 얼굴 없는 귀신: 명암을 다시 나누지 않고 밝기만
def head(src,D,chin):
    c=C.get(src,{});i=haze.plain(P+src+'.png',D=D,**PLAIN[src]) if src in PLAIN else haze.core(*haze.cut(P+src+'.png'),D=D,**{k:c[k] for k in ('live','keep','eyes','hs') if k in c});a=np.asarray(i).copy()
    t=int(D*chin);a=a[:t];m=a[...,3]>100;cx=np.median(np.where(m[:int(D*.1)])[1]);yy,xx=np.mgrid[:t,:a.shape[1]]
    r=np.interp(yy/D,[0,chin*.62,chin*.8,chin],NARROW.get(src,[.075,.072,.056,.026]))*D;a[...,3]=np.where(np.abs(xx-cx)<=r,a[...,3],0);return a,cx
def put(o,h,cx,clear,D):
    """o: 칸 하나(점 크기가 h와 같음)"""
    al=o[...,3]>100;ys=np.where(al.any(1))[0];top=ys[0];x0=np.median(np.where(al[top:top+int(D*.1)])[1])
    n=top+int(D*clear);dx=np.floor(x0-cx+.5);o[:n,:,3]=0
    for y in range(h.shape[0]):
        for x in np.where(h[y,:,3]>100)[0]:
            v=int(np.floor(x+dx))
            if 0<=v<o.shape[1] and top+y<o.shape[0]: o[top+y,v]=h[y,x]
    return o
if __name__=='__main__':
    import re,sys
    meta=open('/home/user/repo/assets/elevator/js/vid.js').read();out=sys.argv[1]
    for n,(src,chin,clear) in WHO.items():
        s=np.asarray(Image.open(f'orig/walk-{n.replace('-x','')}.png').convert('RGBA')).copy();N=int(re.search(n.replace('-x','')+r': \{n: (\d+), w: (\d+)',meta)[1]);w=int(re.search(n.replace('-x','')+r': \{n: (\d+), w: (\d+)',meta)[2]);h,cx=head(src,272,chin)
        for f in range(N): y,x=f//7*288,f%7*w;s[y:y+288,x:x+w]=put(s[y:y+288,x:x+w].copy(),h,cx,clear,272)
        Image.fromarray(s).save(f'{out}/v-{n}.png')
        a=Image.open(f'orig/who-{n.replace('-x','')}.png').convert('RGBA');W=round(a.width*300/a.height);a=np.asarray(a.resize((W,300),0)).copy();h,cx=head(src,300,chin);a=put(a,h,cx,clear,300);Image.fromarray(a).resize((W*4,1200),0).save(f'{out}/w-{n}.png')
    # 밤 운동하는 얼굴 없는 주민: 342의 몸 + 263c-6의 머리
    a=np.asarray(Image.open('njog.png').resize((Image.open('njog.png').width//4,300),0)).copy();h,cx=head('263c-6',300,.165);t=h.shape[0];al=a[...,3]>100;x0=np.median(np.where(al[:30])[1])
    b=np.asarray(haze.plain(P+'263c-6.png',**PLAIN['263c-6']));m=b[...,3]>100;d=int(round(x0-np.median(np.where(m[:30])[1])));o=a.copy();yy,xx=np.mgrid[:300,:a.shape[1]];z=(yy<46)|((yy<52)&(np.abs(xx-x0)<13))
    B=np.zeros_like(a);xs=np.arange(a.shape[1]);ok=(xs-d>=0)&(xs-d<b.shape[1]);B[:,xs[ok]]=b[:,xs[ok]-d];o[z]=B[z];Image.fromarray(o).resize((a.shape[1]*4,1200),0).save(f'{out}/w-jogger-z.png')
    i=haze.plain(P+'441-1.png',deep=0,gain=.85,punch=1.5,mid=100);i.save(f'{out}/p-park.png');print(i.size)
