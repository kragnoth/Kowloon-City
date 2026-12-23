import sys;sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from names import fs
import numpy as np
from PIL import Image
from scipy import ndimage as nd
# (front, side, back) sheets for each build: men lean->stocky, then women lean->sturdy
SETS=[(30,11,26),(28,10,25),(18,9,23),(17,8,22),(3,5,19),(2,6,20),(1,12,27),(14,7,21)]
def img(i): return np.asarray(Image.open(fs[i]).convert('RGB')).astype(np.float32)
def edges(a,x0,x1,th=11):
    """outermost silhouette edges per row inside [x0,x1], robust to the grey shorts"""
    bg=np.median(np.concatenate([a[:,4:20],a[:,-20:-4]],1),1); bg=nd.gaussian_filter1d(bg,25,axis=0)[:,None]
    d=nd.gaussian_filter(np.abs(a-bg).max(2),.8); q=d>th; q=nd.binary_opening(q,np.ones((2,3)))
    L=np.full(len(a),np.nan);R=L.copy()
    for y in range(180,1015):
        w=np.where(q[y,x0:x1])[0]
        if len(w): L[y]=x0+w[0];R[y]=x0+w[-1]+1
    return nd.median_filter(L,9),nd.median_filter(R,9)
# ================= heads: one sculpted topology, every face moves its own vertices. Units are sheet px: x sideways, y down, s towards the back
import cv2,numba as nb
def ss(a,b,x): t=np.clip((np.asarray(x,float)-a)/(b-a),0,1); return t*t*(3-2*t)
def skull(sex,_c={}):
    """width, front and back of the skull per row, from the average build of each sex, without the nose"""
    if sex in _c:return _c[sex]
    f,sd,_=[img(i) for i in SETS[1+4*sex]];L,_=edges(f,250,614);A,_=edges(sd,350,560);_,B=edges(sd,380,560)
    sm=lambda v,y,k=4:float(np.nanmedian(v[int(y)-k:int(y)+k+1]));W=lambda y,k=4:432-sm(L,y,k)
    wy=[186,190,197,208,222,236,250,262,272,281,289,296,301];wh=[4,W(191),W(198),W(208),W(222),W(230)+.5,(W(230)+W(268))/2,W(267),W(272),W(280),W(286)-3,18,7]
    Af=lambda y:sm(A,y,1);fy=[186,190,195,202,211,220,230,240,250,262,270,280,288,295,301];n=Af(226);fv=[436,Af(190),Af(195),Af(202),Af(211),Af(220),n,n+1,n+.4,n-.4,n-1,n+.6,n+1.4,n+8,n+27]
    by=[186,190,198,206,216,226,238,250,262,272,282,290,297,301];bv=[440,sm(B,190,1),sm(B,198,1),sm(B,206,2),sm(B,216,2),sm(B,226,2),sm(B,238,2),sm(B,250,2),470,462,450,438,426,418]
    yy=np.arange(184,304,.5);gs=lambda a,b,k:(lambda t:lambda y:np.interp(y,yy,t))((lambda r:np.where(yy<206,r,nd.gaussian_filter1d(r,k,mode='nearest')))(np.interp(yy,a,b)))
    _c[sex]=(gs(wy,wh,9),gs(fy,fv,5),gs(by,bv,5),0);return _c[sex]
NR=20;EYE=(3,7);LIPC=4     # rows and columns of the front patch; columns run -8..8
BR=[0,1,2,4,8,11,15,18,19];BA=[79,100,125,152,180]
def topo():
    V=[];T_=[];rc=[];uv=[];kd=[];cid={}
    def v(r,c,u,w,k=0):V.append(1);rc.append((r,c));uv.append((u,w));kd.append(k);return len(V)-1
    Y0=[188,195,208,229.5,237,242.4,243.4,243.4,247.5,252.5,257.6,262.2,266.4,270.2,270.2,274.6,279.4,287,294.5,300]
    vy=lambda y:float(np.interp(y,[186,212,226,290,301],[2.5,24,52,196,207]))
    X0=[[0,3,6,9.3,13,16.7,20.5,24.4,29.5]]*20
    for r in range(NR):
        for c in range(-8,9):cid[r,c]=v(r,c,128+np.sign(c)*X0[r][abs(c)]*2.5,vy(Y0[r]))
    quad=lambda a,b,c,d:T_.extend([[a,b,c],[b,d,c]])
    for r in range(NR-1):
        if r in(6,13):continue
        for c in range(-8,8):
            if r==5 and not(EYE[0]<=min(abs(c),abs(c+1)) and max(abs(c),abs(c+1))<=EYE[1]):continue
            a,b,d,e=cid[r,c],cid[r+1,c],cid[r,c+1],cid[r+1,c+1]
            # flip the diagonal so the two halves mirror each other
            if c<0:T_.extend([[a,b,d],[b,e,d]])
            else:T_.extend([[a,b,e],[a,e,d]])
    for sg in(-1,1):
        for r in BR:
            for k in range(5):cid[r,sg*(9+k)]=v(r,sg*(9+k),128+sg*(73.7+(127.3-73.7)*[.24,.46,.66,.84,1][k]),vy(Y0[r]))
        for i in range(len(BR)-1):
            a,b=BR[i],BR[i+1];x,y=cid[a,sg*9],cid[b,sg*9];col=[cid[r,sg*8] for r in range(a,b+1) if r not in(5,6,13)];h=len(col)//2;q=[]
            for j in range(len(col)-1):q.append([col[j],col[j+1],x if j<h else y])
            q.append([col[h],y,x])
            for k in range(9,13):
                p,s_,t,u=cid[a,sg*k],cid[b,sg*k],cid[a,sg*(k+1)],cid[b,sg*(k+1)];q+=[[p,s_,t],[s_,u,t]]
            T_.extend(q if sg>0 else [[a_,c_,b_] for a_,b_,c_ in q])
    top=v(-1,0,128,0);ring=[cid[0,c] for c in range(-13,14)]
    for a,b in zip(ring[:-1],ring[1:]):T_.append([top,a,b])
    # eyeballs: 5x3 patches with their own texture; mouth: a pocket behind the lips
    eye={}
    for sg in(-1,1):
        for j in range(3):
            for i in range(5):eye[sg,j,i]=v(30+j,sg*i,32+(i-2)*14*sg,232+(j-1)*18,1)
        for j in range(2):
            for i in range(4):
                a,b,d,e=eye[sg,j,i],eye[sg,j+1,i],eye[sg,j,i+1],eye[sg,j+1,i+1];q=[[a,b,d],[b,e,d]];T_.extend(q if sg>0 else [[x,z,y] for x,y,z in q])
    mo={}
    for j in range(3):
        for c in range(-4,5):mo[j,c]=v(40+j,c,112+c*11,210+[2,22,42][j],2)
    for j in range(2):
        for c in range(-4,4):quad(mo[j,c],mo[j+1,c],mo[j,c+1],mo[j+1,c+1])
    nskin=len(V);E_=[]
    # ear: root, back of the rim, rim edge, inside of the rim, bowl
    ear={}
    for sg in(-1,1):
        for j in range(4):
            for k in range(9):
                a=np.radians(-100+k*45);R=[23,21,17,10][j];ear[sg,j,k]=v(50+j,sg*(k+1),186+np.cos(a)*R*.72*1,232+np.sin(a)*R)
        ear[sg,4,0]=v(54,sg,186,232)
        for j in range(3):
            for k in range(8):
                a,b,d,e=ear[sg,j,k],ear[sg,j+1,k],ear[sg,j,k+1],ear[sg,j+1,k+1];q=[[a,d,b],[b,d,e]];E_.extend(q if sg>0 else [[x,z,y] for x,y,z in q])
        for k in range(8):q=[ear[sg,3,k],ear[sg,3,k+1],ear[sg,4,0]];E_.append(q if sg>0 else [q[0],q[2],q[1]])
    return dict(n=len(V),rc=np.array(rc),uv=np.array(uv,float),k=np.array(kd),tri=np.array(T_),ear=np.array(E_),id=cid,eye=eye,mo=mo,eid=ear,top=top,nskin=nskin)
TP=topo()
XS=np.array([[0,3,6,9,12.5,16,20,24,28]]*3+[[0,3.4,6.8,10.2,14,18,22,25.6,29.6],[0,2.8,5.4,8.8,12.6,16.4,20.2,24,29.6],[0]*9,[0]*9,[0]*9,[0,3,6,9.4,13,16.8,20.7,24.8,30.2],
 [0,3.1,6.2,9.8,13.6,17.4,21.4,25.6,30.6],[0,3.6,7.3,9.4,13.6,17.6,21.6,25.8,30.6],[0,2.9,7.0,9.2,13.2,17.4,21.4,25.6,30.2],[0,2.1,5.2,8.6,12.6,16.8,21,25,29.6],[0,2.6,5.6,8.7,11.8,16.2,20.4,24.6,29.2],[0,2.6,5.6,8.7,11.8,16.2,20.4,24.6,29.2],
 [0,2.8,5.8,8.8,12.2,16,20,24,28.4],[0,3,6,9,12.4,15.8,19.5,23.3,27.4],[0,3.3,6.5,9.6,12.8,15.8,18.9,22,25.2],[0,3.0,5.9,8.6,11.2,13.8,16.4,19,21.6],[0,2,4,6,8,9.6,11,12.4,13.6]],float)
