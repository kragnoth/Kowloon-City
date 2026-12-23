# Plays the real controls: finds a route on foot, then walks or runs it with the movement keys, stairs and bridges included.
from up import *
def f(pg):
    pg.evaluate("W.tab('past');W.enter();document.getElementById('introgo').click();W.rpg.npcActive=()=>true")
    for seed in (1987,77,9001):
        print(seed,pg.evaluate("""(seed)=>{W.build(seed);const c=W.city(),s=W.hero.p.S,G=.28,out=[];const kk=(x,y,z)=>Math.round(x/G)+','+Math.round(y/.7)+','+Math.round(z/G);
         const near=(x,y,z)=>{for(const h of c.houses){if(Math.hypot((h.x+.5)*2.8-x,(h.z+.5)*2.8-z)<14)for(let f=0;f<=h.h;f++)c.buildLevel(h,f)}};
         const route=(t)=>{const st=[{x:s.x,y:s.gy,z:s.z,p:null}],seen=new Set([kk(s.x,s.gy,s.z)]);let done=0;for(let i=0;i<st.length&&i<400000;i++){const n=st[i];if(Math.hypot(n.x-t.x,n.z-t.z)<1&&Math.abs(n.y-t.y)<.5){const r=[];for(let q=n;q;q=q.p)r.unshift(q);return r}
            if(i%400==0)near(n.x,n.y,n.z);for(let k=0;k<8;k++){const p={x:n.x+Math.cos(k*Math.PI/4)*G,y:n.y,z:n.z+Math.sin(k*Math.PI/4)*G};c.collide(p,.26);if(Math.hypot(p.x-n.x,p.z-n.z)>G*1.5)continue;const y=c.floorY(p.x,p.z,n.y);if(y===null)continue;const K=kk(p.x,y,p.z);if(seen.has(K))continue;seen.add(K);st.push({x:p.x,y,z:p.z,p:n})}}return null};
         for(const h of c.houses)for(let f=0;f<=h.h;f++)c.buildLevel(h,f);
         let run=0;for(const id of['lobbyA','home','A4','roofA','roofB','B4','C3','roofC','tea','passage']){const pl=c.places[id],n=pl.npc[0],r=route({x:n.x,y:n.y,z:n.z});if(!r){out.push(id+': NO ROUTE');continue}let i=0,t=0,stuck=0,mc=9;W.K.KeyW=1;W.K.ShiftLeft=run^=1;while(i<r.length-1&&t<4000){while(i<r.length-1&&Math.hypot(r[i].x-s.x,r[i].z-s.z)<.3&&Math.abs(r[i].y-s.gy)<.6)i++;W.Cm.yaw=Math.atan2(r[i].x-s.x,r[i].z-s.z)+Math.PI;const cc=Math.cos(Math.atan2(r[i].x-s.x,r[i].z-s.z)-s.yaw);W.K.KeyW=cc>.8?1:.2;W.K.ShiftLeft=run&&cc>.95&&i<r.length-6?1:0;W.Cm.drag=9;const ox=s.x,oz=s.z;W.step(.033);t++;mc=Math.min(mc,W.Cm.cur);if(Math.hypot(s.x-ox,s.z-oz)<.004){if(++stuck%40==0){i=Math.max(0,i-2)}}}W.K.KeyW=0;W.K.ShiftLeft=0;for(let q=0;q<10;q++)W.step(.033);
           out.push(id+(i>=r.length-1?' ok ':' FAILED at '+i+'/'+r.length+' '+[s.x,s.gy,s.z].map(v=>v.toFixed(1)))+' '+(t*.033).toFixed(0)+'s'+(run?' run':' walk')+' y='+s.gy.toFixed(1))}
         return out.join(' | ')}""",seed))
if __name__=='__main__':session2(f,480,300)
