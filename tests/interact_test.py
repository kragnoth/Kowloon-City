# Tests and screenshots for bag.js and interact.js. Run: python3 tests/interact_test.py  (port 8138, pictures in /tmp/ix)
import http.server,threading,functools,glob,os,sys,random,json
from playwright.sync_api import sync_playwright
OUT='/tmp/ix';os.makedirs(OUT,exist_ok=True)
F=glob.glob('/tmp/rt/node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-[567]00-normal.woff2')
FONT=''.join("@font-face{font-family:'Barlow Condensed';font-weight:%s;src:url(/font/%s)}"%(f.split('latin-')[1][:3],os.path.basename(f)) for f in F)
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',8138),functools.partial(H,directory='/home/claude/city'));threading.Thread(target=srv.serve_forever,daemon=True).start()
page=open('../tests/interact_page.html').read().replace('/*FONT*/',FONT);errs=[];n=0
def ok(c,m):
    global n
    if c:n+=1
    else:print('FAIL',m)
def new(b,w,h,touch=False):
    cx=b.new_context(viewport={'width':w,'height':h},has_touch=touch,is_mobile=touch);p=cx.new_page();p.on('pageerror',lambda e:errs.append(str(e)));p.on('console',lambda m:m.type in('error','warning') and errs.append(m.text))
    p.route('**/font/*',lambda r:r.fulfill(path=os.path.dirname(F[0])+'/'+r.request.url.split('/')[-1]));p.route('**/page',lambda r:r.fulfill(body=page,content_type='text/html'));p.goto('http://127.0.0.1:8138/page');p.wait_for_function('window.T');p.wait_for_timeout(200);return p
CHECK='''()=>{const own=T.rpg.state.items,s={};for(const x of [...T.bag.slots,T.bag.carrying()])if(x)s[x.id]=(s[x.id]||0)+x.n;const k=o=>JSON.stringify(Object.entries(o).sort());return k(own)==k(s)?'':k(own)+' != '+k(s)}'''
STOCK="()=>{for(const id in T.story.items)if(!T.rpg.g.has(id))T.rpg.g.give(id,T.story.items[id].value?3:1);T.rpg.g.give('noodles',9);document.querySelectorAll('.rpg-toast').forEach(e=>e.remove())}"
OVER="(()=>{const a=[];if(document.documentElement.scrollWidth>innerWidth)a.push('page wide');for(const e of document.querySelectorAll('.wc-win,.wc-win *,.wc-bar,.ix-say,.ix-ring *')){const r=e.getBoundingClientRect();if(r.width&&(r.right>innerWidth+1||r.left<-1||r.bottom>innerHeight+1))a.push('off '+e.className+' '+Math.round(r.left)+','+Math.round(r.right)+','+Math.round(r.bottom));if(e.textContent&&!e.children.length&&parseFloat(getComputedStyle(e).fontSize)<16)a.push('small '+e.className+e.tagName)}return [...new Set(a)].slice(0,8)})()"
def shot(p,name):
    p.wait_for_timeout(260);p.screenshot(path=f'{OUT}/{name}.png');o=p.evaluate(OVER)
    if o:print(name,o)
