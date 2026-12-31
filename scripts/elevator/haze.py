"""안개 낀 잿빛 그림체(콜린스 「이 느낌이잖아」 2026-12-31): 자홍 배경 원본 한 장 → 게임용 640점 그림
  python3 haze.py 원본.png 나올.png [얼굴밝기 74] [옷밝기 48]
  테두리 선을 깎아 내고 · 잔주름을 뭉쳐 큰 명암만 남기고 · 색을 빼고 · 가장 어두운 곳을 들고 가장 밝은 곳을 눌러 안개 낀 듯하게. 형태는 비틀지 않음"""
import sys,numpy as np
from PIL import Image
from scipy import ndimage as nd
def box(a,r): return nd.uniform_filter(a,(r,r)+(0,)*(a.ndim-2)) if a.ndim>2 else nd.uniform_filter(a,r)
def calm(L,r,eps):                                             # 가장자리는 남기고 잔결만 고르게(guided filter)
    m=nd.uniform_filter(L,r);v=nd.uniform_filter(L*L,r)-m*m;a=v/(v+eps);b=m*(1-a);return nd.uniform_filter(a,r)*L+nd.uniform_filter(b,r)
def cut(src,H=640):
    a=np.asarray(Image.open(src).convert('RGB')).astype(np.float32);h,w=a.shape[:2]
    a[:int(.06*h),:int(.1*w)]=(255,0,255);a=np.pad(a,((0,0),(12,12),(0,0)),constant_values=0);a[:,:12]=a[:,-12:]=(255,0,255)      # 몸이 그림 가장자리에 닿아도 오려지게
    r,g,b=a[...,0],a[...,1],a[...,2];mg=np.minimum(r,b)-g;m=(mg<70)&(g-np.maximum(r,b)<70)
    m=nd.binary_opening(m,iterations=2);l,n=nd.label(m);m=l==1+np.argmax(nd.sum(m,l,range(1,n+1)));m=nd.binary_dilation(m,iterations=1)
    s=h/2496;core=nd.binary_erosion(m,iterations=max(1,round(9*s)));idx=nd.distance_transform_edt(~core,return_distances=False,return_indices=True)
    a=a[idx[0],idx[1]];m=nd.binary_erosion(m,iterations=max(1,round(3*s)))                         # 바깥 테두리 선을 안쪽 색으로 덮음
    ys=np.where(m.any(1))[0];xs=np.where(m.any(0))[0];a=a[ys[0]:ys[-1]+1,xs[0]-6:xs[-1]+7];m=m[ys[0]:ys[-1]+1,xs[0]-6:xs[-1]+7]
    h,w=m.shape;W=round(w*H/h);d=lambda x:np.asarray(Image.fromarray(x.astype(np.float32)).resize((W,H),Image.BOX));al=d(m.astype(np.float32))
    c=np.dstack([d(a[...,i]*m) for i in range(3)])/np.maximum(al,.02)[...,None];M=al>.5
    idx=nd.distance_transform_edt(~M,return_distances=False,return_indices=True);c=c[idx[0],idx[1]]
    return c,M
