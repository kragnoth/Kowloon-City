# the merged world: click-to-walk, doors, stairs, verb ring, bucket, one bag, counter, focus and keys
from navlib import *
def f(pg):
    J=pg.evaluate;bad=[]
    def chk(n,v,x=''):print(('ok   ' if v else 'FAIL ')+n,'' if v else x);v or bad.append(n)
    run=lambda n=60:J(STEP,n)
    J("W.setMode('ps3');W.tab('past');W.enter();document.getElementById('introgo').click();W.rpg.g.give('bucket');W.rpg.g.earn(100)");run(10)
    until="(n)=>{for(let i=0;i<n&&W.auto();i++)W.step(.033);W.render();const s=W.hero.p.S;return[W.auto()?1:0,s.x,s.gy,s.z,W.room_()]}"
    go="""(id)=>{const c=W.city(),p=c.places[id],s=W.hero.p.S;Object.assign(s,{x:p.npc[2].x,z:p.npc[2].z,y:p.npc[2].y,gy:p.npc[2].y,spd:0});for(let i=0;i<10;i++)c.stream({x:s.x,y:s.gy,z:s.z});W.cut();for(let i=0;i<5;i++)W.step(.033)}"""
    r=J("W.city().places.tea.space");ok=J("r=>W.ix.run('use',{kind:'door',room:r,open:true,reach:9,at:[...W.city().places.tea.at]})",r);a=J(until,1500);chk('door: walk in from afar',a[4]==r,[ok,a]);
    J("r=>W.ix.run('use',{kind:'door',room:r,open:true,reach:1,at:[...W.city().places.tea.at]})",r);a=J(until,900);chk('door: walk out again',a[4]!=r,a)
    J("()=>{const h=W.city().houses.find(h=>h.place=='A');W.ix.run('use',{kind:'door',house:h.i,open:true,reach:9,at:h.SF.at(1.4,0,2.8)})}");a=J(until,1500);chk('house door',a[4]>=100000 and a[2]<.1,a)
    J("()=>{const h=W.city().houses.find(h=>h.place=='A');W.ix.run('walk',{kind:'stairs',level:0,reach:3,at:h.SF.at(.7,.5,-1)})}");a=J(until,900);chk('stairs up',abs(a[2]-2.8)<.2,a)
    J("()=>{const h=W.city().houses.find(h=>h.place=='A'),p=h.SF.at(2.1,0,-1);p[1]=2;W.ix.run('walk',{kind:'stairs',level:0,reach:3,at:p})}");a=J(until,900);chk('stairs down',abs(a[2])<.2,a)
    J(go,'square');J("()=>{const p=W.city().places.square.c;W.walkTo({kind:'floor',at:[p[0]+3,0,p[2]-1]})}");a=J(until,600);chk('walk to a spot',a[0]==0,a)
    J("()=>{const n=W.npcs().find(n=>n.id=='bing');W.ix.run('talk',{kind:'npc',n,reach:9})}");J(until,900);chk('walk over and talk',J("W.rpg.isOpen()&&document.querySelector('.rpg-win h2').textContent=='Ho Bing'"));shot(pg,'w_talk');pg.keyboard.press('Escape');run(20)
    # ring by key
    J("W.ring()");chk('ring',J("W.ix.isOpen()&&W.busy()"));pg.wait_for_timeout(250);J("W.render()");shot(pg,'w_ring');pg.keyboard.press('Escape');chk('ring closes',not J("W.busy()"))
    # bucket
    J("()=>{W.bag.select(W.bag.slots.findIndex(s=>s&&s.id=='bucket'));for(const n of W.npcs())if(!n.id)n.p.S.x+=200;const n=W.npcs().find(n=>n.id=='wan'),t=n.p.S,c=W.city(),s=W.hero.p.S;for(let i=0;i<10;i++)c.stream({x:t.x,y:0,z:t.z});const q={x:t.x+Math.sin(t.yaw)*1.5,z:t.z+Math.cos(t.yaw)*1.5,y:0};c.collide(q,.22);Object.assign(s,{x:q.x,z:q.z,yaw:t.yaw+Math.PI});W.cut();W.Cm.yaw=t.yaw+.5;for(let i=0;i<20;i++)W.step(.03)}")
    r=J("()=>{const n=W.npcs().find(n=>n.id=='wan'),r=W.ix.run('item',{kind:'npc',n,reach:1.5},'bucket');for(let i=0;i<10;i++)W.step(.03);W.render();return[r.bucket,r.caught,!!n.p.hat3]}");chk('bucket on',r[0] and r[2],r);shot(pg,'w_bucket')
    r=J("()=>{const n=W.npcs().find(n=>n.id=='wan');const t=W.ix.run('take',{kind:'npc',n,reach:1.5});return[t.took,!!W.ix.bucket()]}");chk('pocket',r[0],r);J("W.use(W.npcs().find(n=>n.id=='wan'))");chk('bucket off when talking',J("!W.npcs().find(n=>n.id=='wan').p.hat3"));pg.keyboard.press('Escape');run(5)
    # one bag
    J("document.getElementById('c').focus()");pg.keyboard.press('b');chk('bag key',J("W.bag.isOpen()&&W.busy()"));J("W.render()");shot(pg,'w_bag');pg.keyboard.press('b');chk('bag shuts',not J("W.busy()"))
    pg.keyboard.press('Tab');pg.click('[data-tab=bag]');chk('menu tab opens the same bag',J("W.bag.isOpen()&&!W.rpg.isOpen()"));pg.keyboard.press('Escape');chk('focus back',J("document.activeElement.id=='c'&&!W.busy()"))
    J("W.use(W.npcs().find(n=>n.id=='wan'))");pg.click('[data-k="~shop"]');m=J("W.rpg.g.money");pg.dblclick('.wc-stock [data-id=torch]');chk('counter buys',J("W.rpg.g.has('torch')") and J("W.rpg.g.money")<m);pg.keyboard.press('Escape');chk('counter shuts',not J("W.busy()"))
    pg.keyboard.press('3');chk('number keys',J("W.bag.selected()")==2)
    print('bad:',bad)
session(f,1200,720)
