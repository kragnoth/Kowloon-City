// Families: a life closes at a table, and somebody they raised, grew up with or took in picks up the key.
//   library(stories)      one live story object for the whole page; rpg.js turns it into another when a new life begins
//   recover(store)        call before anything reads the save: finishes a handover that was cut short
//   createFamily({...})   the farewell, the heir, the family book, and save files. See the end of this file for the hooks.
// Text only ever enters the page as textContent.
import {cleanLook} from './rpg.js';
const own=(o,k)=>o!=null&&Object.prototype.hasOwnProperty.call(o,k)?o[k]:undefined,copy=x=>x===undefined?null:JSON.parse(JSON.stringify(x));
const SK={talk:'Talk',wits:'Wits',nimble:'Nimble',craft:'Craft'};
// everything that makes up a save, and moves as one
export const KEYS=['rpg','look','seed','pos','bg','bagslots','seen','set','keys','mode','hints'],KIND='kam-shing-save',MAXFILE=2e6;

/* ---------- plain words for whatever a story leaves out ---------- */
const WORD={
  ask:['The thing you came for is settled. The building has found its rhythm again, and you are part of it.','You could stay just as you are, for as long as you like. Or you could lay a table, thank everyone, and give the key to whoever comes after you.'],
  notice:['It goes up on the board in the square with four new pins. This quarter is to be cleared, block by block. Some will move out. Some will build again around the houses still standing.','By the time you are home, everybody knows. By the time the kettle boils, somebody has asked what you would like them to cook.'],
  tableIntro:['Somebody has put two doors on trestles and called it a table. The whole corridor smells of supper.'],
  tableEmpty:['You lay two bowls, out of habit. After a while there is a knock, and a neighbour whose name you never learned holds out a plate of oranges. “I heard it was tonight,” they say, and they sit down.'],
  key:['When the plates are washed, you take the key off its nail. Brass, worn thin. It has never once turned the first time.','“Lift, and then push,” you say. You find that this is the whole of your advice.'],
  later:{child:['Some years later.','The key still sticks. {heir} learned the trick of it before learning to read, by watching {parent} do it with both hands full.'],
    sibling:['A few years later.','The key still sticks. {heir} had heard about it in every letter {parent} sent, and had always thought it was a joke.'],
    ward:['Some years later.','The key still sticks. {heir} came to this door as a small person with a large bag, and {parent} moved the kettle over to make room.']},
  after:{title:'A life of your own',text:['The city has been laid out again, as it always is. Your things are in the flat, and so are the things that were left to you.','To be honest with you: nobody has written the next big story yet. Kam Shing is open all the same. There are neighbours to meet, roofs to cross, and shops that remember your name.'],
    line:'No new main story has been written for this life yet. The city is open: walk, trade, talk, and visit whoever you miss.'}};
const KIN={child:['A child','Raised in this flat. Takes after you.'],sibling:['A younger sibling','Grew up on your letters. Takes after you.'],ward:['A child you took in','Came with one bag, and stayed. Family all the same.']},KINOF={child:'Raised by',sibling:'Younger sibling of',ward:'Taken in by'};
const TRAIT={talk:'A way with people',wits:'A head for figures',nimble:'Sure feet',craft:'Good hands'};
// broth, greens, roast pork, rice, chilli prawns, egg, aubergine
const FOOD=[['#e2b062','#a86a2c'],['#8fae52','#4f7030'],['#c9694a','#7d3324'],['#f3ead2','#cdbd98'],['#e58a45','#b8432a'],['#f0cf62','#cf9a35'],['#8b5a78','#54324a']];
// for a life whose farewell nobody has written
const DISH=[['Rice, in the big pot','“You always came back for more of this. I noticed.”'],['Greens with garlic','“I nearly brought flowers. You cannot eat flowers.”'],['Soup, carried up four floors','“There was more of it when I set out.”'],['Eggs with tomato','“You were good to have on the stairs,” they say. “I mean it. Some people are not.”'],['Dumplings, a whole tray','“I counted who was coming. Then I counted again, for you.”'],['Fish, with the head on','They give you the cheek. Nobody says anything, and everybody has seen.'],['Oranges, peeled','They sit down next to you, and do not say much, and stay the longest.']];
const STEP=['notice','table','keep','key','heir'];

