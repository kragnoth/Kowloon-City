# Plays the first quest through the real interface: walks where the glowing arrows lead, presses E, picks replies with the number keys.
from navlib import *
import json
SEED=os.environ.get('SEED','1987');SH=os.environ.get('SHOTS')
WALK="""(max)=>{const s=W.hero.p.S,o={};let t=0,still=0,stuck=0;while(t<max&&!W.rpg.isOpen()){const r=W.route();if(!r)return'no route';const left=r.len-W.along(),f=W.focus(),g=r.target;if(f&&left<3&&(f.id==g.npc&&f.p||f.id==g.obj&&!f.p))return'at '+g.key;
 W.nav().posAt(r,Math.min(r.len,W.along()+(still>20?.35:.6)),o);const want=Math.atan2(o.x-s.x,o.z-s.z),c=Math.cos(want-s.yaw);W.Cm.yaw=want+Math.PI;W.Cm.drag=9;W.K.KeyW=c>.7?1:.2;W.K.ShiftLeft=c>.95&&left>3?1:0;if(left<.5){W.K.KeyW=0;const y=Math.atan2(g.x-s.x,g.z-s.z);W.K.KeyW=.15;W.Cm.yaw=y+Math.PI}const x=s.x,z=s.z;W.step(.033);t++;if(Math.hypot(s.x-x,s.z-z)<.004){still++;stuck++}else still=0;if(window.EV&&t%window.EV==0){window.LOG.push(document.querySelector('.say').textContent+' '+document.querySelector('.next em').textContent)}}
 W.K.KeyW=W.K.ShiftLeft=0;return 'timeout '+JSON.stringify([s.x,s.gy,s.z,W.along(),W.route()?.len,W.route()?.target.key,W.focus()?.id])}"""
def f(pg):
    pg.evaluate("s=>{localStorage.setItem('walled.seed',s)}",SEED);pg.evaluate("s=>W.build(+s)",SEED)
    if SH:pg.evaluate("W.setMode('ps3')")
    for _ in range(4):pg.click('#go')
    pg.click('#introgo');pg.evaluate(STEP,3);pg.evaluate("window.EV=20;window.LOG=[]");n=0
    for leg in range(60):
        r=pg.evaluate(WALK,4000);log=pg.evaluate("(()=>{const l=LOG.filter((x,i,a)=>!i||x.replace(/ \\d+ m$/,'')!=a[i-1].replace(/ \\d+ m$/,''));LOG=[];return l})()");st=pg.evaluate("[W.rpg.g.stage('water'),W.rpg.objective()?.title]")
        if r.startswith('timeout'):print(pg.evaluate("JSON.stringify([W.busy(),W.rpg.isOpen(),W.aims().map(a=>a.key),W.rpg.objective(),W.plan()?.target.key,W.rpg.quests().map(q=>[q.id,q.stage,q.tracked,q.done])])"))
        print('      said',' / '.join(PATH_)[-400:]);PATH_.clear();print(leg,st,r,'|',' > '.join(log)[:700])
        if not r.startswith('at'):break
        pg.evaluate("W.K.KeyW=0;W.K.ShiftLeft=0;W.hud();W.render()")
        if SH:shot(pg,f'play{leg}')
        pg.keyboard.press('e');who=r[3:];a0=pg.evaluate('W.aims()[0]?.key+W.aims().length')
        for k in range(30):
            if not pg.evaluate("W.rpg.isOpen()"):break
            for _ in range(40):
                if not pg.evaluate('W.stage.on'):break
                pg.evaluate('W.step(.033)') or pg.wait_for_timeout(40);SEEN.add(who);pg.evaluate('W.stage.skip()')
            # prefer replies that move things on; then the first fresh topic that matters
            c=pg.evaluate("""([who,used])=>{const w=W.rpg.el(),q=[...w.querySelectorAll('.rpg-replies button:not(:disabled)')].filter(b=>b.offsetParent),pref=/sell the well|Sleep until|The meeting|Call the vote|Speak from|offer|contract|Speak|sale|sell|Goldwell plan|Close the meeting|Which is it|follow the pipe|go down|where he wrote|book|weeks|Listen|Lift|Look|pump|repair|ring the bell|call|Call|Why|Yes|read|Read/;
              const t=[...w.querySelectorAll('.rpg-topics button:not(:disabled)')].filter(b=>b.offsetParent);let l=q.length?q:t;l=l.filter(b=>(!used.includes(b.textContent)||/The meeting/.test(b.textContent)&&used.at(-1)!=b.textContent)&&!/Persuade|Buy and sell/.test(b.textContent));if(!l.length)return null;const b=l.find(b=>/sell|Goldwell offer|the truck/i.test(b.textContent))||l.find(b=>pref.test(b.textContent))||l[0];return[b.dataset.n,b.textContent]}""",[who,USED.setdefault(who+str(leg) if who in('ng','@bed') or leg>9 else who,[])])
            if not c:break
            PATH_.append(c[1]);USED[who+str(leg) if who in('ng','@bed') or leg>9 else who].append(c[1]);pg.keyboard.press(c[0]);n+=1
            if pg.evaluate("W.rpg.g.stage('water')")!=st[0] or pg.evaluate('W.aims()[0]?.key+W.aims().length')!=a0:break
        for _ in range(4):
            if pg.evaluate('W.rpg.isOpen()'):pg.wait_for_timeout(300);pg.keyboard.press('Escape')
        pg.evaluate('W.step(.033)')
        if pg.evaluate("W.rpg.g.stage('water')")>=100:pg.keyboard.press('Escape');pg.evaluate(STEP,30);pg.wait_for_timeout(300);pg.evaluate(STEP,30);print(pg.evaluate("[W.busy(),W.rpg.quests().filter(q=>q.tracked).map(q=>q.id+q.done)]"),'quest finished, now following',pg.evaluate("document.querySelector('#track .q').textContent"));break
SEEN=set();USED={};PATH_=[]
session(f,900,540)