# relief in px towards the viewer over the plain skull
FS=np.array([[0]*9]*3+[[.6,1.0,1.6,2.2,2.5,2.4,2.1,1.5,.1],[1.0,-.2,-2.0,-3.4,-3.2,-2.7,-2.5,-1.9,-.2],[0]*9,[0]*9,[0]*9,[4.4,2.5,-1.0,-2.0,-1.6,-1.2,-1.0,-.3,.5],
 [7.0,4.9,1.1,-.7,-.2,.8,1.8,2.4,1.5],[9.8,8.3,4.7,-.4,.0,.6,1.1,1.2,.5],[7.4,6.0,4.3,-.5,.1,.4,.5,.2,.0],[3.2,3.4,2.6,1.1,.3,.1,0,0,0],[4.5,4.2,2.9,1.2,-.75,.0,.3,.3,.2],[4.1,3.8,2.6,1.0,-.75,.0,.3,.3,.2],
 [3.7,3.5,2.5,.9,-.3,-.1,0,0,0],[-.9,-.8,-.6,-.4,-.3,-.1,0,0,0],[2.8,2.6,2.0,1.2,.4,0,0,0,0],[1.4,1.2,.8,.4,0,0,0,0,0],[0]*9],float)
def SK(P):return dict(w=0,h=0,d=0)|{k:P[k] for k in('w','h','d') if k in P}
def warp(q,P):
    """whole-head proportions, shared with hair, hats and the game code"""
    w,h,d=[P.get(k,0) for k in('w','h','d')];q=np.array(q,float);m=1-ss(286,335,q[...,1]);q[...,0]*=1+w*m;y=q[...,1];q[...,1]=np.where(y<238,238+(y-238)*(1+h),y);q[...,2]=440+(q[...,2]-440)*(1+d*m);return q
def soften(P):
    """women share the topology and start from a finer neutral face"""
    if not P['sex'] or 'soft' in P:return P
    k=1-.55*max(0,P.get('age',0)-.5)*2;Q={**P,'soft':1}
    for a,v in dict(by=-.9,nw=-.10,nl=-.7,nt=-.3,my=-.7,cl=-1.3,cw=-.10,jw=-.045,cf=.35,mu=.16,ml=.16,eo=.10,ew=.05,ba=.25,mw=-.03).items():Q[a]=Q.get(a,0)+v*k
    return Q