/* ---------- one live story ---------- */
export function library(stories){
  const all={},ids=Object.keys(stories),first=ids[0],items=Object.assign({},...ids.slice().reverse().map(i=>stories[i].items||{}));let last=stories[ids.filter(i=>i!='free').at(-1)];
  const free=()=>{const s=stories.free||{},a={...WORD.after,...last.after},living={title:a.title,stages:{10:a.line},done:[99]};
    // without a story of their own, the old neighbours still have a shop and a chair
    const npcs=s.npcs||Object.fromEntries(Object.entries(last.npcs||{}).map(([id,n])=>[id,{name:n.name,job:n.job,look:n.look,place:n.place,slot:n.slot,like:50,shop:n.shop,greet:[{text:g=>g.parent?`You are ${g.parent.name}’s, aren’t you? Sit, sit. I have a story about that kettle.`:'Sit, sit.'}],topics:[{id:'before',label:'The old days',node:'b'}],nodes:{b:{text:g=>g.parent?`${g.parent.name} stood exactly there, asking me questions. I expect I made it all sound harder than it was.`:'It was just like this, with other shoes.'}}}]));
    const q=s.quests&&Object.keys(s.quests).length?s.quests:{living},own_=q===s.quests;
    return{title:'Kam Shing',rumours:last.rumours,small:last.small,objects:{},backgrounds:last.backgrounds,...s,intro:s.intro||a.text,npcs,quests:q,after:a,main:s.main||null,next:'free',start:g=>{if(own_){s.start?.(g);return}s.start?.(g);g.setStage('living',10)}}};
  // the first story lays its table at Lau's; a story may say otherwise with farewell.place
  const add=(id,s)=>{const pl=s.farewell?.place||(s.farewell&&id==first?'tea':'home');return all[id]={...s,id,farewell:{...s.farewell,place:pl},items,next:s.next!==undefined?s.next:ids.filter(i=>i!='free')[ids.indexOf(id)+1]||null,main:s.main===undefined&&id==first?'water':s.main,quests:{...s.quests,farewell:s.quests?.farewell||{title:'The last evening',stages:{10:'The notice is up, and the neighbours are cooking. '+(pl=='tea'?'The table is being laid at the tea house. Go there':'Go home to Lucky Court')+' when you are ready to sit down with them.'},done:[99],where:{10:pl}}}}};
  for(const id of ids)if(id!='free')add(id,stories[id]);add('free',free());
  const live={};Object.defineProperties(live,{all:{value:all},first:{value:first},use:{value:id=>{const s=all[id]||all[first];if(live.id===s.id)return live;for(const k of Object.keys(live))delete live[k];return Object.assign(live,s)}}});return live.use(first)}

/* ---------- saves: one bundle, written whole or not at all ---------- */
const same=(store,k,v)=>JSON.stringify(store.get(k)??null)===JSON.stringify(v??null);
const works=store=>{try{store.set('probe',7);const ok=store.get('probe')===7;store.set('probe',null);return ok}catch{return false}};
export const snapshot=store=>({kind:KIND,v:1,saved:Object.fromEntries(KEYS.map(k=>[k,store.get(k)??null]))});
const put=(store,saved)=>{let ok=true;for(const k of KEYS)if(k in saved){store.set(k,saved[k]);ok=same(store,k,saved[k])&&ok}return ok};
// 1 a copy of the old save, 2 the whole new one under its own name, 3 the parts. A page that dies after 2 is finished by recover()
export function writeAll(store,saved,keep='backup'){if(!works(store))return true; // a browser that saves nothing can still play on
  const old=snapshot(store);store.set(keep,old);if(!same(store,keep,old))return false;
  store.set('handover',{saved});if(!same(store,'handover',{saved})){store.set('handover',null);return false}
  const ok=put(store,saved);if(!ok)put(store,old.saved);store.set('handover',null);return ok}
export function recover(store){const h=store.get('handover');if(!h)return false;const ok=h.saved&&typeof h.saved=='object'&&h.saved.rpg;if(ok)put(store,h.saved);store.set('handover',null);return!!ok}

