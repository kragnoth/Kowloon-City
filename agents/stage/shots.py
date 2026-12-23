import sys,json;sys.path.insert(0,'/tmp/ctl')
from up import *
W=int(next((a[2:] for a in sys.argv if a.startswith('w=')),960));H=int(next((a[2:] for a in sys.argv if a.startswith('h=')),540));sd=next((a[5:] for a in sys.argv if a.startswith('seed=')),'1987');red='still' in sys.argv
SC={'jet':[1.6,4,8.5,10.5,12.7,15,19.8,22],'plate':[.6,2.5,4,5.2,6.5,8.5],'kite':[1,3,5,6.5,8,9.6],'tap':[.5,1.8,3.2,4.2,5.5,6.8],'table':[.5,3,5.5,6.5,9,10.8]}
which=[a for a in sys.argv[1:] if a in SC] or list(SC)
GO="""(id)=>{const c=W.city(),n=W.npcs().find(n=>n.id==id),s=W.hero.p.S;const q=n?n.p.S:(()=>{const o=c.places.home.obj[1].surf;return{x:o.x,z:o.z,y:c.places.home.level*2.8,yaw:o.yaw}})();const k={x:q.x+Math.sin(q.yaw)*1.1,z:q.z+Math.cos(q.yaw)*1.1,y:q.y||0};for(let i=0;i<14;i++)c.stream({x:q.x,y:q.y||0,z:q.z});c.collide(k,.22);Object.assign(s,{x:k.x,z:k.z,y:k.y,gy:k.y,spd:0});for(let i=0;i<14;i++)c.stream({x:s.x,y:s.gy,z:s.z});W.cut();for(let i=0;i<12;i++)W.step(.033)}"""
def f(pg):
    pg.evaluate("W.tab('past');W.enter();document.getElementById('introgo')?.click()")
    if sd!='1987': pg.evaluate(f"W.build({sd})")
    if red: pg.evaluate("W.setOpt('reducedMotion',true)")
    for k in which:
        id={'jet':'mok','plate':'yip','kite':'kayan'}.get(k)
        pg.evaluate(GO,id)
        # through the real story nodes where that can be done in one step
        r=pg.evaluate("""([k,id])=>{const g=W.rpg.g;try{if(id){W.use(W.npcs().find(n=>n.id==id));const N=W.story.npcs[id].nodes,q=N[{jet:'yes',plate:'garlic',kite:'kiteback'}[k]].stage;const t0=performance.now(),z=W.rpg.stage(q);return z+' setup '+Math.round(performance.now()-t0)+'ms'}if(k=='tap'){for(const s of[10,100])g.setStage('water',s);W.rpg.examine('kettle');return W.stage.on}W.family.jump('table',{end:100});return W.stage.on||'opened '+W.rpg.stage({fx:'table'})}catch(e){return String(e)}}""",[k,id])
        pos0=pg.evaluate("JSON.stringify(W.npcs().filter(n=>n.id=='mok'||n.id=='kayan').map(n=>[n.p.auto,W.city().places.roofC.npc[1].x]))");ims=[];t=0;caps=[];ins=0;cost=0
        for T in ([1,4] if red else SC[k]):
            n=round((T-t)/.05);t+=n*.05
            x=pg.evaluate("(n)=>{let b=0;const q=performance.now();for(let i=0;i<n;i++){W.step(.05);const p=W.ctl.cam.position;if(W.city().space(p.x,p.y,p.z)==-2)b++}return[b,(performance.now()-q)/n,W.stage.on,W.stage.caption]}",n);ins+=x[0];cost=max(cost,x[1]);caps.append(x[3])
            ims.append(grab(pg,"").resize((480,270) if W>H else (270,480)))
        sheet(ims,4 if len(ims)>4 else 2,f'/tmp/ctl/st_{k}.png')
        if k=='jet' and not red: pg.screenshot(path='/tmp/ctl/st_dom.png')
        e=pg.evaluate("()=>{for(let i=0;i<40;i++)W.step(.05);const l=document.querySelector('.rpg-layer');return[W.stage.on,W.rpg.isOpen(),l.className,document.activeElement.textContent.slice(0,30)]}")
        if k=='kite' and not red:
            pg.evaluate("W.rpg.stage({fx:'kite',actor:'kayan'});W.step(.05)");pg.wait_for_timeout(400);p0=pg.evaluate("W.stage.on");pg.keyboard.press('Space');print('skip by key',p0,'->',pg.evaluate("[W.stage.on,W.rpg.isOpen(),W.npcs().filter(n=>!n.p.root.parent).length]"))
        print(k,'played',r,'inside',ins,'ms/step',round(cost,1),'caps',list(dict.fromkeys(caps)),'after',e,'home',pg.evaluate("['mok','kayan'].every(id=>{const n=W.npcs().find(n=>n.id==id),q=W.story.npcs[id],s=W.city().places[q.place].npc[q.slot||0];return Math.hypot(n.p.S.x-s.x,n.p.S.z-s.z)<.01&&!n.p.hold})"),flush=True)
        pg.evaluate("W.rpg.close();for(let i=0;i<5;i++)W.step(.05)")
session2(f,W,H)
