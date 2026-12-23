// Finding the way: a walking graph over alleys, stairs, corridors, roofs and planks, the glowing trail, and the map.
// The graph comes from the plan of the city, not from its meshes, because upper floors only exist while you are near them.
import * as T from 'three';
import {C,H,N,BID,SIGNS} from './city.js';
const {sin,cos,PI,abs,min,max,hypot,atan2,floor,round}=Math,clamp=(x,a,b)=>min(b,max(a,x)),wrap=a=>atan2(sin(a),cos(a));
const Q=4,S=C/Q,W=N*Q,DIRS=[[1,0],[0,1],[1,1],[1,-1]]; // four fine steps per cell
export const floorName=f=>f?f+'/F':'G/F';

/* ---------- who or what a quest step is about: people by id, things with @ in front, the first is the obvious one ---------- */
const open=(...l)=>[...new Set(l.filter(Boolean))];
// before the meeting: whatever is still missing for each plan; once one plan is ready, Miss Ng
// or, while fewer than three hands are sure, whoever could still be asked today, or your bed when nobody is left to ask
const hall=(g,heard,story)=>{const P=[g.has('bearing')&&g.flag('fundok')&&'repair',g.flag('formsdone')&&'mains',g.has('contract')&&'sale'].filter(Boolean),all=Object.keys(story.npcs);
  if(P.length){if(g.stage('water')<80)return['!ng'];const ask=[];for(const p of P){const sure=all.filter(v=>g.flag('vote_'+v)===p).length+(g.flag('told')&&p!='sale'?1:0);if(sure>2)return['!ng'];for(const v of all)if(story.npcs[v].nodes['mt_'+p]&&!P.includes(g.flag('vote_'+v))&&(g.flag('t_'+v+p)!==g.day||g.like(v)>=60)&&!ask.includes(v))ask.push(v)}return ask.length?ask:g.flag('t_speech')===g.day?['!@bed']:['!ng']}
  const f=g.stage('fund');
  return[...new Set([!g.has('bearing')&&'tsang',...(g.flag('fundok')?[]:f>=20&&f<40?[].concat(AIM.fund[f](g)):['lo']),...(g.has('forms')?[!g.flag('signB')&&'cheung',!g.flag('signC')&&'szeto']:['wingsze']),'raymond','@valve',g.stage('water')<80&&'ng'].filter(Boolean))]};
const LEND=['yip','lo','bing','ming','boyi','tsang'];
export const AIM={
  water:{10:'kwok',20:'@tank',30:'mak',40:'leung',50:'szeto',60:'@pump',
    70:hall,80:hall},
  kite:{10:g=>g.flag('pole')?'@kite':['@kite','mak','kayan'],20:'kayan'},
  nine:{10:(g,heard)=>heard('cheung','pigeon')?'yip':'cheung',20:g=>g.flag('yipkeep')?'mak':'yip',30:'mak'},
  cert:{10:'siulan',20:g=>open('fung',g.flag('sawcert')&&!g.flag('certletter')&&'szeto')},
  letters:{10:'cheung',20:'szeto',30:g=>g.flag('foundson')?'szeto':['bing','cheung']},
  fund:{10:'lo',20:()=>['lau','leung'],30:g=>open(!g.flag('c_lau')&&'lau',!g.flag('c_leung')&&'leung')},
  lights:{10:'@fusebox',20:g=>g.has('fusewire')?['@fusebox','tsang']:['tsang','$wan']},
  // the second story
  ad_address:{60:g=>g.day<(g.flag('ad_decday')||0)?'!@bed':'!kayan',10:'kayan',20:'cheung',40:g=>open(!g.flag('ad_heardfong')&&'meifong',!g.flag('ad_heardmok')&&'mok'),50:g=>LEND.filter(v=>g.flag('ad_co_'+v)).length>2||g.flag('ad_grace')&&g.flag('ad_fong')||g.flag('ad_dark')&&g.flag('ad_post')?['!kayan']:open(!g.flag('ad_grace')?'wingsze':!g.flag('ad_fong')&&'meifong',!g.flag('ad_dark')&&'tsang',!g.flag('ad_post')&&'ko',...LEND.filter(v=>!g.flag('ad_co_'+v)&&g.flag('t_ad_'+v)!==g.day))},
  ad_parcel:{10:['yip','bing','cheung'],20:'kayan'},
  // the third: Shum while you know what a card should say, otherwise whoever could tell you; the engraver comes in the morning
  th_order:{60:g=>g.day<(g.flag('th_when')||0)?'!@bed':'!kayan',30:g=>{const left=[['bucket','boyi'],['shoe','sukyin'],['pin','tsang']].filter(([k])=>!g.flag('th_c_'+k)),know=left.filter(([k])=>g.flag('th_h_'+k)),now=know.filter(([k])=>g.flag('t_th_'+k)!==g.day);return now.length?['!shum']:left.length>know.length?left.filter(x=>!know.includes(x)).map(x=>'!'+x[1]):['!@bed']}},
  ad_rail:{10:['ming','boyi'],20:'mok'}};

// Is there anything to be done about this quest here and now? The story's own conditions are asked, so an errand that is over
// stops being a target by itself. h: a person ({topics,nodes}) or a thing ({start,node,nodes}).
// Returns 2 if it can still move the quest, 1 if there is only talk about it, 0 if it has nothing to do with it.
export function concerns(h,quest,g,fresh=()=>true){const says=f=>typeof f=='function'&&new RegExp(`['"]${quest}['"]`).test(String(f)),ok=f=>{if(typeof f!='function')return true;try{return!!f(g)}catch{return false}};let best=0;
  let gate=false;const walk=(n,seen)=>{const o=typeof n=='string'?h.nodes?.[n]:n;if(!o||seen.has(o)||seen.size>14)return 0;seen.add(o);const moves=f=>typeof f=='function'&&(gate||says(f));let r=moves(o.do)?2:0;for(const p of o.options||[]){if(!ok(p.if))continue;if(moves(p.do))r=2;else if(says(p.if))r=max(r,1);for(const t of[p.to,p.fail])if(t!=null)r=max(r,walk(t,seen))}return r};
  if(h.topics)for(const t of h.topics){if(!ok(t.if)||!fresh(t))continue;gate=says(t.if);best=max(best,walk(t.node,new Set()),gate?1:0)}
  else{let s=h.start;if(typeof s=='function')try{s=s(g)}catch{s=null}best=walk(h.nodes?s||'start':h.node,new Set())}return best}
