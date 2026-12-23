// Quest, dialogue, trade, journal and bag systems. Story text only ever enters the DOM as textContent.
const V=1,KEY='rpg',SK={talk:'Talk',wits:'Wits',nimble:'Nimble',craft:'Craft'},MAXSK=10,GIFT=5;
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
const paras=t=>String(t??'').split(/\n+/).filter(s=>s.trim()).map(s=>h('p',{text:s.trim()}));

export function createRPG({story,root,save,playerName,random=Math.random}){
  const fns={change:new Set,open:new Set,close:new Set},emit=(k,...a)=>{for(const f of[...fns[k]])try{f(...a)}catch(e){console.error(e)}};
  const sub=k=>f=>{fns[k].add(f);return()=>fns[k].delete(f)};
  const safe=(f,d,...a)=>{if(typeof f!='function')return f===undefined?d:f;try{return f(g,...a)}catch(e){console.error('story:',e);return d}};
  const pass=x=>!x?.if||!!safe(x.if,false);
  const Q=id=>own(story.quests,id),I=id=>own(story.items,id),N=id=>own(story.npcs,id),O=id=>own(story.objects,id);

  // ---- state
  const fresh=()=>({v:V,started:false,bg:'',money:0,day:1,skills:{talk:{l:3,p:0},wits:{l:3,p:0},nimble:{l:3,p:0},craft:{l:3,p:0}},items:{},quests:{},flags:{},like:{},res:{},charm:{},tried:{},track:null});
  let S=fresh(),place=null,depth=0,dirty=false;
  function clean(r){
    if(!r||typeof r!='object'||Array.isArray(r)||!r.started)return null;
    const s=fresh();s.started=true;s.bg=typeof r.bg=='string'?r.bg:'';s.money=Math.floor(num(r.money,0));s.day=Math.floor(num(r.day,1,1));
    for(const k in SK){const q=own(obj(r.skills),k);s.skills[k]=typeof q=='number'?{l:Math.floor(num(q,3,1,MAXSK)),p:0}:{l:Math.floor(num(q?.l,3,1,MAXSK)),p:num(q?.p,0,0,.999)}}
    for(const[k,n]of Object.entries(obj(r.items)))if(I(k)&&num(n,0)>=1)s.items[k]=Math.floor(num(n,0));
    for(const[k,q]of Object.entries(obj(r.quests))){const st=num(q?.s,0);if(!Q(k)||!st)continue;
      const hs=(Array.isArray(q.h)?q.h:[]).filter(e=>Array.isArray(e)&&num(e[0],0)&&num(e[1],0)).map(e=>[e[0],e[1]]);s.quests[k]={s:st,h:hs.length?hs:[[st,s.day]]}}
    for(const[k,v]of Object.entries(obj(r.flags)))if(k!='__proto__')s.flags[k]=v;
    for(const f of['like','res'])for(const[k,v]of Object.entries(obj(r[f])))if(k!='__proto__'&&typeof v=='number')s[f][k]=num(v,50,0,100);
    for(const[k,v]of Object.entries(obj(r.charm)))if(k!='__proto__'&&Array.isArray(v))s.charm[k]=[num(v[0],0),num(v[1],0)];
    for(const[k,v]of Object.entries(obj(r.tried)))if(k!='__proto__')s.tried[k]=num(v,0);
    s.track=typeof r.track=='string'&&s.quests[r.track]?r.track:null;return s}
  const read=()=>{try{let r=save?.get(KEY);if(typeof r=='string')r=JSON.parse(r);return clean(r)}catch{return null}};
  function commit(){if(depth){dirty=true;return}dirty=false;try{save?.set(KEY,JSON.parse(JSON.stringify(S)))}catch(e){console.warn('save failed',e)}emit('change')}
  function batch(f){depth++;try{return f()}finally{depth--;if(!depth&&dirty)commit()}}

  const isDone=id=>!!S.quests[id]&&(Q(id).done||[]).includes(S.quests[id].s);
  const active=()=>Object.keys(S.quests).filter(k=>!isDone(k));
  const count=(n,name)=>n>1?`${name} ×${n}`:name;
  const g={
    stage:q=>own(S.quests,q)?.s||0,
    setStage(q,n){const d=Q(q);if(!d)return console.warn('no quest',q);const c=own(S.quests,q);if(c&&n<=c.s)return; // the journal only moves forward
      const e=c||(S.quests[q]={s:0,h:[]});e.s=n;e.h.push([n,S.day]);
      if(isDone(q)){if(S.track==q)S.track=active().pop()||null}else if(!S.track||isDone(S.track))S.track=q;
      toast(isDone(q)?`Quest complete: ${d.title}`:c?`Journal updated: ${d.title}`:`New quest: ${d.title}`,'quest');commit()},
    has:(i,n=1)=>(own(S.items,i)||0)>=n,
    give(i,n=1){if(!I(i))return console.warn('no item',i);if(!(n>=1))return;S.items[i]=(own(S.items,i)||0)+n;toast(`Received ${count(n,I(i).name)}`);commit()},
    take(i,n=1){if(!(n>=1)||!g.has(i,n))return false;if(!(S.items[i]-=n))delete S.items[i];toast(`Gave up ${count(n,I(i).name)}`);commit();return true},
    get money(){return S.money},
    pay(n){n=Math.round(n);if(!(n>=0)||S.money<n)return false;if(n){S.money-=n;toast(`Paid $${n}`);commit()}return true},
    earn(n){n=Math.round(n);if(!(n>0))return;S.money+=n;toast(`Received $${n}`);commit()},
    flag:k=>own(S.flags,k)??false,setFlag(k,v=true){S.flags[k]=v;commit()},
    skill:k=>own(S.skills,k)?.l||0,
    // amount is in levels: 0.1 is a tenth of the way to the next one
    train(k,a=.1){const s=own(S.skills,k);if(!s||!(a>0)||s.l>=MAXSK)return;s.p+=a;let up=false;while(s.p>=.9999&&s.l<MAXSK){s.p=Math.max(0,s.p-1);s.l++;up=true}if(s.l>=MAXSK)s.p=0;if(up)toast(`${SK[k]} is now ${s.l}`,'skill');commit()},
    like:n=>own(S.like,n)??N(n)?.like??50,
    addLike(n,a){if(!N(n)||!isFinite(a))return;S.like[n]=clamp(g.like(n)+a,0,100);commit()},
    get name(){return(typeof playerName=='function'?playerName():playerName)||'Neighbour'},
    get bg(){return S.bg},get place(){return place},get day(){return S.day},
    sleep(){S.day++;toast(`You sleep. Day ${S.day} begins.`);commit()}};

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
  function toast(text,kind=''){if(!text)return;const t=h('div',{cls:'rpg-toast '+kind,text});toasts.append(t);while(toasts.children.length>4)toasts.firstChild.remove();setTimeout(()=>t.remove(),kind=='quest'?6000:4200)}
  function meter(label,v,max,text){const cells=h('span',{cls:'rpg-tiles',role:'meter','aria-label':label,'aria-valuemin':0,'aria-valuemax':max,'aria-valuenow':Math.round(v*100)/100,'aria-valuetext':text});
    for(let i=0;i<10;i++){const c=h('i');c.style.setProperty('--f',Math.round(clamp(v/max*10-i,0,1)*100)+'%');cells.append(c)}return cells}
  function open(kind,title,sub,extra=[]){
    const was=!!win;if(!was)back=document.activeElement;const id='rpg-t'+ ++uid;C=null;
    const head=h('header',{cls:'rpg-head'},h('div',{cls:'rpg-who'},h('h2',{id,text:title}),sub&&h('span',{text:sub})),h('div',{cls:'rpg-extra'},extra),
      h('button',{cls:'rpg-x',type:'button',on:close,text:kind=='talk'?'Goodbye':kind=='look'?'Leave':'Close'}));
    win=h('section',{cls:'rpg-win '+kind+(was?'':' enter'),role:'dialog','aria-modal':'true','aria-labelledby':id,tabindex:-1},head);
    win.kind=kind;layer.replaceChildren(win);layer.hidden=false;return was}
  function close(){if(!win)return;win=C=null;layer.hidden=true;layer.replaceChildren();const b=back;back=null;
    const t=b&&b!=document.body&&b.isConnected?b:document.querySelector('canvas[tabindex]');t?.focus({preventScroll:true});emit('close')}
  const opened=(was,...a)=>{if(!was)emit('open',...a);return true};
  const focusables=()=>[...win.querySelectorAll('button,[tabindex="0"]')].filter(e=>!e.disabled&&(e.offsetParent!==null||!e.getClientRects||navigator.userAgent.includes('jsdom')));

  addEventListener('keydown',e=>{
    if(!win||e.ctrlKey||e.metaKey||e.altKey)return;e.stopImmediatePropagation();const k=e.key,act=document.activeElement;
    const stop=()=>e.preventDefault();
    if(k=='Tab'){stop();const f=focusables();if(!f.length)return;const i=f.indexOf(act);f[i<0?(e.shiftKey?f.length-1:0):(i+(e.shiftKey?-1:1)+f.length)%f.length].focus();return}
    if(/^Arrow/.test(k)){const l=act?.closest?.('[data-list]');if(!l){if(!win.contains(act)||act==win){stop();focusables()[0]?.focus()}return}
      stop();const f=[...l.querySelectorAll('button')].filter(b=>!b.disabled);f[(f.indexOf(act)+(/Down|Right/.test(k)?1:-1)+f.length)%f.length]?.focus();return}
    if(/^Page/.test(k)){const l=win.querySelector('.rpg-scroll');if(l){stop();l.scrollTop+=(k=='PageDown'?.8:-.8)*l.clientHeight}return}
    if(e.repeat){if(k=='Enter'||k==' ')stop();return}
    if(k=='Escape'||k=='e'||k=='E'){stop();close();return}
    if(/^[jJ]$/.test(k)){stop();win.kind=='journal'?close():openJournal();return}
    if(/^[bB]$/.test(k)){stop();win.kind=='bag'?close():openBag();return}
    if(/^[1-9]$/.test(k)){stop();win.querySelector(`[data-n="${k}"]:not(:disabled)`)?.click()}
  },true);

  // ---- conversation
  // C: {log,choice,topicBox,like(),addLike(n),key,topics(),asked,nodes}
  function startTalk({title,job,key,like,addLike,topics,nodes,shop,kind='talk'}){
    const talk=kind=='talk',mood=h('div',{cls:'rpg-like'}),was=open(kind,title,job,talk?[mood]:[]);
    const log=h('div',{cls:'rpg-log rpg-scroll',role:'log','aria-live':'polite','aria-label':talk?'Conversation':'What you see',tabindex:0}),choice=h('div',{cls:'rpg-replies','data-list':true,role:'group','aria-label':'Replies'});
    const main=h('div',{cls:'rpg-main'},log,choice),side=h('nav',{cls:'rpg-topics rpg-side','data-list':true,'aria-label':'Topics'});
    win.append(h('div',{cls:'rpg-body'},main,talk&&side));
    C={log,choice,side,mood,main,key,like,addLike,topics,nodes,shop,talk,title,asked:new Set,turn:0};paintLike();return was}
  function paintLike(){if(!C?.talk)return;const v=Math.round(C.like()),w=v<20?'Hostile':v<40?'Wary':v<60?'Neutral':v<80?'Friendly':'Trusts you';
    if(C.shown===v)return;C.shown=v;C.mood.replaceChildren(h('span',{text:w}),meter('How much they like you',v,100,`${v} out of 100, ${w}`))}
  // one exchange: what you said, any check result, the answer
  function say(said,text,result){const c=C;c.log.querySelectorAll('.now').forEach(e=>e.classList.remove('now'));
    const e=h('div',{cls:'rpg-line now'},said&&h('p',{cls:'said',text:said}),result&&h('p',{cls:'rpg-check '+(result.ok?'ok':'no'),text:result.text}),paras(text));
    if(e.childNodes.length)c.log.append(e);while(c.log.children.length>60)c.log.firstChild.remove();c.last=e}
  function settle(){const c=C;if(!c)return;paintLike();if(c.last?.isConnected){c.log.scrollTop=0;c.log.scrollTop=c.last.getBoundingClientRect().top-c.log.getBoundingClientRect().top-6}} // start of the newest line, not its end
  const row=(n,text,hint,on,o={})=>h('button',{type:'button','data-n':n<=9?n:null,'data-k':o.key,cls:o.cls,disabled:o.disabled,on},h('b',{'aria-hidden':'true',text:n<=9?n:''}),h('span',{text}),hint&&h('em',{text:hint}));
  function choose(opts){const c=C,had=win.contains(document.activeElement)?document.activeElement.dataset.k:null;
    if(!opts&&!c.talk)opts=[c.again&&{text:'Look again',run:c.again},{text:'Leave it',run:close}].filter(Boolean);
    c.choice.replaceChildren(...(opts||[]).map((o,i)=>row(i+1,o.text,o.hint,o.run,{disabled:o.disabled})));c.choice.hidden=!opts;
    win.classList.toggle('asking',!!opts);
    if(c.talk){const ts=[...c.topics(),c.shop&&{id:'~shop',label:'Buy and sell',run:trade,cls:'deal'},{id:'~charm',label:'Persuade',run:()=>persuade(true),cls:c.shop?'':'deal'}].filter(Boolean);
      c.side.replaceChildren(...ts.map((t,i)=>row(opts?99:i+1,t.label,'',()=>{c.asked.add(t.id);t.run()},{key:t.id,disabled:!!opts,cls:[t.cls,c.asked.has(t.id)&&'asked'].filter(Boolean).join(' ')})))}
    settle();const at=opts?c.choice.querySelector('button:not(:disabled)'):[...c.side.querySelectorAll('button')].find(b=>b.dataset.k==had)||c.side.querySelector('button');
    (at||win).focus({preventScroll:true});if(!opts)at?.scrollIntoView?.({block:'nearest'})}
  function runNode(id,said,result){const c=C,n=typeof id=='string'?own(c.nodes,id):id;
    if(!n){if(id!=null)console.warn('no node',id);if(said||result)say(said,'',result);return choose(null)}
    batch(()=>{say(said,safe(n.text,''),result);if(n.do)safe(n.do)});if(C!==c)return;
    const opts=(n.options||[]).map((o,i)=>({o,i})).filter(({o})=>pass(o)).map(({o,i})=>{const pc=o.check&&chance(o.check.skill,o.check.dc,c.like()),text=String(safe(o.text,''));
      return{text,hint:pc&&`${SK[o.check.skill]} ${pc}%`,run(){
        batch(()=>{let ok=true,res;if(o.check){ok=roll(o.check.skill,pc,`${c.key}/${typeof id=='string'?id:''}/${i}`);res={ok,text:`${SK[o.check.skill]} check, ${pc}% chance: ${ok?'you succeed.':'you fail.'}`}}
          if(ok&&o.do)safe(o.do); // with a check, effects belong to success
          const to=ok?o.to:o.fail;if(to!=null)runNode(to,text,res);else if(o.end&&ok&&!res)close();else runNode(null,text,res)})}}});
    choose(opts.length?opts:null)}

  // each try is worth less than the last, for good
  const worth=(n,a)=>Math.max(0,Math.round(a*.6**n)-(n>3?1:0));
  function persuade(first){const c=C,k=c.key,u=()=>own(S.charm,k)||[0,0],[a,b]=u(),pc=chance('talk',3+a,c.like()),up=(i)=>{const x=[...u()];x[i]++;S.charm[k]=x};
    if(first)say('Persuade',a>3&&b>3?`${c.title} has had enough flattery and gifts from you.`:'How do you want to win them over?');
    choose([a>3?{text:'Compliment',hint:'Heard it all before',disabled:true}:{text:'Compliment',hint:`Talk ${pc}%`,run:()=>batch(()=>{const ok=roll('talk',pc,k+'/~charm'),v=ok?worth(a,6):-2;up(0);c.addLike(v);commit();
        say('Compliment','',{ok,text:`Talk check, ${pc}% chance: ${ok?`you succeed. ${c.title} likes you a little more (+${v}).`:`you fail. ${c.title} finds it false (−2).`}`});persuade()})},
      b>3?{text:'Small gift',hint:'Will take no more',disabled:true}:{text:`Small gift ($${GIFT})`,hint:S.money<GIFT?'Not enough money':'',disabled:S.money<GIFT,run:()=>batch(()=>{if(!g.pay(GIFT))return persuade();const v=worth(b,8);up(1);c.addLike(v);commit();
        say(`Small gift ($${GIFT})`,'',{ok:true,text:`${c.title} accepts it and likes you more (+${v}).`});persuade()})},
      {text:'Talk about something else',run:()=>choose(null)}])}

  function talk(id){const n=N(id);if(!n||!pass(n))return false;
    const was=startTalk({title:n.name,job:n.job,key:id,like:()=>g.like(id),addLike:v=>g.addLike(id,v),nodes:n.nodes,shop:n.shop,
      topics:()=>(n.topics||[]).filter(pass).map(t=>({id:t.id,label:String(safe(t.label,'')),run:()=>runNode(t.node,String(safe(t.label,''))) }))});
    const gr=(n.greet||[]).find(pass);opened(was,'talk',id);if(!C)return true;
    if(gr?.node)runNode(gr.node);else{batch(()=>{say('',safe(gr?.text,'')||'Yes?');if(gr?.do)safe(gr.do)});choose(null)}return true}

  function talkResident({name='A neighbour',job='',say:hello}={}){
    const key='res:'+name,like=()=>own(S.res,name)??50,seed=hash(name),sm=story.small||{};
    const addLike=v=>{S.res[name]=clamp(like()+v,0,100);const ks=Object.keys(S.res);if(ks.length>400){delete S.res[ks[0]];delete S.charm['res:'+ks[0]];delete S.tried['res:'+ks[0]+'/~chat'];delete S.tried['res:'+ks[0]+'/~charm']}commit()};
    const jk=Object.keys(sm.byJob||{}).find(k=>k.toLowerCase()==String(job).toLowerCase()),lines=[...(jk?sm.byJob[jk]:[]),...(jk?[]:sm.any||[])],any=sm.any||[];
    let nw=0,nc=0,nr=0;
    const warm=()=>{if(S.tried[key+'/~chat']!=S.day&&like()<65){S.tried[key+'/~chat']=S.day;addLike(2)}};
    const pick=(l,n)=>l.length?String(safe(l[(seed+S.day+n)%l.length],'')):'';
    const rumours=(story.rumours||[]);
    const topics=()=>{const o=objective(),t=[
      {id:'work',label:job?'Your work':'Your day',run:()=>{const said=job?'Your work':'Your day',x=nw<lines.length?pick(lines,nw++):'That is about all there is to tell.';warm();say(said,x);choose(null)}},
      jk&&any.length&&{id:'chat',label:'Life in Kam Shing',run:()=>{const x=nc<any.length?pick(any,nc++):'You know the place as well as I do.';warm();say('Life in Kam Shing',x);choose(null)}},
      {id:'news',label:'Any news?',run:()=>{const l=rumours.filter(pass);let x;if(like()<30)x='Not for you.';else if(nr>=Math.min(l.length,like()>=60?4:2))x=nr?'That is all I have heard.':'Quiet, for once.';else x=String(safe(l[(seed+S.day+nr++)%l.length].text,''));say('Any news?',x);choose(null)}},
      o?.place&&{id:'way',label:`The way to ${o.placeName||o.place}`,run:()=>{const said=`The way to ${o.placeName||o.place}`,p=own(PLACES,o.place);say(said,place==o.place?'You are standing in it.':like()<20?'Find it yourself.':p?p.d:'I could not tell you.');choose(null)}}];return t.filter(Boolean)};
    const was=startTalk({title:name,job,key,like,addLike,topics,nodes:{}});opened(was,'resident',name);if(!C)return true;
    const v=like();say('',v<30?'What do you want now?':v>=60?`Good to see you again, ${g.name}.`:hello||['Evening.','Mind the wet step.','Yes, neighbour?'][seed%3]);choose(null);return true}

  function examine(id){const o=O(id);if(!o||!pass(o))return false;
    const start=()=>o.nodes?safe(o.start,'start')||'start':o.node,nodes=o.nodes||{};
    const was=startTalk({kind:'look',title:o.name,job:cap(String(safe(o.verb,'')||'')),key:'obj:'+id,like:()=>50,addLike(){},topics:()=>[],nodes});opened(was,'examine',id);if(!C)return true;
    const s=start(),first=typeof s=='string'?own(nodes,s):s;if(first?.options&&first.options.length>1)C.again=()=>{C.again=null;const c=C;runNode(start());c.again=()=>examine(id)};
    const again=C.again&&(()=>examine(id));C.again=null;const c=C;runNode(s);if(C===c)c.again=again;return true}

  // ---- trade
  const buyPrice=(p,l)=>Math.max(1,Math.round(p*(1-(l-50)/250)));
  function sellPrice(id,shop,l){const v=I(id)?.value||0,r=shop.buys??.5;if(v<=0||r<=0)return 0;let p=Math.round(v*r*(1+(l-50)/250));const s=own(shop.sells,id);if(s!=null)p=Math.min(p,buyPrice(s,l)-1);return Math.max(0,p)}
  function trade(){const c=C,shop=c.shop,note=h('p',{cls:'rpg-note',role:'status',text:'Prices shift with how much they like you.'}),pane=h('div',{cls:'rpg-shop rpg-scroll'}),cash=h('strong');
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
  const tabs=k=>[['journal','Journal',()=>openJournal()],['bag','Bag',()=>openBag()]].map(([id,t,on])=>h('button',{type:'button',cls:'rpg-tab','aria-pressed':String(k==id),text:t,on}));
  function openJournal(){const was=open('journal','Journal',`Day ${S.day}`,tabs('journal')),pane=h('div',{cls:'rpg-main rpg-scroll',tabindex:0,'aria-label':'Active quests'}),side=h('div',{cls:'rpg-side rpg-scroll',tabindex:0,'aria-label':'Completed quests'});
    win.append(h('div',{cls:'rpg-body'},pane,side));const all=quests();
    const old=(q,n)=>q.history.slice(0,n).reverse().map(e=>h('p',{cls:'past'},h('b',{text:`Day ${e.day}`}),h('span',{text:e.text})));
    const paint=f=>{const a=quests().filter(q=>!q.done).sort((x,y)=>y.tracked-x.tracked);
      pane.replaceChildren(...(a.length?a.map(q=>h('article',{cls:'rpg-quest'+(q.tracked?' on':'')},h('h3',{text:q.title}),
        h('button',{type:'button','data-q':q.id,'aria-pressed':String(q.tracked),'aria-label':`Track ${q.title}`,text:q.tracked?'Tracking':'Track',on:()=>{S.track=q.id;commit();paint(q.id)}}),
        h('div',{},h('p',{cls:'goal',text:q.text}),q.place&&h('p',{cls:'spot',text:'Go to '+(placeName(q.place)||q.place)+'.'}),old(q,-1)))):[h('p',{cls:'dim',text:'No open quests. Talk to people in the square and ask for news.'})]));
      if(f)[...pane.querySelectorAll('button')].find(b=>b.dataset.q==f)?.focus()};paint();
    const d=all.filter(q=>q.done).reverse();side.append(h('h3',{text:'Completed'}),...(d.length?d.map(q=>h('details',{},h('summary',{text:q.title}),old(q))):[h('p',{cls:'dim',text:'Nothing finished yet.'})]));
    pane.focus({preventScroll:true});opened(was,'journal');return true}
  function openBag(){const was=open('bag','Bag',`$${S.money}`,tabs('bag')),pane=h('div',{cls:'rpg-main rpg-scroll',tabindex:0,'aria-label':'Items'}),side=h('div',{cls:'rpg-side rpg-scroll',tabindex:0,'aria-label':'Skills'}),note=h('p',{cls:'rpg-note',role:'status'}),w=win;
    win.append(h('div',{cls:'rpg-body'},pane,side));
    const paint=k=>{const ids=Object.keys(S.items).filter(I);w.querySelector('.rpg-who span').textContent=`$${S.money}`;
      pane.replaceChildren(note,...(ids.length?ids.map(id=>h('div',{cls:'rpg-ware'},h('div',{},h('b',{text:count(S.items[id],I(id).name)}),h('p',{text:I(id).desc||''})),
        I(id).use&&h('button',{type:'button','data-k':id,'aria-label':'Use '+I(id).name,text:'Use',on:()=>{if(!g.has(id))return;const r=batch(()=>safe(I(id).use,''));if(win!==w)return;note.textContent=typeof r=='string'&&r?r:`You use ${I(id).name}.`;paint(id);pane.scrollTop=0}}))):[h('p',{cls:'dim',text:'Your bag is empty. Shops sell useful things, and neighbours lend them.'})]));
      side.replaceChildren(h('h3',{text:'Skills'}),...Object.keys(SK).map(s=>{const{l,p}=S.skills[s],pc=Math.round(p*100);return h('div',{cls:'rpg-skill'},h('b',{text:SK[s]}),h('span',{text:l}),meter(SK[s],l+p,MAXSK,`Level ${l}, ${pc}% towards the next`))}),h('p',{cls:'dim',text:'Skills grow when you use them.'}));
      if(k)([...pane.querySelectorAll('button')].find(b=>b.dataset.k==k)||pane).focus({preventScroll:true})};
    paint();pane.focus({preventScroll:true});opened(was,'bag');return true}
  function openIntro(){const was=open('look intro',story.title||'Kam Shing','');win.querySelector('.rpg-x').textContent='Begin';win.append(h('div',{cls:'rpg-body'},h('div',{cls:'rpg-main rpg-scroll rpg-log',tabindex:0,'aria-label':'Introduction'},(story.intro||[]).flatMap(t=>paras(safe(t,''))))));win.querySelector('.rpg-x').focus();opened(was,'intro');return true}

  function newGame(bgId){close();const b=(story.backgrounds||[]).find(x=>x.id==bgId)||story.backgrounds?.[0];S=fresh();S.started=true;
    batch(()=>{if(b){S.bg=b.id;S.money=b.money||0;for(const k in SK)S.skills[k].l=clamp(b.skills?.[k]??3,1,MAXSK);for(const[i,n]of Object.entries(b.items||{}))if(I(i))S.items[i]=n}
      if(story.start)safe(story.start);commit()});return true}
  function load(){const s=read();if(!s)return false;close();S=s;emit('change');return true}
  function reset(){close();S=fresh();try{save?.set(KEY,null)}catch{}emit('change')}
  return{g,get state(){return S},hasGame:()=>!!read(),newGame,load,reset,talk,talkResident,examine,openJournal,openBag,openIntro,close,isOpen:()=>!!win,
    npcActive:id=>!!N(id)&&pass(N(id)),objActive:id=>!!O(id)&&pass(O(id)),objective,quests,markers,setPlace(id){if(id!==place){place=id??null;emit('change')}},
    onChange:sub('change'),onOpen:sub('open'),onClose:sub('close'),toast:t=>toast(t)}
}
