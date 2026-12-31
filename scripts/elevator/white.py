"""눈이 뒤집힌 남자(괴물 44, white)의 가까운 그림: python3 white.py 361-1.png 나올폴더(img/pounce)
  덮치는 몸짓(js/act.js)의 white-head · body · arm(자리와 크기는 clerk.py 의 회사원과 같게 맞춤)과, 막았을 때 창에 붙는 윗몸 white-z(js/bang.js)
  복도의 lg-white 와 같은 손질: 색을 빼고, 빛은 화면 왼쪽에서만, 굵은 점과 딱 끊기는 명암(흐림 없음)"""
import sys,numpy as np
from PIL import Image,ImageDraw,ImageFilter
from scipy import ndimage as nd
S,O=sys.argv[1:3];q=1.2075                                     # q: 원본을 2000 높이로 본 자리 → 여기서 쓰는 점(키 2260 쯤)
i=Image.open(S).convert('RGB');W,H=round(1333*q),round(2000*q);a=np.asarray(i.resize((W,H),Image.LANCZOS)).astype(np.float32)
a[:150,:150]=(255,0,255);r,g,b=a[...,0],a[...,1],a[...,2];m=np.minimum(r,b)-g<60;l,n=nd.label(m);m=l==1+np.argmax(nd.sum(m,l,range(1,n+1)));m=nd.binary_erosion(nd.binary_fill_holes(m),iterations=3)
yy,xx=np.mgrid[:H,:W];X,Y=xx/q,yy/q
L=a@np.array([.3,.59,.11],np.float32);loc=L-nd.gaussian_filter(L,14);head=np.clip((400-Y)/20,0,1);hand=np.clip((Y-1085)/12,0,1)*((X<468)|(X>862))
L=np.clip(L+loc*.5,0,255)/255
face=165*L**1.35*np.interp(X,[560,640,700,760],[1.12,1.05,.62,.26])*np.interp(Y,[80,180,330,400],[.8,1,.95,.5])
cloth=150*L**1.25*np.interp(X,[350,600,980],[1.05,.9,.55]);T=face*head+(cloth*(1-hand)+125*L**1.3*hand)*(1-head)
eye=np.max([np.clip(1.5-1.5*np.hypot((X-x)/rx,(Y-y)/9),0,1)*v for x,y,rx,v in((605,241,17,1),(690,231,19,.62))],0)          # 흰자만 읽히게
T=np.maximum(T,eye*np.clip((L-.3)/.3,0,1)*205)
hue=a/np.maximum(a@np.array([.3,.59,.11],np.float32),14)[...,None];c=T[...,None]*(1+(np.clip(nd.gaussian_filter(hue,(3,3,0)),.6,1.5)-1)*.16)*np.array([1.03,1,.94])
def bake(c,al,dot):                                            # dot 점 크기로 줄인 뒤 명암을 단계로 끊고 도로 키움
    h,w=al.shape;h2,w2=h//dot,w//dot;f=lambda x:np.asarray(Image.fromarray(x.astype(np.float32)).resize((w2,h2),Image.BOX,(0,0,w2*dot,h2*dot)))
    A=f(al.astype(np.float32));p=np.dstack([f(c[...,k]*al) for k in range(3)])/np.maximum(A,.02)[...,None];l=p@np.array([.3,.59,.11]);u=l+(l-nd.gaussian_filter(l,1.2))*.9
    V=np.array([7,14,22,31,42,54,68,84,102,122,145,170,200.]);v=V[np.abs(np.clip(u,5,205)[...,None]-V).argmin(-1)]
    return Image.fromarray(np.dstack([np.clip(p*(v/np.maximum(l,3))[...,None],0,255),np.where(A>.96,1,A)*255]).astype(np.uint8),'RGBA').resize((w2*dot,h2*dot),0)
def poly(p,blur=2): z=Image.new('L',(W,H),0);ImageDraw.Draw(z).polygon([(x*q,y*q) for x,y in p],fill=255);return np.asarray(z.filter(ImageFilter.GaussianBlur(blur)))/255.
def save(n,im): im.save(f'{O}/white-{n}.webp',quality=90,method=6);print(n,im.size)
M=m.astype(np.float32)
hm=M*np.maximum(poly([(500,50),(790,50),(790,330),(735,350),(690,385),(620,385),(575,345),(500,330)],1),poly([(606,340),(728,340),(722,398),(615,398)],8))
y0,x0=round(75*q)-4,round(655*q)-165;save('head',bake(c[y0:y0+420,x0:x0+320],hm[y0:y0+420,x0:x0+320],2))
al,ar=[(330,380),(425,455),(462,560),(466,800),(456,900),(455,1100),(478,1140),(478,1300),(330,1300)],[(1000,380),(918,470),(886,560),(880,800),(880,1100),(862,1140),(862,1300),(1000,1300)]
bm=M*(1-np.maximum(poly(al,1),poly(ar,1)))*(1-poly([(500,40),(790,40),(740,372),(596,372)],2))
top=432;rows=np.interp(np.arange(1158)/.6,[0,700,1930],[top,1290,H-1]).round().astype(int).clip(0,H-1);cols=(round(665*q)+(np.arange(461)-210)/.6).round().astype(int).clip(0,W-1)
save('body',bake(c[rows][:,cols],bm[rows][:,cols],2))
am=M*poly([(400,470),(425,440),(462,470),(474,560),(470,800),(457,900),(456,1085),(470,1130),(470,1260),(340,1260),(340,600)],2)
R=np.arange(970)+540;C=np.interp(R/q,[455,490,800,1000,1100,1240],[447,447,412,408,412,425])*q-66;I=(C[:,None]+np.arange(150)).round().astype(int).clip(0,W-1);save('arm',bake(c[R[:,None],I],am[R[:,None],I],2))
z=(slice(round(60*q),round(1300*q)),slice(round(340*q),round(990*q)));B=bake(c[z],M[z],4);save('z',B.resize((B.width//2,B.height//2),0))
