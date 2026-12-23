// Inventory: a nine-slot hotbar on screen, a 9x4 grid behind it, and a two-panel counter for shops.
// rpg.state.items says what you own. The slots only remember how you arranged it.
export const TILE={items:'flatkey waterbook bearing forms contract kite nine cert sonletter watch fusewire bandage spanner abacus teatin noodles cake sweets syrup birdseed radio torch generic coin'.split(' '),more:'ruler golfball harmonica jar windowbox lamp shelf hotplate foldbed wireless bench bucket ad_parcel ad_page th_whistle ashtray'.split(' '), // more: from tile 64
 
  skill:{talk:24,wits:25,nimble:26,craft:27},verb:{look:32,talk:33,use:34,take:35,item:36,walk:37,bag:38,done:39}};
export const iconOf=id=>{const i=TILE.items.indexOf(id),j=TILE.more.indexOf(id);return i>=0?i:j>=0?64+j:TILE.items.indexOf('generic')};
export const setTile=(e,n)=>{e.style.setProperty('--tx',-(n%16));e.style.setProperty('--ty',-Math.floor(n/16));return e};
export function el(tag,p={},...kids){const e=document.createElement(tag);for(const k in p){const v=p[k];if(v==null||v===false)continue;if(k=='text')e.textContent=v;else if(k=='cls')e.className=v;else if(k=='on')e.addEventListener('click',v);else e.setAttribute(k,v===true?'':v)}e.append(...kids.flat().filter(x=>x!=null&&x!==false));return e}
export const icon=(n,cls='')=>setTile(el('i',{cls:'wc-icon '+cls,'aria-hidden':'true'}),n);

const SK={talk:'Talk',wits:'Wits',nimble:'Nimble',craft:'Craft'},HOT=9,GRID=36,ALL=HOT+GRID,KEY='bagslots';
// a second opinion on everything you carry
const FLAVOR={
  flatkey:'It has opened one door for twenty-six years and sees no reason to branch out.',waterbook:'If this got wet, four floors would be secretly pleased.',bearing:'You keep spinning it. Everybody does.',
  forms:'The third copy is for a cabinet nobody has found.',contract:'Heavier than nine pages should be.',kite:'It pulls a little, even indoors.',nine:'Handle with respect. He has won more than you have.',
  cert:'Five years\' work, and it fits under one arm.',sonletter:'Somebody chose this envelope with care.',watch:'If you are late by this, you are nearly on time.',fusewire:'Meant to fail, so that other things don\'t.',
  bandage:'You hope to never need it, and pat your pocket anyway.',spanner:'Fits everything nearly.',abacus:'Click it twice and a landlord sits up straight.',teatin:'A knock on the door, in tin form.',
  noodles:'Not a pocket food. You are managing.',cake:'Best before a funeral, best after a wedding.',sweets:'You had more of these this morning.',syrup:'Tastes of being eight years old and off school.',
  birdseed:'There is a small hole in the bag. You are easy to follow.',radio:'It prefers the third floor.',torch:'Hit once. Once.',
  ruler:'Measures everything a little kindly.',golfball:'Nobody in Kam Shing has seen the rest of the game.',harmonica:'There is a tune still stuck in it.',jar:'It sweats in the heat, like the rest of us.',windowbox:'A farm, if you squint.',lamp:'Moths think highly of it.',shelf:'Somewhere to put the things you will put down.',
  hotplate:'Soup is now a possibility.',foldbed:'Folds in four places. You will find a fifth.',wireless:'Takes a minute to warm up. Then it has plenty to say.',bench:'Yes, it is in your bag. Don\'t think about it.',bucket:'It is about the size of a shopkeeper\'s head. You did not think that. You only noticed it.',ad_parcel:'Whatever it is, it would like to be found.',ad_page:'Folded once, with great care, by somebody in a hurry.'};
