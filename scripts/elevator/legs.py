"""다리부터 보이는 연출(js/red.js legs)의 사람 그림: python3 legs.py 자홍원본폴더 haze.py폴더 나올폴더
  캐릭터팀 1의 haze.py 를 그대로 쓰되, 빛이 바닥 쪽에서 오므로 옷은 다리까지 고르게 밝히고 얼굴은 한쪽(왼쪽)만 빛을 받게 바꿔 부름"""
import sys,re,types,numpy as np
from PIL import Image
from scipy import ndimage as nd
P,Z,O=sys.argv[1:4];s=open(Z+'/haze.py').read()
def sub(a,b):
    global s
    assert a in s,a; s=s.replace(a,b)
sub('[1,1,.8,.42,.2,.12]','[.62,.72,.8,.86,.95,1]')                          # 옷에 닿는 빛: 위로 갈수록 약하게
sub('[.85+.1*live,1,.8+.15*live,.25+.4*live]','[1,1,.34,.07]')                # 얼굴: 화면 왼쪽만
sub('[-1.3,-.6,.4,1.2]','[-1.3,-.3,.12,.6]')
m=types.ModuleType('h');exec(compile(s,'haze','exec'),m.__dict__)
K=[[.81,.685,.2,.12,58]]
W=[[.4,.084,.06,.012,175],[.525,.078,.06,.012,120]]
def foot(i,c):                                                                 # 뒤에 둔 발을 앞발과 같은 바닥에(걸음은 코드가 만듦)
    a=np.asarray(i).copy();H,w=a.shape[:2];x=round(c*w);k0=int(H*.70);l,_=nd.label(a[k0:,:,3]>90);left=np.zeros((H,w),bool);left[k0:]=l==np.bincount(l[:,:x-8][l[:,:x-8]>0]).argmax();xx=np.mgrid[:H,:w][1]
    R=a.copy();R[left]=0;low=np.where(R[...,3].max(1)>90)[0].max()+1;y=np.arange(k0,H);q=np.clip((k0+(y-k0)*(low-k0)/(H-k0)).astype(int),0,H-1);b=np.zeros_like(a[k0:]);b[:,x:]=R[q][:,x:];L=left[k0:]&(xx[k0:]<x);b[L]=a[k0:][L];a[k0:]=b;return Image.fromarray(a,'RGBA')
def trim(i,c,arm,sides,y0=394):                                                # 손을 떼어 낸 자리 아래에서 바지 옆선이 계단처럼 튀어나오지 않게 · 두 다리 사이의 실 같은 조각 지움
    a=np.asarray(i.resize((i.width*640//i.height,640),0)).copy();w=a.shape[1];yy,xx=np.mgrid[:640,:w];d=xx-c*w;l=arm*640+np.clip((yy-y0)/150,0,1)*26
    for s_ in sides: a[(yy>y0)&(d*s_>l)]=0
    for y in range(450,640):
        r=np.concatenate([[0],(a[y,:,3]>90).astype(int),[0]]);e=np.diff(r)
        for u,v in zip(np.where(e==1)[0],np.where(e==-1)[0]):
            if v-u<9 and abs((u+v)/2-c*w)<14: a[y,u:v]=0
    return Image.fromarray(a,'RGBA')
D={'lg-office':m.run(P+'/340-1.png',face=100,cloth=60,live=1.,keep=K),'lg-plain':foot(m.run(P+'/365-1.png',face=100,cloth=46,live=1.),.464),'lg-white':foot(m.run(P+'/361-1.png',face=104,cloth=46,live=0.,keep=W),.464)}
for n,i in D.items(): o=n=='lg-office';D[n]=trim(i,.445 if o else .464,.1 if o else .108,(-1,) if o else (-1,1));print(n,D[n].size)
A,B=(np.asarray(D[n]).astype(float) for n in('lg-plain','lg-white'));w=min(A.shape[1],B.shape[1]);A,B=A[:,:w],B[:,:w];yy,xx=np.mgrid[:640,:w]
for x,y,rx,v in((84,54.5,8,146),(114,50.5,7,58)): d=((xx//2*2+1-x)/rx)**2+((yy//2*2+1-y)/3.6)**2;e=d<1;v=v*(1-.45*d);B[e,:3]=np.maximum(B[e,:3],(v[...,None]*[1,.99,.93])[e])          # 뒤집힌 눈: 도트로 줄어도 흰자만 읽히게
D['lg-white']=Image.fromarray(B.astype(np.uint8),'RGBA')
rn=np.random.default_rng(3).random((160,w//4+1)).repeat(4,0).repeat(4,1)[:640,:w];E=[(.4*w,.084*640),(.525*w,.078*640)]
eye=np.min([((xx-x)/11)**2+((yy-y)/8)**2 for x,y in E],0)<1;far=np.min([np.hypot(xx-x,yy-y) for x,y in E],0)/62+rn*.35-.17
for n,k in(('lg-r1',eye),('lg-r2',eye|(far<.45))): D[n]=Image.fromarray(np.where(k[...,None],B,A).astype(np.uint8),'RGBA')
for n,i in D.items(): i.save(f'{O}/{n}.webp',lossless=True,exact=True)
