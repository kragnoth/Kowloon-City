// Families: a life closes at a table, and somebody they raised, grew up with or took in picks up the key.
//   library(stories)      one live story object for the whole page; rpg.js turns it into another when a new life begins
//   recover(store)        call before anything reads the save: finishes a handover that was cut short
//   createFamily({...})   the farewell, the heir, the family book, and save files. See the end of this file for the hooks.
// Text only ever enters the page as textContent.
import {cleanLook,placeName} from './rpg.js';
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

const BYE=['“So it is true.” They hold your sleeve for a moment, and then pretend that there was a thread on it.','“I read it twice. I am not going to read it again.” They ask if you have eaten.','“I will bring something. Do not tell me not to bring something.”','“You were a good one to have on the stairs. I should have said so on an ordinary day.”','They nod for a long time. “Who gets the key?” they say. “No. Tell me at the table.”','“I am not saying goodbye here,” they say. “It is draughty. Come and find me at the table.”','“Well,” they say, and look at the wall behind you. “Well.” It seems to cover it.'];

/* ---------- names: which part belongs to the family, and where it stands ---------- */
const CN=new Set('au chan chang chen cheng cheung chiu choi chow chu chui chung fok fong fung gao guo ho huang hui hung ip kam kan ko kong koo kwan kwok kwong lai lam lau law lee leung li liang lin liu lo lok lui luk luo ma mak mok mui ng ngai ong pang poon shek shum sin sit siu so sun sze szeto tai tam tan tang tong tsang tse tsoi tsui tung wan wang wong wu xu yau yeung yim yip yiu yu yuen yung zhang zhao zheng zhou zhu'.split(' ')),GIVEN=/-|^(Wai|Kit|Chun|Shing|Yuk|Lan|Fong)$/,PART=/^(da|das|de|del|della|der|di|do|dos|du|la|le|van|von|bin|binti|al|el)$/i;
// {fam, given, first}: first = the family name comes first. hint = what this family told us before
export function splitName(name,hint){const t=String(name||'').trim().split(/\s+/).filter(Boolean),all=t.join(' '),cn=x=>CN.has(x.toLowerCase());
  if(hint?.fam&&all!==hint.fam){if(hint.first&&all.startsWith(hint.fam+' '))return{...hint,given:all.slice(hint.fam.length+1)};if(!hint.first&&all.endsWith(' '+hint.fam))return{...hint,given:all.slice(0,-hint.fam.length-1)}}
  if(t.length<2)return{fam:'',given:all,first:!!hint?.first};const a=t[0],z=t.at(-1),first=!a.includes('-')&&t.slice(1).some(x=>/^[A-Z][a-z]+-[a-z]+$/.test(x))||!(a.includes('-')&&!z.includes('-'))&&cn(a)&&(!cn(z)||t.length>2||GIVEN.test(z)||!GIVEN.test(a));
  if(first)return{fam:a,given:t.slice(1).join(' '),first};const p=t.findIndex((x,i)=>i&&PART.test(x)),i=p>0?p:t.length-1;return{fam:t.slice(i).join(' '),given:t.slice(0,i).join(' '),first}}
export const joinName=n=>(n.first?[n.fam,n.given]:[n.given,n.fam]).map(x=>x.trim().replace(/\s+/g,' ')).filter(Boolean).join(' ').slice(0,28).trim();
const packName=n=>JSON.stringify([n.fam,n.first]),readName=s=>{try{const a=JSON.parse(s);return typeof a[0]=='string'?{fam:a[0].slice(0,24),first:!!a[1]}:null}catch{return null}};

const pickT=(t,g)=>{if(typeof t=='function')t=t(g);if(Array.isArray(t)){const x=t.find(x=>typeof x=='string'||!x.if||x.if(g));return x?pickT(typeof x=='string'?x:x.text,g):''}return String(t??'')};