with sync_playwright() as pw:
    b=pw.chromium.launch();p=new(b,1200,720);ev=p.evaluate
    # icons
    ok(ev("Object.keys(T.story.items).filter(i=>![...T.TILE.items,...T.TILE.more].includes(i))")==[],'item without icon')
    ok(ev("""async()=>{const i=new Image();i.src='/site/icons.webp';await i.decode();const c=document.createElement('canvas');c.width=1024;c.height=512;const x=c.getContext('2d');x.drawImage(i,0,0);const ns=[...Array(24).keys(),24,25,26,27,32,33,34,35,36,37,38,39,...[...Array(14).keys()].map(i=>64+i)];return i.width==1024&&i.height==512&&ns.every(n=>{const d=x.getImageData(n%16*64,(n>>4)*64,64,64).data;let k=0;for(let j=3;j<d.length;j+=4)k+=d[j]>128;return k>500})}"""),'empty tile')
    # no verb and kind is silent; every item on every kind answers and no quest item is ever lost
    ev(STOCK);r=ev("""()=>{const {X,ix,story,rpg}=T,bad=[],lines=new Set;const hs=[];for(const k of X.KINDS){if(k=='npc'){for(const id in story.npcs)hs.push({kind:k,n:{id,job:story.npcs[id].job}});for(const j of Object.keys(X.LOOK.job))hs.push({kind:k,n:{job:j,p:{look:{name:'N '+j}}}})}
      else if(k=='object')for(const id in story.objects)hs.push({kind:k,id,q:story.objects[id]});else if(k=='wall')for(const f of [...Object.keys(X.LOOK.wall),undefined,'new thing'])hs.push({kind:k,finish:f});else if(k=='stairs')hs.push({kind:k,up:1},{kind:k,down:1},{kind:k,up:-1});else hs.push({kind:k},{kind:k,open:true,name:'Name'})}hs.push({kind:'unknown'});
      const quest=Object.keys(story.items).filter(i=>!story.items[i].value),run=(v,h,i)=>{const r=ix.run(v,{...h,dist:1},i);if(!r||!(r.line||r.opened))bad.push([v,h.kind,h.id||h.n?.id,i]);if(r.line)lines.add(r.line);rpg.close();if(r.line&&/undefined|\\{i\\}|\\[object/.test(r.line))bad.push(r.line)};
      for(const h of hs){if(!ix.label(h))bad.push(['label',h]);if(!X.VERBS.some(v=>v[0]==ix.defaultVerb(h)))bad.push('def');for(const[v]of X.VERBS)for(let j=0;j<9;j++)run(v,h);for(const i in story.items){if(!rpg.g.has(i))rpg.g.give(i,5);for(let j=0;j<2;j++)run('item',h,i)}}
      const lost=quest.filter(i=>!rpg.g.has(i));return{bad:bad.slice(0,10),lost,lines:lines.size,hits:hs.length}}""")
    print(r);ok(not r['bad'] and not r['lost'],'silent or lost');ok(ev(CHECK)=='',ev(CHECK))
    # a gift counts once a day, the day after again; quest topics open
    r=ev("""()=>{const{rpg,ix}=T,g=rpg.g;g.sleep();rpg.close();const h={kind:'npc',n:{id:'tsang',job:'Metalworker'},dist:1},a=g.like('tsang');g.give('cake',5);ix.run('item',h,'cake');const b=g.like('tsang');ix.run('item',h,'cake');const c=g.like('tsang');g.sleep();ix.run('item',h,'cake');const res={kind:'npc',n:{job:'Porter',p:{look:{name:'Ho'}}},dist:1};ix.run('item',res,'cake');return[a,b,c,g.like('tsang'),rpg.state.res.Ho]}""")
    ok(r[1]==min(100,r[0]+4) and r[2]==r[1] and r[3]>r[2] and r[4]==54,('gift',r))
    ok(ev("T.ix.run('use',{kind:'door',dist:9}).far===true"),'far')
    # the bucket: two goods at most, once a day, always comes off, never blocks a talk, a witness means a choice
    r=ev('''async()=>{const{rpg,ix,bag}=T,g=rpg.g,wait=ms=>new Promise(r=>setTimeout(r,ms));g.sleep();worn.length=0;const h={kind:'npc',n:{id:'wan',job:'Hardware seller'},dist:1},n=()=>Object.values(rpg.state.items).reduce((a,b)=>a+b,0),a=n(),o=[];
      o.push(ix.run('item',h,'bucket').bucket===true,!!ix.bucket(),ix.defaultVerb(h)=='take',worn[0][1]=='bucket');for(let i=0;i<4;i++)ix.run('take',h);o.push(n()==a+2,g.has('bucket'));const t=ix.run('talk',h);o.push(t.opened,!ix.bucket(),worn.at(-1)[1]===null);rpg.close();o.push(!ix.run('item',h,'bucket').bucket,g.flag('bucket_wan')>0);
      g.sleep();g.setFlag('bucket_wan',0);const l=g.like('wan'),b=n();ix.run('item',h,'bucket');ix.run('take',h);window.eye='Mak Tin';const c=ix.run('take',h);o.push(c.caught,g.flag('bucket_wan')===0,n()==b,g.like('wan')<l,g.like('wan')>=35,document.querySelectorAll('.ix-say .pick button').length==2);document.querySelector('.ix-say .pick button:last-child').click();o.push(!document.querySelector('.ix-say.ask'),rpg.npcActive('wan'));
      const q=ix.run('item',{kind:'npc',n:{id:'ng'},dist:1},'bucket');o.push(!q.bucket);window.eye=null;
      g.sleep();g.setFlag('bucket_lau',0);const pile={kind:'object',id:'pile',q:T.story.objects.pile,reach:1},F=(id,reach)=>({kind:'npc',n:{id},reach});o.push(!ix.run('item',pile,'bucket').bucket);rpg.close();window.folk=[F('chan',5),F('ng',1),F('lau',2)];
      const s=ix.run('item',pile,'bucket');o.push(s.bucket,ix.bucket().who=='lau',g.flag('bucket_who')=='lau',g.flag('bucket_whoname')==T.story.npcs.lau.name,!!ix.run('take',{kind:'wall',reach:1}).took);ix.run('talk',F('lau',1));o.push(rpg.isOpen(),!ix.bucket());window.folk=null;g.setFlag('bucket_lau',0);rpg.close();return o}''')
    ok(all(r),('bucket',r))
    # quests finish by pointing: fuse, kite and pigeon, with every step through run()
    r=ev("""()=>{const{rpg,ix}=T,g=rpg.g,press=t=>{const b=[...document.querySelectorAll('.rpg-win button')].find(b=>!b.disabled&&b.textContent.includes(t));if(!b)return false;b.click();return true},o=[];window.RND=0;
      g.setStage('lights',20);if(!g.has('fusewire'))g.give('fusewire');ix.run('item',{kind:'object',id:'fusebox',reach:1},'fusewire');o.push(press('Fit a separate fuse'),g.stage('lights')==30);rpg.close();
      g.take('kite');g.setStage('kite',10);ix.run('take',{kind:'object',id:'kite',reach:1});o.push(press('Climb'),g.stage('kite')==20,g.has('kite'));rpg.close();ix.run('item',{kind:'npc',n:{id:'kayan'},reach:1},'kite');o.push(document.activeElement.dataset.k=='kiteback',press('Hold out the kite'),g.stage('kite')==30);rpg.close();
      g.setStage('nine',30);if(!g.has('nine'))g.give('nine');ix.run('item',{kind:'npc',n:{id:'mak'},reach:1},'nine');o.push(press('Hand over the shoebox'),g.stage('nine')==40,!g.has('nine'));rpg.close();return o}""")
    ok(all(r),('quests',r));ev(STOCK)
    # 500 random moves by mouse and by keyboard keep the counts right
    ev(STOCK);ev("T.bag.open()");p.wait_for_timeout(250);rnd=random.Random(5)
    box=ev("[...document.querySelectorAll('.wc-mine .wc-slot')].map(e=>{const r=e.getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]})")
    bad=0
    for i in range(500):
        a,c=rnd.choice(box),rnd.choice(box);k=rnd.random()
        if k<.42:p.mouse.move(*a);p.mouse.down(button='right' if rnd.random()<.3 else 'left');p.mouse.move((a[0]+c[0])/2,(a[1]+c[1])/2+9);p.mouse.move(*c);p.mouse.up(button='left');p.mouse.up(button='right')
        elif k<.62:p.mouse.click(*a)
        elif k<.74:p.mouse.click(*a,button='right')
        elif k<.8:
            p.keyboard.down('Shift');p.mouse.click(*a);p.keyboard.up('Shift')
        elif k<.86:p.mouse.move(*a);p.keyboard.press(str(rnd.randint(1,9)))
        elif k<.96:p.keyboard.press(rnd.choice(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Enter','x','Shift+Enter']))
        elif k<.98:ev("T.bag.moves.tidy()")
        else:p.mouse.move(*a);p.mouse.down();p.mouse.move(8,300);p.mouse.up()
        if not ev("T.bag.isOpen()"):ev("T.bag.open()")
        w=ev(CHECK)
        if w:bad+=1;print(i,w)
        if bad>3:break
    ok(not bad,'counts');p.keyboard.press('Escape') if ev("!!T.bag.carrying()") else None
    # gain, loss, reload
    ev("T.bag.moves.putBack();T.rpg.g.take('noodles',1);T.rpg.g.give('sweets',2)");ok(ev(CHECK)=='','after gain and loss')
    ev("T.bag.select(4)");s=ev("JSON.stringify([T.bag.slots,T.bag.selected()])");p.reload();p.wait_for_function('window.T');ok(ev("JSON.stringify([T.bag.slots,T.bag.selected()])")==s,'reload keeps the arrangement');ok(ev(CHECK)=='','reload counts')
    r=ev("""()=>{const d=JSON.parse(JSON.stringify(T.bag.data())),o=JSON.stringify(T.bag.slots);T.rpg.reset();T.rpg.newGame('nurse');T.bag.restore(d);return[d.items,T.rpg.state.items,o==JSON.stringify(T.bag.slots)]}""");ok(all(r[1].get(k)>=v for k,v in r[0].items()) and ev(CHECK)=='',('heir',r[2]))
    ev("T.rpg.reset()");ok(ev("T.bag.slots.every(s=>!s)&&localStorage.getItem('walled.bagslots')=='null'"),'new life is empty')
    # damaged save
    ev("localStorage.setItem('walled.bagslots','{\"s\":[[\"nope\",4],[\"torch\",-2],7,[\"spanner\",99]],\"sel\":88}')");ev("T.rpg.newGame('electrician')");ok(ev(CHECK)=='','damaged save')
    # keys: hotbar, ring, no leaks while open
    p.evaluate("document.getElementById('c').focus()");p.keyboard.press('2');ok(ev("T.bag.selected()")==1,'key 2');p.keyboard.press('2');ok(ev("T.bag.held()") is None,'put away')
    p.keyboard.down('Shift');p.mouse.move(600,300);p.mouse.wheel(0,100);p.keyboard.up('Shift');p.wait_for_timeout(80);ok(ev("T.bag.selected()")==0,'wheel')
    ev("T.bag.open()");ev("window.leak=0");[p.keyboard.press(k) for k in('w','ArrowUp','j','Tab')];ok(ev("window.leak")==0,'keys leak');p.keyboard.press('b');ok(not ev("T.bag.isOpen()"),'b closes');ok(ev("document.activeElement.id")=='c','focus back')
    # press, slide, release over a verb runs it
    p.mouse.move(600,350);p.mouse.down(button='right');p.wait_for_timeout(200);ok(ev("T.ix.isOpen()"),'ring');p.mouse.move(600,258,steps=4);p.mouse.up(button='right');p.wait_for_timeout(80);ok(not ev("T.ix.isOpen()") and ev("!document.querySelector('.ix-say').hidden"),'slide to look')
    # trade
    ev("T.rpg.g.earn(100);T.bag.trade({title:'Wan Sing, hardware',stock:[{id:'fusewire',price:6,n:3},{id:'torch',price:14},{id:'spanner',price:28},{id:'birdseed',price:6},{id:'radio',price:400}],prices:{fusewire:2,spanner:9,torch:5}})")
    m=ev("T.rpg.g.money");p.wait_for_timeout(250);q=ev("(()=>{const r=document.querySelector('.wc-shelf .wc-slot').getBoundingClientRect();return[r.x+20,r.y+20]})()");p.mouse.click(*q);p.click('.wc-dock button');ok(ev("T.rpg.g.money")==m-6 and ev(CHECK)=='','buy')
    p.mouse.move(*q);p.mouse.down();p.mouse.move(700,250,steps=3);p.mouse.up();ok(ev("T.rpg.g.money")==m-12,'drag to buy')
    i=ev("T.bag.slots.findIndex(s=>s&&s.id=='fusewire')");a=ev(f"(()=>{{const r=document.querySelector('.wc-mine [data-i=\"{i}\"]').getBoundingClientRect();return[r.x+20,r.y+20]}})()");p.mouse.move(*a);p.mouse.down();p.mouse.move(*q,steps=4);p.mouse.up();ok(ev("T.rpg.g.money")==m-10 and ev(CHECK)=='','drag to sell')
    ev("T.bag.close()")
    # pictures
    for tag,w,h,t in(('w',1200,720,False),('m',390,780,True)):
        p=new(b,w,h,t);ev=p.evaluate;ev(STOCK);ev("T.rpg.g.train('craft',.4);document.querySelectorAll('.rpg-toast').forEach(e=>e.remove());T.bag.select(2)");shot(p,tag+'_bar')
        ev(f"T.ix.open({{kind:'object',id:'fusebox',dist:1}},{w//2},{h//2-40})");shot(p,tag+'_ring');p.keyboard.press('Escape')
        ev("T.ix.run('look',{kind:'wall',finish:'pink mosaic',dist:2})");shot(p,tag+'_say');ev("T.ix.hush();T.ix.run('item',{kind:'npc',n:{id:'bing'},dist:1},'bucket')");shot(p,tag+'_bucket');ev("window.eye='Lau Yuk-chun';T.ix.run('take',{kind:'npc',n:{id:'bing'},dist:1})");shot(p,tag+'_caught');ev("window.eye=null;T.ix.hush();T.ix.hush();T.bag.open()")
        if t:p.tap('.wc-grid .wc-slot.full')
        else:
            s=ev("(()=>{const r=document.querySelectorAll('.wc-grid .wc-slot.full')[4].getBoundingClientRect();return[r.x+30,r.y+30]})()");p.mouse.move(*s);p.mouse.move(s[0]+3,s[1])
        shot(p,tag+'_bag')
        if not t:p.mouse.click(*s);p.mouse.move(520,420);shot(p,'w_carry')
        else:
            p.tap('.wc-grid .wc-slot:not(.full)');ok(ev(CHECK)=='','tap to place')
        ev("T.bag.close();T.bag.trade({title:'Wan Sing, hardware',stock:[{id:'fusewire',price:6,n:3},{id:'torch',price:14},{id:'spanner',price:28},{id:'birdseed',price:6},{id:'radio',price:400}],prices:{fusewire:2,spanner:9,torch:5}})");p.wait_for_timeout(200)
        (p.tap if t else p.click)('.wc-shelf .wc-slot:nth-child(3)');shot(p,tag+'_trade')
    b.close()
print(n,'checks passed; errors:',sorted(set(errs))[:8])
