// Quest, dialogue, trade, journal and bag systems. Story text only ever enters the DOM as textContent.
const V=2,KEY='rpg',SK={talk:'Talk',wits:'Wits',nimble:'Nimble',craft:'Craft'},MAXSK=10,GIFT=5;
const own=(o,k)=>o!=null&&Object.prototype.hasOwnProperty.call(o,k)?o[k]:undefined;
const obj=o=>o&&typeof o=='object'&&!Array.isArray(o)?o:{};
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),num=(x,d,a=0,b=1e9)=>typeof x=='number'&&isFinite(x)?clamp(x,a,b):d;
const hash=s=>{let h=7;for(const c of String(s))h=(h*31+c.codePointAt(0))>>>0;return h};
const cap=s=>s?s[0].toUpperCase()+s.slice(1):s;
// n = name in running text, d = directions
export const PLACES={
  square:{n:'the square',d:'It is the open ground in the middle of the shops.'},
  cart:{n:'the food cart',d:'It stands in the square. Follow the smell.'},
  tea:{n:'the tea house',d:'Ground level, among the shops.'},
  pharmacy:{n:'the pharmacy',d:'Ground level, among the shops.'},
  hardware:{n:'the hardware shop',d:'Ground level, among the shops.'},
  pawn:{n:'the pawn shop',d:'Ground level, among the shops.'},
  clinic:{n:'the clinic',d:'Ground level. The door is open to anyone.'},
  passage:{n:'the covered passage',d:'It is one of the alleys, the one with a roof over it.'}};
for(const[l,b,fl]of[['A','Lucky Court',[3,4]],['B','Fook On House',[2,4]],['C','Jade Mansion',[3]]]){
  PLACES['lobby'+l]={n:`the ${b} lobby`,d:`Go in at the street door of ${b}.`};
  for(const f of fl)PLACES[l+f]={n:`the flat on floor ${f} of ${b}`,d:`Go in through the ${b} lobby and take the stairs to floor ${f}.`};
  PLACES['roof'+l]={n:`the roof of ${b}`,d:`Take the stairs in ${b} all the way up, or cross by the planks from the next roof.`}}
PLACES.home={n:'your flat',d:'Lucky Court, floor 2. Go in through the lobby and up the stairs.'};
export const placeName=id=>own(PLACES,id)?.n||'';

function h(tag,p={},...kids){const e=document.createElement(tag);for(const k in p){const v=p[k];if(v==null||v===false)continue;
  if(k=='text')e.textContent=v;else if(k=='on')e.addEventListener('click',v);else if(k=='cls')e.className=v;else e.setAttribute(k,v===true?'':v)}
  e.append(...kids.flat().filter(x=>x!=null&&x!==false));return e}
// move the focus the way a stick or arrow points: the nearest control in that direction
export function focusMove(root,dir){const f=[...root.querySelectorAll('button,summary,input,select,a[href],[tabindex="0"]')].filter(e=>!e.disabled&&!e.closest('[hidden]')&&(!e.getClientRects||e.getClientRects().length)),a=document.activeElement,i=f.indexOf(a);if(!f.length)return null;
  const go=e=>{e.focus();e.scrollIntoView?.({block:'nearest',inline:'nearest'});return e};if(i<0)return go(f[0]);
  if(a.type=='range'&&/left|right/.test(dir)){a.value=+a.value+(dir=='left'?-1:1)*(+a.step||1)*(a.max-a.min>40*(+a.step||1)?5:1);a.dispatchEvent(new Event('input',{bubbles:true}));return a}
  const r=a.getBoundingClientRect(),v=/up|down/.test(dir),sg=/up|left/.test(dir)?-1:1;let b=null,bs=1e9;for(const e of f){if(e==a)continue;const q=e.getBoundingClientRect(),along=v?(sg>0?q.top-r.bottom:r.top-q.bottom):(sg>0?q.left-r.right:r.left-q.right);if(along<-6)continue;
    const off=v?Math.max(0,q.left-r.right,r.left-q.right):Math.max(0,q.top-r.bottom,r.top-q.bottom),mid=v?Math.abs((q.left+q.right-r.left-r.right)/2):Math.abs((q.top+q.bottom-r.top-r.bottom)/2),sc=Math.max(0,along)+off*3+mid*.15;if(sc<bs){bs=sc;b=e}}
  return b?go(b):null}
// ---- families: everything a life leaves behind is plain JSON, and anything not named here is dropped on load
const txt=(x,n=400)=>typeof x=='string'?x.slice(0,n):'',day0=x=>Math.floor(num(x,1,1)),bad=k=>k=='__proto__'||k=='constructor'||k=='prototype',GATE=6,FULL=12;
const flat=(o,n=40)=>{const r={};for(const[k,v]of Object.entries(obj(o)).slice(0,n))if(!bad(k)&&(typeof v=='boolean'||typeof v=='number'&&isFinite(v)||typeof v=='string'))r[k]=typeof v=='string'?v.slice(0,200):v;return r};
export const cleanLook=o=>{const r=flat(o,60);for(const k in r)if(k!='name'&&typeof r[k]=='string')delete r[k];if(r.name!=null)r.name=txt(String(r.name),28);return r};
const list=(x,n,f)=>(Array.isArray(x)?x:[]).slice(-n).map(f).filter(Boolean);
const REL=['child','sibling','ward'],STEPS=['asked','notice','table','keep','key','heir'];
const cleanTrait=t=>own(SK,t?.skill)?{skill:t.skill,plus:!!t.plus,from:txt(t.from,28)}:null;
const cleanKeep=k=>k&&typeof k=='object'&&txt(k.name)?{id:txt(k.id,40),item:txt(k.item,40)||null,name:txt(k.name,80),from:txt(k.from,12),by:txt(k.by,28),line:txt(k.line)}:null;
const cleanLife=l=>l&&typeof l=='object'?{id:txt(l.id,12),name:txt(l.name,28)||'Someone',look:l.look?cleanLook(l.look):null,relation:REL.includes(l.relation)?l.relation:null,bg:txt(l.bg,40),work:txt(l.work,60),story:txt(l.story,40),end:num(l.end,0),ending:txt(l.ending,80),text:txt(l.text),days:day0(l.days),
  skills:Object.fromEntries(Object.keys(SK).map(k=>[k,Math.floor(num(own(obj(l.skills),k),3,1,MAXSK))])),trait:cleanTrait(l.trait),remembered:list(l.remembered,3,x=>txt(x)||null),open:list(l.open,8,x=>txt(x,80)||null),news:list(l.news,30,x=>txt(x)||null),facts:flat(l.facts),cause:'handover'}:null;