def face(P):
    """positions of every head vertex for one set of traits, plus the closed-lid and open-jaw offsets"""
    P=soften(P);g=lambda k,d=0.:P.get(k,d);sex=P['sex'];W,Cf,B,_=skull(sex);X_=XS.copy();F=FS.copy();n=TP['n'];q=np.zeros((n,3));mo=np.zeros((n,3));C=TP['id'];rng=np.random.default_rng(P.get('seed',1)*7+3);age=g('age')
    ex,ey=16.2+g('ex'),242+g('ey');ew,eo=7.4*(1+g('ew')),2.75*(1+g('eo'))*(1.08 if sex else 1);tl=.9+g('et')
    tip,bas=257.6+g('nl'),262.2+g('nl');my=270.4+g('my')+.35*g('nl');ch=g('cl')
    Y=np.repeat(np.array([188,195,208,229.5+g('by'),ey-4.9-g('lid'),0,0,0,ey+5.4,ey+10.4,tip,bas,my-3.6*(1+g('mu')),my,my,my+4.3*(1+g('ml')),my+8.8+ch*.3,287+ch,294.6+ch*1.1,300+ch*.6])[:,None],9,1).astype(float)
    # lids: edge rows follow the eye outline; elsewhere the rows meet
    ec=np.array([-1,-.44,.08,.58,1.]);t=np.array([0,.80,1.,.86,0]);
    X_[4,3:8]=ex+ec*ew*1.05;
    for r in(5,6,7):X_[r]=np.r_[0,2.6,5.2-.0*ex,ex+ec*ew,30.];X_[r,2]=(X_[r,3]+2.6)/2
    tilt=np.r_[1.0*tl,0,0,0,-1.2*tl];tilt[1:4]=np.interp(ec[1:4],[-1,1],[1.0*tl,-1.2*tl])
    ye=np.r_[ey+.8,ey+.8,ey+.8,ey+tilt,ey]
    up=np.r_[0,0,0,t*eo*(1+g('up')),0];dn=np.r_[0,0,0,np.array([0,.62,.78,.66,0])*eo,0]
    Y[6]=ye-up;Y[7]=ye+dn;Y[5]=Y[6]-np.r_[0,0,0,0,.9,1.15,1.2,0,0]*(1.12 if sex else .95)
    Y[4,3:8]=np.minimum(Y[4,3:8]+tilt*.8+np.array([1.6,.4,0,.3,1.4]),Y[5,3:8]-.5);Y[4,:3]+=[.5,.5,.8]
    Y[3]+=np.array([1.2,1.,.4,0,-.5,-.8,-.5,.6,2.])*(1+g('ba'));Y[8,3:8]+=tilt*.4+[-.6,.2,.4,.2,-.4];Y[8,:3]-=[1.5,1.2,.4]
    Y[9,4:]+=[.2,.4,.4,.2,-.4];Y[10,1:3]+=[.3,.7];Y[10,0]-=g('nu')*1.3;Y[11,0]+=.4-g('nu')*.4;Y[11,1]+=.1;Y[11,2]-=.2;Y[11,3:]-=.4
    Y[12]+=np.array([.75,.0,.25,1.1,2.2,2.0,1.5,1,.5]);Y[13]+=np.array([.1,-.15,0,.1,.3-g('mc'),.3,0,0,0]);Y[14]=Y[13];Y[15]+=np.array([.1,0,-.3,-.9,-2.0,-1.4,-1,-.6,0])
    Y[17]-=np.array([0,0,.1,.3,.7,1.3,2.,3.,4.]);Y[18]-=np.array([0,0,.2,.6,1.3,2.5,4.,5.6,7.4]);Y[19]-=np.array([0]*5+[.5,1,1.5,2])
    # widths
    X_[10,1:3]*=1+g('nw')*np.array([.7,1.]);X_[11,1:3]*=1+g('nw');X_[9,1:3]*=1+g('nw')*.6+g('bw');X_[8,1:3]*=1+g('bw');X_[10:12,3]=np.maximum(X_[10:12,3],X_[10:12,2]+1.8)
    mw=1+g('mw');X_[12:16,1:5]*=np.array([1+g('mw')*.5,1+g('mw')*.8,mw,mw]);X_[12:16,5]=np.maximum(X_[12:16,5],X_[12:16,4]+3)
    jw=1+g('jw');cw=1+g('cw');X_[15,6:]*=1+(jw-1)*.6;X_[16,5:]*=1+(jw-1)*.8;X_[17]*=np.interp(np.arange(9),[0,4,8],[cw,cw,(jw+cw)/2]);X_[18]*=np.interp(np.arange(9),[0,4,8],[cw,cw,jw]);X_[9:12,7:]*=1+g('cb')*.012
    # depth
    F[3]+=g('br')*np.array([.7,.9,1,1.1,1.1,1,.9,.6,0])-.9*sex*np.array([.5,.7,.9,1,1,.9,.7,.4,0]);so=g('so');F[4]-=so*np.array([.3,.5,.8,1,1,1,.9,.6,0]);F[4,3:8]+=g('puff')*np.array([.6,1.2,1.4,1.3,.7]);F[8,3:7]+=g('bag')*np.array([.4,.8,.8,.5])
    nb_=g('nb');F[4,:2]+=[nb_*1.0,nb_*.5];F[8,:3]+=[nb_*1.3+g('hump'),nb_*.8+g('hump')*.5,nb_*.3];F[9,:3]+=[nb_*.8+g('hump')*.9,nb_*.4+g('hump')*.4,0];F[10,:3]+=g('nt')*np.array([1.,.8,.4]);F[9,0]+=g('nt')*.4;F[11,:3]+=g('nt')*np.array([.7,.6,.4])+g('nu')*np.array([.6,.3,0])
    cb=g('cb');F[8,5:]+=cb*np.array([.2,.5,.8,.5]);F[9,4:]+=cb*np.array([.2,.6,1,1.1,.8]);F[10,5:]+=cb*np.array([.2,.4,.5,.3])
    cf=g('cf');F[10,4:8]+=cf*.4;F[11,4:]+=cf*np.array([.6,1,1.1,.9,.5]);F[12,5:]+=cf*np.array([.9,1.2,1.1,.8]);F[13:16,5:]+=cf*np.array([.8,1.2,1.2,.9])
    mp=g('mp');F[12,:4]+=mp*np.array([.8,.8,.6,.3]);F[13:16,:4]+=mp*np.array([1.,1,.8,.4]);F[13,:3]+=g('mu')*1.0;F[14:16,:3]+=g('ml')*1.0
    cp=g('cp');F[17,:5]+=cp*np.array([1,1,.9,.6,.3]);F[18,:5]+=cp*np.array([.9,.9,.8,.5,.2]);F[16,:4]-=max(0,cp)*.15
    # age: sagging cheek and jowl, thinner lips
    F[12,4:6]+=age*np.array([.5,.7]);F[15,4:7]+=age*np.array([.5,1.,.7]);F[16,4:7]+=age*np.array([.6,1.4,.9]);F[13:16,:3]-=age*.5;F[9,5:8]-=age*.4;F[11,3]-=age*.4;Y[17,4:7]+=age*np.array([.5,1.2,.9]);F[4,3:8]+=age*.3
    def surf(x,y):
        w=W(y)*(1+(g('jw')*ss(262,284,y)) );c=Cf(np.minimum(y,301));b=B(y);cz=np.where(y<270,c*.5+b*.5,c*.45+b*.55);sn=np.clip(np.abs(x)/w,0,.985)**(1/.86);return cz-np.sqrt(1-sn**2)**.92*(cz-c)
    for r in range(NR):
        for c in range(9):
            if r<3:
                y=Y[r,c];a=np.radians([0,6.5,13,20,27,34.5,42.5,51,60][c]);x=np.sin(a)**.86*W(y) if c else 0.;x*=[.90,.95,1][r];s_=float(surf(x,y))
            else:
                y=Y[r,c];x=min(X_[r,c],W(min(y,296))*(1+g('jw')*ss(262,284,y))*(.9 if r<18 else 1.2));s_=float(surf(x,min(y,293 if r<18 else 296)))-F[r,c]
                if r==18:s_=float(surf(x,292))+1.5-F[r,c]
                if r==19:s_=float(surf(0,292))+17+c*.8
            for sg in((1,-1) if c else (1,)):q[C[r,sg*c]]=[x*sg,y,s_]
    # eye rows sit on the ball
    er=9.6;bz=[]
    base=float(surf(ex,ey))+2.5+so*.7-g('puff')*.2
    ball=lambda x,y,g_=0:base+er-np.sqrt(np.maximum((er+g_)**2-(x-ex)**2*.72-(y-ey)**2,4))
    for r in(5,6,7):
        for c in range(9):
            p=q[C[r,c]]
            if 3<=c<=7:s_=ball(p[0],p[1],[1.5,1.25,1.0][r-5]);
            elif c==0:s_=q[C[4,0]][2]*.55+q[C[8,0]][2]*.45
            elif c==1:s_=q[C[4,1]][2]*.55+q[C[8,1]][2]*.45
            elif c==2:s_=q[C[4,2]][2]*.5+q[C[8,2]][2]*.5+.2
            else:s_=(q[C[4,8]][2]+q[C[8,8]][2])/2;p[0]=q[C[4,8]][0]
            for sg in(1,-1):q[C[r,sg*c]][2]=s_;q[C[r,sg*c]][0]=abs(q[C[r,sg*c]][0])*(sg if c else 0) if c!=8 else sg*p[0] if sg>0 else -abs(p[0])
    for c in(3,4,5,6,7):  # the crease never sinks behind the ball
        for sg in(1,-1):p=q[C[4,sg*c]];p[2]=min(p[2],ball(abs(p[0]),p[1],.7)+.6)
    # sides and back
    for r in BR:
        for k,a in enumerate(BA):
            y={0:188,1:195,2:208,4:237,8:248,11:262,15:273,18:285,19:297}[r]+(0 if r<15 else ch*.3);aa=np.radians(a);
            if r==18:y=[281,277,280,286,288][k]+g('jl')
            if r==15:y=[272.5,270,272,275,276][k]
            jj=1+g('jw')*ss(262,284,y)*(1 if k<2 else .3);w=float(W(y))*jj;c_=float(Cf(min(y,290)));b=float(B(y));cz=c_*.5+b*.5 if y<270 else c_*.45+b*.55;sa,ca=np.sin(aa),np.cos(aa);x=np.sign(sa)*abs(sa)**.86*w;s_=cz-np.sign(ca)*abs(ca)**.92*((cz-c_) if ca>0 else (b-cz))
            if r==18 and k<2:x*=[.97,.98][k];s_+=[0,2][k]
            if r==19:x=[13.5,13,12,8,0][k];s_=[424,432,440,447,450][k]
            if r in(8,11) and k==0:x+=cb*.25
            if k==4:x=0.
            if r<9:z_=1-(.065 if k in(1,2,3) and r in(1,2) else .035 if k>1 or r<4 else .012);x*=z_;s_=440+(s_-440)*z_    # stay inside the hair
            for sg in(1,-1):q[C[r,sg*(9+k)]]=[x*sg,y,s_]
    q[TP['top']]=[0,185.,435]
    # eyeballs
    for sg in(-1,1):
        for j in range(3):
            for i in range(5):x=ex+(i-2)*ew*.51;y=ey+(j-1)*eo*1.35+np.interp(i,[0,4],[tl*.8,-tl]);q[TP['eye'][sg,j,i]]=[sg*x,y,ball(x,y,0)+.7*(i in(0,4))]
    # mouth pocket
    for c in range(-4,5):
        u,l=q[C[13,c]],q[C[14,c]];k=1-abs(c)/4.6;q[TP['mo'][0,c]]=u+[0,0,.5];q[TP['mo'][1,c]]=(u+l)/2+[0,1.5*k,1+6*k];q[TP['mo'][2,c]]=l+[0,0,.5]
    # ears, set into the skull behind the jaw
    es=1+g('ear');eo_=1+g('eout')
    for sg in(-1,1):
        cx,cy,cs=float(W(248))-1.,249.5+age*.8,441.5
        for j in range(4):
            for k in range(9):
                a=np.radians(-100+k*45);lob=1-.28*max(0,np.sin(a));R=[7.2,8.6,8.9,6.2][j]*es;H=[10.2,12.2,12.8,8.8][j]*es*(1.05 if np.sin(a)<0 else 1);out=[-1.2,1.8,3.6,3.0][j]*eo_;bk=.5-.5*np.cos(a)
                u=-np.cos(a)*R*lob;zz=np.sin(a)*H;o=out*(.45+.75*(1 if u>0 else .35))+max(0,u)*.38*eo_*(j>0)
                q[TP['eid'][sg,j,k]]=[sg*(cx+o),cy+zz+u*-.12,cs+u+1.5]
        q[TP['eid'][sg,4,0]]=[sg*(cx+.7),cy+1.5,cs-1.]
    # nobody is perfectly even
    as_=P.get('as',.35)*rng.normal(size=6);d=np.exp(-((q[:,1]-264)/16)**2)*(q[:,2]<420);sk=TP['k']==0
    q[:,0]+=as_[0]*.55*d;q[:,1]+=np.where(q[:,0]>0,1,-1)*np.minimum(1,np.abs(q[:,0])/8)*(as_[1]*.6*np.exp(-((q[:,1]-229)/6)**2)+as_[2]*.4*np.exp(-((q[:,1]-271)/4)**2))*(q[:,2]<420)
    # closing the lids: slide down the ball to meet the lower lid
    for sg in(-1,1):
        for c in range(4,7):
            lo=q[C[7,sg*c]]
            for r,l in((6,.92),(5,.86),(4,.10)):
                p=q[C[r,sg*c]];ty=p[1]+(lo[1]-q[C[6,sg*c]][1])*l;tx=p[0];mo[C[r,sg*c]]=[0,ty-p[1],(ball(abs(tx),ty,[.9,1.5,1.35][r-4])-p[2]) if r>4 else -.2]
            mo[C[7,sg*c]]=[0,-.35,0];mo[C[3,sg*c]]=[0,.35,0]
    # opening the jaw: turn about the hinge in front of the ear
    hy,hs_=258.,438.;an=.115
    def jaw(p,w):
        dy,ds=p[1]-hy,p[2]-hs_;c,s=np.cos(an*w),np.sin(an*w);return np.array([0,dy*c-ds*s-dy,ds*c+dy*s-ds])
    for r in range(14,NR):
        for c in range(-8,9):
            p=q[C[r,c]];a=abs(c);w={14:[1,1,.95,.75,.22,.12,.06,0,0],15:[1,1,1,.9,.6,.4,.25,.1,.03],16:[1,1,1,.95,.85,.7,.5,.3,.14],17:[1,1,1,1,.95,.85,.7,.5,.3],18:[1,1,1,1,.95,.9,.78,.6,.4],19:[.4]*4+[.35,.3,.25,.2,.15]}[r][a];mo[C[r,c]]=jaw(p,w)
            if r==14 and a==4:mo[C[13,c]]=mo[C[14,c]]=jaw(p,.2)+[-.5*np.sign(c),0,0]
    for c in range(-3,4):mo[C[13,c]]=[0,-.55*(1-abs(c)/4),0];mo[C[12,c]]=[0,-.35*(1-abs(c)/4),0]
    for c in(-8,-7,-6,-5,5,6,7,8):mo[C[13,c]]=mo[C[14,c]]
    for sg in(-1,1):mo[C[18,sg*9]]=jaw(q[C[18,sg*9]],.2);mo[C[12,sg*5]]=[0,.4,0]
    for c in range(-4,5):
        mo[TP['mo'][0,c]]=mo[C[13,c]];mo[TP['mo'][2,c]]=mo[C[14,c]];mo[TP['mo'][1,c]]=mo[C[14,c]]*.5
    e=warp(q+mo,P);q=warp(q,P);return q,e-q
