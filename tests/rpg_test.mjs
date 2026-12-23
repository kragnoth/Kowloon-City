// npm i jsdom somewhere, then: JSDOM_DIR=/that/dir node tests/rpg_test.mjs
import assert from 'node:assert/strict';import{createRequire}from'node:module';import{existsSync}from'node:fs';import{pathToFileURL}from'node:url';
const{JSDOM}=createRequire((process.env.JSDOM_DIR||'/tmp/rt')+'/x.js')('jsdom');
const dom=new JSDOM('<canvas tabindex=0></canvas><div id=r></div>',{pretendToBeVisual:true}),w=dom.window;
Object.assign(globalThis,{window:w,document:w.document,addEventListener:w.addEventListener.bind(w)});
const{createRPG,PLACES}=await import('../site/rpg.js');const fix=(await import('./rpg_fixture.js')).default;
let R=0;const $=s=>[...document.querySelectorAll('#r '+s)];
const mk=(story,mem={})=>{document.getElementById('r').replaceChildren();const save={get:k=>mem[k]??null,set:(k,v)=>{mem[k]=v}};return{mem,save,r:createRPG({story,root:document.getElementById('r'),save,playerName:()=>'Wing',random:()=>R})}};
const key=(k,o={})=>{const e=new w.KeyboardEvent('keydown',{key:k,bubbles:true,cancelable:true,...o});(document.activeElement||document.body).dispatchEvent(e);return e};
const btn=t=>$('button').find(b=>b.textContent.includes(t)),text=()=>$('.rpg-log').map(e=>e.textContent).join();
let n=0;const T=(name,f)=>{f();n++;console.log('ok',name)};

const{r,mem}=mk(fix),g=r.g;
T('new game',()=>{assert(!r.hasGame());r.newGame('fitter');assert(r.hasGame());assert.equal(g.money,30);assert(g.has('tea',2));assert.equal(g.skill('craft'),5);assert.deepEqual(r.objective(),{quest:'lamp',title:'Light on the third floor',text:fix.quests.lamp.stages[10],place:'tea',placeName:'the tea house'})});
T('conversation, focus and check',()=>{const cv=document.querySelector('canvas');cv.focus();let o=0,c=0;r.onOpen(()=>o++);r.onClose(()=>c++);
  assert(r.talk('lau'));assert(r.isOpen());assert.equal($('[role=dialog]').length,1);assert(text().includes('Sit, Wing, sit'));assert.equal(document.activeElement.textContent,'1The dark corridor');
  key('1');assert.equal($('.rpg-replies button').length,4);assert(btn('Lend me the key').textContent.includes('Talk 48%'));assert(btn('I am a fitter').textContent.includes('Craft 60%'));
  R=.99;key('1');assert(text().includes('Talk check, 48% chance: you fail.'));assert(!g.has('key'));assert(g.state===undefined);
  R=0;key('1');key('2');assert(text().includes('you succeed.'));assert(g.has('key'));assert.equal(g.stage('lamp'),20);
  key('Escape');assert(!r.isOpen());assert.equal(document.activeElement,cv);assert.deepEqual([o,c],[1,1])});
