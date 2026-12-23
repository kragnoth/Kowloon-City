// Static checks and simulated playthroughs of site/story.js. Run: node tests/story_check.mjs [runs]
import story from '../site/story.js';
import {readFileSync} from 'node:fs';
const RUNS=+process.argv[2]||120,errs=new Set(),err=(...a)=>errs.add(a.join(' '));
const {items,quests,npcs,objects,backgrounds}=story;
const PLACES='square cart tea pharmacy hardware pawn clinic lobbyA home A3 A4 roofA lobbyB B2 B4 roofB lobbyC C3 roofC passage'.split(' ');
const LOOKS='fusebox valve watertank coop crate shrine parcel radio kettle notice cat toolbox letterbox kite bed'.split(' ');
const MAXLOOK={face:7,skin:7,hair:8,hairC:9,beard:1,shirt:11,sleeves:1,legs:1,pants:11,feet:1,shoes:11,outer:2,outerC:11,hat:3,hatC:11};
const SK=['talk','wits','nimble','craft'],MAIN='water',ENDS={repair:100,mains:110,sale:120,shut:130};
const src=readFileSync(new URL('../site/story.js',import.meta.url),'utf8'),mainSrc=readFileSync(new URL('../site/main.js',import.meta.url),'utf8');

/* ---- static ---- */
const holders=[...Object.entries(npcs).map(([id,n])=>['npc',id,n]),...Object.entries(objects).map(([id,o])=>['obj',id,o])];
const nodesOf=o=>o.nodes||{node:o.node};
for(const[k,id,o]of holders){const at=k+':'+id;
  if(!PLACES.includes(o.place))err(at,'bad place',o.place);if(![0,1,2].includes(o.slot))err(at,'bad slot');
  if(k=='npc'){for(const q in o.look){const v=o.look[q];if(q=='sex'?v<0||v>1:q=='build'?v<0||v>3:q=='height'?v<.94||v>1.06:!(q in MAXLOOK)||!Number.isInteger(v)||v<0||v>MAXLOOK[q])err(at,'look',q,v)}
    const ids=o.topics.map(t=>t.id);if(new Set(ids).size!=ids.length)err(at,'duplicate topic id');
    for(const t of o.topics)if(!o.nodes[t.node])err(at,'topic target',t.node);if(o.greet.at(-1).if)err(at,'no default greeting');
    for(const i in o.shop?.sells||{}){if(!items[i])err(at,'sells unknown',i);else if(!(items[i].value>0))err(at,'sells quest item',i);else if(items[i].value*o.shop.buys>=o.shop.sells[i])err(at,'money loop',i)}
  }else{if(!LOOKS.includes(o.look))err(at,'object look',o.look);if(o.nodes&&!o.nodes[o.start])err(at,'start')}
  const N=nodesOf(o),used=new Set(k=='npc'?o.topics.map(t=>t.node):[o.start||'node']);
  for(const[n,d]of Object.entries(N)){if(!d?.text)err(at,n,'no text');if((d.options||[]).length>9)err(at,n,'over 9 options');
    for(const p of d.options||[]){if(!p.text)err(at,n,'option without text');for(const t of['to','fail'])if(p[t]!=null){used.add(p[t]);if(!N[p[t]])err(at,n,t,p[t])}
      if(p.check){if(!SK.includes(p.check.skill)||p.check.dc<2||p.check.dc>6)err(at,n,'check');if(!p.fail)err(at,n,'check without fail')}}}
  for(const n in N)if(!used.has(n))err(at,'node never linked',n)}