@nb.njit(cache=True)
def _ras(uv,tri,att,w,h,sc,out,ok,zb,zc):
    for t in range(len(tri)):
        a,b,c=tri[t];x0,y0=uv[a,0]*sc,uv[a,1]*sc;x1,y1=uv[b,0]*sc,uv[b,1]*sc;x2,y2=uv[c,0]*sc,uv[c,1]*sc;d=(x1-x0)*(y2-y0)-(x2-x0)*(y1-y0)
        if abs(d)<1e-9:continue
        for y in range(max(0,int(min(y0,y1,y2)-.5)),min(h,int(max(y0,y1,y2)+1.5))):
            for x in range(max(0,int(min(x0,x1,x2)-.5)),min(w,int(max(x0,x1,x2)+1.5))):
                px,py=x+.5,y+.5;l1=((px-x0)*(y2-y0)-(x2-x0)*(py-y0))/d;l2=((x1-x0)*(py-y0)-(px-x0)*(y1-y0))/d;l0=1-l1-l2
                if l0<-1e-4 or l1<-1e-4 or l2<-1e-4:continue
                if zc>=0:
                    z=l0*att[a,zc]+l1*att[b,zc]+l2*att[c,zc]
                    if z>=zb[y,x]:continue
                    zb[y,x]=z
                ok[y,x]=True
                for k in range(att.shape[1]):out[y,x,k]=l0*att[a,k]+l1*att[b,k]+l2*att[c,k]
def ras(uv,tri,att,w,h,sc=1.,zc=-1):
    out=np.zeros((h,w,att.shape[1]));ok=np.zeros((h,w),bool);zb=np.full((h,w),1e9);_ras(np.asarray(uv,float),np.asarray(tri,np.int64),np.asarray(att,float),w,h,float(sc),out,ok,zb,zc);return out,ok
def normals(q,tri):
    """smooth normals, welded by position; q in sheet px, result in x right, y up, z forward"""
    p=q*[1,-1,-1];_,ix=np.unique(np.round(p,3),axis=0,return_inverse=True);ix=ix.ravel();fn=np.cross(p[tri[:,1]]-p[tri[:,0]],p[tri[:,2]]-p[tri[:,0]]);a=np.zeros((ix.max()+1,3))
    for k in range(3):np.add.at(a,ix[tri[:,k]],fn)
    n=a[ix];return n/(np.linalg.norm(n,axis=1,keepdims=True)+1e-9)
# ================= painter: everything is drawn where the vertices of this face really are
SKIN=np.array([168,131,111.])
@nb.njit(cache=True)
def _dseg(x,y,p,w):
    o=np.empty(x.shape);X,Y_,O=x.ravel(),y.ravel(),o.ravel();n=len(p)-1
    for i in range(X.size):
        b=99.
        for k in range(n):
            dx,dy=p[k+1,0]-p[k,0],p[k+1,1]-p[k,1];t=((X[i]-p[k,0])*dx+(Y_[i]-p[k,1])*dy)/(dx*dx+dy*dy+1e-9);t=min(1.,max(0.,t));q=np.sqrt((X[i]-p[k,0]-dx*t)**2+(Y_[i]-p[k,1]-dy*t)**2)-(w[k]+(w[k+1]-w[k])*t)
            if q<b:b=q
        O[i]=b
    return o
def dseg(x,y,pts,wd):
    """distance to a polyline with changing width"""
    return _dseg(np.ascontiguousarray(x),np.ascontiguousarray(y),np.asarray(pts,float),np.asarray(wd,float))
def curve(p,n=9):
    """Catmull-Rom through the points"""
    p=np.asarray(p,float);p=np.vstack([2*p[0]-p[1],p,2*p[-1]-p[-2]]);o=[]
    for i in range(1,len(p)-2):
        for t in np.linspace(0,1,n,endpoint=False):o.append(.5*((2*p[i])+(-p[i-1]+p[i+1])*t+(2*p[i-1]-5*p[i]+4*p[i+1]-p[i+2])*t*t+(-p[i-1]+3*p[i]-3*p[i+1]+p[i+2])*t**3))
    return np.array(o+[p[-2]])