const cleanDraft=d=>d&&typeof d=='object'?{relation:REL.includes(d.relation)?d.relation:'child',sex:d.sex?1:0,name:txt(d.name,28),look:cleanLook(d.look),bg:txt(d.bg,40),trait:own(SK,d.trait)?d.trait:null,own:!!d.own}:null;
const cleanFarewell=w=>w&&typeof w=='object'&&(STEPS.includes(w.stage)||w.stage=='')?{stage:w.stage,day:day0(w.day),ask:num(w.ask,0),no:!!w.no,dish:num(w.dish,0,0,40),page:num(w.page,0,0,9),picks:list(w.picks,3,p=>p&&txt(p.id,40)?{id:txt(p.id,40),line:num(p.line,0,0,2)}:null),heir:cleanDraft(w.heir)}:null;
const paras=t=>String(t??'').split(/\n+/).filter(s=>s.trim()).map(s=>h('p',{text:s.trim()}));

export function createRPG({story,root,save,playerName,random=Math.random,hotkey}){
  const fns={change:new Set,open:new Set,close:new Set,tab:new Set,sleep:new Set},emit=(k,...a)=>{for(const f of[...fns[k]])try{f(...a)}catch(e){console.error(e)}};
  const sub=k=>f=>{fns[k].add(f);return()=>fns[k].delete(f)};
  const safe=(f,d,...a)=>{if(typeof f!='function')return f===undefined?d:f;try{return f(g,...a)}catch(e){console.error('story:',e);return d}};
  // a family trait opens every choice that asks for a skill of 6 or less, but it does not change the odds of a check
  let gating=false;const knack=k=>{const t=S.heir?.trait,l=own(S.skills,k)?.l||0;return t&&!t.plus&&t.skill===k?Math.max(l,GATE):l};
  const pass=x=>{if(!x?.if)return true;const was=gating;if(x.needs)gating=true;try{return!!safe(x.if,false)}finally{gating=was}};
  const Q=id=>own(story.quests,id),I=id=>own(story.items,id),N=id=>own(story.npcs,id),O=id=>own(story.objects,id);

  // several stories can share one game: story.all lists them, story.use(id) turns `story` into another (see library() in family.js)
  const all=story.all||{[story.id||'tap']:story},first=story.first||Object.keys(all)[0],book=id=>own(all,id)||story,useStory=id=>story.use?.(own(all,id)?id:first);
  // ---- state
  const fresh=()=>({v:V,started:false,bg:'',money:0,day:1,skills:{talk:{l:3,p:0},wits:{l:3,p:0},nimble:{l:3,p:0},craft:{l:3,p:0}},items:{},quests:{},flags:{},like:{},res:{},charm:{},tried:{},asked:{},track:null,gen:1,story:first,lifeId:'l1',family:[],heir:null,keepsakes:[],world:{fates:{},priceUp:0,water:''},farewell:null,hair0:null,hour:18});
  let S=fresh(),place=null,depth=0,dirty=false;
  function clean(r){
    if(!r||typeof r!='object'||Array.isArray(r)||!r.started)return null;
    const s=fresh();s.started=true;s.story=own(all,r.story)?r.story:first;const B=book(s.story);s.bg=typeof r.bg=='string'?r.bg:'';s.money=Math.floor(num(r.money,0));s.day=Math.floor(num(r.day,1,1));s.hour=num(r.hour,18,0,23.999);
    for(const k in SK){const q=own(obj(r.skills),k);s.skills[k]=typeof q=='number'?{l:Math.floor(num(q,3,1,MAXSK)),p:0}:{l:Math.floor(num(q?.l,3,1,MAXSK)),p:num(q?.p,0,0,.999)}}
    for(const[k,n]of Object.entries(obj(r.items)))if(I(k)&&num(n,0)>=1)s.items[k]=Math.floor(num(n,0));
    for(const[k,q]of Object.entries(obj(r.quests))){const st=num(q?.s,0);if(!own(B.quests,k)||!st)continue;
      const hs=(Array.isArray(q.h)?q.h:[]).filter(e=>Array.isArray(e)&&num(e[0],0)&&num(e[1],0)).map(e=>[e[0],e[1]]);s.quests[k]={s:st,h:hs.length?hs:[[st,s.day]]}}
    for(const[k,v]of Object.entries(obj(r.flags)))if(k!='__proto__')s.flags[k]=v;
    for(const f of['like','res'])for(const[k,v]of Object.entries(obj(r[f])))if(k!='__proto__'&&typeof v=='number')s[f][k]=num(v,50,0,100);
    for(const[k,v]of Object.entries(obj(r.charm)))if(k!='__proto__'&&Array.isArray(v))s.charm[k]=[num(v[0],0),num(v[1],0)];
    for(const[k,v]of Object.entries(obj(r.tried)))if(k!='__proto__')s.tried[k]=num(v,0);
    for(const[k,v]of Object.entries(obj(r.asked)))if(own(B.npcs,k))for(const[t,l]of Object.entries(obj(v)))if(t!='__proto__'&&Array.isArray(l))(s.asked[k]=s.asked[k]||{})[t]=l.filter(x=>typeof x=='number').slice(-40);
    s.track=typeof r.track=='string'&&s.quests[r.track]?r.track:null;
    // version 1 has none of these: it becomes the first life of a family
    s.gen=Math.floor(num(r.gen,1,1,9999));s.lifeId='l'+s.gen;s.family=list(r.family,200,cleanLife);s.keepsakes=list(r.keepsakes,120,cleanKeep);s.hair0=typeof r.hair0=='number'?num(r.hair0,0,0,4):null;s.farewell=cleanFarewell(r.farewell);
    if(r.heir&&typeof r.heir=='object')s.heir={relation:REL.includes(r.heir.relation)?r.heir.relation:'child',trait:cleanTrait(r.heir.trait),knownAs:txt(r.heir.knownAs,12)};
    const w=obj(r.world);s.world={fates:flat(w.fates,200),priceUp:Math.floor(num(w.priceUp,0,0,3)),water:txt(w.water,40)};return s}
  const read=()=>{try{let r=save?.get(KEY);if(typeof r=='string')r=JSON.parse(r);return clean(r)}catch{return null}};
  function commit(){if(depth){dirty=true;return}dirty=false;try{save?.set(KEY,JSON.parse(JSON.stringify(S)))}catch(e){console.warn('save failed',e)}emit('change')}
  function batch(f){depth++;try{return f()}finally{depth--;if(!depth){if(dirty)commit();tell()}}}
  // news of a quest goes into the open conversation, or over the city if there is none
  let moved=[],follow=null;
  function tell(){const l=moved;moved=[];for(const m of l){if(C?.last?.isConnected){C.last.append(h('div',{cls:'rpg-moved'},h('b',{text:`${m.kind}: ${m.title}`}),m.line&&h('span',{text:m.line})));if(!C.paging){settle();pageOn()}}else toast(`${m.kind}: ${m.title}`,'quest')}
    if(follow){const t=follow;follow=null;if(S.track&&Q(t))toast(`Now following: ${Q(t).title}`,'quest')}}

  const isDone=id=>!!S.quests[id]&&(Q(id).done||[]).includes(S.quests[id].s);
  const active=()=>Object.keys(S.quests).filter(k=>!isDone(k));
  const count=(n,name)=>n>1?`${name} ×${n}`:name;
  const g={
    stage:q=>own(S.quests,q)?.s||0,
    setStage(q,n){const d=Q(q);if(!d)return console.warn('no quest',q);const c=own(S.quests,q);if(c&&n<=c.s)return; // the journal only moves forward
      const e=c||(S.quests[q]={s:0,h:[]});e.s=n;e.h.push([n,S.day]);
      if(isDone(q)){if(S.track==q){S.track=active().pop()||null;follow=S.track}}else if(!S.track||isDone(S.track))S.track=q;
      moved.push({q,kind:isDone(q)?'Quest complete':c?'Journal updated':'New quest',title:d.title,line:lineOf(q,n)});commit();if(!depth)tell()},
    has:(i,n=1)=>(own(S.items,i)||0)>=n,
    give(i,n=1){if(!I(i))return console.warn('no item',i);if(!(n>=1))return;S.items[i]=(own(S.items,i)||0)+n;toast(`Received ${count(n,I(i).name)}`);commit()},
    take(i,n=1){if(!(n>=1)||!g.has(i,n))return false;if(!(S.items[i]-=n))delete S.items[i];toast(`Removed from your bag: ${count(n,I(i).name)}`);commit();return true},
    get money(){return S.money},
    pay(n){n=Math.round(n);if(!(n>=0)||S.money<n)return false;if(n){S.money-=n;toast(`Paid $${n}`);commit()}return true},
    earn(n){n=Math.round(n);if(!(n>0))return;S.money+=n;toast(`Received $${n}`);commit()},
    flag:k=>own(S.flags,k)??false,setFlag(k,v=true){S.flags[k]=v;commit()},
    skill:k=>gating?knack(k):own(S.skills,k)?.l||0,
    // amount is in levels: 0.1 is a tenth of the way to the next one
    train(k,a=.1){const s=own(S.skills,k);if(!s||!(a>0)||s.l>=MAXSK)return;s.p+=a;let up=false;while(s.p>=.9999&&s.l<MAXSK){s.p=Math.max(0,s.p-1);s.l++;up=true}if(s.l>=MAXSK)s.p=0;if(up)toast(`${SK[k]} is now ${s.l}`,'skill');commit()},
    like:n=>own(S.like,n)??N(n)?.like??50,
    addLike(n,a){if(!N(n)||!isFinite(a))return;S.like[n]=clamp(g.like(n)+a,0,100);commit()},
    get name(){return(typeof playerName=='function'?playerName():playerName)||'Neighbour'},
    get bg(){return S.bg},
    // the family, as the story sees it
    get gen(){return S.gen},get heir(){return S.heir},get parent(){return S.family.at(-1)||null},get elder(){return S.family.map(l=>l.name)},
    // copies, oldest first: a story may read these but never change them. by = the name of whoever kept it, line = why
    get keepsakes(){return S.keepsakes.map(({id,item,name,by,line})=>({id,item,name,by,line}))},
    get family(){return S.family.map(({name,story,end,relation,remembered,facts})=>({name,story,end,relation,remembered:[...(remembered||[])],facts:{...facts}}))},
    fate:n=>own(S.world.fates,n)||'',keepsake:k=>S.keepsakes.some(x=>x.item===k||x.id===k),get place(){return place},get day(){return S.day},get hour(){return S.hour??18},
    sleep(){S.day++;S.hour=7;emit('sleep');toast(`You sleep. Day ${S.day} begins.`);commit()}};

  const chance=(skill,dc,like=50)=>Math.round(clamp(60+12*(g.skill(skill)-dc)+(like-50)*.2,10,95));
  function roll(skill,pc,key){const ok=random()*100<pc;if(S.tried[key]!=S.day){S.tried[key]=S.day;g.train(skill,ok?.12:.08)}return ok} // one lesson per check per day
  const whereOf=id=>{const w=own(Q(id).where,g.stage(id));return typeof w=='string'?w:safe(w,null)||null};
  const lineOf=(id,s)=>String(safe(own(Q(id).stages,s),'')??'');
  function objective(){const a=active(),id=a.includes(S.track)?S.track:a[a.length-1];if(!id)return null;const p=whereOf(id);return{quest:id,title:Q(id).title,text:lineOf(id,g.stage(id)),place:p,placeName:placeName(p)}}
  const markers=()=>{const o=objective();return[...new Set([o?.place,...active().map(whereOf)].filter(Boolean))]};
  const quests=()=>Object.keys(S.quests).map(id=>({id,title:Q(id).title,stage:g.stage(id),done:isDone(id),tracked:objective()?.quest==id,text:lineOf(id,g.stage(id)),place:isDone(id)?null:whereOf(id),history:S.quests[id].h.map(([s,day])=>({stage:s,day,text:lineOf(id,s)})).filter(e=>e.text)}));

  // ---- window shell
  const layer=h('div',{cls:'rpg-layer',hidden:true}),toasts=h('div',{cls:'rpg-toasts',role:'status','aria-live':'polite'});root.append(layer,toasts);
  let win=null,back=null,C=null,uid=0;
  let quiet=false;function toast(text,kind=''){if(!text||quiet)return;const t=h('div',{cls:'rpg-toast '+kind,text});toasts.append(t);while(toasts.children.length>3)toasts.firstChild.remove();setTimeout(()=>t.remove(),kind=='quest'?6000:4200)}
  function meter(label,v,max,text){const cells=h('span',{cls:'rpg-tiles',role:'meter','aria-label':label,'aria-valuemin':0,'aria-valuemax':max,'aria-valuenow':Math.round(v*100)/100,'aria-valuetext':text});
    for(let i=0;i<10;i++){const c=h('i');c.style.setProperty('--f',Math.round(clamp(v/max*10-i,0,1)*100)+'%');cells.append(c)}return cells}
  function open(kind,title,sub,extra=[],cls=''){
    const was=!!win;if(!was)back=document.activeElement;const id='rpg-t'+ ++uid;C=null;
    const menu=kind=='menu',head=h('header',{cls:'rpg-head'},h('div',{cls:'rpg-who'+(menu?' off':'')},h('h2',{id,text:title}),sub&&h('span',{text:sub})),h('div',{cls:'rpg-extra','data-list':menu||null},extra),
      h('button',{cls:'rpg-x',type:'button',on:close,text:kind=='talk'?'Goodbye':kind=='look'?'Leave':'Close'}));
    win=h('section',{cls:'rpg-win '+kind+(cls?' '+cls:'')+(was?'':' enter'),role:'dialog','aria-modal':'true','aria-labelledby':id,tabindex:-1},head);
    win.kind=cls||kind;layer.className='rpg-layer '+kind;layer.replaceChildren(win);layer.hidden=false;return was}
  function close(){if(!win)return;win=C=null;layer.hidden=true;layer.replaceChildren();const b=back;back=null;
    const t=b&&b!=document.body&&b.isConnected?b:document.querySelector('canvas[tabindex]');t?.focus({preventScroll:true});emit('close')}
  const opened=(was,...a)=>{if(!was)emit('open',...a);return true};
  const focusables=()=>[...win.querySelectorAll('button,summary,input,select,[tabindex="0"]')].filter(e=>!e.disabled&&!e.closest('[hidden]')&&(e.getClientRects?.().length??1));

  addEventListener('keydown',e=>{
    if(!win||e.ctrlKey||e.metaKey||e.altKey)return;e.stopImmediatePropagation();const k=e.key,act=document.activeElement,hk=hotkey?.(e)??({e:'act',E:'act',j:'journal',J:'journal',b:'bag',B:'bag'})[k];if(win.grab){e.preventDefault();win.grab(e);return}
    if(win.mapKey&&act?.tagName=='CANVAS'&&win.mapKey(e)){e.preventDefault();return}
    const stop=()=>e.preventDefault();if(act?.type=='text'&&k!='Tab'&&k!='Escape')return; // letters belong to the name being typed
    if(k=='Tab'){stop();const f=focusables();if(!f.length)return;const i=f.indexOf(act);f[i<0?(e.shiftKey?f.length-1:0):(i+(e.shiftKey?-1:1)+f.length)%f.length].focus();return}
    if(/^Arrow/.test(k)){if(act?.type=='range'&&/Left|Right/.test(k)||act?.dataset?.keys)return;const l=act?.closest?.('[data-list]');if(!l&&win.querySelector('input,.free')){stop();focusMove(win,k.slice(5).toLowerCase());return}if(!l){if(!win.contains(act)||act==win){stop();focusables()[0]?.focus()}return}
      stop();const f=[...l.querySelectorAll('button')].filter(b=>!b.disabled);f[(f.indexOf(act)+(/Down|Right/.test(k)?1:-1)+f.length)%f.length]?.focus();return}
    if(/^Page/.test(k)){const l=win.querySelector('.rpg-scroll');if(l){stop();l.scrollTop+=(k=='PageDown'?.8:-.8)*l.clientHeight}return}
    if(e.repeat){if(k=='Enter'||k==' ')stop();return}
    if(k=='Escape'||hk=='act'){stop();close();return}
    if(tabs.some(t=>t.id==hk)){stop();win.kind==hk?close():openTab(hk);return}
    if(/^[1-9]$/.test(k)){stop();win.querySelector(`[data-n="${k}"]:not(:disabled)`)?.click()}
  },true);

  // ---- conversation
  // C: {log,choice,topicBox,like(),addLike(n),key,topics(),asked,nodes}
  function startTalk({title,job,key,like,addLike,topics,nodes,shop,kind='talk'}){
    const talk=kind=='talk',mood=h('div',{cls:'rpg-like'}),was=open(kind,title,job,talk?[mood]:[]);
    const log=h('div',{cls:'rpg-log rpg-scroll',role:'log','aria-live':'polite','aria-label':talk?'Conversation':'What you see',tabindex:0}),choice=h('div',{cls:'rpg-replies','data-list':true,role:'group','aria-label':'Replies'});
    const main=h('div',{cls:'rpg-main'},log,choice),side=h('nav',{cls:'rpg-topics rpg-side','data-list':true,'aria-label':'Topics'});
    win.append(h('div',{cls:'rpg-body'},main,talk&&side));
    log.addEventListener('scroll',()=>{if(C?.log==log)more(C)});C={log,choice,side,mood,main,key,like,addLike,topics,nodes,shop,talk,title,asked:new Set};paintLike();return was}
  function paintLike(){if(!C?.talk)return;const v=Math.round(C.like()),w=v<20?'Hostile':v<40?'Wary':v<60?'Neutral':v<80?'Friendly':'Trusts you';
    if(C.shown===v)return;C.shown=v;C.mood.replaceChildren(h('span',{text:w}),meter('How much they like you',v,100,`${v} out of 100, ${w}`))}
  // one exchange: what you said, any check result, the answer
  function say(said,text,result){const c=C;c.log.querySelectorAll('.now').forEach(e=>e.classList.remove('now'));
    const e=h('div',{cls:'rpg-line now'},said&&h('p',{cls:'said',text:said}),result&&h('p',{cls:'rpg-check '+(result.ok?'ok':'no'),text:result.text}),paras(text));
    if(e.childNodes.length)c.log.append(e);while(c.log.children.length>60)c.log.firstChild.remove();c.last=e}
  function settle(){const c=C;if(!c)return;paintLike();if(c.last?.isConnected){c.log.scrollTop=0;fit(c);c.log.scrollTop=c.last.getBoundingClientRect().top-c.log.getBoundingClientRect().top-6;more(c)}}
  // a long answer gets a taller window, and says so if it still runs on
  function fit(c){if(!win||win.classList.contains('menu'))return;win.style.height='';const room=c.log.clientHeight,need=c.last.offsetHeight+10;if(need>room&&room)win.style.height=Math.round(Math.min(win.offsetHeight+need-room,innerHeight*.72))+'px'}
  function more(c){c.main.classList.toggle('more',!c.paging&&c.log.scrollHeight-c.log.scrollTop-c.log.clientHeight>14)} // start of the newest line, not its end
  // a staged moment: the window steps aside, still open underneath, and comes back when the scene ends or is skipped
  let stager=null;function stage(q){if(!stager||!win||!q)return false;const w=win,end=()=>{layer.classList.remove('staged');if(win!==w)return;w.grab=null;settle();(w.querySelector('.rpg-replies:not([hidden]) button:not(:disabled),.rpg-topics button:not(:disabled),.fam-foot button:not(:disabled)')||w).focus({preventScroll:true})};
    try{if(!pass(q))return false;layer.classList.add('staged');w.grab=()=>stager.skip();if(stager.play(q,end))return true}catch(e){console.error('stage:',e)}end();return false}
  const row=(n,text,hint,on,o={})=>h('button',{type:'button','data-n':n<=9?n:null,'data-k':o.key,cls:o.cls,disabled:o.disabled,'aria-description':o.mark,on},h('b',{'aria-hidden':'true',text:n<=9?n:''}),h('span',{text}),hint&&h('em',{text:hint}));
  // when the newest words run past the edge of the box, the replies wait behind "Read on"
  const below=()=>C?.last?.isConnected?C.last.getBoundingClientRect().bottom-C.log.getBoundingClientRect().bottom:0;
  function pageOn(){const c=C;if(!c||c.paging||below()<=10)return;const kids=[...c.choice.childNodes],hid=c.choice.hidden,ask=win.classList.contains('asking'),off=[...c.side.children].map(b=>b.disabled);c.paging=true;
    const done=()=>{c.paging=false;if(C!==c)return;c.choice.replaceChildren(...kids);c.choice.hidden=hid;win.classList.toggle('asking',ask);[...c.side.children].forEach((b,i)=>b.disabled=!!off[i]);c.log.scrollTop+=Math.max(0,below()+8);(kids.length?c.choice:c.side).querySelector('button:not(:disabled)')?.focus({preventScroll:true})};
    const next=()=>{if(C!==c)return;c.log.scrollTop+=Math.min(below()+8,c.log.clientHeight-34);if(below()<=10)last()},last=()=>{b.querySelector('span').textContent='Go on';b.onclick=done};
    const b=row(1,'Read on','',()=>{});b.onclick=next;[...c.side.children].forEach(x=>x.disabled=true);c.choice.replaceChildren(b);c.choice.hidden=false;win.classList.add('asking');c.log.scrollTop=0;c.log.scrollTop=c.last.getBoundingClientRect().top-c.log.getBoundingClientRect().top-6;
    if(below()<=10)last();b.focus({preventScroll:true})}
  function choose(opts){C.paging=false;const c=C,had=win.contains(document.activeElement)?document.activeElement.dataset.k:null;
    if(!opts&&!c.talk)opts=[c.again&&{text:'Look again',run:c.again},{text:'Leave it',run:close}].filter(Boolean);
    c.choice.replaceChildren(...(opts||[]).map((o,i)=>row(i+1,o.text,o.hint,o.run,{disabled:o.disabled})));c.choice.hidden=!opts;
    win.classList.toggle('asking',!!opts);
    if(c.talk){const ts=[...c.topics(),c.shop&&{id:'~shop',label:'Buy and sell',run:trade,cls:'deal'},{id:'~charm',label:'Persuade',run:()=>persuade(true),cls:c.shop?'':'deal'}].filter(Boolean);
      c.side.replaceChildren(...ts.map((t,i)=>row(opts?99:i+1,t.label,'',()=>{c.asked.add(t.id);t.seen?.();t.run()},{key:t.id,disabled:!!opts,mark:t.fresh?.()?'New':null,cls:[t.cls,t.fresh?t.fresh()?'new':'asked':c.asked.has(t.id)&&'asked'].filter(Boolean).join(' ')})))}
    settle();const at=opts?c.choice.querySelector('button:not(:disabled)'):[...c.side.querySelectorAll('button')].find(b=>b.dataset.k==had)||c.side.querySelector('button');
    (at||win).focus({preventScroll:true});if(!opts)at?.scrollIntoView?.({block:'nearest'});pageOn()}
  function runNode(id,said,result){const c=C,n=typeof id=='string'?own(c.nodes,id):id;
    if(!n){if(id!=null)console.warn('no node',id);if(said||result)say(said,'',result);return choose(null)}
    batch(()=>{say(said,safe(n.text,''),result);if(n.do)safe(n.do)});if(C!==c)return;
    const opts=(n.options||[]).map((o,i)=>({o,i})).filter(({o})=>pass(o)).map(({o,i})=>{const pc=o.check&&chance(o.check.skill,o.check.dc,c.like()),text=String(safe(o.text,'')),nd=o.needs,short=nd&&knack(nd.skill)<nd.level;
      return{text,disabled:!!short,hint:short?`Needs ${SK[nd.skill]||nd.skill} ${nd.level}, you have ${g.skill(nd.skill)}`:pc&&`${SK[o.check.skill]} ${pc}%`,run(){
        batch(()=>{let ok=true,res;if(o.check){ok=roll(o.check.skill,pc,`${c.key}/${typeof id=='string'?id:''}/${i}`);res={ok,text:`${SK[o.check.skill]} check, ${pc}% chance: ${ok?'you succeed.':'you fail.'}`}}
          if(ok&&o.do)safe(o.do); // with a check, effects belong to success
          const to=ok?o.to:o.fail;if(to!=null)runNode(to,text,res);else if(o.end&&ok&&!res)close();else runNode(null,text,res)})}}});
    choose(opts.length?opts:null);if(n.stage&&C===c)stage(n.stage)}

  // each try is worth less than the last, for good
  const worth=(n,a)=>Math.max(0,Math.round(a*.6**n)-(n>3?1:0));
  function persuade(first){const c=C,k=c.key,u=()=>own(S.charm,k)||[0,0],[a,b]=u(),pc=chance('talk',3+a,c.like()),up=(i)=>{const x=[...u()];x[i]++;S.charm[k]=x};
    if(first)say('Persuade',a>3&&b>3?`${c.title} has had enough flattery and gifts from you.`:'How do you want to win them over?');
    choose([a>3?{text:'Compliment',hint:'Heard it all before',disabled:true}:{text:'Compliment',hint:`Talk ${pc}%`,run:()=>batch(()=>{const ok=roll('talk',pc,k+'/~charm'),v=ok?worth(a,6):-2;up(0);c.addLike(v);commit();
        say('Compliment','',{ok,text:`Talk check, ${pc}% chance: ${ok?`you succeed. ${c.title} likes you a little more (+${v}).`:`you fail. ${c.title} finds it false (−2).`}`});persuade()})},
      b>3?{text:'Small gift',hint:'Will take no more',disabled:true}:{text:`Small gift ($${GIFT})`,hint:S.money<GIFT?'Not enough money':'',disabled:S.money<GIFT,run:()=>batch(()=>{if(!g.pay(GIFT))return persuade();const v=worth(b,8);up(1);c.addLike(v);commit();
        say(`Small gift ($${GIFT})`,'',{ok:true,text:`${c.title} accepts it and likes you more (+${v}).`});persuade()})},
      {text:'Talk about something else',run:()=>choose(null)}])}

  // a fingerprint of everything a topic would say now: the answer and the replies it offers
  const says=(id,t)=>{const n=own(N(id).nodes,t.node);return n?[hash(safe(n.text,'')),...(n.options||[]).filter(pass).map(o=>hash(safe(o.text,'')))]:[]};
  function talk(id){const n=N(id);if(!n||!pass(n))return false;
    const was=startTalk({title:n.name,job:n.job,key:id,like:()=>g.like(id),addLike:v=>g.addLike(id,v),nodes:n.nodes,shop:n.shop,
      topics:()=>(n.topics||[]).filter(pass).map(t=>({id:t.id,fresh:()=>says(id,t).some(x=>!own(own(S.asked,id),t.id)?.includes(x)),seen(){const a=S.asked[id]||(S.asked[id]={});a[t.id]=[...new Set([...(own(a,t.id)||[]),...says(id,t)])].slice(-40);commit()},label:cap(String(safe(t.label,''))),run:()=>runNode(t.node,cap(String(safe(t.label,'')))) }))});
    const gr=(n.greet||[]).find(pass);opened(was,'talk',id);if(!C)return true;
    if(gr?.node)runNode(gr.node);else{batch(()=>{say('',safe(gr?.text,'')||'Yes?');if(gr?.do)safe(gr.do)});choose(null)}return true}

  function talkResident({name='A neighbour',job='',say:hello}={}){
    const key='res:'+name,like=()=>own(S.res,name)??50,seed=hash(name),sm=story.small||{};
    const addLike=v=>{S.res[name]=clamp(like()+v,0,100);const ks=Object.keys(S.res);if(ks.length>400){delete S.res[ks[0]];delete S.charm['res:'+ks[0]];delete S.tried['res:'+ks[0]+'/~chat'];delete S.tried['res:'+ks[0]+'/~charm']}commit()};
    const jk=Object.keys(sm.byJob||{}).find(k=>k.toLowerCase()==String(job).toLowerCase()),lines=[...(jk?sm.byJob[jk]:[]),...(jk?[]:sm.any||[])],any=sm.any||[];
    let nw=0,nc=0,nr=0,nl=0;const up=g.stage('farewell')==10,bye=up&&sm.leaving||[],byeHello=up&&sm.leavingHello||[]; // the farewell notice is on the wall
    const warm=()=>{if(S.tried[key+'/~chat']!=S.day&&like()<65){S.tried[key+'/~chat']=S.day;addLike(2)}};
    const pick=(l,n)=>l.length?String(safe(l[(seed+S.day+n)%l.length],'')):'';
    const rumours=(story.rumours||[]);
    const topics=()=>{const o=objective(),t=[
      bye.length&&{id:'leaving',label:'The notice',run:()=>{const x=nl<bye.length?pick(bye,nl++):'I have said all I know how to say about it.';warm();say('The notice',x);choose(null)}},
      {id:'work',label:job?'Your work':'Your day',run:()=>{const said=job?'Your work':'Your day',x=nw<lines.length?pick(lines,nw++):'That is about all there is to tell.';warm();say(said,x);choose(null)}},
      jk&&any.length&&{id:'chat',label:'Life in Kam Shing',run:()=>{const x=nc<any.length?pick(any,nc++):'You know the place as well as I do.';warm();say('Life in Kam Shing',x);choose(null)}},
      {id:'news',label:'Any news?',run:()=>{const l=rumours.filter(pass);let x;if(like()<30)x='Not for you.';else if(nr>=Math.min(l.length,like()>=60?4:2))x=nr?'That is all I have heard.':'Quiet, for once.';else x=String(safe(l[(seed+S.day+nr++)%l.length].text,''));say('Any news?',x);choose(null)}},
      o?.place&&{id:'way',label:`The way to ${o.placeName||o.place}`,run:()=>{const said=`The way to ${o.placeName||o.place}`,p=own(PLACES,o.place);say(said,place==o.place?'You are standing in it.':like()<20?'Find it yourself.':p?p.d:'I could not tell you.');choose(null)}}];return t.filter(Boolean)};
    const was=startTalk({title:name,job,key,like,addLike,topics,nodes:{}});opened(was,'resident',name);if(!C)return true;
    const v=like();say('',v<30?'What do you want now?':v>=60?`Good to see you again, ${g.name}.`:byeHello.length?pick(byeHello,0):hello||S.gen>1&&seed%3==0&&`You are ${S.family.at(-1).name}’s, aren’t you? I knew it by the way you take the stairs.`||['Evening.','Mind the wet step.','Yes, neighbour?'][seed%3]);choose(null);return true}

  function examine(id){const o=O(id);if(!o||!pass(o))return false;
    const start=()=>o.nodes?safe(o.start,'start')||'start':o.node,nodes=o.nodes||{};
    const was=startTalk({kind:'look',title:o.name,job:cap(String(safe(o.verb,'')||'')),key:'obj:'+id,like:()=>50,addLike(){},topics:()=>[],nodes});opened(was,'examine',id);if(!C)return true;
    const c=C,s=start(),first=typeof s=='string'?own(nodes,s):s;runNode(s);if(C===c&&first?.options?.length>1)c.again=()=>examine(id);return true}

  // ---- trade
  const buyPrice=(p,l)=>Math.max(1,Math.round(p*(1-(l-50)/250)))+S.world.priceUp;
  function sellPrice(id,shop,l){const v=I(id)?.value||0,r=shop.buys??.5;if(v<=0||r<=0)return 0;let p=Math.round(v*r*(1+(l-50)/250));const s=own(shop.sells,id);if(s!=null)p=Math.min(p,buyPrice(s,l)-1-S.world.priceUp);return Math.max(0,p)}
  // another counter may take over (bag.js): it gets the same prices, and settles quietly
  let ext=null;
  function trade(){const c=C,shop=c.shop;if(ext){const l=()=>c.like();close();ext({title:c.title,stock:Object.keys(shop.sells||{}).filter(I).map(id=>({id,price:()=>buyPrice(shop.sells[id],l())})),prices:id=>sellPrice(id,shop,l()),
      onBuy(id,p){if(S.money<p)return false;S.money-=p;S.items[id]=(own(S.items,id)||0)+1;commit()},onSell(id,p){if(!g.has(id)||!(p>0))return false;if(!--S.items[id])delete S.items[id];S.money+=p;commit()}});return}
    const note=h('p',{cls:'rpg-note',role:'status',text:'Prices shift with how much they like you.'}),pane=h('div',{cls:'rpg-shop rpg-scroll'}),cash=h('strong');
    const box=h('div',{cls:'rpg-main'},h('div',{cls:'rpg-till'},cash,note,h('button',{type:'button',text:'Done trading',on:()=>{box.replaceWith(c.main);win.classList.remove('trading');say('Buy and sell','Anything else?');choose(null)}})),pane);
    c.main.replaceWith(box);win.classList.add('trading');
    const line=(id,verb,price,why,n,run)=>h('div',{cls:'rpg-ware'},h('div',{},h('b',{text:n>1?`${I(id).name} ×${n}`:I(id).name}),h('p',{text:I(id).desc||''})),
      h('button',{type:'button','data-k':verb+id,'aria-label':`${verb} ${I(id).name} for $${price}${why?`, ${why.toLowerCase()}`:''}`,'aria-disabled':why?'true':null,text:`${verb} $${price}`,on:()=>{if(why){note.textContent=why+'.';return}run()}}));
    function paint(k,i=0){const l=c.like();cash.textContent=`You have $${S.money}`;const top=pane.scrollTop;
      const buy=Object.keys(shop.sells||{}).filter(I).map(id=>{const p=buyPrice(shop.sells[id],l);return line(id,'Buy',p,S.money<p?'You cannot afford that':'',1,()=>{if(S.money<p)return;S.money-=p;S.items[id]=(own(S.items,id)||0)+1;commit();note.textContent=`Bought ${I(id).name} for $${p}.`;paint('Buy'+id)})});
      const sell=Object.keys(S.items).filter(id=>I(id)&&sellPrice(id,shop,l)>0).map((id,j)=>{const p=sellPrice(id,shop,l);return line(id,'Sell',p,'',S.items[id],()=>{if(!g.has(id))return;if(!--S.items[id])delete S.items[id];S.money+=p;commit();note.textContent=`Sold ${I(id).name} for $${p}.`;paint('Sell'+id,j)})});
      pane.replaceChildren(h('section',{'data-list':true,'aria-label':'For sale'},h('h3',{text:'For sale'}),buy.length?buy:h('p',{cls:'dim',text:'Nothing on the shelf today.'})),
        h('section',{'data-list':true,'aria-label':'From your bag'},h('h3',{text:'From your bag'}),sell.length?sell:h('p',{cls:'dim',text:shop.buys===0?'This shop does not buy.':'You carry nothing they would buy.'})));
      pane.scrollTop=top;const bs=[...pane.querySelectorAll('button')],ss=bs.filter(b=>b.dataset.k.startsWith('Sell'));(bs.find(b=>b.dataset.k==k)||(k?.startsWith('Sell')&&ss[Math.min(i,ss.length-1)])||bs[0]||box.querySelector('button')).focus({preventScroll:!!k})}
    c.side.querySelectorAll('button').forEach(b=>b.disabled=true);paint()}

  // ---- journal and bag
  // one menu, many tabs; main.js adds the map, the settings and the help
  const tabs=[{id:'journal',label:'Quests',render:journal},{id:'bag',label:'Bag',render:bag},{id:'you',label:'Character',render:you}];
  let last='journal',beside=null;
  function openTab(id=last){const t=tabs.find(t=>t.id==id)||tabs[0];if(t.go){close();return t.go()}last=t.id;const was=open('menu',t.title||t.label,'',tabs.map(q=>h('button',{type:'button',cls:'rpg-tab','data-tab':q.id,'aria-pressed':String(q==t),text:q.label,on:()=>openTab(q.id)})),t.id);
    const body=h('div',{cls:'rpg-body'});win.append(body);const w=win;t.render(body,w);if(win===w&&!w.contains(document.activeElement))w.querySelector(`[data-tab="${t.id}"]`).focus({preventScroll:true});emit('tab',t.id,body);opened(was,t.id);return true}
  const stepTab=d=>openTab(tabs[(tabs.findIndex(t=>t.id==last)+d+tabs.length)%tabs.length].id);
  function addTab(t,before){const same=tabs.findIndex(q=>q.id==t.id);if(same>=0){tabs[same]=t;return}const i=tabs.findIndex(q=>q.id==before);tabs.splice(i<0?tabs.length:i,0,t)}
  const openJournal=()=>openTab('journal'),openBag=()=>openTab('bag');
  function journal(body){const pane=h('div',{cls:'rpg-main rpg-scroll',tabindex:0,'aria-label':'Active quests'}),side=h('div',{cls:'rpg-side rpg-scroll',tabindex:0,'aria-label':'Completed quests'});body.append(pane,side);const all=quests();
    const old=(q,n)=>q.history.slice(0,n).reverse().map(e=>h('p',{cls:'past'},h('b',{text:`Day ${e.day}`}),h('span',{text:e.text})));
    const paint=f=>{const a=quests().filter(q=>!q.done).sort((x,y)=>y.tracked-x.tracked);
      pane.replaceChildren(h('h3',{cls:'top',text:'Open quests'}),...(a.length?a.map(q=>h('article',{cls:'rpg-quest'+(q.tracked?' on':'')},h('h4',{text:q.title}),
        h('button',{type:'button','data-q':q.id,'aria-pressed':String(q.tracked),'aria-label':`Follow ${q.title}`,text:q.tracked?'Following':'Follow',on:()=>{track(q.id);paint(q.id)}}),
        h('div',{},h('p',{cls:'goal',text:q.text}),q.place&&h('p',{cls:'spot',text:beside?.(q.id)||'Go to '+(placeName(q.place)||q.place)+'.'}),q.history.length>1&&h('details',{},h('summary',{text:'Earlier'}),old(q,-1))))):[h('p',{cls:'dim',text:'No open quests. Talk to people in the square and ask for news.'})]));
      if(f)[...pane.querySelectorAll('button')].find(b=>b.dataset.q==f)?.focus()};paint();
    const d=all.filter(q=>q.done).reverse();side.append(h('h3',{text:'Completed'}),...(d.length?d.map(q=>h('details',{},h('summary',{text:q.title}),old(q))):[h('p',{cls:'dim',text:'Nothing finished yet.'})]))}
  // a plain list; bag.js may take the whole mount over (see onTab)
  function bag(body){const note=h('p',{cls:'rpg-note',role:'status'}),cash=h('p',{cls:'cash'}),pane=h('div',{cls:'rpg-main rpg-scroll',id:'bagmount',tabindex:0,'aria-label':'Items'}),w=win;body.append(pane);
    const paint=k=>{const ids=Object.keys(S.items).filter(I);cash.textContent=`You have $${S.money}`;
      pane.replaceChildren(cash,note,...(ids.length?ids.map(id=>h('div',{cls:'rpg-ware'},h('div',{},h('b',{text:count(S.items[id],I(id).name)}),h('p',{text:I(id).desc||''})),
        I(id).use&&h('button',{type:'button','data-k':id,'aria-label':'Use '+I(id).name,text:'Use',on:()=>{if(!g.has(id))return;const r=batch(()=>safe(I(id).use,''));if(win!==w)return;note.textContent=typeof r=='string'&&r?r:`You use ${I(id).name}.`;paint(id);pane.scrollTop=0}}))):[h('p',{cls:'dim',text:'Your bag is empty. Shops sell useful things, and neighbours lend them.'})]));
      if(k)([...pane.querySelectorAll('button')].find(b=>b.dataset.k==k)||pane).focus({preventScroll:true})};paint()}
  function you(body){const b=(story.backgrounds||[]).find(x=>x.id==S.bg),pane=h('div',{cls:'rpg-main rpg-scroll',id:'youmount'});body.append(pane);
    pane.append(h('h3',{cls:'top',text:g.name}),b&&h('p',{cls:'spot',text:b.name}),b&&h('p',{cls:'goal',text:b.desc}),h('p',{cls:'cash',text:`Day ${S.day}. $${S.money} in your pocket.`}),h('div',{cls:'rpg-skills'},...Object.keys(SK).map(s=>{const{l,p}=S.skills[s],pc=Math.round(p*100);return h('div',{cls:'rpg-skill'},h('b',{text:SK[s]}),h('span',{text:l}),meter(SK[s],l+p,MAXSK,`Level ${l}, ${pc}% towards the next`))})),h('p',{cls:'dim',text:'Skills grow when you use them.'}))}
  const track=id=>{if(!S.quests[id]||isDone(id))return false;S.track=id;commit();return true};
  function cycle(d=1){const a=active();if(!a.length)return null;const i=a.indexOf(objective()?.quest);track(a[(i+d+a.length)%a.length]);return objective()}
  // a window for others to fill
  function panel(kind,title,sub,build){const was=open(kind,title,sub);build(win);if(!win.contains(document.activeElement)||document.activeElement==win)(win.querySelector('.first')||win.querySelector('button:not(.rpg-x)')||win).focus({preventScroll:true});opened(was,kind)}

  function newGame(bgId){close();useStory(first);const b=(story.backgrounds||[]).find(x=>x.id==bgId)||story.backgrounds?.[0];S=fresh();S.started=true;
    batch(()=>{if(b){S.bg=b.id;S.money=b.money||0;for(const k in SK)S.skills[k].l=clamp(b.skills?.[k]??3,1,MAXSK);for(const[i,n]of Object.entries(b.items||{}))if(I(i))S.items[i]=n}
      if(story.start)safe(story.start);commit()});return true}
  function load(){const s=read();if(!s)return false;close();S=s;useStory(S.story);emit('change');return true}
  function reset(){close();S=fresh();useStory(first);try{save?.set(KEY,null)}catch{}emit('change')}
  // ---- one life to the next
  // null while the story runs; then {end: the ending's stage, day: when it came}. A life without a main story may close after a week.
  function ended(){const m=story.main,q=m&&own(S.quests,m);if(!S.started)return null;if(!m)return{end:0,day:1+Math.max(0,story.quiet??4)};return q&&(Q(m)?.done||[]).includes(q.s)?{end:q.s,day:q.h.at(-1)?.[0]==q.s?q.h.at(-1)[1]:S.day}:null}
  function farewell(o){if(!S.started)return;if(o===null){S.farewell=null;delete S.quests.farewell;if(S.track=='farewell')S.track=active().pop()||null}
    else{S.farewell=cleanFarewell({stage:'',day:S.day,...S.farewell,...o});if(S.farewell.stage&&S.farewell.stage!='asked'&&Q('farewell')&&!S.quests.farewell){S.quests.farewell={s:10,h:[[10,S.day]]};S.track='farewell'}}commit()}
  // p: {story,relation,name,look,bg,trait,ending,text,remembered,facts,fates,keepsakes,carry}. Pure: the running game is not touched
  function nextLife(p){const n=fresh(),B=book(p.story),b=(B.backgrounds||[]).find(x=>x.id==p.bg)||B.backgrounds?.[0],id='l'+S.gen,me=g.name,keep=(p.keepsakes||[]).map(k=>({...k,from:id,by:me}));
    Object.assign(n,{started:true,gen:S.gen+1,story:p.story,bg:b?.id||'',money:S.money,hair0:p.look?.hairC>=0&&p.look.hairC<5?p.look.hairC:null});for(const k in SK)n.skills[k].l=clamp(b?.skills?.[k]??3,1,MAXSK);
    const t=p.trait&&{...p.trait,from:p.trait.from||me};if(t?.plus)n.skills[t.skill].l=Math.min(MAXSK,n.skills[t.skill].l+1);n.heir={relation:p.relation,trait:t||null,knownAs:id};
    for(const[k,v]of Object.entries(S.items)){const d=I(k);if(!d)continue;let c=v;const mine=keep.some(x=>x.item===k);if(k!='flatkey'&&!(d.value>0)){if(!mine)keep.push({id:k,item:k,name:d.name,from:id,by:me,line:''});c=0}else if(mine&&k!='flatkey')c--;if(c>0)n.items[k]=c}
    for(const[k,v]of Object.entries(S.flags))if(/^home_/.test(k)||(p.carry||[]).includes(k))n.flags[k]=v;
    for(const[k,x]of Object.entries(B.npcs||{})){const own_=own(S.like,k),up=x.childOf&&own(S.like,x.childOf);if(own_!=null)n.like[k]=50+(own_-50)*.4;else if(up!=null)n.like[k]=50+(up-50)*.2}
    n.keepsakes=[...S.keepsakes,...keep];const e=ended();
    n.family=[...S.family,{id,name:me,look:p.parentLook,relation:S.heir?.relation||null,bg:S.bg,work:(story.backgrounds||[]).find(x=>x.id==S.bg)?.name||'',story:S.story,end:e?.end||0,ending:p.ending,text:p.text,days:S.day,skills:Object.fromEntries(Object.keys(SK).map(k=>[k,S.skills[k].l])),trait:S.heir?.trait||null,remembered:p.remembered,open:active().filter(q=>q!='farewell'&&q!=story.main).map(q=>Q(q).title),facts:p.facts,news:p.news}]
      .map((l,i,a)=>i<a.length-FULL?{...l,look:null,remembered:[],open:[],news:[],facts:{}}:l);
    n.world={fates:{...S.world.fates,...p.fates},priceUp:Math.min(3,S.world.priceUp+1),water:p.ending||''};return n}
  // builds the next life, lets its story begin, and gives it to write(state). If anything fails, the old life goes on as if nothing had happened
  function handover(p,write){if(!S.started||!own(all,p.story))return false;const old=S,was=story.id;close();quiet=true;depth++;let ok=false;
    try{const n=nextLife(p);S=n;useStory(p.story);if(story.start)story.start(g);if(S.items.flatkey>1)S.items.flatkey=1;const c=clean(JSON.parse(JSON.stringify(S)));if(!c)throw Error('The next life did not come out whole.');S=c;if(write&&write(JSON.parse(JSON.stringify(S)))===false)throw Error('The next life could not be saved.');ok=true}
    catch(e){console.error(e);S=old;useStory(was)}finally{depth--;quiet=false;dirty=false;moved=[];follow=null}emit('change');return ok}
  return{ended,farewell,handover,clean:r=>clean(r),story,g,get state(){return S},hasGame:()=>!!read(),newGame,load,reset,talk,talkResident,examine,openJournal,openBag,openTab,stepTab,addTab,setTrade:f=>{ext=f},setStager:f=>{stager=f},stage,panel,track,cycle,h,close,el:()=>win,unheard:(n,t)=>says(n,t).some(x=>!own(own(S.asked,n),t.id)?.includes(x)),heard:(n,t)=>!!own(own(S.asked,n),t),setBeside:f=>{beside=f},isOpen:()=>!!win,
    npcActive:id=>!!N(id)&&pass(N(id)),objActive:id=>!!O(id)&&pass(O(id)),objective,quests,markers,setPlace(id){if(id!==place){place=id??null;emit('change')}},
    onChange:sub('change'),onOpen:sub('open'),onClose:sub('close'),onTab:sub('tab'),onSleep:sub('sleep'),newDay(){toast('It is getting light, and you have not slept. Your next day begins when you do.')},toast:t=>toast(t)}
}
