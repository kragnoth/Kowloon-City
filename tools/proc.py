# Procedural wall skins, fabrics and packaging. Everything here is generated; every tile wraps.
import numpy as np,cv2
from PIL import Image
S=512;R=np.random.default_rng(11);yy,xx=np.mgrid[0:S,0:S].astype(np.float32)
def noise(sx,sy=None,seed=None):
    n=np.random.default_rng(seed if seed is not None else R.integers(1e9)).normal(size=(S,S)).astype(np.float32);f=np.fft.fft2(n);u=np.fft.fftfreq(S)[:,None];v=np.fft.fftfreq(S)[None];sy=sy or sx
    a=np.real(np.fft.ifft2(f*np.exp(-2*np.pi**2*((u*sy)**2+(v*sx)**2))));return (a/a.std()).astype(np.float32)
def fbm(s,o=4):return sum(noise(s/2**i)*.6**i for i in range(o))/sum(.6**i for i in range(o))
def wrapblur(a,s):p=48;b=cv2.GaussianBlur(np.pad(a,((p,p),(p,p))+((0,0),)*(a.ndim-2),'wrap'),(0,0),s);return b[p:-p,p:-p]
def ramp(v,cols):
    c=np.array([[int(h[i:i+2],16) for i in(1,3,5)] for h in cols],np.float32);t=np.clip(v,0,.9999)*(len(c)-1);i=t.astype(int);f=(t-i)[...,None];f=np.clip((f-.3)/.4,0,1);return c[i]*(1-f)+c[i+1]*f
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
ink=np.array([52,38,32],np.float32)
def lay(c,m,col):return c*(1-m[...,None])+np.asarray(col,np.float32)*m[...,None]
def edge(m,w=1.4):g=wrapblur(m.astype(np.float32),w);return np.clip(1-abs(g-.5)*4,0,1)
def drips(n,l0,l1,w=(3,9)):
    d=np.zeros((S,S),np.float32)
    for _ in range(n):
        x,y,l,k=R.integers(S),R.integers(S),R.integers(l0,l1),R.uniform(*w);wob=noise(14)[0]*0
        t=((yy-y)%S)/l;X=(xx-x+3*np.sin(yy/23+x)+S/2)%S-S/2;d=np.maximum(d,np.clip(1-t,0,1)**.7*np.exp(-(X/(k*(1-.6*np.clip(t,0,1))))**2))
    return d
