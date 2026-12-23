// Static checks and simulated playthroughs of every story. Run: node tests/story_check.mjs [size] [path to story.js]
import {readFileSync,existsSync} from 'node:fs';
import {pathToFileURL,fileURLToPath} from 'node:url';
const SIZE=+process.argv[2]||2,here=new URL('../site/',import.meta.url),file=process.argv[3]?pathToFileURL(process.argv[3]):new URL('story.js',here);
const mod=await import(file),stories=mod.stories||{tap:mod.default};
const LIB=(await import(new URL('family.js',here))).library({...stories,free:mod.free}); // the stories as the family engine serves them
const read=u=>existsSync(fileURLToPath(u))?readFileSync(fileURLToPath(u),'utf8'):'';
const SRC={tap:read(file),address:read(new URL('story2.js',file)),kettle:read(new URL('story3.js',file))},PRE={address:'ad_',kettle:'th_'},mainSrc=read(new URL('main.js',here));
const errs=new Set(),err=(...a)=>errs.add(a.join(' '));
const PLACES='square cart tea pharmacy hardware pawn clinic lobbyA home A3 A4 roofA lobbyB B2 B4 roofB lobbyC C3 roofC passage'.split(' ');
const LOOKS='fusebox valve watertank coop crate shrine parcel radio kettle notice cat toolbox letterbox kite bed'.split(' ');
const MAXLOOK={face:40,eyes:20,skin:7,hair:11,hairC:9,beard:9,brow:9,muscle:9,top:1,shirt:15,sleeves:1,legs:2,pants:15,feet:2,shoes:15,outer:4,outerC:15,hat:4,hatC:15};
const SK=['talk','wits','nimble','craft'],BIG={size:1};
/* how to reach each ending: main quest, and the nodes that lead to exactly one of them */
const PLAN={
  tap:{main:'water',ends:{repair:100,mains:110,sale:120,shut:130},hub:'npc:ng/floor',steer:{'npc:ng/repair':100,'npc:ng/mains':110,'npc:ng/sale':120,'npc:ng/shut':130}},
  address:{main:'ad_address',ends:{register:100,hide:110,careof:120},hub:'npc:kayan/decide',steer:{'npc:kayan/reg':100,'npc:kayan/hid':110,'npc:kayan/car':120}},
  kettle:{main:'th_order',ends:{glass:100,back:110,lend:120},hub:'npc:kayan/decide',steer:{'npc:kayan/glass':100,'npc:kayan/back':110,'npc:kayan/lend':120}}};
const nodesOf=o=>o.nodes||{node:o.node};
const holdersOf=s=>[...Object.entries(s.npcs).map(([id,n])=>['npc',id,n]),...Object.entries(s.objects).map(([id,o])=>['obj',id,o])];

