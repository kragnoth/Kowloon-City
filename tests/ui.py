from up import *
def g(pg):
    pg.wait_for_timeout(300)
    pg.goto('about:blank');pg.goto('http://127.0.0.1:8140/');pg.wait_for_function("document.getElementById('msg').style.display=='none'",timeout=60000);pg.wait_for_timeout(1500)
    n=[]
    def s(k):pg.screenshot(path=f'/tmp/u{k}.png');n.append(f'/tmp/u{k}.png')
    s(0);pg.click('text=Female');pg.wait_for_timeout(1500);s(1);[pg.click('#go') for _ in range(4)];pg.wait_for_timeout(600);s(2);pg.click('#introgo');pg.wait_for_timeout(2500);s(3)
    a=Image.open(n[0]);W,H=a.size;im=Image.new('RGB',(W*2,H*2))
    for i,p in enumerate(n):im.paste(Image.open(p).convert('RGB'),(i%2*W,i//2*H))
    im.save('../u.png')
if __name__=='__main__':session2(g,1200,720)