def mosaic(cols,n,miss,grout='#8d8672'):
    c=S//n;i=(yy//c).astype(int);j=(xx//c).astype(int);u=(xx%c)/c;v=(yy%c)/c;pick=R.random((n,n));tone=R.normal(0,1,(n,n));e=np.minimum(np.minimum(u,1-u),np.minimum(v,1-v))
    a=ramp(pick[i%n,j%n],cols)*(1+.07*tone[i%n,j%n])[...,None];a=a*(1+.16*(1-u-v))[...,None];a=lay(a,sm(.13,.09,e)*.55,ink);g=np.array([int(grout[k:k+2],16) for k in(1,3,5)],np.float32);a=lay(a,sm(.085,.05,e),g)
    big=fbm(60);gone=((big[(i%n)*c+c//2,(j%n)*c+c//2]+.35*tone[i%n,j%n])>miss);b=ramp(sm(-2,2,fbm(16)),['#8a8270','#a39a84','#b9ae95']);a=np.where(gone[...,None],b*(1-.35*sm(.2,.0,e))[...,None],a);return a
def brick(cols,mort,painted=None):
    h,w=32,64;r=(yy//h).astype(int);x=(xx+(r%2)*w/2)%S;j=(x//w).astype(int);u=(x%w);v=yy%h;wob=1.3*noise(5);e=np.minimum(np.minimum(u,w-u),np.minimum(v,h-v))+wob;T=R.random((16,8));t=T[r%16,j%8]
    a=ramp(np.clip(t*.8+.1+.1*noise(4),0,1),cols);a=a*(1+.18*sm(6,2,v)-.2*sm(h-9,h-3,v))[...,None]
    if painted:m=(fbm(38)+.35*noise(3))>-.35;a=np.where(m[...,None],ramp(np.clip(.5+.2*noise(9)+.12*(t-.5),0,1),painted)*(1+.10*sm(6,2,v)-.14*sm(h-8,h-3,v))[...,None],a);a=lay(a,edge(m)*.7,ink)
    a=lay(a,sm(4.6,3.4,e)*.75,ink);M=np.array([int(mort[k:k+2],16) for k in(1,3,5)],np.float32);return lay(a,sm(3.2,1.8,e),M)
def finish(a,post=20):
    a=a*(1+.05*fbm(40))[...,None]+4*noise(1.1)[...,None];a=np.clip(a,8,248).astype(np.uint8);p=np.pad(a,((16,16),(16,16),(0,0)),'wrap');p=cv2.edgePreservingFilter(p,flags=1,sigma_s=5,sigma_r=.12);return p[16:-16,16:-16].astype(np.float32)
W=[]
a=mosaic(['#5f8f7c','#7fa892','#8fb7a0','#c9d2b4','#6f9c88'],32,1.35);W.append(finish(lay(a,drips(16,80,260)*.4,[92,78,60])))
a=mosaic(['#d9b7a4','#c99b8a','#e2cfb8','#b98476','#dcc3a8'],32,1.5,'#99907c');W.append(finish(lay(a,drips(16,80,260)*.4,[96,74,60])))
W.append(finish(brick(['#7c3d2c','#96503a','#a9634a','#6a3529','#b57656'],'#a89c84',['#3f7470','#568c84','#6ea398'])))
a=brick(['#7a4433','#925642','#a86a50','#6b3a2f','#8b6250'],'#968b76');W.append(finish(lay(a,drips(14,100,300)*.5,[60,48,44])))
# board-marked concrete
b=S//8;r=(yy//b).astype(int);tone=R.normal(0,1,8)[r%8];grain=noise(60,1.2);a=ramp(np.clip(.5+.07*tone+.05*grain+.16*fbm(50)+.05*noise(2),0,1),['#77736a','#918c80','#a8a294','#bbb4a3']);a=lay(a,sm(3.2,1.4,np.minimum(yy%b,b-yy%b))*.32,ink)
for _ in range(9):
    x,y=R.integers(S,size=2);d=np.hypot((xx-x+S/2)%S-S/2,(yy-y+S/2)%S-S/2);a=lay(a,sm(7,5,d)*.8,[70,62,56]);a=lay(a,drips(1,60,61)*0,ink)
rust=np.zeros((S,S),np.float32)
for _ in range(3):
    y,x=R.integers(S,size=2);l=R.integers(90,200);m=(abs((yy-y+S/2)%S-S/2)<3.2)&(((xx-x)%S)<l);a=np.where(m[...,None],np.array([134,72,42],np.float32),a);rust=np.maximum(rust,(((yy-y)%S)<120)*(((xx-x)%S)<l)*(1-((yy-y)%S)/120)*(noise(3,40)>.1))
W.append(finish(lay(a,np.maximum(rust*.6,drips(12,100,320)*.45),[112,72,50])))
# generations of paint
f=fbm(46)+.18*noise(3);a=ramp(np.clip(.5+.1*noise(20),0,1),['#b3a78e','#c6baa0']);
for lv,cols in((-.9,['#7d9c86','#93b09a']),(-.35,['#cda36a','#dbb880']),(.1,['#b96a55','#c98068']),(.65,['#d9cfb2','#e8dfc6'])):
    m=(f+.12*noise(9))>lv;sh=np.roll(wrapblur(m.astype(np.float32),2),(3,2),(0,1));a=a*(1-.35*sh*(~m))[...,None];a=np.where(m[...,None],ramp(np.clip(.5+.16*noise(24)+.08*noise(5),0,1),cols),a);a=lay(a,edge(m,1.1)*.65,ink)
W.append(finish(lay(a,drips(18,80,280)*.4,[104,76,54])))
# paper on paper: old bills, torn, no readable text
a=ramp(np.clip(.5+.12*fbm(20),0,1),['#a59a82','#b9ad93'])
pal=[[214,196,160],[186,84,64],[226,214,186],[92,134,128],[206,160,84],[170,150,130]]
for k in range(30):
    w,h=R.integers(70,150),R.integers(90,190);x,y=R.integers(S,size=2);th=R.normal(0,.05);dx=(xx-x+S/2)%S-S/2;dy=(yy-y+S/2)%S-S/2;u=dx*np.cos(th)+dy*np.sin(th);v=-dx*np.sin(th)+dy*np.cos(th);tear=9*noise(8)+5*noise(3);d=np.minimum(w/2-abs(u),h/2-abs(v))+np.where(v>h*.1,tear,0);m=d>0;c=np.array(pal[R.integers(6)],np.float32)*R.uniform(.8,1.05)
    a=a*(1-.3*wrapblur(np.roll(m.astype(np.float32),(3,3),(0,1)),2.5)*(~m))[...,None];p=np.broadcast_to(c,a.shape).copy();d2=np.array(pal[R.integers(6)],np.float32)*.7
    if R.random()<.7:p=np.where((abs(v+h*.28)<h*.10)[...,None]&(abs(u)<w*.36)[...,None],d2,p)
    if R.random()<.6:p=np.where((np.hypot(u,v-h*.06)<w*.2)[...,None],d2*1.15,p)
    for q in range(3):p=np.where(((abs(v-h*(.27+q*.06))<2.2)&(abs(u)<w*(.38-.06*q)))[...,None],c*.55,p)
    a=np.where(m[...,None],p*(1+.05*noise(6))[...,None],a);a=lay(a,m*sm(2.4,.8,d)*.6,ink)
W.append(finish(lay(a,drips(12,100,300)*.35,[110,84,60])))
# damp render with moss
h=fbm(70);a=ramp(np.clip(.52+.16*fbm(30)+.06*noise(3),0,1),['#8f907c','#a9a78f','#c0ba9f','#d0c8ab']);cr=np.minimum(abs(fbm(44)),abs(fbm(60)))<.022;a=lay(a,wrapblur(cr.astype(np.float32),.8)*.85,ink);m=(h+.3*noise(5))>.75;a=np.where(m[...,None],ramp(np.clip(.5+.25*noise(4),0,1),['#3c4d33','#54683f','#72854c']),a);a=lay(a,edge(m)*.4,ink);W.append(finish(lay(a,drips(26,90,330,(4,14))*.55,[70,78,58])))
sheet=np.zeros((1024,2048,3),np.float32)
for i,t in enumerate(W):sheet[i//4*512:i//4*512+512,i%4*512:i%4*512+512]=t
Image.fromarray(sheet.clip(0,255).astype(np.uint8)).save('../game/skins.webp',quality=84,method=6)
# ---- fabrics and boxes, 8x4 tiles of 128, neutral enough to tint
F=128;fy,fx=np.mgrid[0:F,0:F].astype(np.float32);out=np.zeros((512,1024,3),np.float32);hx=lambda h:np.array([int(h[k:k+2],16) for k in(1,3,5)],np.float32)
P=['#b8463a','#2f6f74','#d9ab4e','#e9dfc8','#39506e','#6f7f4a','#8f5a78','#5a4438']
def cl(k):
    A,B,Cc=[hx(P[i]) for i in R.permutation(8)[:3]];c=np.broadcast_to(hx('#e9dfc8'),(F,F,3)).copy();P2=2*np.pi/F
    if k%8==0:c=np.where((((fx//8)%4)<2)[...,None],A,c)
    if k%8==1:c=c*(1-.45*((fx//16)%2)[...,None]*(1-A/255))*(1-.45*((fy//16)%2)[...,None]*(1-A/255))
    if k%8==2:
        c[:]=B
        for a_,b_ in((32,32),(96,96),(32,96),(96,32)):
            r=np.hypot(fx-a_,fy-b_);t=np.arctan2(fy-b_,fx-a_);m=r<13+7*np.cos(5*t+a_);c=np.where(m[...,None],hx('#f0dcc4') if a_==b_ else A,c);c=np.where((r<5)[...,None],Cc,c)
    if k%8==3:
        c=A*.9+c*.1
        for w_,o_,q in((14,0,B),(4,24,Cc),(4,40,c)):
            for ax in(fx,fy):c=np.where((((ax-o_)%64)<w_)[...,None],c*.45+q*.55,c)
    if k%8==4:r=np.hypot((fx+(fy//16%2)*8)%16-8,fy%16-8);c=np.where((r<3.6)[...,None],hx('#f0e6d0'),B)
    if k%8==5:w_=np.sin(fx*P2*4)*5;c=np.where(((((fy+w_)//8)%4)<1)[...,None],A,np.where(((((fy+w_)//8)%4)==2)[...,None],B,c))
    if k%8==6:d=abs((fx%32)-16)+abs((fy%32)-16);c=np.where((d<12)[...,None],A,np.where((d<16)[...,None],B,c))
    if k%8==7:c[:]=A;c=np.where((((fx+fy)//4)%8==0)[...,None],A*.7,c)
    f_=cv2.GaussianBlur(R.normal(size=(F,F)).astype(np.float32),(0,0),9);return c*(1+f_*2.2)[...,None]*(1-.06*((fx.astype(int)+fy.astype(int))%2))[...,None]
def bx(k):
    A,B,Cc=[hx(P[i]) for i in R.permutation(8)[:3]];c=np.broadcast_to(A,(F,F,3)).copy();c=np.where((abs(fy-64)<R.integers(18,34))[...,None],B if k%2 else hx('#efe4cb'),c)
    if k%4==0:c=np.where((np.hypot(fx-64,fy-64)<24)[...,None],Cc,c);c=np.where((abs(np.hypot(fx-64,fy-64)-24)<2)[...,None],ink,c)
    if k%4==1:
        t=np.arctan2(fy-58,fx-64);c=np.where((np.hypot(fx-64,fy-58)<22+11*np.cos(5*t))[...,None],Cc,c);c=np.where((np.hypot(fx-64,fy-58)<9)[...,None],hx('#d9ab4e'),c)
    if k%4==2:m=(fy>64+12*np.sin(fx/11))&(fy<100);c=np.where(m[...,None],Cc,c);c=np.where((np.hypot(fx-88,fy-40)<11)[...,None],hx('#d9ab4e'),c)
    if k%4==3:
        for q in range(4):c=np.where(((abs(fx-28-q*24)<8)&(abs(fy-64)<17))[...,None],Cc if q%2 else ink,c)
    for q in range(3):c=np.where(((abs(fy-106-q*6)<1.4)&(abs(fx-64)<40-9*q))[...,None],c*.5,c)
    e=np.minimum(np.minimum(fx,F-1-fx),np.minimum(fy,F-1-fy));c=lay(c,sm(4,2,e)*.8,ink);return c*(1+.05*cv2.GaussianBlur(R.normal(size=(F,F)).astype(np.float32),(0,0),6)*6)[...,None]
for k in range(32):out[k//8*128:k//8*128+128,k%8*128:k%8*128+128]=(cl(k) if k<16 else bx(k))
o=out.clip(0,255).astype(np.uint8);o=cv2.edgePreservingFilter(o,flags=1,sigma_s=3,sigma_r=.1);Image.fromarray(o).save('../game/goods.webp',quality=86,method=6)
v=Image.new('RGB',(2048,1536));v.paste(Image.open('../game/skins.webp'),(0,0));v.paste(Image.open('../game/goods.webp'),(0,1024));v.resize((1600,1200)).save('skins.png')