def core(c,M,face=86.,cloth=56.,D=300,live=1.,keep=(),at=None,hands=True,red=(),eyes=(),memo=None,back=False,blank=False,flat=0.,hs=1.):
    H,W=M.shape
    L=c@np.array([.3,.59,.11],np.float32);sat=(c.max(-1)-c.min(-1))/np.maximum(c.max(-1),1);yy,xx=np.mgrid[:H,:W]
    skin=(c[...,0]>c[...,2]*1.22)&(c[...,0]>70)&(L>55)
    yh=yy/hs;head=np.clip((108-yh)/14,0,1)                                                                    # 머리(키의 17%)
    if at:                                                                                           # 기거나 숙인 자세: 머리 자리(가로 · 세로 비율, 반지름은 키에 대한 비율)를 적어 줌
        ax,ay,ar=at[0]*W,at[1]*H,at[2]*H;dd=np.hypot(xx-ax,(yy-ay)*.85)/ar;head=np.clip((1.25-dd)/.25,0,1)
    LT=nd.gaussian_filter(M.astype(np.float32),13);ny=np.gradient(LT,axis=0)*26                        # 윗면(정수리 · 어깨 · 손등)일수록 +
    cy=np.where(M[:H//6].any(1))[0];hx=ax if at else np.median(xx[M&(yy<90)])
    Lm=calm(L,7,140.);loc=nd.gaussian_filter(L,2.2)-nd.gaussian_filter(L,11)                         # 큰 덩어리 + 눈두덩 · 볼의 그늘을 더 깊게
    memo={} if memo is None else memo;turn=[0]                                                        # memo: 걷는 장면은 첫 장의 기준값을 끝까지 써서 깜박이지 않게
    def norm(v,sel):
        turn[0]+=1
        if turn[0] not in memo: memo[turn[0]]=np.percentile(v[sel],[8,94]) if sel.sum()>20 else (20.,120.)
        a,b=memo[turn[0]];a=min(a,b-60) if b-a<24 else a;return np.clip((v-a)/max(b-a,24),0,1.15)
    body=M&(yy>112);f=M&(yy<98)&(yy>40)&(np.abs(xx-hx)<24)
    if at: body=M&(dd>1.2);f=M&(dd<.75)&(L>60)
    # 옷: 어두운 바탕에 위에서 받는 빛 한 덩어리
    b=norm(Lm+.8*loc,body);lit=np.interp(yy/H,[0,.17,.27,.42,.6,1],[1,1,.8,.42,.2,.12]) if not at else np.interp(dd,[1,2,3.2,5],[.8,.55,.28,.15]);b=(.35+.65*b)*lit+.35*np.clip(ny,0,1)*np.interp(yy/H,[.15,.2,.5],[1,1,.3])*(.5+.5*b)
    B=9+cloth*1.45*np.clip(b,0,1.1)**1.35
    hand=np.zeros_like(M)
    if not at and hands:                                                                                       # 손: 키의 34~66% 높이에 있는 작은 살빛 조각만(상자 · 조끼 · 밝은 옷은 크기로 거름)
        z,n0=nd.label(nd.binary_opening(skin&M&(yy>215)&(yy<425)))
        for k0 in range(1,n0+1):
            p=z==k0
            if 40<p.sum()<M.sum()*.022: hand|=p
        hand=nd.binary_closing(hand,iterations=2);hw=np.clip(nd.gaussian_filter(hand.astype(np.float32),1.8)*1.5,0,1);B=B*(1-hw)+np.maximum(B,18+60*norm(Lm,hand if hand.sum()>50 else body))*hw
    q=norm(nd.gaussian_filter(L,.7)+(1.5-1.35*live)*loc,f);fl=np.interp(yh,[24,44,72,84,97,112],[.35,1,.97,.74+.16*live,.45+.25*live,.34]);fl=fl if not at else np.interp((yy-ay)/ar,[-1,-.6,.3,.7,1.1],[.5,1,.95,.7,.4]);side=np.interp((xx-hx)/(ar*.55 if at else 22),[-1.3,-.6,.4,1.2],[.85+.1*live,1,.8+.15*live,.25+.4*live])
    if blank: md=np.median(L[f]);q=np.clip(.86+.25*(calm(L,5,60.)-md)/60,.6,1)*np.clip((nd.gaussian_filter(L,.8)-md*.55)/(md*.2),0,1)                             # 얼굴이 없는 괴물: 살이 매끈하게 이어진 빈 얼굴
    q=(1-.45*live)*q*q*(3-2*np.minimum(q,1))+.45*live*q                                                                    # 밝음과 어둠으로 가르기
    F=9+face*1.5*np.clip(q*fl*side,0,1.1)
    if back: F=8+26*norm(calm(L,5,90.),M&(yy<100))*np.interp(yy,[0,30,112],[1,.8,.5])+B*.12                       # 뒤통수: 머리카락은 거의 검게, 정수리에만 빛
    if flat: head=head*0;F=B=9+flat*np.clip(norm(calm(L,5,60.)+.9*loc,M)*(.72+.4*np.clip(ny+.3,0,1)),0,1.1)**1.35          # 손 · 강아지처럼 머리가 따로 없는 그림
    T=B*(1-head)+F*head
    for kx,ky,rx,ry,top,*_ in keep:                                                                    # 단서 자리(그림 폭 · 키에 대한 비율, 가장 밝을 때의 값): 그곳만 원래 명암을 살려 밝게
        e=np.clip(1.6-1.6*np.hypot((xx/W-kx)/rx,(yy/H-ky)/ry),0,1);z=(e>.3)&M
        if z.sum()>4: lo,hi=np.percentile(L[z],[5,97]);T=T*(1-e)+np.maximum(T,12+(top-12)*np.clip((L-lo)/max(hi-lo,15),0,1)**1.4)*e
    st=9.;T=np.round(T/st)*st*.6+T*.4                                                               # 색 단계를 거칠게
    hue=c/np.maximum(c@np.array([.3,.59,.11],np.float32),12)[...,None];hue=np.dstack([nd.gaussian_filter(hue[...,i],2) for i in range(3)])
    hue=(np.clip(hue,.5,1.6)-1);amt=np.abs(hue).max(-1);cap=np.where(head>.5,.05,.025);hue=hue*(cap*np.tanh(amt*.3/cap)/np.maximum(amt,.01))[...,None]      # 진한 색일수록 더 많이 뺌
    for kx,ky,rx,ry,top,*c1 in keep:                                                                 # 여섯째 값: 그 자리의 색을 얼마나 남길지(빨간 입처럼 색이 단서일 때, 붉은 점만)
        if c1: e=np.clip(1.6-1.6*np.hypot((xx/W-kx)/rx,(yy/H-ky)/ry),0,1)[...,None]*c1[0];raw0=c/np.maximum(c@np.array([.3,.59,.11],np.float32),12)[...,None]-1;e=e*np.clip((c[...,0]/np.maximum(c[...,1],8)-1.75)/.5,0,1)[...,None];hue=hue*(1-e)+np.clip(raw0,-.9,1.6)*e
    o=T[...,None]*(1+hue)*np.array([1.03,1.,.93])
    if len(red):                                                                                          # 피 · 찢어진 입: 붉은 점만 잿빛에서 빼고 선명하게(머리 둘레와 손에 묻은 것까지, 살빛은 비율로 거름)
        R0,G0,B0=c[...,0],c[...,1],c[...,2];e=np.clip((R0/np.maximum(np.maximum(G0,B0),10)-1.55)/.45,0,1)*np.clip((R0-38)/30,0,1)*M;zone=np.zeros_like(e)
        for x0,y0,x1,y1 in red: zone[int(y0*H):int(y1*H),int(x0*W):int(x1*W)]=1                      # 붉은색을 남길 네모 자리(귀 · 손가락 마디가 붉어지지 않게)
        e=e*nd.gaussian_filter(zone,1)
        e=np.clip(nd.gaussian_filter(e,.7)*1.25,0,1)[...,None];v=np.clip((R0-45)/140,0,1)**1.3
        o=o*(1-e)+np.dstack([46+164*v,5+24*v,6+20*v])*e
    # 흐림 금지: 작은 점판으로 줄인 뒤 또렷하게 세우고, 명암을 몇 단계로 딱 끊음(부드럽게 이어지지 않게)
    w=round(W*D/H);dn=lambda x:np.asarray(Image.fromarray(x.astype(np.float32)).resize((w,D),Image.BOX));p=np.dstack([dn(o[...,k0]) for k0 in range(3)]);al=dn(M.astype(np.float32))>.5
    l=p@np.array([.3,.59,.11]);hd=dn(head)
    u=l+(l-nd.gaussian_filter(l,1.1))*(1.1+(1.2-1.55*live)*hd)+(l-nd.gaussian_filter(l,3))*.35*hd*(1-live);nz=nd.gaussian_filter(np.random.default_rng(5).standard_normal(l.shape),(2.2,3.2));u=u*(1+.07*nz/nz.std()*(1-hd));u=np.clip(u,5,170)
    LV=np.array([8,17,29,43,58,75,95,118,145.]) if not live else np.array([8,16,26,37,49,62,76,91,107,125,145.]);g=LV[np.abs(u[...,None]-LV).argmin(-1)]
    for _ in range(2):                                                                               # 외톨이 점 하나씩은 옆 단계에 붙임
        md=nd.median_filter(g,3);lone=sum((np.roll(g,q,(0,1))==g).astype(int) for q in ((0,1),(0,-1),(1,0),(-1,0)))==0;g=np.where(lone,md,g)
    for ex,ey in eyes:                                                                               # 점으로 줄이며 사라진 눈동자 되살리기(눈동자 가운데 자리): 눈꺼풀은 어둡게, 속눈썹 줄 · 흰자 · 눈동자는 또렷하게
        X,Y=round(ex*w),round(ey*D)
        for dy,row in ((-3,(37,37,37,37,37,37)),(-2,(26,37,37,37,37,26)),(-1,(8,8,8,8,8,8)),(0,(26,91,8,8,91,26)),(1,(37,76,16,16,76,37)),(2,(49,49,49,49,49,49))): g[Y+dy,X-3:X+3]=row
    rr=np.clip((p[...,0]/np.maximum(p[...,1],4)-2)/1.2,0,1)[...,None];gray=p*(g/np.maximum(l,3))[...,None]
    R=p[...,0]+(p[...,0]-nd.gaussian_filter(p[...,0],1.1))*1.2;RV=np.array([22,44,74,108,146.]);R=RV[np.abs(R[...,None]-np.array([34,70,112,158,205.])).argmin(-1)]
    p=gray*(1-(rr>.5))+np.dstack([R,np.where(R>140,34,R*.07),np.where(R>140,28,R*.075)])*(rr>.5)      # 어둡고 젖은 핏빛, 가장 밝은 점만 번들거림
    return Image.fromarray(np.dstack([np.clip(p,0,255),al*255]).astype(np.uint8),'RGBA')
def run(src,H=640,**k):
    i=core(*cut(src,H),**k);return i.resize((i.width*4,i.height*4),0)
def plain(src,H=640,D=300,gain=1.,top=118.,cap=.05,sharp=1.6,deep=1,punch=1.,mid=70.):
    """처음부터 이 그림체로 어둡게 그려진 그림(440 · 263c): 얼굴의 명암은 다시 나누지 않음. 오려 내고, 점 크기를 맞추고, 색을 빼고, 가슴 아래만 어둠에 잠기게"""
    c,M=cut(src,H);W=M.shape[1];w=round(W*D/H);dn=lambda x:np.asarray(Image.fromarray(x.astype(np.float32)).resize((w,D),Image.BOX));al=dn(M.astype(np.float32))>.5
    p=np.dstack([dn(c[...,k]) for k in range(3)]);l=np.maximum(p@np.array([.3,.59,.11],np.float32),3);hue=np.clip(p/l[...,None]-1,-cap,cap);l=np.where(l>40,np.maximum(mid+(l-mid)*punch,24),l);y=(np.arange(D)/D)[:,None]
    v=l*gain*(np.interp(y,[0,.17,.27,.42,.6,1],[1,1,.9,.62,.42,.34]) if deep else np.interp(y,[0,.6,.75,1],[1,1,.7,.35]));v=np.where(v>top*.7,top*.7+(v-top*.7)*.45,v)
    hd=np.clip((.2-y)/.03,0,1)*deep;xx=np.arange(w)[None];hx=np.median(np.where(al[:int(D*.14)])[1]);v=v*(1-hd*(1-np.interp((xx-hx)/12.,[-1.3,-.6,.4,1.2],[.9,1,.85,.45])))
    u=v+(v-nd.gaussian_filter(v,1.1))*sharp+(v-nd.gaussian_filter(v,3.))*.5;LV=np.array([8,16,26,37,49,62,76,91,107,125.]);v=LV[np.abs(u[...,None]-LV).argmin(-1)]      # 또렷한 점과 딱 끊기는 명암만. 굴곡은 원본 그대로
    for _ in range(2): md=nd.median_filter(v,3);lone=sum((np.roll(v,q,(0,1))==v).astype(int) for q in ((0,1),(0,-1),(1,0),(-1,0)))==0;v=np.where(lone,md,v)
    p=np.maximum(v,7)[...,None]*(1+hue*(v>30)[...,None])*np.array([1.03,1.,.93]);return Image.fromarray(np.dstack([np.clip(p,0,255),al*255]).astype(np.uint8),'RGBA')
if __name__=='__main__': run(sys.argv[1]).save(sys.argv[2])