FW,FH=256,256;SS_=3
def paint(P,ao=None):
    P=soften(P);g=lambda k,d=0.:P.get(k,d);rng=np.random.default_rng(P.get('seed',1)+50);sex=P['sex'];age=g('age');T=TP;C=T['id'];q,_=face({**P,'w':0,'h':0,'d':0});tri=np.vstack([T['tri'],T['ear']]);n=fnorm(q)
    H,Wd=FH*SS_,FW*SS_;att=np.c_[q,n,T['rc'],T['k'],np.ones(T['n']) if ao is None else ao];o,ok=ras(T['uv'],tri,att,Wd,H,SS_);i=nd.distance_transform_edt(~ok,return_indices=True)[1];o=o[i[0],i[1]]
    x,y,s,nx,ny,nz,r,c,k,A=[o[...,j] for j in range(10)];ax=np.abs(x);v,u=np.mgrid[0:H,0:Wd]/SS_;fr=(s<428)&(r<20)
    f=lambda a,b:(lambda z:z/z.std())(nd.gaussian_filter(rng.normal(size=(H,Wd)),(a*SS_,b*SS_)))
    b1,b2=f(2.2,3.4),f(1.,1.6);xw=x+b1*.16;yw=y+b1*.16;axw=np.abs(xw)      # brushed edges
    G=lambda cx,cy,rx,ry,e=2.:np.exp(-(np.abs((axw-cx)/rx)**e+np.abs((yw-cy)/ry)**e))*fr
    pt=lambda a,b,sg=1:q[C[a,sg*b]];ex,ey=pt(6,5)[0],(pt(6,3)[1]+pt(6,7)[1])/2;my=pt(13,0)[1];mx=pt(13,4)[0];ty=pt(10,0)[1];by_=pt(3,3)[1];wx=pt(10,2)[0];chy=pt(17,0)[1]
    soft=lambda d,e=.35:1-ss(-e,e,d)
    # light: real normals and hollows first, a little painted form on top
    L=.62*(nx*-.06+ny*.50+np.maximum(nz,.62)*.55)+.235;L=np.where(r<20,L,.62);L=L-.30*(1-A)
    L=L+.05*G(0,216,16,9)+.05*G(ex+2,ey+11,6,3.6)*(1-age*.3)+.07*G(0,ty-3,1.5,7,3)*(.7+g('nb')*.12)+.07*G(0,ty,1.9,1.7)+.03*G(0,chy-1,5,3.4)
    L=L-.09*G(ex-8.4,ey-1.8,2.6,3.2)-.05*G(ex,ey-6,8,2.2)-.10*G(0,ty+5.4,wx*.8,1.6)-.04*G(24,my-3,6,9)*(1-g('cf')*.5)-.07*G(0,my+6.4,7,1.6)-.035*G(wx+.6,ty-3,1.6,6)-.05*ss(chy+1,chy+7,yw)*fr
    hol=max(0,-g('cf'));L=L-.055*hol*G(23,my-6,4.5,8)-.03*age*G(ex,ey+7,7,2.4)
    # few tones, soft steps
    q_=9.;z=L*q_+b2*.10;L2=(np.floor(z)+ss(.18,.82,z-np.floor(z)))/q_;L=L*.35+L2*.65
    sh=np.clip(.66-L,0,1)[...,None];hi=np.clip(L-.66,0,1)[...,None];col=SKIN*(1.06-sh*np.array([.86,1.10,1.10])+hi*np.array([.85,.95,.85]))
    fm=(r>3)&(r<17)&(ax<26);col=col*(SKIN.mean()*1.03/col[fm].mean())
    un=np.array(P.get('un',(0,0,0)),float);col=col+un
    ad=lambda m,d,a=1.:col+(np.asarray(d,float)-col)*np.clip(m*a,0,1)[...,None]
    mul=lambda m,t:col*(1-np.clip(m,0,1)[...,None]*(1-np.asarray(t,float)))
    # warm cheeks, nose tip, eyelids and ears
    ru=.10+g('ruddy')*.12;col=mul(ru*1.6*G(21,ey+14,7,6)+ru*1.4*G(0,ty+.6,wx,3.2)+ru*.5*G(0,chy,6,4),(1.04,.80,.78));col=mul(ru*.8*(r>=50),(1.02,.86,.82))
    if g('blush'):col=mul(g('blush')*G(22,ey+13,7,4.4)*.5,(1.06,.72,.72))
    # scalp: a cool cast where hair would grow
    hl=np.interp(np.abs(np.degrees(np.arctan2(x,440-s))),[0,22,40,56,68,80,96,120,150,180],[206,207,215,228,238,231,240,262,274,279]);col=mul(ss(3,-2,y+b1*.6-hl)*.34*(r<20),(.80,.82,.87))
    # stubble and shaved beard shadow
    if g('stub'):
        m=ss(22,14,np.abs(axw-26)-0*axw)*0;jl=np.interp(axw,[0,8,13,20,26,31],[my-4.6,my-4.4,my-1.,my-2.5,my-12,my-20]);m=ss(-1.5,2.2,yw-jl)*(1-ss(chy+6,chy+12,yw))*(r<20)*(s<446)*(1-G(0,my+2.,mx*.9,4.4,4)*.75);sp=ss(.2,1.6,nd.gaussian_filter(rng.normal(size=(H,Wd)),1.1)*3.6);col=mul(m*g('stub')*(.40+.42*sp),(.60,.62,.68))
    ln=lambda p,w,a,cl=(98,60,48),e=.45,sy=True:ad(soft(dseg(axw if sy else xw,yw,curve(p),np.interp(np.linspace(0,1,(len(p)-1)*9+1),np.linspace(0,1,len(w)),w)),e)*fr,cl,a)
    # age: creases drawn as one dark line with a light lip
    def crease(p,w,a,e=.6,sy=True):
        nonlocal col
        p=np.asarray(p,float);col=ln(p+[0,1.0],np.array(w)*1.2,a*.35,(205,166,142),e,sy);col=ln(p,w,a,(112,70,56),e,sy)
    na=.16+.62*age+g('naso')*.3;wb=pt(11,3)
    crease([[wx+1.0,ty+1.0],[wx+3.6,ty+5.2],[mx+2.2,my-3.4],[mx+3.2,my+.8]],[.25,.45,.4,.05],na,.75)
    if age>.25:
        crease([[ex-6.4,ey+4.2],[ex-2,ey+6.7],[ex+4.4,ey+6.2]],[.05,.35,.05],.55*age)
        for j,(a,b) in enumerate(((-1.5,-3.6),(.6,.0),(2.4,3.4))):crease([[ex+8.6,ey-1.2+a*.5],[ex+11.4,ey-1.4+a],[ex+13.6+age,ey-1.2+a+b*.5]],[.08,.3,.04],.62*age,.4)
    if age>.35:
        for j,yy in enumerate((by_-7.5,by_-11.6,by_-15.6)[:2+(age>.6)]):crease([[-15+j,yy+1.2],[-7,yy+.1+rng.normal()*.3],[0,yy+.7],[7,yy+.0+rng.normal()*.3],[15-j,yy+1.1]],[.05,.34,.22,.34,.05],.50*age,.5,False)
        crease([[mx+1.6,my+2.4],[mx+2.6,my+7],[mx+1.6,my+10.5]],[.1,.4,.05],.55*age);crease([[2.3,by_+3],[2.6,by_-1.5],[2.1,by_-4]],[.1,.3,.05],.5*age)
        for j in range(3):crease([[2+j*2.6,my-4.4],[2.2+j*2.7,my-2.6]],[.12,.05],.35*max(0,age-.5)*2,.3)
        crease([[ex-7,ey+8],[ex-1,ey+10.4],[ex+6,ey+9.6]],[.05,.3,.05],.45*max(0,age-.4))
    # freckles, age spots, moles, scar
    def dots(N,cx,cy,sx,sy,rad,cl,a):
        nonlocal col
        for _ in range(N):px,py=rng.normal()*sx+cx*rng.choice([-1,1]),rng.normal()*sy+cy;col=ad(soft(np.hypot(x-px,(y-py)*1.1)-rad*rng.uniform(.6,1.2),.3)*fr,cl,a*rng.uniform(.5,1))
    if g('freck'):dots(int(46*g('freck')),13,ey+11,8,4,.42,(134,86,62),.62);dots(int(12*g('freck')),0,ty-4,3,3,.4,(134,86,62),.6)
    if age>.6:dots(7,25,ey-4,4,10,.95,(136,94,72),.40)
    # brows: a soft bed and hair strokes that lean outwards
    bc=np.array(P.get('brow',(38,28,26)),float);bw,bt=1+g('bl'),1+g('bt');ar=g('ba');bx0=pt(3,2)[0]+.6-g('bin');yb=by_+.6
    BP=curve([[bx0,yb+.8-ar*.1],[bx0+4.5*bw,yb-.1-ar*.7],[bx0+10*bw,yb-.9-ar*1.5],[bx0+14.6*bw,yb-.1-ar*.9],[bx0+18*bw,yb+2.2+g('bd')]],6);tw=np.interp(np.linspace(0,1,len(BP)),[0,.12,.45,.75,1],[.55,1.15,1.2,.8,.15])*bt
    for sg in(1,-1):col=ad(soft(dseg(xw*sg,yw,BP,tw*.86),.5)*fr,bc,.60-.25*g('bs'))
    m=np.zeros((H,Wd))
    for sg in(1,-1):
        for _ in range(int(64*bw)):
            t=rng.uniform(0,.97);i=t*(len(BP)-1);j=int(i);p=BP[j]+(BP[min(j+1,len(BP)-1)]-BP[j])*(i-j);d=BP[min(j+2,len(BP)-1)]-BP[max(0,j-1)];d/=np.linalg.norm(d);w=np.interp(i,range(len(BP)),tw);h=rng.uniform(-1,1);p0=p+[0,h*w];ang=(1-t)*.95-.15-h*.35*t;dr=np.array([d[0]*np.cos(ang)+d[1]*np.sin(ang),-d[0]*np.sin(ang)+d[1]*np.cos(ang)]);m=np.maximum(m,soft(dseg(x*sg,y,[p0-dr*.5,p0+dr*rng.uniform(1.4,2.5)],[.24,.05]),.22)*rng.uniform(.5,1))
    col=ad(m*fr,bc*.75,.85)
    # eyes: lid fold, lash line, corner, lower lid
    rr=np.where((np.abs(c)>=2.6)&(np.abs(c)<=7.4),r,0);ce=np.abs(c);lidw=ss(2.9,3.6,ce)*(1-ss(6.7,7.2,ce))
    if g('shadow'):col=ad(((rr>4)&(rr<6))*lidw+.7*G(ex+1,ey-6.0,7,1.9),P.get('shc',(92,104,120)),g('shadow'))
    fold=g('fold',.5);cy4=[pt(4,j) for j in range(3,8)]
    FP=np.array([[p[0],p[1]] for p in cy4]);
    if g('mono'):FP=FP*[1,1]+[0,1.4];col=ln(FP[1:],[.05,.22,.3,.1],.42,(120,74,58),.4)
    else:FP=FP+[0,.4];col=ln(FP,[.1,.34,.40,.38,.12],.45+.45*fold,(104,62,50),.38)
    lash=(rr>=5-.12)&(rr<6.02);lt=ss(3.05,4.4,ce)*(1-ss(7.0,7.35,ce));lc=np.array([30,20,20.]);la=np.where(lash,ss(4.9,5.30-g('liner')*.3,rr),0)*lt;col=ad(la,lc,.96)
    # the thin wing of the lash past the outer corner
    pc=pt(6,7);col=ln([[pt(6,6)[0],pt(6,6)[1]-.3],[pc[0]-.3,pc[1]-.3],[pc[0]+1.1+g('liner')*1.4,pc[1]-.7-g('liner')*.7]],[.3,.46+.2*g('liner'),.05],.9 if sex else .72,lc,.3)
    lo=(rr>=6.98)&(rr<8);col=ad(lo*(1-ss(7.05,7.26,rr))*lt,(74,44,40),.62+.3*g('liner'));col=ad(lo*ss(7.16,7.32,rr)*(1-ss(7.42,7.75,rr))*lt,(196,150,130),.32)
    ic=pt(6,3);col=ln([[ic[0]-.9,ic[1]+.8],[ic[0]+.6,ic[1]+.1]],[.12,.4],.75,(120,66,58),.35)
    # nose: nostrils, wing, a clean edge under the tip
    nb0=pt(11,1);nw=pt(11,2);yn=ty+4.1-g('nu')*.9;col=ln([[nb0[0]-.7,yn+.5],[nb0[0]+1.1,yn-.45],[nw[0]-1.2,yn+.35]],[.35,.74,.3],.90,(58,30,28),.4)
    col=ln([[wx+.5,ty-2.2],[wx+1.3,ty+.6],[wx+.6,ty+3.6]],[.05,.36,.2],.46,(104,62,50),.45);col=ln([[0,yn+1.0],[nb0[0],yn+1.1],[nw[0]-.6,yn+1.2]],[.3,.3,.1],.36,(110,66,54),.5)
    col=ad(G(-0.,ty-1.,1.05,.95),(236,204,182),.42+.14*g('shine'))
    # lips follow the mesh rows
    a=np.clip(ce/4.05,0,1);up=np.interp(a,[0,.13,.34,.7,1],[.80,.96,.98,.62,0]);dn=np.interp(a,[0,.4,.75,1],[1.,.96,.66,0]);tu=13-r;tl=r-14
    LC=np.array(P.get('lip',(150,92,82)),float);um=(tu>=0)&(tu<1.4)&(ce<4.04);lm=(tl>=0)&(tl<1.5)&(ce<4.04);mu=um*soft((tu-up)*3.6,.35);ml=lm*soft((tl-dn)*4.3,.4);la=.80 if sex else .66;la=g('lipa',la)
    col=ad(mu,LC*[.80,.74,.76],la);col=ad(ml,LC*[1.03,1.0,.99],la);col=ad(ml*np.exp(-((tl-.42)/.2)**2)*np.exp(-(a/.5)**2),(226,170,154),.42+.2*g('gloss'));col=ad(ml*ss(.7,1.,tl),LC*.72,.35);col=ad(mu*ss(.62,.98,tu/np.maximum(up,.1))*.6,(196,146,126),.3)
    mt=((r>12.9)&(r<14.14));ml_=np.where(r<13.5,(13-r)*3.6,(r-14)*4.3);col=ad(((tu>-.01)&(tu<.3)|(tl>-.01)&(tl<.3))*soft(np.where(r<13.5,tu*3.6,tl*4.3)-.36*(1-a**3)-.05,.24)*(ce<4.4),(70,34,34),.92)
    mc=pt(13,4);col=ln([[mc[0]-1.0,my-.05+g('mc')*-.2],[mc[0]+.8,mc[1]+.2-g('mc')*.4]],[.38,.12],.65,(84,46,42),.4)
    if P.get('scar'):
        S=np.array(P['scar'],float);d=dseg(x,y,curve(S),np.interp(np.linspace(0,1,(len(S)-1)*9+1),[0,.5,1],[.1,.36,.1]));col=ad(soft(d-.35,.3)*fr,(120,74,64),.5);col=ad(soft(d,.25)*fr,(214,172,156),.8)
    for mx_,my_,mr in P.get('moles',()):d=np.hypot(x-mx_,y-my_)-mr;col=ad(soft(d,.25)*fr,(72,42,34),.88);col=ad(soft(np.hypot(x-mx_+.25,y-my_+.3)-mr*.35,.2)*fr,(150,104,84),.4)
    # moustache
    if g('mous'):
        mcx=np.array(P.get('mousc',(34,26,25)),float);ml0=np.zeros((H,Wd));top=ty+5.6;W_=mx*(.98+g('mousw'));bot=my-.7
        bed=np.interp(axw,[0,1.2,4,W_*.8,W_*1.08,W_*1.2],[top+1.4,top+.6,top+.5,my-2.2,my-.3,my+1]);bb=np.interp(axw,[0,1.,4,W_*.8,W_*1.08,W_*1.2],[top+2,bot-.9,bot,bot+.4,my+1.3,my+1]);col=ad(soft(np.maximum(bed-yw,yw-bb),.5)*(axw<W_*1.2)*fr,mcx,.62*g('mous'))
        for sg in(1,-1):
            for _ in range(70):
                px=rng.uniform(.2,W_*1.05);t0=np.interp(px,[0,1.2,4,W_*.8,W_*1.08],[top+1.2,top+.6,top+.5,my-2.2,my-.4]);b0=np.interp(px,[0,4,W_*.8,W_*1.08],[bot-1,bot,bot+.3,my+1.2]);py=rng.uniform(t0,max(t0+.1,b0-.8));ml0=np.maximum(ml0,soft(dseg(x*sg,y,[[px,py],[px+.35+px*.05,py+rng.uniform(1.,1.8)]],[.24,.06]),.2)*rng.uniform(.5,1))
        col=ad(ml0*fr,mcx*.7+rng.uniform(0,10),.8*g('mous'))
    if g('curl'):   # waxed tips that sweep up past the corners of the mouth
        W_=mx*(.98+g('mousw'));k_=[[W_*.55,my-2.0],[W_*.95,my-1.0],[W_*1.25,my-.9],[W_*1.50,my-2.9],[W_*1.46,my-5.0],[W_*1.30,my-5.2]];mcx=np.array(P.get('mousc',(34,26,25)),float);col=ln(k_,[1.5,1.35,.95,.62,.42,.15],.95,mcx,.35);col=ln(np.array(k_)-[0,.45],[.05,.32,.25,.15,.1,.05],.35,mcx+58,.3)
    # ears: painted folds
    er=r>=50;eu,ev=(u-186)/15.,(v-232)/22.;R_=np.hypot(eu,ev);col=np.where(er[...,None],col*(1.06-.22*ss(.95,.72,R_)[...,None]+.12*np.exp(-((R_-.86)/.09)**2)[...,None]),col);d=dseg(eu,ev,curve([[.25,-.5],[.42,-.05],[.15,.42]]),[.05]*19);col=ad(er*soft(d,.08),(196,150,128),.45);col=ad(er*soft(np.hypot(eu+.12,(ev-.02)*.8)-.2,.14),(98,54,46),.72)
    # keep the join with the neck plain
    col=col+(SKIN*[.86,.82,.80]+un-col)*(ss(18.2,19,r)*(r<20))[...,None]
    # eyeball: iris left neutral so the game can tint it
    e=(u<64)&(v>=209);iu,iv=(u-32)/28*2*1.02*7.4/5.2,(v-232)/18*1.35*2.75/5.2*1.0;iw=5.2;px,py=iu*iw*.515,iv*iw*1.0;rd=np.hypot(px,py);IR=3.65+g('iris')
    sc_=np.array([222,212,200.])-np.array([18,34,34.])*np.clip(np.abs(px)/7.5,0,1)[...,None]**2-g('age')*np.array([4,12,20]);sc_=sc_*(1-.42*np.exp(-((py+2.9)/1.5)**2))[...,None]
    ir=np.array([172,172,172.])*(.62+.62*ss(-1.6,2.6,py)+.10*np.sin(np.arctan2(py,px)*14))[...,None];ir=ir*(1-.62*ss(IR-.8,IR-.1,rd))[...,None];ir=np.where((rd<1.42)[...,None],22,ir);ec=sc_+(ir-sc_)*soft(rd-IR,.22)[...,None]
    hi_=np.maximum(soft(np.hypot(px+1.05,py+1.25)-.72,.18),.45*soft(np.hypot(px-1.2,py-1.2)-.42,.2));ec=ec+(np.array([250,250,246.])-ec)*hi_[...,None];col=np.where(e[...,None],ec,col);al=np.full((H,Wd),255.);al=np.where(e,255-75*soft(rd-IR,.22)*(1-hi_),al)
    # mouth: dark, with one band of teeth and a tongue
    m=(u>=66)&(u<158)&(v>=209);mu_,mv=np.abs(u-112)/44,(v-212)/40;tee=soft((mv-.30+mu_**2*.10)*20,1.)*(mu_<.82);mc_=np.array([52,22,24.])+np.array([92,34,34.])*(ss(.55,.9,mv)*(1-ss(.5,.95,mu_)))[...,None];mc_=mc_+(np.array([214,204,184.])*(1-.35*mu_**2)[...,None]*(1-.10*(np.abs(np.sin(u*np.pi/7))<.14))[...,None]-mc_)*tee[...,None];mc_=mc_*(1-.35*np.exp(-((mv)/.07)**2))[...,None];col=np.where(m[...,None],mc_,col)
    d=lambda a:a.reshape(FH,SS_,FW,SS_,-1).mean((1,3));return np.clip(d(col),0,255),d(al)[...,0]