/* ---------- one live story ---------- */
const open_=g=>g.stage('farewell')==5,up=g=>g.stage('farewell')==10,left=(g,story)=>String(g.flag('fam_dear')||'').split(',').filter(id=>own(story.npcs,id)&&(!story.npcs[id].if||story.npcs[id].if(g))&&!g.flag('bye_'+id));
export function library(stories){
  const all={},ids=Object.keys(stories),first=ids[0],items=Object.assign({},...ids.slice().reverse().map(i=>stories[i].items||{}));let last=stories[ids.filter(i=>i!='free').at(-1)];
  const free=()=>{const s=stories.free||{},a={...WORD.after,...(last.after||ids.map(i=>stories[i].after).filter(Boolean).at(-1))},living={title:a.title,stages:{10:a.line},done:[99]};
    // without a story of their own, the old neighbours still have a shop and a chair
    const npcs=s.npcs||Object.fromEntries(Object.entries(last.npcs||{}).map(([id,n])=>[id,{name:n.name,job:n.job,look:n.look,place:n.place,slot:n.slot,like:50,shop:n.shop,greet:[{text:g=>g.parent?`You are ${g.parent.name}’s, aren’t you? Sit, sit. I have a story about that kettle.`:'Sit, sit.'}],topics:[{id:'before',label:'The old days',node:'b'}],nodes:{b:{text:g=>g.parent?`${g.parent.name} stood exactly there, asking me questions. I expect I made it all sound harder than it was.`:'It was just like this, with other shoes.'}}}]));
    const q=s.quests&&Object.keys(s.quests).length?s.quests:{living},own_=q===s.quests;
    return{title:'Kam Shing',rumours:last.rumours,small:last.small,objects:{},backgrounds:last.backgrounds,...s,intro:s.intro||a.text,npcs,quests:q,after:a,main:s.main||null,next:'free',start:g=>{if(own_){s.start?.(g);return}s.start?.(g);g.setStage('living',10)}}};
  const live={};
  // the first story lays its table at Lau's and sends Miss Ng with the notice; a story may say otherwise with farewell.place and farewell.from
  const add=(id,s)=>{const w=s.farewell||{},pl=w.place||(s.farewell&&id==first?'tea':'home'),from=[w.from,id==first&&'ng'].find(n=>own(s.npcs,n)),fp=from?s.npcs[from].place:'lobbyA',who=from&&s.npcs[from].name,npcs={};
    Object.entries(s.npcs||{}).forEach(([n,x],i)=>{const line=w.goodbye?.[n]||BYE[(i*3)%BYE.length],nodes={...x.nodes,fam_bye:{text:g=>pickT(line,g),do:g=>g.setFlag('bye_'+n)}},topics=[...(x.topics||[])];
      if(n==from){nodes.fam_ask={text:'The notice is still rolled up. There is no hurry in the way it is held.',options:[{text:'Let me see it.',do:()=>live.ask?.(),end:true},{text:'Not yet.'}]};topics.unshift({id:'fam_ask',label:'The notice',if:open_,node:'fam_ask'})}
      npcs[n]={...x,topics,nodes,greet:[{if:g=>up(g)&&!g.flag('bye_'+n),node:'fam_bye'},...(x.greet||[])]}});
    const there=pl=='tea'?'the tea house':placeName(pl)||'your flat',lead=w.lead||(who?`The story is told, and nothing is pressing. ${who} has a rolled-up notice and is waiting in ${placeName(fp)||'the square'} for a good moment. Go when you are ready.`:`The story is told, and nothing is pressing. Somebody has pinned a notice in ${placeName(fp)}. Read it when you are ready.`);
    return all[id]={...s,id,npcs,farewell:{...s.farewell,place:pl,from,at:fp},items,next:s.next!==undefined?s.next:ids.filter(i=>i!='free')[ids.indexOf(id)+1]||null,main:s.main===undefined&&id==first?'water':s.main,
      quests:{...s.quests,farewell:s.quests?.farewell||{title:'The last evening',done:[99],where:{5:fp,10:pl},aim:{5:()=>from||null,10:(g,_,st)=>left(g,st||live)},stages:{5:g=>pickT(lead,g),
        10:g=>{const l=left(g,live),n=l.map(x=>live.npcs[x].name);return l.length?`The notice is up. Say goodbye to ${n.length>1?n.slice(0,-1).join(', ')+' and '+n.at(-1):n[0]}, or go straight to ${there}, where the table is being laid.`:`Everybody knows. The table is being laid at ${there}.`}}}}}};
  for(const id of ids)if(id!='free')add(id,stories[id]);add('free',free());
  Object.defineProperties(live,{ask:{value:null,writable:true},all:{value:all},first:{value:first},use:{value:id=>{const s=all[id]||all[first];if(live.id===s.id)return live;for(const k of Object.keys(live))delete live[k];return Object.assign(live,s)}}});return live.use(first)}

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
  function ask(){if(!can())return false;rpg.farewell({ask:S().day+7});g.setFlag('fam_asked',S().day);
    page('ask','A good place to stop?','',[P(F('ask')),h('p',{cls:'dim',text:'Saying yes starts a short last chapter. You can change your mind at any point before the key leaves your hand.'})],
      [btn('Put up the notice',()=>{g.setFlag('fam_dear',dear().join(','));rpg.farewell({stage:'notice',no:false});g.setStage('farewell',10);rpg.track('farewell');notice()},'first go'),btn('Not yet',close),btn('I am staying. Do not ask again',()=>{leading=true;rpg.farewell(null);rpg.farewell({no:true});leading=false;close();rpg.toast('You stay. The family page can still start the last chapter.')})]);return true}
  function notice(){visit=true;page('notice','The notice','',[h('div',{cls:'fam-paper'},P(F('notice'))),h('p',{cls:'dim',text:`${bye()} The table waits for you ${at()=='tea'?'at the tea house':'at home'}.`})],[btn('Say my goodbyes',close,'first go'),btn('Go to the table now',table)])}
  // who the journal sends you to: the five who like you most
  const dear=()=>Object.keys(story.npcs).filter(n=>rpg.npcActive(n)).map((n,i)=>[n,g.like(n),i]).sort((a,b)=>b[1]-a[1]||a[2]-b[2]).filter((x,i)=>x[1]>=55&&i<5||i<3).map(x=>x[0]);
  const names=l=>{const n=l.map(x=>story.npcs[x].name);return n.length>1?n.slice(0,-1).join(', ')+' and '+n.at(-1):n[0]||''},bye=()=>{const l=left(g,story);return l.length?`Say goodbye first, to ${names(l)}. They are marked for you.`:'You have said your goodbyes.'};
  // the way on finds the player: a followed journal entry from the moment the story ends, and one plain word about it
  const lead=()=>!!story.main&&!!rpg.ended()&&!stage()&&!mine().no;let leading=false;
  function point(){if(leading||busy||!lead()||S().quests.farewell)return;leading=true;S().quests.farewell={s:5,h:[[5,S().day]]};rpg.track('farewell');leading=false}
  function told(){const e=rpg.ended(),w=story.farewell,end=own(story.ends,e.end),who=w.from&&story.npcs[w.from].name,rest=rpg.quests().filter(q=>!q.done&&q.id!='farewell');g.setFlag('fam_told');
    page('end','The story is told',end?.name||'',[end?.text?h('p',{text:say(end.text)}):null,h('p',{text:who?`${who} is waiting for you in ${placeName(w.at)}, with something rolled up under one arm. It is about what comes next, and who.`:`There is a notice for you in ${placeName(w.at)}. It is about what comes next, and who.`}),h('p',{cls:'dim',text:'There is no hurry. The city stays open, and your journal will remember.'})],
      [btn(who?`Take me to ${who}`:'Take me there',()=>{rpg.track('farewell');close()},'first go'),btn('Not yet',()=>{rpg.farewell({ask:S().day+7});if(rest.length)rpg.track(rest.at(-1).id);close()})])}
  story.ask=()=>setTimeout(ask,0);
  rpg.onOpen((k,id)=>{if(k=='talk'&&id==story.farewell?.from&&lead()&&g.flag('fam_asked')!==S().day)ask()});
  const guests=()=>(story.farewell?.table||Object.keys(story.npcs||{}).map(npc=>({npc})))
    .filter(t=>own(story.npcs,t.npc)&&(t.if?passes(t):g.like(t.npc)>=55)).map((t,i)=>[t,g.like(t.npc),i]).sort((a,b)=>b[1]-a[1]||a[2]-b[2]).slice(0,7).map((x,i)=>({...x[0],dish:x[0].dish||DISH[i][0],text:x[0].text||DISH[i][1]})).reverse(); // whoever liked you best comes last
  function table(){const l=guests(),n=Math.min(mine().dish,l.length),last_=n>0&&n>=l.length&&!g.flag('fam_film');rpg.farewell({stage:'table'});const t=l[n-1],done=n>=l.length;
    const cloth=h('div',{cls:'fam-table','aria-hidden':'true'},h('div',{cls:'seats'},(l.length?l:[null]).map((x,i)=>{const on=i<n,p=h('i',{cls:'plate'}),[a,b]=FOOD[i%FOOD.length];p.style.setProperty('--a',a);p.style.setProperty('--b',b);return h('span',{cls:'seat'+(on||!x?' on':'')+(i==n-1?' now':'')},x&&on&&face(x.npc),p)})));
    const next=()=>{rpg.farewell({dish:n+1});table()};
    page('table','The last evening',l.length?`${n} of ${l.length} at the table`:'',[cloth,h('div',{cls:'fam-say',role:'status'},!l.length?P(F('tableEmpty')):!t?P(story.farewell?.tableEmpty&&l.every(x=>/^(lau|kwok)$/.test(x.npc))?F('tableEmpty'):F('tableIntro')):[h('h3',{text:story.npcs[t.npc].name}),h('p',{cls:'spot',text:say(t.dish)}),P([t.text])].flat())],
      [done?btn('Clear the plates',()=>{rpg.farewell({stage:'keep'});keep()},'first go'):btn(n?'Who is next?':'Open the door',next,'first go'),n&&!done&&btn('Let everyone in',()=>{rpg.farewell({dish:l.length});table()}),btn('Not tonight',close)]);if(last_&&at()=='tea'){g.setFlag('fam_film');rpg.stage?.({fx:'table'})}}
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
  // the story it names, or else the first written one this family has not lived yet (so stories.third follows address as soon as story.js has it), or else a quiet life
  const nextId=()=>{const all=story.all||{};if(story.next!='free'&&own(all,story.next))return story.next;const seen=new Set([S().story,...S().family.map(l=>l.story)]);return Object.keys(all).find(i=>i!='free'&&!seen.has(i))||'free'},nextStory=()=>story.all?.[nextId()]||story;
  function traits(){const s=S().skills,a=Object.keys(SK).filter(k=>s[k].l>=6).map(k=>({skill:k,from:g.name})),t=S().heir?.trait;if(t&&!t.plus&&!a.some(x=>x.skill==t.skill))a.push({skill:t.skill,from:t.from});
    if(a.length)return a;const b=Object.keys(SK).sort((x,y)=>s[y].l+s[y].p-s[x].l-s[x].p)[0];return[{skill:b,plus:true,from:g.name}]}
  const parentLook=()=>({...cleanLook(look()),...(S().hair0!=null?{hairC0:S().hair0}:{})});
  const mineName=()=>splitName(g.name,readName(g.flag('fam_name'))),heirName=d=>splitName(d.name,readName(g.flag('fam_heir')));
  // a given name that goes with the way this family writes its names
  function givenFor(sex,p,l){const own_=splitName(l.name),chinese=p.first||GIVEN.test(p.given),c=[...l.name.split(/\s+/)].filter(x=>x!=own_.fam&&!p.given.split(' ').includes(x)),fits=x=>GIVEN.test(x)==chinese;if(p.fam&&c.some(fits))return c.find(fits);
    for(let i=0;i<80;i++){const k=splitName(randomLook(Math.random,sex).name).given;if(fits(k))return k}return own_.given||'Mei'}
  function draftOf(relation,sex,d={}){const p=mineName(),used=[g.name,...g.elder];let l,n;for(let i=0;i<30;i++){l=cleanLook(heirLook(parentLook(),sex,Math.random,relation));n=relation=='ward'?splitName(l.name):{fam:p.fam,first:p.first,given:givenFor(sex,p,l)};if(!used.includes(joinName(n)))break}
    if(d.own)n=heirName(d);g.setFlag('fam_heir',packName(n));return{bg:nextStory().backgrounds?.[0]?.id||'',trait:traits()[0].skill,...d,relation,sex,look:l,name:joinName(n),own:!!d.own}}
  function heir(f){const bgs=nextStory().backgrounds||[],ts=traits();let d=mine().heir;if(!d||!Object.keys(d.look).length)d=draftOf('child',Math.random()<.5?0:1);if(!bgs.some(b=>b.id==d.bg))d.bg=bgs[0]?.id||'';if(!ts.some(t=>t.skill==d.trait))d.trait=ts[0].skill;
    const put_=()=>rpg.farewell({heir:d});put_();const nm=heirName(d),field=(k,label)=>{const i=h('input',{type:'text',maxlength:k=='fam'?18:20,autocomplete:'off','data-k':k});i.value=nm[k];i.oninput=()=>{nm[k]=i.value;named()};return h('label',{},h('span',{text:label}),i)},named=()=>{d.name=joinName(nm);d.own=true;g.setFlag('fam_heir',packName(nm));put_();begin()},order=[field('fam','Family name'),field('given','Given name')];if(!nm.first)order.reverse();
    const seg=(label,opts,cur,on)=>h('div',{cls:'fam-pick',role:'group','aria-label':label},opts.map(([v,t,s,m])=>h('button',{type:'button','data-k':label+v,'aria-pressed':String(v===cur),on:()=>{on(v);heir(label+v)}},h('b',{text:t}),s&&h('span',{text:s}),m&&h('small',{text:m}))));
    const go=btn('',hand,'go'),begin=()=>{const n=d.name.trim();go.textContent=n?`Give ${n} the key`:'They need a name';go.disabled=!n};begin();
    const n=Object.entries(S().items).filter(([k])=>story.items[k]?.value>0).reduce((a,[,v])=>a+v,0),top=rpg.el()?.querySelector?.('.fam-heir .rpg-scroll')?.scrollTop||rpg.el()?.querySelector?.('.rpg-scroll')?.scrollTop||0;
    page('heir','Who takes the key?','',[seg('Who',Object.entries(KIN).map(([k,[t,s]])=>[k,t,s]),d.relation,v=>{d=draftOf(v,d.sex,d);put_()}),
      h('div',{cls:'fam-name'},order),h('div',{cls:'fam-name'},h('button',{type:'button','data-k':'reroll',text:d.own?'Another look':'Another name and look',on:()=>{d=draftOf(d.relation,d.sex,d);put_();heir('reroll')}}),h('button',{type:'button','data-k':'swap',text:nm.first?'Put the family name last':'Put the family name first',on:()=>{nm.first=!nm.first;named();heir('swap')}})),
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
    const mine_=S().flags,fn0=mine_.fam_name;mine_.fam_name=packName(heirName(d));
    const ok=rpg.handover({story:nextId(),relation:d.relation,name:d.name,look:lk,parentLook:pl,bg:d.bg,trait:t,ending:end.name||(story.main?`${story.quests[story.main]?.title||'The story'}, settled`:'A quiet life'),text:say(end.text)||(story.main?say(own(story.quests[story.main]?.stages,e.end)):'Lived here, knew the stairs, and was known on them.'),remembered,facts,fates,news,keepsakes:picks,carry:[...(story.carryFlags||[]),'fam_name']},
      s=>{const saved=snapshot(store).saved;return writeAll(store,{...saved,rpg:s,look:lk,seed:ns,pos:null,seen:null,bg:s.bg})});
    if(!ok){if(fn0===undefined)delete mine_.fam_name;else mine_.fam_name=fn0;rpg.toast('The handover could not be saved, so nothing has changed.');preview?.(null);return false}
    arrive({kind:'heir',seed:ns,look:lk,bg:S().bg,from},[...later.map((x,i)=>h('p',{text:x,cls:!i&&x.length<40?'when':null}))],{heir:d.name,parent:old});return true}finally{busy=false}}
  // a long letter is dealt out in sheets, so that its last lines are never below the edge
  function sheets(go){const box=go.closest('.rpg-win')?.querySelector('.rpg-main');if(!box)return;const all=[...box.children],more=btn('Read on',()=>{at_=end;deal();},'go');let at_=0,end=0;
    const deal=()=>{all.forEach((e,i)=>{e.hidden=i<at_});end=all.length;while(end>at_+1&&box.scrollHeight>box.clientHeight+2)all[--end].hidden=true;box.scrollTop=0;const rest=end<all.length;go.hidden=rest;if(rest){if(!more.isConnected)go.before(more);more.focus({preventScroll:true})}else{more.remove();if(!go.disabled)go.focus({preventScroll:true})}};
    deal()}
  // the curtain stays down while the page rebuilds the city
  function arrive(p,first,m){step='later';const go=btn('One moment…',close,'go first');go.disabled=true;
    page('later',story.title||'Kam Shing','',[first,P(story.intro||[],m)],[go]);step='later';sheets(go);
    const run=()=>{for(const f of subs)safe(()=>f(p));if(!rpg.isOpen())return;go.textContent='Step inside';go.disabled=false;(go.hidden?go.parentElement?.querySelector('.go:not([hidden])')||go:go).focus({preventScroll:true})};arrive.run=run;setTimeout(()=>{if(arrive.run===run){arrive.run=null;run()}},60)}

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
      st?[btn({notice:'Go to the table',table:'Back to the table',keep:'Pack the bag',key:'Take down the key',heir:'Choose who comes next'}[st],resume,'go'),btn('Take the notice down',()=>{rpg.farewell(null);rpg.farewell({ask:S().day+7});point();rpg.openTab('family')})]:e&&btn('Begin the last chapter',ask,'go'),
      h('h3',{text:'Save file'}),note,btn('Save a copy',()=>{note.textContent=`Saved a copy: ${exportFile()}`}),btn('Load a copy',()=>file.click()),file,btn('Begin a new family…',newFamily)].flat().filter(Boolean))}
  rpg.addTab({id:'family',label:'Family',render:book},'set');

  /* ---------- moments ---------- */
  function resume(){const f={notice:table,table,keep,key,heir}[stage()];if(f)f();else ask();return!!f}
  function maybe(){if(busy||rpg.isOpen()||!S().started||!ready())return;const w=mine(),spot=w.stage?at():story.farewell?.at,there=g.place&&g.place==spot;if(!there)visit=false;
    if(w.stage){if(w.stage=='notice'&&there&&!visit){visit=true;const l=left(g,story);page('door','The table is ready','',P(story.farewell?.door||[at()=='tea'?'The shutters are down, but the lamps are lit. Inside, somebody is counting chairs, and somebody else is counting them again.':'Through your own door you can hear plates, and somebody telling somebody else to sit further down.']).concat(l.length?h('p',{cls:'dim',text:`You have not yet said goodbye to ${names(l)}.`}):[]),[btn('Go in',table,'first go'),btn('Not yet',close)])}return}
    if(!lead())return;point();if(!g.flag('fam_told'))return told();const e=rpg.ended();
    if(!story.farewell?.from&&there&&!visit&&g.flag('fam_asked')!==S().day){visit=true;return ask()}
    if(S().day>=e.day+3&&S().day>=(w.ask||0))ask()}
  rpg.onChange(()=>{point();const l=look?.();if(!busy&&step!='later'&&S().started&&S().hair0==null&&l?.hairC>=0&&l.hairC<5)S().hair0=l.hairC;if(!rpg.isOpen())setTimeout(maybe,0)});
  // a save that cannot be read is put aside, never overwritten in silence
  function start(){if(rpg.hasGame()){point();if(works(store))store.set('lastgood',snapshot(store));setTimeout(maybe,0);return'ok'}
    const raw=store.raw?store.raw('rpg'):store.get('rpg');if(raw==null||raw==='null'||raw==='')return'new';store.set('broken',raw);const good=['lastgood','backup'].map(k=>store.get(k)).find(b=>b?.kind==KIND&&rpg.clean(b.saved?.rpg)),note=h('p',{cls:'rpg-note',role:'status'}),file=picker(t=>{note.textContent=t});
    page('broken','Your save could not be read','',[h('p',{text:good?`The last good copy is of ${good.saved.look?.name||'your family'}, day ${good.saved.rpg.day}. The damaged save has been put aside.`:'There is no older copy in this browser. If you have a save file, you can load it. The damaged save has been put aside.'}),note],[good&&btn('Go back to the good copy',()=>{const r=importText(JSON.stringify(good),'brokenset');if(r.ok)close();else note.textContent=r.why},'first go'),btn('Load a copy',()=>file.click(),good?'':'first'),file,btn('Start again',close)]);return'broken'}
  // tests: family.jump('table',{end:110}) settles the story if need be, then opens that step
  function jump(to,o={}){if(story.main&&!rpg.ended())g.setStage(story.main,o.end||story.quests[story.main].done[0]);if(!story.main)while(!can())g.sleep();if(to=='ended')return stage();if(to=='ask')return ask();const i=STEP.indexOf(to);if(i<0)return false;if(!g.flag('fam_dear'))g.setFlag('fam_dear',dear().join(','));if(S().quests.farewell)g.setStage('farewell',10);rpg.farewell({stage:to,...(i>1&&!mine().picks.length?{picks:[{id:things()[0].id,line:0}]}:{})});({notice,table,keep,key,heir})[to]();return stage()}
  return{start,resume,ask,hand,newFamily,exportFile,exportText,importText,can,jump,stage,step:()=>step,flush:()=>{const r=arrive.run;arrive.run=null;r?.()},
    onHandover:f=>{subs.add(f);return()=>subs.delete(f)},onNew:f=>{freshCb.add(f);return()=>freshCb.delete(f)}}}
/* Hooks for the story, all optional, inside story.farewell (T as in SPEC.md, Families):
   goodbye:{npcId:T}  once the notice is up, the first thing that person says (once each). The five who like the player most are marked in the city
   from:'ng'          who carries the notice when the story ends (tap: ng). Without it, a notice hangs in the Lucky Court lobby
   lead:T             the journal line until the player has answered
   place:'tea'        where the table stands (tap: tea, others: home)        door:P   the words on arriving there
   g.stage('farewell') is 5 until the player says yes, and 10 once the notice is up.
   Hooks for main.js
   const story=library({...stories,free});recover(store);   // both from story.js; before reading look, seed, bg
   family=createFamily({rpg,story,store,look:()=>look,seed:()=>city.seed,people:{heirLook,randomLook},ready:()=>play&&!intro,
     preview(look|null),      // show somebody on the street while they are being chosen; null puts the player back
     portrait(lookOrNpcId,canvas), // draw a face; return false to leave the frame out
     onHandover({kind:'heir'|'load',seed,look,bg,pos?,settings?,mode?}),   // rebuild the city and the player; rpg already holds the new life
     onNew()});               // the family was erased: show the creator
   family.start();            // once, after the city is built */
