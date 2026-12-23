from shot import *
def f(pg):
    print(pg.evaluate("""(()=>{W.enter();const out={};for(const seed of [1987,5,4242]){W.build(seed);const c=W.city(),s=W.hero.p.S;let bad=[];W.npcs().length=0;
     for(const r of c.rooms){const q=r.F.at(1.4,0,.9);s.x=q[0];s.z=q[2];s.spd=0;W.Cm.yaw=Math.atan2(r.nx,r.nz);W.K.KeyW=1;W.Cm.drag=99;for(let i=0;i<45;i++)W.step(.03);W.K.KeyW=0;if(c.region(s.x,s.z)!==r.id)bad.push([r.id,r.kind,c.region(s.x,s.z)])}
     out[seed]=[c.rooms.length,bad.length,JSON.stringify(bad.slice(0,6)),c.open.length]}return out})()"""))
session(f,640,360)
def g(pg):
    pg.goto('about:blank');pg.goto('http://127.0.0.1:8123/');pg.wait_for_function("document.getElementById('msg').style.display=='none'");pg.wait_for_timeout(2500);pg.screenshot(path='../u1.png')
    pg.click('#go');pg.keyboard.down('w');pg.wait_for_timeout(5000);pg.screenshot(path='../u2.png');pg.keyboard.up('w')
session(g,1200,720)
def h(pg):
    pg.goto('about:blank');pg.goto('http://127.0.0.1:8123/');pg.wait_for_function("document.getElementById('msg').style.display=='none'");pg.wait_for_timeout(2500);pg.screenshot(path='../u3.png');pg.click('#go');pg.wait_for_timeout(2000);pg.screenshot(path='../u4.png')
session(h,390,720)
a=Image.new('RGB',(2400+780,720))
for n,x in(('u1',0),('u2',1200),('u3',2400),('u4',2790)):a.paste(Image.open(f'../{n}.png').convert('RGB'),(x,0))
a.save('../u.png')