# beard: a shell lifted off the lower face, so it fits and moves with every head
def _beard():
    g={}
    for r in range(15,20):
        for c in range(-8,9):g[r,c]=[2.6,3.4,4.6,4.4,1.5][r-15]*(1 if abs(c)<5 else .85)
    for c in range(-3,4):g[15,c]=.5
    for r in(12,13,14):
        for c in(4,5,6,7,8):g[r,c]=g[r,-c]=[1.6,1.9,1.9][r-12]*(.55 if c==4 else 1)
    for c in range(-3,4):g[12,c]=.8
    for c in range(-5,6):g[11,c]=.25 if abs(c)<4 else .1
    for r in(9,10,11):
        for c in(7,8):g[r,c]=g[r,-c]=.12 if c==7 else 1.
    for r in(4,5,6,7,8):g[r,8]=g[r,-8]=.25 if r<8 else .6
    for c in(9,10):
        for r,v in((4,.7),(8,1.),(11,1.4),(15,2.2),(18,2.4),(19,1.)):g[r,c]=g[r,-c]=v*(1 if c==9 else .15)
    ids={TP['id'][k]:v for k,v in g.items()};ix=np.array(sorted(ids));mp={a:i for i,a in enumerate(ix)};t=np.array([[mp[a] for a in f] for f in TP['tri'] if all(a in ids for a in f)])
    return ix,np.array([ids[a] for a in ix]),t
