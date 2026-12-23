# Stands the player in front of every story person and object and checks that the prompt appears and the window opens.
from up import *
def f(pg):
    pg.evaluate("W.tab('past');W.enter();document.getElementById('intro').style.display='none'")
    for seed in (1987,5,4242,31337):
        r=pg.evaluate("""(seed)=>{W.build(seed);const c=W.city(),s=W.hero.p.S,bad=[];let ok=0;const na=W.rpg.npcActive,oa=W.rpg.objActive;W.rpg.npcActive=()=>true;W.rpg.objActive=()=>true;
          const tryAt=(t,y,test,name)=>{for(let k=0;k<24;k++){const a=k*Math.PI/6,R=k<12?.95:1.35,q={x:t.x+Math.sin(a)*R,z:t.z+Math.cos(a)*R,y};for(let i=0;i<8;i++)c.stream({x:q.x,y:q.y,z:q.z});c.collide(q,.22);if(Math.hypot(q.x-t.x,q.z-t.z)>1.7)continue;const fy=c.floorY(q.x,q.z,y);if(fy===null||Math.abs(fy-y)>.5)continue;Object.assign(s,{x:q.x,z:q.z,y:fy,gy:fy,spd:0,yaw:Math.atan2(t.x-q.x,t.z-q.z)});for(let i=0;i<3;i++)W.step(.016);if(test(W.focus())){W.use();const o=W.rpg.isOpen();W.rpg.close();if(o){ok++;return}bad.push(name+' did not open');return}}bad.push(name+' no prompt')};
          for(const n of W.npcs().filter(n=>n.id))tryAt(n.p.S,n.p.S.y||0,f=>f===n,n.id);
          for(const p of W.props()){const pl=c.places[p.q.place];tryAt(p,pl.level*2.8,f=>f===p,'obj '+p.id)}
          W.rpg.npcActive=na;W.rpg.objActive=oa;return[seed,ok,bad.join(', ')||'all good']}""",seed);print(r)
if __name__=='__main__':session2(f,640,400)