for(const l of[npcs,objects]){const seen={};for(const[id,o]of Object.entries(l)){const s=o.place+o.slot;if(seen[s])err('shared slot',s,seen[s],id);seen[s]=id}}
for(const[id,q]of Object.entries(quests)){for(const d of q.done)if(!q.stages[d])err(id,'done stage',d);for(const s in q.stages)if(!q.done.includes(+s)&&!q.where?.[s])err(id,'no place for stage',s)}
for(const b of backgrounds){const v=SK.map(k=>b.skills[k]);if(v.reduce((a,c)=>a+c)!=12||v.some(x=>x<1||x>6))err('skills',b.id);for(const i in b.items)if(!items[i])err('bg item',b.id,i)}
for(const j of[...mainSrc.match(/const JOB=\{.*\}/)[0].matchAll(/'([^']+)'/g)].map(m=>m[1]).concat('Food cart owner'))if(!story.small.byJob[j])err('no small talk for',j);
{const set=new Set([...src.matchAll(/(?:setFlag|once)\('(\w+)'/g)].map(m=>m[1])),dyn=/^(vote_|t_|c_|gift_)/;for(const[,f]of src.matchAll(/flag\('(\w+)'\)/g))if(!set.has(f)&&!dyn.test(f))err('flag read but never set',f)}
const used=new Set([...src.matchAll(/(?:give|take|has)\('(\w+)'/g)].map(m=>m[1]));for(const i in items)if(!(items[i].value>0)&&i!='flatkey'&&!used.has(i))err('quest item unused',i);

/* ---- mock engine: same order as rpg.js (text, then do, then options) ---- */
const visited=new Set,stagesSeen=new Set,rng=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
function game(bg,seed,mode){
  const R=rng(seed),b=backgrounds.find(x=>x.id==bg),S={money:b.money,day:1,items:{...b.items},q:{},f:{},like:{},sk:{...b.skills},gifts:{}},cnt={};
  const Q=q=>quests[q]||err('unknown quest',q),I=i=>items[i]||err('unknown item',i),N=n=>npcs[n]||err('unknown npc',n);
  const g={stage:q=>(Q(q),S.q[q]||0),setStage(q,n){if(!Q(q)?.stages[n])err('unknown stage',q,n);if(n<=(S.q[q]||0))return;if(quests[q].done.includes(S.q[q]))err('finished quest moved',q,S.q[q],n);S.q[q]=n;stagesSeen.add(q+n)},
    has:(i,n=1)=>(I(i),(S.items[i]||0)>=n),give(i,n=1){I(i);S.items[i]=(S.items[i]||0)+n;if(!(items[i].value>0)&&S.items[i]>1)err('duplicate quest item',i)},take(i,n=1){if(!g.has(i,n))return false;S.items[i]-=n;return true},
    get money(){return S.money},pay(n){if(S.money<n)return false;S.money-=n;return true},earn(n){S.money+=n},flag:k=>S.f[k]??false,setFlag(k,v=true){S.f[k]=v},
    skill:k=>S.sk[k]??err('skill',k),train(k){if(!SK.includes(k))err('train',k);S.sk[k]=Math.min(10,S.sk[k]+1)},like:n=>(N(n),S.like[n]??50),addLike(n,a){S.like[n]=Math.max(0,Math.min(100,g.like(n)+a))},
    name:'Tester',get bg(){return S.bg},place:null,sleep(){S.day++},get day(){return S.day}};S.bg=bg;
  const txt=(t,at)=>{const s=typeof t=='function'?t(g):t;if(typeof s!='string'||!s.trim()||/undefined|NaN|\[object|\*/.test(s))err('bad text',at,s);return s};
  const pass=x=>!x.if||x.if(g);
  // least-used choice first, with noise; `target` keeps other endings closed
  const pick=(l,key,noise)=>{let best=null,bs=1e9;for(const o of l){const s=noise?R():(cnt[key(o)]||0)+R()*.9;if(s<bs)bs=s,best=o}if(best)cnt[key(best)]=(cnt[key(best)]||0)+1;return best};
  function run(h,at,id,target,noise){const N=nodesOf(h);for(let i=0;i<40&&id!=null;i++){const n=N[id],k=at+'/'+id;visited.add(k);txt(n.text,k);n.do?.(g);
      const os=(n.options||[]).filter(pass).filter(o=>!(at=='npc:ng'&&target!=null&&(/^e1\d\d$/.test(o.to)&&+o.to.slice(1)!=target)));
      if(!os.length)return;const goal=at=='npc:ng'&&id=='floor'&&target!=null&&os.find(o=>N[o.to]&&ENDS[o.to]==target);
      const o=goal||pick(os,o=>k+'>'+n.options.indexOf(o),noise);let ok=true;txt(o.text,k);if(o.check)ok=mode=='pass'||mode=='rand'&&R()<Math.min(.95,Math.max(.1,.6+.12*(g.skill(o.check.skill)-o.check.dc)));
      if(ok)o.do?.(g);id=ok?o.to:o.fail;if(o.end&&ok)return}}
  function step(target,noise,harm,save){const acts=[];
    for(const[id,n]of Object.entries(npcs))if(pass(n)){for(const t of n.topics)if(pass(t))acts.push({k:id+'~'+t.id,run(){txt(n.greet.find(pass)?.text,'greet '+id);run(n,'npc:'+id,t.node,target,noise)}});
      if(!save&&S.money>=5&&(S.gifts[id]||0)<4)acts.push({k:'gift~'+id,run(){S.money-=5;const c=S.gifts[id]||0;S.gifts[id]=c+1;g.addLike(id,Math.round(8*.6**c))}});
      for(const[i,p]of Object.entries(n.shop?.sells||{}))if(!save&&S.money>=p&&!g.has(i))acts.push({k:'buy~'+i,run(){S.money-=p;g.give(i)}})}
    for(const[id,o]of Object.entries(objects))if(pass(o))acts.push({k:'obj~'+id,run:()=>run(o,'obj:'+id,o.start||'node',target,noise)});
    for(const i in items)if(g.has(i)&&items[i].use)acts.push({k:'use~'+i,run(){txt(items[i].use(g),'use '+i)}});
    if(harm)for(const i in items)if(g.has(i)&&items[i].value>0)acts.push({k:'sell~'+i,run(){S.money+=1;S.items[i]--}},{k:'waste~'+i,run(){S.money=0}});
    for(const r of story.rumours)if(pass(r))txt(r.text,'rumour');if(!story.rumours.some(pass))err('no rumour');
    pick(acts,a=>a.k,noise).run();if(g.day<1||S.money<0)err('money')}
  story.start(g);return{g,S,step,talk:(id,t)=>run(npcs[id],'npc:'+id,npcs[id].topics.find(x=>x.id==t).node,null,true),done:q=>quests[q].done.includes(S.q[q])}}

/* ---- playthroughs ---- */
const stat={},qids=Object.keys(quests);let seed=1,worst=0;
function finish(G,target,label,max=12000){let i=0; // spends freely, then saves up for a while, in turns
  for(;i<max&&!qids.every(G.done);i++)G.step(target,false,false,i%600>=300);worst=Math.max(worst,i);
  const bad=qids.filter(q=>!G.done(q));if(bad.length)err('STUCK',label,bad.map(q=>q+'@'+G.S.q[q]).join(' '));else if(target!=null&&G.S.q[MAIN]!=target)err('WRONG END',label,G.S.q[MAIN])
  stat[label]=(stat[label]||0)+1}
for(const mode of['pass','fail','rand'])for(const[name,end]of Object.entries(ENDS))for(const b of backgrounds)for(let k=0;k<Math.ceil(RUNS/20);k++){
  finish(game(b.id,seed++,mode),end,`${mode}/${name}`);                          // from the start, every quest, chosen ending
  const G=game(b.id,seed++,mode);for(let i=0;i<150+k*150;i++)G.step(-1,true,true); // careless player: sells and wastes, meeting still open
  finish(G,end,`${mode}/${name}/careless`)}
for(let k=0;k<RUNS;k++){const G=game(backgrounds[k%5].id,seed++,'rand');for(let i=0;i<4000&&!G.done(MAIN);i++)G.step(null,true,true);stat['free/'+G.S.q[MAIN]]=(stat['free/'+G.S.q[MAIN]]||0)+1}
// rich player buys the dear bearing from Wan: rare in the runs above, since cheaper ways come first
for(let k=0;k<40;k++){const G=game('hawker',seed++,'pass');G.g.setStage(MAIN,60);G.g.earn(200);G.talk('wan','bearing');if(!G.g.has('bearing')&&G.g.money<255)err('paid Wan for nothing')}
for(const[k,id,o]of holders)for(const n in nodesOf(o))if(!visited.has(`${k}:${id}/${n}`))err('node never reached',k,id,n);
for(const q in quests)for(const s in quests[q].stages)if(!stagesSeen.has(q+s))err('stage never reached',q,s);

const words=[];const eatW=x=>{if(typeof x=='string')words.push(...x.split(/\s+/))};for(const m of src.matchAll(/'((?:[^'\\\n]|\\.){12,})'/g))eatW(m[1]);
console.log(Object.keys(npcs).length,'people,',Object.keys(objects).length,'objects,',Object.keys(items).length,'items,',qids.length,'quests,',visited.size,'nodes reached, about',words.length,'words; longest run',worst,'steps');
console.log(stat);if(errs.size){console.error([...errs].slice(0,40).join('\n'));console.error(errs.size+' problems');process.exit(1)}console.log('story ok');