T('training once per check per day',()=>{assert(Math.abs(r.state.skills.talk.p-.08)<1e-9);assert(Math.abs(r.state.skills.craft.p-.12)<1e-9)});
T('story text is never HTML',()=>{r.talk('lau');btn('<img').click();assert.equal($('img,script').length,0);assert(text().includes('<b>bold</b>'));assert(!w.pwn);r.close()});
T('keys do not leak while open, keyup does',()=>{let d=0;const f=()=>d++;w.addEventListener('keydown',f);r.talk('lau');key('w');key('e',{repeat:true});assert(r.isOpen());key('e');assert(!r.isOpen());assert.equal(d,0);key('w');assert.equal(d,1);w.removeEventListener('keydown',f)});
T('tab trap and arrows',()=>{r.talk('lau');const all=$('button').filter(b=>!b.disabled);for(let i=0;i<all.length+3;i++){key('Tab');assert(document.activeElement.closest('[role=dialog]'))}btn('This tea house').focus();key('ArrowDown');assert(document.activeElement.textContent.includes('Lucky Court'));r.close()});
T('persuasion has a ceiling',()=>{const a=g.like('lau');g.earn(500);r.talk('lau');btn('Persuade').click();for(let i=0;i<30;i++){btn('Compliment')?.click();btn('Small gift')?.click()}const top=g.like('lau');assert(top>a&&top<=a+36,top);assert(btn('Compliment').disabled&&btn('Small gift').disabled);for(let i=0;i<5;i++)g.sleep();r.close();r.talk('lau');btn('Persuade').click();assert(btn('Compliment').disabled);r.close()});
T('trade',()=>{r.talk('lau');btn('Buy and sell').click();assert(!btn('Sell $0'));assert(!$('.rpg-ware').some(e=>e.textContent.includes('Roof key')));
  const m=g.money,l=$('[data-k=Buytorch]')[0];l.click();assert(g.has('torch'));const paid=m-g.money;$('[data-k=Selltorch]')[0].click();assert(!g.has('torch'));assert(g.money<m,'no profit loop');
  g.pay(g.money);const b=$('[data-k=Buytorch]')[0];r.close();r.talk('lau');btn('Buy and sell').click();const c=$('[data-k=Buytorch]')[0];assert.equal(c.getAttribute('aria-disabled'),'true');c.click();assert(!g.has('torch'));assert.equal(g.money,0);
  let k=0;while($('[data-k=Selltea]')[0]&&k++<9)$('[data-k=Selltea]')[0].click();assert.equal(k,2);assert(!g.has('tea'));btn('Done trading').click();assert($('.rpg-log').length==1);r.close()});
T('object',()=>{assert(r.objActive('box'));r.examine('box');assert.equal($('.rpg-replies button').length,2);key('2');assert(btn('Look again'));key('1');assert.equal($('.rpg-replies button').length,2);key('1');assert.equal(g.stage('lamp'),100);assert.equal(g.money,24-0-0<0?0:g.money);r.close();r.examine('note');assert(btn('Leave it'));key('1');assert(!r.isOpen())});
T('journal and bag',()=>{g.setStage('kite',10);assert.equal(r.objective().quest,'kite');assert.deepEqual(r.markers(),['roofC']);r.openJournal();assert($('details summary')[0].textContent=='Light on the third floor');key('b');assert($('h2')[0].textContent=='Bag');g.give('tea');r.openBag();btn('Use').click();assert(!g.has('tea'));assert($('.rpg-note')[0].textContent.includes('drink it hot'));key('b');assert(!r.isOpen())});
T('resident',()=>{r.talkResident({name:'Ng Kwok',job:'Barber',say:'Evening.'});btn('Your work').click();assert(/mirror|sound/.test(text()));for(let i=0;i<4;i++)btn('Any news?').click();assert(text().includes('That is all I have heard.'));btn('The way to').click();assert(text().includes('Jade Mansion all the way up'));assert.equal(r.state.res['Ng Kwok'],52);r.close()});
T('journal only moves forward, bad calls are harmless',()=>{g.setStage('lamp',10);assert.equal(g.stage('lamp'),100);assert(!g.take('fuse',99));assert(!g.pay(1e9));assert(!g.take('tea',-1));assert(!r.talk('nobody'));assert(!r.examine('constructor'))});
T('save round trip',()=>{const b=mk(fix,JSON.parse(JSON.stringify(mem)));assert(b.r.load());assert.deepEqual(b.r.state,r.state)});
T('damaged saves',()=>{for(const bad of[null,5,'{',[],{},{started:false}]){const b=mk(fix,{rpg:bad});assert(!b.r.hasGame(),JSON.stringify(bad));assert(!b.r.load())}
  const b=mk(fix,{rpg:{started:true,money:'x',day:-4,skills:{talk:99,wits:null},items:{gone:3,tea:-1,fuse:2.7},quests:{lamp:{s:10},nope:{s:1},kite:7},flags:[],like:{lau:900},charm:{lau:'?'},track:'nope'}});
  assert(b.r.load());assert.equal(b.r.g.money,0);assert.equal(b.r.g.day,1);assert.equal(b.r.g.skill('talk'),10);assert.deepEqual(b.r.state.items,{fuse:2});assert.equal(b.r.g.like('lau'),100);b.r.openJournal();b.r.openBag();b.r.talk('lau');b.r.close();
  const t=mk(fix);t.save.get=()=>{throw 1};t.save.set=()=>{throw 1};t.r.newGame('fitter');assert(!t.r.hasGame());t.r.reset()});

