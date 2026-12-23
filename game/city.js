// Walled-city generator. Everything is laid out on a grid of cells; facades, rooms and clutter are real geometry
// textured from the painted sheets, with light baked into the vertices.
import * as T from 'three';
import {dress} from './greebles.js';
import {dressMaterials} from './walls.js';
const {sin,cos,PI,abs,min,max,hypot,floor}=Math,round_=Math.round;
export const C=2.8, H=2.8, N=32, BID=100000;
export const HOUSES=['Lucky Court','Fook On House','Jade Mansion'];
const HOUSE_ZH=['福樂樓','福安樓','翠玉大廈'];
const DIR=[[1,0],[-1,0],[0,1],[0,-1]];
export const SIGNS={h:[['茶室','Tea house'],['牙醫','Dentist'],['粉麵','Noodles'],['藥房','Pharmacy'],['理髮','Barber'],['雜貨','Grocer'],['魚蛋','Fish balls'],['跌打','Bonesetter'],['當舖','Pawnshop'],['旅館','Guesthouse'],['五金','Hardware'],['裁縫','Tailor'],['燒臘','Roast meats'],['鐘錶','Clocks'],['麻雀','Mahjong'],['電器','Electrics']],
  v:['龍城茶室','平安旅館','牙科診所','金魚粉麵','永發五金','百草藥房','夜光麻雀','九記燒臘','紅星理髮','長樂當舖']};
const NEON=['#ff5a3c','#38e0cf','#ffb13b','#ff4f9a','#7cd7ff','#c8f25a'];
const hex=h=>{const n=parseInt(h.slice(1),16);return[(n>>16)/255,(n>>8&255)/255,(n&255)/255]};
export const rng=s=>{s=(s*2654435761>>>0)%2147483646+1;const f=()=>(s=s*48271%2147483647)/2147483647;f.r=(a,b)=>a+(b-a)*f();f.i=(a,b)=>floor(f.r(a,b+1));f.p=a=>a[floor(f()*a.length)];f.c=p=>f()<p;return f};

export async function signTexture(){
  const c=document.createElement('canvas');c.width=c.height=1024;const x=c.getContext('2d');
  const all=[...new Set((SIGNS.h.map(s=>s[0]).join('')+SIGNS.v.join('')+HOUSE_ZH.join('')))].join('');
  try{await Promise.race([document.fonts.load('900 64px "Noto Sans TC"',all),new Promise(r=>setTimeout(r,2500))])}catch{}
  const F=s=>`900 ${s}px "Noto Sans TC","PingFang TC","Microsoft JhengHei","Noto Sans CJK TC",sans-serif`;
  x.textAlign='center';x.textBaseline='middle';
  const board=(X,Y,w,h,i,draw)=>{const col=NEON[i%6],box=i%3==1;x.save();x.beginPath();x.rect(X,Y,w,h);x.clip();
    x.fillStyle=box?col:'#17131c';x.fillRect(X,Y,w,h);if(box){const g=x.createRadialGradient(X+w/2,Y+h/2,5,X+w/2,Y+h/2,max(w,h)*.6);g.addColorStop(0,'#fff8');g.addColorStop(1,'#0004');x.fillStyle=g;x.fillRect(X,Y,w,h)}
    x.lineWidth=5;x.strokeStyle=box?'#3a1f22':col;x.shadowColor=col;x.shadowBlur=box?0:14;x.strokeRect(X+8,Y+8,w-16,h-16);
    x.fillStyle=box?'#2a1418':'#fff3e6';x.strokeStyle=col;x.lineWidth=box?0:7;draw((t,a,b,s)=>{x.font=F(s);if(!box)x.strokeText(t,a,b);x.fillText(t,a,b)});
    x.shadowBlur=0;for(let k=0;k<60;k++){x.fillStyle=`rgba(40,22,18,${Math.random()*.25})`;x.fillRect(X+Math.random()*w,Y+Math.random()*h,1+Math.random()*3,3+Math.random()*22)}x.restore()};
  SIGNS.h.forEach((s,i)=>board(i%4*256,floor(i/4)*100,256,100,i,d=>[...s[0]].forEach((ch,k,a)=>d(ch,i%4*256+128+(k-(a.length-1)/2)*84,floor(i/4)*100+52,66))));
  SIGNS.v.forEach((s,i)=>board(i*100,512,100,400,i,d=>[...s].forEach((ch,k)=>d(ch,i*100+50,512+58+k*95,66))));
  // floor numbers and house names
  for(let i=0;i<10;i++){const X=i*100;x.fillStyle='#d9cfb4';x.fillRect(X,404,100,104);x.fillStyle='#2f6b5e';x.fillRect(X+5,409,90,94);x.fillStyle='#f3ead2';x.font='700 62px "Barlow Condensed",sans-serif';x.fillText(i==0?'G/F':i+'/F',X+50,460)}
  HOUSES.forEach((n,i)=>{const X=i*341;x.fillStyle='#234b45';x.fillRect(X,916,340,106);x.strokeStyle='#d8b45a';x.lineWidth=5;x.strokeRect(X+7,923,326,92);x.fillStyle='#f0d9a0';x.font=F(44);x.fillText(HOUSE_ZH[i],X+170,952);x.font='700 34px "Barlow Condensed",sans-serif';x.fillText(n,X+170,995)});
  const t=new T.CanvasTexture(c);t.flipY=false;t.colorSpace=T.NoColorSpace;return t}

