# Builds one shared body mesh from eight Gemini front/side/back sets. Every build has the same vertices, so they can be blended.
import sys;sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
import numpy as np, json, cv2
from prof import SETS,img,edges
from PIL import Image
from scipy import ndimage as nd
rng=np.random.default_rng(3)
SC=1.75/824; CX=432; CZ=440
P=lambda ox,y,sx:np.array([ox*SC,(1010-y)*SC,(CZ-sx)*SC])
X=np.array([1.,0,0]);Y=np.array([0,1.,0]);Z=np.array([0,0,1.])
norm=lambda v:np.asarray(v,float)/np.linalg.norm(v)
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
BN=['hips','spine','chest','neck','head','armL','foreL','handL','armR','foreR','handR','thighL','shinL','footL','thighR','shinR','footR']
PAR=[-1,0,1,2,3,2,5,6,2,8,9,0,11,12,0,14,15]
BI={n:i for i,n in enumerate(BN)}
SLOT=dict(skin=0,shirt=1,pants=2,hair=3,shoes=4,jacket=5,hat=6)
BW,BH,GY=512,384,768   # per-build tile; shared art starts at GY
# rects: (x,y,w,h) inside a build tile, or on the full sheet for shared art
Rc=dict(head=(0,0,256,176),neck=(0,176,128,40),arm=(256,0,128,128),sleeve=(384,0,128,64),torso=(0,216,256,168),shorts=(256,216,128,168),leg=(384,216,128,168),foot=(384,64,64,64),finger=(448,64,32,64),palm=(256,128,64,64),ear=(320,128,48,64),
 hair=(0,GY,128,256),cloth=(128,GY,256,256),leather=(384,GY,128,128),straw=(384,GY+128,128,128),knit=(512,GY,128,128),
 hcap=(928,GY,256,256),hpull=(1184,GY,256,256),btorso=(1440,GY,256,168),curl=(1440,GY+168,88,88),braid=(1528,GY+168,64,88),vest=(1696,GY,192,192),apron=(1888,GY,160,256),scarf=(1696,GY+192,128,64),web=(1824,GY+192,64,64),
 **{f'lock{i}':(640+48*i,GY,48,256) for i in range(6)})
class M:
    def __init__(s): s.V=[];s.N=[];s.UV=[];s.SI=[];s.SW=[];s.SL=[];s.TM=[];s.G={};s.grid={}
    def add(s,g,pos,uv,f,wf,slot,tm,mirror=False,nf=None,out=None):
        pos=np.asarray(pos,float);f=np.asarray(f)
        _,ix=np.unique(np.round(pos,7),axis=0,return_inverse=True);ix=ix.ravel()
        fn=np.cross(pos[f[:,1]]-pos[f[:,0]],pos[f[:,2]]-pos[f[:,0]]);acc=np.zeros((ix.max()+1,3));use=f[:nf];ufn=fn[:nf]
        for k in range(3): np.add.at(acc,ix[use[:,k]],ufn)
        if nf: # cap centres take the cap normal
            for a,q in zip(f[nf:],fn[nf:]): acc[ix[a[0]]]+=q
        n=acc[ix];n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-12
        for m in((0,1) if mirror else (0,)):
            b=len(s.V);q=np.array([-1,1,1]) if m else np.ones(3)
            for p,nn,u in zip(pos,n,uv):
                w=sorted(wf(p).items(),key=lambda z:-z[1])[:4];t=sum(v for _,v in w)
                if m:w=[(k[:-1]+'R' if k[-1]=='L' else k,v) for k,v in w]
                s.V.append(p*q);s.N.append(nn*q);s.UV.append(u);s.SL.append(SLOT[slot]);s.TM.append(tm)
                s.SI.append([BI[k] for k,_ in w]+[0]*(4-len(w)));s.SW.append([v/t for _,v in w]+[0]*(4-len(w)))
            s.G.setdefault(g,[]).extend([[b+a[0],b+a[2],b+a[1]] if m else [b+i for i in a] for a in f.tolist()])
        return n
    def tube(s,g,name,G,C,rect,wf,slot,tm,mirror=False,cap=(1,1),closed=True,flip=False,post=None):
        """rings G[r][k] with centres C; the seam column is repeated"""
        G=np.asarray(G);C=np.asarray(C);R,K=G.shape[:2];G0=G
        if post:G=np.array([[post(p) for p in r] for r in G]);C=np.array([post(p) for p in C])
        d=np.r_[0,np.cumsum(np.maximum(np.linalg.norm(np.diff(G.mean(1),axis=0),axis=1),2e-3))];t=d/d[-1];x,y,w,h=rect
        uv=[[x+.5+(w-1)*j/(K-1),y+.5+(h-1)*t[i]] for i in range(R) for j in range(K)]
        f=[]
        for i in range(R-1):
            for j in range(K-1):
                a,b=i*K+j,(i+1)*K+j;f+=[[a,b,a+1],[a+1,b,b+1]]
        nf=len(f);pos=G.reshape(-1,3).tolist()
        for i,on in((0,cap[0]),(R-1,cap[1])):
            if not on:continue
            k=len(pos);pos.append(C[i]);uv.append([x+w/2,y+.5+(h-1)*t[i]])
            for j in range(K-1):a=i*K+j;f.append([k,a,a+1] if i==0 else [k,a+1,a])
        pos=np.array(pos);f=np.array(f);mid=pos[f[:nf]].mean(1);cen=np.repeat((C[:-1]+C[1:])/2,2*(K-1),0)
        fn=np.cross(pos[f[:nf,1]]-pos[f[:nf,0]],pos[f[:nf,2]]-pos[f[:nf,0]])
        if ((fn*(mid-cen)).sum()<0)!=flip:f=f[:,[0,2,1]]
        n=s.add(g,pos,uv,f,wf,slot,tm,mirror,nf if nf<len(f) else None)
        s.grid.setdefault(name,(G0,n[:R*K].reshape(R,K,3),t,rect))
    def loft(s,g,name,rings,sides,rect,wf,slot,tm,mirror=False,start=-np.pi/2,cap=(1,1),arc=None,flip=False,post=None):
        G=[];C=[];a=start+np.arange(sides+1)/sides*2*np.pi if arc is None or np.ndim(arc[0]) else np.linspace(*arc,sides+1)
        for ri,(c,U,W,ru,rp,rm,e) in enumerate(rings):
            if arc is not None and np.ndim(arc[0]):a=np.linspace(*arc[ri],sides+1)
            ca,sa=np.cos(a),np.sin(a);x=np.sign(ca)*abs(ca)**(2/e)*ru;y=np.sign(sa)*abs(sa)**(2/e);y=y*np.where(y>0,rp,rm)
            q=c+x[:,None]*U+y[:,None]*W
            if arc is None:q[-1]=q[0]
            G.append(q);C.append(c)
        s.tube(g,name,G,C,rect,wf,slot,tm,mirror,cap if arc is None else (0,0),flip=flip,post=post)
