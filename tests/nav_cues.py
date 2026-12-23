from navlib import *
import json,sys,os,re
P=os.environ.get('PHONE');R=os.environ.get('STILL')
C={};src=''.join(open(('/tmp/nav/site/' if os.path.exists(f'/tmp/nav/site/{f}.js') else '../game/')+f+'.js').read()+'\n' for f in('story','story2','story3'))
for k in 'letter son meeting dark bell last note names windows'.split():
    m=re.search(r"stage:(\{fx:'%s'.*?\]\]\}|\{fx:'%s'.*?\]\],?\})"%(k,k),src);C[k]=m[1]
SUB={'dark':'ng','bell':'ng','names':'ng','windows':'ng'}
only=sys.argv[1:] or list(C)
def f(pg):
    J=pg.evaluate;J("W.setMode('ps3');W.tab('past');W.enter();document.getElementById('introgo').click()");J(STEP,3);pg.wait_for_timeout(500)
    if R:J("W.settings&&(W.settings.reducedMotion=true)")
    for k in only:
        cue=C[k];act=re.search(r"actor:'(\w+)'",cue)[1];a=SUB.get(k,act);cue=cue.replace(f"actor:'{act}'",f"actor:'{a}'").replace('once:true,','')
        J("""([a,k])=>{W.rpg.npcActive=()=>true;const n=W.npcs().find(n=>n.id==a),t=n.p.S,s=W.hero.p.S,c=W.city();n.p.root.visible=true;for(let i=0;i<12;i++)c.stream({x:t.x,y:t.y,z:t.z});const q={x:t.x+Math.sin(t.yaw)*1.25,z:t.z+Math.cos(t.yaw)*1.25,y:t.y};c.collide(q,.22);Object.assign(s,{x:q.x,z:q.z,y:t.y,gy:t.y,yaw:t.yaw+Math.PI});W.cut();W.hours.test.crowd(k=='meeting');if(k!='meeting')W.hours.settle(true);for(let i=0;i<(k=='meeting'?500:20);i++)W.step(.033)}""",[a,k])
        h0=J("W.rpg.state.hour");ok=J("(c)=>{const q=performance.now(),r=W.stage.play((0,eval)('('+c+')'));return[r,Math.round(performance.now()-q),W.stage.len]}",cue);print(k,ok)
        if not ok[0]:continue
        L=ok[2];t=0;names=[]
        for i,u in enumerate((.12,.3,.52,.68,.9)):
            J("(n)=>{for(let i=0;i<n;i++)W.step(.033);W.render()}",int((u*L-t)/.033));t=u*L;pg.wait_for_timeout(400 if i==0 else 60);shot(pg,f'c_{k}{i}')
        J("()=>{for(let i=0;i<150;i++)W.step(.033)}");print('  ended',not J("W.stage.on"),'npcs hold',J("W.npcs().filter(n=>n.p.hold).length"),'clock',J("W.rpg.state.hour")-h0>0)
session(f,*((390,780) if P else (900,560)),touch=bool(P))
