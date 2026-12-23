from up import *
def g(pg):
    n=[]
    def s():p=f'/tmp/v{len(n)}.png';pg.screenshot(path=p);n.append(p)
    near="""(id)=>{const c=W.city(),s=W.hero.p.S,n=W.npcs().find(n=>n.id==id),t=n.p.S;for(let i=0;i<10;i++)c.stream({x:t.x,y:t.y,z:t.z});const q={x:t.x+Math.sin(t.yaw)*1.15,z:t.z+Math.cos(t.yaw)*1.15,y:t.y};c.collide(q,.22);Object.assign(s,{x:q.x,z:q.z,y:t.y,gy:t.y,spd:0,yaw:t.yaw+Math.PI});W.Cm.yaw=t.yaw+.35;W.Cm.pitch=.12;W.Cm.dist=2.2;W.setMode('ps3');for(let i=0;i<30;i++)W.step(.03);W.render()}"""
    fr="()=>{for(let i=0;i<25;i++)W.step(.03);W.render()}"
    pg.evaluate("W.tab('past');W.enter();document.getElementById('introgo').click()")
    for who in('kwok','lau','mak'):
        pg.evaluate(near,who);s();pg.evaluate("W.use()");pg.evaluate(fr);pg.wait_for_timeout(200);s();pg.keyboard.press('Escape')
    pg.evaluate("W.rpg.openJournal()");pg.evaluate(fr);s();pg.keyboard.press('Escape');pg.evaluate("W.rpg.openBag()");pg.evaluate(fr);s()
    im=Image.new('RGB',(1200*2,720*4))
    for i,p in enumerate(n):im.paste(Image.open(p).convert('RGB'),(i%2*1200,i//2*720))
    im.resize((1800,2160)).save('../v.png')
if __name__=='__main__':session2(g,1200,720)