// what the hour does to outdoor light, for whoever asks ambient(); hours.js keeps it up to date
export const DAY={sky:[1,1,1]};
// gen: which generation walks here. The streets and houses stay; paint, signs, stock and pipes move on
export function generate(seed,mats,gen=1){dressMaterials(mats);for(let k=0;k<40;k++){const c=attempt(seed,k,mats,gen);if(c)return c}throw Error('no city for seed '+seed)}
function attempt(seed,tryNo,mats,gen=1){
  const age=max(0,gen-1),GR=rng(seed*3+age*1777+11),ageing=(i,n)=>age?(i+1+(age*5+i*3)%(n-1))%n:i,wins=[];
  let R=rng(seed+tryNo*7919);const solid=new Uint8Array(N*N).fill(1),cover=new Uint8Array(N*N),blk=new Int16Array(N*N).fill(-1),room=new Int16Array(N*N).fill(-1);
  const I=(x,z)=>z*N+x,inb=(x,z)=>x>=0&&z>=0&&x<N&&z<N;
  /* ---- plan: split the plot with alleys until the blocks are small */
  const blocks=[];
  (function split(x0,z0,x1,z1,d){const w=x1-x0,h=z1-z0,a=d==0?2:1;
    if((w>5||h>5)&&(w>=h?w:h)>=5+a&&!(d>2&&w<8&&h<8&&R.c(.12))){const v=w==h?R.c(.5):w>h;
      if(v){const c=R.i(x0+2,x1-2-a);for(let k=0;k<a;k++)for(let z=z0;z<z1;z++)solid[I(c+k,z)]=0;split(x0,z0,c,z1,d+1);split(c+a,z0,x1,z1,d+1)}
      else{const c=R.i(z0+2,z1-2-a);for(let k=0;k<a;k++)for(let x=x0;x<x1;x++)solid[I(x,c+k)]=0;split(x0,z0,x1,c,d+1);split(x0,c+a,x1,z1,d+1)}
    }else blocks.push([x0,z0,x1,z1])})(2,2,N-2,N-2,0);
  // a small square where the walk starts, plus gaps cut through a few blocks
  const m=N>>1,sq=[m-2,m-2,m+2,m+1];for(let z=sq[1];z<sq[3];z++)for(let x=sq[0];x<sq[2];x++)solid[I(x,z)]=0;
  for(const b of blocks)if(b[2]-b[0]>3&&R.c(.35)){const x=R.i(b[0]+1,b[2]-2);for(let z=b[1];z<b[3];z++)solid[I(x,z)]=0}
  // keep only alleys you can reach
  const seen=new Uint8Array(N*N),q=[[m,m-1]];seen[I(m,m-1)]=1;while(q.length){const[x,z]=q.pop();for(const[a,b]of DIR){const i=I(x+a,z+b);if(inb(x+a,z+b)&&!solid[i]&&!seen[i]){seen[i]=1;q.push([x+a,z+b])}}}
  for(let i=0;i<N*N;i++)if(!seen[i])solid[i]=1;
  const PAL=[[1,.97,.9],[.86,.94,.9],[1,.86,.76],[.94,.9,.78],[.8,.86,.92],[.98,.92,.84],[.84,.9,.82]],info=[];
  const SR=rng(seed+777),SKIN=()=>1+SR.p([0,0,1,1,2,3,3,4,4,5,6,7])+8*SR.p([0,0,1,1,2]);blocks.forEach((b,i)=>{info.push({skin:SKIN(),h:R.c(.3)?5:R.i(7,10),t:R.p(PAL),sk:R.c(.5)});if(age){const q=info[i],a=GR(),b=GR.p(PAL),k=GR.i(1,8),m=GR.p([0,0,1,1,2]);if(a<.7)q.t=b.map(v=>min(1.12,v*1.08));if(a<.55)q.skin=k+8*m}for(let z=b[1];z<b[3];z++)for(let x=b[0];x<b[2];x++)blk[I(x,z)]=i});info.push({skin:5+8,h:11,t:PAL[0],sk:false});
  const B=(x,z)=>info[inb(x,z)&&blk[I(x,z)]>=0?blk[I(x,z)]:info.length-1];
  const inSq=(x,z)=>x>=sq[0]-1&&x<=sq[2]&&z>=sq[1]-1&&z<=sq[3];
  // upper floors that bridge the alley and turn it into a tunnel
  for(let z=2;z<N-2;z++)for(let x=2;x<N-2;x++){const i=I(x,z);if(solid[i]||inSq(x,z))continue;const ns=solid[I(x,z-1)]&&solid[I(x,z+1)],ew=solid[I(x-1,z)]&&solid[I(x+1,z)];
    if((ns||ew)&&((x*7+z*13+seed)%9<2||(cover[i-1]&&R.c(.4))||(cover[i-N]&&R.c(.4))))cover[i]=1}
  /* ---- climbable houses: a lobby on the alley, a stairwell behind it, and a corridor with flats on every floor */
  const iv=new Map(),K=(f,k)=>f*1024+k,houses=[],taken=new Set(),stairOf=new Map(),rooms=[];
  const roomRec=o=>{const id=rooms.length,F=frame(o.cx,o.cz,o.d,o.level*H),[a,b]=DIR[o.d],D=o.depth*C-.12,p=F.at(1.4,0,0);
    rooms.push({id,F,D,door:[p[0],p[2]],nx:F.nx,nz:F.nz,sign:-1,house:-1,seed:seed*13+id*101+7+age*4001,...o,cells:Array.from({length:o.depth},(_,k)=>I(o.cx-a*k,o.cz-b*k))});for(const c of rooms[id].cells){iv.set(K(o.level,c),{t:'room',id,b:o.house??-1});if(o.level==0)room[c]=id}return rooms[id]};
  blocks.forEach((b,bi)=>{let best=null;const mine=(x,z)=>inb(x,z)&&solid[I(x,z)]&&blk[I(x,z)]==bi;
    for(let z=b[1];z<b[3];z++)for(let x=b[0];x<b[2];x++)for(let d=0;d<4;d++){const[a,c]=DIR[d];if(!mine(x,z)||!mine(x-a,z-c)||!inb(x+a,z+c)||solid[I(x+a,z+c)]||!seen[I(x+a,z+c)])continue;
      const cor=[[x,z]],px=c,pz=a;for(const s of[1,-1])for(let k=1;k<=3;k++){if(!mine(x+px*s*k,z+pz*s*k))break;cor.push([x+px*s*k,z+pz*s*k])}
      let sc=cover[I(x+a,z+c)]?-1:0;const fl=[];cor.forEach(([p,q],i)=>{if(!i)return;let n=0;while(n<2&&mine(p-a*(n+1),q-c*(n+1)))n++;if(n){fl.push([p-a,q-c,n]);sc+=n*2+1}});if(!fl.length)continue;sc+=R()*1.5;if(!best||sc>best.sc)best={sc,x,z,d,cor,fl}}
    if(!best)return;const h=R.i(5,6),hs={i:houses.length,bi,h,...best,name:null};info[bi].h=h;houses.push(hs);const[a,c]=DIR[hs.d];hs.stair=I(hs.x-a,hs.z-c);hs.lobby=I(hs.x,hs.z);stairOf.set(hs.stair,hs);taken.add(hs.lobby).add(hs.stair);
    hs.SF=frame(hs.x-a,hs.z-c,hs.d);
    for(let f=0;f<h;f++){iv.set(K(f,hs.stair),{t:'stair',b:hs.i});if(f)for(const[p,q]of hs.cor)iv.set(K(f,I(p,q)),{t:'cor',b:hs.i});else iv.set(K(0,hs.lobby),{t:'cor',b:hs.i})}});
  // the bridging floors never rise above their lower neighbour, so their tops join the roofs
  const covH=new Uint8Array(N*N);for(let z=1;z<N-1;z++)for(let x=1;x<N-1;x++){const i=I(x,z);if(cover[i]){const ns=solid[i-N]&&solid[i+N];covH[i]=min(B(x-(ns?0:1),z-(ns?1:0)).h,B(x+(ns?0:1),z+(ns?1:0)).h,6)}}
  const topH=i=>solid[i]?(blk[i]>=0?info[blk[i]].h:11):covH[i];
  const isS=(x,z,f)=>!inb(x,z)||(f<0?true:solid[I(x,z)]?f<B(x,z).h:cover[I(x,z)]?f>=1&&f<covH[I(x,z)]:false);
  /* ---- plank bridges between roofs of nearly equal height */
  const bridge=new Map(),pairs=new Map();
  for(const[z,x]of[...Array(N*N).keys()].map(i=>[floor(i/N),i%N]).sort((p,q)=>((p[0]*37+p[1]*11+seed)%101)-((q[0]*37+q[1]*11+seed)%101))){if(x<3||z<3||x>N-5||z>N-5||solid[I(x,z)]||cover[I(x,z)])continue;
    for(const ax of[0,1])for(const L of[1,2]){const dx=ax?0:1,dz=ax?1:0,p=I(x-dx,z-dz),e=I(x+dx*L,z+dz*L),m2=I(x+dx*(L-1),z+dz*(L-1));if(!solid[p]||!solid[e]||solid[m2]||cover[m2]||inSq(x,z)||inSq(x+dx*(L-1),z+dz*(L-1)))continue;const h0=topH(p),h1=topH(e);if(h0>6||h1>6||abs(h0-h1)>1||stairOf.has(p)||stairOf.has(e)||bridge.has(I(x,z))||bridge.has(m2))continue;
      const k=min(blk[p],blk[e])+','+max(blk[p],blk[e])+(blk[p]==blk[e]?p:'');if((pairs.get(k)||0)>=1)continue;pairs.set(k,1);const br={x,z,ax,L,h0,h1};bridge.set(I(x,z),br);bridge.set(m2,br);break}}
  // which roofs connect
  const comp=new Int16Array(N*N).fill(-1),onRoof=i=>(solid[i]||cover[i])&&topH(i)<=6&&!stairOf.has(i);let nc=0;
  for(let s=0;s<N*N;s++){if(comp[s]>=0||!onRoof(s))continue;const st=[s];comp[s]=nc;while(st.length){const i=st.pop(),x=i%N,z=floor(i/N);for(const[a,b]of DIR){if(!inb(x+a,z+b))continue;let j=I(x+a,z+b);const br=bridge.get(j);if(br&&(br.ax?b:a)){const n=br.L;j=I(x+a*(n+1),z+b*(n+1))}else if(!onRoof(j)||topH(j)!=topH(i))continue;if(comp[j]<0&&onRoof(j)){comp[j]=nc;st.push(j)}}}nc++}
  const good=houses.filter(h=>h.fl.length),byC=new Map();for(const h of good){const c=comp[h.lobby];(byC.get(c)||byC.set(c,[]).get(c)).push(h)}
  const sqx=(sq[0]+sq[2])/2,sqz=(sq[1]+sq[3])/2,dq=h=>hypot(h.x-sqx,h.z-sqz);
  const trio=[...byC.values()].filter(l=>l.length>=3).map(l=>l.sort((p,q)=>dq(p)-dq(q)-(p.fl.some(f=>f[2]>1)?3:0)+(q.fl.some(f=>f[2]>1)?3:0))).sort((p,q)=>dq(p[0])-dq(q[0]))[0];if(!trio)return null;
  const ABC=trio.slice(0,3);ABC.forEach((h,i)=>{h.name=HOUSES[i];h.sign=i});
  // flats
  for(const h of houses)for(let f=1;f<h.h;f++)h.fl.forEach(([x,z,n],k)=>{const r=roomRec({cx:x,cz:z,d:h.d,depth:n,level:f,kind:R.c(.85)?'flat':'workshop',house:h.i});(h.rooms=h.rooms||{})[f+','+k]=r.id});

  /* ---- geometry batches, one per chunk and material */
  const CH=8,lights=[];let batch=new Map(),batch0=batch,rm=-1,tint=[1,1,1],glow=0,skin=0,col=[];
  const bat=(mt,x,z)=>{const k=mt+','+floor(x/C/CH)+','+floor(z/C/CH);let b=batch.get(k);if(!b)batch.set(k,b={mt,p:[],n:[],u:[],t:[],g:[],r:[],s:[],ix:[]});return b};
  const quad=(mt,a,b,c,d,uv,sub=1,sv=sub)=>{ // a bottom-left, b bottom-right, c top-right, d top-left
    const g=bat(mt,(a[0]+c[0])/2,(a[2]+c[2])/2),e=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],f=[d[0]-a[0],d[1]-a[1],d[2]-a[2]];
    let n=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]],l=hypot(...n)||1;n=n.map(v=>v/l);const s=g.p.length/3;
    for(let j=0;j<=sv;j++)for(let i=0;i<=sub;i++){const u=i/sub,v=j/sv;for(let k=0;k<3;k++)g.p.push((a[k]*(1-u)+b[k]*u)*(1-v)+(d[k]*(1-u)+c[k]*u)*v);g.n.push(...n);g.u.push(uv[0]+(uv[2]-uv[0])*u,uv[3]+(uv[1]-uv[3])*v);g.t.push(...tint);g.g.push(glow);g.r.push(rm);g.s.push(skin)}
    for(let j=0;j<sv;j++)for(let i=0;i<sub;i++){const o=s+j*(sub+1)+i;g.ix.push(o,o+1,o+sub+1,o+1,o+sub+2,o+sub+1)}};
  const A=(x0,y0,x1,y1)=>[(x0+.6)/2048,(y0+.6)/2048,(x1-.6)/2048,(y1-.6)/2048], tile=(t,b)=>A(t%4*256+b[0],(t>>2)*256+b[1],t%4*256+b[2],(t>>2)*256+b[3]);
  const LIT={0:0,1:1,2:2,3:3,4:4,5:5,12:6,13:7},lit=(t,b)=>{const k=LIT[t],x=1152+k%4*224,y=1024+(k>>2)*224,s=.875;return A(x+b[0]*s,y+b[1]*s,x+b[2]*s,y+b[3]*s)};
  const Pr=(x0,y0,x1,y1)=>A(x0,1024+y0,x1,1024+y1), Tr=(y0,y1,len,o=0)=>[o,y0/1024,o+len,y1/1024];
  const TR={pipe:[29,99],cable:[146,242],ledge:[260,380],rail:[394,510],tin:[522,626],mosaic:[644,766],wood:[790,876],gutter:[936,1004]}, tr=(k,len,o=0)=>Tr(...TR[k],len,o);
  const IN={floor:[1026,2,1534,508],paper:[1540,2,2046,508],green:[1026,516,1534,1022],ceil:[1540,518,2046,1022]};
  // local frame on a wall: u to the right as you face it, v up, n outward
  function frame(cx,cz,d,y=0){const[nx,nz]=DIR[d],ux=nz,uz=-nx,ox=(cx+.5)*C+nx*C/2-ux*C/2,oz=(cz+.5)*C+nz*C/2-uz*C/2;return{at:(u,v,n)=>[ox+ux*u+nx*n,y+v,oz+uz*u+nz*n],nx,nz,ux,uz,ox,oz,y,d}}
  const pan=(F,mt,u0,v0,u1,v1,n,uv,s,t)=>quad(mt,F.at(u0,v0,n),F.at(u1,v0,n),F.at(u1,v1,n),F.at(u0,v1,n),uv,s,t);
  const wuv=(F,u0,v0,u1,v1)=>{const o=(F.ox*F.ux+F.oz*F.uz);return[(o+u0)/4.4+tint[2]*7,-v1/4.4,(o+u1)/4.4+tint[2]*7,-v0/4.4]};
  const wall=(F,u0,v0,u1,v1,n=0,s=1,t=1)=>pan(F,0,u0,v0,u1,v1,n,wuv(F,u0,v0,u1,v1),s,t);
  // box: front face plus sides, top and bottom
  const box=(F,mt,u0,v0,n0,u1,v1,n1,uv,us=uv,ut=us)=>{const a=F.at;pan(F,mt,u0,v0,u1,v1,n1,uv);
    quad(mt,a(u0,v0,n0),a(u0,v0,n1),a(u0,v1,n1),a(u0,v1,n0),us);quad(mt,a(u1,v0,n1),a(u1,v0,n0),a(u1,v1,n0),a(u1,v1,n1),us);
    quad(mt,a(u0,v1,n1),a(u1,v1,n1),a(u1,v1,n0),a(u0,v1,n0),ut);quad(mt,a(u0,v0,n0),a(u1,v0,n0),a(u1,v0,n1),a(u0,v0,n1),ut)};
  const wb=(F,u0,v0,n0,u1,v1,n1)=>box(F,0,u0,v0,n0,u1,v1,n1,wuv(F,u0,v0,u1,v1),wuv(F,0,v0,n1-n0,v1),wuv(F,u0,0,u1,n1-n0));
  const tube=(p,q,r,k,len,n=6)=>{const vy=abs(q[1]-p[1]);if(vy>H*1.2){const m=Math.ceil(vy/H),at=t=>[0,1,2].map(i=>p[i]+(q[i]-p[i])*t);for(let i=0;i<m;i++)tube(at(i/m),at((i+1)/m),r,k,(len??vy/2.2)/m,n);return}const d=[q[0]-p[0],q[1]-p[1],q[2]-p[2]],l=hypot(...d);const up=abs(d[1])>l*.7?[1,0,0]:[0,1,0];let a=[d[1]*up[2]-d[2]*up[1],d[2]*up[0]-d[0]*up[2],d[0]*up[1]-d[1]*up[0]],al=hypot(...a);a=a.map(v=>v/al);const b=[(d[1]*a[2]-d[2]*a[1])/l,(d[2]*a[0]-d[0]*a[2])/l,(d[0]*a[1]-d[1]*a[0])/l],y=TR[k];
    for(let i=0;i<n;i++){const s=i/n*2*PI,t=(i+1)/n*2*PI,o=w=>[0,1,2].map(j=>(a[j]*cos(w)+b[j]*sin(w))*r),e=o(s),f=o(t),v0=y[0]+(y[1]-y[0])*abs(1-i/n*2),v1=y[0]+(y[1]-y[0])*abs(1-(i+1)/n*2);
      const P=(c,o)=>[c[0]+o[0],c[1]+o[1],c[2]+o[2]];quad(2,P(p,e),P(q,e),P(q,f),P(p,f),[0,v1/1024,len??l/2.2,v0/1024])}};
  const withT=(t,f)=>{const o=tint;tint=t.map((v,i)=>v*o[i]);f();tint=o},pure=(t,f)=>{const o=tint;tint=t;f();tint=o},lum=(g,f)=>{const o=glow;glow=g;f();glow=o};
  const light=(p,c,r,k=1)=>lights.push({p,c:c.map(v=>v*k),r,room:rm});
  // place a ready-made part: u right, v up, n out of the wall, in the frame F
  const stamp=(F,g,{u=0,v=0,n=0,rot=0,s=1,t=null,glow:gl=0}={})=>{if(!g)return;const o=F.at(0,0,0),e=[F.at(1,0,0),F.at(0,1,0),F.at(0,0,1)].map(q=>q.map((w,i)=>w-o[i])),c=cos(rot)*s,k=sin(rot)*s,m=F.at(u,v,n);
    for(const q of g.parts){const b=bat(q.mt,m[0],m[2]),i0=b.p.length/3,N_=q.p.length/3;for(let i=0;i<N_;i++){const a=q.p[i*3],y=q.p[i*3+1],z=q.p[i*3+2]*s,A_=u+a*c-y*k,B_=v+a*k+y*c,P=F.at(A_,B_,n+z),nx=q.n[i*3],ny=q.n[i*3+1],nz=q.n[i*3+2],X_=(nx*c-ny*k)/s,Y_=(nx*k+ny*c)/s;b.p.push(...P);for(let j=0;j<3;j++)b.n.push(e[0][j]*X_+e[1][j]*Y_+e[2][j]*nz);b.u.push(q.u[i*2],q.u[i*2+1]);const T_=q.t||[1,1,1];b.t.push(...(t?T_.map((w,j)=>w*t[j]):T_));b.g.push(max(gl,q.glow||0));b.r.push(rm);b.s.push(0)}for(const i of q.ix)b.ix.push(i0+i)}};
  const deco=(fn,F,o)=>{if(!dress||!dress[fn])return;const f=rng(floor(abs(F.ox??0)*131+abs(F.oz??0)*717+(o.level||0)*53+(F.d||0)*7+seed*3)+fn.length+(o.named?0:age*911)),s0=tint;tint=[1,1,1];dress[fn]({F,R:f,C,H,seed,...o,stamp:(g,q)=>stamp(o.F||F,g,q),stampOn:(X_,g,q)=>stamp(X_,g,q),light:(u,v,n,c,r,k)=>light((o.F||F).at(u,v,n),c,r,k),solid:(u0,n0,u1,n1,h=1)=>{const X_=o.F||F,a=X_.at(u0,0,n0),b=X_.at(u1,0,n1);addC(a[0],a[2],b[0],b[2],a[1],a[1]+h)}});tint=s0};
  const inner=(F,o=.02)=>({...F,at:(u,v,n)=>F.at(C-u,v,-o-n)});
  const GD=k=>[(k%8*128+2)/1024,((k>>3)*128+2)/512,(k%8*128+126)/1024,((k>>3)*128+126)/512],CL=()=>GD(R.i(0,15));
  const bulb=(p,c)=>{const F={at:(u,v,n)=>[p[0]+u,p[1]+v,p[2]+n]};pure(c.map(v=>.6+v*.5),()=>lum(1.6,()=>box(F,0,-.05,-.07,-.05,.05,.07,.05,[.4,.4,.42,.42])))};

  /* ---- colliders */
  const cols=new Map();let own=null;const addC=(x0,z0,x1,z1,y0=0,y1=2.6)=>{if(x0>x1)[x0,x1]=[x1,x0];if(z0>z1)[z0,z1]=[z1,z0];for(let i=floor(x0/C);i<=floor(x1/C);i++)for(let j=floor(z0/C);j<=floor(z1/C);j++){const k=j*N+i;(cols.get(k)||cols.set(k,[]).get(k)).push([x0,z0,x1,z1,y0,y1,own])}};
  const colF=(F,u0,n0,u1,n1)=>{const a=F.at(u0,0,n0),b=F.at(u1,0,n1);addC(a[0],a[2],b[0],b[2],F.y||0,(F.y||0)+2.6)};

  /* ---- facade parts */
  const hole=(F,y,u0,v0,u1,v1,dp)=>{wall(F,0,y,u0,y+H,0,1,2);wall(F,u1,y,C,y+H,0,1,2);wall(F,u0,y,u1,y+v0);wall(F,u0,y+v1,u1,y+H);const a=F.at,r=wuv(F,0,0,dp,v1-v0);withT([.7,.7,.7],()=>{
    quad(0,a(u0,y+v0,0),a(u0,y+v0,-dp),a(u0,y+v1,-dp),a(u0,y+v1,0),r);quad(0,a(u1,y+v0,-dp),a(u1,y+v0,0),a(u1,y+v1,0),a(u1,y+v1,-dp),r);quad(0,a(u0,y+v0,0),a(u1,y+v0,0),a(u1,y+v0,-dp),a(u0,y+v0,-dp),r);quad(0,a(u0,y+v1,-dp),a(u1,y+v1,-dp),a(u1,y+v1,0),a(u0,y+v1,0),r)})};
  const W=[[0,[80,45,176,208],1.0,1.62],[2,[80,58,176,212],1.05,1.6],[3,[66,48,188,200],1.3,1.5]];
  const win=(F,y,k,on,u=C/2)=>{const lv_=round_(y/H);if(lv_>0&&lv_<4)wins.push({F,y,k,u,lv:lv_});const[t,b,w,h]=W[k],u0=u-w/2,u1=u+w/2,v0=.72;hole(F,y,u0,v0,u1,v0+h,.16);
    lum(on?.95:0,()=>pan(F,1,u0,y+v0,u1,y+v0+h,-.16,on?lit(t,b):tile(t,b)));
    if(k==0){const s=tile(0,[24,45,76,207]),s2=tile(0,[180,45,232,207]);if(R.c(.75)){box(F,1,u0-.52,y+v0,0,u0-.02,y+v0+h,.05,s);box(F,1,u1+.02,y+v0,0,u1+.52,y+v0+h,.05,s2)}box(F,1,u0-.15,y+v0-.13,0,u1+.15,y+v0,.16,tile(0,[62,208,194,224]))}
    if(k==1){box(F,1,u0-.2,y+v0+h,0,u1+.2,y+v0+h+.2,.16,tile(2,[48,20,208,50]));box(F,1,u0-.2,y+v0-.14,0,u1+.2,y+v0,.15,tile(2,[54,216,208,236]))}};
  const ac=(F,y,u,n=0)=>{box(F,1,u,y,n+.05,u+.78,y+.56,n+.36,Pr(72,50,248,182),Pr(400,52,472,180))};
  const cage=(F,y,on)=>{const dp=R.r(.55,.75),u0=.32,u1=C-.32,v0=.5,v1=2.25,a=F.at;win(F,y,1,on);
    box(F,2,u0,y+v0-.13,0,u1,y+v0,dp,tr('ledge',1.1),tr('ledge',.3));const hh=(v1-v0)/2;
    for(let k=0;k<2;k++){const y0=y+v0+k*hh,y1=y0+hh;pan(F,2,u0,y0,u1,y1,dp,tr('rail',.5));quad(2,a(u0,y0,0),a(u0,y0,dp),a(u0,y1,dp),a(u0,y1,0),tr('rail',.168));quad(2,a(u1,y0,dp),a(u1,y0,0),a(u1,y1,0),a(u1,y1,dp),tr('rail',.168))}
    quad(2,a(u0-.12,y+v1-.04,dp+.15),a(u1+.12,y+v1-.04,dp+.15),a(u1+.12,y+v1+.22,0),a(u0-.12,y+v1+.22,0),tr('tin',1.1));
    if(R.c(.4))ac(F,y+v0,u0+.1,dp-.42);if(R.c(.5))pure(R.p([[1,1,1],[.9,.9,.9]]),()=>pan(F,7,u1-.8,y+v0+.75,u1-.15,y+v1-.15,dp-.12,CL(),2,3))};
  const bump=(F,y,on)=>{const dp=R.r(.55,.85),u0=.2,u1=C-.2,a=F.at;wall(F,0,y,C,y+H);withT(R.p([[.8,.95,.95],[1,.85,.75],[.9,.9,.8]]),()=>{
    if(R.c(.5)){const h=(H-.55)/2;for(let k=0;k<2;k++){pan(F,2,u0,y+.25+k*h,u1,y+.25+k*h+h,dp,tr('tin',1));quad(2,a(u0,y+.25+k*h,0),a(u0,y+.25+k*h,dp),a(u0,y+.25+k*h+h,dp),a(u0,y+.25+k*h+h,0),tr('tin',.3));quad(2,a(u1,y+.25+k*h,dp),a(u1,y+.25+k*h,0),a(u1,y+.25+k*h+h,0),a(u1,y+.25+k*h+h,dp),tr('tin',.3))}}else wb(F,u0,y+.25,0,u1,y+H-.3,dp)});
    lum(on?.95:0,()=>box(F,1,.75,y+.85,dp,2.05,y+2.1,dp+.04,on?lit(3,[66,48,188,200]):tile(3,[66,48,188,200])));
    box(F,2,u0-.05,y+.12,0,u1+.05,y+.26,dp+.05,tr('wood',1),tr('wood',.3));quad(2,a(u0-.1,y+H-.34,dp+.18),a(u1+.1,y+H-.34,dp+.18),a(u1+.1,y+H-.1,0),a(u0-.1,y+H-.1,0),tr('tin',1.2))};
  const awning=(F,y,w=.95)=>{const a=F.at;withT(R.p([[1,1,1],[1.1,.8,.7],[.8,1,1]]),()=>quad(2,a(.1,y-.28,w),a(C-.1,y-.28,w),a(C-.1,y,0),a(.1,y,0),tr('tin',1.3,R())));for(const u of[.2,C-.2])tube(a(u,y-.5,0),a(u,y-.27,w-.06),.018,'gutter',.3,4)};
  const hsign=(F,y,i,u0=.3,u1=C-.3)=>{const X=i%4*256,Y=(i>>2)*100,uv=[(X+2)/1024,(Y+2)/1024,(X+254)/1024,(Y+98)/1024],h=(u1-u0)*.39;pure([1,1,1],()=>lum(1.25,()=>pan(F,4,u0,y,u1,y+h,.2,uv)));box(F,2,u0,y,0,u1,y+h,.19,tr('wood',1),tr('wood',.1));light(F.at(C/2,y+.1,.95),hex(NEON[i%6]),5.2,.95)};
  const vsign=(F,y,i,u)=>{const uv=[(i*100+2)/1024,514/1024,(i*100+98)/1024,910/1024],n0=.28,n1=.98,h=2.7,a=F.at;pure([1,1,1],()=>lum(1.3,()=>{quad(4,a(u-.06,y,n0),a(u-.06,y,n1),a(u-.06,y+h,n1),a(u-.06,y+h,n0),uv);quad(4,a(u+.06,y,n1),a(u+.06,y,n0),a(u+.06,y+h,n0),a(u+.06,y+h,n1),uv)}));
    for(const v of[y+.25,y+h-.25])tube(a(u,v,0),a(u,v,n0),.03,'pipe',.3,4);quad(2,a(u-.06,y,n1),a(u+.06,y,n1),a(u+.06,y+h,n1),a(u-.06,y+h,n1),tr('wood',.05));light(a(u,y+h*.4,.7),hex(NEON[i%6]),6,1)};

  /* ---- props that stand on the ground: local box around x,z */
  const L=(x,z,r=0,y=0)=>{const c=cos(r),s=sin(r);return{y,at:(u,v,n)=>[x+c*u+s*n,y+v,z-s*u+c*n],ox:x,oz:z,ux:1,uz:0}};
  const stool=(x,z,r,y=0)=>{const F=L(x,z,r),a=F.at,uv=Pr(94,470,238,622),w=.15,b=.19;pure([1,1,1],()=>{box(F,1,-w,y+.40,-w,w,y+.44,w,Pr(120,462,212,474));for(let k=0;k<4;k++){const c=cos(k*PI/2),s=sin(k*PI/2),p=(u,v,n)=>a(c*u+s*n,v,-s*u+c*n);quad(1,p(-b,y,b),p(b,y,b),p(w,y+.42,w),p(-w,y+.42,w),uv)}})};
  const gas=(x,z)=>{const F=L(x,z,R()*6),a=F.at,uv=Pr(948,492,1044,626);pure([1,1,1],()=>{for(let i=0;i<8;i++){const s=i/8*2*PI,t=(i+1)/8*2*PI,e=(uv[2]-uv[0]),u0=uv[0]+e*abs(1-i/4),u1=uv[0]+e*abs(1-(i+1)/4);quad(1,a(.16*cos(s),0,.16*sin(s)),a(.16*cos(t),0,.16*sin(t)),a(.16*cos(t),.5,.16*sin(t)),a(.16*cos(s),.5,.16*sin(s)),[u0,uv[1],u1,uv[3]]);quad(1,a(.16*cos(s),.5,.16*sin(s)),a(.16*cos(t),.5,.16*sin(t)),a(.07*cos(t),.57,.07*sin(t)),a(.07*cos(s),.57,.07*sin(s)),Pr(980,500,1010,520))}for(let k=0;k<2;k++){const c=k?0:.09,s=k?.09:0;quad(1,a(-c,.55,-s),a(c,.55,s),a(c,.72,s),a(-c,.72,-s),Pr(968,450,1026,496))}});addC(x-.15,z-.15,x+.15,z+.15)};
  const cart=(x,z,r)=>{const F=L(x,z,r),a=F.at;pure([1,1,1],()=>{box(F,1,-.8,.32,-.35,.8,.9,.35,Pr(658,772,804,824),Pr(966,772,1028,824));box(F,1,.05,.9,-.25,.6,1.3,.2,Pr(742,726,790,766));box(F,1,-.65,.9,-.2,-.2,1.08,.2,Pr(670,748,712,766));
    for(const u of[-.72,.72])for(const n of[-.32,.32])tube(a(u,.9,n),a(u,2.0,n),.022,'pipe',.4,4);for(const s of[-1,1])quad(1,a(-.95*1,1.92,s*.6),a(.95,1.92,s*.6),a(.95,2.25,0),a(-.95,2.25,0),Pr(650,664,812,700));
    for(const n of[-.38,.38]){quad(1,a(-.66,0,n),a(-.12,0,n),a(-.12,.54,n),a(-.66,.54,n),Pr(669,795,719,845))}});const p=a(-.3,1.75,0);bulb(p,[1,.75,.4]);light(p,[1,.68,.34],6,1.25);const e=a(-.8,0,-.4),f=a(.8,0,.4);addC(e[0],e[2],f[0],f[2])};
  const crate=(x,z,s,r=0,y=0)=>{const F=L(x,z,r);withT(R.p([[1,1,1],[.7,.95,.95],[1,.8,.65]]),()=>box(F,2,-s,y,-s,s,y+s*1.3,s,tr('wood',.22,.2)));if(!y)addC(x-s,z-s,x+s,z+s)};
  const tank=(x,y,z)=>{const F=L(x,z),a=F.at,uv=Pr(948,56,1046,158);for(let i=0;i<8;i++){const s=i/8*2*PI,t=(i+1)/8*2*PI,e=uv[2]-uv[0];quad(1,a(.7*cos(s),y+.7,.7*sin(s)),a(.7*cos(t),y+.7,.7*sin(t)),a(.7*cos(t),y+2.1,.7*sin(t)),a(.7*cos(s),y+2.1,.7*sin(s)),[uv[0]+e*abs(1-i/4),uv[1],uv[0]+e*abs(1-(i+1)/4),uv[3]])}};

  /* ---- rooms: every one has a working doorway */
  const LEAF=[[6,[74,40,182,240]],[7,[72,38,186,240]],[8,[74,42,182,240]],[9,[74,46,182,234]]];
  const KIND=()=>R.p(['flat','flat','shop','shop','tea','clinic','workshop']),SGN={tea:[0,2,6,12],clinic:[1,3,7],workshop:[10,11,13,15],shop:[4,5,8,9,14]},dl=.85,dr=1.95,dh=2.14,hh=2.52,w0=.1,w1=C-.1;
  const doorway=(F,mt,uvf,n=0)=>{const p=(u0,v0,u1,v1)=>pan(F,mt,u0,v0,u1,v1,n,uvf(u0,v0,u1,v1),1,2);p(0,0,dl,hh);p(dr,0,C,hh);p(dl,dh,dr,hh)};
  const jambs=F=>withT(R.p([[1,1,1],[.7,.95,.95],[1,.75,.65]]),()=>{box(F,2,dl-.1,0,-.14,dl,dh,.06,[0,.8,.05,.85]);box(F,2,dr,0,-.14,dr+.1,dh,.06,[0,.8,.05,.85]);box(F,2,dl-.12,dh,-.14,dr+.12,dh+.13,.09,tr('wood',.5));quad(2,F.at(dl,.006,.05),F.at(dr,.006,.05),F.at(dr,.006,-.14),F.at(dl,.006,-.14),tr('wood',.45))});
  function outside(q,bi){const F=q.F,a=F.at,sg=q.sign,id=q.id;
    // outside
    tint=info[bi].t;wall(F,0,0,dl,H,0,1,2);wall(F,dr,0,C,H,0,1,2);wall(F,dl,dh,dr,H);
    jambs(F);
    if(info[bi].sk)for(const[u0,u1]of[[0,dl-.1],[dr+.1,C]])pan(F,2,u0,0,u1,.42,.012,tr('mosaic',(u1-u0)/3.4));
    if(sg>=0){hsign(F,2.36,sg);if(R.c(.5))awning(F,H+.45)}else{if(R.c(.4))awning(F,2.75,.7);const p=a(dr+.35,2.2,.16);bulb(p,[1,.7,.35]);light(a(dr+.35,2.2,.4),[1,.62,.3],4.2,.8)}
    light(a((dl+dr)/2,1.2,.7),[1,.75,.45],3,.5)}
  function inside(q){const{id,F,D,kind,depth}=q,a=F.at;R=rng(q.seed-(q.place?age*4001:0));
    rm=id;const green=kind=='clinic'||kind=='workshop'||R.c(.35),wu=green?IN.green:IN.paper;tint=[1,1,1];
    const wl=(p,q)=>quad(1,p,q,[q[0],p[1]+hh,q[2]],[p[0],p[1]+hh,p[2]],A(...wu),3,3);
    for(let k=0;k<depth;k++){const n0=-.12-k*(D-.12)/depth,n1=-.12-(k+1)*(D-.12)/depth;wl(a(w0,0,n0),a(w0,0,n1));wl(a(w1,0,n1),a(w1,0,n0));
      quad(1,a(w0,.005,n0),a(w1,.005,n0),a(w1,.005,n1),a(w0,.005,n1),A(...IN.floor),3,3);quad(1,a(w0,hh,n1),a(w1,hh,n1),a(w1,hh,n0),a(w0,hh,n0),A(...IN.ceil),3,3)}
    wl(a(w0,0,-D),a(w1,0,-D));{const p=(u0,v0,u1,v1)=>quad(1,a(u1,v0,-.13),a(u0,v0,-.13),a(u0,v1,-.13),a(u1,v1,-.13),A(wu[0]+u0/C*500,wu[3]-v1/hh*500,wu[0]+u1/C*500,wu[3]-v0/hh*500),1,2);p(w0,0,dl,hh);p(dr,0,w1,hh);p(dl,dh,dr,hh)}
    const lf=R.p(LEAF);{const u=dl+.03;box({...F,at:(u_,v,n)=>a(u-n,v,-.14-u_)},1,0,.02,0,1.05,dh-.02,.04,tile(lf[0],lf[1]))}
    const lp=a(C/2,hh-.35,-D*.55),lc=kind=='clinic'?[.75,.95,1]:R.p([[1,.72,.4],[1,.78,.5],[1,.6,.36]]);tube(a(C/2,hh,-D*.55),[lp[0],lp[1]+.05,lp[2]],.01,'cable',.1,3);bulb(lp,lc);light(lp,lc,6.5,1.35);light(a(C/2,1.4,-D*.25),lc,4,.4);
    // furniture; u across, n into the room is negative
    const col=(u0,n0,u1,n1)=>colF(F,u0,n0,u1,n1),wood=(u0,v0,n0,u1,v1,n1,t=[1,1,1])=>pure(t,()=>box(F,2,u0,v0,n0,u1,v1,n1,tr('wood',abs(u1-u0)/2+.05,R()),tr('wood',abs(n1-n0)/2+.05,R())));
    const goods=(u0,u1,v,n0,n1)=>{for(let u=u0+.03;u<u1-.12;){const w=R.r(.08,.2),h=R.r(.1,.26);pure([1,1,1],()=>box(F,7,u,v,n0,u+w,v+h,n1,GD(R.i(16,31))));u+=w+R.r(.01,.06)}};
    const shelf=(u0,u1,n)=>{for(const v of[.05,.62,1.18,1.72]){wood(u0,v,n,u1,v+.04,n+.32);if(v>.05||R.c(.6))goods(u0,u1,v+.04,n+.04,n+.26)}for(const u of[u0,u1-.04])wood(u,0,n,u+.04,2.05,n+.32);col(u0,n,u1,n+.32)};
    const poster=(u,v,i)=>{const X=(i%10)*100;pure([.9,.85,.8],()=>quad(4,a(w0+.012,v,-u),a(w0+.012,v,-u-.28),a(w0+.012,v+1.0,-u-.28),a(w0+.012,v+1.0,-u),[(X+2)/1024,514/1024,(X+98)/1024,910/1024]))};
    const table=(u0,n0,u1,n1,h=.74)=>{wood(u0,h-.05,n0,u1,h,n1);for(const u of[u0+.04,u1-.1])for(const n of[n0+.04,n1-.1])wood(u,0,n,u+.06,h-.05,n+.06);col(u0,n0,u1,n1)};
    const st=(u,n)=>{const p=a(u,0,n);stool(p[0],p[2],R()*3,p[1])};
    if(kind=='flat'){const n=-D+.02,b=R.p([[.75,.3,.28],[.3,.5,.55],[.8,.7,.45],[.45,.5,.6]]);wood(.14,.0,n,2.05,.34,n+.95);pure([1,1,1],()=>{const c=CL();box(F,7,.16,.34,n+.02,2.03,.5,n+.93,c,c,c)});pure([.95,.92,.85],()=>box(F,0,.2,.5,n+.15,.6,.62,n+.8,[.3,.3,.4,.35]));col(.12,n,2.07,n+.97);
      wood(2.12,0,n,2.66,1.9,n+.5,[.8,.7,.65]);col(2.12,n,2.66,n+.5);if(depth>1){table(1.95,-2.6,2.66,-1.6);st(1.65,-2.1);pure([.35,.33,.34],()=>box(F,0,2.1,.74,-2.5,2.55,1.12,-2.05,[.1,.1,.2,.2]));pure([.7,.9,1],()=>lum(1.2,()=>quad(0,a(2.09,.79,-2.1),a(2.09,.79,-2.45),a(2.09,1.07,-2.45),a(2.09,1.07,-2.1),[.4,.1,.5,.2])));light(a(1.8,1,-2.3),[.45,.7,1],2.4,.7);poster(1.4,.9,R.i(0,9))}}
    else if(kind=='tea'){const n=-D+.9;pure([1,1,1],()=>box(F,2,.12,0,n-.02,1.9,.95,n+.4,tr('mosaic',.6),tr('mosaic',.15),tr('wood',.6)));col(.1,n-.02,1.9,n+.4);shelf(.3,2.5,-D+.02);if(depth>1){table(1.9,-2.3,2.62,-1.55);st(1.62,-1.9);table(.2,-2.95,.9,-2.2);st(1.1,-2.6)}else st(2.3,-1.0);poster(1.3,1,R.i(0,9));q.keep=[1.3,n-.32]}
    else if(kind=='clinic'){wood(1.1,.42,-D+.6,1.75,.52,-D+1.9,[.5,.85,.85]);wood(1.2,0,-D+.9,1.6,.42,-D+1.5,[.7,.75,.8]);wood(1.1,.5,-D+.55,1.75,1.15,-D+.68,[.5,.85,.85]);col(1.05,-D+.5,1.8,-D+1.95);shelf(1.95,2.68,-D+.02);const p=a(1.95,1.8,-D+1.3);bulb(p,[.85,.95,1]);light(p,[.7,.9,1],2.5,.7);poster(1.2,1,2);if(depth>1)q.keep=[.6,-D+1.4]}
    else{pure([1,1,1],()=>box(F,1,.7,0,-D+1.05,2.68,.92,-D+1.45,tile(12,[14,150,240,216]),tr('wood',.2),tile(12,[38,36,212,62])));col(.7,-D+1.05,2.7,-D+1.45);goods(1.5,2.6,.92,-D+1.1,-D+1.35);shelf(.14,2.66,-D+.02);if(depth>1){const n=-2.4;for(const v of[.3,.8,1.3]){pure([1,1,1],()=>box({...F,at:(u,v_,n_)=>a(w1-n_,v_,n-u+.6)},2,0,v,0,1.2,v+.04,.3,tr('wood',.5)))}col(w1-.3,n-.6,w1,n+.6);poster(1.5,.95,R.i(0,9))}q.keep=[1.7,-D+.72]}
    {const wl_=D-.12,f=g=>({...F,at:g}),surf={flat:depth>1?[[1.95,2.66,-2.6,-1.6,.74]]:[],tea:[[.1,1.9,-D+.88,-D+1.3,.95]].concat(depth>1?[[1.9,2.62,-2.3,-1.55,.74],[.2,.9,-2.95,-2.2,.74]]:[]),clinic:[],shop:[[.7,2.68,-D+1.05,-D+1.45,.92]],workshop:[[.7,2.68,-D+1.05,-D+1.45,.92]]}[kind];
      deco('room',F,{kind,depth,level:q.level,named:!!q.place,D,h:hh,w:w1-w0,walls:{left:{F:f((u,v,n)=>F.at(w0+n,v,-.12-u)),w:wl_},right:{F:f((u,v,n)=>F.at(w1-n,v,-D+u)),w:wl_},back:{F:f((u,v,n)=>F.at(w0+u,v,-D+n)),w:w1-w0}},surfaces:surf.map(([u0,u1,n0,n1,v])=>({F:f((u,y,n)=>F.at(u0+u,v+y,n0+n)),w:u1-u0,d:n1-n0,v})),ceiling:f((u,v,n)=>F.at(u,hh-n,-.12-v))})}
    if(R.c(.4)){const p=a(.32,0,-.42-R()*.2);pure([.75,.25,.2],()=>lum(.9,()=>box(L(p[0],p[2],0,p[1]),0,-.1,0,-.1,.1,.22,.1,[.1,.1,.2,.2])));light([p[0],p[1]+.4,p[2]],[1,.18,.12],1.8,.8)}
    rm=-1;
    // walls of the room
    colF(F,0,-.14,dl,0);colF(F,dr,-.14,C,0);colF(F,0,-D-.12,w0,0);colF(F,w1,-D-.12,C,0);colF(F,0,-D-.12,C,-D);colF(F,dl,-1.2,dl+.09,-.14);
  }
  /* ---- walk every exposed face of the city */
  const roomAt=(x,z,d)=>{const[a,b]=DIR[d];let n=0;while(n<2){const X=x-a*n,Z=z-b*n;if(X<1||Z<1||X>N-2||Z>N-2||!solid[I(X,Z)]||room[I(X,Z)]>=0||taken.has(I(X,Z))||(n&&DIR.some(([p,q])=>!solid[I(X+p,Z+q)]&&0)))break;n++}return n};
  const order=[];for(let z=0;z<N;z++)for(let x=0;x<N;x++)for(let d=0;d<4;d++)order.push([x,z,d]);
  const ground=new Map();
  for(const[x,z,d]of[...order].sort((a,b)=>((a[0]*31+a[1]*17+a[2]*7+seed)%97)-((b[0]*31+b[1]*17+b[2]*7+seed)%97))){const[a,b]=DIR[d];if(!solid[I(x,z)]||!inb(x+a,z+b)||solid[I(x+a,z+b)])continue;const n=roomAt(x,z,d);if(n&&R.c(inSq(x+a,z+b)?.8:.4)){const r=roomRec({cx:x,cz:z,d,depth:n,level:0,kind:KIND()});ground.set(x+','+z+','+d,r)}}
  const claimed=room.slice();
  // the named shops sit in the nearest suitable rooms to the square
  const gr=[...ground.values()].sort((p,q)=>hypot(p.cx-sqx,p.cz-sqz)-hypot(q.cx-sqx,q.cz-sqz)),deep=gr.filter(r=>r.depth>1),named={};
  if(deep.length<5)return null;[['tea','tea',0],['pharmacy','shop',3],['hardware','workshop',10],['clinic','clinic',1],['pawn','shop',8]].forEach(([p,k,s],i)=>{const r=deep[i];r.kind=k;r.sign=s;r.place=p;named[p]=r});
  for(const r of gr)if(!r.place&&r.kind!='flat'){const l=SGN[r.kind],s=R.p(l);r.sign=l[ageing(l.indexOf(s),l.length)]}
  for(const[x,z,d]of order){const s=I(x,z),[a,b]=DIR[d];if(!solid[s]&&!cover[s])continue;const bi=blk[s]>=0?blk[s]:info.length-1;let any=false;skin=info[bi].skin;
    const F=frame(x,z,d),top=solid[s]?B(x,z).h:7,style=R();
    for(let f=0;f<top;f++){if(!isS(x,z,f)||isS(x+a,z+b,f))continue;const y=f*H;tint=info[bi].t;any=true;
      if(f==0){const n=ground.get(x+','+z+','+d);
        if(n){const r0=R;outside(n,bi);inside(n);R=r0;tint=[1,1,1];rm=-1;deco('wall',F,{F:frame(x,z,d,0),kind:'door',sign:n.sign>=0,level:0,covered:!!cover[I(x+a,z+b)]});continue}
        const hs=houses.find(h=>h.lobby==s&&h.d==d);if(hs){wall(F,0,0,dl,H,0,1,2);wall(F,dr,0,C,H,0,1,2);wall(F,dl,dh,dr,H);jambs(F);
          if(hs.name){const X=hs.sign*341;pure([1,1,1],()=>lum(1.1,()=>pan(F,4,.45,2.32,2.35,2.78,.12,[(X+2)/1024,918/1024,(X+338)/1024,1020/1024])));box(F,2,.42,2.3,0,2.38,2.8,.11,tr('wood',.6),tr('wood',.05));light(F.at(1.4,2.2,.8),[1,.82,.5],5.5,1.1)}
          const p=F.at(dr+.35,2.0,.16);bulb(p,[.7,1,.85]);light(F.at(dr+.35,2.0,.4),[.6,1,.8],4,.8);deco('wall',F,{F:frame(x,z,d,0),kind:'lobby',sign:!!hs.name,level:0,covered:!!cover[I(x+a,z+b)]});continue}
        const k=R();if(k<.2){const t=R.p([10,11]);wall(F,0,0,C,H,0,2,2);pan(F,1,.3,0,2.5,2.2,.02,tile(t,[36,52,222,244]));box(F,1,.2,2.12,0,2.6,2.5,.3,tile(t,[22,16,234,54]));if(R.c(.6))hsign(F,2.55,ageing(R.i(0,15),16),.5,2.3)}
        else if(k<.36){const t=R.p([12,13]),on=R.c(.6);wall(F,0,0,C,H,0,2,2);lum(on?.9:0,()=>box(F,1,.1,0,0,2.7,2.7,.1,on?lit(t,[4,16,250,250]):tile(t,[4,16,250,250]),tr('wood',.03)));if(on)light(F.at(C/2,1.3,.8),[1,.66,.32],4,.7);if(R.c(.5))awning(F,3)}
        else if(k<.46){wall(F,0,0,C,H,0,2,2);box(F,1,.85,.7,0,2.05,1.9,.14,tile(14,[36,36,220,222]),tile(14,[36,36,60,222]))}
        else if(k<.6){wall(F,0,0,C,H,0,2,2);box(F,1,.75,.9,0,1.95,2.15,.18,tile(15,[52,46,206,210]),tile(15,[60,60,90,200]));for(const u of[.95,1.2,1.6])tube(F.at(u,2.1,.07),F.at(u,H,.07),.03,'gutter',.3,5)}
        else if(k<.68&&!cover[I(x+a,z+b)]){wall(F,0,0,C,H,0,2,2);pure([1,1,1],()=>box(F,1,.7,.75,0,2.1,1.95,.25,Pr(70,670,262,826),Pr(402,672,456,826)))}
        else if(k<.86&&claimed[s]<0)win(F,0,2,R.c(.5));else wall(F,0,0,C,H,0,2,3);
        if(info[bi].sk)pan(F,2,0,0,C,.42,.012,tr('mosaic',.82));
        deco('wall',F,{F:frame(x,z,d,0),kind:k<.2?'shutter':k<.36?'shop':k<.46?'vent':k<.6?'meter':k<.68?'mail':k<.86&&claimed[s]<0?'window':'blank',level:0,covered:!!cover[I(x+a,z+b)]});
      }else{const on=R.c(.42);if(f>=6){R.c(.35)?wall(F,0,y,C,y+H):(wall(F,0,y,C,y+H),lum(on?.95:0,()=>{const t=R.p([0,1,2,3]);const b=[[20,28,236,244],[40,12,220,240],[44,16,212,240],[50,30,206,216]][t];pan(F,1,.4,y+.3,2.4,y+2.35,.02,on?lit(t,b):tile(t,b))}))}
        else{const k=R();if(k<.2)win(F,y,0,on);else if(k<.38)win(F,y,1,on);else if(k<.5)win(F,y,2,on);else if(k<.73)cage(F,y,on);else if(k<.9)bump(F,y,on);else wall(F,0,y,C,y+H);deco('wall',F,{F:frame(x,z,d,y),kind:k<.5?'window':k<.73?'cage':k<.9?'bump':'blank',level:f,covered:false});
          if(R.c(.3))ac(F,y+.06,R.r(.05,1.9));
          if(f<4&&R.c(.13))vsign(F,y+R.r(-.2,.2),ageing(R.i(0,9),10),R.p([.12,C-.12]))}}
      if(f&&f%2==0)box(F,2,0,y-.12,0,C,y+.1,.09,tr('ledge',.9,x*.9+z*.9),tr('ledge',.05));
    }
    if(any&&solid[s]){ // plumbing runs the height of the building
      const y0=isS(x+a,z+b,0)?H:cover[I(x+a,z+b)]?-1:0;if(y0==0){if(style<.5)tube(F.at(.1,0,.1),F.at(.1,top*H,.1),.07,'pipe',top*1.0,6);if(style<.25){tube(F.at(.27,.3,.08),F.at(.27,top*H,.08),.045,'gutter',top*1.1,5)}if(style>.8)for(let f=0;f<4;f++)quad(2,F.at(C-.3,f*H,.03),F.at(C-.1,f*H,.03),F.at(C-.1,f*H+H,.03),F.at(C-.3,f*H+H,.03),tr('gutter',.05));}
      if(R.c(.45)){const y=R.r(2.9,3.3);tube(F.at(0,y,.14),F.at(C,y,.14),.05,'pipe',1.1,5)}}
  }
  skin=0;
  const cellFree=(x,z)=>inb(x,z)&&!solid[I(x,z)];
  /* ---- ground, ceilings, cables, washing lines */
  const open=[];
  for(let z=0;z<N;z++)for(let x=0;x<N;x++){const i=I(x,z);if(solid[i])continue;open.push([x,z]);const x0=x*C,z0=z*C,x1=x0+C,z1=z0+C,mx=x0+C/2,mz=z0+C/2;tint=[1,1,1];
    quad(3,[x0,0,z1],[x1,0,z1],[x1,0,z0],[x0,0,z0],[x0/4.2,z0/4.2,x1/4.2,z1/4.2],4);
    const ns=!cellFree(x,z-1)&&!cellFree(x,z+1),ew=!cellFree(x-1,z)&&!cellFree(x+1,z);
    if(cover[i]){tint=[.75,.75,.75];quad(0,[x0,H,z0],[x1,H,z0],[x1,H,z1],[x0,H,z1],[x0/3,z0/3,x1/3,z1/3],3);const p=[mx,H-.2,mz],cc=R.p([[.65,1,.85],[1,.7,.36],[.7,.9,1]]);
      if((x+z)%2==0||!(cover[i-1]||cover[i-N])){bulb(p,cc);light(p,cc,5.5,1.0)}tint=[1,1,1];const o=ew?[[mx-.6,H-.15,z0],[mx-.6,H-.15,z1]]:[[x0,H-.15,mz-.6],[x1,H-.15,mz-.6]];tube(o[0],o[1],.08,'pipe',1.1,6);const s=.24;tube(o[0].map((v,k)=>v+(k==(ew?0:2)?s:0)),o[1].map((v,k)=>v+(k==(ew?0:2)?s:0)),.05,'gutter',1.1,5)}
    else if((ns||ew)&&!inSq(x,z)){const n=R.i(0,3);for(let k=0;k<n;k++){const y=R.r(2.9,9),o=R.r(-1,1),o2=o+R.r(-.8,.8),sg=R.r(.15,.5),P=t=>ns?[mx+o+(o2-o)*t,y-sg*4*t*(1-t),z0+C*t]:[x0+C*t,y-sg*4*t*(1-t),mz+o+(o2-o)*t];
        if(R.c(.65))for(let s=0;s<6;s++){const p=P(s/6),q2=P((s+1)/6),h=R.r(.05,.09);quad(2,[p[0],p[1]-h,p[2]],[q2[0],q2[1]-h,q2[2]],[q2[0],q2[1]+h,q2[2]],[p[0],p[1]+h,p[2]],tr('cable',.17,s*.17))}
        else{for(let s=0;s<4;s++){const p=P(.1+s*.2),q2=P(.1+s*.2+.16),h=R.r(.45,.8);pure(R.p([[1,1,1],[.95,.9,.85],[.85,.9,.95]]),()=>quad(7,[p[0]+.03,p[1]-h,p[2]+.03],[q2[0],q2[1]-h,q2[2]],q2,p,CL(),2,3))}tube(P(0),P(1),.008,'cable',.2,3)}}}
    deco('alley',{ox:x0,oz:z0},{F:L(mx,mz,ew?0:PI/2),covered:!!cover[i],across:ns||ew,level:0,square:inSq(x,z)});
    // clutter hugging the walls, but never in front of a house door or inside something that already stands there
    const busyAt=(X,Z,r)=>!!cols.get(I(floor(X/C),floor(Z/C)))?.some(b=>b[4]<.6&&b[5]>.1&&X+r>b[0]&&X-r<b[2]&&Z+r>b[1]&&Z-r<b[3]);
    if(!inSq(x,z))DIR.forEach(([a,b],d)=>{if(cellFree(x+a,z+b)||room[I(x+a,z+b)]>=0||!R.c(.3))return;const u=R.r(-.9,.9),px=mx+a*(C/2-.28)+(b?u:0),pz=mz+b*(C/2-.28)+(a?u:0),k=R();if(taken.has(I(x+a,z+b))||busyAt(px,pz,.26))return;if(k<.3)gas(px,pz);else if(k<.75){const s=R.r(.16,.24);crate(px,pz,s,0);if(R.c(.5))crate(px+R.r(-.04,.04),pz+R.r(-.04,.04),s*.85,R.r(-.3,.3),s*1.3)}else stool(px,pz,R()*3)});
  }
  { // the square
    const X=(sq[0]+sq[2])/2*C,Z=(sq[1]+sq[3])/2*C;cart(X-3.1,Z-1.4,.25);cart(X+3.4,Z+1.9,-2.6);for(const[a,b]of[[-3.9,.1],[-2.6,.1],[-3.2,.6],[3.1,.6],[4,.8]])stool(X+a,Z+b,a);
    const F=L(X-3.2,Z+1.6);pure([1,1,1],()=>{box(F,2,-.5,.68,-.4,.5,.73,.4,tr('wood',.5));for(const u of[-.42,.36])for(const n of[-.34,.28])box(F,2,u,0,n,u+.06,.68,n+.06,tr('wood',.04))});addC(X-3.7,Z+1.2,X-2.7,Z+2);stool(X-4,Z+1.6,1);stool(X-2.4,Z+1.8,2);gas(X+4.3,Z+2.6)}

  /* ---- roofs: walkable up to six floors, with parapets, huts over the stairs and plank bridges */
  const roofCells=[];tint=[1,1,1];
  const X5=(t,x0=0,y0=0,x1=512,y1=512)=>[(t%4*512+x0+1)/2048,((t>>2)*512+y0+1)/2048,(t%4*512+x1-1)/2048,((t>>2)*512+y1-1)/2048];
  const brAt=(x,z,a,b)=>{const br=inb(x+a,z+b)&&bridge.get(I(x+a,z+b));return br&&(br.ax?b:a)?br:null};
  for(let z=1;z<N-1;z++)for(let x=1;x<N-1;x++){const i=I(x,z);if(!onRoof(i)&&!stairOf.has(i))continue;const h=topH(i),y=h*H;if(h>6||(cover[i]&&!h))continue;const x0=x*C,z0=z*C;
    if(!stairOf.has(i)){roofCells.push([x,z,h]);withT([.95,.95,1],()=>quad(5,[x0,y,z0+C],[x0+C,y,z0+C],[x0+C,y,z0],[x0,y,z0],X5(((x*3+z*5)%7)<4?8:9),2))}
    DIR.forEach(([a,b],d)=>{const j=inb(x+a,z+b)?I(x+a,z+b):-1,nh=j<0?99:solid[j]||cover[j]?topH(j):0;if(nh>=h||stairOf.has(i))return;const F=frame(x,z,d,y),br=brAt(x,z,a,b);tint=info[blk[i]>=0?blk[i]:0].t;skin=info[blk[i]>=0?blk[i]:0].skin;
      if(br){wb(F,0,0,-.16,.6,.85,0);wb(F,2.2,0,-.16,C,.85,0)}else if((x*5+z*3+d)%6<2&&!cover[i]){wb(F,0,0,-.16,C,.3,0);pan(F,5,0,.3,C,1.35,-.08,X5(10,0,60,512,300))}else wb(F,0,0,-.16,C,.85,0);tint=[1,1,1];skin=0})}
  for(const h of houses){const F={...h.SF,y:h.h*H},g=frame(h.x-DIR[h.d][0],h.z-DIR[h.d][1],h.d,h.h*H),a=g.at,t=info[h.bi].t;tint=t;skin=info[h.bi].skin; // stair hut
    for(const[u0,u1,n0,n1]of[[0,.08,-C,0],[C-.08,C,-C,0],[0,C,-C,-C+.08]]){wb(g,u0,0,n0,u1,2.4,n1)}tint=[1,1,1];wb(g,0,2.05,-.1,C,2.45,0);skin=0;quad(2,a(-.15,2.42,.35),a(C+.15,2.42,.35),a(C+.15,2.62,-C-.1),a(-.15,2.62,-C-.1),tr('tin',1.4));
    pan(g,2,0,0,1.4,.95,-.3,tr('rail',.4));const p=a(C-.3,1.95,.12);bulb(p,[1,.8,.5]);light(a(C-.3,1.9,.5),[1,.75,.42],6,1.15);
    pure([1,1,1],()=>pan(g,4,1.0,2.1,1.75,2.4,.02,[(h.h*100+3)/1024,407/1024,(h.h*100+97)/1024,505/1024]));
    colF(g,0,-C,.08,0);colF(g,C-.08,-C,C,0);colF(g,0,-C,C,-C+.08);
    const z0=h.h*H+.35,l0=a(0,0,-.34),l1=a(1.4,0,-.27);addC(l0[0],l0[2],l1[0],l1[2],z0,z0+1);h.G=g}
  for(const br of new Set(bridge.values())){const F=br.ax?L((br.x+.5)*C,br.z*C,PI):L(br.x*C,(br.z+.5)*C,-PI/2);const len=br.L*C,P=(t,s,v)=>{const y=(br.h0+(br.h1-br.h0)*t)*H+v;return br.ax?[(br.x+.5)*C+s,y,br.z*C-.12+(len+.24)*t]:[br.x*C-.12+(len+.24)*t,y,(br.z+.5)*C+s]};
    const n=br.L*(br.h0==br.h1?7:12);for(let k=0;k<n;k++){const t0=k/n,t1=(k+.86)/n,j=((k*7)%5-2)*.02,fl=br.h0==br.h1,m0=fl?t0:(t0+t1)/2,Q=(t,s,v)=>{const p=P(t,s,v);if(!fl)p[1]=(br.h0+(br.h1-br.h0)*m0)*H+v;return p};withT([.8+.1*(k%3),.85,.85],()=>{quad(2,Q(t0,-.62+j,0),Q(t0,.62+j,0),Q(t1,.62+j,0),Q(t1,-.62+j,0),tr('wood',.4,k*.17));quad(2,Q(t0,-.62+j,-.05),Q(t0,.62+j,-.05),Q(t0,.62+j,0),Q(t0,-.62+j,0),tr('wood',.4,k*.3))})}
    for(const s of[-.6,.6]){for(const v of[.5,.95])tube(P(0,s,v),P(1,s,v),.018,'cable',.8,4);for(const t of[0,.5,1])tube(P(t,s,-.05),P(t,s,1),.03,'pipe',.4,4);const p=P(0,s+(s>0?.05:-.05),0),e=P(1,s+(s>0?.13:-.13),0);addC(p[0],p[2],e[0],e[2],min(br.h0,br.h1)*H-.3,max(br.h0,br.h1)*H+1.2)}
    const m1=P(.5,0,1.9);light(P(.5,0,1.5),[1,.7,.4],4.5,.6);tube(P(0,-.6,2.1),P(1,-.6,2.1),.008,'cable',.3,3);bulb(P(.5,-.6,2.03),[1,.8,.5])}
  const later=[];
  // rooftop life
  const roofUsed=new Set();{const by=new Map();for(const c of roofCells)(by.get(c[2])||by.set(c[2],[]).get(c[2])).push(c);
    for(const[x,z,h]of roofCells){const i=I(x,z),y=h*H,mx=(x+.5)*C,mz=(z+.5)*C;if(cover[i]||houses.some(q=>q.lobby==i)||DIR.some(([a,b])=>brAt(x,z,a,b))||named&&0)continue;const k=R();later.push([x,z,h,k]);
      if(k<.14){tank(mx,y,mz);addC(mx-.7,mz-.7,mx+.7,mz+.7,y,y+2);roofUsed.add(i)}
      else if(k<.3){const F=L(mx+R.r(-.6,.6),mz+R.r(-.6,.6),R()*6,y),a=F.at;pure([1,1,1],()=>{const uv=Pr(66,256,270,418);quad(1,a(-1,0,0),a(1,0,0),a(1,1.7,0),a(-1,1.7,0),uv)})}
      else if(k<.42){const F=L(mx,mz,R.i(0,3)*PI/2,y);tint=[1,1,1];for(const[u0,u1,n0,n1]of[[-.95,.95,-.8,-.74],[-.95,-.89,-.8,.8],[.89,.95,-.8,.8],[-.95,.95,.74,.8]])box(F,5,u0,0,n0,u1,1.95,n1,X5(2,0,0,512,500),X5(2,0,0,300,500));box(F,1,-.4,0,.8,.35,1.8,.83,tile(9,[74,46,182,234]));const a=F.at;quad(2,a(-1.1,1.9,1.05),a(1.1,1.9,1.05),a(1.1,2.15,-.95),a(-1.1,2.15,-.95),tr('tin',1.2));addC(mx-.95,mz-.95,mx+.95,mz+.95,y,y+2);roofUsed.add(i)}
      else if(k<.6){const o=R.r(-.8,.8),y1=y+1.75,p=[x*C+.3,y1,mz+o],q=[x*C+C-.3,y1,mz+o];tube([p[0],y,p[2]],p,.025,'pipe',.5,4);tube([q[0],y,q[2]],q,.025,'pipe',.5,4);tube(p,q,.008,'cable',.2,3);if(R.c(.75)){bulb([p[0],y1+.08,p[2]],[1,.78,.45]);light([p[0]+.2,y1,p[2]],[1,.68,.36],5.5,1.0)}for(let s=0;s<4;s++){const u=p[0]+.12+s*.5,w=.4,l=R.r(.5,.95);pure(R.p([[1,1,1],[.95,.9,.85],[.85,.9,.95]]),()=>quad(7,[u,y1-l,p[2]+.02],[u+w,y1-l,p[2]],[u+w,y1,p[2]],[u,y1,p[2]],CL(),2,3))}}
      else if(k<.7){withT([1,1,1],()=>{const F=L(mx+R.r(-.7,.7),mz+R.r(-.7,.7),R()*3,y);box(F,2,-.35,0,-.15,.35,.25,.15,tr('wood',.3));for(let s=0;s<5;s++){const u=-.3+s*.14;pure([.35,.55+R()*.15,.25],()=>quad(0,F.at(u-.06,.22,0),F.at(u+.08,.22,.05),F.at(u+.1,.5+R()*.2,.03),F.at(u-.05,.5,0),[.1,.1,.2,.2]))}})}}}


  const nearPlace=(x,z,y)=>Object.values(places).some(p=>p.roof&&[...p.npc,...p.obj.map(o=>o.surf)].some(q=>hypot(q.x-x,q.z-z)<1.9&&abs(q.y-y)<1));
  /* ---- named places with spots for people and things */
  const P3=(F,u,n,yaw=0,v=0)=>{const p=F.at(u,v,n);return{x:p[0],y:p[1],z:p[2],yaw:atan2(F.nx,F.nz)+yaw}},atan2=Math.atan2,places={};
  const wallR=(F,n)=>P3(F,C-.11,n,-PI/2,1.0),wallL=(F,n)=>P3(F,.11,n,PI/2,1.0),ob=(surf,wall)=>({surf,wall});
  const roomPlace=(id,r,name)=>{const F=r.F,D=r.D,deepR=r.depth>1;let npc,obj;
    if(r.kind=='tea'){npc=[P3(F,1.2,-D+.58),P3(F,1.35,-2.3,.9),P3(F,2.35,-1.0,-.6)];obj=[ob(P3(F,.5,-D+1.1,0,.95),wallL(F,-3.6)),ob(P3(F,2.3,-1.9,0,.74),wallR(F,-3.2)),ob(P3(F,.5,-2.6,0,.74),wallL(F,-1.55))]}
    else if(r.kind=='clinic'){npc=[P3(F,.6,-D+1.4,.3),P3(F,1.95,-D+2.7,-.4),P3(F,.5,-1.6,.5)];obj=[ob(P3(F,2.4,-2.2,-.5),wallR(F,-2.2)),ob(P3(F,.35,-3,.5),wallL(F,-2.7)),ob(P3(F,2.4,-1.2,-.5),wallR(F,-1.2))]}
    else if(r.kind=='flat'){npc=[P3(F,1.2,-(D-1.5)),P3(F,.5,-D*.5,.6),P3(F,2.3,-1.15,-.7)];obj=[ob(deepR?P3(F,2.4,-1.8,-PI/2,.74):P3(F,2.45,-1.5,-PI/2),wallR(F,deepR?-3.2:-1.5)),ob(P3(F,.35,-D*.62,PI/2),wallL(F,-D*.42)),ob(P3(F,2.45,-.55,-PI/2),wallR(F,-.6))]}
    else{npc=[P3(F,1.7,-D+.72),P3(F,1.0,-D+2.3,PI),P3(F,.5,-1.6,.6)];obj=[ob(P3(F,1.0,-D+1.25,0,.92),wallL(F,-3.4)),ob(P3(F,.35,-2.6,PI/2),wallL(F,-2.4)),ob(P3(F,2.4,-.7,-PI/2),wallR(F,-.7))]}
    places[id]={id,name,level:r.level,space:r.id,at:[r.door[0],r.level*H,r.door[1]],c:F.at(1.4,0,-D/2),npc,obj,room:r}};
  roomPlace('tea',named.tea,'Tea house');roomPlace('pharmacy',named.pharmacy,'Pharmacy');roomPlace('hardware',named.hardware,'Hardware shop');roomPlace('clinic',named.clinic,'Dental clinic');roomPlace('pawn',named.pawn,'Pawnshop');
  const flat=(h,f,name,id,skip=-1)=>{const l=h.fl.map((q,k)=>[k,q[2]]).sort((a,b)=>b[1]-a[1]),r=rooms[h.rooms[f+','+l[0][0]]];r.kind='flat';r.place=id;roomPlace(id,r,name)};
  const[hA,hB,hC]=ABC;flat(hA,2,'Your flat','home');flat(hA,3,'Lucky Court, 3/F','A3');flat(hA,4,'Lucky Court, 4/F','A4');flat(hB,2,'Fook On House, 2/F','B2');flat(hB,4,'Fook On House, 4/F','B4');flat(hC,3,'Jade Mansion, 3/F','C3');
  ABC.forEach((h,i)=>{const l='ABC'[i],F=frame(h.x,h.z,h.d,0);
    places['lobby'+l]={id:'lobby'+l,name:h.name+' lobby',level:0,space:BID+h.i*16,at:F.at(1.4,0,0),c:F.at(1.4,0,-1.4),npc:[P3(F,2.3,-.95,-.9),P3(F,.5,-1.9,.9),P3(F,.55,-.75,.9)],obj:[ob(P3(F,2.45,-2.2,-PI/2),wallR(F,-2.05)),ob(P3(F,.35,-2.3,PI/2),wallL(F,-1.4)),ob(P3(F,.35,-.6,PI/2),wallL(F,-2.3))]};
    // the three roof cells nearest the hut that nothing stands on; clear them if need be
    const cc=roofCells.filter(([x,z,q])=>q==h.h&&comp[I(x,z)]==comp[h.lobby]&&blk[I(x,z)]==h.bi&&I(x,z)!=h.lobby&&!roofUsed.has(I(x,z))&&!DIR.some(([a,b])=>brAt(x,z,a,b))).sort((p,q)=>hypot(p[0]-h.x,p[1]-h.z)-hypot(q[0]-h.x,q[1]-h.z)).map(([x,z])=>[(x+.5)*C,(z+.5)*C]);
    const Y=h.h*H,lo=F.at(1.4,0,-1.4);while(cc.length<3)cc.push([lo[0]+(cc.length-1)*.7*F.ux,lo[2]+(cc.length-1)*.7*F.uz]);const s=(k,dx,dz,yaw)=>({x:cc[k][0]+dx,y:Y,z:cc[k][1]+dz,yaw});
    places['roof'+l]={id:'roof'+l,name:h.name+' roof',level:h.h,space:-1,at:[cc[0][0],Y,cc[0][1]],c:[cc[0][0],Y,cc[0][1]],roof:true,npc:[s(0,-.5,.3,.4),s(1,.4,-.4,2.4),s(2,-.3,-.3,-1)],obj:[0,1,2].map(k=>ob(s(k,.6,-.6,k*1.6),{...s(k,.6,-.6,k*1.6),y:Y+1,post:true}))};h.place=l});
  {const X=(sq[0]+sq[2])/2*C,Z=(sq[1]+sq[3])/2*C,q=(x,z,yaw,y=0)=>({x:X+x,y,z:Z+z,yaw}),w=(x,z,yaw)=>({...q(x,z,yaw,1),post:true});
    places.square={id:'square',name:'The square',level:0,space:-1,at:[X,0,Z],c:[X,0,Z],npc:[q(-2.4,2.5,2.6),q(2.2,-.9,-1.2),q(-.9,-2.6,.3)],obj:[ob(q(-3.0,1.5,.3,.73),w(-3.0,2.5,0)),ob(q(1.4,3.2,2.8),w(1.4,3.2,PI)),ob(q(4.6,-1.6,-1.2),w(4.6,-1.6,-1.4))]};
    places.cart={id:'cart',name:'Food cart',level:0,space:-1,at:[X-3.1,0,Z-1.4],c:[X-3.1,0,Z-1.4],npc:[q(-3.4,-2.35,.25),q(-1.9,-.6,-2.1),q(-4.4,-.5,1.2)],obj:[ob(q(-3.6,-1.3,.25,.92),w(-4.9,-2.6,.6)),ob(q(-4.6,-2.2,.4),w(-4.9,-2.6,.6)),ob(q(-1.8,-2.2,-.4),w(-1.8,-2.4,-.4))]};
    const cv=open.filter(([x,z])=>cover[I(x,z)]).sort((a,b)=>hypot(a[0]-sqx,a[1]-sqz)-hypot(b[0]-sqx,b[1]-sqz));const free=cv.find(([x,z])=>DIR.some(([a,b])=>solid[I(x+a,z+b)]&&room[I(x+a,z+b)]<0&&!taken.has(I(x+a,z+b))))||cv[0];if(!free)return null;
    const wl=DIR.findIndex(([a,b])=>solid[I(free[0]+a,free[1]+b)]&&!taken.has(I(free[0]+a,free[1]+b))),F=frame(free[0]+DIR[wl][0],free[1]+DIR[wl][1],wl^1);
    places.passage={id:'passage',name:'Covered passage',level:0,space:-1,at:F.at(1.4,0,1.4),c:F.at(1.4,0,1.4),npc:[P3(F,.6,.5),P3(F,2.1,.5),P3(F,1.4,2.3,PI)],obj:[ob(P3(F,1.35,.35),P3(F,1.35,.02,0,1)),ob(P3(F,2.5,.35),P3(F,2.55,.02,0,1)),ob(P3(F,.2,.35),P3(F,.25,.02,0,1))]}}

  batch=batch0;for(const[x,z,h,k]of later)deco('roof',{ox:x*C,oz:z*C},{F:L((x+.5)*C,(z+.5)*C,0,h*H),level:h,free:k>=.7&&!nearPlace((x+.5)*C,(z+.5)*C,h*H),edges:DIR.map(([a,b],d)=>{const j=I(x+a,z+b);return topH(j)<h?{F:inner(frame(x,z,d,h*H),.17)}:null}).filter(Boolean)});batch0=batch;
  /* ---- interiors above the street are built when you come near */
  const IW=(F,u0,v0,u1,v1,n,uv,mt=5,s=1,t=2)=>quad(mt,F.at(u1,v0,n),F.at(u0,v0,n),F.at(u0,v1,n),F.at(u1,v1,n),uv,s,t);
  let tidy=false;const G6=(u0,v0,u1,v1)=>X5(tidy?0:6,u0/C*512,512-v1/hh*512,u1/C*512,512-v0/hh*512);
  function floorLevel(h,f){const id=BID+h.i*16+f,y=f*H,cells=f==h.h?[]:f?h.cor:[[h.x,h.z]],[a,b]=DIR[h.d];R=rng(seed*7+h.i*331+f*17);rm=id;tidy=age>0&&f==0&&h.place=='A';tint=tidy?[1.12,1.14,1.1]:[1,1,1];if(tidy){const F=frame(h.x,h.z,h.d);light(F.at(1.4,2.2,-1.4),[.8,.95,.9],5,.8)}
    cells.forEach(([x,z],ci)=>{const x0=x*C,z0=z*C,mx=x0+C/2,mz=z0+C/2;
      quad(5,[x0,y+.004,z0+C],[x0+C,y+.004,z0+C],[x0+C,y+.004,z0],[x0,y+.004,z0],X5(7),2);quad(1,[x0,y+hh,z0],[x0+C,y+hh,z0],[x0+C,y+hh,z0+C],[x0,y+hh,z0+C],A(...IN.ceil),2);
      const cc=ci%2&&f?null:R.p([[1,.8,.52],[.75,1,.86],[1,.72,.42]]);if(cc){const p=[mx,y+hh-.16,mz];bulb(p,cc);light(p,cc,5.4,1.25)}
      DIR.forEach(([p,q],d)=>{const F=frame(x,z,d,y),nx=x+p,nz=z+q,v=iv.get(K(f,I(nx,nz)));
        if(v&&v.b==h.i&&(v.t=='cor'||(v.t=='stair'&&ci==0&&d==(h.d^1))))return;
        if((v&&v.t=='room'&&rooms[v.id].d==(d^1)&&rooms[v.id].house==h.i&&I(rooms[v.id].cx,rooms[v.id].cz)==I(nx,nz))||(f==0&&d==h.d)){
          if(f==0){IW(F,0,0,dl,hh,-.02,G6(0,0,dl,hh));IW(F,dr,0,C,hh,-.02,G6(dr,0,C,hh));IW(F,dl,dh,dr,hh,-.02,G6(dl,dh,dr,hh));colF(F,0,-.1,dl,0);colF(F,dr,-.1,C,0);if(h.name)IW(F,dl-.1,dh+.02,dr+.1,hh-.02,-.03,[(h.sign*341+3)/1024,918/1024,(h.sign*341+337)/1024,1020/1024],4);return}
          const g=rooms[v.id].F;doorway(g,5,G6,.004);jambs(g);return}
        IW(F,0,0,C,hh,-.012,G6(0,0,C,hh),5,2,2);
        const k=R();if(d==h.d&&f){lum(.9,()=>IW(F,.85,.8,1.95,2.05,-.03,lit(R.p([0,2]),R.c(.5)?[80,45,176,208]:[80,58,176,212]),1,1,1));light(F.at(1.4,1.4,-.5),[.9,.6,.35],2.4,.4)}
        else if(k<.2)IW(F,.7,.9,1.8,2,-.04,X5(15),5,1,1);else if(k<.34)IW(F,.8,.9,1.75,1.85,-.05,X5(12),5,1,1);else if(k<.42){lum(.75,()=>IW(F,1.1,.15,1.6,.75,-.04,X5(14),5,1,1));light(F.at(1.35,.5,-.3),[1,.2,.12],1.8,.7)}
        deco('corridor',F,{F:inner(F),level:f,h:hh,named:!f&&!!h.name,taken:d==h.d&&f?'window':k<.42?'panel':'',house:h.i});
        if(d!=h.d&&R.c(.6)){tube(F.at(0,hh-.14,-.1),F.at(C,hh-.14,-.1),.045,'pipe',1.1,5);tube(F.at(0,hh-.27,-.08),F.at(C,hh-.27,-.08),.025,'gutter',1.1,4)}});
      if(ci==0){const F=h.SF;pure([1,1,1],()=>lum(.7,()=>pan({at:(u,v,n)=>F.at(u,y+v,n)},4,1.15,hh-.42,1.65,hh-.06,.02,[(f*100+3)/1024,407/1024,(f*100+97)/1024,505/1024])))}
      if(R.c(.35)&&ci){const sx=mx+a*.9,sz=mz+b*.9;R.c(.5)?crate(sx,sz,.2,0,y):stool(sx,sz,1,y)}});
    tidy=false;tint=[1,1,1];
    // stairwell for this level
    if(f<h.h){const F=h.SF,Q=(u,v,p)=>F.at(u,y+v,-p),SG=(u0,u1)=>[u0,u1],st=X5(5),wl=(p,q)=>{quad(5,p,q,[q[0],q[1]+hh,q[2]],[p[0],p[1]+hh,p[2]],X5(6),2,3);quad(5,[p[0],p[1]+hh,p[2]],[q[0],q[1]+hh,q[2]],[q[0],q[1]+H,q[2]],[p[0],p[1]+H,p[2]],X5(6,0,0,512,56),2,1)};
      wl(Q(.012,0,-.02),Q(.012,0,C));wl(Q(C-.012,0,C),Q(C-.012,0,-.02));wl(Q(0,0,C-.012),Q(C,0,C-.012));
      if(!f){quad(5,Q(0,.004,0),Q(C,.004,0),Q(C,.004,C),Q(0,.004,C),X5(7),2);quad(5,Q(1.4,0,.3),Q(C,0,.3),Q(C,1.5,.3),Q(1.4,1.5,.3),X5(3),1);quad(5,Q(1.4,1.5,.3),Q(C,1.5,.3),Q(C,1.5,1.9),Q(1.4,1.5,1.9),X5(3),1)}
      else quad(5,Q(0,.004,0),Q(C,.004,0),Q(C,.004,.3),Q(0,.004,.3),X5(5,0,0,512,60));
      for(let s=0;s<8;s++){const p0=.3+s*.2125,p1=p0+.2125,v=s*.175,r=X5(4,0,(s%4)*128,256,(s%4)*128+128),t=X5(5,0,s*60,256,s*60+60);
        quad(5,Q(0,v,p0),Q(1.38,v,p0),Q(1.38,v+.175,p0),Q(0,v+.175,p0),r);quad(5,Q(0,v+.175,p0),Q(1.38,v+.175,p0),Q(1.38,v+.175,p1),Q(0,v+.175,p1),t);
        const w=1.4+v,q0=2-s*.2125,q1=q0-.2125;quad(5,Q(C,w,q0),Q(1.42,w,q0),Q(1.42,w+.175,q0),Q(C,w+.175,q0),r);quad(5,Q(1.42,w+.175,q1),Q(C,w+.175,q1),Q(C,w+.175,q0),Q(1.42,w+.175,q0),t)}
      quad(5,Q(0,1.4,2),Q(C,1.4,2),Q(C,1.4,C),Q(0,1.4,C),X5(5),2);withT([.7,.7,.7],()=>{quad(5,Q(0,1.24,2),Q(C,1.24,2),Q(C,1.24,C),Q(0,1.24,C),X5(3));quad(5,Q(0,-.16,.3),Q(1.38,-.16,.3),Q(1.38,1.24,2),Q(0,1.24,2),X5(3));quad(5,Q(1.42,2.64,.3),Q(C,2.64,.3),Q(C,1.24,2),Q(1.42,1.24,2),X5(3))});
      for(const[u,v0,v1]of[[1.38,0,1.4],[1.42,2.8,1.4]]){quad(2,Q(u,v0,.3),Q(u,v1,2),Q(u,v1+.9,2),Q(u,v0+.9,.3),tr('rail',.5));quad(5,Q(u,v0-.16,.3),Q(u,v1-.16,2),Q(u,v1,2),Q(u,v0,.3),X5(3,0,0,512,60))}
      deco('stairs',F,{F:{...F,at:(u,v,n)=>F.at(u,y+v,-C+.02+n)},level:f});
      const p=Q(1.4,2.2,C-.2);bulb(p,[.8,1,.9]);light(p,[.75,1,.88],4.6,1.0)}
    rm=-1}
  function stairCols(h){const F=h.SF,top=h.h*H+2.4,c=(u0,p0,u1,p1,y0,y1)=>{const a=F.at(u0,0,-p0),b=F.at(u1,0,-p1);addC(a[0],a[2],b[0],b[2],y0,y1)};c(-.02,0,.05,C,0,top);c(C-.05,0,C+.02,C,0,top);c(0,C-.06,C,C,0,top);c(1.37,.32,1.43,1.98,0,top-1.4);c(1.4,.3,C,.36,0,1.3)}
  for(const h of houses)stairCols(h);

  const uvn=(F,x,z)=>[(x-F.ox)*F.ux+(z-F.oz)*F.uz,(x-F.ox)*F.nx+(z-F.oz)*F.nz];
  /* ---- bake light into vertices */
  const LG=new Map(),LC=4,gridL=(l,add)=>{for(let i=floor((l.p[0]-l.r)/LC);i<=floor((l.p[0]+l.r)/LC);i++)for(let j=floor((l.p[2]-l.r)/LC);j<=floor((l.p[2]+l.r)/LC);j++){const k=i*1000+j,a=LG.get(k)||LG.set(k,[]).get(k);if(add)a.push(l);else{const q=a.indexOf(l);if(q>=0)a.splice(q,1)}}};for(const l of lights)gridL(l,true);
  const none=[],near=(x,z)=>LG.get(floor(x/LC)*1000+floor(z/LC))||none;
  const amb=(y,ny,r,o)=>{if(r>=0){o[0]=.20;o[1]=.18;o[2]=.17;return}const h=min(1,y/24),k=.42+h*.95,s=.62+.38*ny;o[0]=(.27*s+.05)*k;o[1]=(.27*s+.03)*k;o[2]=(.40*s+.02)*k};
  // nothing here was built with a spirit level: grid corners drift a few centimetres, more on upper floors
  const drift=new Map(),node=(i,k,j)=>{const key=(i*64+k)*64+j;let v=drift.get(key);if(!v){const f=rng(key*31+seed);f();const a=k<=0?0:min(.085,.05+k*.008);drift.set(key,v=[(f()*2-1)*a,(f()*2-1)*a])}return v};
  const warp=(x,y,z)=>{const i=floor(x/C),j=floor(z/C),k=max(0,floor(y/H)),u=x/C-i,w=z/C-j,t=min(1,max(0,y/H-k));let X=0,Z=0;for(let a=0;a<2;a++)for(let b=0;b<2;b++)for(let c=0;c<2;c++){const f=(a?u:1-u)*(b?w:1-w)*(c?t:1-t);if(f<1e-4)continue;const q=node(i+a,k+c,j+b);X+=q[0]*f;Z+=q[1]*f}return[X,Z]};
  // corners collect shadow: count how many surfaces meet near a vertex
  const crease=(x,y,z,ny,r)=>{let k=0;if(r>=0&&r<BID){const q=rooms[r],[u,n]=uvn(q.F,x,z),v=y-q.level*H;k=(u<.14||u>C-.14)+(n>-.17||n<-q.D+.05)+(v<.04||v>2.47)}
    else if(r>=BID){const v=y-floor((y+.02)/H)*H,e=min(x/C-floor(x/C),1-x/C+floor(x/C)),g=min(z/C-floor(z/C),1-z/C+floor(z/C));if(abs(ny)<.5)k=(v<.04||(v>2.47&&v<2.6)?1:0)+(e<.02&&g<.02?1:0)+1;else k=1}
    else if(y<.03&&ny>.5){const i=floor(x/C),j=floor(z/C),u=x/C-i,w=z/C-j,s=(a,b)=>inb(i+a,j+b)&&solid[I(i+a,j+b)];k=1+((u<.02&&(s(-1,0)||s(0,0)))||(u>.98&&s(1,0))?1:0)+((w<.02&&(s(0,-1)||s(0,0)))||(w>.98&&s(0,1))?1:0)}
    return k>2?.46:k==2?.68:1};
  const OPEN=new Map(),openAt=(x,y,z)=>{const i=floor(x/C),j=floor(z/C),l=max(0,floor(y/1.4+.15));if(!inb(i,j)||l>40)return 1;const key=l*1024+j*N+i;let v=OPEN.get(key);if(v!==undefined)return v;const k0=I(i,j),y0=l*1.4;
    if(cover[k0]&&y0<H||solid[k0]&&y0<topH(k0)*H-.7)v=.02;else{v=0;for(let a=0;a<8;a++){const dx=cos(a*PI/4),dz=sin(a*PI/4);let t=0;for(let r=1;r<=6;r++){const X=floor((i+.5)+dx*r),Z=floor((j+.5)+dz*r),q=inb(X,Z)?I(X,Z):-1,top=q<0?11*H:topH(q)*H;if(top>y0+.9)t=max(t,(top-y0)/max(.5,(r-.5)*C))}v+=1-t/Math.sqrt(1+t*t)}v=min(1,Math.pow(v/8*1.25,.66)*1.04)}OPEN.set(key,v);return v};
  let verts=0;const am=[0,0,0];
  function bake(map){const group=new T.Group();
  for(const b of map.values()){const n=b.p.length/3,c=new Uint8Array(n*4),sk=new Uint8Array(n*4);verts+=n;
    for(let i=0;i<n;i++){const x=b.p[i*3],y=b.p[i*3+1],z=b.p[i*3+2],nx=b.n[i*3],ny=b.n[i*3+1],nz=b.n[i*3+2],r=b.r[i];amb(y,ny,r,am);let[R_,G_,B_]=am;
      for(const l of near(x,z)){if(l.room!==r)continue;const dx=l.p[0]-x,dy=l.p[1]-y,dz=l.p[2]-z,d2=dx*dx+dy*dy+dz*dz,q=l.r*l.r;if(d2>=q)continue;const d=Math.sqrt(d2)||1,f=1-d2/q,s=(dx*nx+dy*ny+dz*nz)/d,k=f*f*(.3+.7*(s>0?s:abs(s)*.35));R_+=l.c[0]*k;G_+=l.c[1]*k;B_+=l.c[2]*k}
      {const s=(am[0]+am[1]+am[2])/max(1e-4,R_+G_+B_),e=r>=BID?.07:r>=0?.05+.03*min(3,rooms[r].level):openAt(x+nx*.35,y+ny*.1,z+nz*.35);sk[i*4]=255*min(1,s);sk[i*4+1]=255*e;const q=b.g[i];
        if(q)sk[i*4+2]=b.mt==4?204:q<1&&(b.mt==1||b.mt==0)&&r<0?25+floor(((floor((x-nx*.5)/C)*7+floor((z-nz*.5)/C)*13+floor((y+.1)/H)*29+floor(abs(nx)*2)*5)*37%97)/97*127):255}
      const g=b.g[i];if(!g){const o=crease(x,y,z,ny,r);R_*=o;G_*=o;B_*=o;const q=warp(x,y,z);b.p[i*3]+=q[0];b.p[i*3+2]+=q[1]}else{const q=warp(x,y,z);b.p[i*3]+=q[0];b.p[i*3+2]+=q[1]}
      if(g){R_=max(R_,g);G_=max(G_,g);B_=max(B_,g)}
      if(r<0&&!g&&y<.5&&ny<.5){const o=.72+.28*y*2;R_*=o;G_*=o;B_*=o}
      const sh=v=>v>1?1+(v-1)*.55:v;c[i*4]=min(255,sh(R_)*b.t[i*3]*127);c[i*4+1]=min(255,sh(G_)*b.t[i*3+1]*127);c[i*4+2]=min(255,sh(B_)*b.t[i*3+2]*127);c[i*4+3]=b.mt==0?b.s[i]:255}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));g.setAttribute('uv',new T.Float32BufferAttribute(b.u,2));g.setAttribute('col',new T.BufferAttribute(c,4,true));g.setAttribute('sk',new T.BufferAttribute(sk,4,true));g.setIndex(n>65535?new T.Uint32BufferAttribute(b.ix,1):new T.Uint16BufferAttribute(b.ix,1));g.computeBoundingSphere();const me=new T.Mesh(g,mats[b.mt]);me.matrixAutoUpdate=false;group.add(me)}return group}
  const group=bake(batch);batch=null;const base=lights.length;
  const built=new Map();
  function buildLevel(h,f){const key=h.i*16+f;if(built.has(key))return;batch=new Map();const n0=lights.length;own=key;floorLevel(h,f);if(f>0&&f<h.h)h.fl.forEach((_,k)=>inside(rooms[h.rooms[f+','+k]]));rm=-1;own=null;const ls=lights.splice(n0);for(const l of ls)gridL(l,true);const g=bake(batch);batch=null;group.add(g);built.set(key,{g,ls});return key}
  function dropLevel(key){const b=built.get(key);b.g.traverse(o=>o.geometry?.dispose());group.remove(b.g);for(const l of b.ls)gridL(l,false);for(const[k,a]of cols)if(a.some(c=>c[6]===key))cols.set(k,a.filter(c=>c[6]!==key));built.delete(key)}
  // keep the floor you are on, and the ones a flight away, in memory; build at most one per call
  function stream(p){const want=[];for(const h of houses){const dx=(h.x+.5)*C-p.x,dz=(h.z+.5)*C-p.z,d=hypot(dx,dz);if(d>14)continue;const f=min(h.h,max(0,floor((p.y+.5)/H))),in_=spaceHouse(p)===h.i;if(!in_&&f==0){if(d<13)want.push([d,h,0]);if(d<6)want.push([d+3,h,1])}else if(in_)for(const k of[0,1,-1])if(f+k>=0&&f+k<=h.h)want.push([k?1+abs(k-.1):0,h,f+k]);if(!in_&&f==h.h&&d<11)want.push([d,h,h.h-1])}
    want.sort((a,b)=>a[0]-b[0]);const keys=new Set(want.map(w=>w[1].i*16+w[2]));let done=null;for(const[,h,f]of want)if(!built.has(h.i*16+f)){done=buildLevel(h,f);break}
    if(built.size>9)for(const k of built.keys())if(!keys.has(k)){dropLevel(k);break}return done}

  /* ---- where am I, what is under me, what is in the way */
  const cellOf=(x,z)=>I(floor(x/C),floor(z/C));
  function space(x,y,z){const i=floor(x/C),j=floor(z/C);if(!inb(i,j))return -2;const k=I(i,j);if(!solid[k])return cover[k]&&y>H-.12&&y<covH[k]*H-.3?-2:-1;const h=stairOf.get(k),f=max(0,floor((y+.35)/H));if(h)return y<h.h*H+2.42?BID+h.i*16+min(f,h.h):-2;
    if(y>topH(k)*H-.35)return -1;const v=iv.get(K(f,k));if(!v)return -2;if(v.t=='cor')return BID+v.b*16+f;const q=rooms[v.id],n=uvn(q.F,x,z)[1];return n<.03&&n>-q.D?v.id:-2}
  const spaceHouse=p=>{const s=space(p.x,p.y+.1,p.z);return s>=BID?floor((s-BID)/16):s>=0?rooms[s].house:-1};
  const flights=(h,u,p)=>{if(p<=.3)return[0];if(p>=2)return[1.4];const t=(p-.3)/1.7*1.4;return u<1.4?[t]:[H-t]};
  function heights(x,z){const i=floor(x/C),j=floor(z/C);if(!inb(i,j))return[];const k=I(i,j),br=bridge.get(k);if(!solid[k]){const o=[0];if(cover[k])o.push(covH[k]*H);if(br){const t=br.ax?(z-br.z*C)/(br.L*C):(x-br.x*C)/(br.L*C);o.push((br.h0+(br.h1-br.h0)*t)*H)}return o}
    const h=stairOf.get(k),o=[];if(h){const[u,n]=uvn(h.SF,x,z),l=flights(h,u,-n);for(let f=0;f<h.h;f++)o.push(f*H+l[0]);if(-n<=.3)o.push(h.h*H);return o}for(let f=0;f<topH(k)&&f<6;f++)if(iv.has(K(f,k)))o.push(f*H);if(topH(k)<=6)o.push(topH(k)*H);return o}
  const floorY=(x,z,y)=>{let b=null;for(const h of heights(x,z))if(abs(h-y)<.75&&(b===null||abs(h-y)<abs(b-y)))b=h;return b};
  function passable(i,j,y){if(!inb(i,j))return false;const k=I(i,j),f=max(0,floor((y+.7)/H));if(!solid[k]){if(y<1.2)return true;if(cover[k]&&abs(y-covH[k]*H)<.7)return true;const b=bridge.get(k);return!!b&&y>min(b.h0,b.h1)*H-.6&&y<max(b.h0,b.h1)*H+.6}const h=stairOf.get(k);if(h)return y<h.h*H+.6;return iv.has(K(f,k))&&y<topH(k)*H-.5||topH(k)<=6&&abs(y-topH(k)*H)<.7}
  const grp=s=>s>=BID?BID+floor((s-BID)/16):s;
  return{group,wins,gen,lights,near,rooms,open,sq,solid,cover,room,houses,places,bridge,topH,iv,roofCells,space,stream,built,floorY,heights,buildLevel,get verts(){return verts},seed,covH,stairOf,
    cellFree:(x,z)=>inb(x,z)&&!solid[I(x,z)],spawn:[(sq[0]+sq[2])/2*C,(sq[1]+sq[3])/2*C],
    region:(x,z)=>space(x,.1,z),
    ambient(x,y,z,r){const o=[0,0,0];amb(y,.4,r,o);{const e=r>=BID?.07:r>=0?.1:openAt(x,y,z);for(let i=0;i<3;i++)o[i]=o[i]*(1+(DAY.sky[i]-1)*e*.8)+(r<0&&e>.28?max(0,DAY.sky[1]-1)*.055*min(1,(e-.28)*5)*(e>.7?.3:1):0)}if(r<0&&cover[cellOf(x,z)]&&y<3){o[0]*=.7;o[1]*=.7;o[2]*=.7}return o},
    collide(p,r){const y=p.y||0;for(let it=0;it<2;it++){const ci=floor(p.x/C),cj=floor(p.z/C);for(let j=cj-1;j<=cj+1;j++)for(let i=ci-1;i<=ci+1;i++){const push=b=>{const qx=max(b[0],min(p.x,b[2])),qz=max(b[1],min(p.z,b[3])),dx=p.x-qx,dz=p.z-qz,d=hypot(dx,dz);if(d>=r)return;if(d>1e-5){p.x=qx+dx/d*r;p.z=qz+dz/d*r}else{const e=[p.x-b[0],b[2]-p.x,p.z-b[1],b[3]-p.z],k=e.indexOf(min(...e));if(k==0)p.x=b[0]-r;else if(k==1)p.x=b[2]+r;else if(k==2)p.z=b[1]-r;else p.z=b[3]+r}};
      if(!passable(i,j,y)&&!(i==ci&&j==cj))push([i*C,j*C,(i+1)*C,(j+1)*C]);const l=inb(i,j)&&cols.get(I(i,j));if(l)for(const b of l)if(b[4]<y+1.4&&b[5]>y+.35)push(b)}}},
    // how far a camera can pull back from a point before it meets a wall, floor or ceiling
    clear(o,d,L){let s=space(o.x,o.y,o.z);if(s==-2)return 0;
      const hit=t=>{const x=o.x+d.x*t,y=o.y+d.y*t,z=o.z+d.z*t,q=space(x,y,z);now=q;if(q==-2||y<.12)return true;
        if(grp(q)!==grp(s)){const hole=q>=0&&q<BID?rooms[q]:s>=0&&s<BID?rooms[s]:null;
          if(hole){const u=uvn(hole.F,x,z)[0];if(abs(u-1.4)>.48||y-hole.level*H>2.05)return true}
          else{const h=houses[floor((max(q,s)-BID)/16)];if(y<H+.5){const F=frame(h.x,h.z,h.d);if(abs(uvn(F,x,z)[0]-1.4)>.48||y>2.05)return true}else if(y>h.h*H+2||y<h.h*H+.1)return true}}
        if(q==-1){const l=cols.get(cellOf(x,z));if(l)for(const b of l)if(b[5]-b[4]>1.4&&y>b[4]&&y<b[5]+.2&&x>b[0]-.07&&x<b[2]+.07&&z>b[1]-.07&&z<b[3]+.07)return true}
        const v=y-floor(y/H)*H;
        if(q>=0){const k=cellOf(x,z),h=stairOf.get(k);if(h){const[u,n]=uvn(h.SF,x,z),l=flights(h,u,-n)[0];for(let f=0;f<h.h;f++){const e=f*H+l;if(y<e+.1&&y>e-.32)return true}}else if(v>2.4||v<.1)return true}
        else if(solid[cellOf(x,z)]&&y<topH(cellOf(x,z))*H+.12)return true;return false};
      // coarse steps, then close in on the edge, so the answer glides instead of ticking
      let now=s;for(let t=.08;t<L;t+=.07){if(hit(t)){let a=max(0,t-.07),b=t;for(let i=0;i<4;i++){const m=(a+b)/2;if(hit(m))b=m;else a=m}return max(0,a-.09)}s=now}return L},
    // put a name to a spot on the city's surface, for looking and touching
    describe([x,y,z],[vx,vy,vz]){const ix=x+vx*.06,iz=z+vz*.06,k=cellOf(ix,iz),f=max(0,floor((y+.1)/H)),v=y-f*H,sp=space(x-vx*.25,y-vy*.25,z-vz*.25),out=sp==-1;
      const FIN=['plaster','green mosaic','pink mosaic','painted brick','brick','concrete','old paint','old paper','damp'];
      const nearDoor=(F,lv)=>{const[u,n]=uvn(F,x,z);return f==lv&&abs(n)<.7&&abs(u-1.4)<1.45?u:null};
      for(const r of rooms){if(r.level!=f||abs(r.door[0]-x)>3||abs(r.door[1]-z)>3)continue;const u=nearDoor(r.F,r.level);if(u===null)continue;if(out&&r.sign>=0&&v>2.2)return{kind:'sign',name:SIGNS.h[r.sign].join(' ')};if(abs(u-1.4)<.75&&v<2.35&&v>.05)return{kind:'door',room:r.id,open:true,name:r.place&&places[r.place]?places[r.place].name:r.kind=='flat'?'a flat':r.sign>=0?SIGNS.h[r.sign][1]:'a workshop'}}
      for(const h of houses){if(f||abs((h.x+.5)*C-x)>3||abs((h.z+.5)*C-z)>3)continue;const u=nearDoor(frame(h.x,h.z,h.d),0);if(u!==null&&v>2.2)return{kind:'sign',name:h.name||'an unnamed house'};if(u!==null&&abs(u-1.4)<.75&&v>.05)return{kind:'door',house:h.i,open:true,name:h.name||'a side house'}}
      if(stairOf.has(cellOf(x,z))&&!out)return{kind:'stairs',level:f};
      if(vy<-.05&&(floorY(x,z,y)!==null&&abs(floorY(x,z,y)-y)<.2))return out&&y>3?{kind:'roof'}:{kind:'floor',indoor:!out};
      if(!out){const r=rooms[sp];if(r){const l=cols.get(cellOf(x,z));if(l&&l.some(b=>x>b[0]-.1&&x<b[2]+.1&&z>b[1]-.1&&z<b[3]+.1&&b[5]>y-2&&b[2]-b[0]<2.4&&b[3]-b[1]<2.4&&b[2]-b[0]>.2&&b[3]-b[1]>.2))return{kind:'furniture',room:r.kind}}return{kind:'wall',finish:v>1.1?'plaster':'old paint',indoor:true}}
      const b=blk[k],s=b>=0?info[b].skin:1;if(f&&v>.6&&v<2.35&&solid[k])return{kind:'window',level:f};return{kind:'wall',finish:FIN[((s-1)%8)+1]||'plaster',mostly:s>8,level:f}},
    // one small object as its own mesh, lit where it stands
    prop(look,at,spaceId){const own_=look=='bed'&&rooms[spaceId],s=own_?P3(own_.F,1.1,-own_.D+.6):['fusebox','notice','shrine','letterbox'].includes(look)?at.wall:at.surf;batch=new Map();const n0=lights.length;rm=spaceId;own='prop';R=rng(floor(s.x*31+s.z*17)+look.length);const F=L(s.x,s.z,s.yaw,s.y),a=F.at,w=(u0,v0,n0,u1,v1,n1,t=[1,1,1])=>pure(t,()=>box(F,2,u0,v0,n0,u1,v1,n1,tr('wood',abs(u1-u0)/2+.05,R()),tr('wood',.1))),c=(t,u0,v0,n0,u1,v1,n1)=>pure(t,()=>box(F,0,u0,v0,n0,u1,v1,n1,[.12,.12,.4,.35]));tint=[1,1,1];
      const post=()=>{if(s.post){w(-.42,-1,-.06,-.36,1,-.02);w(.36,-1,-.06,.42,1,-.02)}};let r=.3;
      if(look=='fusebox'){post();box(F,5,-.45,-.05,-.02,.45,.95,.14,X5(12),tr('pipe',.05))}
      else if(look=='notice'){post();box(F,5,-.6,0,-.02,.6,1.0,.05,X5(15),tr('wood',.1))}
      else if(look=='shrine'){post();lum(.6,()=>box(F,5,-.32,-.25,-.02,.32,.45,.22,X5(14),[.2,.2,.25,.25]));light(a(0,.2,.45),[1,.25,.14],2.2,.9)}
      else if(look=='letterbox')pure([1,1,1],()=>box(F,1,-.6,-.1,0,.6,.8,.2,Pr(70,670,262,826),Pr(402,672,456,826)));
      else if(look=='valve'){tube(a(-.5,.55,0),a(.5,.55,0),.09,'pipe',.9,8);tube(a(-.5,0,0),a(-.5,.55,0),.09,'pipe',.5,8);tube(a(.5,0,0),a(.5,.55,0),.09,'pipe',.5,8);tube(a(0,.6,0),a(0,.86,0),.03,'gutter',.2,5);for(let i=0;i<10;i++){const e=i/10*2*PI,g=(i+1)/10*2*PI;withT([1.5,.45,.35],()=>tube(a(.2*cos(e),.86,.2*sin(e)),a(.2*cos(g),.86,.2*sin(g)),.022,'gutter',.1,4))}for(const e of[0,PI/2])withT([1.5,.45,.35],()=>tube(a(-.2*cos(e),.86,-.2*sin(e)),a(.2*cos(e),.86,.2*sin(e)),.015,'gutter',.1,4));r=.5}
      else if(look=='watertank'){tank(s.x,s.y,s.z);r=.75}
      else if(look=='coop'){box(F,5,-.75,.35,-.35,.75,1.5,.35,X5(13),X5(2,0,0,256,400),X5(2));for(const u of[-.7,.62])for(const n of[-.3,.24])w(u,0,n,u+.07,.35,n+.07);r=.75}
      else if(look=='crate')w(-.3,0,-.25,.3,.45,.25);
      else if(look=='toolbox'){c([.7,.22,.16],-.24,0,-.12,.24,.2,.12);c([.25,.25,.27],-.1,.2,-.02,.1,.26,.02)}
      else if(look=='parcel'){c([.72,.55,.36],-.2,0,-.14,.2,.22,.14);c([.85,.8,.7],-.205,.0,-.02,.205,.225,.02)}
      else if(look=='radio'){c([.42,.25,.16],-.2,0,-.08,.2,.24,.08);c([.85,.78,.6],-.17,.05,.08,.03,.19,.085);tube(a(.15,.24,0),a(.24,.55,0),.006,'gutter',.1,3)}
      else if(look=='kettle'){for(let i=0;i<8;i++){const e=i/8*2*PI,g=(i+1)/8*2*PI;pure([.75,.78,.78],()=>{quad(0,a(.12*cos(e),0,.12*sin(e)),a(.12*cos(g),0,.12*sin(g)),a(.09*cos(g),.17,.09*sin(g)),a(.09*cos(e),.17,.09*sin(e)),[.1,.1,.2,.2]);quad(0,a(.09*cos(e),.17,.09*sin(e)),a(.09*cos(g),.17,.09*sin(g)),a(0,.21,0),a(0,.21,0),[.1,.1,.2,.2])})}tube(a(.1,.08,0),a(.2,.17,0),.018,'gutter',.1,4);tube(a(-.08,.2,0),a(.08,.2,0),.01,'cable',.1,3)}
      else if(look=='kite'){pure([.9,.3,.22],()=>quad(0,a(-.35,.5,0),a(0,.05,.05),a(.35,.5,0),a(0,.95,-.05),[.1,.1,.3,.3]));tube(a(0,.05,.05),a(0,.95,-.05),.01,'gutter',.2,3)}
      else if(own_)r=0; // every flat has its bed already
      else if(look=='bed'){w(-.95,0,-.4,.95,.32,.4);c([.35,.5,.6],-.92,.32,-.38,.92,.47,.38);c([.95,.92,.85],-.85,.47,-.3,-.45,.58,.3);r=0}
      else if(look=='cat'){const t=[.82,.55,.3];c(t,-.09,.1,-.18,.09,.27,.16);c(t,-.075,.24,.12,.075,.38,.27);for(const u of[-.07,.04])c(t,u,.38,.17,u+.03,.44,.21);for(const u of[-.08,.04])for(const n of[-.15,.09])c(t,u,0,n,u+.04,.12,n+.04);for(const u of[-.045,.025])c([.1,.1,.1],u,.31,.27,u+.02,.335,.275);tube(a(0,.24,-.17),a(.03,.5,-.27),.02,'cable',.1,4)}
      if(r&&!['radio','kettle','parcel','letterbox','fusebox','notice','shrine','cat'].includes(look))addC(s.x-r*.8,s.z-r*.8,s.x+r*.8,s.z+r*.8,s.y,s.y+1.2);
      own=null;rm=-1;const ls=lights.splice(n0);for(const l of ls)gridL(l,true);const g=bake(batch);batch=null;group.add(g);return{g,pos:s,ls}}}}
