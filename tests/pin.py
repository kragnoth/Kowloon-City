from up import *
def f(pg):
    print(pg.evaluate("""()=>{W.tab('past');W.enter();document.getElementById('introgo').click();W.build(1987);const c=W.city(),s=W.hero.p.S;Object.assign(s,{x:49.3,z:45.3,y:0,gy:0,spd:0});for(let i=0;i<6;i++)c.stream({x:s.x,y:0,z:s.z});W.step(.03);const near=W.npcs().map(n=>[n.id||n.job,(n.p.S.x-49.3).toFixed(2),(n.p.S.z-45.3).toFixed(2),(n.p.S.y||0).toFixed(1),n.room]).filter(a=>Math.hypot(a[1],a[2])<2);
     const mv=[];for(let k=0;k<8;k++){Object.assign(s,{x:49.3,z:45.3,gy:0,y:0,spd:1.4});W.Cm.yaw=k*Math.PI/4;W.Cm.drag=9;W.K.KeyW=1;for(let i=0;i<30;i++)W.step(.03);W.K.KeyW=0;mv.push([(s.x-49.3).toFixed(2),(s.z-45.3).toFixed(2)].join(','))}
     return JSON.stringify({cell:[49.3/2.8,45.3/2.8],near,mv,sp:c.space(49.3,.1,45.3),houses:c.houses.filter(h=>Math.abs(h.x-17)<3&&Math.abs(h.z-16)<3).map(h=>[h.name,h.x,h.z,h.d]),sq:c.sq,places:Object.values(c.places).filter(p=>Math.hypot(p.c[0]-49.3,p.c[2]-45.3)<4).map(p=>[p.id,p.level])})}"""))
session2(f,480,300)
