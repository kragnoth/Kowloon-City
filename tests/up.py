from lead_shot import *
import os
FX='../tests/rpg_fixture.js'
def boot(pg):
    if not os.path.exists('../game/story.js'):
        pg.route('**/story.js',lambda r:r.fulfill(body=open(FX).read(),content_type='text/javascript'))
def f(pg):
    o=[]
    def shot(pos,yaw,pitch,dist,mode='ps3',n=25,walk=0):
        o.append(grab(pg,f"const c=W.city(),s=W.hero.p.S,p=({pos});W.setMode('{mode}');Object.assign(s,{{x:p[0],y:p[1],gy:p[1],z:p[2],spd:0}});W.Cm.yaw={yaw};W.Cm.pitch={pitch};W.Cm.dist={dist};for(let i=0;i<8;i++)c.stream({{x:s.x,y:s.gy,z:s.z}});W.Cm.cur=.5;W.K.KeyW={walk};for(let i=0;i<{n};i++)W.step(.03);W.K.KeyW=0").resize((960,540)))
    pg.evaluate("W.tab('past');W.enter();document.getElementById('intro').style.display='none'")
    A="const h=c.houses.find(h=>h.place=='A')"
    P=lambda e:f"(()=>{{const h=c.houses.find(h=>h.place=='A');return {e}}})()"
    yo=lambda e:f"(()=>{{const c=W.city(),h=c.houses.find(h=>h.place=='A');return {e}}})()"
    fx="Math.atan2(h.SF.nx,h.SF.nz)"
    shot(P("[h.SF.at(1.4,0,5.0)[0],0,h.SF.at(1.4,0,5.0)[2]]"),yo(fx),-.05,2.7)       # house front
    shot(P("h.SF.at(.7,0,1.8)"),yo(fx),.12,2.4)                                         # lobby facing stairs
    shot(P("h.SF.at(.7,0,.4)"),yo(fx),.25,2.4,n=34,walk=1)                              # climbing
    shot(P("[h.SF.at(1.4,0,1.4)[0],2.8,h.SF.at(1.4,0,1.4)[2]]"),yo(fx+"+Math.PI/2*(h.cor.length>1?1:1)"),.12,2.6) # corridor 1/F
    shot(P("[c.places.home.c[0],5.6,c.places.home.c[2]]"),yo(fx),.2,2.4)               # flat
    shot(P("[c.places.roofA.at[0],h.h*2.8,c.places.roofA.at[2]]"),yo(fx+"+2.6"),.12,3.6)
    shot(P("(()=>{const b=[...new Set(c.bridge.values())].filter(b=>b.h0==b.h1)[3];return[(b.x+.5)*2.8,b.h0*2.8,(b.z+.5)*2.8]})()"),"(()=>{const b=[...new Set(W.city().bridge.values())].filter(b=>b.h0==b.h1)[3];return b.ax?0:Math.PI/2})()",.25,3.6)
    shot(P("[c.places.roofB.at[0],c.places.roofB.at[1],c.places.roofB.at[2]]"),1.0,.35,5)
    sheet(o,2,'../b.png');print(pg.evaluate("JSON.stringify(W.info())"))
def session2(fn,w,h):
    import lead_shot as L
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);pg=b.new_page(viewport={'width':w,'height':h})
        pg.on('console',lambda m:print(m.type,m.text[:600]) if 'Driver' not in m.text and 'ERR_FAILED' not in m.text else 0);pg.on('pageerror',lambda e:print('ERR',e))
        js=open('../three_pkg/build/three.module.js').read()
        pg.route('**/*three.module.js',lambda r:r.fulfill(body=js,content_type='text/javascript'));pg.route('**/fonts.g*/**',lambda r:r.abort());boot(pg)
        pg.goto('http://127.0.0.1:8140/#test');pg.wait_for_function('window.W',timeout=60000);fn(pg);b.close()
if __name__=='__main__':session2(f,1280,720)