const NOUSE={flatkey:'You lock nothing, unlock nothing, and feel responsible.',bearing:'You spin it on your finger. It is still going when you get bored.',forms:'You read box nineteen. You put it away again, quickly.',contract:'You read page seven. It has not improved.',
  kite:'There is no wind in your bag.',nine:'Number Nine looks up at you through a hole. It is not a request.',watch:'It says you are eleven minutes later than you are.',fusewire:'It needs a fuse box, and a reason.',bandage:'You are in one piece. Keep it for someone who isn\'t.',
  spanner:'You turn the little wheel up and down. Very soothing. Now find a nut.',abacus:'Click, click. You are exactly as rich as before.',teatin:'You sniff the lid. This is tea for visiting with, not for drinking on the stairs.',birdseed:'You try one grain. It is for birds.',torch:'You hit it. It works. You stop, while you are ahead.',ruler:'You measure your hand. It is bigger than you thought. The ruler is short.',bucket:'You put it on your own head. It is dark, and it smells of tin. Nobody can see you, you feel sure.',ad_parcel:'You shake it. Ting. You are not going to open it. You shake it again.',ad_page:'You read all forty names. You are fairly sure that you have met six of them on the stairs.'};

export function createBag({root,rpg,story,save}){
  const items=story.items||{},has=id=>Object.prototype.hasOwnProperty.call(items,id),quest=id=>!(items[id]?.value>0),owned=()=>rpg.state.started===false?{}:rpg.state.items||{};
  const fns={use:new Set,change:new Set},emit=(k,...a)=>{let r=0;for(const f of[...fns[k]])try{r++;f(...a)}catch(e){console.error(e)}return r};
  let slots=Array(ALL).fill(null),carry=null,sel=0,ready=false,win=null,shop=null,back=null,focusAt=0,docked=null;
  /* ---------- arrangement ---------- */
  const count=id=>slots.reduce((a,s)=>a+(s?.id==id?s.n:0),0)+(carry?.id==id?carry.n:0);
  function load(){slots=Array(ALL).fill(null);let d=null;try{d=save?.get(KEY);if(typeof d=='string')d=JSON.parse(d)}catch{}
    if(d&&Array.isArray(d.s))d.s.slice(0,ALL).forEach((x,i)=>{if(Array.isArray(x)&&has(x[0])&&Number.isInteger(x[1])&&x[1]>0)slots[i]={id:x[0],n:x[1]}});sel=Number.isInteger(d?.sel)&&d.sel>=-1&&d.sel<HOT?d.sel:0}
  const pack=()=>{const s=slots.slice();if(carry){const i=s.findIndex(x=>!x);if(i>=0)s[i]=carry;else{const j=s.findIndex(x=>x.id==carry.id);if(j>=0)s[j]={id:carry.id,n:s[j].n+carry.n}}}return s.map(x=>x&&[x.id,x.n])};
  let saved='';const store=()=>{if(!ready)return;const d={sel,s:pack()},t=JSON.stringify(d);if(t!=saved){saved=t;try{save?.set(KEY,d)}catch{}}};
  // everything in the bag as one plain JSON object, and back again: take data() before rpg.reset() or newGame(), restore() after
  const data=()=>{sync();return JSON.parse(JSON.stringify({v:1,sel,s:pack(),items:owned()}))};
  function restore(d){if(rpg.state.started===false||!d||typeof d!='object')return false;for(const[id,n]of Object.entries(d.items||{}))if(has(id)&&Number.isInteger(n)&&n>0)rpg.state.items[id]=Math.max(owned()[id]||0,n);
    ready=false;carry=null;saved='';try{save?.set(KEY,{sel:d.sel,s:d.s})}catch{}rpg.g.setFlag('bagfrom',rpg.g.day);sync();paint();emit('change');return true}
  const free=()=>slots.findIndex(s=>!s);
  function add(id,n){let i=slots.findIndex(s=>s?.id==id);if(i>=0){slots[i].n+=n;return}i=free();
    if(i<0){for(let a=0;a<ALL&&i<0;a++)for(let b=a+1;b<ALL;b++)if(slots[a].id==slots[b].id){slots[a].n+=slots[b].n;slots[b]=null;i=b;break}} // full of split stacks: join two
    if(i>=0)slots[i]={id,n}}
  // make the slots agree with what rpg.js says you own
  function sync(){const st=rpg.state.started!==false;
    if(!st){if(ready){ready=false;slots=Array(ALL).fill(null);carry=null;sel=0;saved='';try{save?.set(KEY,null)}catch{}}return}
    if(!ready){load();ready=true}
    const own=owned();if(carry&&!(own[carry.id]>0))carry=null;slots=slots.map(s=>s&&own[s.id]>0?s:null);
    for(const id in own){if(!has(id)||!(own[id]>0))continue;let d=own[id]-count(id);if(d>0)add(id,d);
      for(let i=ALL-1;d<0&&i>=0;i--){const s=slots[i];if(s?.id!=id)continue;const k=Math.min(s.n,-d);s.n-=k;d+=k;if(!s.n)slots[i]=null}
      if(d<0&&carry?.id==id){carry.n+=d;if(carry.n<1)carry=null}}
    store()}
  /* ---------- moves: every one keeps the totals ---------- */
  const mv={
    pick(i,half){const s=slots[i];if(carry||!s)return false;const n=half?Math.ceil(s.n/2):s.n;carry={id:s.id,n};s.n-=n;if(!s.n)slots[i]=null;return true},
    place(i,one){const s=slots[i];if(!carry)return false;if(s&&s.id!=carry.id){if(one)return false;slots[i]=carry;carry=s;return true}const n=one?1:carry.n;if(s)s.n+=n;else slots[i]={id:carry.id,n};carry.n-=n;if(!carry.n)carry=null;return true},
    quick(i){const s=slots[i];if(!s||carry)return false;const[a,b]=i<HOT?[HOT,ALL]:[0,HOT];for(let j=a;j<b;j++)if(slots[j]?.id==s.id){slots[j].n+=s.n;slots[i]=null;return true}
      for(let j=a;j<b;j++)if(!slots[j]){slots[j]=s;slots[i]=null;return true}return false},
    swap(i,j){if(carry||i==j)return false;[slots[i],slots[j]]=[slots[j],slots[i]];return true},
    gather(i){const s=slots[i];if(!s||carry)return false;for(let j=0;j<ALL;j++)if(j!=i&&slots[j]?.id==s.id){s.n+=slots[j].n;slots[j]=null}return true},
    putBack(home){if(!carry)return;const c=carry;carry=null;if(home!=null&&(!slots[home]||slots[home].id==c.id)){if(slots[home])slots[home].n+=c.n;else slots[home]=c}else add(c.id,c.n)},
    tidy(){mv.putBack();const m=new Map;for(let i=HOT;i<ALL;i++){const s=slots[i];if(s)m.set(s.id,(m.get(s.id)||0)+s.n);slots[i]=null}for(let i=0;i<HOT;i++)if(slots[i]&&m.has(slots[i].id)){slots[i].n+=m.get(slots[i].id);m.delete(slots[i].id)}
      let i=HOT;const ord=Object.keys(items);for(const[id,n]of[...m].sort((a,b)=>quest(b[0])-quest(a[0])||ord.indexOf(a[0])-ord.indexOf(b[0])))slots[i++]={id,n}}};
  const act=(k,...a)=>{const r=mv[k](...a);sync();paint();emit('change');return r};
  const held=()=>sel>=0&&slots[sel]?slots[sel].id:null;
  function select(i,toggle){i=i==null||i<0?-1:i%HOT;sel=toggle&&i==sel?-1:i;store();paint();flash();emit('change')}
  /* ---------- slots ---------- */
  const mk=(i,tag='')=>{const b=el('button',{type:'button',cls:'wc-slot','data-i':i},icon(0),el('b',{cls:'n','aria-hidden':'true'}),i<HOT&&el('kbd',{'aria-hidden':'true',text:i+1}));setTile(b,48+(i*7+3)%4);b.dataset.tag=tag;return b};
  const fill=(b,s,i)=>{const id=s?.id||'',n=s?.n||0,hold=i<HOT&&i==sel;
    if(b.dataset.id!=id){b.dataset.id=id;b.classList.toggle('full',!!id);b.classList.toggle('quest',!!id&&quest(id));setTile(b,id&&quest(id)?52:48+(i*7+3)%4);if(id)setTile(b.firstChild,iconOf(id))}
    b.children[1].textContent=n>1?n:'';b.classList.toggle('sel',hold);if(b.dataset.tag=='bar')b.setAttribute('aria-pressed',hold);
    b.setAttribute('aria-label',`${i<HOT?'Hotbar '+(i+1):'Bag '+(i-HOT+1)}, ${id?items[id].name+(n>1?', '+n:'')+(quest(id)?', keepsake':''):'empty'}`)};
  /* ---------- hotbar ---------- */
  const bar=el('div',{cls:'wc-bar',role:'group','aria-label':'Items to hand'}),name=el('span',{cls:'wc-name','aria-live':'polite'}),barS=Array.from({length:HOT},(_,i)=>mk(i,'bar')),more=el('button',{type:'button',cls:'wc-slot more','aria-label':'Open the bag'},icon(TILE.verb.bag));
  setTile(more,53);bar.append(name,...barS,more);more.onclick=()=>open();let nt=0;
  function flash(){const id=held();name.textContent=id?items[id].name:'Empty hands';name.classList.add('on');clearTimeout(nt);nt=setTimeout(()=>name.classList.remove('on'),1800)}
  barS.forEach((b,i)=>{b.onclick=()=>select(i,true);b.oncontextmenu=e=>{e.preventDefault();if(slots[i]){sel=i;paint();use(slots[i].id)}}});
  const visible=()=>bar.isConnected&&bar.getClientRects().length>0&&getComputedStyle(bar).visibility!='hidden';
  const wheel=e=>{if(win||rpg.isOpen()||!visible())return;const on=bar.contains(e.target);if(!on&&!e.shiftKey&&!e.altKey)return;const d=e.deltaY||e.deltaX;if(!d)return;e.preventDefault();e.stopImmediatePropagation();select(((sel<0?(d>0?-1:0):sel)+(d>0?1:-1)+HOT)%HOT)};
  addEventListener('wheel',wheel,{passive:false,capture:true});
  /* ---------- using ---------- */
  function use(id=held()){if(!id||!(owned()[id]>0))return'';const f=items[id].use;let t='';
    if(typeof f=='function')try{t=f(rpg.g)}catch(e){console.error(e)}
    if(typeof t!='string'||!t)t=NOUSE[id]||`You turn ${items[id].name} over in your hands. It does nothing, politely.`;
    sync();paint();if(win)note(t);if(!emit('use',id,t)&&!win)rpg.toast(t);emit('change');return t}
  /* ---------- the window ---------- */
  let ui=null;const tip=el('div',{cls:'wc-tip',role:'tooltip',hidden:true}),hand=el('div',{cls:'wc-hand',hidden:true,'aria-hidden':'true'},icon(0),el('b',{cls:'n'}));
  const fine=matchMedia('(hover:hover) and (pointer:fine)');let px=0,py=0,down=null,late=0;
  const about=id=>[el('b',{text:items[id].name}),el('p',{text:items[id].desc||''}),FLAVOR[id]&&el('p',{cls:'fl',text:FLAVOR[id]}),el('p',{cls:'val'+(quest(id)?' q':''),text:quest(id)?'Keepsake: it is not for sale':`Worth about $${items[id].value}`})];
  function note(t){if(ui)ui.note.textContent=t}
  function showTip(b){const s=!carry&&b?.dataset.id;if(!s||!win||shop&&docked?.id==s){tip.hidden=true;return}
    if(tip.dataset.id!=s||tip.hidden){tip.dataset.id=s;tip.replaceChildren(...about(s).filter(Boolean));if(b.dataset.price)tip.append(el('p',{cls:'val',text:b.dataset.price}))}tip.hidden=false;
    const r=b.getBoundingClientRect(),t=tip.getBoundingClientRect(),x=r.right+10+t.width>innerWidth-8?r.left-10-t.width:r.right+10;tip.style.left=Math.max(8,x)+'px';tip.style.top=Math.max(8,Math.min(r.top,innerHeight-t.height-8))+'px'}
  function dock(b){docked=b&&b.dataset.id?{id:b.dataset.id,i:+b.dataset.i,side:b.dataset.tag}:null;paintDock()}
  function paintDock(){if(!ui)return;const d=docked,box=ui.dock,had=box.contains(document.activeElement)?document.activeElement.textContent:'';
    const id=carry?.id||(d&&(d.side=='stock'||owned()[d.id]>0)?d.id:null);
    if(!id){box.replaceChildren(el('p',{cls:'dim',text:shop?'Choose something from either side.':fine.matches?'Drag to move, right click to split, Shift and click to send across. Drop a thing on yourself to use it.':'Tap a thing to pick it up, then tap where it goes. Hold to take half.'}));return}
    const more=!fine.matches&&!carry?quest(id)?' Keepsake.':` Worth about $${items[id].value}.`:'',btn=(t,on,off)=>el('button',{type:'button',text:t,on,disabled:off}),bs=[];
    if(shop){const st=d?.side=='stock'&&!carry,p=st?buyP(id):sellP(id);bs.push(btn(st?`Buy $${p}`:p>0?`Sell $${p}`:'Not wanted',()=>st?buy(id):sell(id),st?!can(id):!(p>0)))}
    else{bs.push(btn('Use',()=>{if(carry)act('putBack');use(id);dock(null)}));if(!carry&&d.i>=0){if(slots[d.i]?.n>1)bs.push(btn('Split',()=>{act('pick',d.i,true);docked=null;paintDock()}));if(d.i>=HOT)bs.push(btn('To hand',()=>{act('quick',d.i);docked=null;paintDock()}))}}
    box.replaceChildren(icon(iconOf(id)),el('div',{cls:'tx'},el('b',{text:items[id].name}),el('p',{text:carry?`Carrying ${carry.n}. Choose a place for it.`:(items[id].desc||'')+more})),el('div',{cls:'bt'},bs));
    if(had){const q=[...box.querySelectorAll('button')].find(b=>!b.disabled&&b.textContent.split(' ')[0]==had.split(' ')[0]);(q||ui.slots[Math.max(0,focusAt)]).focus()}}
  function paint(){barS.forEach((b,i)=>fill(b,slots[i],i));if(!ui)return;ui.slots.forEach((b,i)=>fill(b,slots[i],i));ui.cash.textContent='$'+rpg.g.money;
    ui.skills?.forEach(([k,n,m])=>{const s=rpg.state.skills?.[k]||{l:0,p:0};n.textContent=s.l;m.style.setProperty('--f',Math.round((s.p||0)*100)+'%');m.parentNode.setAttribute('aria-label',`${SK[k]} ${s.l}`)});
    hand.hidden=!carry;if(carry){setTile(hand.firstChild,iconOf(carry.id));hand.lastChild.textContent=carry.n>1?carry.n:'';moveHand();tip.hidden=true}win.classList.toggle('carrying',!!carry);if(shop)paintShop();paintDock()}
  const moveHand=()=>{hand.style.transform=`translate(${px}px,${py}px)`};
  const slotAt=(x,y)=>{const e=document.elementFromPoint(x,y);return e?.closest?.('.wc-win .wc-slot')||e?.closest?.('.wc-me,.wc-stock')};
  const grids=()=>[...win.querySelectorAll('button:not(:disabled)')].filter(b=>b.getClientRects().length);
  function drop(t,o){if(!t){if(carry&&down?.drag){act('putBack',down.i);note('Nobody litters in Kam Shing. You keep it.')}return}
    if(t.classList.contains('wc-me')){if(carry){const id=carry.id;act('putBack',o?.home);use(id)}return}
    if(t.classList.contains('wc-stock')||t.dataset.tag=='stock'){if(carry){const id=carry.id;act('putBack',o?.home);sell(id)}return}
    act('place',+t.dataset.i,o?.one)}
  function click(b,e={}){const i=+b.dataset.i;focusAt=i;if(b.dataset.tag=='stock'){if(carry){drop(b);return}if(e.shift)buy(b.dataset.id);else dock(b);return}
    note('');if(carry){act('place',i,e.right);if(!carry)dock(null);return}if(shop&&e.shift&&slots[i]){sell(slots[i].id);return}if(e.shift){act('quick',i);return}
    if(shop&&!e.right){dock(b);return}if(slots[i]){docked=null;act('pick',i,e.right)}}
  function wire(){
    win.addEventListener('pointerdown',e=>{const b=e.target.closest('.wc-slot');px=e.clientX;py=e.clientY;if(!b||e.button==1)return;e.preventDefault();b.focus({preventScroll:true});down={b,i:+b.dataset.i,x:px,y:py,btn:e.button,shift:e.shiftKey,touch:e.pointerType!='mouse',stock:b.dataset.tag=='stock',id:b.dataset.id};
      if(b.hasPointerCapture?.(e.pointerId))b.releasePointerCapture(e.pointerId);
      clearTimeout(late);if(down.touch&&!carry&&!down.stock&&!shop)late=setTimeout(()=>{if(down&&!down.drag&&slots[down.i]?.n>1){act('pick',down.i,true);down.done=true}},480)});
    win.addEventListener('pointermove',e=>{px=e.clientX;py=e.clientY;if(down&&!down.drag&&!down.done&&!carry&&Math.hypot(px-down.x,py-down.y)>7){clearTimeout(late);if(down.stock){if(down.id){down.drag=true;down.buy=true;hand.hidden=false;setTile(hand.firstChild,iconOf(down.id));hand.lastChild.textContent=''}}else if(slots[down.i]){down.drag=true;docked=null;act('pick',down.i,down.btn==2)}}
      if(carry||down?.buy)moveHand();if(fine.matches&&e.pointerType=='mouse'&&!down){const b=e.target.closest('.wc-slot');if(b)showTip(b);else tip.hidden=true}});
    win.addEventListener('pointerup',e=>{clearTimeout(late);const d=down;px=e.clientX;py=e.clientY;if(!d)return;
      if(d.buy){down=null;hand.hidden=true;const t=slotAt(px,py);if(t&&t.dataset.tag=='win')buy(d.id)}else if(d.drag){const t=slotAt(px,py);drop(t,{home:d.i});if(carry)act('putBack',d.i);down=null}else{down=null;if(!d.done)click(d.b,{right:d.btn==2,shift:d.shift})}});
    win.addEventListener('pointercancel',()=>{clearTimeout(late);if(down?.drag&&carry)act('putBack',down.i);hand.hidden=!carry;down=null});
    win.addEventListener('dblclick',e=>{const b=e.target.closest('.wc-slot');if(b?.dataset.tag=='stock')buy(b.dataset.id);else if(b&&!shop&&!carry)act('gather',+b.dataset.i)});
    win.addEventListener('click',e=>{const b=e.target.closest('.wc-slot');if(b&&e.detail===0&&!e.pointerType)click(b)});   // screen readers
    win.addEventListener('contextmenu',e=>e.preventDefault());win.addEventListener('pointerleave',()=>tip.hidden=true);
    win.addEventListener('focusin',e=>{const b=e.target.closest('.wc-slot');if(b&&!down){focusAt=+b.dataset.i;const r=b.getBoundingClientRect();if(carry){px=r.left+r.width/2;py=r.top+r.height/2;moveHand()}if(b.matches(':focus-visible'))showTip(b);if(shop&&!carry)dock(b)}else if(!b)tip.hidden=true})}
  // move focus to the nearest control in a direction; also what a gamepad would call
  function nav(k){if(!win)return false;const a=document.activeElement,b=a?.closest?.('.wc-slot');
    if(k=='a'){if(b)click(b);else if(win.contains(a))a.click();return true}if(k=='x'){if(b)click(b,{right:true});return true}if(k=='y'){if(b)click(b,{shift:true});return true}if(k=='b'){if(carry)act('putBack');else close();return true}
    const f=grids();if(!f.includes(a)){(ui.slots[HOT]||f[0]).focus();return true}const r=a.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,[dx,dy]={left:[-1,0],right:[1,0],up:[0,-1],down:[0,1]}[k]||[0,0];
    let best=null,bs=1e9;for(const e of f){if(e==a)continue;const q=e.getBoundingClientRect(),x=q.left+q.width/2-cx,y=q.top+q.height/2-cy,al=x*dx+y*dy,off=Math.abs(x*dy)+Math.abs(y*dx);if(al<6||off>al*2.5+r.width*.4)continue;const s=al+off*2.2;if(s<bs){bs=s;best=e}}best?.focus();return true}
  function shell(title){
    const w=el('section',{cls:'wc-win'+(shop?' trade':''),role:'dialog','aria-modal':'true','aria-label':title}),cash=el('strong',{cls:'cash'}),x=el('button',{type:'button',cls:'x',text:shop?'Done':'Close',on:close});
    const S=Array.from({length:ALL},(_,i)=>mk(i,'win')),grid=el('div',{cls:'wc-grid',role:'group','aria-label':'Bag'},S.slice(HOT)),hot=el('div',{cls:'wc-hot',role:'group','aria-label':'Hotbar'},S.slice(0,HOT));
    const n=el('p',{cls:'wc-note',role:'status'}),d=el('div',{cls:'wc-dock'});ui={slots:S,cash,note:n,dock:d};
    const head=el('header',{},el('h2',{text:title}),el('div',{cls:'money'},icon(TILE.items.indexOf('coin')),cash),!shop&&el('button',{type:'button',text:'Tidy',on:()=>{act('tidy');dock(null);note('You put like with like. It will last until Tuesday.')}}),x);
    let left;if(shop){ui.stock=el('div',{cls:'wc-shelf'});left=el('div',{cls:'wc-stock'},el('h3',{text:'On the counter'}),ui.stock)}
    else{ui.skills=[];left=el('div',{cls:'wc-me','aria-label':'You. Drop a thing here to use it.'},el('div',{cls:'fig','aria-hidden':'true'}),el('div',{cls:'sk'},Object.keys(SK).map(k=>{const v=el('b'),m=el('u');ui.skills.push([k,v,m]);return el('div',{role:'img'},icon(TILE.skill[k]),el('span',{text:SK[k]}),v,m)})))}
    w.append(head,el('div',{cls:'wc-body'},left,el('div',{cls:'wc-mine'},shop&&el('h3',{text:'Your bag'}),grid,hot,n)),d);return w}
  const layer=el('div',{cls:'wc-layer',hidden:true});layer.addEventListener('pointerdown',e=>{if(e.target==layer){if(carry)act('putBack');else close()}});root.append(layer,tip,hand);
  function show(title){if(win)close(true);if(rpg.isOpen())rpg.close();back=back||document.activeElement;sync();win=shell(title);wire();layer.replaceChildren(win);layer.hidden=false;document.body.classList.add('wc-open');focusAt=HOT;docked=null;paint();ui.slots[HOT].focus({preventScroll:true});tip.hidden=true;emit('change');return true}
  function open(){shop=null;return show('Your bag')}
  function close(keep){if(!win)return;clearTimeout(late);if(carry){mv.putBack();sync()}const s=shop;win=ui=shop=down=null;tip.hidden=hand.hidden=true;layer.hidden=true;layer.replaceChildren();document.body.classList.remove('wc-open');paint();
    if(keep!==true){const t=back&&back!=document.body&&back.isConnected?back:document.querySelector('canvas[tabindex]');back=null;t?.focus({preventScroll:true})}try{s?.onClose?.()}catch(e){console.error(e)}emit('change')}
  /* ---------- the counter: bag.trade({title,stock:[{id,price,n?}],prices,onBuy,onSell,onClose}) ---------- */
  const line=id=>shop.stock.find(s=>s.id==id),val=(p,id)=>Math.max(0,Math.round(+(typeof p=='function'?p(id):p?.[id])||0)),buyP=id=>{const p=line(id)?.price;return Math.max(0,Math.round(+(typeof p=='function'?p():p)||0))},sellP=id=>quest(id)?0:val(shop.prices,id);
  const can=id=>{const l=line(id);return!!l&&(l.n==null||l.n>0)&&rpg.g.money>=buyP(id)};
  function buy(id){const l=shop&&line(id);if(!l)return;const p=buyP(id);if(l.n===0)return note('That was the last one.');if(rpg.g.money<p)return note(`You are $${p-rpg.g.money} short, and everyone knows it.`);
    const ok=shop.onBuy?shop.onBuy(id,p):rpg.g.pay(p)!==false&&(rpg.g.give(id),true);if(ok===false)return note('No sale.');if(l.n>0)l.n--;sync();if(ui)note(`Bought ${items[id].name} for $${p}.`);if(win)paint();emit('change')}
  function sell(id){if(!shop)return;const p=sellP(id);if(!(owned()[id]>0))return;if(p<=0)return note(quest(id)?'That is not yours to sell. It is yours to finish.':'They look at it, and then at you, and slide it back.');
    const ok=shop.onSell?shop.onSell(id,p):rpg.g.take(id)!==false&&(rpg.g.earn(p),true);if(ok===false)return note('No sale.');sync();if(ui)note(`Sold ${items[id].name} for $${p}.`);if(win)paint();emit('change')}
  function paintShop(){const at=document.activeElement?.dataset?.tag=='stock'?document.activeElement.dataset.id:null;let ks=[...ui.stock.children];const l=shop.stock.filter(s=>has(s.id));
    if(ks.length!=l.length)ui.stock.replaceChildren(...(ks=l.map((s,i)=>{const b=mk(100+i,'stock');b.append(el('em'));b.dataset.id=s.id;b.classList.add('full');setTile(b,53);setTile(b.firstChild,iconOf(s.id));return b})));
    l.forEach((s,i)=>{const p=buyP(s.id),b=ks[i];b.children[1].textContent=s.n>1?s.n:'';b.lastChild.textContent='$'+p;b.dataset.price=`Costs $${p} here`;b.classList.toggle('poor',!can(s.id));b.setAttribute('aria-label',`${items[s.id].name}, $${p}${can(s.id)?'':s.n===0?', sold out':', too dear'}`)});if(at)ks.find(b=>b.dataset.id==at)?.focus()}
  function trade(o){if(win)close(true);if(rpg.isOpen())rpg.close();shop={title:'Shop',prices:{},...o,stock:(Array.isArray(o.stock)?o.stock:Object.entries(o.stock||{}).map(([id,price])=>({id,price}))).map(s=>({...s}))};const s=shop;win=null;back=back||document.activeElement;sync();shop=s;win=shell(s.title);wire();layer.replaceChildren(win);layer.hidden=false;document.body.classList.add('wc-open');paint();ui.slots[HOT].focus({preventScroll:true});tip.hidden=true;emit('change');return true}
  /* ---------- keys ---------- */
  const typing=e=>/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName||'');
  addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey||typing(e))return;const k=e.key,dg=/^(Digit|Numpad)([1-9])$/.exec(e.code||'')?.[2]||(/^[1-9]$/.test(k)?k:'');
    if(!win){if(dg&&!rpg.isOpen()&&!e.defaultPrevented&&visible()&&!document.querySelector('.ix-ring')){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)select(dg-1,true)}return}
    e.stopImmediatePropagation();const stop=()=>e.preventDefault(),b=document.activeElement?.closest?.('.wc-slot');
    if(/^Arrow/.test(k)){stop();nav(k.slice(5).toLowerCase());return}
    if(k=='Tab'){stop();const f=grids(),i=f.indexOf(document.activeElement);f[(i+(e.shiftKey?-1:1)+f.length)%f.length]?.focus();return}
    if(e.repeat){if(k=='Enter'||k==' ')stop();return}
    if(k=='Escape'){stop();nav('b');return}if(/^[bi]$/i.test(k)){stop();close();return}
    if((k=='Enter'||k==' ')&&b){stop();click(b,{shift:e.shiftKey});return}if(/^[xr]$/i.test(k)&&b){stop();click(b,{right:true});return}
    const h=fine.matches&&win.querySelector('.wc-slot:hover')||b;if(/^u$/i.test(k)&&h?.dataset.id&&!shop){stop();use(h.dataset.id);return}
    if(dg&&!shop&&h&&h.dataset.tag=='win'){stop();const j=dg-1;if(carry)act('place',j);else act('swap',+h.dataset.i,j);showTip(h)}},true);
  rpg.onChange(()=>{sync();paint()});rpg.onOpen?.(()=>{if(win)close(true)});sync();paint();
  return{mount(e){(e||root).append(bar);paint();return bar},open,close:()=>close(),isOpen:()=>!!win,hotbar:bar,selected:()=>sel,select,held,use,trade,nav,data,restore,
    onUse(f){fns.use.add(f);return()=>fns.use.delete(f)},onChange(f){fns.change.add(f);return()=>fns.change.delete(f)},
    get slots(){return slots.map(s=>s&&{...s})},moves:Object.fromEntries(Object.keys(mv).map(k=>[k,(...a)=>act(k,...a)])),carrying:()=>carry&&{...carry}}}
