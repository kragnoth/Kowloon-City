# Gives the bucket a way to find vendors in view: python3 tests/interact_people_patch.py <main.js>
import sys
f=sys.argv[1];s=open(f).read()
for a,b in (("function witness(h){","""// people on screen with nothing in between, for interact.js
function inView(){return targets().filter(t=>t.hit.kind=='npc'&&(!t.hit.n.id||rpg.npcActive(t.hit.n.id))).filter(t=>{eyeD.set(t.x,t.y+t.h*.8,t.z);const d=eyeD.distanceTo(cam.position);eyeA.copy(eyeD).project(cam);if(eyeA.z>1||abs(eyeA.x)>1||abs(eyeA.y)>1.2)return false;eyeD.sub(cam.position).normalize();return city.clear(eyeA.copy(cam.position),eyeD,d)>=d-.4}).map(t=>({...t.hit,reach:hypot(t.x-hero.p.S.x,t.z-hero.p.S.z),at:[t.x,t.y+t.h*.8,t.z]}))}
function witness(h){"""),("wear,seen:witness}","wear,seen:witness,people:inView}")):
    assert s.count(a)==1,(s.count(a),a);s=s.replace(a,b)
open(f,'w').write(s)