export function createFamily({rpg,story,store,look,seed,people={},ready=()=>true,preview,portrait,onHandover,onNew}){
  const h=rpg.h,g=rpg.g,S=()=>rpg.state,subs=new Set(onHandover?[onHandover]:[]),freshCb=new Set(onNew?[onNew]:[]);let step='',busy=false,visit=false;
  const {randomLook=()=>({name:'Mei',sex:1}),heirLook=(p,sex,r,kin)=>{const l=randomLook(r,sex);if(l.sex!==sex)for(let i=0;i<40&&l.sex!==sex;i++)Object.assign(l,randomLook(r,sex));if(kin=='ward')return l;
    const st=(v,a,b)=>Math.min(b,Math.max(a,Math.round(v)+Math.floor(r()*3)-1));return{...l,skin:st(p.skin??2,0,7),build:st(p.build??1,0,3),height:Math.min(1.12,Math.max(.88,(p.height??1)+(r()-.5)*.1)),hairC:p.hairC<5?p.hairC:p.hairC0??Math.floor(r()*3),face:sex*4+(p.face??0)%4}}}=people;
  /* ---------- text ---------- */
  const safe=(f,d)=>{try{return f()}catch(e){console.error('story:',e);return d}};
  const say=t=>{if(typeof t=='function')t=safe(()=>t(g),'');if(Array.isArray(t)){const x=t.find(x=>typeof x=='string'||!x.if||safe(()=>x.if(g),false));return x?say(typeof x=='string'?x:x.text):''}return t&&typeof t=='object'?(!t.if||safe(()=>t.if(g),false)?say(t.text):''):String(t??'')};
  const many=p=>{if(typeof p=='function')p=safe(()=>p(g),[]);return(Array.isArray(p)?p:[p]).map(say).filter(Boolean)};
  const fill=(t,m)=>t.replace(/\{(heir|parent)\}/g,(_,k)=>m[k]||''),P=(p,m={})=>many(p).map(t=>h('p',{text:fill(t,m)}));
  const F=k=>story.farewell?.[k]??WORD[k],passes=x=>!x.if||!!safe(()=>x.if(g),false);
  const deep=l=>[l].flat(9).filter(x=>x&&typeof x=='object');
  const btn=(text,on,cls)=>h('button',{type:'button',text,on,cls}),face=(who,cls='')=>{if(!portrait)return null;const c=h('canvas',{cls:'fam-face '+cls,width:144,height:168,'aria-hidden':'true'});return safe(()=>portrait(who,c),false)===false?null:c};
  const at=()=>story.farewell?.place||'home',mine=()=>S().farewell||{stage:'',ask:0,dish:0,picks:[],heir:null},stage=()=>mine().stage;
  // a farewell window: title, body, and a row of answers at the foot
  function page(kind,title,sub,body,foot,after){step=kind;rpg.panel('fam',title,sub,w=>{w.classList.add('fam-'+kind);w.append(h('div',{cls:'rpg-main rpg-scroll free',tabindex:-1},deep(body)),h('div',{cls:'fam-foot'},deep(foot)));after?.(w)});step=kind}
  const close=()=>rpg.close();rpg.onClose(()=>{if(step=='heir')preview?.(null);step='';setTimeout(maybe,350)});

  /* ---------- the farewell ---------- */
  const can=()=>{const e=rpg.ended();return!!e&&(!!story.main||S().day>=e.day)};
  function ask(){if(!can())return false;rpg.farewell({ask:S().day+7});
    page('ask','A good place to stop?','',[P(F('ask')),h('p',{cls:'dim',text:'Saying yes starts a short last chapter. You can change your mind at any point before the key leaves your hand.'})],
      [btn('Put up the notice',()=>{rpg.farewell({stage:'notice',no:false});notice()},'first go'),btn('Not yet',close),btn('I am staying. Do not ask again',()=>{rpg.farewell({no:true});close();rpg.toast('You stay. The family page can still start the last chapter.')})]);return true}
  function notice(){visit=true;page('notice','The notice','',[h('div',{cls:'fam-paper'},P(F('notice'))),h('p',{cls:'dim',text:'Say goodbye to whoever you like first. The table waits for you '+(at()=='tea'?'at the tea house.':'at home.')})],[btn('Walk the city a while',close,'first'),btn('Go to the table now',table,'go')])}
  const guests=()=>(story.farewell?.table||Object.keys(story.npcs||{}).map((npc,i)=>({npc,dish:DISH[i%DISH.length][0],text:DISH[i%DISH.length][1]})))
    .filter(t=>own(story.npcs,t.npc)&&(t.if?passes(t):g.like(t.npc)>=55)).map((t,i)=>[t,g.like(t.npc),i]).sort((a,b)=>b[1]-a[1]||a[2]-b[2]).slice(0,7).map(x=>x[0]).reverse(); // whoever liked you best comes last
  function table(){const l=guests(),n=Math.min(mine().dish,l.length);rpg.farewell({stage:'table'});const t=l[n-1],done=n>=l.length;
    const cloth=h('div',{cls:'fam-table','aria-hidden':'true'},h('div',{cls:'seats'},(l.length?l:[null]).map((x,i)=>{const on=i<n,p=h('i',{cls:'plate'}),[a,b]=FOOD[i%FOOD.length];p.style.setProperty('--a',a);p.style.setProperty('--b',b);return h('span',{cls:'seat'+(on||!x?' on':'')+(i==n-1?' now':'')},x&&on&&face(x.npc),p)})));
    const next=()=>{rpg.farewell({dish:n+1});table()};
    page('table','The last evening',l.length?`${n} of ${l.length} at the table`:'',[cloth,h('div',{cls:'fam-say',role:'status'},!l.length?P(F('tableEmpty')):!t?P(story.farewell?.tableEmpty&&l.every(x=>/^(lau|kwok)$/.test(x.npc))?F('tableEmpty'):F('tableIntro')):[h('h3',{text:story.npcs[t.npc].name}),h('p',{cls:'spot',text:say(t.dish)}),P([t.text])].flat())],
      [done?btn('Clear the plates',()=>{rpg.farewell({stage:'keep'});keep()},'first go'):btn(n?'Who is next?':'Open the door',next,'first go'),n&&!done&&btn('Let everyone in',()=>{rpg.farewell({dish:l.length});table()}),btn('Not tonight',close)])}
  function things(){const a=(story.farewell?.keepsakes||[]).filter(k=>(k.item?g.has(k.item):true)&&passes(k)).map(k=>({id:k.id,item:k.item||null,name:k.name||story.items[k.item]?.name||k.id,lines:k.lines.map(say)})),had=new Set(a.map(k=>k.item));
    for(const id of Object.keys(S().items).sort((x,y)=>{const v=i=>story.items[i]?.value||1e6;return v(y)-v(x)}))if(id!='flatkey'&&own(story.items,id)&&!had.has(id)&&a.length<9&&(!(story.items[id].value>0)||a.length<4))a.push({id,item:id,name:story.items[id].name,lines:['It was there on the day things went right.','Somebody gave it to me and would not hear of thanks.','I never found out what it is for. Perhaps you will.']});
    if(a.length<3)a.push({id:'k_kettle',item:null,name:'The kettle with a label on it',lines:['It is the first thing I ever filled here.','Everybody who sat down in this flat was given something from it.','Do not fill it past the line. Nobody knows why.']});return a.slice(0,9)}
  function keep(){const l=things(),picks=new Map(mine().picks.filter(p=>l.some(k=>k.id==p.id)).map(p=>[p.id,p.line])),store_=()=>rpg.farewell({picks:[...picks].map(([id,line])=>({id,line}))});
    const box=h('div',{cls:'fam-things'}),go=btn('',()=>{rpg.farewell({stage:'key'});key()},'go'),paint=f=>{go.textContent=picks.size?`Pack ${picks.size==1?'it':picks.size==2?'both':'all three'}`:'Choose at least one';go.disabled=!picks.size;
      box.replaceChildren(...l.map(k=>{const on=picks.has(k.id),full=!on&&picks.size>2;return h('article',{cls:'fam-thing'+(on?' on':'')},h('button',{type:'button','data-k':k.id,'aria-pressed':String(on),disabled:full,on:()=>{on?picks.delete(k.id):picks.set(k.id,0);store_();paint(k.id)}},h('b',{text:k.name}),h('em',{text:on?'Packed':full?'The bag is full':''})),
        on&&h('div',{cls:'why',role:'group','aria-label':`Why ${k.name} matters`},k.lines.map((t,i)=>h('button',{type:'button','data-k':k.id+i,'aria-pressed':String(picks.get(k.id)==i),text:`“${t}”`,on:()=>{picks.set(k.id,i);store_();paint(k.id+i)}}))))}));
      const b=f&&[...box.querySelectorAll('button')].find(b=>b.dataset.k==f);b?.focus({preventScroll:true});b?.scrollIntoView?.({block:'nearest'})};paint();
    page('keep','Pack the bag','One to three things',[h('p',{text:'Money, ordinary things and the flat go to your family anyway. These go with a reason. What will you say about them?'}),box],[go,btn('Not tonight',close)],()=>box.querySelector('button').classList.add('first'))}
  function key(){page('key','The key','',P(F('key')),[btn('Hold it out',()=>{rpg.farewell({stage:'heir'});heir()},'first go'),btn('Not tonight',close)])}

  /* ---------- who comes next ---------- */
  const nextId=()=>own(story.all||{},story.next)?story.next:'free',nextStory=()=>story.all?.[nextId()]||story;
  function traits(){const s=S().skills,a=Object.keys(SK).filter(k=>s[k].l>=6).map(k=>({skill:k,from:g.name})),t=S().heir?.trait;if(t&&!t.plus&&!a.some(x=>x.skill==t.skill))a.push({skill:t.skill,from:t.from});
    if(a.length)return a;const b=Object.keys(SK).sort((x,y)=>s[y].l+s[y].p-s[x].l-s[x].p)[0];return[{skill:b,plus:true,from:g.name}]}
  const parentLook=()=>({...cleanLook(look()),...(S().hair0!=null?{hairC0:S().hair0}:{})});
  function draftOf(relation,sex,d={}){const names=[g.name,...g.elder];let l;for(let i=0;i<30;i++){l=cleanLook(heirLook(parentLook(),sex,Math.random,relation));if(!names.includes(l.name))break}return{bg:nextStory().backgrounds?.[0]?.id||'',trait:traits()[0].skill,...d,relation,sex,look:l,name:d.own?d.name:l.name||'Mei',own:!!d.own}}
  function heir(f){const bgs=nextStory().backgrounds||[],ts=traits();let d=mine().heir;if(!d||!Object.keys(d.look).length)d=draftOf('child',Math.random()<.5?0:1);if(!bgs.some(b=>b.id==d.bg))d.bg=bgs[0]?.id||'';if(!ts.some(t=>t.skill==d.trait))d.trait=ts[0].skill;
    const put_=()=>rpg.farewell({heir:d});put_();const name=h('input',{type:'text',maxlength:28,'aria-label':'Name',autocomplete:'off'});name.value=d.name;name.oninput=()=>{d.name=name.value;d.own=true;put_();begin()};
    const seg=(label,opts,cur,on)=>h('div',{cls:'fam-pick',role:'group','aria-label':label},opts.map(([v,t,s,m])=>h('button',{type:'button','data-k':label+v,'aria-pressed':String(v===cur),on:()=>{on(v);heir(label+v)}},h('b',{text:t}),s&&h('span',{text:s}),m&&h('small',{text:m}))));
    const go=btn('',hand,'go'),begin=()=>{const n=d.name.trim();go.textContent=n?`Give ${n} the key`:'They need a name';go.disabled=!n};begin();
    const n=Object.entries(S().items).filter(([k])=>story.items[k]?.value>0).reduce((a,[,v])=>a+v,0),top=rpg.el()?.querySelector?.('.fam-heir .rpg-scroll')?.scrollTop||rpg.el()?.querySelector?.('.rpg-scroll')?.scrollTop||0;
    page('heir','Who takes the key?','',[seg('Who',Object.entries(KIN).map(([k,[t,s]])=>[k,t,s]),d.relation,v=>{d=draftOf(v,d.sex,d);put_()}),
      h('div',{cls:'fam-name'},name,h('button',{type:'button','data-k':'reroll',text:'Another look',on:()=>{d=draftOf(d.relation,d.sex,d);put_();heir('reroll')}})),
      h('div',{cls:'fam-sex'},seg('Sex',[[0,'Male'],[1,'Female']],d.sex,v=>{d=draftOf(d.relation,v,d);put_()})),
      h('p',{cls:'dim',text:'You can change every detail of their looks later, under Character.'}),
      h('h3',{text:'What they did before'}),seg('Past',bgs.map(b=>[b.id,b.name,b.desc,Object.entries(b.skills||{}).map(([s,v])=>`${SK[s]} ${v}`).join('   ')]),d.bg,v=>{d.bg=v;put_()}),
      h('h3',{text:'What runs in the family'}),seg('Trait',ts.map(t=>[t.skill,TRAIT[t.skill],t.plus?`From ${t.from}: one more point of ${SK[t.skill]} to begin with.`:`From ${t.from}: anything that asks for ${SK[t.skill]} 6 is open to them from the first day.`]),d.trait,v=>{d.trait=v;put_()}),
      h('p',{cls:'fam-gets',text:`They get your $${g.money}, ${n?`${n} ${n==1?'thing':'things'} from your bag, `:''}the flat with everything in it, and ${mine().picks.length||1} ${mine().picks.length>1?'keepsakes':'keepsake'}. People who liked you will like them a little.`})],
      [go,btn('Not tonight',close)],w=>{const s=w.querySelector('.rpg-scroll');s.scrollTop=top;const b=f&&[...w.querySelectorAll('button')].find(b=>b.dataset.k==f);(b||w.querySelector('.fam-pick button')).focus({preventScroll:true})});
    rpg.el()?.parentNode?.classList.toggle('see',!!preview);preview?.({...d.look,name:d.name})}

  /* ---------- the handover: one step, or nothing ---------- */
  function hand(){if(busy||!mine().heir?.name.trim())return false;busy=true;try{
    const w=mine(),d=copy(w.heir),e=rpg.ended()||{end:0},end=own(story.ends,e.end)||{},l=things(),old=g.name,from=story.id,pl=parentLook(),ts=traits(),t=ts.find(x=>x.skill==d.trait)||ts[0];d.name=d.name.trim();
    const picks=(w.picks.length?w.picks:[{id:l[0].id,line:0}]).map(p=>[l.find(k=>k.id==p.id),p.line]).filter(p=>p[0]).map(([k,i])=>({id:k.id,item:k.item,name:k.name,line:k.lines[i]||''}));
    const fates=Object.fromEntries(Object.entries(story.farewell?.fates||{}).map(([id,f])=>[id,(Array.isArray(f)?f:[f]).find(passes)]).filter(x=>x[1]?.id)),news=Object.values(fates).map(f=>say(f.text)).filter(Boolean);for(const k in fates)fates[k]=fates[k].id;
    const remembered=(story.farewell?.remembered||[]).filter(passes).map(r=>say(r.text)).filter(Boolean).slice(0,3),facts=safe(()=>copy(story.farewell?.facts?.(g)||{}),{});
    const lk={...cleanLook(d.look),name:d.name,own:true},sd=()=>{let n;do n=1+Math.floor(Math.random()*99999);while(n==seed());return n},ns=sd(),later=many(story.farewell?.later?.[d.relation]||WORD.later[d.relation]).map(x=>fill(x,{heir:d.name,parent:old}));
    const ok=rpg.handover({story:nextId(),relation:d.relation,name:d.name,look:lk,parentLook:pl,bg:d.bg,trait:t,ending:end.name||(story.main?`${story.quests[story.main]?.title||'The story'}, settled`:'A quiet life'),text:say(end.text)||(story.main?say(own(story.quests[story.main]?.stages,e.end)):'Lived here, knew the stairs, and was known on them.'),remembered,facts,fates,news,keepsakes:picks,carry:story.carryFlags||[]},
      s=>{const saved=snapshot(store).saved;return writeAll(store,{...saved,rpg:s,look:lk,seed:ns,pos:null,seen:null,bg:s.bg})});
    if(!ok){rpg.toast('The handover could not be saved, so nothing has changed.');preview?.(null);return false}
    arrive({kind:'heir',seed:ns,look:lk,bg:S().bg,from},[...later.map((x,i)=>h('p',{text:x,cls:!i&&x.length<40?'when':null}))],{heir:d.name,parent:old});return true}finally{busy=false}}
  // the curtain stays down while the page rebuilds the city
  function arrive(p,first,m){step='later';const go=btn('One moment…',close,'go first');go.disabled=true;
    page('later',story.title||'Kam Shing','',[first,P(story.intro||[],m)],[go]);step='later';
    const run=()=>{for(const f of subs)safe(()=>f(p));if(!rpg.isOpen())return;go.textContent='Step inside';go.disabled=false;go.focus({preventScroll:true})};arrive.run=run;setTimeout(()=>{if(arrive.run===run){arrive.run=null;run()}},60)}

  /* ---------- save files ---------- */
  function exportText(){return JSON.stringify(snapshot(store))}
  function exportFile(){const n=`kam-shing-${(g.name||'save').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'save'}.json`,u=URL.createObjectURL(new Blob([exportText()],{type:'application/json'})),a=h('a',{href:u,download:n});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),2e4);rpg.toast(`Saved a copy: ${n}`);return n}
  // {ok, why}. Nothing is touched unless the whole file makes sense
  function importText(t,keep){let d;if(typeof t!='string'||t.length>MAXFILE)return{ok:false,why:'That file is too big to be a save.'};try{d=JSON.parse(t)}catch{return{ok:false,why:'That file is not a Kam Shing save.'}}
    if(d?.kind!==KIND||!d.saved||typeof d.saved!='object')return{ok:false,why:'That file is not a Kam Shing save.'};const s=rpg.clean(d.saved.rpg);if(!s)return{ok:false,why:'That save has no life in it.'};
    const q=d.saved,num=(x,a,b,e)=>typeof x=='number'&&isFinite(x)&&x>=a&&x<=b?x:e,sd=Math.floor(num(q.seed,1,1e9,1987)),lk=cleanLook(q.look),p=q.pos,plain=x=>x&&typeof x=='object'&&!Array.isArray(x)?x:null,saved={rpg:s,seed:sd,bg:s.bg,bagslots:plain(q.bagslots),seen:q.seen?.seed==sd&&Array.isArray(q.seen.l)?{seed:sd,l:q.seen.l.filter(x=>typeof x=='string').slice(0,500)}:null,
      pos:p&&p.seed==sd&&[p.x,p.y,p.z,p.yaw].every(x=>typeof x=='number'&&isFinite(x))?{seed:sd,x:p.x,y:p.y,z:p.z,yaw:p.yaw}:null};if(Object.keys(lk).length>3)saved.look=lk;for(const k of['set','keys','hints'])if(plain(q[k]))saved[k]=q[k];if(['n64','ps2','ps3'].includes(q.mode))saved.mode=q.mode;
    if(!writeAll(store,saved,keep||'backup'))return{ok:false,why:'There is no room to store it in this browser.'};rpg.load();for(const f of subs)safe(()=>f({kind:'load',seed:sd,look:saved.look||look(),bg:s.bg,pos:saved.pos,settings:saved.set||null,mode:saved.mode||null}));return{ok:true}}
  const picker=(tell)=>{const i=h('input',{type:'file',accept:'.json,application/json',hidden:true});i.onchange=async()=>{const f=i.files?.[0];i.value='';if(!f)return;const r=f.size>MAXFILE?{ok:false,why:'That file is too big to be a save.'}:importText(await f.text());if(r.ok){close();rpg.toast(`Welcome back, ${g.name}.`)}else tell(r.why)};return i};
  function newFamily(){const note=h('p',{cls:'rpg-note',role:'status'});rpg.panel('sure','Begin a new family?','',w=>w.append(h('div',{cls:'rpg-main'},h('p',{text:S().gen>1?`${g.name} and everyone in the family book will be gone from this browser: ${S().gen} lives, their keepsakes, the money and the flat.`:`${g.name} will be gone from this browser: quests, bag, money and friendships.`}),h('p',{text:'Save a copy first. You can load it again at any time.'}),note,
      h('p',{cls:'row'},btn('Save a copy',()=>{note.textContent=`Saved a copy: ${exportFile()}`},'first'),btn('Keep this family',()=>rpg.openTab('family')),btn('Begin a new family',()=>{writeAll(store,{});rpg.reset();close();for(const f of freshCb)safe(()=>f())},'bad')))))}

  /* ---------- the family book ---------- */
  const things_=(id,by)=>S().keepsakes.filter(k=>k.from==id&&(by==null||k.line));
  function book(body){const s=S(),pane=h('div',{cls:'rpg-main rpg-scroll fam-book',tabindex:0,'aria-label':'Family book'}),side=h('div',{cls:'rpg-side rpg-scroll'}),note=h('p',{cls:'rpg-note',role:'status'}),file=picker(t=>{note.textContent=t});body.append(pane,side);
    const leaf=(name,sub,who,...k)=>h('article',{cls:'fam-leaf'},face(who),h('div',{},h('h3',{text:name}),h('p',{cls:'sub',text:sub}),deep(k))),kin=(r,i)=>r&&s.family[i-1]?`${KINOF[r]} ${s.family[i-1].name}. `:'';
    const handed=s.keepsakes.filter(k=>!k.line),said=s.keepsakes.filter(k=>k.line),t=s.heir?.trait;
    pane.append(leaf(g.name,`${kin(s.heir?.relation,s.family.length)}Day ${s.day}.`,look(),t&&h('p',{text:`${TRAIT[t.skill]}, from ${t.from}.`}),said.length?[h('h4',{text:'Kept with a reason'}),said.map(k=>h('p',{cls:'keep'},h('b',{text:k.name}),h('span',{text:` ${k.by}: “${k.line}”`})))]:h('p',{text:s.gen>1?'':'This is the first page. The rest of the book is blank, and smells of glue.'}),handed.length&&h('p',{cls:'also',text:`Also in the drawer: ${handed.map(k=>k.name).join(', ')}.`})),
      ...s.family.map((l,i)=>leaf(l.name,`${kin(l.relation,i)}${l.work?l.work+'. ':''}${l.days} ${l.days==1?'day':'days'} in the story.`,l.look||null,l.ending&&h('h4',{text:l.ending}),l.text&&h('p',{text:l.text}),l.remembered.length&&h('ul',{},l.remembered.map(r=>h('li',{text:r}))),l.open.length&&h('p',{cls:'also',text:`Left for another day: ${l.open.join(', ')}.`}),l.news.length&&h('details',{},h('summary',{text:'What became of the neighbours'}),l.news.map(x=>h('p',{text:x}))))).reverse());
    const e=can(),st=stage();side.append(...[h('h3',{text:st?'The last evening':'This life'}),h('p',{text:!s.started?'Nobody lives here yet.':st?'The notice is up. You can still change your mind.':e?'The main story is settled. Stay as long as you like, or begin the last chapter.':story.main?'When the main story is settled, you can hand the key to somebody new.':story.after?.line||WORD.after.line}),
      st?[btn({notice:'Go to the table',table:'Back to the table',keep:'Pack the bag',key:'Take down the key',heir:'Choose who comes next'}[st],resume,'go'),btn('Take the notice down',()=>{rpg.farewell(null);rpg.farewell({no:true});rpg.openTab('family')})]:e&&btn('Begin the last chapter',ask,'go'),
      h('h3',{text:'Save file'}),note,btn('Save a copy',()=>{note.textContent=`Saved a copy: ${exportFile()}`}),btn('Load a copy',()=>file.click()),file,btn('Begin a new family…',newFamily)].flat().filter(Boolean))}
  rpg.addTab({id:'family',label:'Family',render:book},'set');

  /* ---------- moments ---------- */
  function resume(){const f={notice:table,table,keep,key,heir}[stage()];if(f)f();else ask();return!!f}
  function maybe(){if(busy||rpg.isOpen()||!S().started||!ready())return;const w=mine(),home=g.place==at();if(!home)visit=false;
    if(w.stage){if(w.stage=='notice'&&home&&!visit){visit=true;page('door','The table is ready','',P([at()=='tea'?'The shutters are down, but the lamps are lit. Inside, somebody is counting chairs, and somebody else is counting them again.':'Through your own door you can hear plates, and somebody telling somebody else to sit further down.']),[btn('Go in',table,'first go'),btn('Not yet',close)])}return}
    const e=rpg.ended();if(e&&story.main&&!w.no&&S().day>=e.day+3&&S().day>=(w.ask||0))ask()}
  rpg.onChange(()=>{const l=look?.();if(!busy&&step!='later'&&S().started&&S().hair0==null&&l?.hairC>=0&&l.hairC<5)S().hair0=l.hairC;if(!rpg.isOpen())setTimeout(maybe,0)});
  // a save that cannot be read is put aside, never overwritten in silence
  function start(){if(rpg.hasGame()){if(works(store))store.set('lastgood',snapshot(store));setTimeout(maybe,0);return'ok'}
    const raw=store.raw?store.raw('rpg'):store.get('rpg');if(raw==null||raw==='null'||raw==='')return'new';store.set('broken',raw);const good=['lastgood','backup'].map(k=>store.get(k)).find(b=>b?.kind==KIND&&rpg.clean(b.saved?.rpg)),note=h('p',{cls:'rpg-note',role:'status'}),file=picker(t=>{note.textContent=t});
    page('broken','Your save could not be read','',[h('p',{text:good?`The last good copy is of ${good.saved.look?.name||'your family'}, day ${good.saved.rpg.day}. The damaged save has been put aside.`:'There is no older copy in this browser. If you have a save file, you can load it. The damaged save has been put aside.'}),note],[good&&btn('Go back to the good copy',()=>{const r=importText(JSON.stringify(good),'brokenset');if(r.ok)close();else note.textContent=r.why},'first go'),btn('Load a copy',()=>file.click(),good?'':'first'),file,btn('Start again',close)]);return'broken'}
  // tests: family.jump('table',{end:110}) settles the story if need be, then opens that step
  function jump(to,o={}){if(story.main&&!rpg.ended())g.setStage(story.main,o.end||story.quests[story.main].done[0]);if(!story.main)while(!can())g.sleep();if(to=='ended')return stage();if(to=='ask')return ask();const i=STEP.indexOf(to);if(i<0)return false;rpg.farewell({stage:to,...(i>1&&!mine().picks.length?{picks:[{id:things()[0].id,line:0}]}:{})});({notice,table,keep,key,heir})[to]();return stage()}
  return{start,resume,ask,hand,newFamily,exportFile,exportText,importText,can,jump,stage,step:()=>step,flush:()=>{const r=arrive.run;arrive.run=null;r?.()},
    onHandover:f=>{subs.add(f);return()=>subs.delete(f)},onNew:f=>{freshCb.add(f);return()=>freshCb.delete(f)}}}
/* Hooks for main.js
   const story=library({...stories,free});recover(store);   // both from story.js; before reading look, seed, bg
   family=createFamily({rpg,story,store,look:()=>look,seed:()=>city.seed,people:{heirLook,randomLook},ready:()=>play&&!intro,
     preview(look|null),      // show somebody on the street while they are being chosen; null puts the player back
     portrait(lookOrNpcId,canvas), // draw a face; return false to leave the frame out
     onHandover({kind:'heir'|'load',seed,look,bg,pos?,settings?,mode?}),   // rebuild the city and the player; rpg already holds the new life
     onNew()});               // the family was erased: show the creator
   family.start();            // once, after the city is built */