BI_,BO_,BT_=_beard()
def _bcov():
    """how solid the beard is at each vertex: the texture cuts it along the half-way line, so its edge runs smoothly between vertices"""
    o=[]
    for r,c in TP['rc'][BI_]:
        a=abs(c);o.append(.0 if r in(9,10,11) and a==7 else .15 if r==8 and a==8 else .75 if r in(9,10) and a==8 else .30 if r<8 and a==8 else .22 if r==11 and a<4 else .0 if r==11 and a<7 else .62 if r==12 and a<4 else .28 if r==15 and a<3 else .5 if a==10 else 1.)
    return np.array(o)
BC_=_bcov()
def fnorm(q):
    """normals with the cheeks evened out, so the mouth rows leave no crease across the face"""
    n=normals(q,np.vstack([TP['tri'],TP['ear']]));m=n.copy();C=TP['id'];R_=[8,9,10,11,12,13,15,16,17]
    for c in range(-8,9):
        k=np.interp(abs(c),[3,4,6],[0,.45,1.])
        if k==0:continue
        a=np.array([n[C[r,c]] for r in R_]);y=np.array([q[C[r,c],1] for r in R_])
        for i,r in enumerate(R_[1:-1],1):
            w=np.exp(-((y-y[i])/6.5)**2);b=(a*w[:,None]).sum(0)/w.sum();b=n[C[r,c]]*(1-k)+b*k;m[C[r,c]]=b/np.linalg.norm(b)
        m[C[14,c]]=m[C[13,c]] if abs(c)>3 else n[C[14,c]]
    return m
def head(P):
    """all face vertices in order: head and eyes and ears, then beard. Returns positions, moving offsets, normals"""
    q,mo=face(P);n=fnorm(q);b=q[BI_]+n[BI_]*[1,-1,-1]*BO_[:,None];b[:,1]+=np.where(TP['rc'][BI_,0]>=17,BO_*.35,0);return np.vstack([q,b]),np.vstack([mo,mo[BI_]]),np.vstack([n,normals(b,BT_)])
@nb.njit(cache=True)
def occl(P,N,A,B,C,far,nr,seed):
    """share of open sky above each point; near hits count more"""
    np.random.seed(seed);out=np.ones(len(P));cen=(A+B+C)/3;m=len(A);rad=np.empty(m)
    for t in range(m):rad[t]=np.sqrt(max(((A[t]-cen[t])**2).sum(),((B[t]-cen[t])**2).sum(),((C[t]-cen[t])**2).sum()))
    ix=np.empty(m,np.int64);D=np.empty((nr,3))
    for i in range(nr):
        z=np.sqrt(1-(i+.5)/nr);a=i*2.399963;q=np.sqrt(1-z*z);D[i]=np.array([q*np.cos(a),q*np.sin(a),z])
    for i in range(len(P)):
        n=N[i];o=P[i]+n*.9;k=0
        for t in range(m):
            d0,d1,d2=cen[t,0]-o[0],cen[t,1]-o[1],cen[t,2]-o[2];l=np.sqrt(d0*d0+d1*d1+d2*d2)
            if l<far+rad[t] and d0*n[0]+d1*n[1]+d2*n[2]>-rad[t]:ix[k]=t;k+=1
        if k==0:continue
        h=np.array([1.,0,0]) if abs(n[0])<.8 else np.array([0,1.,0]);u=np.cross(n,h);u/=np.sqrt((u**2).sum())+1e-9;v=np.cross(n,u);s=0.
        for r in range(nr):
            d=u*D[r,0]+v*D[r,1]+n*D[r,2];best=far
            for j in range(k):
                t=ix[j];e1=B[t]-A[t];e2=C[t]-A[t];p0=d[1]*e2[2]-d[2]*e2[1];p1=d[2]*e2[0]-d[0]*e2[2];p2=d[0]*e2[1]-d[1]*e2[0];det=e1[0]*p0+e1[1]*p1+e1[2]*p2
                if abs(det)<1e-9:continue
                w0,w1,w2=o[0]-A[t,0],o[1]-A[t,1],o[2]-A[t,2];a=(w0*p0+w1*p1+w2*p2)/det
                if a<0 or a>1:continue
                q0=w1*e1[2]-w2*e1[1];q1=w2*e1[0]-w0*e1[2];q2=w0*e1[1]-w1*e1[0];b=(d[0]*q0+d[1]*q1+d[2]*q2)/det
                if b<0 or a+b>1:continue
                x=(e2[0]*q0+e2[1]*q1+e2[2]*q2)/det
                if 0<x<best:best=x
            s+=1-best/far
        out[i]=1-s/nr
    return out
