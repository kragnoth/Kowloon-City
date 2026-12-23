# contact sheets of the cast: faces, expressions, hair and hats, bodies
import sys;sys.path.insert(0,'../tests')
from face_shot import *
O=sys.argv[1] if len(sys.argv)>1 else '/tmp/faces';which=sys.argv[2:] or['faces','expr','hats','body'];os.makedirs(O,exist_ok=True)
M_=[0,1,2,3,8,9,10,11,12,13,14,15,16,17,28,29,31];F_=[4,5,6,7,18,19,20,21,22,23,24,25,26,27,30]
SK={10:5,20:5,11:3,21:3,25:4,12:0,22:0,14:1,24:1,15:3,29:3,30:3,31:0};HC={2:5,7:5,9:6,19:6,27:5,1:5,15:5,12:2,22:3,14:1,24:2,31:2};HA={**dict(zip(M_,[1,9,9,1,2,0,9,1,9,9,2,1,1,9,9,1,9])),**dict(zip(F_,[7,11,6,6,3,6,10,4,11,5,4,6,3,1,7]))}
def L(i,**k):return {**dict(sex=int(i in F_),build=1,face=i,hair=HA[i],hairC=HC.get(i,0),skin=SK.get(i,2),eyes={12:5,22:4,24:2,14:2}.get(i,0),shirt=[1,6,9,8,4,7][i%6],top=i%2),**k}
def head(pg,l,a,yaw=0,S={},**k):return grab(pg,l,look=a,yaw=yaw,y=1.605,d=1.7,fov=k.pop('fov',12.5),w=k.pop('w',230),h=k.pop('h',270),S=S,M=k.pop('M',[0,0,0,0]),**k)
def run(pg):
    if 'faces' in which:sheet([head(pg,f'{i}' if y==0 else '',L(i),y) for i in M_+F_ for y in(0,.75,1.57)],12,O+'/faces.png')
    if 'expr' in which:sheet([head(pg,n,L(i),y,M=m) for i in(3,9,20,23) for n,m,y in(('open',[0,0,0,0],0),('half',[.5,0,0,0],0),('closed',[1,0,0,0],0),('mouth half',[0,.45,0,0],0),('mouth open',[0,1,0,0],0),('talking',[.1,.8,0,0],.75),('blink',[1,0,0,0],.75),('side',[0,1,0,0],1.57))],8,O+'/expr.png')
    if 'hats' in which:sheet([head(pg,f'{i} {h}/{t}',L(i,hair=h,hat=t,beard=b,hatC=4),y,fov=16) for i in(16,17,27,18) for h,t,b,y in((2,0,1,.6),(5,0,0,0),(4,0,0,.7),(8,0,0,.9),(6,0,0,1.57),(3,1,0,.5),(1,2,1,.7),(9,3,0,-.6),(4,4,0,.6),(10,0,0,2.6))],10,O+'/hats.png')
    if 'body' in which:
        P=[(3,dict(build=0,sleeves=0,legs=0,feet=0,top=0)),(3,dict(build=2,sleeves=1,legs=1,top=1)),(1,dict(build=3,sleeves=0,legs=1,outer=3)),(8,dict(build=1,outer=1,legs=1)),(17,dict(build=2,outer=2,legs=1)),(4,dict(build=0,sleeves=0,legs=0,feet=0,top=0)),(5,dict(build=1,legs=2,top=1,sleeves=1,feet=2)),(6,dict(build=2,outer=4,legs=1,sleeves=1)),(7,dict(build=3,outer=1,legs=2)),(21,dict(build=1,outer=2,legs=1))]
        sheet([grab(pg,'',look=L(i,**k),yaw=y,y=.88,d=4.6,fov=24,w=230,h=440,S=dict(spd=s,ph=.2,**({'talk':1} if s==9 else {})),n=40 if s else 1) for y,s in((.5,0),(2.6,0),(1.2,1.4)) for i,k in P],10,O+'/body.png')
session(run)
