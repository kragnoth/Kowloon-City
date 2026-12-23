from navlib import *
import json
d=json.load(open('/tmp/nav/t/ls.json'));r=json.loads(d['walled.rpg'])
print('had hour',r.pop('hour',None),r.get('day'));r['day']=4
d['walled.rpg']=json.dumps(r)
if 'walled.pos' in d:
    p=json.loads(d['walled.pos']);p.pop('t',None);d['walled.pos']=json.dumps(p)
def f(pg):
    J=pg.evaluate;print('intro',J("document.getElementById('intro').style.display"),'maker',J("document.getElementById('maker')?.hidden"))
    b=[x.inner_text() for x in pg.query_selector_all('#intro button')];print(b);pg.click('#introgo')if pg.is_visible('#introgo')else None
    J(STEP,20);print('hour',J("[W.rpg.state.hour,W.rpg.state.day,W.hours.text(),W.busy()]"))
session(f,900,560,storage=json.dumps(d))
d['walled.pos']=json.dumps({'seed':1987,'x':5,'z':5,'y':0,'yaw':0,'t':{'h':'x','d':4}});r['hour']=None;d['walled.rpg']=json.dumps(r)
print('damaged');session(f,900,560,storage=json.dumps(d))