function statics(sid,story){const{items,quests,npcs,objects,backgrounds}=story,src=SRC[sid]||'',E=(...a)=>err(sid+':',...a),plan=PLAN[sid],H=holdersOf(story);
  for(const[k,id,o]of H){const at=k+':'+id;
    if(!PLACES.includes(o.place))E(at,'bad place',o.place);if(![0,1,2].includes(o.slot))E(at,'bad slot');
    if(k=='npc'){for(const q in o.look){const v=o.look[q];if(q=='sex'?v<0||v>1:q=='build'?v<0||v>3:q=='height'?v<.88||v>1.2:q in MAXLOOK&&(!Number.isInteger(v)||v<0||v>MAXLOOK[q]))E(at,'look',q,v)}
      const ids=o.topics.map(t=>t.id);if(new Set(ids).size!=ids.length)E(at,'duplicate topic id');
      for(const t of o.topics)if(!o.nodes[t.node])E(at,'topic target',t.node);if(o.greet.at(-1).if)E(at,'no default greeting');
      for(const i in o.shop?.sells||{}){if(!items[i])E(at,'sells unknown',i);else if(!(items[i].value>0))E(at,'sells quest item',i);else if(items[i].value*o.shop.buys*1.2>=o.shop.sells[i]*.8)E(at,'money loop',i)}
    }else{if(!LOOKS.includes(o.look))E(at,'object look',o.look);if(o.nodes&&!o.nodes[o.start])E(at,'start')}
    const N=nodesOf(o),used=new Set(k=='npc'?o.topics.map(t=>t.node):[o.start||'node']);
    for(const[n,d]of Object.entries(N)){if(!d?.text)E(at,n,'no text');
      for(const p of d.options||[]){if(!p.text)E(at,n,'option without text');for(const t of['to','fail'])if(p[t]!=null){used.add(p[t]);if(!N[p[t]])E(at,n,t,p[t])}
        if(p.needs&&(!SK.includes(p.needs.skill)||!(p.needs.level<=10)||typeof p.when!='function'||typeof p.if!='function'))E(at,n,'needs shape');
        if(p.check){if(!SK.includes(p.check.skill)||p.check.dc<2||p.check.dc>6)E(at,n,'check');if(!p.fail)E(at,n,'check without fail')}}}
    for(const n in N)if(!used.has(n))E(at,'node never linked',n)}
  for(const l of[npcs,objects]){const seen={};for(const[id,o]of Object.entries(l)){const s=o.place+o.slot;if(seen[s])E('shared slot',s,seen[s],id);seen[s]=id}}
  for(const[id,q]of Object.entries(quests)){if(id=='farewell')continue;if(sid!='tap'&&id!='farewell'&&!id.startsWith(PRE[sid]))E('quest id prefix',id);for(const d of q.done)if(!q.stages[d])E(id,'done stage',d);for(const s in q.stages)if(!q.done.includes(+s)&&!q.where?.[s])E(id,'no place for stage',s)}
  // camera cues: the text must stand alone, the cue only has to name people who exist
  for(const[k,id,o]of H)for(const[n,d]of Object.entries(nodesOf(o)))if(d.stage){const c=d.stage;if(!c.fx&&!c.clip)E(k,id,n,'empty cue');if(c.fx&&!'jet plate kite tap table meeting letter son bell dark last note names windows'.split(' ').includes(c.fx))E(k,id,n,'unknown scene',c.fx);if(c.actor&&c.actor!='me'&&!npcs[c.actor])E(k,id,n,'cue actor',c.actor)}
  for(const b of backgrounds){const v=SK.map(k=>b.skills[k]);if(v.reduce((a,c)=>a+c)!=12||v.some(x=>x<1||x>6))E('skills',b.id);for(const i in b.items||{})if(!items[i])E('bg item',b.id,i)}
  const jobs=mainSrc.match(/const JOB=\{.*\}/);if(jobs)for(const j of[...jobs[0].matchAll(/'([^']+)'/g)].map(m=>m[1]).concat('Food cart owner'))if(!story.small.byJob[j])E('no small talk for',j);
  for(const r of story.rumours){const l=r.lead;if(!l||!(l.place||l.npc||l.item))E('rumour without lead',r.text.slice(0,40));else{if(l.place&&!PLACES.includes(l.place))E('lead place',l.place);if(l.npc&&!npcs[l.npc])E('lead npc',l.npc);if(l.npc&&l.place&&npcs[l.npc]?.place!=l.place)E('lead npc is elsewhere',l.npc,l.place);if(l.item&&!items[l.item])E('lead item',l.item);
    if(l.place&&!H.some(([,,o])=>o.place==l.place))E('lead to an empty place',l.place)}
    if(sid=='tap'&&r.id&&!src.includes(`found('${r.id}'`)&&!src.includes(`'l_${r.id}'`))E('lead without pay-off',r.id)}
  const set=new Set([...src.matchAll(/(?:setFlag|once|heard)\('(\w+)'/g)].map(m=>m[1])),dyn=/^(vote_|t_|c_|gift_|home_|bucket|work_|l_|ks_|bye_|ad_co_|th_c_|th_h_|th_ret_|ad_told_)/;for(const[,f]of src.matchAll(/flag\('(\w+)'\)/g))if(!set.has(f)&&!dyn.test(f))E('flag read but never set',f);
  if(sid!='tap')for(const f of set)if(!f.startsWith(PRE[sid]))E('flag prefix',f);
  if(story.bucket){const l=[...story.bucket.neighbours,...Object.values(story.bucket.vendors).flatMap(v=>[...v.under,...v.caught,...v.clean])];for(const x of l)if(x.length>130)E('bucket line too long',x);for(const v in story.bucket.vendors)if(!npcs[v]?.shop)E('bucket vendor',v)}
  if(plan)for(const e of Object.values(plan.ends))if(!quests[plan.main].done.includes(e))E('ending',e)}

/* ---- mock engine: same order as rpg.js (text, then do, then options) ---- */
const rng=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const visited={},stagesSeen=new Set;
const LATER={tap:['water80','ballet25','letters35'],address:['ad_address60'],kettle:['th_order60']}; // steps that wait for the next day
function game(sid,story,bgId,seed,mode,past){
  const{items,quests,npcs,objects,backgrounds}=story,plan=PLAN[sid]||{steer:{}},seen=visited[sid]??=new Set,broke=mode=='broke',master=mode=='master';
  const R=rng(seed),b=backgrounds.find(x=>x.id==bgId),S={bg:bgId,money:master?900:broke?0:b.money??150,day:1,items:{...(b.items||(past?.parent?{teatin:1,bandage:1}:{}))},q:{},f:{},like:{},sk:Object.fromEntries(SK.map(k=>[k,master?10:b.skills[k]])),gifts:{}},cnt={};
  const Q=q=>quests[q]||sid=='free'||q=='farewell'||err(sid,'unknown quest',q),I=i=>items[i]||err(sid,'unknown item',i),N=n=>npcs[n]||err(sid,'unknown npc',n);
  const g={stage:q=>(Q(q),S.q[q]||0),setStage(q,n){if(!Q(q)?.stages[n])err(sid,'unknown stage',q,n);if(n<=(S.q[q]||0))return;if(quests[q].done.includes(S.q[q]))err(sid,'finished quest moved',q,S.q[q],n);S.q[q]=n;stagesSeen.add(sid+q+n);const line=txt(quests[q].stages[n],'journal '+q+n);if(!S.raw&&LATER[sid]?.includes(q+n)&&!/tomorrow/.test(line))err(sid,'the journal should say tomorrow',q,n,line)},
    has:(i,n=1)=>(I(i),(S.items[i]||0)>=n),give(i,n=1){I(i);S.items[i]=(S.items[i]||0)+n;if(!(items[i].value>0)&&S.items[i]>1)err(sid,'duplicate quest item',i)},take(i,n=1){if(!g.has(i,n))return false;S.items[i]-=n;return true},
    get money(){return S.money},pay(n){if(S.money<n)return false;S.money-=n;return true},earn(n){if(!(n>0))err(sid,'earn',n);if(!broke)S.money+=n},flag:k=>S.f[k]??false,setFlag(k,v=true){S.f[k]=v},
    skill:k=>SK.includes(k)?Math.floor(S.sk[k]+1e-6):err(sid,'skill',k),train(k,a=.1){if(!SK.includes(k)||!(a>0))err(sid,'train',k,a);S.sk[k]=Math.min(10,S.sk[k]+a)},like:n=>(N(n),S.like[n]??50),addLike(n,a){if(!Number.isFinite(a))err(sid,'addLike',n,a);S.like[n]=Math.max(0,Math.min(100,g.like(n)+a))},
    hour:seed%3?seed%24:undefined,name:'Tester',get bg(){return S.bg},place:null,sleep(){S.day++},get day(){return S.day},...past};
  const txt=(t,at)=>{const s=typeof t=='function'?t(g):t;if(typeof s!='string'||!s.trim()||/undefined|NaN|=>|\[object|\*|null|~/.test(s))err(sid,'bad text',at,s);return s};
  const pass=x=>!x.if||x.if(g);
  const pick=(l,key,noise)=>{let best=null,bs=1e9;for(const o of l){const s=noise?R():(cnt[key(o)]||0)+R()*.9;if(s<bs)bs=s,best=o}if(best)cnt[key(best)]=(cnt[key(best)]||0)+1;return best};
  function run(h,at,id,target,noise){const N=nodesOf(h),st=o=>plan.steer[at+'/'+o.to];for(let i=0;i<60&&id!=null;i++){const n=N[id],k=at+'/'+id;seen.add(k);txt(n.text,k);n.do?.(g);
      let os=(n.options||[]).filter(pass);if(os.length>9)err(sid,k,'over 9 options shown');for(const o of os)txt(o.text,k);
      if(target!=null)os=os.filter(o=>!st(o)||st(o)==target);
      if(!os.length)return;const goal=target!=null&&k==plan.hub&&os.find(o=>st(o)==target);
      const o=goal||pick(os,o=>k+'>'+n.options.indexOf(o),noise);let ok=true;if(o.check)ok=mode=='pass'||master||mode=='rand'&&R()<Math.min(.95,Math.max(.1,.6+.12*(g.skill(o.check.skill)-o.check.dc)));
      if(ok)o.do?.(g);id=ok?o.to:o.fail;if(o.end&&ok)return}}
  function step(target,noise,harm,save){const acts=[];
    for(const[id,n]of Object.entries(npcs))if(pass(n)){for(const t of n.topics)if(pass(t))acts.push({k:id+'~'+t.id,run(){txt(n.greet.find(pass)?.text,'greet '+id);txt(t.label,'label');run(n,'npc:'+id,t.node,target,noise)}});
      if(!save&&S.money>=5&&(S.gifts[id]||0)<4)acts.push({k:'gift~'+id,run(){S.money-=5;const c=S.gifts[id]||0;S.gifts[id]=c+1;g.addLike(id,Math.round(8*.6**c))}});
      if(story.bucket?.vendors[id]&&g.has('bucket')&&!S.f['bucket_'+id])acts.push({k:'bucket~'+id,run(){S.f['bucket_'+id]=8;S.f['bucketcaught_'+id]=S.day;S.f.bucketcount=(S.f.bucketcount||0)+1;S.like[id]=Math.max(35,g.like(id)-12)}});
      for(const[i,p]of Object.entries(n.shop?.sells||{}))if(!save&&S.money>=p&&!g.has(i))acts.push({k:'buy~'+i,run(){S.money-=p;g.give(i)}})}
    for(const[id,o]of Object.entries(objects))if(pass(o))acts.push({k:'obj~'+id,run:()=>run(o,'obj:'+id,o.start||'node',target,noise)});
    for(const i in items)if(g.has(i)&&items[i].use)acts.push({k:'use~'+i,run(){txt(items[i].use(g),'use '+i)}});
    if(harm)for(const i in items)if(g.has(i)&&items[i].value>0)acts.push({k:'sell~'+i,run(){S.money+=1;S.items[i]--}},{k:'waste~'+i,run(){S.money=0}});
    for(const r of story.rumours)if(pass(r))txt(r.text,'rumour');if(!story.rumours.some(pass))err(sid,'no rumour');
    pick(acts,a=>a.k,noise).run();if(S.money<0)err(sid,'money')}
  story.start(g);for(const p of story.intro)txt(p,'intro');return{g,S,step,greet:id=>txt(npcs[id].greet.find(pass).text,'greet '+id),rest:()=>run(objects.bed,'obj:bed','b',null,true),talk:(id,k)=>{const n=npcs[id],l=n.topics.filter(pass);if(pass(n)&&l.length)for(let i=0;i<4;i++)run(n,'npc:'+id,l[(k+i)%l.length].node,-1,true)},done:q=>quests[q].done.includes(S.q[q])}}

/* ---- playthroughs ---- */
const stat={};let seed=1,worst=0;const made={},BEFORE={address:'tap',kettle:'address'};
const say=(t,g)=>typeof t=='function'?t(g):Array.isArray(t)?say(t.find(x=>!x.if||x.if(g))?.text,g):t;
// the last days: the notice is up, everybody knows, everybody can be said goodbye to, and the pointer runs dry only then
let lastN=0;
function lastTest(sid,story,G){const F=story.farewell,g=G.g,ids=Object.keys(story.npcs),k=lastN++;if(!F?.goodbye)return err(sid,'no farewell');
  const T=(t,at)=>{const v=say(t,g);if(typeof v!='string'||!v.trim()||/undefined|NaN|=>|\[object|~|null/.test(v))err(sid,'farewell bad text',at,v);return v},P=(p,at)=>(typeof p=='function'?p(g):p).forEach(t=>T(t,at));
  for(const f of['ask','notice','tableIntro','tableEmpty','key'])P(F[f],f);for(const r of['child','sibling','ward'])P(F.later[r],r);
  for(const t of F.table){if(!story.npcs[t.npc])err(sid,'table npc',t.npc);T(t.dish,'dish');T(t.text,'table '+t.npc)}
  const seenLines=new Set;for(const t of F.table){const v=say(t.text,g);if(seenLines.has(v))err(sid,'two guests say the same',v);seenLines.add(v)}
  const ks=F.keepsakes.filter(x=>!x.if||x.if(g));if(!ks.length)err(sid,'no keepsake');for(const x of F.keepsakes){if(x.item&&!story.items[x.item])err(sid,'keepsake item',x.item);if(x.lines.length!=3)err(sid,'keepsake lines',x.id);x.lines.forEach(l=>T(l,x.id))}
  if(F.remembered.filter(x=>!x.if||x.if(g)).length<3)err(sid,'too little remembered');
  for(const id of ids){const f=F.fates[id]?.find(x=>!x.if||x.if(g));if(!f)err(sid,'no fate',id);else{T(f.text,'fate '+id);if(!['stayed','upstairs','away','handed'].includes(f.id))err(sid,'fate id',id)}}
  if(!story.ends[g.stage(PLAN[sid].main)])err(sid,'ending has no name');JSON.stringify(F.facts(g));
  const save=JSON.stringify([G.S.q,G.S.f,G.S.like]),live=LIB.use(sid),q=live.quests.farewell;for(const id of ids)if(!F.goodbye?.[id])err(sid,'no goodbye from',id);
  if(!story.npcs[F.from])err(sid,'who brings the notice');if(!PLACES.includes(F.place))err(sid,'farewell place');P(F.door,'door');T(F.lead,'lead');
  G.S.q.farewell=5;T(q.stages[5](g),'lead line');G.S.q.farewell=10;G.S.f.fam_dear=ids.slice(0,5).join();
  const first=id=>live.npcs[id].greet.find(x=>!x.if||x.if(g));
  for(const id of ids){G.S.f['bye_'+id]=false;G.S.like[id]=k%2?20:80;const a=first(id);if(a.node!='fam_bye')err(sid,'does not know about the notice',id);T(live.npcs[id].nodes.fam_bye.text(g),'goodbye '+id);live.npcs[id].nodes.fam_bye.do(g);const b=first(id);if(b.node)err(sid,'says goodbye twice',id);const w=T(b.text,'after goodbye '+id);if(seenLines.has(w))err(sid,'said twice',w);seenLines.add(w)}
  T(q.stages[10](g),'journal at the end');
  [G.S.q,G.S.f,G.S.like]=JSON.parse(save)}
const lastDays=[];
const NEXT={tap:'address',address:'kettle',kettle:null};
function pastOf(sid,G,k){const F=stories[sid].farewell,g=G.g,main=PLAN[sid].main,ks=F.keepsakes.filter(x=>!x.if||x.if(g)).filter((x,i)=>(i+k)%3).slice(0,3),fate={},a=stories[NEXT[sid]];
  for(const id in stories[sid].npcs){const f=F.fates[id].find(x=>!x.if||x.if(g));fate[id]=f.id;
    if(a){const here=!!a.npcs[id],kid=Object.values(a.npcs).some(n=>n.childOf==id);if(['stayed','upstairs'].includes(f.id)&&!here&&!(sid=='tap'&&['kwok','fung'].includes(id)))err(sid,'fate says here, the next story does not',id);if(f.id=='away'&&here)err(sid,'fate says gone, the next story disagrees',id);if(f.id=='handed'&&!kid)err(sid,'nobody took over from',id)}}
  const has=id=>ks.some(x=>x.id==id||x.item==id)||!!g.keepsake?.(id),name={tap:'Mei',address:'Bo',kettle:'Lan'}[sid],rem=F.remembered.filter(x=>!x.if||x.if(g)).slice(0,3),me={story:sid,name,end:g.stage(main),ending:stories[sid].ends[g.stage(main)].name,relation:null,days:g.day,facts:JSON.parse(JSON.stringify(F.facts(g))),remembered:rem.map(x=>say(x.text,g))};
  // odd lives come with the family list and the quotes, even ones without: both must work
  return{parent:me,...(k%2?{family:[...(g.family||[]),me],keepsakes:[...(g.keepsakes||[]),...ks.map(x=>({id:x.id,item:x.item||null,name:x.name,by:name,line:say(x.lines[k%3],g)}))]}:{}),heir:{relation:['child','sibling','ward'][k%3],trait:null},gen:2,elder:[name],fate:id=>fate[id],keepsake:has}}

function walk(sid,story){const plan=PLAN[sid],qids=Object.keys(story.quests).filter(q=>q!='farewell'),bgs=story.backgrounds;
  const finish=(G,target,label,only)=>{let i=0;const want=only||qids;for(;i<15000&&!want.every(G.done);i++)G.step(target,false,false,i%2000>=600);worst=Math.max(worst,i);
    const bad=want.filter(q=>!G.done(q));if(bad.length)err('STUCK',sid,label,bad.map(q=>q+'@'+G.S.q[q]).join(' '));else if(target!=null&&G.S.q[plan.main]!=target)err('WRONG END',sid,label,G.S.q[plan.main]);stat[sid+' '+label]=(stat[sid+' '+label]||0)+1;if(!bad.length&&!only)lastTest(sid,story,G)};
  let n=0;const from=made[BEFORE[sid]],P=()=>!from?undefined:n%11==10?(n++,undefined):from[n++%from.length];
  for(const[name,end]of Object.entries(plan.ends))for(const b of bgs)for(let k=0;k<SIZE;k++){
    for(const mode of['pass','fail','rand','master']){const G=game(sid,story,b.id,seed++,mode,P());finish(G,end,`${mode}/${name}`);if(k<2&&!qids.some(q=>!G.done(q)))(made[sid]??=[]).push(pastOf(sid,G,made[sid].length))}
    // all checks fail and there is never any money: the main quest must still end as chosen
    const Z=game(sid,story,b.id,seed++,'broke',P());finish(Z,end,`broke/${name}`,[plan.main,...(plan.last?[plan.last]:[])]);
    const G=game(sid,story,b.id,seed++,k%2?'fail':'rand',P());for(let i=0;i<200+k*150;i++)G.step(-1,true,true);finish(G,end,`careless/${name}`)}
  // the clock runs out: a player who sleeps through it can still reach every ending
  for(const[name,end]of Object.entries(plan.ends))for(let k=0;k<SIZE*2;k++){const G=game(sid,story,bgs[k%bgs.length].id,seed++,k%2?'fail':'rand',P());for(let i=0;i<9000&&(G.S.q[plan.main]||0)<(sid=='tap'?70:50);i++)G.step(-1,false,false,i%600>300);
    for(let i=0;i<12;i++)G.rest();if(!G.S.f[{tap:'pumpstop',address:'ad_late',kettle:'th_flown'}[sid]])err(sid,'the clock did not run out');finish(G,end,`too late/${name}`,[plan.main])}
  if(sid=='address'&&!story.objects.doors)err('no doors to knock on');else if(sid=='address')for(const people of[0,1]){const G=game(sid,story,'clerk',seed++,'fail',P()),go=(id,...ns)=>{for(const n of ns){const x=story[id[0]=='@'?'objects':'npcs'][id.replace('@','')].nodes[n];say(x.text,G.g);x.do?.(G.g)}};go('kayan','card2');
    if(people){go('@tank','count');go('meifong','early3');go('mok','early2');if(G.g.stage(plan.main)!=30)err('people first: not sent to Lok');go('lok','page')}else{go('cheung','list2');go('lok','page');if(G.g.stage(plan.main)!=40)err('paper first: not sent to the people');go('meifong','forty2');go('mok','forty2')}
    if(G.g.stage(plan.main)!=50)err('the two ways do not meet',people);go('kayan','d100');const told=['@doors','cheung','mok','meifong'].flatMap(i=>i=='@doors'?['press','sisters','ko','boiler','baker','lamp']:[i]);if(told.length<8||!(!story.objects.doors.if||story.objects.doors.if(G.g)))err('nobody to tell the night before')}
  for(let k=0;k<SIZE*25;k++){const G=game(sid,story,bgs[k%bgs.length].id,seed++,'rand',P());for(let i=0;i<5000&&!G.done(plan.main);i++)G.step(null,true,true);const l=sid+' free/'+G.S.q[plan.main];stat[l]=(stat[l]||0)+1;if(!G.done(plan.main))err('STUCK free',sid)}
  // rare rooms: a rich and skilled player visits every topic in order, on several days, at every stage
  for(let k=0;k<SIZE*9;k++){const G=game(sid,story,bgs[k%bgs.length].id,seed++,['pass','fail','master'][k%3],P()),ends=Object.values(plan.ends);G.S.money=2000;for(let i=0;i<5000;i++)G.step(i<3000?-1:ends[k%ends.length],false,false,i%500>250)}
  // first meetings: a stranger who fails every check, at every stage of the main quest
  for(const st of Object.keys(story.quests[plan.main].stages).map(Number).filter(x=>!story.quests[plan.main].done.includes(x)))for(const id in story.npcs)for(let t=0;t<12;t++){const G=game(sid,story,bgs[t%bgs.length].id,seed++,'fail',P());G.S.raw=true;G.g.setStage(plan.main,st);G.g.earn(100);G.talk(id,t)}
  for(const[k,id,o]of holdersOf(story))for(const nn in nodesOf(o))if(!visited[sid].has(`${k}:${id}/${nn}`))err(sid,'node never reached',k,id,nn);
  for(const q in story.quests)for(const s in story.quests[q].stages)if(q!='farewell'&&!stagesSeen.has(sid+q+s))err(sid,'stage never reached',q,s);
  const text=(SRC[sid]||'').replace(/\/\*[\s\S]*?\*\//g,''),words=[...text.matchAll(/'((?:[^'\\\n]|\\.){12,})'/g)].reduce((a,m)=>a+m[1].split(/\s+/).length,0);
  console.log(sid+':',Object.keys(story.npcs).length,'people,',Object.keys(story.objects).length,'objects,',Object.keys(story.items).length,'items,',qids.length,'quests,',story.rumours.length,'rumours, about',words,'words')}
for(const[sid,story]of Object.entries(stories)){statics(sid,story);walk(sid,story)}
if(stories.address){if(new Set(Object.values(stories).map(x=>x.items)).size>1)err('the stories do not share one item table');
  const k=new Set([...stories.tap.farewell.keepsakes,...stories.address.farewell.keepsakes,...stories.kettle.farewell.keepsakes].map(x=>x.id));for(const[,x]of (SRC.address+SRC.kettle).matchAll(/'(k_\w+)'/g))if(!k.has(x))err('unknown keepsake',x);
  for(const[a,b]of Object.entries(BEFORE))for(const n of Object.values(stories[a].npcs))if(n.childOf&&!stories[b].npcs[n.childOf])err('childOf',n.name);
  // every later life must remember each earlier one by its own ending, whatever the lives between ended with
  {const F=k=>stories[k].farewell.facts,g=p=>({stage:()=>0,flag:()=>false,has:()=>false,like:()=>50,fate:()=>'',keepsake:()=>false,day:1,...p}),seen={};
    const see=(where,who,end,other,text)=>{const k=where+who;for(const[e,t]of Object.entries(seen[k]??={}))if((e==end)!=(t==text))err('memory:',where,'mixes up the endings of',who,e,end,'after',other);seen[k][end]=text};
    for(const a of[100,110,120,130])for(const b of[100,110,120])for(const c of[100,110,120])for(const list of[0,1]){
      const tap={story:'tap',name:'Mei',end:a,facts:{end:a,kite:30,cert:40,letters:60}},adr={story:'address',name:'Bo',end:b,facts:F('address')(g({parent:tap}))},ket={story:'kettle',name:'Lan',end:c,facts:F('kettle')(g({parent:adr}))};
      const at=l=>g(list?{parent:{...l.at(-1),facts:l.length>1?{}:l[0].facts},family:l}:{parent:l.at(-1)}),obj=(st,o,G)=>say(st.objects[o].nodes.a.text,G);
      see('address','tap',a,'',obj(stories.address,'kettle',at([tap])));
      for(const[n,st,l]of[['kettle',stories.kettle,[tap,adr]],['free',mod.free,[tap,adr,ket]]]){see(n,'tap',a,b,obj(st,'pump',at(l)));see(n,'address',b,a,obj(st,'letterbox',at(l)));see(n+' talk','tap',a,b,say(st.npcs.kayan.nodes.one.text,at(l)));see(n+' talk','address',b,a,say(st.npcs.kayan.nodes.two.text,at(l)))}
      see('free','kettle',c==110?'given':'kept',b,obj(mod.free,'cases',at([tap,adr,ket])))}}
  const fr=mod.free,G=game('free',fr,'clerk',5,'rand',made.kettle[0]);for(let i=0;i<4000;i++)G.step(null,true,false,i%600>300);if(Object.keys(G.S.q).length)err('free story started a quest');console.log('free: day',G.g.day,'money',G.g.money)}
console.log(stat,'longest run',worst,'steps');if(errs.size){console.error([...errs].slice(0,50).join('\n'));console.error(errs.size+' problems');process.exit(1)}console.log('story ok');