// the people and things a quest step is about. The main quests are steered by hand, stage by stage; the rest steer themselves.
export function targetsOf(story,q,{g,heard,unheard,here}){const pick=AIM[q.id]?.[q.stage]??story.quests[q.id].aim?.[q.stage];let l=[];try{l=[].concat((typeof pick=='function'?pick(g,heard,story):pick)||[]).filter(Boolean)}catch(e){console.error(e)}
  if(/^(water|ad_address|farewell)$/.test(q.id)||q.id=='th_order'&&q.stage==30)return l;
  // people in the third story mark what they still have to say about it; whoever has nothing left is not worth the walk
  if(q.id=='th_order'){const say=l.filter(k=>/^[!@]/.test(k)||(story.npcs[k]?.topics||[]).some(t=>{try{return t.q&&(!t.if||t.if(g))}catch{return false}}));if(say.length)return say}
  const thing=k=>k[0]=='@',id=k=>k.replace(/^@/,''),val=(k,isNew,G=g)=>{const h=thing(k)?story.objects[id(k)]:story.npcs[k];return h&&here(k)?concerns(h,q.id,G,isNew&&!thing(k)?t=>unheard(k,t):undefined):0};
  const all=[...Object.keys(story.npcs),...Object.keys(story.objects).map(o=>'@'+o)],shop=l.filter(k=>k[0]=='$').map(k=>k.slice(1));l=l.filter(k=>k[0]!='$');
  const morrow=Object.create(g,{day:{get:()=>g.day+1}}),bed=Object.keys(story.objects).find(o=>story.objects[o].look=='bed');
  for(const[list,isNew,least]of[[l,true,1],[all,true,2],[l,false,2],[all,false,2],0,[l,false,1],[all,false,1]].map(x=>x||[])){
    if(!list){if(bed&&!shop.length&&all.some(k=>val(k,false,morrow)>1))return['@'+bed];continue} // nothing left to do today
    const got=list.filter(k=>val(k,isNew)>=least);if(got.length)return[...new Set([...got,...shop])]}return shop.length?shop:l}