# the cast. 0-3 and 4-7 are the people the story uses. h: heritage (c Chinese, n Nepali, s South Asian, m Malay, Filipino or Vietnamese, e European, x mixed); age 0 to 1 is about 20 to 80
GR=(128,112,98);DB=(46,34,30)
FACES={
0:dict(sex=0,h='c',age=.28,seed=3,w=-.03,cf=-.9,cb=.9,jw=-.05,cw=-.04,nb=.3,nl=.4,mono=1,eo=-.04,stub=.30,bt=.1,cl=.6,et=.1),
1:dict(sex=0,h='c',age=.62,seed=4,w=.0,cf=-.35,cb=.6,jw=.02,nw=.12,nt=.3,nb=-.2,by=.7,bt=.05,bag=.7,brow=(84,70,60),stub=.42,ruddy=.6,mu=-.25,ml=-.2,eo=-.16,ear=.06,lid=-.5),
2:dict(sex=0,h='c',age=.74,seed=5,w=.035,h_=0,cf=.7,jw=.07,cw=.05,nw=.08,nb=-.4,brow=GR,bt=-.22,bs=.6,bag=.9,puff=.6,eo=-.10,mu=-.35,ml=-.1,ear=.08,et=-.35,moles=[(-23,262,.7)]),
3:dict(sex=0,h='c',age=.45,seed=6,w=.03,cf=.5,jw=.13,cw=.16,br=.9,so=.5,bt=.42,bl=.04,by=.8,nw=.14,nt=.5,nb=.4,stub=.95,naso=.7,eo=-.08,ml=.1,cp=.7),
8:dict(sex=0,h='c',age=0,seed=7,w=-.025,H=1,cf=.0,jw=-.05,cw=-.08,cl=.8,mono=1,fold=.2,nb=.1,nl=.6,eo=.02,ew=.05,bt=-.05,ba=-.2,moles=[(17,259,.6)],lip=(160,100,90),ear=.05),
9:dict(sex=0,h='c',age=1.,seed=8,w=-.02,cf=-1.5,cb=1.2,jw=-.02,cw=.04,nb=.2,nl=1.4,nt=.7,brow=(190,172,152),bt=-.05,bs=.8,bd=1.2,bag=1.2,so=.9,eo=-.2,et=-.7,mu=-.6,ml=-.5,mp=-1.1,ear=.18,eout=.15,stub=.12,cl=.5),
10:dict(sex=0,h='s',age=.30,seed=9,w=-.01,cf=-.1,nb=2.1,nt=1.1,hump=.9,nl=.9,so=1.0,br=.5,bt=.50,bl=.05,bin=.8,fold=1.,eo=.12,lid=.4,mous=1.,stub=.55,cl=.8,lip=(134,82,76),un=(-3,-3,-3),mu=.1,ml=.2),
11:dict(sex=0,h='m',age=.12,seed=10,w=.01,cf=.1,cb=.7,nw=.20,nb=-.5,mu=.35,ml=.40,mp=.7,mw=.06,fold=.8,eo=.08,bt=.18,jw=.02,cp=-.3,lip=(142,86,78)),
12:dict(sex=0,h='e',age=.52,seed=11,w=-.01,h_=0,nb=2.5,nt=1.7,nl=1.2,hump=.4,so=1.5,br=1.1,by=1.0,fold=.7,eo=-.12,brow=(112,84,58),bt=.15,ruddy=1.3,freck=.35,mu=-.45,ml=-.25,cl=1.8,cw=.08,cp=.8,stub=.25,un=(5,2,1),lip=(166,104,94)),
13:dict(sex=0,h='c',age=.40,seed=12,w=.02,cf=.3,jw=.08,nw=.06,mous=.75,mousw=-.12,bt=.2,ba=-.3,mono=1,puff=.3,eo=-.06,moles=[(9.4,277,.75)],naso=.3,cl=.3),
14:dict(sex=0,h='x',age=.10,seed=13,w=-.01,jw=.05,cw=.1,cp=.6,nb=1.4,nt=.6,so=.6,fold=.8,eo=.04,freck=.55,brow=(66,46,34),bt=.2,ba=.1,ml=.2,stub=.16),
15:dict(sex=0,h='n',age=.60,seed=14,w=.045,cb=1.5,cf=-.1,jw=.05,mono=1,puff=.5,eo=-.2,nb=.3,nw=.1,mous=.65,mousc=(92,84,80),brow=(64,56,54),ruddy=.9,stub=.2,et=.3,mw=.05,naso=.4),
16:dict(sex=0,h='c',age=.22,seed=15,w=.065,cf=1.7,jw=.12,cw=.10,cl=-.8,nw=.12,nb=-.6,nl=-.6,puff=.9,eo=-.14,ew=-.06,mono=1,bt=-.15,ba=-.1,stub=.10,ml=.25,mw=-.06,ruddy=.5,eout=.2),
17:dict(sex=0,h='c',age=.42,seed=16,w=-.05,cf=-1.1,cb=.6,jw=-.03,cl=2.4,cp=.5,nl=1.2,nb=.9,nt=.5,hump=.6,bt=.12,by=.4,eo=-.14,lid=-.7,stub=.6,scar=[(-24.5,224),(-23.2,229),(-22.6,234)],mw=.05,mu=-.2),
29:dict(sex=0,h='n',age=.08,seed=41,w=.03,cb=1.2,cf=.1,jw=.03,cw=.02,nb=.4,nw=.07,nt=.2,mono=1,puff=.3,eo=-.04,et=.3,bt=.22,ba=-.05,ruddy=.8,ml=.2,mw=.04,stub=.1,lip=(150,90,82)),
30:dict(sex=1,h='n',age=.06,seed=42,w=.03,cb=1.3,cf=.3,jw=.0,nb=.2,nw=.05,mono=1,puff=.25,eo=.06,et=.4,bt=.06,ba=.2,ruddy=1.,ml=.25,mw=.03,lip=(166,88,84),moles=[(12,275,.55)]),
31:dict(sex=0,h='e',age=.10,seed=43,w=-.02,nb=2.1,nt=1.2,nl=.7,so=1.1,br=.6,by=.5,fold=.8,eo=.02,brow=(104,74,48),bt=.1,ruddy=.9,freck=.6,mu=-.25,cl=1.2,cw=.02,cp=.4,jw=-.02,stub=.14,un=(5,2,1),lip=(170,104,96)),
28:dict(sex=0,h='c',age=.34,seed=40,w=.015,cf=.15,cb=.8,jw=.13,cw=.18,cp=1.1,cl=.8,br=.7,bt=.38,ba=.25,nw=.08,nt=.5,nb=.5,mono=1,eo=.04,mous=1.,mousw=.10,curl=1,stub=.2,ml=.2,ruddy=.4,mc=.5),
4:dict(sex=1,h='c',age=.02,seed=23,cf=.5,jw=-.06,cw=-.08,cl=-.6,eo=.20,ew=.04,fold=.6,nb=-.2,nl=-.4,nu=.4,nt=-.3,ba=.2,bt=-.18,blush=.45,ml=.2,lip=(172,98,92),gloss=.4),
5:dict(sex=1,h='c',age=.22,seed=24,w=-.02,cf=-.1,cb=.4,jw=-.05,cw=-.06,eo=.06,fold=.75,nb=.3,ba=.4,bt=-.28,liner=.35,blush=.3,lip=(166,82,78),lipa=.88,mu=.05,ml=.1),
6:dict(sex=1,h='c',age=.52,seed=25,w=.03,cf=.9,jw=.04,nw=.08,nb=-.2,eo=-.04,puff=.3,ba=.8,bt=-.42,bs=.2,blush=.4,lip=(160,80,78),lipa=.82,ruddy=.3,cl=-.2,bag=.4,moles=[(-14,276,.65)]),
7:dict(sex=1,h='c',age=.74,seed=26,w=-.02,cf=-.6,cb=1.0,jw=-.02,ba=1.,bt=-.5,brow=(110,94,80),nb=.4,nl=.7,eo=-.10,et=.1,mu=-.35,ml=-.25,naso=.4,bag=.6,lip=(146,84,80),so=.4),
18:dict(sex=1,h='c',age=0,seed=27,w=-.03,cf=.0,jw=-.07,cw=-.1,cl=.6,mono=1,fold=.3,eo=.04,ew=.07,et=.4,freck=.55,nb=.0,nt=-.2,bt=-.1,ba=0,moles=[(-20,256,.55)],lip=(164,102,94),mw=-.04),
19:dict(sex=1,h='c',age=1.,seed=28,w=.0,cf=-1.0,cb=1.0,jw=.0,nl=.9,nw=.1,brow=(188,170,152),bt=-.45,bs=.9,bag=1.1,so=.6,eo=-.2,et=-.6,mu=-.6,ml=-.5,mp=-1.,ear=.12,cl=.2,ba=.1),
20:dict(sex=1,h='s',age=.16,seed=29,w=-.02,nb=1.8,nt=.8,nl=.6,hump=.3,so=.7,fold=1.,lid=.5,eo=.32,ew=.08,bt=.16,ba=.6,bin=.4,liner=.75,mu=.25,ml=.35,lip=(142,72,72),lipa=.85,jw=-.05,cl=.3,un=(-3,-3,-3)),
21:dict(sex=1,h='m',age=.08,seed=30,w=.015,cf=.4,cb=.6,nw=.18,nb=-.5,nl=-.4,mu=.4,ml=.45,mp=.6,mw=.05,eo=.18,fold=.85,bt=-.05,ba=.3,blush=.35,cp=-.2,lip=(164,84,80),gloss=.6),
22:dict(sex=1,h='e',age=.26,seed=31,w=-.02,nb=2.2,nt=1.3,nl=.6,nu=.4,so=1.0,by=.2,fold=.8,eo=.04,brow=(128,94,66),bt=-.25,ba=.5,freck=.8,ruddy=.9,mu=-.3,ml=-.1,cl=1.2,shadow=.5,shc=(96,116,136),lip=(178,92,88),lipa=.8,un=(5,2,1)),
23:dict(sex=1,h='c',age=.32,seed=32,w=-.01,cb=.7,cf=-.1,jw=-.02,ba=.9,bt=-.2,eo=.12,et=.3,fold=.8,liner=.9,shadow=.65,shc=(120,82,112),blush=.85,lip=(178,48,52),lipa=.95,gloss=.8,mu=.15,ml=.2,nb=.4,moles=[(10.6,267,.6)]),
24:dict(sex=1,h='x',age=.18,seed=33,w=.0,jw=.05,cw=.06,cp=.3,nb=1.1,nt=.4,so=.4,fold=.8,eo=.1,freck=.4,brow=(82,56,40),bt=.12,ba=.35,ml=.3,mw=.05,lip=(166,96,88)),
25:dict(sex=1,h='m',age=.56,seed=34,w=.03,cf=.6,cb=.6,nw=.18,nb=-.3,mu=.15,ml=.25,mw=.04,fold=.7,eo=-.02,bt=.05,brow=(58,48,46),bag=.5,lip=(140,78,74),naso=.3),
26:dict(sex=1,h='c',age=.32,seed=35,w=.01,jw=.10,cw=.12,cf=.2,cp=.5,bt=.32,ba=-.2,by=.3,mono=1,eo=-.04,nw=.06,nb=.1,cl=.3,scar=[(5,284),(7,286.5),(8.4,289.5)],lip=(152,90,84)),
27:dict(sex=1,h='c',age=.66,seed=36,w=.06,cf=1.5,jw=.09,cw=.05,cl=-.9,nw=.14,nb=-.6,nl=-.4,puff=.8,mono=1,eo=-.12,ew=-.05,brow=(122,106,92),bt=-.3,ruddy=.7,ml=.1,bag=.5,ba=.2)}
FACES[8]['h']='c'
for k_,v_ in FACES.items():
    v_['her']=v_.pop('h');H_={8:.03,17:.03,16:-.03,27:-.03,2:-.01,9:.01,12:.02,18:.015,4:-.01}.get(k_,0);v_['h']=H_;v_.pop('H',0);v_.pop('h_',0);v_['d']={9:-.02,16:.02,12:.03,8:-.02,18:-.02,27:.01,10:.02}.get(k_,0)
if __name__=='__main__':
    for s in SETS:
        f,sd,b=[img(i) for i in s]
        L,R=edges(f,250,614); A,Bk=edges(sd,380,560)
        print(s)
        for n,v in(('L',L),('R',R),('A',A),('B',Bk)): print(' ',n,[int(v[y]) if v[y]==v[y] else -1 for y in (190,200,212,224,234,244,254,264,274,284,294,304,314,324,410,440,470,500,540,575,600,640,680,720,745,770,800,840,880,920,950,970,985,1000)])