def bands(js):
    def f(p):
        y=1010-p[1]/SC;o={};rem=1.
        for b,lim,sf in js[:-1]:t=ss(lim-sf,lim+sf,y);o[b]=o.get(b,0)+rem*(1-t);rem*=t
        o[js[-1][0]]=o.get(js[-1][0],0)+rem;return {k:v for k,v in o.items() if v>1e-3} or {js[-1][0]:1}
    return f
def build(si):
    f,sd,bk=[img(i) for i in SETS[si]];m=M();fem=si>=4
    L,_=edges(f,250,614);A,_=edges(sd,350,560);_,B=edges(sd,380,560)
    sm=lambda v,y,k=4:float(np.nanmedian(v[int(y)-k:int(y)+k+1]))
    W=lambda y,k=4:CX-sm(L,y,k)
    # column heights of the arm
    bgc=np.median(f[60:160],0);d=np.abs(f-bgc).max(2)>14;d=nd.binary_opening(d,np.ones((3,3)))
    def col(ox):
        x=int(CX-ox);r=np.where(d[295:392,x-1:x+2].any(1))[0];return 295+r[0],295+r[-1]
    def armc(ox):
        c=[col(ox+k) for k in(-4,0,4)];a,b=np.median(c,0);return (a+b)/2,(b-a)/2
    J=dict(hips=P(0,590,440),spine=P(0,525,440),chest=P(0,440,440),neck=P(0,318,452),head=P(0,284,448),armL=P(70,349,446),foreL=P(197,347,446),handL=P(306,341,446),thighL=P(44,612,440),shinL=P(56,772,446),footL=P(64,962,464))
    for n in('arm','fore','hand','thigh','shin','foot'):J[n+'R']=J[n+'L']*[-1,1,1]
    # ---- torso
    w4=W(414);top=[(306,35,416,476),(312,50,410,484),(321,63,403,491),(333,w4*.88,396,498),(354,w4*.95,389,502),(384,w4*.98,384,505)]
    fr=np.interp;ya=[430,455,480,510,540,565,584];aa=np.array([sm(A,y,6) for y in ya]);aa=nd.gaussian_filter1d(np.clip(aa,360,392),1.);bb=nd.gaussian_filter1d([sm(B,y,6) for y in ya],.7)
    ww=nd.gaussian_filter1d([W(y,6) for y in ya],.6)
    T=[(y,h,a,b) for y,h,a,b in top]
    for i in range(3,6):T[i]=(T[i][0],T[i][1],float(np.interp(T[i][0],[322,430],[403,aa[0]])),float(np.interp(T[i][0],[322,430],[491,bb[0]])))
    T+=[(y,h,a,b) for y,h,a,b in zip(ya,ww,aa,bb)]+[(582,ww[-1]*.9,aa[-1]+8,bb[-1]-8)]
    hr=lambda y,h,a,b,e=2.3,ox=0,g=0:(P(ox,y,(a+b)/2),X,Z,(h+g)*SC,((b-a)/2+g)*SC,((b-a)/2+g)*SC,e)
    tb=bands([('chest',455,45),('spine',545,35),('hips',0,0)])
    m.loft('shirt','torso',[hr(*r) for r in T],16,Rc['torso'],tb,'shirt',0)
    m.T=T
    m.loft('bshirt','btorso',[hr(*r) for r in T],16,Rc['btorso'],tb,'shirt',2)
    # ---- neck and head
    ne=lambda p:{'head':1-ss(270,300,1010-p[1]/SC),'neck':ss(270,300,1010-p[1]/SC)*(1-ss(306,330,1010-p[1]/SC)),'chest':ss(306,330,1010-p[1]/SC)+1e-6}
    nw=W(290);m.loft('base','neck',[hr(258,nw-3,424,466,2),hr(280,nw-1,424,470,2),hr(300,nw+2,419,474,2),hr(318,nw+12,416,484,2),hr(334,nw+26,412,488,2)],12,Rc['neck'],ne,'skin',0)
    ang=np.radians([0,11,24,42,64,90,116,146,180,214,244,270,296,318,336,349,360])
    wy=[186,190,197,208,222,236,250,262,272,281,289,296,301];wh=[4,W(191),W(198),W(208),W(222),W(230)+.5,(W(230)+W(268))/2,W(267),W(272),W(280),W(286)-3,18,7]
    ys=[186,190,197,208,222,234,244,256,264,272,282,290,297,301]
    Af=lambda y:sm(A,y,1);n0=Af(236)
    ck=lambda y:Af(y) if y<232 else float(np.interp(y,[232,238,258,266],[Af(231),n0+3,Af(268)+2,Af(268)+1])) if y<266 else Af(min(y,296))
    bkf=lambda y:float(np.interp(y,[186,190,198,250,262,272,282,290,297,301],[440,sm(B,190,1),sm(B,198,1),sm(B,250,2),470,462,450,438,426,418])) if y<198 or y>250 else sm(B,y,2)
    def hs(a,y,g=0.):
        """head surface at angle a (0 = face) and sheet row y"""
        w=float(np.interp(y,wy,wh));c=ck(y);b=bkf(y);cz=c*.5+b*.5 if y<270 else c*.45+b*.55;sa,ca=np.sin(a),np.cos(a)
        x=np.sign(sa)*abs(sa)**.86*w;dz=(cz-c) if ca>0 else (b-cz);z=cz-np.sign(ca)*abs(ca)**.92*dz
        k=np.interp(min(a,2*np.pi-a),[0,.192,.42],[1,.5,0]);z=z*(1-k)+(Af(y) if y<296 else c)*k
        q=P(x,y,z)
        if g:
            o=np.array([x/w*1.0,np.clip((225-y)/42,-.1,1.4),(cz-z)/40.]);q=q+norm(o)*g*SC
        return q
    HG=[[hs(a,y) for a in ang] for y in ys];HC=[P(0,y,(ck(y)+bkf(y))/2) for y in ys]
    # keep the seam at the back of the head
    HG=[g[8:16]+g[0:9] for g in HG]
    HG=[g[:-1]+[g[0]] for g in HG]
    hd=lambda p:{'head':1};m.tube('base','head',HG,HC,Rc['head'],hd,'skin',1)
    ec=np.array([P(W(236)-10 if 0 else np.interp(248,wy,wh)-1.5,248,445)])[0]
    m.loft('ears','ear',[(ec,Z,Y,6*SC,11*SC,11*SC,2),(ec+[5*SC,1*SC,-2*SC],Z,Y,8.5*SC,14*SC,13*SC,2),(ec+[8.5*SC,1*SC,-3.5*SC],Z,Y,6*SC,11*SC,10*SC,2)],7,Rc['ear'],hd,'skin',1,True)
    # ---- arms
    aw=lambda p:(lambda x:{'chest':1-ss(54,96,x)+1e-6,'armL':ss(54,96,x)*(1-ss(178,216,x)),'foreL':ss(178,216,x)*(1-ss(290,314,x)),'handL':ss(178,216,x)*ss(290,314,x)+1e-6})(p[0]/SC)
    c0,r0=armc(112);c1,r1=armc(136);r1=min(r1,30);sl=[(46,346,20),(56,347,28),(68,347,min(32,r0+3)),(80,348,min(33,r0+3)),(94,349,min(32,r0+1)),(118,c0+1,r0-1),(146,c1,r1),(145,c1,r1-5)]
    ring=lambda o,y,r,g=0:(P(o,y,446),Z,Y,(r+g)*.96*SC,(r+g)*SC,(r+g)*SC,2)
    m.loft('ssleeve','sleeve',[ring(*q) for q in sl],10,Rc['sleeve'],aw,'shirt',0,True)
    ar=[]
    for o in(134,152,174,190,204,222,246,270,292,306):
        c,r=armc(max(o,160)) ;ar.append((o,c,r*(.97 if o>150 else .9)))
    rs=nd.gaussian_filter1d([q[2] for q in ar],.7,mode='nearest');cs=nd.gaussian_filter1d([q[1] for q in ar],.7,mode='nearest');ar=[(a[0],c,r) for a,c,r in zip(ar,cs,rs)]
    m.loft('base','arm',[ring(*q) for q in ar],10,Rc['arm'],aw,'skin',0,True)
    ls=[(140,ar[0][1],ar[0][2],4)]+[(o,c,r,4.5) for o,c,r in ar[1:8]]+[(298,ar[8][1],ar[8][2],5.5),(297,ar[8][1],ar[8][2],1)]
    for g,sl_,ex in(('sleeves','shirt',0),('jsleeves','jacket',4)):
        q=[ring(o,c,r,e+ex) for o,c,r,e in ls]
        if ex:q=[ring(o,y,r,4) for o,y,r in sl[:6]]+q
        m.loft(g,g,q,10,Rc['cloth'],aw,sl_,2,True)
    wy_=ar[-1][1];hw=lambda p:{'handL':1};k=.92 if fem else 1.
    m.loft('base','palm',[(P(x,y,446),Z,Y,rz*SC*k,ry*SC*k,ry*SC*k,2.4) for x,y,ry,rz in((296,wy_,8,9),(309,wy_,10,13),(322,wy_,10.5,18),(342,wy_,10,22),(360,wy_+1,8,21))],8,Rc['palm'],hw,'skin',0,True)
    for zo,l,cu in((16,36,.30),(5.6,43,.36),(-5,40,.44),(-15.5,32,.54)):
        x0=354*SC;yb=(1010-wy_-2)*SC;L_=l*SC
        def bend(p,cu=cu,L_=L_,x0=x0,yb=yb):
            t=max(0,(p[0]-x0)/L_);an=cu*(.35+1.35*min(t,1));k_=np.linspace(0,min(t,1),9);k_=(k_[1:]+k_[:-1])/2;q=cu*(.35+2.1*k_);h=p[1]-yb
            if t<=0:return p
            return np.array([x0+np.cos(q).mean()*t*L_+h*np.sin(an),yb-np.sin(q).mean()*t*L_+h*np.cos(an),p[2]*1.])
        m.loft('base','finger',[(P(x,y,446-zo*k),Z,Y,r*SC*.86*k,r*SC*k,r*SC*k,2) for x,y,r in((354,wy_+1,6.2),(354+l*.42,wy_+2,6),(354+l*.72,wy_+2,5.4),(354+l,wy_+2,3.4))],5,Rc['finger'],hw,'skin',0,True,post=bend)
    td=norm([.80,-.42,.46]);tu=norm(np.cross(Y,td));tv=np.cross(td,tu);t0=P(320,wy_+3,433);td2=norm([.93,-.40,.10])
    m.loft('base','finger',[(t0+(td*min(l,17)+td2*max(0,l-17))*SC*k,tu,tv,r*SC*k,r*SC*k,r*SC*k,2) for l,r in((0,8),(17,7),(35,4.2))],5,Rc['finger'],hw,'skin',0,True)
    # ---- shorts, legs, trousers
    def lw(p):
        y=1010-p[1]/SC;a=1-ss(578,612,y);t=ss(748,794,y);r=1-a;return {'hips':a+1e-6,'thighL':r*(1-t),'shinL':r*t}
    hw0=lambda y:float(np.interp(y,[590,640,690,745],nd.gaussian_filter1d([W(590,8),W(640,10),W(690,10),W(738,6)],.6)))
    az=lambda y:float(np.interp(y,[584,640,690,745],[aa[-1]+3,min(sm(A,640,8),394),min(sm(A,690,8),398),min(sm(A,740,6),402)]));bz=lambda y:float(np.interp(y,[584,610,640,690,745],[bb[-1]-3,sm(B,608,5),sm(B,640,6),sm(B,690,6),sm(B,738,6)]))
    sh=[]
    for y in(572,600,630,660,692,722,747):
        o=min(hw0(y),ww[-1]-2) if y<590 else min(hw0(y),ww[-1]+3) if y<620 else hw0(y);i=float(np.interp(y,[572,630,660,747],[-6,-2,4,14]));sh.append((y,(o-i)/2,az(y),bz(y),2.3,(o+i)/2))
    lo=sh[-1]
    m.loft('shorts','shorts',[hr(*q) for q in sh]+[hr(745,lo[1]-6,lo[2]+7,lo[3]-7,2.2,lo[5])],12,Rc['shorts'],lw,'pants',0,True)
    pel=lambda p:{'hips':1};m.loft('pelvis','pel',[hr(560,ww[-1]-8,aa[-1]+8,bb[-1]-8),hr(610,ww[-1]-10,aa[-1]+8,bb[-1]-4),hr(640,30,400,480),hr(652,10,425,460)],12,Rc['cloth'],pel,'pants',2)
    # bare leg: inner edge from the skin mask
    q=nd.binary_opening(np.abs(f-bgc).max(2)>16,iterations=1)
    def inner(y):
        v=[]
        for yy in range(int(y)-4,int(y)+5):
            r=np.where(q[yy,300:425])[0]
            if len(r):v.append(CX-(300+r[-1]))
        return float(np.median(v))
    lg=[]
    for y in(725,760,782,806,835,865,895,925,948):
        yy=max(y,758);o=W(yy);i=max(inner(yy),12);lg.append((y,(o-i)/2,sm(A,yy,4),sm(B,yy,4),2.1,(o+i)/2))
    ak=lg[-1];fo=ak[5]
    def lw2(p):
        w=lw(p);y=1010-p[1]/SC;t=ss(944,972,y);s_=w.get('shinL',0);w['shinL']=s_*(1-t);w['footL']=s_*t+1e-6;return w
    m.loft('base','leg',[hr(*r) for r in lg]+[hr(968,16,448,486,2.1,fo),hr(978,17,446,487,2.1,fo)],10,Rc['leg'],lw2,'skin',0,True)
    tr=[q for q in sh if q[0]<740]
    for y,h,a,b,e,o in lg[1:]+[(972,24,436,492,2.2,fo)]:
        t=(y-747)/225;tr.append((y,max(h+3.5,lo[1]+(27-lo[1])*t),min(a-3.5,lo[2]+3+(430-lo[2])*t),max(b+3.5,lo[3]-3+(499-lo[3])*t),2.2,o))
    tr.append((970,20,440,488,2.1,fo))
    m.loft('trousers','trousers',[hr(*r) for r in tr],10,Rc['cloth'],lw2,'pants',2,True)
    # ---- feet and shoes: rings run heel to toe
    fw=lambda p:{'footL':1}
    def feet(g,name,rect,slot,tm,e,rows):
        R=[]
        for sx,o,hwid,yt,yb in rows:R.append((P(fo+o,(yt+yb)/2,sx),X,Y,(hwid+e)*SC,((yb-yt)/2+e*.7)*SC,((yb-yt)/2+e*.35)*SC,2.7))
        m.loft(g,name,R,10,rect,fw,slot,tm,True)
    fs_=.94 if fem else 1.;rows=[(489,0,9,984,1006),(481,0,16,966,1009),(464,1,18,958,1010),(446,3,19,960,1010),(428,5,22,975,1009),(408,8,25.5,986,1009),(392,9,25,993,1009),(376,8,19,998,1009),(369,7,11,1002,1008)]
    rows=[(464+(a-464)*fs_,b,c*fs_,d_,e) for a,b,c,d_,e in rows]
    feet('feet','foot',Rc['foot'],'skin',0,0,rows);feet('shoes','shoes',Rc['leather'],'shoes',2,3.5,rows)
    m.loft('shoes','shoeleg',[hr(938,18,444,486,2.1,fo),hr(955,19,443,488,2.1,fo),hr(975,20,440,490,2.1,fo)],10,Rc['leather'],lw2,'shoes',2,True)
    # ---- open jacket and long coat
    def cw(p):
        w=tb(p);y=1010-p[1]/SC;k_=.95*ss(560,690,y);l=ss(-40,40,p[0]/SC)
        if k_>0:w={a:v*(1-k_) for a,v in w.items()};w['thighL']=k_*l+1e-6;w['thighR']=k_*(1-l)+1e-6
        return w
    arc=(np.pi/2+.42,np.pi/2+2*np.pi-.42);ej=6
    jt=[hr(308,40,414,482,2.3,0,ej-2)]+[hr(*T[i][:4],2.3,0,ej) for i in range(1,12)]
    jk=jt+[hr(598,ww[-1]+4,aa[-1]-3,max(bb[-1]+5,bz(598)+4),2.3,0,ej)]
    ct=jt+[hr(620,ww[-1]+5,aa[-1]-2,max(bb[-1]+7,bz(620)+6),2.3,0,ej+3),hr(650,max(ww[-1]+8,W(650,8)+3),aa[-1]-4,max(bb[-1]+11,bz(640)+12),2.3,0,ej+4),hr(690,max(ww[-1]+12,W(690,8)+4),aa[-1]-6,max(bb[-1]+14,bz(690)+14),2.3,0,ej+5),hr(745,max(ww[-1]+17,W(738,8)+6),aa[-1]-9,bb[-1]+17,2.3,0,ej+6),hr(805,ww[-1]+23,aa[-1]-11,bb[-1]+20,2.3,0,ej+7)]
    for g,r_ in(('jacket',jk),('coat',ct)):m.loft(g,g,r_,18,Rc['cloth'],cw,'jacket',2,arc=arc)
    # ---- hair: shells grown off the head surface. e(a) is the lower edge, a in degrees from the face
    aa_=np.linspace(0,360,19);b_=lambda a:abs(((a+180)%360)-180)
    def shell(g,edge,th,nv=6,slot='hair',rect='hair',flare=0,wf=hd,clamp=268):
        G=[];C=[]
        for v in np.linspace(0,1,nv):
            r=[]
            for ka,a in enumerate(aa_):
                e=edge(b_(a))+(5.5 if ka%2 and slot=='hair' else 0);y=186+(e-186)*v**1.25 if v>0 else 186;ya_=min(y,clamp);q=hs(np.radians(a),max(ya_,187.),th*(1 if v<.99 else .45)+flare*max(0,v-.4))
                if v==0:q=hs(np.radians(a),187.,0)*[.2,1,0]+[0,th*SC*1.25,P(0,0,436)[2]]
                if y>clamp:q=q-[0,(y-clamp)*SC,0]
                r.append(q)
            r[-1]=r[0];G.append(r);C.append(P(0,min(220,186+(230-186)*v),436))
        m.tube(g,g,G,C,Rc[rect],wf,slot,2,cap=(0,0))
    I=np.interp
    exec(HAIRCODE,{**globals(),**locals()})
    # beard
    G=[];C=[];ab=np.linspace(-86,86,11)
    for v,(yt,g_) in enumerate(((0,.3),(.33,2.2),(.7,3.2),(1.,3.6),(1.2,2))):
        r=[]
        for a in ab:
            t0_=I(abs(a),[0,16,30,60,86],[277,277,266,262,248]);y=t0_+(299-t0_)*min(yt,1);q=hs(np.radians(a%360),min(y,297),g_)-[0,max(0,yt-1)*30*SC,0];r.append(q)
        G.append(r);C.append(P(0,285,436))
    m.tube('beard','beard',G,C,Rc['hair'],hd,'hair',2,cap=(0,0))
    # ---- hats
    hr2=max(W(222),36);cz=436
    rg=lambda y,rx,rz,o=0:(P(0,y,cz+o),X,Z,rx*SC,rz*SC,rz*SC,2)
    m.loft('hat_straw','straw',[rg(158,2,2),rg(184,40,42),rg(212,82,86),rg(222,104,108),rg(221,100,104),rg(196,44,48)],16,Rc['straw'],hd,'hat',2,cap=(1,0))
    shell('hat_beanie',lambda a:I(a,[0,60,90,180],[218,224,234,244]),11,5,'hat','knit')
    m.loft('hat_flat','flat',[rg(183,10,12),rg(186,36,42,-2),rg(194,53,61,-4),rg(206,52,60,-3),rg(212,hr2+9,51),rg(222,hr2+9,51)],14,Rc['cloth'],hd,'hat',2,cap=(1,0))
    m.loft('hat_flat','bill',[(P(0,214,398),X,Y,34*SC,4*SC,3*SC,2.5),(P(0,218,382),X,Y,33*SC,3*SC,3*SC,2.5),(P(0,223,368),X,Y,20*SC,2*SC,2*SC,2.2)],8,Rc['cloth'],hd,'hat',2)
    exec(WEARCODE,{**globals(),**locals()})
    m.J=J;m.src=(f,sd,bk);m.hsw=lambda y:np.interp(y,wy,wh);m.fo=fo
    return m
