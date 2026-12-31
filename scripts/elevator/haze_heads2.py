import swap,haze,numpy as np,re,sys,json
from PIL import Image
G=swap.G;P=swap.P
W=json.load(open('w2.json'))
def go(n,c,out='sw'):
    src=c['src'];swap.NARROW[src]=c['nar'];swap.C[src]=dict(live=1,eyes=c.get('eyes',[]),keep=c.get('keep',[]),hs=c.get('hs',1.))
    meta=open('/home/user/repo/assets/elevator/js/vid.js').read();m=re.search(r'\b'+n+r': \{n: (\d+), w: (\d+)',meta)
    if m:
        s=np.asarray(Image.open(f'orig/walk-{n}.png')).copy();N,w=int(m[1]),int(m[2]);h,cx=swap.head(src,272,c['chin'])
        for f in range(N): y,x=f//7*288,f%7*w;s[y:y+288,x:x+w]=swap.put(s[y:y+288,x:x+w].copy(),h,cx,c['clear'],272)
        Image.fromarray(s).save(f'{out}/v-{n}.png')
    a=Image.open(f'orig/who-{n}.png');v=round(a.width*300/a.height);a=np.asarray(a.resize((v,300),0)).copy();h,cx=swap.head(src,300,c['chin']);Image.fromarray(swap.put(a,h,cx,c['clear'],300)).resize((v*4,1200),0).save(f'{out}/w-{n}.png')
for n in sys.argv[1:] or W: go(n,W[n])
