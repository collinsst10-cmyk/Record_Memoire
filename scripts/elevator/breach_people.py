# 천장에서 내려오는 여자(그림 280-1) · 바닥에서 올라오는 남자(281-2)를 오려 img/breach/ 로. python3 breach_people.py 원본폴더 결과폴더
# 한 장에 두 칸: 왼쪽 몸(구멍 앞쪽 조각에 가려짐) | 오른쪽 천장 · 바닥을 짚은 손(조각 위에 얹힘). 그림 점 하나 = 원본 8px. 일그러뜨리지 않고 오리기 · 밝기만
import sys,os,numpy as np
from PIL import Image,ImageDraw
src,out=sys.argv[1:];P=8;W,H=1752,2336;w,h=W//P,H//P
def key(n):
    a=np.asarray(Image.open(f'{src}/{n}.png').convert('RGB')).astype(int);r,g,b=a[...,0],a[...,1],a[...,2]
    return a,~((g-np.maximum(r,b)>14)|(np.minimum(r,b)-g>14))
def poly(*p):
    m=Image.new('L',(W,H));ImageDraw.Draw(m).polygon(p,fill=1);return np.asarray(m).astype(bool)
Y,X=np.mgrid[:H,:W]
def small(a,m):
    A=np.zeros((h,w,4),np.uint8);c=a[:h*P,:w*P].reshape(h,P,w,P,3).transpose(0,2,1,3,4).reshape(h,w,P*P,3);k=m[:h*P,:w*P].reshape(h,P,w,P).transpose(0,2,1,3).reshape(h,w,P*P)
    for y,x in zip(*np.where(k.mean(2)>.5)): A[y,x,:3]=np.median(c[y,x][k[y,x]],0);A[y,x,3]=255
    return A
def tone(A):                                                                   # 얼굴 · 손이 배경보다 떠 보이지 않게 밝은 곳만 눌러 낮춤, 색은 배경처럼 조금 빠지게
    c=A[...,:3].astype(float);l=c.mean(2,keepdims=True);c=l+(c-l)*.7;g=np.where(l>50,50+(l-50)*.74,l);A[...,:3]=np.clip(c*g/np.maximum(l,1),0,255).round();return A
def save(n,B,F): Image.fromarray(np.hstack([tone(B),tone(F)])).save(f'{out}/{n}.webp',lossless=True,quality=100,method=6);print(n,B.shape)
def solo(A):                                                                   # 떨어진 점 지우기
    from scipy import ndimage as nd
    L,n=nd.label(A[...,3]>0,np.ones((3,3)));s=np.bincount(L.ravel());A[(s[L]<24)&(L>0)]=0;return A
a,k=key('280-1')
arm=poly((1130,250),(1175,130),(1430,130),(1430,190),(1385,305),(1405,325),(1470,365),(1520,430),(1550,560),(1315,560),(1265,430),(1268,378),(1220,335),(1160,290),(1130,265))
B=small(a,k&((Y>=420)|((X>540)&(X<1195)&(Y>262))|(arm&(Y>=300))));F=small(a,k&arm&(Y<470));B,F=solo(B),solo(F)
B[:38]=0
for i in range(6,38): q=B[76-i,68:149].copy();q[...,:3]=(q[...,:3]*(.35+.65*(i-6)/32)).astype(np.uint8);q[:,3]=255;B[i,68:149]=q   # 구멍 속으로 이어지는 허리: 옷을 이어 붙이고 위로 갈수록 그늘
save('drop',B,F)
a,k=key('281-2');v=Y-1480
hl=(X<540)&(v>=100)&~((X>375)&(v<140+(X-370)-5));hr=(X>1212)&(v>=100)&~((X<1378)&(v<140+(1378-X)-5))
hands=k&(hl|hr);B=small(a,k&((v<100)|((X>540)&(X<1212)&(v<225))|hl|hr));F=small(a,hands);B,F=solo(B),solo(F)
for i in range(196,212): e=int(round(26*(1-(1-((i-195)/17)**2)**.5)));B[i,64:69+e]=0;B[i,151-e:156]=0   # 바닥에 닿는 배는 둥글게
B[212:237,80:140]=(6,6,5,255)
save('rise',B,F)
