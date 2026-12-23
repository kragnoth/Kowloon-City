from navlib import *
import json,time
def f(pg):
    J=pg.evaluate
    J("W.setMode('ps3');W.tab('past');W.enter();document.getElementById('introgo').click()");J(STEP,3);pg.wait_for_timeout(500)
    # cost with and without tick, median of render+step
    print('cost',J("""()=>{const m=a=>a.sort((x,y)=>x-y)[a.length>>1].toFixed(2),a=[],b=[],t=[];for(let i=0;i<200;i++){let q=performance.now();W.step(.033);a.push(performance.now()-q);q=performance.now();W.hours.tick(0,true);t.push(performance.now()-q)}return'step '+m(a)+' max '+Math.max(...a).toFixed(1)+' tick '+m(t)}"""))
    n0=J("W.npcs().length")
    J("""()=>{const c=W.city(),p=c.places.square.npc[0],s=W.hero.p.S;Object.assign(s,{x:c.spawn[0],z:c.spawn[1],y:0,gy:0});W.cut();W.hours.test.crowd(true)}""")
    for k in range(4):
        J("(n)=>{for(let i=0;i<n;i++)W.step(.033)}",300);print('meet',J("({n:W.npcs().length,walk:W.hours.test.c?.walk.length,lean:W.hours.test.c?.lean.length,there:W.hours.test.c?.walk.filter(n=>!n.rt?.length).length})"))
    J("""()=>{const p=W.city().places.square.npc[0],s=W.hero.p.S;W.Cm.yaw=Math.atan2(s.x-p.x,s.z-p.z);W.cut();for(let i=0;i<8;i++)W.step(.033);W.render()}""");shot(pg,'meet1')
    print('cost crowd',J("()=>{const a=[];for(let i=0;i<150;i++){const q=performance.now();W.step(.033);a.push(performance.now()-q)}a.sort((x,y)=>x-y);return[a[75],a[142],a[149]].map(x=>x.toFixed(2)).join(' ')}"))
    J("W.hours.test.crowd(false)")
    for k in range(8):
        J("(k)=>{W.Cm.yaw+=1.3;for(let i=0;i<300;i++)W.step(.033)}",k)
        print('leave',J("({n:W.npcs().length,walk:W.hours.test.c?.walk.length,lean:W.hours.test.c?.lean.length})"))
    print('before',n0)
    # staged scene: does the clock stop?
    print(J("""()=>{const h=W.rpg.state.hour;const c=Object.entries(W.story.npcs).flatMap(([id,n])=>Object.values(n.nodes||{}).filter(x=>x.cue||x.scene||x.stage).map(x=>[id,x.cue||x.scene||x.stage]));return JSON.stringify(c.slice(0,3))}"""))
    print(J("""()=>{const n=W.npcs().find(n=>n.id=='mok'),a=W.rpg.state.hour;const r=W.stage.play({fx:'jet',actor:'mok',clip:'solo'});const on0=W.stage.on;for(let i=0;i<200;i++)W.step(.033);return JSON.stringify({on0,busy:W.busy(),d:W.rpg.state.hour-a})}"""))
session(f,900,560)
def g(pg):
    J=pg.evaluate
    J("W.tab('past');W.enter();document.getElementById('introgo').click()");J(STEP,40);pg.wait_for_timeout(300)
    J("W.rpg.save?.()");d=J("JSON.stringify(Object.fromEntries(Object.keys(localStorage).map(k=>[k,localStorage.getItem(k)])))");open('/tmp/nav/t/ls.json','w').write(d);print({k:v[:160] for k,v in json.loads(d).items()})
session(g,900,560)