/* ---------- the graph ---------- */
export function planner(city){
  const X=[],Y=[],Z=[],K=[],R=[],E=[],mask=[],g0=new Int32Array(W*W).fill(-1),g1=new Int32Array(W*W).fill(-1); // E: extra links [node,cost,len]
  const add=(x,y,z,k,ref=null)=>{X.push(x);Y.push(y);Z.push(z);K.push(k);R.push(ref);E.push(null);mask.push(0);return X.length-1};
  const pr={x:0,z:0,y:0},ok=(x,y,z,r=.27,d=.03)=>{pr.x=x;pr.z=z;pr.y=y;city.collide(pr,r);if(hypot(pr.x-x,pr.z-z)>d)return false;const f=city.floorY(x,z,y);return f!==null&&abs(f-y)<.12};
  const room_=(x,y,z,r)=>{pr.x=x;pr.z=z;pr.y=y;city.collide(pr,r);return hypot(pr.x-x,pr.z-z)<=.03}; // ok() where the floor is known
  const link=(a,b,k=1)=>{const l=hypot(X[a]-X[b],Y[a]-Y[b],Z[a]-Z[b]);(E[a]||(E[a]=[])).push([b,l*k,l]);(E[b]||(E[b]=[])).push([a,l*k,l])};
  const street=(x,z,y)=>y>1.2||!city.solid[floor(z/C)*N+floor(x/C)]; // lobbies are walkable, but alleys do not lead through them
  const los=(ax,az,bx,bz,y,r=.27,ins=false)=>{const l=hypot(bx-ax,bz-az),n=Math.ceil(l/.26);for(let i=0;i<=n;i++)if(!ins&&!street(ax+(bx-ax)*i/n,az+(bz-az)*i/n,y)||!ok(ax+(bx-ax)*i/n,y,az+(bz-az)*i/n,r))return false;return true};
  const idx=(x,z)=>floor(z/S)*W+floor(x/S);
  // open ground and roofs: a fine grid tested against the real colliders
  const fill=(cx,cz,y,g,k)=>{for(let j=0;j<Q;j++)for(let i=0;i<Q;i++){const x=(cx*Q+i+.5)*S,z=(cz*Q+j+.5)*S;if(room_(x,y,z,.27))g[(cz*Q+j)*W+cx*Q+i]=add(x,y,z,k,room_(x,y,z,.52)?0:1)}};
  for(const[x,z]of city.open)fill(x,z,0,g0,'g');for(const[x,z,h]of city.roofCells)fill(x,z,h*H,g1,'r');
  for(const g of[g0,g1])for(let i=0;i<W*W;i++){const a=g[i];if(a<0)continue;const x=i%W,z=floor(i/W);DIRS.forEach(([p,q],d)=>{const nx=x+p,nz=z+q;if(nx<0||nz<0||nx>=W||nz>=W)return;const b=g[nz*W+nx];if(b<0||abs(Y[a]-Y[b])>.1||!street((X[a]+X[b])/2,(Z[a]+Z[b])/2,Y[a])||!room_((X[a]+X[b])/2,Y[a],(Z[a]+Z[b])/2,.27))return;mask[a]|=1<<d;mask[b]|=16<<d})}
  const fineN=X.length,cellIx=new Int32Array(fineN),lay=new Uint8Array(fineN);[g0,g1].forEach((g,l)=>{for(let i=0;i<W*W;i++)if(g[i]>=0){cellIx[g[i]]=i;lay[g[i]]=l}});
  const nearFine=(x,y,z,rad)=>{const g=y<1.2?g0:g1,o=[],n=Math.ceil(rad/S),cx=floor(x/S),cz=floor(z/S);for(let j=-n;j<=n;j++)for(let i=-n;i<=n;i++){const p=cx+i,q=cz+j;if(p<0||q<0||p>=W||q>=W)continue;const a=g[q*W+p];if(a<0||abs(Y[a]-y)>.8)continue;const d=hypot(X[a]-x,Z[a]-z);if(d<=rad)o.push([a,d])}return o.sort((a,b)=>a[1]-b[1])};
  const attach=(n,rad=1.5,k=1)=>{for(const[q,r]of[[.24,rad],[.2,2.2]]){let c=0;for(const[a]of nearFine(X[n],Y[n],Z[n],r)){if(c>7)break;if(los(X[n],Z[n],X[a],Z[a],Y[n],q)){link(n,a,k);c++}}if(c)return c}return 0};
  const clearU=(F,u,n,y)=>{for(const d of[0,-.2,.2,-.33,.3]){const p=F.at(u+d,0,n);if(ok(p[0],y,p[2],.23,.05))return u+d}return u};
  const at=(F,u,n,y,k,ref)=>{const p=F.at(u,0,n);return add(p[0],y,p[2],k,ref)};
  // rooms: only ever entered when they are the target or the start
  const din=[],dout=[],lost=[];
  for(const r of city.rooms){const y=r.level*H;dout[r.id]=at(r.F,r.level?1.45:clearU(r.F,1.45,.45,y),.45,y,'d',{t:'room',r,out:1});din[r.id]=at(r.F,1.45,-.62,y,'D',{t:'room',r});link(dout[r.id],din[r.id]);if(!r.level&&!attach(dout[r.id])){ // something stands right outside: step round it
      const n=dout[r.id];let c=0;for(const v of[.45,.7,.95,.3]){for(const u of[1.45,1.2,1.7,.95,1.95,.7,2.2]){const p=r.F.at(u,0,v);if(!room_(p[0],y,p[2],.19))continue;X[n]=p[0];Z[n]=p[2];if(c=attach(n,2))break}if(c)break}if(!c)lost.push('room '+r.id)}}
  // houses: street door, two flights per floor, a lane along each corridor
  const hs=city.houses.map(h=>{const F=h.SF,o={h,up:[],dn:[],cor:[],seg:[]},gi=at(F,1.4,C-.55,0,'l',{t:'lobby',h}),go=at(F,clearU(F,1.4,C+.5,0),C+.5,0,'l',{t:'lobby',h,out:1});link(gi,go);if(!attach(go))lost.push('lobby '+h.i);o.gi=gi;
    for(let f=0;f<=h.h;f++){const y=f*H,lane=[],roof=f==h.h;
      if(!roof){o.up[f]=at(F,.7,.1,y,'s',{h,f});if(!roof){const l=at(F,.7,1.15,y,'c',{h,f});link(o.up[f],l);lane.push(l)}}
      if(f){o.dn[f]=at(F,2.1,.1,y,'s',{h,f});if(roof){if(!attach(o.dn[f],1.9,1.2))lost.push('hut '+h.i)}else{const l=at(F,2.1,1.15,y,'c',{h,f});link(o.dn[f],l);lane.push(l);link(o.dn[f],o.up[f])}}
      if(!f)for(const l of lane)link(gi,l);
      if(f&&!roof){for(const k in h.rooms){const r=city.rooms[h.rooms[k]];if(r.level!=f)continue;const p=r.F.at(1.45,0,0),u=(p[0]-F.ox)*F.ux+(p[2]-F.oz)*F.uz,l=at(F,u,1.15,y,'c',{h,f});link(l,dout[r.id]);lane.push(l)}
        for(let i=0;i<lane.length;i++)for(let j=i+1;j<lane.length;j++)link(lane[i],lane[j])}
      o.cor[f]=lane}
    for(let f=0;f<h.h;f++){const y=f*H,a=at(F,.7,-.3,y,'s',{h,f,st:1}),b=at(F,.7,-2,y+H/2,'s',{h,f,st:1}),b2=at(F,.8,-2.36,y+H/2,'s',{h,f}),c2=at(F,2,-2.36,y+H/2,'s',{h,f}),c=at(F,2.1,-2,y+H/2,'s',{h,f,st:2}),d=at(F,2.1,-.3,y+H,'s',{h,f:f+1,st:2}),l=[o.up[f],a,b,b2,c2,c,d,o.dn[f+1]];for(let i=1;i<l.length;i++){link(l[i-1],l[i],1.25);o.seg.push([l[i-1],l[i]])}}
    return o});
  // plank bridges
  const brs=[...new Set(city.bridge.values())].map(b=>{const P=(t,o=0)=>b.ax?[(b.x+.5)*C,(b.h0+(b.h1-b.h0)*clamp(t,0,1))*H,b.z*C+b.L*C*t+o]:[b.x*C+b.L*C*t+o,(b.h0+(b.h1-b.h0)*clamp(t,0,1))*H,(b.z+.5)*C],a=add(...P(0,-.45),'b',{b}),m=add(...P(0),'b',{b}),n=add(...P(1),'b',{b}),e=add(...P(1,.45),'b',{b});link(a,m,1.4);link(m,n,1.9);link(n,e,1.4);if(!attach(a,1.6,1.4)||!attach(e,1.6,1.4))lost.push('bridge '+b.x+','+b.z);return{b,a,m,n,e}});
  // a squeeze between a tank and a wall is too narrow for the grid, though not for a person: join what the grid left in pieces
  {const O=[1,W,W+1,1-W,-1,-W,-W-1,W-1],comp=new Int32Array(X.length).fill(-1),size=[];const flood=(a,c)=>{const q=[a];comp[a]=c;let n=0;while(q.length){const v=q.pop();n++;if(v<fineN){const g=lay[v]?g1:g0;for(let d=0;d<8;d++)if(mask[v]>>d&1){const b=g[cellIx[v]+O[d]];if(comp[b]<0){comp[b]=c;q.push(b)}}}for(const[b]of E[v]||[])if(comp[b]<0){comp[b]=c;q.push(b)}}return n};
    for(let a=0;a<X.length;a++)if(comp[a]<0)size.push(flood(a,size.length));const main=size.indexOf(max(...size)),best=new Map();
    for(let a=0;a<fineN;a++){const c=comp[a];if(c==main)continue;for(const[b,d]of nearFine(X[a],Y[a],Z[a],2)){if(comp[b]==c)continue;const k=min(c,comp[b])*1e5+max(c,comp[b]),l=best.get(k)||[];if(l.length>2&&d>=l[2][2])continue;let via=null;if(!los(X[a],Z[a],X[b],Z[b],Y[a],.222)){ // round a corner
        const ux=-(Z[b]-Z[a])/d,uz=(X[b]-X[a])/d;for(const o of[.2,-.2,.4,-.4,.6,-.6]){const x=(X[a]+X[b])/2+ux*o,z=(Z[a]+Z[b])/2+uz*o;if(ok(x,Y[a],z,.222)&&los(X[a],Z[a],x,z,Y[a],.222)&&los(x,z,X[b],Z[b],Y[a],.222)){via=[x,z];break}}if(!via)continue}l.push([a,b,d,via]);l.sort((p,q)=>p[2]-q[2]);l.length=min(l.length,3);best.set(k,l)}}
    for(const l of best.values())for(const[a,b,,v]of l)if(v){const m=add(v[0],Y[a],v[1],K[a]);link(a,m,1.6);link(m,b,1.6)}else link(a,b,1.6)}
  const M=X.length,off=[1,W,W+1,1-W,-1,-W,-W-1,W-1],dl=[S,S,S*Math.SQRT2,S*Math.SQRT2];

  // ---- one sweep from a start gives the way to everything
  const cost=new Float64Array(M),len=new Float32Array(M),prev=new Int32Array(M),hk=new Float64Array(M*6+64),hv=new Int32Array(M*6+64);let hn=0;
  const push=(k,v)=>{let i=hn++;while(i){const p=(i-1)>>1;if(hk[p]<=k)break;hk[i]=hk[p];hv[i]=hv[p];i=p}hk[i]=k;hv[i]=v};
  const pop=()=>{const v=hv[0],k=hk[--hn],w=hv[hn];let i=0;for(;;){let c=2*i+1;if(c>=hn)break;if(c+1<hn&&hk[c+1]<hk[c])c++;if(hk[c]>=k)break;hk[i]=hk[c];hv[i]=hv[c];i=c}hk[i]=k;hv[i]=w;return v};
  function sweep(links,want){let left=want?.size??1e9; // stops once everything asked for is settled
    cost.fill(1e9);prev.fill(-1);hn=0;const done=new Uint8Array(M);for(const[a,c]of links)if(c<cost[a]){cost[a]=c;len[a]=c;push(c,a)}
    while(hn){const a=pop();if(done[a])continue;done[a]=1;if(K[a]=='D'&&prev[a]>=0){if(want?.has(a)&&!--left)break;continue}if(want?.has(a)&&!--left)break;const c=cost[a];
      if(a<fineN){const m=mask[a],i=cellIx[a],g=lay[a]?g1:g0,w=lay[a]?1.4:1;for(let d=0;d<8;d++)if(m>>d&1){const b=g[i+off[d]],q=c+dl[d&3]*w*(R[b]?1.18:1);if(q<cost[b]){cost[b]=q;len[b]=len[a]+dl[d&3];prev[b]=a;push(q,b)}}}
      const e=E[a];if(e)for(const[b,k,l]of e){if(K[b]=='D'){if(cost[b]>c+k){cost[b]=c+k;len[b]=len[a]+l;prev[b]=a;push(c+k,b)}}else if(c+k<cost[b]){cost[b]=c+k;len[b]=len[a]+l;prev[b]=a;push(c+k,b)}}}} // a private room is an end, never a way through
  const uvn=(F,x,z)=>[(x-F.ox)*F.ux+(z-F.oz)*F.uz,(x-F.ox)*F.nx+(z-F.oz)*F.nz];
  // which nodes a point in the world can walk to directly
  function links(p){const y=p.y||0,sp=city.space(p.x,y+.1,p.z),cell=floor(p.z/C)*N+floor(p.x/C),d=a=>hypot(X[a]-p.x,(Y[a]-y)*1.2,Z[a]-p.z);
    if(sp>=0&&sp<BID)return{room:sp,links:[[din[sp],d(din[sp])]]};
    if(sp>=BID){const o=hs[(sp-BID)>>4],f=(sp-BID)&15;if(city.stairOf.has(cell)){let b=null;for(const[a,c]of o.seg){const ax=X[c]-X[a],ay=Y[c]-Y[a],az=Z[c]-Z[a],l=ax*ax+ay*ay+az*az,t=clamp(((p.x-X[a])*ax+(y-Y[a])*ay+(p.z-Z[a])*az)/l,0,1),e=hypot(X[a]+ax*t-p.x,(Y[a]+ay*t-y)*3,Z[a]+az*t-p.z);if(!b||e<b.e)b={e,a,c}}return{links:[[b.a,d(b.a)],[b.c,d(b.c)]]}}
      const l=(o.cor[f]||[]).concat(o.up[f]??[],o.dn[f]??[],f?[]:[o.gi]);return{links:l.map(a=>[a,d(a)])}}
    const br=y>1.2&&city.bridge.get(cell);if(br){const o=brs.find(q=>q.b==br);return{links:[[o.m,d(o.m)],[o.n,d(o.n)]]}}
    const l=nearFine(p.x,y,p.z,1.3).slice(0,12),v=l.filter(([a])=>los(p.x,p.z,X[a],Z[a],y,.2));if(v.length)return{links:v};
    const w=nearFine(p.x,y,p.z,2.6).slice(0,8);if(w.length)return{links:w.map(([a,c])=>[a,c*3])};
    let b=0,e=1e9;for(let a=0;a<M;a++){const q=hypot(X[a]-p.x,(Y[a]-y)*3,Z[a]-p.z);if(q<e&&K[a]!='D'){e=q;b=a}}return{links:[[b,e]]}}
  // inside one room, round the furniture; only when the room has been built
  const built=r=>!r.level||city.built.has(r.house*16+r.level);
  function inRoom(r,a,b){const F=r.F,y=r.level*H,G=.24,nu=11,nn=round((r.D-.2)/G),P=(i,j)=>{const p=F.at(.2+i*G,0,-.16-j*G);return p},ix=p=>{const[u,n]=uvn(F,p.x,p.z);return[clamp(round((u-.2)/G),0,nu-1),clamp(round((-n-.16)/G),0,nn-1)]};
    if(!built(r))return[[b.x,b.z]];const[ai,aj]=ix(a),from=new Int32Array(nu*nn).fill(-2),q=[aj*nu+ai];from[q[0]]=-1;let best=q[0],bd=1e9;
    for(let h=0;h<q.length;h++){const k=q[h],i=k%nu,j=floor(k/nu),p=P(i,j),d=hypot(p[0]-b.x,p[2]-b.z);if(d<bd-.05){bd=d;best=k}for(let e=0;e<8;e++){const[p1,q1]=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]][e],i2=i+p1,j2=j+q1;if(i2<0||j2<0||i2>=nu||j2>=nn)continue;const k2=j2*nu+i2;if(from[k2]!=-2)continue;const w=P(i2,j2);if(!ok(w[0],y,w[2],.23,.05))continue;from[k2]=k;q.push(k2)}}
    const o=[];for(let k=best;k>=0;k=from[k]){const p=P(k%nu,floor(k/nu));o.unshift([p[0],p[2]])}return thin(o,y,.225,true)}
  // pull the string tight
  function thin(o,y,r,ins){if(o.length<3)return o;const v=[o[0]];let i=0;while(i<o.length-1){let j=i+1;while(j+1<o.length&&hypot(o[j+1][0]-o[i][0],o[j+1][1]-o[i][1])<9&&los(o[i][0],o[i][1],o[j+1][0],o[j+1][1],y,r,ins))j++;v.push(o[j]);i=j}return v}

  function trace(a,p,t){const ids=[];for(let n=a;n>=0;n=prev[n])ids.unshift(n);const o=[{x:p.x,y:p.y||0,z:p.z,k:K[ids[0]]=='g'||K[ids[0]]=='r'?K[ids[0]]:'p'}];
    for(let i=0;i<ids.length;){const k=K[ids[i]];if(k!='g'&&k!='r'){o.push({x:X[ids[i]],y:Y[ids[i]],z:Z[ids[i]],k,ref:R[ids[i]]});i++;continue}
      const run=[];const y=Y[ids[i]],h=o[o.length-1];if(abs(h.y-y)<.1&&h.k!='D')run.push([h.x,h.z]);while(i<ids.length&&K[ids[i]]==k)run.push([X[ids[i]],Z[ids[i]]]),i++;const nx=i<ids.length?ids[i]:-1;if(nx>=0&&abs(Y[nx]-y)<.1)run.push([X[nx],Z[nx]]);
      const s=thin(run,y,.31);for(let j=run[0][0]==h.x&&run[0][1]==h.z?1:0;j<s.length-(nx>=0&&s.length>1?1:0);j++)o.push({x:s[j][0],y,z:s[j][1],k})}
    return o}
  // Every walk is weighed in one go. from {x,y,z}; targets [{x,y,z,...}]. first: weigh only, no path.
  function weigh(from,targets){const L=links(from),Q_=targets.map(links);sweep(L.links,new Set(Q_.flatMap(q=>q.links.map(l=>l[0]))));return targets.map((t,i)=>{const q=Q_[i];if(q.room!=null&&q.room===L.room){const d=hypot(t.x-from.x,t.z-from.z);return{t,c:d,len:d,a:-1,room:q.room}}let b=null;for(const[a,d]of q.links){const c=cost[a]+d*1.05;if(!b||c<b.c)b={t,c,len:len[a]+d,a,room:q.room}}if(b&&b.c>=1e8)b.len=Infinity;return b||{t,c:1e9,len:Infinity,a:-1}})}
  function route(from,targets,pick){const w=weigh(from,targets),b=pick!=null?w[pick]:w.reduce((a,b)=>b.c<a.c?b:a,w[0]);if(!b||!isFinite(b.len))return null;const t=b.t,L=links(from);let o;
    if(b.a<0)o=[{x:from.x,y:from.y||0,z:from.z,k:'i'},...inRoom(city.rooms[b.room],from,t).map(p=>({x:p[0],z:p[1],y:from.y||0,k:'i'}))];
    else{o=trace(b.a,from,t);if(L.room!=null){const r=city.rooms[L.room],i=inRoom(r,o[1],from).reverse();o.splice(1,0,...i.slice(1,-1).map(p=>({x:p[0],z:p[1],y:o[0].y,k:'i'})))}
      if(b.room!=null){const r=city.rooms[b.room];o.push(...inRoom(r,o[o.length-1],t).slice(built(r)?1:0).map(p=>({x:p[0],z:p[1],y:t.y||0,k:'i'})))}
      else{const e=o[o.length-1],d=hypot(t.x-e.x,t.z-e.z);if(t.free)o.push({x:t.x,y:t.y||0,z:t.z,k:e.k});else if(d>1.1&&d<4&&abs(e.y-(t.y||0))<1){let q=0;for(let s=.15;s<d-.85;s+=.15){if(!ok(e.x+(t.x-e.x)*s/d,e.y,e.z+(t.z-e.z)*s/d,.23,.05))break;q=s}if(q>.2)o.push({x:e.x+(t.x-e.x)*q/d,y:e.y,z:e.z+(t.z-e.z)*q/d,k:'e'})}}}
    return finish(o,t,w)}
  function finish(o,t,w){const p=[];for(const q of o){const l=p[p.length-1];if(l&&hypot(l.x-q.x,l.y-q.y,l.z-q.z)<.05){if(q.ref&&!l.ref)Object.assign(l,{k:q.k,ref:q.ref});continue}p.push(q)}
    // stop short of a person
    if(!t.free)while(p.length>2&&hypot(p[p.length-2].x-t.x,p[p.length-2].z-t.z)<.95&&abs(p[p.length-2].y-(t.y||0))<.5&&p[p.length-2].k!='D')p.pop();
    let s=0;p.forEach((q,i)=>{if(i)s+=hypot(q.x-p[i-1].x,q.y-p[i-1].y,q.z-p[i-1].z);q.s=s});const r={pts:p,len:s,target:t,weighed:w};r.steps=steps(r);return r}

  /* ---- the words */
  const marks=[];for(const r of city.rooms)if(!r.level&&(r.place||r.sign>=0))marks.push({x:r.door[0],z:r.door[1],r,n:r.place?null:SIGNS.h[r.sign][1].toLowerCase()+' sign',place:r.place});
  for(const h of city.houses)if(h.name){const p=h.SF.at(1.4,0,C);marks.push({x:p[0],z:p[2],h,n:h.name})}{const c=city.places.cart;marks.push({x:c.c[0],z:c.c[2],place:'cart'})}
  let say=id=>city.places[id]?.name||id;const markName=m=>m.n?(m.h?m.n:'the '+m.n):say(m.place);
  const houseName=h=>h.name||'the side house';
  function steps(r){const p=r.pts,o=[],L=r.len,pos=s=>{let i=1;while(i<p.length-1&&p[i].s<s)i++;const a=p[i-1],b=p[i]||a,t=b.s>a.s?clamp((s-a.s)/(b.s-a.s),0,1):0;return[a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t]},head=(s0,s1)=>{const a=pos(max(0,s0)),b=pos(min(L,s1));return hypot(b[0]-a[0],b[1]-a[1])>.15?atan2(b[0]-a[0],b[1]-a[1]):null};
    const side=(h0,h1)=>{if(h0==null||h1==null)return 0;const d=wrap(h1-h0);return abs(d)<.62?0:d<0?1:-1}; // 1 is right
    if(p.length<2)return[{t:'end',s0:0,s1:0}];
    for(let i=0;i<p.length;i++){const q=p[i],n=p[i+1];
      if(q.k=='s'){let j=i;while(j+1<p.length&&p[j+1].k=='s')j++;const f0=q.y/H,f1=round(p[j].y/H),h=q.ref.h;if(abs(p[j].y-q.y)>.4)o.push({t:p[j].y>q.y?'up':'down',s0:q.s,s1:p[j].s,text:p[j].y>q.y?(f1>=h.h?'Go up to the roof':`Go up to ${floorName(f1)}`):f1?`Go down to ${floorName(f1)}`:'Go down to the ground floor',floors:abs(f1-f0)});i=j;continue}
      if(q.k=='b'){let j=i;while(j+1<p.length&&p[j+1].k=='b')j++;o.push({t:'bridge',s0:q.s,s1:p[j].s,text:'Cross the plank bridge'});i=j;continue}
      if(n&&q.ref&&n.ref&&q.k=='l'&&n.k=='l'){const e=!!q.ref.out;o.push({t:e?'in':'out',s0:max(0,q.s-(e?0:.2)),s1:n.s,side:e?side(head(q.s-2.6,q.s),head(q.s,n.s)):0,text:e?`Go into ${houseName(q.ref.h)}`:'Go out to the alley'})}
      if(n&&q.k=='d'&&n.k=='D'){const m=q.ref.r,up=m.level>0;o.push({t:'in',s0:q.s,s1:n.s,side:side(head(q.s-2.6,q.s-.1),head(q.s,n.s)),text:up?m.place=='home'?'Go into your flat':'Go in at the door':`Go into ${m.place?say(m.place):m.sign>=0?'the '+SIGNS.h[m.sign][1].toLowerCase():'the flat'}`})}
      if(n&&q.k=='D'&&n.k=='d')o.push({t:'out',s0:max(0,q.s-.2),s1:n.s,text:q.ref.r.level?'Go out to the corridor':'Go out to the alley'})}
    const fixed=o.slice(),near=(s,b,a)=>fixed.some(e=>s>e.s0-b&&s<e.s1+a);
    // turns: compare the way you came with the way you go on, past any small wiggle
    for(let i=1;i<p.length-1;i++){if(!'grcdlp'.includes(p[i].k))continue;const s=p[i].s;let j=i;while(j+1<p.length-1&&'grcdl'.includes(p[j+1].k)&&p[j+1].s-p[j].s<1.7&&p[j+1].s-s<3)j++;const e=p[j].s;
      const h0=head(s-2.4,s),h1=head(e,e+2.4),d=side(h0,h1);if(d&&L-e>1.5&&!near((s+e)/2,1.3,-.15)&&!(p[i].k=='c'&&fixed.some(f=>f.t=='in'&&f.s0>=e&&f.s0-e<1.2))){const a=pos((s+e)/2),k=p[i].k,out=fixed.find(f=>f.t=='out'&&s-f.s1<2.2&&s>=f.s0),lr=d>0?'right':'left';
        const m=k=='g'&&marks.map(m=>[m,hypot(m.x-a[0],m.z-a[1])]).filter(m=>m[1]<4.2).sort((x,y)=>x[1]-y[1])[0]?.[0],nx=fixed.find(f=>f.s0>=e-.1&&f.t=='in');
        if(out&&!out.turned){out.turned=1;out.text+=`, then turn ${lr}`;out.s1=e}
        else o.push({t:lr,s0:s,s1:e,text:`Turn ${lr}`+(m&&!(nx&&nx.s0-e<3)?` at ${markName(m)}`:k=='c'?' along the corridor':k=='r'?' on the roof':'')})}i=j}
    for(const e of o)if(e.t=='in'&&e.side)e.text+=e.side>0?', on your right':', on your left';
    o.sort((a,b)=>a.s0-b.s0);o.push({t:'end',s0:max(0,L-.4),s1:L+1});return o}
  // points along a route
  const posAt=(r,s,o={})=>{const p=r.pts;let i=r.hint||1;if(i>=p.length||p[i-1].s>s)i=1;while(i<p.length-1&&p[i].s<s)i++;r.hint=i;const a=p[i-1],b=p[i]||a,t=b.s>a.s?clamp((s-a.s)/(b.s-a.s),0,1):0;o.x=a.x+(b.x-a.x)*t;o.y=a.y+(b.y-a.y)*t;o.z=a.z+(b.z-a.z)*t;
    // steps stand proud of the slope the feet follow
    const st=a.ref?.st&&b.ref?.st&&a.k=='s'&&b.k=='s'&&abs(a.y-b.y)>.5;let e=0;if(st){const top=max(a.y,b.y);e=min(.19,top+.02-o.y)}else{const d=min(t,1-t)*(b.s-a.s);const near=(t<.5?a:b),oth=t<.5?p[i-2]:p[i+1];if(near.ref?.st&&oth?.ref?.st&&oth.y>near.y+.5&&d<.25)e=.19*(1-d/.25)}o.y+=max(.035,e+.02);return o};
  // how far along the route the walker is, and how far off it
  function progress(r,p,s0=0){let b={s:s0,d:1e9};const q=r.pts;for(let i=1;i<q.length;i++){const a=q[i-1],c=q[i];if(c.s<s0-2.5)continue;const ax=c.x-a.x,ay=c.y-a.y,az=c.z-a.z,l=ax*ax+ay*ay+az*az||1e-9,t=clamp(((p.x-a.x)*ax+(p.y-a.y)*ay+(p.z-a.z)*az)/l,0,1),d=hypot(a.x+ax*t-p.x,(a.y+ay*t-p.y)*2,a.z+az*t-p.z),s=a.s+(c.s-a.s)*t;if(d<b.d-(s>s0+6?.6:0))b={s,d}}return b}
  // the nearest spot one can stand on, for pins
  function snap(x,y,z){const sp=city.space(x,y+.1,z);if(sp>=0)return{x,y,z};const l=nearFine(x,y,z,2.9)[0];if(l&&abs(Y[l[0]]-y)<.6)return{x:X[l[0]],y:Y[l[0]],z:Z[l[0]]};return null}
  return{snap,route,weigh,progress,posAt,links,ok,los,lost,nodes:{X,Y,Z,K,R,E},get size(){return M},setNames:f=>{say=f},marks,markName,built:r=>built(r)}}

