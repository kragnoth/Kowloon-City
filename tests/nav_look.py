# pictures of the merged game: alley, shop, flat, roof, corridor, square  (python3 look.py W H tag [touch])
from navlib import *
W_,H_,tag=int(sys.argv[1]),int(sys.argv[2]),sys.argv[3];tc=len(sys.argv)>4
def f(pg):
    pg.evaluate("W.setMode('ps3');W.tab('past');W.enter();document.getElementById('introgo').click();W.rpg.g.give('noodles',3)");pg.evaluate(STEP,5);pg.wait_for_timeout(6500)
    for n,p,k,y in(('tea','tea',2,3.1),('flat','home',1,2.6),('roof','roofB',2,.5),('passage','passage',2,0),('square','square',2,2.4),('lobby','lobbyC',1,1)):
        pg.evaluate("""([p,k,y])=>{const c=W.city(),q=c.places[p].npc[k],s=W.hero.p.S,o={x:q.x,z:q.z,y:q.y};for(let i=0;i<14;i++)c.stream({x:q.x,y:q.y,z:q.z});c.collide(o,.24);Object.assign(s,{x:o.x,z:o.z,y:q.y,gy:q.y,spd:0,yaw:q.yaw});W.cut();W.Cm.yaw=q.yaw+y;W.Cm.pitch=.1;for(let i=0;i<30;i++)W.step(.033);W.hud();W.render()}""",[p,k,y]);shot(pg,f'{tag}_{n}')
session(f,W_,H_,touch=tc)
