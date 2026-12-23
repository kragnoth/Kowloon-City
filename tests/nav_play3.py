# Plays the first quest through the real interface: walks where the glowing arrows lead, presses E, picks replies with the number keys.
from navlib import *
import json
SEED=os.environ.get('SEED','1987');SH=os.environ.get('SHOTS')
WALK="""(max)=>{const s=W.hero.p.S,o={};let t=0,still=0,stuck=0;while(t<max&&!W.rpg.isOpen()){const r=W.route();if(!r)return'no route';const left=r.len-W.along(),f=W.focus(),g=r.target;if(f&&left<3&&(f.id==g.npc&&f.p||f.id==g.obj&&!f.p))return'at '+g.key;
 W.nav().posAt(r,Math.min(r.len,W.along()+(still>20?.35:.6)),o);const want=Math.atan2(o.x-s.x,o.z-s.z),c=Math.cos(want-s.yaw);W.Cm.yaw=want+Math.PI;W.Cm.drag=9;W.K.KeyW=c>.7?1:.2;W.K.ShiftLeft=c>.95&&left>3?1:0;if(left<.5){W.K.KeyW=0;const y=Math.atan2(g.x-s.x,g.z-s.z);W.K.KeyW=.15;W.Cm.yaw=y+Math.PI}const x=s.x,z=s.z;W.step(.033);t++;if(Math.hypot(s.x-x,s.z-z)<.004){still++;stuck++}else still=0;if(window.EV&&t%window.EV==0){window.LOG.push(document.querySelector('.say').textContent+' '+document.querySelector('.next em').textContent)}}
 W.K.KeyW=W.K.ShiftLeft=0;return 'timeout '+JSON.stringify([s.x,s.gy,s.z,W.along(),W.route()?.len,W.route()?.target.key,W.focus()?.id])}"""
def boot(pg):
    pg.reload();pg.wait_for_function("document.getElementById('msg').style.display=='none'",timeout=90000)
def life(pg,use,end):
    pg.evaluate("e=>W.family.jump('ended',{end:e})",end) if end else pg.evaluate("W.family.jump('ended')")
    pg.evaluate("W.rpg.openTab('family')");go=lambda:use(pg,'.go')
    go();go();use(pg,'.fam-foot button:nth-child(2)');pg.wait_for_timeout(300);pg.evaluate('for(let i=0;i<14;i++)W.step(.033);W.stage.skip();W.step(.033)');pg.wait_for_timeout(200)
    while pg.evaluate("document.querySelector('.fam-foot .go').textContent")!='Clear the plates':go()
    for _ in range(40):
        if not pg.evaluate('W.stage.on'):break
        pg.wait_for_timeout(300);pg.evaluate('W.stage.skip();W.step(.033)')
    go()
    boot(pg);assert pg.evaluate("W.family.stage()")=='keep';pg.evaluate("W.enter();W.rpg.openTab('family')");go()
    use(pg,'.fam-thing button');go();go();go()
    pg.wait_for_function("(b=>b&&!b.disabled)(document.querySelector('.fam-foot .go:not([hidden])'))",timeout=60000)
    while pg.evaluate("document.querySelector('.fam-foot .go:not([hidden])').textContent")!='Step inside':go();pg.wait_for_timeout(300)
    pg.wait_for_function("!document.querySelector('.fam-foot .go').disabled",timeout=60000);go()
    pg.evaluate(STEP,5);assert not pg.evaluate("W.busy()")

def f(pg):
    J=pg.evaluate;pg.evaluate("s=>{localStorage.setItem('walled.seed',s);W.build(+s)}",SEED)
    for _ in range(4):pg.click('#go')
    pg.click('#introgo');J(STEP,3);U=lambda pg,s:pg.locator(s).first.click();life(pg,U,110);life(pg,U,100);print('third life:',J("[W.rpg.state.gen,W.rpg.state.story,W.rpg.objective()?.title,W.look().name]"))
    J("window.EV=20;window.LOG=[]");used={}
    for leg in range(45):
        r=pg.evaluate(WALK,9000);o=J("(()=>{const o=W.rpg.objective();return[o?.quest,o&&W.rpg.g.stage(o.quest)]})()");log=J("(()=>{const l=LOG.filter((x,i,a)=>!i||x.replace(/ \\d+ m$/,'')!=a[i-1].replace(/ \\d+ m$/,''));LOG=[];return l})()")
        print(leg,o,r,'|',' > '.join(log)[:200])
        if not r.startswith('at'):break
        a0=J("W.aims().map(a=>a.key).join()");pg.keyboard.press('e');who=r[3:];said=[]
        for k in range(20):
            if not J("W.rpg.isOpen()"):break
            for _ in range(40):
                if not J('W.stage.on'):break
                J('W.step(.033)');pg.wait_for_timeout(40);SEEN.add(who);J('W.stage.skip()')
            c=pg.evaluate("""([who,used])=>{const w=W.rpg.el(),n=W.story.npcs[who],q=[...w.querySelectorAll('.rpg-replies button:not(:disabled)')],qk=new Set((n?.topics||[]).filter(t=>t.q).map(t=>t.id));if(q.length){const l=q.filter(b=>!/Not yet|changed my mind|Until tomorrow|think about|come back|never mind|^.What do I still need|^.Wait/i.test(b.textContent)&&!used.includes(b.textContent)),b=q.find(b=>/^.Write/.test(b.textContent))||q.find(b=>/Light the stove|Go home, sleep|Sleep until|peaceful|nine seconds|every light/.test(b.textContent))||l[0]||q.at(-1);return[b.dataset.n,b.textContent]}
              const t=[...w.querySelectorAll('.rpg-topics button:not(:disabled)')].filter(b=>!/Persuade|Buy and sell/.test(b.textContent)),l=[...t.filter(b=>qk.has(b.dataset.k)&&used.filter(x=>x==b.textContent).length<3),...t.filter(b=>!qk.has(b.dataset.k)&&!used.includes(b.textContent))];return l.length?[l[0].dataset.n,l[0].textContent,l[0].dataset.k]:null}""",[who,used.setdefault(who,[])])
            if not c:break
            used[who].append(c[1]);said.append(c[1][:60])
            if c[0]:pg.keyboard.press(c[0])
            else:pg.locator(f'[data-k="{c[2]}"]').click()
            if J("W.rpg.g.stage('th_order')")>=100 or J("W.aims().map(a=>a.key).join()")!=a0:break
        print('      said',' / '.join(said)[:420])
        for _ in range(4):
            if J('W.rpg.isOpen()'):pg.wait_for_timeout(300);pg.keyboard.press('Escape')
        J('W.step(.033)')
        if J("W.rpg.g.stage('th_order')")>=100:J("W.hud()");print('third story finished:',J("[W.rpg.g.stage('th_order'),document.querySelector('#track .q').textContent]"));break
SEEN=set()
session(f,900,540)