/* ---------- the glowing trail ---------- */
export class Trail{
  constructor(scene,n=18){this.n=n;this.gap=.88;const g=new T.BufferGeometry(),ix=[],uv=[];this.pos=new Float32Array(n*18);this.a=new Float32Array(n*6);
    // six points a chevron: two bars that meet at the tip
    for(let i=0;i<n;i++){const o=i*6;ix.push(o,o+1,o+3,o+1,o+4,o+3,o+1,o+2,o+4,o+2,o+5,o+4)}
    g.setAttribute('position',new T.BufferAttribute(this.pos,3));g.setAttribute('a',new T.BufferAttribute(this.a,1));g.setIndex(ix);this.g=g;
    this.m=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,vertexShader:'attribute float a;varying float v;void main(){v=a;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',fragmentShader:'varying float v;void main(){gl_FragColor=vec4(mix(vec3(1.,.36,.06),vec3(1.,.72,.26),v*v),v);}'}));
    this.m.frustumCulled=false;this.m.renderOrder=1;this.m.visible=false;scene.add(this.m);
    // a pool of lantern light under each one
    const p=new T.BufferGeometry(),jx=[],e=[];this.pp=new Float32Array(n*12);this.pa=new Float32Array(n*4);for(let i=0;i<n;i++){jx.push(i*4,i*4+1,i*4+2,i*4,i*4+2,i*4+3);e.push(-1,-1,1,-1,1,1,-1,1)}p.setAttribute('position',new T.BufferAttribute(this.pp,3));p.setAttribute('a',new T.BufferAttribute(this.pa,1));p.setAttribute('e',new T.Float32BufferAttribute(e,2));p.setIndex(jx);
    this.l=new T.Mesh(p,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,vertexShader:'attribute float a;attribute vec2 e;varying float v;varying vec2 w;void main(){v=a;w=e;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',fragmentShader:'varying float v;varying vec2 w;void main(){float d=max(0.,1.-length(w));gl_FragColor=vec4(1.,.55,.2,v*d*d*.5);}'}));this.l.frustumCulled=false;this.l.renderOrder=1;this.m.add(this.l);this.t=0;this.o={};this.q={}}
  // s: where the walker is on the route; reach: how far ahead to paint
  update(nav,r,s,dt,still,reach=13){this.m.visible=!!r;if(!r)return;this.t=(this.t+(still?0:dt*.95))%this.gap;const{o,q}=this,end=min(r.len-.25,s+reach);let k=0;
    for(let i=0;i<this.n;i++){const c=(floor((s+.5)/this.gap)+i)*this.gap+this.t,al=c>end||c<s+.35?0:clamp((c-s-.35)/1.1,0,1)*clamp((s+reach-c)/5,0,1)*clamp((end-c)/.5,0,1)*.92;
      if(al<=0){for(let j=0;j<6;j++)this.a[i*6+j]=0;for(let j=0;j<4;j++)this.pa[i*4+j]=0;continue}k++;
      nav.posAt(r,max(0,c-.17),q);const x0=q.x,y0=q.y,z0=q.z;nav.posAt(r,min(r.len,c+.17),o);let dx=o.x-x0,dz=o.z-z0;const l=hypot(dx,dz)||1;dx/=l;dz/=l;const w=.36,b=i*18,P=(j,x,y,z)=>{this.pos[b+j*3]=x;this.pos[b+j*3+1]=y;this.pos[b+j*3+2]=z},my=(y0+o.y)/2,sl=(o.y-y0)/.34;
      const mx=(x0+o.x)/2,mz=(z0+o.z)/2,at=(j,f,sd)=>P(j,mx+dx*f+dz*sd,my+sl*f,mz+dz*f-dx*sd);at(0,-.27,-w);at(1,.04,0);at(2,-.27,w);at(3,-.07,-w);at(4,.24,0);at(5,-.07,w);for(let j=0;j<6;j++)this.a[i*6+j]=al*(j==1||j==4?1:.7);const Z=(j,f,e)=>{this.pp[i*12+j*3]=mx+dx*f+dz*e;this.pp[i*12+j*3+1]=my-.012+sl*f;this.pp[i*12+j*3+2]=mz+dz*f-dx*e;this.pa[i*4+j]=al};Z(0,-.95,-.95);Z(1,.95,-.95);Z(2,.95,.95);Z(3,-.95,.95)}
    this.g.attributes.position.needsUpdate=true;this.g.attributes.a.needsUpdate=true;const q_=this.l.geometry.attributes;q_.position.needsUpdate=q_.a.needsUpdate=true}}

