# Builds site/extra.webp. Rerun: python3 agents/extra.py [tile numbers to rebuild, needs agents/.cache]
import sys,os;sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from names import fs
import numpy as np,cv2,cairocffi as C
from math import pi,sin,cos
from PIL import Image
from scipy import ndimage as nd
N=1024;K=2.                      # work at 2x; all drawing coordinates are in 512 units
L=lambda i:np.asarray(Image.open(fs[i]).convert('RGB')).astype(np.float32)
fac,trim,inte,wall0=L(15),L(16),L(29),L(13)
c=lambda *a:np.array(a,np.float32)
INK=c(58,42,34);CREAM=c(222,206,172);TEAL=c(106,153,142);DTEAL=c(66,104,97);RUST=c(160,86,50);OCH=c(203,146,74);TERRA=c(178,92,66);STEEL=c(146,152,149);CONC=c(160,151,134);WOOD=c(152,104,66);SKIN=c(196,178,146)
fy=np.fft.fftfreq(N)[:,None];fx=np.fft.rfftfreq(N)[None]
def n(sx,sy=None,seed=0):        # wrapped unit noise
    sy=sy or sx;w=np.random.default_rng(seed).normal(size=(N,N))
    q=np.fft.irfft2(np.fft.rfft2(w)*np.exp(-2*pi*pi*((fx*sx)**2+(fy*sy)**2)),s=(N,N)).astype(np.float32);return (q-q.mean())/q.std()
def ss(a,b,x):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def seam(a,k=64,axes=(0,1)):
    for ax in axes:
        a=np.moveaxis(a,ax,0);w=ss(0,1,np.linspace(0,1,k)).reshape(-1,1,1);h=len(a);a=np.concatenate([a[:k]*w+a[h-k:]*(1-w),a[k:h-k]]);a=np.moveaxis(a,0,ax)
    return a
def rs(a,w,h):return cv2.resize(a.astype(np.float32),(w,h),interpolation=cv2.INTER_CUBIC if w*h>a.shape[0]*a.shape[1] else cv2.INTER_AREA)
def kuwa(a,r=4):                 # wrapped Kuwahara: flat brush dabs with crisp edges
    p=4*r;b=np.pad(a,((p,p),(p,p),(0,0)),'wrap').astype(np.float32);l=b.mean(2);k=r+1
    m=cv2.blur(b,(k,k));v=cv2.blur(l*l,(k,k))-cv2.blur(l,(k,k))**2;h=r//2+r%2
    M=[];V=[]
    for dy in(-h,h):
        for dx in(-h,h):M.append(np.roll(m,(dy,dx),(0,1)));V.append(np.roll(v,(dy,dx),(0,1)))
    i=np.argmin(np.stack(V),0);o=np.take_along_axis(np.stack(M),i[None,...,None],0)[0];return o[p:-p,p:-p]
def mix(a,b,m):
    m=m[...,None] if m.ndim==2 else m;return a*(1-m)+b*m
def ramp(t,cols):                # t 0..1 through a list of colours
    x=np.linspace(0,1,len(cols));return np.stack([np.interp(t,x,[q[i] for q in cols]) for i in range(3)],2).astype(np.float32)
# gouache-like stroke field: short vertical and horizontal dabs in a few flat steps
_d=n(6,24,1)*.6+n(13,17,2)*.45+n(40,40,3)*.55+n(2,2,4)*.12
DAB=np.round(_d*2.2)/2.2*.65+_d*.35;DAB/=DAB.std()
_h=n(26,5,5)*.7+n(9,9,6)*.4+n(50,50,7)*.4;DABH=(np.round(_h*2.2)/2.2*.65+_h*.35);DABH/=DABH.std()
HUE=n(34,46,11)*.8+n(8,14,12)*.4
RN=n(16,20,8)*.6+n(5,6,9)*.5+n(60,60,10)*.45
WALL=rs(seam(wall0,96),N,N);WL=WALL.mean(2)
def paint(col,var=.055,dab=None,hue=.028):
    d=DAB if dab is None else dab;h=HUE
    return np.clip(np.asarray(col)*(1+var*d[...,None])+h[...,None]*hue*c(150,20,-130),0,255)
def edge(m,d=2):                 # signed relief of a mask: + on upper left rim, - on lower right
    b=cv2.GaussianBlur(np.pad(m,8,'wrap'),(0,0),d*.5);q=np.roll(b,(d,d),(0,1))-np.roll(b,(-d,-d),(0,1));return -q[8:-8,8:-8]
def rim(m,w=1.6):                # thin dark line along a mask border
    p=np.pad((m>.5).astype(np.uint8),12,'wrap');i=cv2.distanceTransform(p,2,5);o=cv2.distanceTransform(1-p,2,5);d=np.where(p>0,i,o)[12:-12,12:-12];return ss(w+.9,w-.7,d)
def chip(a,under,m,w=1.7,ink=INK,depth=.35,mod=None):  # flake paint/plaster away: under layer, shadow, ink edge, lit lip
    o=mix(a,under,m);sh=ss(0,1,np.roll(cv2.GaussianBlur(1-m,(0,0),3),(5,3),(0,1))*2.2)*m;o=o*(1-depth*sh[...,None])
    r=rim(m,w)*(.45+.55*ss(-.8,.5,n(14,seed=77) if mod is None else mod));lip=np.clip(np.roll(rim(m,1.6),(4,3),(0,1))-m,0,1)
    o=mix(o,np.clip(o*1.1+14,0,255),lip*.55);return mix(o,np.broadcast_to(ink,o.shape),r*.85)
def rusty(a,m,dark=.4):
    r=ramp(np.clip(.5+.22*(n(7,10,31)*.7+n(3,3,32)*.4),0,1),[c(112,60,40),c(152,80,48),c(186,110,66)]);o=mix(a,r,m*.92);return mix(o,np.broadcast_to(c(96,56,42),o.shape),rim(m,.8)*dark)
def drips(seed,dens,length=60,w=5): # downward streaks, wrapped
    r=np.random.default_rng(seed);m=np.zeros((N,N),np.float32)
    for _ in range(dens):
        x,y=r.integers(0,N,2);l=int(r.uniform(.4,1.3)*length*K);ww=r.uniform(.5,1.4)*w*K;yy=np.arange(l);xx=np.arange(-int(ww*2),int(ww*2)+1)
        s=np.exp(-(xx[None]/(ww*(.55+.45*(1-yy[:,None]/l))))**2)*(1-yy[:,None]/l)**.8*r.uniform(.5,1);iy=(y+yy)%N;ix=(x+xx)%N;m[np.ix_(iy,ix)]=np.maximum(m[np.ix_(iy,ix)],s)
    return m