HAIRCODE=open('/home/claude/city/people_hair.py').read();WEARCODE=open('/home/claude/city/people_wear.py').read()
Ms=[build(i) for i in range(8)]
n0=len(Ms[0].V);assert all(len(m.V)==n0 for m in Ms);print('verts',n0,{g:len(f) for g,f in Ms[0].G.items()})

# ================= textures
SW_,SH_=2048,1024
sheet=np.full((SH_,SW_,3),180,np.float32)
def fill(im,ok):i=nd.distance_transform_edt(~ok,return_indices=True)[1];return im[i[0],i[1]]
def samp(im,x,y):return cv2.remap(im,np.clip(x,0,863).astype(np.float32),np.clip(y,0,1151).astype(np.float32),cv2.INTER_LINEAR)
cool=np.array([.92,.96,1.05])
def bakeone(si):
    m=Ms[si];f,sd,bk=m.src;ox0,oy0=(si%4)*BW,(si//4)*BH
    pt=lambda a:cv2.edgePreservingFilter(np.clip(a,0,255).astype(np.uint8),flags=1,sigma_s=6,sigma_r=.16).astype(np.float32)  # a little painterly, to sit with the city art
    f,sd,bk=pt(f),pt(sd),pt(bk)
    def fgm(a):
        bg=np.median(a[60:160],0);q=np.abs(a-bg).max(2)>14;q=nd.binary_fill_holes(nd.binary_opening(q,iterations=1));return nd.binary_erosion(q,iterations=3)
    skin=lambda a:(a[...,0]-a[...,2])>26
    yy=np.mgrid[0:1152,0:864][0]
    FS=fill(f,fgm(f)&skin(f));BS=fill(bk,fgm(bk)&skin(bk));SS=fill(sd,fgm(sd)&skin(sd)&(yy<305))
    lum=lambda a:a.mean(2);FT=fill(f,~skin(f)&(lum(f)>150)&(yy<585));BT=fill(bk,~skin(bk)&(lum(bk)>150)&(yy<585))
    sat=lambda a:a.max(2)-a.min(2);FP=fill(f,~skin(f)&(lum(f)<175)&(yy>588)&(yy<742)&(sat(f)<14));BP=fill(bk,~skin(bk)&(lum(bk)<175)&(yy>588)&(yy<742)&(sat(bk)<14))
    def grid(name):
        G,N,t,(x,y,w,h)=m.grid[name];r=np.interp(np.linspace(0,1,h),t,np.arange(len(t)));c=np.linspace(0,G.shape[1]-1,w);R,Cc=np.meshgrid(r,c,indexing='ij')
        F=lambda a:np.stack([nd.map_coordinates(a[...,k],[R,Cc],order=1) for k in range(3)],-1);n=F(N);n/=np.linalg.norm(n,axis=-1,keepdims=True)+1e-9;p=F(G)
        return p[...,0]/SC,1010-p[...,1]/SC,CZ-p[...,2]/SC,n
    def put(name,c):x,y,w,h=m.grid[name][3];sheet[oy0+y:oy0+y+h,ox0+x:ox0+x+w]=c
    sh=lambda n,lo:(lo+(1-lo)*ss(-1,.4,n[...,1]))[...,None]
    def fb(name,Fi,Bi,lo=.82,post=None,keep=None):
        o,y,s_,n=grid(name)
        if name=='neck':y=np.maximum(y,301)
        a=ss(-.2,.2,n[...,2])[...,None]
        if keep:o=keep(o,y)
        c=samp(Fi,CX+o,y)*a+samp(Bi,CX+o,y)*(1-a);c=c*sh(n,lo)
        put(name,post(c,o,y,s_,n) if post else c)
    # head: face from the front view, ears and jaw from the side view, back of the skull from the back view
    o,y,s_,n=grid('head');wf=np.clip(n[...,2],0,1)**2;ax=np.abs(o)
    face=ss(222,230,y)*(1-ss(276,286,y))*(1-ss(22,30,ax))*(s_<430);wf=np.maximum(wf*(s_<436),face*40);ws=np.abs(n[...,0])**2+.02;wb=np.clip(-n[...,2],0,1)**2
    t=(wf+ws+wb)[...,None];c=(samp(FS,CX+o,y)*wf[...,None]+samp(SS,s_,y)*ws[...,None]+samp(BS,CX+o,y)*wb[...,None])/t
    # sharpen the features so they survive at this size
    bl=cv2.GaussianBlur(c.astype(np.float32),(0,0),3);c=np.clip(c+(c-bl)*.75*face[...,None],0,255);put('head',c*sh(n,.8))
    o,y,s_,n=grid('ear');put('ear',samp(sd,s_,y)*.97)
    fb('neck',FS,BS,.7,keep=lambda o,y:np.clip(o,-26,26),post=lambda c,o,y,s_,n:c*(1-.25*np.exp(-((y-294)/10)**2))[...,None])
    fb('arm',FS,BS,.8,keep=lambda o,y:np.maximum(o,156));fb('palm',FS,BS,.8);fb('finger',FS,BS,.8);fb('leg',FS,BS,.9,keep=None);fb('foot',FS,BS,.82)
    x,y_,w,h=Rc['leg'];
    # clothes become light neutral so they can be tinted
    def neut(c,o,y,s_,n):
        l=c.mean(-1);l=l/np.median(l)*205;h,w=l.shape;l=l*(1+nd.gaussian_filter(rng.normal(size=(h,w)),.8)*.015);return np.repeat(l[...,None],3,2)
    def torso(c,o,y,s_,n):
        c=neut(c,o,y,s_,n);h,w=y.shape;xs=np.arange(w)/w*2*np.pi;fo=(np.sin(xs*7+y/16)*.5+np.sin(xs*12-y/11)*.4)*ss(470,570,y);c=c*(1+.13*fo)[...,None]
        return c*(1-.22*np.exp(-((y-575)/1.6)**2)-.25*np.exp(-((y-311)/2.2)**2)-.12*np.exp(-((np.abs(o)-70)/6)**2)*(y<400))[...,None]
    fb('torso',FT,BT,.72,torso);fb('sleeve',FT,BT,.78,lambda c,o,y,s_,n:neut(c,o,y,s_,n)*(1-.25*np.exp(-((o-140)/1.6)**2))[...,None],keep=lambda o,y:np.clip(o,40,140))
    def sho(c,o,y,s_,n):
        c=neut(c,o,y,s_,n);return c*(1-.3*np.exp(-((y-738)/1.6)**2)-.18*np.exp(-((y-600)/14)**2)-.15*np.exp(-(np.abs(np.arange(y.shape[1])-y.shape[1]*.5)/1.2)**2)*(y>600))[...,None]
    fb('shorts',FP,BP,.8,sho,keep=lambda o,y:np.maximum(o,26))
for i in range(8):bakeone(i)
def G_(name,c):x,y,w,h=Rc[name];sheet[y:y+h,x:x+w]=np.repeat(c[...,None],3,2) if c.ndim==2 else c
N_=lambda h,w,s,seed=None:(lambda a:a/a.std())(nd.gaussian_filter(rng.normal(size=(h,w)),s,mode='wrap'))
v=np.linspace(0,1,256)[:,None];G_('hair',np.clip(168+34*N_(256,128,(14,1.1))+18*N_(256,128,(30,3))+38*np.exp(-((v-.3)/.09)**2)-45*v**3,40,250))
v=np.linspace(0,1,256)[:,None];cl=200+3*N_(256,256,.8)+13*N_(256,256,(22,7))+8*np.sin(np.arange(256)/256*2*np.pi*9+3*N_(256,256,(40,20)));cl=cl*(1-.3*np.exp(-((v-.965)/.006)**2)-.22*np.exp(-((v-.03)/.012)**2));G_('cloth',np.clip(cl,60,250))
v=np.linspace(0,1,128)[:,None];G_('leather',np.clip((188+7*N_(128,128,.8)+15*N_(128,128,8)),60,250))
xx=np.arange(128)[None];G_('straw',np.clip(196+26*np.sin(xx*np.pi/4+np.sin(np.arange(128)[:,None]/3)*.5)*np.sign(np.sin(np.arange(128)[:,None]*np.pi/8))+10*N_(128,128,1.2),70,250))
G_('knit',np.clip(185+28*np.sin(xx*np.pi/4)+16*np.sin(np.arange(128)[:,None]*np.pi/3+np.abs(np.sin(xx*np.pi/8))*2)+6*N_(128,128,1),60,250))
Image.fromarray(np.clip(sheet,0,255).astype(np.uint8)).save('people_full.png');Image.fromarray(np.clip(sheet,0,255).astype(np.uint8)).save('../game/people.webp',quality=90,method=6)
r=lambda a,d:np.round(np.asarray(a,float),d).ravel().tolist()
m=Ms[0]
json.dump(dict(size=[SW_,SH_],tile=[BW,BH],uv=r(m.UV,1),skinIndex=np.array(m.SI).ravel().tolist(),skinWeight=r(m.SW,3),slot=m.SL,tm=m.TM,groups={g:np.array(f).ravel().tolist() for g,f in m.G.items()},bones=[dict(name=n,parent=q) for n,q in zip(BN,PAR)],
 builds=[dict(p=np.round(np.array(k.V)*1e4).astype(int).ravel().tolist(),n=np.round(np.array(k.N)*100).astype(int).ravel().tolist(),j=r([k.J[n] for n in BN],4)) for k in Ms]),open('../game/people.json','w'),separators=(',',':'))