/* ---------- the plan on paper, for the corner and for the full map ---------- */
const PAPER={none:'#1f1822',street:'#2c2230',mass:'#41313d',alley:'#cdbb96',cover:'#86a69b',shop:'#96613f',cor:'#cdbb96',roof:'#b3a78f',stair:'#2f9d90',bridge:'#d9a05a',ink:'#17111a'};
// view: {x,z centre in metres, k pixels per cell, f floor, rot}. d: {player,route,goals,labels,names,small}
export function drawMap(x,w,h,city,v,d){const{k,f,rot=0}=v,px=m=>m/C*k,R=hypot(w,h)/2/k+1,cx=v.x/C,cz=v.z/C;x.save();x.fillStyle=PAPER.none;x.fillRect(0,0,w,h);x.translate(w/2,h/2);x.rotate(rot);x.translate(-cx*k,-cz*k);
  const i0=max(0,floor(cx-R)),i1=min(N-1,floor(cx+R)),j0=max(0,floor(cz-R)),j1=min(N-1,floor(cz+R)),cell=(i,j,c)=>{x.fillStyle=c;x.fillRect(i*k-.4,j*k-.4,k+.8,k+.8)};
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const q=j*N+i,t=city.topH(q),e=city.iv.get(f*1024+q);
    if(!f)cell(i,j,!city.solid[q]?(city.cover[q]?PAPER.cover:PAPER.alley):e?.t=='room'?PAPER.shop:e?(e.t=='stair'?PAPER.stair:PAPER.cor):PAPER.mass);
    else if(e)cell(i,j,e.t=='cor'?PAPER.cor:e.t=='stair'?PAPER.stair:PAPER.shop);
    else if((city.solid[q]||city.cover[q])&&t==f&&!city.stairOf.has(q)&&t<=6)cell(i,j,PAPER.roof);
    else if(t==f&&city.stairOf.has(q))cell(i,j,PAPER.stair);
    else cell(i,j,city.solid[q]&&t>f?PAPER.mass:!city.solid[q]?PAPER.street:PAPER.none)}
  // stair treads, planks and walls
  x.lineCap='round';x.strokeStyle='#17111a99';x.lineWidth=max(1,k*.05);for(const h of city.houses){if(f>h.h)continue;const i=h.stair%N,j=floor(h.stair/N);if(i<i0||i>i1||j<j0||j>j1)continue;const v2=h.SF.nz!=0;x.beginPath();for(let n=1;n<5;n++){const o=n/5*k;if(v2){x.moveTo(i*k+k*.12,j*k+o);x.lineTo(i*k+k*.88,j*k+o)}else{x.moveTo(i*k+o,j*k+k*.12);x.lineTo(i*k+o,j*k+k*.88)}}x.stroke()}
  if(f)for(const b of new Set(city.bridge.values())){if(b.h0!=f&&b.h1!=f)continue;x.fillStyle=PAPER.bridge;const g=k*.26;b.ax?x.fillRect(b.x*k+g,b.z*k-k*.1,k-2*g,b.L*k+k*.2):x.fillRect(b.x*k-k*.1,b.z*k+g,b.L*k+k*.2,k-2*g);x.beginPath();for(let n=1;n<b.L*4;n++){const o=n/4*k;if(b.ax){x.moveTo(b.x*k+g,b.z*k+o);x.lineTo(b.x*k+k-g,b.z*k+o)}else{x.moveTo(b.x*k+o,b.z*k+g);x.lineTo(b.x*k+o,b.z*k+k-g)}}x.stroke()}
  x.strokeStyle=PAPER.ink;x.lineWidth=max(1.5,k*.075);for(const r of city.rooms){if(r.level!=f)continue;const a=r.cells.map(c=>[c%N,floor(c/N)]),X0=min(...a.map(c=>c[0])),Z0=min(...a.map(c=>c[1])),X1=max(...a.map(c=>c[0]))+1,Z1=max(...a.map(c=>c[1]))+1;if(X1<i0||X0>i1+1||Z1<j0||Z0>j1+1)continue;x.strokeRect(X0*k,Z0*k,(X1-X0)*k,(Z1-Z0)*k);const p=r.F.at(.9,0,0),q=r.F.at(1.9,0,0);x.save();x.strokeStyle=r.place&&d.known?.has(r.place)?'#ffd9a0':'#f6ecdc';x.lineWidth*=1.5;x.beginPath();x.moveTo(px(p[0]),px(p[2]));x.lineTo(px(q[0]),px(q[2]));x.stroke();x.restore()}
  if(!f)for(const h of city.houses){const p=h.SF.at(.9,0,C),q=h.SF.at(1.9,0,C);x.save();x.strokeStyle='#3fd6c4';x.lineWidth*=1.5;x.beginPath();x.moveTo(px(p[0]),px(p[2]));x.lineTo(px(q[0]),px(q[2]));x.stroke();x.restore()}
  // the way
  if(d.route){const p=d.route.pts,s0=d.at||0;x.lineJoin='round';for(const pass of[0,1])for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i];if(b.s<s0)continue;const t=a.s<s0?(s0-a.s)/(b.s-a.s||1):0,on=round(((a.y+b.y)/2-.2)/H)==f||round((a.y+b.y)/2/H)==f;if(!pass&&!on)continue;x.globalAlpha=on?1:.38;x.strokeStyle=pass?'#ff9a35':'#2a1208';x.lineWidth=(d.small?4.5:max(3.5,min(7,k*.15)))*(d.ui||1)+(pass?0:3.5*(d.ui||1));x.setLineDash(on?[]:[2,x.lineWidth*2]);x.beginPath();x.moveTo(px(a.x+(b.x-a.x)*t),px(a.z+(b.z-a.z)*t));x.lineTo(px(b.x),px(b.z));x.stroke()}x.setLineDash([]);x.globalAlpha=1}
  x.restore();
  const scr=(mx,mz)=>{const a=(mx/C-cx)*k,b=(mz/C-cz)*k;return[w/2+a*cos(rot)-b*sin(rot),h/2+a*sin(rot)+b*cos(rot)]},used=[];
  const text=(t,X_,Y_,o={})=>{const s=o.size||16;x.font=`600 ${s}px "Barlow Condensed","Arial Narrow",sans-serif`;const tw=x.measureText(t).width,b=[X_-tw/2-3,Y_-s*.7,X_+tw/2+3,Y_+s*.55];const hit=()=>used.some(u=>b[0]<u[2]&&b[2]>u[0]&&b[1]<u[3]&&b[3]>u[1]);if(!o.force&&hit()){let k=0;for(const dy of[-1.2,1.2,-2.3,2.3]){b[1]+=(dy-k)*s;b[3]+=(dy-k)*s;k=dy;if(!hit())break}if(hit())return;Y_+=k*s}else if(o.force&&hit()){let k=0;for(const dy of[-3.6,1.2,2.4,3.6]){b[1]+=(dy-k)*s;b[3]+=(dy-k)*s;k=dy;if(!hit())break}Y_+=k*s}used.push(b);x.textAlign='center';x.textBaseline='middle';x.lineJoin='round';x.lineWidth=5;x.strokeStyle='#17111a';x.strokeText(t,X_,Y_);x.fillStyle=o.color||'#f6ecdc';x.fillText(t,X_,Y_)};
  const u=d.ui||1;if(d.player){const q=scr(d.player.x,d.player.z);used.push([q[0]-13*u,q[1]-15*u,q[0]+13*u,q[1]+15*u])} // names keep clear of the arrow
  for(const g of[...(d.goals||[])].sort((a,b)=>(a.main?1:0)-(b.main?1:0))){let[X_,Y_]=scr(g.x,g.z);const on=round((g.y||0)/H)==f,e=16*u;let edge=false;if(d.clamp){const m=d.clamp,a=X_-w/2,b=Y_-h/2,l=d.round?hypot(a,b)/(w/2-m):max(abs(a)/(w/2-m),abs(b)/(h/2-m));if(l>1){X_=w/2+a/l;Y_=h/2+b/l;edge=true}}else if(X_<-e||Y_<-e||X_>w+e||Y_>h+e)continue;
    const s=(g.main?11:7.5)*u;x.globalAlpha=on||edge?1:.75;x.beginPath();x.moveTo(X_,Y_-s*1.25);x.lineTo(X_+s,Y_);x.lineTo(X_,Y_+s*1.25);x.lineTo(X_-s,Y_);x.closePath();x.fillStyle=g.main?'#e8633f':'#d9a441';x.strokeStyle=g.main?'#fff3e2':'#17111a';x.lineWidth=2.5*u;x.fill();x.stroke();x.globalAlpha=1;used.push([X_-s,Y_-s*1.3,X_+s,Y_+s*1.3]);if(!d.small)text(g.label+(on?'':`, ${floorName(round((g.y||0)/H))}`),X_,Y_+s*1.3+11*u,{size:16*u,color:g.main?'#ffd9c4':'#ffe2b0',force:g.main})}
  if(d.labels)for(const l of d.labels){const[X_,Y_]=scr(l.x,l.z);if(X_<0||Y_<0||X_>w||Y_>h)continue;text(l.text,X_,Y_,{size:(l.big?18:16)*u,color:l.color})}
  if(d.pin){const[X_,Y_]=scr(d.pin.x,d.pin.z);x.strokeStyle='#fff3e2';x.lineWidth=2.5*u;x.beginPath();x.arc(X_,Y_,9*u,0,7);x.moveTo(X_-15*u,Y_);x.lineTo(X_+15*u,Y_);x.moveTo(X_,Y_-15*u);x.lineTo(X_,Y_+15*u);x.stroke()}
  if(d.player){const p=d.player,[X_,Y_]=scr(p.x,p.z),on=round(p.y/H)==f,s=(d.small?11:13)*u;x.save();x.translate(X_,Y_);x.rotate(rot+PI-p.yaw);x.beginPath();x.moveTo(0,-s*1.35);x.lineTo(s*.9,s);x.lineTo(0,s*.45);x.lineTo(-s*.9,s);x.closePath();x.fillStyle=on?'#fff6e6':'#fff6e600';x.strokeStyle=on?'#10322e':'#fff6e6';x.lineWidth=3*u;x.lineJoin='round';x.stroke();x.fill();x.restore()}
  return{scr,inv:(X_,Y_)=>{const a=X_-w/2,b=Y_-h/2;return[((a*cos(rot)+b*sin(rot))/k+cx)*C,((-a*sin(rot)+b*cos(rot))/k+cz)*C]}}}