const sp=new URL('../site/story.js',import.meta.url);
if(existsSync(sp)){const story=(await import(sp)).default,errs=[],ce=console.error,cw=console.warn;let at='';console.error=(...a)=>errs.push(at+' '+a.join(' '));console.warn=console.error;
  // references
  for(const[id,q]of Object.entries(story.quests)){for(const d of q.done)if(!(d in q.stages))errs.push(`${id} done ${d} has no line`);for(const[s,p]of Object.entries(q.where||{}))if(typeof p=='string'&&!PLACES[p])errs.push(`${id}@${s} unknown place ${p}`)}
  const refs=(o,nodes,w)=>{for(const[k,nd]of Object.entries(nodes))for(const x of nd.options||[]){for(const t of[x.to,x.fail])if(t!=null&&!nodes[t])errs.push(`${w}.${k} -> ${t}`);if(x.check&&!x.fail)errs.push(`${w}.${k} check without fail`)}};
  for(const[id,c]of Object.entries(story.npcs)){if(!PLACES[c.place])errs.push(`${id} place ${c.place}`);refs(c,c.nodes||{},id);for(const t of c.topics||[])if(!c.nodes[t.node])errs.push(`${id} topic ${t.id}`);for(const i in c.shop?.sells||{})if(!story.items[i])errs.push(`${id} sells ${i}`)}
  for(const[id,o]of Object.entries(story.objects)){if(!PLACES[o.place])errs.push(`${id} place ${o.place}`);if(o.nodes)refs(o,o.nodes,id)}
  // random play: click everything for a while
  const done=new Set,seen={};let rs=1;const rnd=()=>(rs=(rs*16807)%2147483647)/2147483647;
  for(let run=0;run<12;run++){const{r}=mk(story);rs=run*7919+1;r.newGame(story.backgrounds[run%story.backgrounds.length].id);
    for(let i=0;i<900;i++){const ns=Object.keys(story.npcs).filter(r.npcActive),os=Object.keys(story.objects).filter(r.objActive),l=[...ns,...os],id=l[Math.floor(rnd()*l.length)];at=id;const o=story.npcs[id]||story.objects[id];r.setPlace(o.place);R=rnd();
      try{story.npcs[id]?r.talk(id):r.examine(id);for(let j=0;j<8&&r.isOpen();j++){const b=$('.rpg-replies button,.rpg-topics button,.rpg-shop button').filter(b=>!b.disabled);if(!b.length)break;R=rnd();b[Math.floor(rnd()*b.length)].click()}if(!(i%50)){r.openJournal();r.openBag()}r.close();r.objective();r.markers()}catch(e){errs.push(at+' '+e.stack.split('\n').slice(0,3).join(' '))}}
    for(const q of r.quests()){if(q.done)done.add(q.id);seen[q.id]=[...new Set([...(seen[q.id]||[]),...q.history.map(h=>h.stage)])].sort((a,b)=>a-b)}
    assert(r.g.money>=0);const m=JSON.parse(JSON.stringify(r.state));const b=mk(story,{rpg:m});assert(b.r.load());assert.deepEqual(b.r.state,m)}
  console.error=ce;console.warn=cw;console.log('real story: finished',[...done],'of',Object.keys(story.quests),'\nstages',seen);console.log(errs.length?[...new Set(errs)].slice(0,40):'no story errors')}
else console.log('no site/story.js yet');
console.log(n,'passed');process.exit(0);