def cracks(seed,k,step=11,wob=.55,size=1.,wrap=True):        # hand-drawn cracks: tapered wandering polylines with forks
    r=np.random.default_rng(seed)
    def f(x):
        def go(a,b,t,l,w):
            for i in range(l):
                na=a+cos(t)*step*r.uniform(.5,1.4);nb=b+sin(t)*step*r.uniform(.5,1.4);x.set_line_width(max(.5,w*(1-i/l)));x.move_to(a,b);x.line_to(na,nb);x.stroke();a,b=na,nb;t+=r.normal()*wob
                if r.random()<.16 and l-i>3:go(a,b,t+r.choice([-1,1])*r.uniform(.6,1.2),(l-i)*2//3,w*.6)
        st=r.bit_generator.state
        go(*S0,l0,2.2*size)
    m=np.zeros((N,N),np.float32)
    for _ in range(k):
        S0=(r.uniform(0,512),r.uniform(0,512),r.uniform(0,2*pi));l0=int(r.uniform(7,17)*size);s=r.bit_generator.state
        for ox in(-512,0,512) if wrap else(0,):
            for oy in(-512,0,512) if wrap else(0,):
                r.bit_generator.state=s;m=np.maximum(m,ras(lambda x:(x.translate(ox,oy),x.set_line_cap(1),x.set_line_join(1),f(x)),raw=True))
    return m
def crack(a,m,k=.85):
    o=mix(a,np.clip(a*1.08+12,0,255),np.roll(m,(3,3),(0,1))*.6);return mix(o,np.broadcast_to(INK,o.shape),m*k)
def ras(f,raw=False,fill=True,stroke=0,cut=0,box=None):
    s=C.ImageSurface(C.FORMAT_A8,N,N);x=C.Context(s);x.scale(K,K);x.set_source_rgba(1,1,1,1);x.set_line_join(1);x.set_line_cap(1);f(x)
    if not raw:
        if fill:x.fill_preserve()
        if stroke:x.set_line_width(stroke);x.stroke_preserve()
        if cut:x.set_operator(C.OPERATOR_DEST_OUT);x.set_line_width(cut);x.stroke()
    s.flush();return (np.frombuffer(bytes(s.get_data()),np.uint8).reshape(N,s.get_stride())[:,:N]/255.).astype(np.float32)
# path makers
def rr(x0,y0,w,h,r=3):
    def f(x):
        q=min(r,w/2,h/2);x.new_sub_path();x.arc(x0+w-q,y0+q,q,-pi/2,0);x.arc(x0+w-q,y0+h-q,q,0,pi/2);x.arc(x0+q,y0+h-q,q,pi/2,pi);x.arc(x0+q,y0+q,q,pi,1.5*pi);x.close_path()
    return f
def el(cx,cy,a,b=None,t=0):
    b=b or a
    def f(x):x.save();x.translate(cx,cy);x.rotate(t);x.scale(a,b);x.new_sub_path();x.arc(0,0,1,0,2*pi);x.close_path();x.restore()
    return f
def pl(*p,close=True):
    def f(x):
        x.move_to(*p[0])
        for q in p[1:]:x.line_to(*q) if len(q)==2 else x.curve_to(*q)
        if close:x.close_path()
    return f
def torn(x0,y0,w,h,seed,rough=3.,sides='trbl'):              # ragged rectangle
    r=np.random.default_rng(seed);P=[]
    for s,(a,b) in zip('trbl',(((x0,y0),(x0+w,y0)),((x0+w,y0),(x0+w,y0+h)),((x0+w,y0+h),(x0,y0+h)),((x0,y0+h),(x0,y0)))):
        k=max(2,int(np.hypot(b[0]-a[0],b[1]-a[1])/9)) if s in sides else 1
        for i in range(k):
            j=r.normal(size=2)*rough*.6*(s in sides and i>0);P.append((a[0]+(b[0]-a[0])*i/k+j[0],a[1]+(b[1]-a[1])*i/k+j[1]))
    return pl(*P)
class P:
    def __init__(s,a=None):s.a=np.zeros((N,N,3),np.float32)+INK if a is None else a.copy();s.al=np.ones((N,N),np.float32) if a is not None else np.zeros((N,N),np.float32);s.i=0
    def sh(s,f,col,ol=2.4,bev=.2,var=.055,rust=0,line=0,g=(0,0),sd=None,bw=3,dab=None,ink=INK):
        # one painted shape: shadow, ink outline, fill with dabs, lit rim, optional rust; line = stroke width for open paths
        s.i+=1
        if line:out=ras(f,fill=False,stroke=line+ol*1.3);m=ras(f,fill=False,stroke=line-ol*.7)
        else:out=ras(f,stroke=ol);m=ras(f,cut=ol)
        ys,xs=np.where(out>0)
        if not len(ys):return
        q=24;Y=slice(max(0,ys.min()-q),ys.max()+q);X=slice(max(0,xs.min()-q),xs.max()+q)
        if sd:
            b=cv2.GaussianBlur(nd.shift(out,(sd[1]*K,sd[0]*K),order=0),(0,0),2.5)*sd[2];s.a=mix(s.a,s.a*c(.42,.36,.36),b*(1-out)) if s.al.min()>0 else s.a
        o=out[Y,X];mm=m[Y,X];t=paint(col,var,np.roll(DAB if dab is None else dab,(s.i*131,s.i*67),(0,1)))[Y,X]
        h,w=mm.shape;gy=np.linspace(1,-1,h)[:,None];gx=np.linspace(1,-1,w)[None];t=t*(1+g[0]*gx+g[1]*gy)[...,None]
        b=cv2.GaussianBlur(mm,(0,0),bw*.45);e=nd.shift(b,(bw,bw),order=1)-nd.shift(b,(-bw,-bw),order=1)
        t=t*(1-bev*1.1*np.clip(e,0,1)[...,None]*0);t=np.where(e[...,None]<0,t+(255-t)*np.clip(-e,0,1)[...,None]*bev,t*(1-np.clip(e,0,1)[...,None]*bev*1.3))
        if rust:
            d=cv2.distanceTransform((mm>.5).astype(np.uint8),2,5);r=ss(1.15,1.45,np.roll(RN,(s.i*173,s.i*59),(0,1))[Y,X]+rust+1.1*np.exp(-d/7)*rust*1.3)
            t=mix(t,ramp(np.clip(.5+.25*np.roll(DAB,s.i*41,0)[Y,X],0,1),[c(108,58,40),c(150,80,48),c(182,108,64)]),r*.9)
        A=s.a[Y,X];A=mix(A,np.broadcast_to(ink,A.shape),o);s.a[Y,X]=mix(A,np.clip(t,0,255),mm);s.al[Y,X]=np.maximum(s.al[Y,X],o)
    def ln(s,f,w,col=INK,al=1.):m=ras(f,fill=False,stroke=w)*al;s.a=mix(s.a,np.broadcast_to(col,s.a.shape),m);s.al=np.maximum(s.al,m)
    def glow(s,x,y,r,col,k):
        yy,xx=np.mgrid[0:N,0:N];g=np.exp(-(((xx/K-x)**2+(yy/K-y)**2)/r**2))*k;s.a=s.a+(255-s.a)*(np.asarray(col)/255.)*g[...,None]
def wob(a,k=1.5,wrap=True):      # slight hand wobble so nothing is ruler straight
    dx,dy=n(40,seed=51)*k,n(40,seed=52)*k;yy,xx=np.mgrid[0:N,0:N].astype(np.float32);return cv2.remap(a.astype(np.float32),xx+dx,yy+dy,cv2.INTER_LINEAR,borderMode=cv2.BORDER_WRAP if wrap else cv2.BORDER_REPLICATE)
def concrete(cols,rot=0,roll=(0,0),chroma=.25,soft=.0):  # the owner's plaster sheet repainted as concrete: keeps its cracks and chips
    w=np.roll(np.rot90(WALL,rot),roll,(0,1));l=w.mean(2);t=np.clip((l-70)/(238-70),0,1);return np.clip(ramp(t,cols)+(w-l[...,None])*chroma,0,255)
def stain(a,seed,s=60,th=.9,k=.16,tint=c(120,92,60),rings=2): # water stain with darker tide lines
    q=n(s,seed=seed)+.12*n(9,seed=seed+1);m=ss(th-.12,th+.05,q);a=mix(a,a*(1-k)+tint*k*.6,m)
    for i in range(rings):a=mix(a,a*.72,np.exp(-((q-th-i*.35)/.035)**2)*(.75-.3*i))
    return a

T={}
def tile(i):
    def d(f):T[i]=f;return f
    return d
@tile(0)
def mosaic():
    r=np.random.default_rng(5);base=paint(c(128,116,96),.09)
    g=16;s=N//g;a=base.copy();ms=np.zeros((N,N),np.float32)
    ys,xs=[665,707],[1026-1024+42.7*i for i in range(24)]       # real tiles cut from the trims sheet
    src=[trim[int(y)+3:int(y)+40,int(x)+3:int(x)+40] for y in ys for x in xs if x+41<1024];src=[q for q in src if q.shape[:2]==(37,37)]
    col={0:c(118,158,140),1:c(146,176,154),2:c(222,208,178),3:c(88,130,118),4:c(204,190,158)}
    miss={(3,4),(4,4),(4,5),(11,12),(12,12),(8,1),(14,7),(6,10),(0,13),(4,3),(12,13)}
    for j in range(g):
        for i in range(g):
            if (j,i) in miss:continue
            k=2 if (i%4==0 and j%4==0) or ((i%4)==2 and (j%4)==2) else r.choice([0,0,0,1,1,3])
            if k==2 and r.random()<.25:k=4
            q=src[r.integers(len(src))];q=np.rot90(q,r.integers(4)) if r.random()<.5 else q;l=q.mean(2,keepdims=True);med=np.median(l);chipd=(q-np.median(q.reshape(-1,3),0));dist=np.abs(chipd).max(2)
            tt=np.clip(col[k]*(1+r.normal()*.05)*(.45+.55*l/med),0,255);tt=mix(tt,np.broadcast_to(c(206,190,158)*(l/ max(med,150)),tt.shape),ss(48,80,dist)*.6)
            sz=s-7;tt=rs(tt,sz,sz);y,x=j*s+3+r.integers(-1,2),i*s+3+r.integers(-1,2);m=ras(rr(x/K,y/K,sz/K,sz/K,4));o=ras(rr(x/K,y/K,sz/K,sz/K,4),stroke=2.6)
            full=np.zeros_like(a);y=max(y,0);x=max(x,0);full[y:y+sz,x:x+sz]=tt;a=mix(a,np.broadcast_to(c(84,64,50),a.shape),o*.9);a=mix(a,full,m);ms=np.maximum(ms,o)
    hole=np.zeros((N,N),np.float32)
    for j,i in miss:hole=np.maximum(hole,ras(rr(i*32+1,j*32+1,30,30,3)))
    a=np.where((hole>.5)[...,None]&(ms[...,None]<.3),mix(a*.92,a*1.15,ss(.2,1,n(4,seed=8))),a)
    a=a*(1+.045*DAB[...,None]);a=crack(a,cracks(21,4),.8);a=rusty(a,drips(3,7,70,5)*.42,0);a=stain(a,60,90,1.1,.12);return wob(a)
@tile(1)
def brick():
    r=np.random.default_rng(9);m=np.zeros((N,N),np.float32);per=np.zeros((N,N),np.float32)
    for j in range(8):
        for i in range(-1,5):
            x=i*128+(64 if j%2 else 0);v=r.normal() if 0<=i<4 else None
            if v is None:continue
            for o in(-512,0,512):
                if x+o<512 and x+o+128>0:
                    f=rr(x+o+3.2,j*64+3.2,121.6,57.6,5);q=ras(f);m=np.maximum(m,q);per+=q*v
    m=wob(m,2.5);per=wob(per,2.5)
    mort=paint(c(150,132,106),.09);br=paint(c(166,104,80),.10)*(1+.09*per[...,None]);un=mix(mort,br,m);cr=paint(c(206,190,156),.06)*(1-.2*(1-m))[...,None]
    tl=paint(TEAL*1.02,.075);tl=mix(tl,paint(c(150,182,166),.06),ss(.5,1.1,n(12,44,70))*.6);tl=tl*(1+.035*per[...,None])*(1-.16*(1-m))[...,None]
    pe=n(26,24,71)*.75+n(7,seed=72)*.33+n(90,seed=73)*.5;pm=ss(.82,.92,pe)
    e=edge(m,4);o=chip(tl,cr,ss(.60,.68,pe+.16*n(20,seed=76)),1.0,depth=.15);o=chip(o,un,pm,1.6);o=np.where(e[...,None]>0,o+(255-o)*.26*e[...,None],o*(1+.42*e[...,None]))
    o=mix(o,np.broadcast_to(c(66,52,44),o.shape),rim(m,1.5)*(.55+.35*ss(-1,1,n(18,seed=74))))
    o=rusty(o,drips(6,9,80,4)*.5,0);return stain(o,75,80,1.25,.14)
@tile(2)
def tin():
    r=np.random.default_rng(12);x=np.arange(N)/N;W=16;yy,xx=np.mgrid[0:N,0:N]
    ph=(xx+n(60,seed=80)*2)/N*W*2*pi;sh=np.cos(ph);cols=[c(120,164,154),c(146,170,162),c(196,186,158),c(136,146,146),c(104,146,140)]
    reg=np.zeros((N,N),int);mm=[];e=np.zeros((N,N),np.float32)
    a=paint(cols[0],.07)
    sheets=[(-10,-14,276,274,1),(256,-6,262,250,4),(-6,250,196,274,2),(186,236,204,150,0),(380,240,140,276,3),(180,378,210,140,4)]
    lines=[];nails=[]
    def put(a,x0,y0,w,h,col,ru,sd):
        f0=torn(x0,y0,w,h,sd,2.2);m=np.zeros((N,N),np.float32);o=m.copy();s=m.copy()
        for ox in(-512,0,512):
            for oy in(-512,0,512):
                if x0+ox<512 and x0+ox+w>0 and y0+oy<512 and y0+oy+h>0:
                    f=lambda q:(q.translate(ox,oy),f0(q));m=np.maximum(m,ras(f));o=np.maximum(o,ras(f,stroke=3.2));s=np.maximum(s,ras(lambda q:(q.translate(ox+3,oy+6),f0(q))))
        a=mix(a,a*.5,cv2.GaussianBlur(np.pad(s,20,'wrap'),(0,0),4)[20:-20,20:-20]*.9);a=mix(a,np.broadcast_to(INK,a.shape),o);t=paint(col,.07);d=cv2.distanceTransform((np.pad(m,20,'wrap')>.5).astype(np.uint8),2,5)[20:-20,20:-20]
        rn=n(14,40,sd+100)*.6+n(5,9,sd+101)*.45+n(70,seed=sd+102)*.5+ru+1.3*np.exp(-d/14);t=rusty(t,ss(1.0,1.25,rn),.45);t=mix(t,np.clip(t*1.12+10,0,255),ss(3,5,d)*ss(9,6,d)*.4)
        return mix(a,t,m)
    for k,(x0,y0,w,h,q) in enumerate(sheets):
        a=put(a,x0,y0,w,h,cols[q],(.15,-.1,.35,.0,.5,.1)[k],30+k)
    a=put(a,70,86,104,92,c(176,128,84),.5,44);a=put(a,330,300,92,120,cols[2],.1,45)
    l=np.clip(sh,-1,1);st=np.round(l*2.5)/2.5*.5+l*.5;a=np.where(st[...,None]>0,a+(255-a)*.24*(st[...,None])**2,a*(1+.42*st[...,None]))
    val=np.exp(-((np.abs(((ph/(2*pi)+.5)%1)-.5))/.045)**2);
    a=mix(a,a*.42+INK*.12,val*(.72+.2*ss(-1,1,n(4,30,90))))
    a=mix(a,np.clip(a*1.1+26,0,255),np.exp(-((((ph/(2*pi)+.62)%1)-.5)/.04)**2)*ss(-.3,.8,n(4,30,91))*.6)
    p=P(a)
    for x0,y0 in[(16,18),(112,18),(208,18),(272,18),(368,18),(464,18),(16,268),(112,268),(208,254),(304,254),(400,258),(496,258),(208,394),(304,394),(80,100),(144,100),(80,164),(144,164),(336,314),(400,314),(336,406),(400,406)]:p.sh(el((x0//32)*32+16,y0,3.6),c(150,112,86),1.8,.45)
    return rusty(p.a,drips(14,16,60,3)*.55,0)
@tile(3)
def bare():
    a=concrete([c(88,80,70),c(120,111,97),c(150,141,124),c(172,163,145),c(186,178,160)],1,(180,340),.32);a=a*(1+.03*DABH[...,None])
    b=np.zeros((N,N),np.float32)
    for y in(0,256,512):b=np.maximum(b,ras(lambda q:(q.move_to(-9,y),q.line_to(521,y)),fill=False,stroke=1.8))
    for x,y in((300,0),(120,256)):b=np.maximum(b,ras(lambda q:(q.move_to(x,y),q.line_to(x,y+256)),fill=False,stroke=1.6))
    b=wob(b,2.5)*ss(-1.4,.2,n(12,seed=61));a=crack(a,b,.6);p=P(a)
    for x,y in((44,60),(236,60),(364,60),(470,196),(236,196),(60,316),(184,316),(440,316),(60,452),(330,452)):p.sh(el(x,y,4.6),c(92,82,70),2,-.3)
    a=rusty(p.a,drips(17,8,80,5)*.5,0);a=mix(a,a*c(.72,.74,.70),drips(18,16,110,13)*.55);return stain(a,63,70,1.05,.14)
def plain(cols,seed,dab=None):   # concrete without chips
    q=(DAB if dab is None else dab)*.13+n(3,seed=seed)*.05+n(70,seed=seed+1)*.10+.55;return ramp(np.clip(q,0,1),cols)
CC=[c(112,102,88),c(150,140,122),c(176,166,146),c(198,188,166)]
@tile(4)
def risers():
    a=plain(CC,200,DABH);p=P(a)
    for k,col in enumerate((TERRA,TEAL,OCH,c(92,138,104))):
        y=k*128;yy=np.mgrid[0:N,0:N][0]/K-y
        band=(yy>=0)&(yy<128)
        a=p.a;f=np.where(band,1-.30*ss(70,128,yy)-.34*np.exp(-((yy-33)/7.)**2),1);a=a*f[...,None]
        nose=ss(-.5,.5,yy)*ss(28.5,27.5,yy);t=paint(col*.98,.07,DABH);worn=ss(.75,.95,n(16,8,210+k)*.7+n(5,seed=220+k)*.4+.25*ss(14,0,yy)+.1)
        t=chip(t,plain(CC,230+k,DABH)*1.05,worn,1.3);t=np.where((yy<6)[...,None],t+(255-t)*.22,t);t=np.where((yy>21)[...,None],t*.84,t);a=mix(a,t,nose)
        for q,w,kk in((28,2.2,.9),(.6,1.8,.8),(127.2,2.4,.9),(21,1.0,.35)):a=mix(a,np.broadcast_to(INK,a.shape),wob(np.exp(-((yy-q)/(w*.55))**4),2)*kk)
        p.a=a
    a=p.a;yy=np.mgrid[0:N,0:N][0]/K%128;body=ss(32,38,yy)*ss(126,120,yy)
    ch=ss(1.25,1.33,n(12,seed=240)*.7+n(4,seed=241)*.22+.7*ss(95,126,yy)*ss(-1,1,n(30,seed=242)))*body;a=chip(a,plain(CC,243)*.86,ch,1.1)
    a=mix(a,a*.7,(drips(24,40,34,6)*.55+ss(.8,1.5,n(22,5,244))*.25)*body);a=rusty(a,drips(25,9,34,3)*.5*body,0);cr=cracks(27,6,7)*body;return crack(a,cr,.75)
@tile(5)
def tread():
    a=concrete([c(104,95,82),c(146,136,118),c(174,164,144),c(190,181,160),c(202,193,172)],2,(420,90),.12);b=plain([q*1.02 for q in CC],250,DABH);a=mix(a,b,ss(-.1,.5,n(80,seed=251))*.8)
    a=mix(a,np.clip(a*1.07+8,0,255),ss(.3,1.2,n(60,18,252))*.6);s=ss(1.5,1.9,n(18,2.5,253)*.8+.75*n(60,seed=254));a=mix(a,a*.8,s*.6);sp=ss(2.1,2.4,n(3,seed=255));a=mix(a,a*.62,sp*.8)
    j=wob(ras(lambda q:(q.move_to(-9,0),q.line_to(521,0),q.move_to(-9,512),q.line_to(521,512),q.move_to(0,-9),q.line_to(0,521),q.move_to(512,-9),q.line_to(512,521)),fill=False,stroke=3.4),2);a=crack(a,j,.75);return stain(a,256,62,1.2,.12)
@tile(6)
def corridor():
    s=inte[516:1022,1:510];cr=rs(seam(s[4:246],70,(1,)),N,512);gr=rs(seam(s[296:462],70,(1,)),N,512);a=np.concatenate([cr,gr*c(1.03,1.06,1.0)])
    a=a*(1+.03*DAB[...,None]);yy=np.mgrid[0:N,0:N][0]/K;a=a*(1-.13*ss(420,512,yy)-.05*ss(60,0,yy))[...,None]
    gm=ss(252,254,yy+n(16,seed=262)*.7);x=paint(c(232,216,182),.05);
    ed=ss(1.2,1.3,n(16,9,260)*.7+n(5,seed=261)*.4-.9*np.abs(yy-268)/26+.55)*ss(250,256,yy);a=chip(a,np.roll(cr.repeat(2,0),300,1)*c(.95,.93,.9),ed,1.5)
    for q,h,col in((246,9,c(66,104,92)),):
        l=ss(q-.7,q+.3,yy)*ss(q+h+.7,q+h-.3,yy);t=paint(col,.08,DABH);l=l*(1-.9*ss(1.2,1.4,n(18,5,263)));a=mix(a,t,l);a=mix(a,np.broadcast_to(INK,a.shape),rim(l,1)*.7)
    sk=ss(500,502,yy);a=mix(a,paint(c(96,78,62),.09,DABH),sk);a=mix(a,np.broadcast_to(INK,a.shape),np.exp(-((yy-500)/1.3)**2)*.9)
    sc=ss(1.55,1.75,n(34,2,265)+.25*n(80,seed=266))*np.exp(-((yy-372)/52)**2);a=mix(a,a*.66,sc*.8);sc=ss(1.6,1.8,n(26,1.5,267)+.2*n(70,seed=268))*np.exp(-((yy-420)/50)**2);a=mix(a,c(196,190,160)+0*a,sc*.55)
    gr=ss(.2,1.6,n(50,16,269))*np.exp(-((yy-236)/42)**2);a=mix(a,a*c(.80,.76,.70),gr*.75);return a
@tile(7)
def hexfl():
    r=np.random.default_rng(70);w,h=512/14,32.;a=paint(c(112,98,80),.08);mm=np.zeros((N,N),np.float32);oo=mm.copy();col=np.zeros((N,N,3),np.float32)
    ctr={(0,0),(3,4),(7,0),(10,4),(0,8),(3,12),(7,8),(10,12)}
    def pos(i,j):return ((i+(.5 if j%2 else 0))*w,j*h)
    C0=[pos(i,j) for i,j in ctr]
    for j in range(16):
        for i in range(14):
            x,y=pos(i,j);d=min(np.hypot((x-p+256)%512-256,(y-q+256)%512-256) for p,q in C0)
            k=TERRA*.98 if d<4 else c(112,148,134) if d<w*1.2 else c(214,199,168);k=k*(1+r.normal()*.05)
            if r.random()<.02:k=c(150,138,118)
            for ox in(-512,0,512):
                for oy in(-512,0,512):
                    X,Y=x+ox,y+oy
                    if -40<X<552 and -40<Y<552:
                        R=w/2/.866-1.5;f=pl(*[(X+R*sin(t*pi/3),Y+R*cos(t*pi/3)) for t in range(6)]);q=ras(f);mm=np.maximum(mm,q);col=np.where((q>.5)[...,None],k,col)
    mm=wob(mm,1.5);col=wob(col,1.5);t=col*(1+.05*DAB[...,None]);e=edge(mm,3);t=np.where(e[...,None]>0,t+(255-t)*.3*e[...,None],t*(1+.3*e[...,None]));ms=ss(.35,.6,mm);a=mix(a,t,ms);a=mix(a,np.broadcast_to(c(74,56,44),a.shape),rim(mm,1.1)*.75)
    br=ss(1.75,1.85,n(13,seed=71)*.8+n(5,seed=72)*.2+n(80,seed=73)*.5);a=chip(a,paint(c(132,118,98),.1),br,1.5)
    a=mix(a,a*c(.80,.75,.68),ss(.2,1.7,n(70,seed=74))*.7);a=mix(a,np.clip(a*1.05+10,0,255),ss(.4,1.6,n(60,30,75))*.5);a=crack(a,cracks(76,3),.75);return stain(a,77,60,1.3,.12)
@tile(8)
def felt():
    q=DAB*.12+n(2,seed=280)*.10+n(60,seed=281)*.12+.5;a=ramp(np.clip(q,0,1),[c(56,54,52),c(80,77,73),c(101,97,90),c(126,119,107)]);yy=np.mgrid[0:N,0:N][0]
    def patch(a,x0,y0,w,h,sd,k,rough=2,tar=9,tint=c(1,1,1)):
        f0=torn(x0,y0,w,h,sd,rough);M=[np.zeros((N,N),np.float32) for _ in range(3)]
        for ox in(-512,0,512):
            for oy in(-512,0,512):
                if x0+ox-20<512 and x0+ox+w+20>0 and y0+oy-20<512 and y0+oy+h+20>0:
                    f=lambda z:(z.translate(ox,oy),f0(z))
                    for i,s in enumerate((0,3,tar*2)):M[i]=np.maximum(M[i],ras(f,stroke=s))
        tr=ss(.35,.65,cv2.GaussianBlur(np.pad(M[2],20,'wrap'),(0,0),4)[20:-20,20:-20]+.16*n(7,seed=sd));tc=paint(c(52,47,45),.10);tc=mix(tc,c(112,108,104)+0*tc,ss(1.1,1.5,n(12,4,sd+3))*.45)
        a=mix(a,tc,tr*.95);a=mix(a,np.broadcast_to(c(38,31,28),a.shape),rim(tr,1.1)*.7);t=np.roll(plainf,(sd*37,sd*91),(0,1))*k*tint;a=mix(a,np.broadcast_to(c(36,28,25),a.shape),M[1]);a=mix(a,t,M[0]);e=edge(M[0],3);return np.where(e[...,None]>0,a+(255-a)*.22*e[...,None],a*(1+.3*e[...,None]))
    plainf=a.copy()
    for i,y in enumerate((0,170.7,341.3)):a=patch(a,-40,y,600,172,3+i,(1,1.10,.93)[i],1.6,4,(c(1,1,1),c(1.02,1.0,.95),c(.97,1.0,1.0))[i])
    a=patch(a,64,60,120,92,11,1.15,2,10,c(1.04,1,.92));a=patch(a,330,210,96,124,12,.86,2,11);a=patch(a,220,392,150,74,13,1.08,2,9,c(.96,1.01,1.0));a=patch(a,434,420,120,70,14,1.18,2,8,c(1.05,.98,.9))
    p=P(a)
    a=crack(a,cracks(285,5),.8);a=rusty(a,ss(1.9,2.2,n(16,seed=286)*.8+n(5,seed=287)*.4)*.6,0);a=mix(a,c(176,164,138)+0*a,ss(2.5,2.8,n(3,seed=288))*.6);return stain(a,289,60,1.15,.12,c(150,140,120))
@tile(9)
def roof():
    a=concrete([c(84,76,68),c(128,117,102),c(158,147,128),c(178,167,147),c(192,182,162)],3,(700,500),.18);a=a*(1+.035*DABH[...,None])
    q=n(62,seed=290)+.10*n(10,seed=291)
    for th,k in((.25,.10),(.75,.13),(1.25,.17)):a=a*(1-k*ss(th-.05,th+.05,q))[...,None]*(1+ss(th-.05,th+.05,q)[...,None]*(c(.97,1.0,1.02)-1));a=mix(a,a*c(.66,.62,.58),np.exp(-((q-th)/.022)**2)*.75);a=mix(a,np.clip(a*1.1+14,0,255),np.exp(-((q-th+.075)/.03)**2)*.45)
    m=ss(1.4,1.8,q);a=mix(a,c(120,134,132)+0*a,m*.35);a=crack(a,cracks(293,10,13,.5,1.25),.9);mo=ss(1.5,1.7,n(9,seed=294)*.7+n(3,seed=295)*.35+n(70,seed=296)*.6);a=mix(a,paint(c(110,118,84),.12),mo*.6);return a
def metal(m,o,base,seed,ru=.2,grad=None):
    t=paint(base,.09);rn=n(12,18,seed)*.65+n(4,seed=seed+1)*.45+n(70,seed=seed+2)*.4+ru;t=rusty(t,ss(.75,1.05,rn),.4)
    e=edge(m,3);t=np.where(e[...,None]>0,t+(255-t)*.34*e[...,None],t*(1+.42*e[...,None]));a=np.zeros_like(t)+INK;return mix(a,t,m),o
@tile(10)
def mesh():
    a=np.zeros((N,N,3),np.float32)+INK;al=np.zeros((N,N),np.float32);d=512/22
    def over(a,al,m,o,base,sd,ru):t,o=metal(m,o,base,sd,ru);k=o[...,None];return a*(1-k)+t*k,np.maximum(al,o)
    v=512/22
    def F(s,w):    # each wire zigzags and hooks its mirrored neighbour, like chain link
        def f(x):
            x.set_line_width(w)
            for i in range(-1,24):
                if i%2==s:
                    x.new_path();[x.line_to(i*d+(d/2+1.6)*(1 if (i+j)%2 else -1),j*v) for j in range(23)];x.stroke()
        return f
    def F2(w):     # the hook of the even wires passes over the odd ones on its lower half
        def f(x):
            x.set_line_width(w)
            for i in range(-2,24,2):
                for j in range(23):
                    g=1 if j%2 else -1;X=i*d+(d/2+1.6)*g;x.new_path();x.move_to(X,j*v);x.line_to(X-g*7.5,j*v+7);x.stroke()
        return f
    for f,sd in((F,0),(F,1)):a,al=over(a,al,ras(f(1-sd,2.5),True),ras(f(1-sd,5.4),True),c(166,170,160),300+sd*5,.0)
    m,o=ras(F2(2.5),True),ras(lambda x:(x.set_line_cap(0),F2(5.4)(x)),True);a,al=over(a,al,m,o,c(170,172,160),305,.0)
    bar=lambda y,h,g:(lambda x:(x.rectangle(-20,y+g,560,h-2*g),x.fill()))
    for y,h in((6,17),(489,17)):
        m,o=ras(bar(y,h,1.5),True),ras(bar(y,h,0),True);yy=(np.mgrid[0:N,0:N][0]/K-y)/h;t,_=metal(m,o,c(122,160,150),330+y,.25);sh=np.interp(yy,[0,.25,.45,.8,1],[1.02,1.22,1.08,.80,.62])[...,None];t=np.where(m[...,None]>.3,t*sh,t);k=o[...,None];a=a*(1-k)+np.clip(t,0,255)*k;al=np.maximum(al,o)
    y_=np.mgrid[0:N,0:N][0]/K;al=al*((y_>5.5)&(y_<506.5));p=P(a);p.al=al
    for x in(64,192,320,448):
        for y in(6,489):p.sh(rr(x-5,y-3,10,23,2.5),c(150,124,100),2,.35,rust=.5)
    return p.a,p.al
@tile(11)
def gate():
    p=P();k=8;d=512/k
    def bars(sgn):
        for i in range(-1,k+1):
            for j in range(4):
                x0=i*d+d/2;y=30+j*113;q=[(x0-d,y),(x0+d,y+113)] if sgn>0 else [(x0-d,y+113),(x0+d,y)]
                p.sh(lambda c_:(c_.move_to(*q[0]),c_.line_to(*q[1])),c(128,150,144) if sgn>0 else c(150,164,156),2.2,.3,line=6.5,rust=.35,bw=2)
    bars(-1)
    for i in range(k):p.sh(rr(i*d+d/2-6.5,18,13,476,2),c(122,158,148) if i%3 else c(146,166,156),2.4,.32,rust=.42,g=(.12,0))
    bars(1)
    for i in range(k):
        for j in range(5):p.sh(el(i*d+d/2,30+j*113,4.4),c(168,142,112),1.9,.45,rust=.2)
        for j in range(4):p.sh(el(i*d+d/2,30+j*113+56.5,3.8),c(160,136,108),1.8,.45,rust=.2)
    for y,h in((4,24),(484,24)):p.sh(rr(-10,y,532,h,2),c(118,152,142),3,.36,rust=.5,g=(0,.2))
    for x in(4,484):p.sh(rr(x,4,24,504,3),c(118,152,142),3,.32,rust=.45,g=(.2,0))
    p.sh(rr(452,222,40,74,5),c(150,150,140),3,.35,rust=.35);p.sh(rr(462,232,20,8,3),c(96,84,72),1.8,-.2);p.sh(el(472,270,7),c(186,150,92),2.2,.45);p.ln(pl((472,266),(472,275),close=False),2.4)
    for x in(16,496):
        for y in(16,496,130,380):p.sh(el(x,y,4),c(160,136,108),1.8,.4)
    return p.a,p.al
def plaster(roll,rot=0,k=1.):return np.roll(np.rot90(WALL,rot),roll,(0,1))*k*(1+.02*DAB[...,None])
def vig(p,k=.16):
    yy,xx=np.mgrid[0:N,0:N]/N;e=np.minimum(np.minimum(xx,1-xx),np.minimum(yy,1-yy));p.a=p.a*(1-k*ss(.07,0,e))[...,None]
@tile(12)
def meters():
    p=P(paint(c(196,180,148),.06)*1.);A=c(150,158,154)
    p.sh(rr(6,6,500,500,6),c(142,152,148),3.4,.3,rust=.34,var=.07);p.sh(rr(22,22,468,468,3),c(126,137,134),2.4,-.3,rust=.05,var=.07)
    for x in(80,196,312,432):p.sh(rr(x-8,-8,16,40,2),c(120,150,142),2.6,.3,g=(.25,0),rust=.3);p.sh(rr(x-12,18,24,11,2),c(142,122,102),2.4,.3,rust=.4)
    ys=(46,190)
    for j,y in enumerate(ys):
        for i in range(3):
            x=40+i*112;b=(c(186,182,164),c(168,176,168),c(196,184,154))[(i+j)%3]
            for q in(-14,14):p.ln(lambda z,q=q:(z.move_to(x+48+q,y+100),z.curve_to(x+48+q,y+118,x+48+q*.6,y+118,x+48+q*.6,y+138)),6.5);p.ln(lambda z,q=q:(z.move_to(x+48+q,y+100),z.curve_to(x+48+q,y+118,x+48+q*.6,y+118,x+48+q*.6,y+138)),3.2,(TERRA if q<0 else c(88,104,104)))
            p.sh(rr(x,y,96,106,9),b,3,.32,rust=.16,sd=(3,4,.5));p.sh(el(x+48,y+43,37),c(96,104,102),2.8,.35);p.sh(el(x+48,y+43,31),c(226,216,188),2,-.25,var=.035)
            for t in range(9):
                an=pi*(.95+t*.1375);p.ln(pl((x+48+25*cos(an),y+44+25*sin(an)),(x+48+(20 if t%2 else 17)*cos(an),y+44+(20 if t%2 else 17)*sin(an)),close=False),1.5)
            an=pi*(1.12+.13*((i*3+j*5)%6));p.ln(pl((x+48,y+44),(x+48+21*cos(an),y+44+21*sin(an)),close=False),2.2,c(160,62,44));p.sh(el(x+48,y+44,3),INK*1.3,1,.2)
            p.sh(rr(x+30,y+52,36,9,2),c(112,112,104),1.6,-.3);p.sh(rr(x+42,y+53.5,7,6,1),c(176,72,52),.8,.1)
            m=ras(pl((x+24,y+36),(x+30,y+22),(x+46,y+15),(x+34,y+27),(x+27,y+41)));p.a=mix(p.a,np.full_like(p.a,250),m*.55)
            for q in(14,82):p.sh(el(x+q,y+93,3.6),c(150,130,104),1.6,.4)
            p.sh(rr(x+32,y+87,32,11,2),c(214,202,172),1.7,-.15)
    y=334
    p.sh(rr(36,y,330,66,4),c(98,108,106),2.8,-.35)
    for i in range(6):
        x=44+i*53;up=i!=3;p.sh(rr(x,y+7,46,52,4),c(224,214,186) if i%2==0 else c(210,200,172),2.3,.28);p.sh(rr(x+13,y+15,20,36,2),c(88,86,80),2,-.3);p.sh(rr(x+15,y+(16 if up else 33),16,17,2),(c(108,152,138) if up else c(178,76,54)),1.9,.4)
    p.sh(rr(36,418,330,58,4),c(158,164,156),2.6,.28,rust=.3)
    for i in range(5):p.sh(rr(50+i*62,428,50,38,5),(c(206,192,158),c(190,178,148))[i%2],2.2,.35);p.sh(rr(58+i*62,440,34,13,3),c(110,90,70) if i!=2 else c(64,56,50),1.8,-.2)
    p.sh(rr(384,46,92,206,6),c(112,152,142),3.2,.32,rust=.42,sd=(3,5,.5));p.sh(rr(396,60,68,60,4),c(216,204,170),2.2,-.2,rust=.1)
    p.sh(pl((430,70),(444,92),(434,92),(438,112),(418,88),(428,88)),c(196,74,50),2,.15)
    p.sh(rr(418,142,26,92,6),c(74,72,68),2.4,-.25);p.sh(rr(424,150,14,54,4),c(176,170,156),2.2,.35);p.sh(rr(410,140,42,22,8),c(184,66,46),2.6,.4)
    p.sh(rr(384,268,92,132,5),c(172,172,158),2.8,.3,rust=.26,sd=(3,5,.45))
    for j in range(7):p.sh(rr(396,280+j*12,68,5.5,2),c(72,68,62),1.5,-.25)
    p.sh(el(430,382,9),c(186,150,92),2.2,.4);p.ln(pl((430,377),(430,388),close=False),2.8)
    p.sh(rr(384,418,92,58,4),c(202,188,152),2.6,.25,rust=.2);
    for q,k_ in((408,c(178,76,54)),(430,OCH),(452,c(104,150,120))):p.sh(el(q,447,8.5),k_,2.3,.45);p.ln(lambda z:z.arc(q,447,4.5,pi,1.4*pi),1.8,c(250,240,220),.8)
    for x in(14,498):
        for yy in(14,256,498):p.sh(el(x,yy,4.4),c(150,122,96),1.9,.4)
    p.a=rusty(p.a,drips(121,14,40,3)*.4,0);p.a=wob(p.a,1.6,False);return p.a
def wood(p,x,y,w,h,col=WOOD,vert=None,seed=0,sd=None,rust=0):
    vert=h>w if vert is None else vert;p.sh(rr(x,y,w,h,2.5),col,2.6,.24,.10,sd=sd,dab=n(2.5,60,900) if vert else n(60,2.5,901));r=np.random.default_rng(seed+int(x*3+y*7));M=ras(rr(x+3,y+3,w-6,h-6,2))
    m=ras(lambda z:[(z.move_to(*(a if not vert else (x+(a[1]-y)/h*w,y+(a[0]-x)/w*h))),z.curve_to(*b)) for a,b in [grain(r,x,y,w,h,vert) for _ in range(max(2,int(min(w,h)/7)))]],fill=False,stroke=1.1);p.a=mix(p.a,np.broadcast_to(c(84,54,38),p.a.shape),m*M*.6)
    pk=ss(1.35,1.45,(n(5,26,910) if vert else n(26,5,911))*.8+.3*n(4,seed=912))*M;p.a=mix(p.a,paint(c(206,188,150),.06),pk*.75)
def grain(r,x,y,w,h,vert):
    if vert:
        X=x+r.uniform(.15,.85)*w;y0=y+r.uniform(0,.5)*h;l=r.uniform(.25,.5)*h;q=w*.12;return ((x+(y0-y)/h*w,y+(X-x)/w*h),(X+q,y0+l*.3,X-q,y0+l*.7,X,y0+l))
    Y=y+r.uniform(.15,.85)*h;x0=x+r.uniform(0,.5)*w;l=r.uniform(.25,.5)*w;q=h*.12;return ((x0,Y),(x0+l*.3,Y+q,x0+l*.7,Y-q,x0+l,Y))
def pigeon(p,x,y,s,flip=1,b=c(136,146,152),wing=c(164,170,170),neck=c(84,122,110),look=0,up=0):
    X=lambda a,q:(x+a*s*flip,y+q*s)
    def cu(*a):
        o=[]
        for q in a:o.append(sum((X(q[i],q[i+1]) for i in range(0,len(q),2)),()))
        return pl(*o)
    for q in(-2,7):p.ln(pl(X(q,18),X(q+1,29),X(q+6,30),close=False),3.6);p.ln(pl(X(q+1,20),X(q+1,29),close=False),1.8,c(190,96,70))
    p.sh(cu((-22,2),(-46,14),(-44,21),(-18,14)),b*.66,2.1,.2)
    p.sh(cu((-28,8),(-24,-10,-6,-16,4,-18),(8,-30,20,-30,22,-18),(24,-4,24,10,12,17),(0,23,-18,20,-28,8)),b,2.3,.22,g=(0,.12))
    p.sh(cu((4,-14),(5,-30,18,-34,22,-22),(24,-12,22,-6,18,-1),(12,-2,6,-6,4,-14)),neck,1.6,.2,var=.1);m=ras(cu((9,-10),(12,-6,16,-5,19,-8),(17,-1,12,-1,9,-10)));p.a=mix(p.a,c(140,100,124)+0*p.a,m*.7)
    p.sh(el(*X(14+look,-31),9.2*s,8.4*s),b*.92,2.1,.22);p.sh(cu((21+look,-33),(31+look,-28),(21+look,-27)),c(120,104,92),1.7,.2);p.sh(el(*X(21+look,-32.5),2.1*s),c(226,216,196),1,.1)
    p.sh(el(*X(16.5+look,-32.5),2.5*s),c(206,112,52),1.2,.1);p.sh(el(*X(16.7+look,-32.5),1.*s),INK*.5,.3,0)
    p.sh(cu((8,-10),(-6,-18,-22,-8,-42,14),(-28,16,-4,16,6,6),(10,2,11,-4,8,-10)),wing,2.1,.25)
    for q in(0,8):p.ln(pl(X(-8-q,-4+q*.2),X(-13-q,11-q*.1),close=False),3.6*s,c(76,74,76))
    p.ln(pl(X(-40,14),X(-16,6),close=False),1.3)
@tile(13)
def coop():
    p=P(paint(c(70,56,48),.10))
    for j in range(8):wood(p,14,6+j*63,484,60,c(98,74,58),False)
    p.a=p.a*.74;yy,xx=np.mgrid[0:N,0:N]/K
    for x0,y0,w,h in((30,56,214,186),(268,56,214,186),(30,276,214,190),(268,276,214,190)):
        d=np.minimum(xx-x0,yy-y0);m=(xx>x0)&(xx<x0+w)&(yy>y0)&(yy<y0+h);p.a=np.where(m[...,None],p.a*(1-.45*ss(46,0,d))[...,None],p.a)
    for x0,y0 in((30,204),(268,204),(30,424),(268,424)):
        p.sh(torn(x0,y0+18,214,26,int(x0+y0),3,'t'),c(190,156,92),2.2,.2,.12);r=np.random.default_rng(int(x0+y0))
        for _ in range(26):a,b=r.uniform(x0+4,x0+200),y0+r.uniform(18,38);p.ln(pl((a,b),(a+r.uniform(-14,14),b+r.uniform(-7,5)),close=False),1.5,c(120,88,50) if r.random()<.6 else c(224,196,132),.9)
    # nest boxes and perch
    wood(p,268,150,214,12,c(160,112,72));p.sh(rr(30,150,96,92,2),c(140,98,66),2.6,.22,.08);p.sh(el(78,194,28),c(48,36,32),2.4,-.2)
    wood(p,30,368,214,12,c(160,112,72))
    pigeon(p,188,190,1.28,1);pigeon(p,350,120,1.22,-1,c(222,212,190),c(236,226,204),c(196,182,158));pigeon(p,438,120,1.12,1,look=-2)
    pigeon(p,96,338,1.22,1,c(160,112,86),c(196,164,136),c(126,78,64));pigeon(p,194,338,1.16,-1);pigeon(p,336,408,1.3,1,c(124,136,144));pigeon(p,432,414,1.24,-1,c(150,158,160),c(214,206,186),c(92,116,122))
    p.sh(el(78,196,14,12),c(150,158,160),2,.2);p.sh(pl((84,191),(97,196),(84,200)),c(120,104,92),1.5,.2);p.sh(el(82,192,2.6),c(206,112,52),1.2,.1)
    p.sh(rr(148,436,66,22,6),c(112,152,142),2.6,.3,rust=.2);p.sh(el(181,438,29,5),c(206,176,112),2,-.1)
    # chicken wire over the openings
    h=15.;m1=lambda w:ras(lambda z:(z.set_line_width(w),[(z.new_path(),[z.line_to(i*h+(h/2 if (j+s)%2 else 0),j*h*.9) for j in range(0,39)],z.stroke()) for i in range(-1,36) for s in(0,1)]),True)
    d,l=m1(2.),m1(1.0);p.a=mix(p.a,np.broadcast_to(c(48,38,34),p.a.shape),np.roll(d,(2,2),(0,1))*.5);p.a=mix(p.a,np.broadcast_to(c(184,180,162),p.a.shape),l*.72)
    F=c(118,150,138)
    for x,y,w,hh in((8,30,24,474),(480,30,24,474),(243,40,26,460),(8,240,496,36),(8,464,496,40)):wood(p,x,y,w,hh,F if hh>w else c(166,118,76),sd=(3,4,.55))
    p.sh(pl((-6,2),(518,2),(518,46),(-6,46)),c(142,158,148),3,.3,rust=.42,sd=(0,7,.6))
    for i in range(33):p.ln(pl((i*16+4,4),(i*16+4,45),close=False),2.6,INK,.55);p.ln(pl((i*16+9,5),(i*16+9,44),close=False),3,c(222,224,206),.28)
    # doors: hinge, latch
    for y in(80,206,300,430):p.sh(rr(20,y,22,12,2),c(140,96,72),2,.3,rust=.5)
    for y in(140,366):p.sh(rr(232,y,46,13,3),c(148,140,124),2.2,.35,rust=.4);p.sh(el(255,y+6.5,6),c(176,150,110),2,.4)
    for x in(20,256,492):
        for y in(258,484):p.sh(el(x,y,3.8),c(112,88,72),1.7,.35)
    p.a=wob(p.a,1.8,False);vig(p,.12);return p.a
@tile(14)
def shrine():
    p=P(concrete([c(108,98,86),c(156,144,124),c(190,178,152),c(212,199,170),c(224,212,184)],0,(260,520),.5)*(1+.02*DAB[...,None]));R=c(168,58,44);D=c(120,38,34);G=c(214,164,84)
    a=p.a;yy,xx=np.mgrid[0:N,0:N]/K;p.a=a*(1-.34*np.exp(-(((xx-256)/120)**2+((yy-24)/90)**2)))[...,None]
    p.sh(rr(74,452,364,40,4),c(168,158,138),3.2,.3,sd=(6,8,.6),g=(0,.12));p.sh(rr(88,110,336,346,4),R,3.6,.25,rust=0,sd=(8,8,.6),g=(.1,.05))
    p.sh(rr(118,156,276,286,3),c(96,32,30),3,-.4,g=(0,-.12));p.sh(rr(134,166,244,210,2),c(150,48,38),2.4,-.35)
    # plain gilt plaque with a flame-shaped halo, no writing
    p.sh(pl((256,176),(290,196,326,216,322,270),(322,318,296,346,256,346),(216,346,190,318,190,270),(186,216,222,196,256,176)),G*.94,2.8,.32,.08);p.sh(pl((256,200),(282,214,306,234,303,272),(302,308,284,330,256,330),(228,330,210,308,209,272),(206,234,230,214,256,200)),c(140,42,36),2.3,-.25)
    p.sh(rr(232,230,48,92,5),G,2.6,.38,.07);p.sh(rr(239,240,34,68,3),c(166,54,42),2,-.2);p.sh(el(256,258,8),G,1.7,.3);p.sh(pl((244,300),(248,280,264,280,268,300)),G,1.7,.3)
    # roof with lifted ends
    p.sh(pl((40,118),(70,112,86,96,98,70),(180,82,332,82,414,70),(426,96,442,112,472,118),(440,130,400,128,256,128),(112,128,72,130,40,118)),c(150,48,40),3.6,.28,sd=(4,9,.55))
    for i in range(17):x=108+i*18.5;p.ln(pl((x,82),(x+(x-256)*.10,122),close=False),2.4,INK,.75);p.ln(pl((x+4,83),(x+4+(x-256)*.10,121),close=False),2.6,c(214,106,80),.45)
    p.sh(rr(92,56,328,20,9),c(178,66,48),3.2,.35);p.sh(el(96,64,13),G,2.8,.35);p.sh(el(416,64,13),G,2.8,.35);p.sh(el(256,52,15),G,2.8,.38);p.sh(el(256,52,6.5),R,2,.2)
    p.sh(rr(104,130,304,22,3),G*.95,2.8,.32,.09)
    for i in range(13):p.sh(pl((116+i*23,141),(121.5+i*23,135),(127+i*23,141),(121.5+i*23,147)),R,1.5,.15)
    for x in(100,390):p.sh(rr(x,152,22,292,3),c(186,66,48),2.8,.3,g=(.2,0));[p.sh(rr(x-3,y,28,11,2),G,2.3,.35) for y in(156,296,430)]
    # fringe cloth
    for i in range(9):x=122+i*30;p.sh(pl((x,152),(x+28,152),(x+28,170),(x+22,184,x+6,184,x,170)),(c(196,76,54),c(222,176,96))[i%2],2.1,.2)
    p.sh(rr(114,392,284,60,3),c(142,46,38),3,.3,g=(0,.1));p.sh(rr(108,382,296,14,3),c(196,80,56),2.8,.35)
    # lamps
    for x in(156,356):p.glow(x,322,46,c(255,150,70),.42);p.sh(rr(x-9,366,18,17,2),G,2.3,.35);p.sh(rr(x-5,340,10,28,2),c(206,78,56),2.2,.35);p.sh(pl((x,304),(x+14,322,x+10,340,x,340),(x-10,340,x-14,322,x,304)),c(255,196,104),2.3,.3,.03);p.sh(pl((x,318),(x+5,328,x+4,335,x,335),(x-4,335,x-5,328,x,318)),c(255,238,186),.6,0,0)
    # incense
    for q in(-13,0,13):p.ln(pl((256+q*.5,360),(256+q,292),close=False),4.2);p.ln(pl((256+q*.5,360),(256+q,296),close=False),2,c(196,112,70));p.sh(el(256+q,292,3.2),c(250,130,60),1.4,.1)
    sm=ras(lambda z:(z.move_to(243,288),z.curve_to(230,262,256,246,240,218),z.curve_to(232,200,250,190,244,176),z.move_to(269,288),z.curve_to(284,262,262,240,276,214),z.curve_to(282,200,270,190,274,180),z.move_to(256,288),z.curve_to(264,268,250,256,257,236)),fill=False,stroke=5);p.a=mix(p.a,c(228,218,204)+0*p.a,cv2.GaussianBlur(sm,(0,0),2.4)*.5)
    p.sh(pl((226,346),(286,346),(284,372,276,384,256,384),(236,384,228,372,226,346)),c(112,146,138),2.8,.36);p.sh(rr(221,341,70,9,4),c(146,176,164),2.5,.35);p.sh(el(256,342,28,3),c(196,182,156),1.2,0)
    # oranges
    for cx in(196,316):
        for ox,oy in((-15,-9),(15,-9),(0,-9),(-8,-24),(8,-24),(0,-38)):
            p.sh(el(cx+ox,376+oy-4,10.6),c(226,136,56),2.3,.34,.05,bw=5);p.ln(pl((cx+ox-1,376+oy-11),(cx+ox+2,376+oy-9),close=False),2.4,c(84,112,72))
        p.sh(pl((cx-30,372),(cx+30,372),(cx+24,384,cx+14,385,cx+10,385),(cx-10,385),(cx-14,385,cx-24,384,cx-30,372)),c(226,214,184),2.5,.3)
    for x in(140,372):p.sh(rr(x-6,408,12,28,2),G,1.9,.3)
    p.sh(rr(170,404,172,36,3),c(118,38,34),2.3,-.3)
    for i in range(5):p.sh(pl((190+i*33,422),(200+i*33,411),(210+i*33,422),(200+i*33,433)),G,1.8,.3)
    # cups on the ledge
    for x in(206,256,306):p.sh(pl((x-10,462),(x+10,462),(x+7,480),(x-7,480)),c(228,218,192),2.3,.3);p.sh(el(x,462,10,3),c(166,104,62),1.7,0)
    soot=np.exp(-(((xx-256)/70)**2+((yy-190)/50)**2));p.a=p.a*(1-.10*soot)[...,None];p.a=wob(p.a,1.6,False);return p.a
@tile(15)
def board():
    q=n(3,seed=400)*.13+DAB*.09+n(70,seed=401)*.10+.5;p=P(ramp(np.clip(q,0,1),[c(112,78,50),c(150,108,70),c(178,134,90),c(198,156,108)]));r=np.random.default_rng(41)
    fr=trim[782:878,150:880]                                   # frame boards cut from the owner's timber trim
    for _ in range(46):x,y=r.uniform(34,478,2);p.ln(pl((x,y),(x+.1,y),close=False),2.6,c(84,56,40),.8)
    cols=[c(228,214,180),c(220,204,166),c(166,190,176),c(226,184,140),c(234,222,194),c(206,196,168),c(214,160,130)]
    def sheet(cx,cy,w,h,t,col,sd,sides='b',pins=((.5,.06),),fold=None,tape=False):
        f0=torn(-w/2,-h/2,w,h,sd,4.5,sides);f=lambda z:(z.translate(cx,cy),z.rotate(t),f0(z));X=lambda u,v:(cx+cos(t)*(u-.5)*w-sin(t)*(v-.5)*h,cy+sin(t)*(u-.5)*w+cos(t)*(v-.5)*h)
        p.sh(f,col,2.1,.16,.045,sd=(3.5,5,.6));M=ras(f)
        q=n(30,seed=sd+500)+.1*n(6,seed=sd+501);p.a=mix(p.a,p.a*c(.9,.82,.70),ss(.9,1.0,q)*M*.7);p.a=mix(p.a,p.a*c(.78,.68,.56),np.exp(-((q-.95)/.05)**2)*M*.6)
        for v in(.5,) if fold is None else fold:p.ln(pl(X(.02,v),X(.98,v),close=False),1.1,col*.72,.6);p.ln(pl(X(.02,v+.012),X(.98,v+.012),close=False),1.1,np.minimum(col*1.1,250),.7)
        for u,v in pins:
            a,b=X(u,v)
            if tape:p.sh(lambda z:(z.translate(a,b),z.rotate(t+.5*(1 if u<.5 else -1)*-1),z.rectangle(-15,-6,30,12)),c(214,190,132),1.5,.12,.05)
            else:p.sh(el(a,b,5.2),(TERRA,DTEAL*1.3,OCH)[(sd+int(u*9))%3],2.,.5,sd=(2,3,.6))
    sheet(120,122,140,128,-.05,cols[0],1,'b',((.07,.07),(.93,.07)));sheet(262,108,96,116,.04,cols[2],2,'br',((.5,.07),));sheet(396,120,130,136,.03,cols[4],3,'bl',((.08,.06),(.92,.06)),(.33,.66),True)
    sheet(100,290,112,150,.06,cols[3],4,'rb');sheet(246,268,150,112,-.03,cols[5],5,'b',((.06,.1),(.94,.1)));sheet(406,282,110,126,-.07,cols[1],6,'lb',((.5,.07),))
    sheet(196,410,124,104,.05,cols[4],7,'b',((.08,.09),(.92,.09)),None,True);sheet(338,398,122,128,-.03,cols[2]*1.03,8,'rb');sheet(92,424,64,60,-.1,cols[6],9,'trbl',((.5,.12),));sheet(440,424,60,82,.08,cols[0],10,'b')
    sheet(330,212,64,58,.12,cols[6],11,'rb',((.5,.12),))
    for x,y,t,s in((176,196,0,1),(330,52,1,2),(312,318,2,3),(62,196,0,4),(262,342,1,5)):   # torn-off corners still pinned
        p.sh(torn(x-13,y-9,26,20,s+60,4,'rbl'),cols[(t*2+s)%7],1.9,.15,.05,sd=(2,3,.5));p.sh(el(x,y-2,4.6),(TERRA,OCH,DTEAL*1.3)[t],1.9,.5)
    p.sh(torn(300,150,1,1,1),INK,0,0)
    def frame(x,y,w,h,k):
        s=np.roll(fr[4:90],k*77,1)[:,60:660];t=rs(s,int(max(w,h)*K),int(min(w,h)*K))
        if h>w:t=np.rot90(t)
        z=np.zeros_like(p.a);y0,x0=int(y*K),int(x*K);z[y0:y0+t.shape[0],x0:x0+t.shape[1]]=t[:N-y0,:N-x0];m=ras(rr(x+1,y+1,w-2,h-2,2));o=ras(rr(x+1,y+1,w-2,h-2,2),stroke=3);s_=cv2.GaussianBlur(np.roll(o,(12,8),(0,1)),(0,0),4)*(1-o)*.6
        p.a=mix(p.a,p.a*.4,s_);p.a=mix(p.a,np.broadcast_to(INK,p.a.shape),o);p.a=mix(p.a,z,ras(rr(x+1,y+1,w-2,h-2,2),cut=3))
    frame(0,28,34,456,0);frame(478,28,34,456,1);frame(0,0,512,34,2);frame(0,478,512,34,3)
    for x in(17,495):
        for y in(17,495):p.sh(rr(x-13,y-13,26,26,3),c(112,98,88),2.6,.35,rust=.5);p.sh(el(x,y,4.6),c(160,136,108),2,.45)
    p.a=wob(p.a,1.4,False);return p.a
MUTE={0:.8,1:.74,2:.8,7:.84,14:.82};VEC={10,11,12,13,14,15}
def finish(i,r):
    a,al=r if isinstance(r,tuple) else (r,None);a=np.clip(a,0,255).astype(np.float32);l=a.mean(2,keepdims=True);a=np.clip((l+(a-l)*MUTE.get(i,.86))*c(1.02,1.,.965),0,255) # sit with the sheets' palette
    if al is None:
        k=kuwa(a,3 if i in VEC else 4);a=a*.4+k*.6 if i in VEC else a*.35+k*.65                    # flat dabs
        out=cv2.resize(a,(512,512),interpolation=cv2.INTER_AREA);b=np.pad(out,((8,8),(8,8),(0,0)),'wrap' if i not in VEC else 'edge');out=out+(b-cv2.GaussianBlur(b,(0,0),1.1))[8:-8,8:-8]*.45;A=np.full((512,512),255.)
    else:
        w=cv2.resize(al,(512,512),interpolation=cv2.INTER_AREA);out=cv2.resize(a*al[...,None],(512,512),interpolation=cv2.INTER_AREA)/np.maximum(w,1e-4)[...,None]
        A=ss(.12,.88,w)*255;ok=w>.6;ix=nd.distance_transform_edt(~ok,return_indices=True)[1];out=np.where(ok[...,None],out,out[ix[0],ix[1]])  # bleed edge colour outward: no halo
    return np.dstack([out,A]).clip(0,255).astype(np.uint8)
if __name__=='__main__':
    H='/home/claude/city/agents/.cache';os.makedirs(H,exist_ok=True);want=[int(v) for v in sys.argv[1:]] or range(16);S=np.zeros((2048,2048,4),np.uint8)
    for i in range(16):
        f=f'{H}/{i}.png'
        if i in want:Image.fromarray(finish(i,T[i]()),'RGBA').save(f);print(i,flush=True)
        if os.path.exists(f):S[i//4*512:i//4*512+512,i%4*512:i%4*512+512]=np.asarray(Image.open(f))
    Image.fromarray(S,'RGBA').save('../game/extra.webp',quality=86,method=6,exact=True);print(os.path.getsize('../game/extra.webp'))
