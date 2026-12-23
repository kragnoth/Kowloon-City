import sys;sys.path.insert(0,'../tests')
from char_shot import *
OUT='/tmp/work/';what=sys.argv[1:] or ['hair','hats','wear','bodies','combos','pose']
M=dict(sex=0,build=0,height=1,face=1,skin=2,hair=1,hairC=1,beard=0,shirt=0,top=0,sleeves=0,legs=1,pants=2,feet=1,shoes=3,outer=0,outerC=8,hat=0,hatC=5)
F={**M,'sex':1,'build':3,'face':5,'hairC':2,'shirt':4,'hair':7}
YW=(0,.75,1.57,3.14)
def f(pg):
    if 'hair' in what:
        for part,ids in enumerate(((1,2,3,4),(5,6,7,8),(9,10,11))):
            sheet([grab(pg,f"{pg.evaluate('W.OPT.hair')[i]}",look={**b,'hair':i},yaw=y,y=1.44,d=1.75,fov=25,w=240,h=280) for i in ids for b in(M,F) for y in YW],8,OUT+f'hair{part}.png')
    if 'hats' in what:
        sheet([grab(pg,f'hat{h} hair{i}',look={**(F if i%2 else M),'hair':i,'hat':h},yaw=y,y=1.5,d=1.75,fov=25,w=200,h=230) for h in(1,2,3,4) for i in(1,3,4,7,9,10,11) for y in(.6,)],7,OUT+'hats.png')
        sheet([grab(pg,'scarf',look={**b,'hair':i,'hat':4},yaw=y,y=1.44,d=1.75,fov=25,w=240,h=280) for i in(1,4) for b in(M,F) for y in YW],8,OUT+'scarf.png')
    if 'wear' in what:
        V=[('shirt',dict(top=1)),('vest',dict(top=1,outer=3,sleeves=1)),('apron',dict(outer=4)),('skirt sandals',dict(legs=2,feet=2,shoes=11)),('apron skirt',dict(outer=4,legs=2,feet=2)),('jacket shirt',dict(top=1,outer=1)),('coat',dict(outer=2,top=1)),('shorts sandals',dict(legs=0,feet=2,outer=3))]
        for j in range(2):sheet([grab(pg,n,look={**b,**o},yaw=y,w=240,h=420,S=dict(spd=s,ph=.1),n=3) for n,o in V[j*4:j*4+4] for b in(M,F) for y,s in((0.1,0),(1.57,1.45),(3.14,0),(.7,1.45))],8,OUT+f'wear{j}.png')
    if 'bodies' in what:
        B={**M,'hair':1,'sleeves':1,'shirt':1}
        sheet([grab(pg,f"{['male','female'][x]} {pg.evaluate('W.OPT.builds')[x][b]}",look={**B,'sex':x,'build':b,'face':x*4+b,'hair':[1,7][x]},yaw=y,w=240,h=420,y=.88) for y in(0,1.57) for x in(0,1) for b in range(4)],8,OUT+'bodies.png')
        sheet([grab(pg,look={**B,'sex':x,'build':b,'hair':[1,7][x],'top':1,'outer':o,'legs':[1,2][x]},yaw=y,w=240,h=420,y=.88) for o,y in((3,.6),(1,.6),(4,1.2)) for x in(0,1) for b in range(4)],8,OUT+'bodies2.png')
        sheet([grab(pg,look={**B,'sex':x,'build':b,'hair':[1,7][x]},yaw=y,w=240,h=280,y=1.46,d=1.3,fov=25) for y in(0,1.0) for x in(0,1) for b in range(4)],8,OUT+'faces.png')
    if 'combos' in what:
        for x in(0,1):
            sheet([grab(pg,f't{t} s{z} o{o}',look={**[M,F][x],'build':[1,2][x],'face':x*4+1,'top':t,'sleeves':z,'outer':o},yaw=y,w=190,h=270,y=1.12,d=2.7,S=dict(spd=v,ph=.12),n=3) for t in(0,1) for z in(0,1) for o in range(5) for v in(0,1.45) for y in(0,1.57,3.14)],12,OUT+f'combos{x}.png')
    if 'pose' in what:
        L=[dict(look={**M,'top':1}),dict(look={**F,'legs':2,'feet':2}),dict(look={**F,'outer':4,'legs':1})]
        o=[grab(pg,'sit',**l,yaw=y,w=260,h=360,y=.65,d=3.2,S=dict(sit=1)) for l in L for y in(0,.8,1.57)]
        o+=[grab(pg,'talk',**l,yaw=y,w=260,h=360,S=dict(talk=1,t=t,sit=z)) for l,z in((L[0],0),(L[1],0),(L[0],1)) for y,t in((.0,1),(.8,2),(1.57,4.5))]
        o+=[grab(pg,f'climb {c}',**l,yaw=1.57,w=260,h=360,S=dict(climb=c,spd=1.0,ph=q),dt=.001) for l in(L[0],L[1]) for c in(1,-1) for q in(0,.17,.34,.5)]
        sheet(o,9,OUT+'pose.png')
        sheet([grab(pg,look=M,yaw=y,y=.85,d=.8,w=300,h=300,S=dict(x=-.3)) for y in(0,1.57,-1.57)],3,OUT+'hand.png')
session(f)
