// Walled-city generator. Everything is laid out on a grid of cells; facades, rooms and clutter are real geometry
// textured from the painted sheets, with light baked into the vertices.
import * as T from 'three';
const {sin,cos,PI,abs,min,max,hypot,floor}=Math;
export const C=2.8, H=2.8, N=32;
const DIR=[[1,0],[-1,0],[0,1],[0,-1]];
export const SIGNS={h:[['茶室','Tea house'],['牙醫','Dentist'],['粉麵','Noodles'],['藥房','Pharmacy'],['理髮','Barber'],['雜貨','Grocer'],['魚蛋','Fish balls'],['跌打','Bonesetter'],['當舖','Pawnshop'],['旅館','Guesthouse'],['五金','Hardware'],['裁縫','Tailor'],['燒臘','Roast meats'],['鐘錶','Clocks'],['麻雀','Mahjong'],['電器','Electrics']],
  v:['龍城茶室','平安旅館','牙科診所','金魚粉麵','永發五金','百草藥房','夜光麻雀','九記燒臘','紅星理髮','長樂當舖']};
const NEON=['#ff5a3c','#38e0cf','#ffb13b','#ff4f9a','#7cd7ff','#c8f25a'];
const hex=h=>{const n=parseInt(h.slice(1),16);return[(n>>16)/255,(n>>8&255)/255,(n&255)/255]};
export const rng=s=>{s=(s*2654435761>>>0)%2147483646+1;const f=()=>(s=s*48271%2147483647)/2147483647;f.r=(a,b)=>a+(b-a)*f();f.i=(a,b)=>floor(f.r(a,b+1));f.p=a=>a[floor(f()*a.length)];f.c=p=>f()<p;return f};

export async function signTexture(){
  const c=document.createElement('canvas');c.width=c.height=1024;const x=c.getContext('2d');
  const all=[...new Set((SIGNS.h.map(s=>s[0]).join('')+SIGNS.v.join('')))].join('');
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
  const t=new T.CanvasTexture(c);t.flipY=false;t.colorSpace=T.NoColorSpace;return t}

export function generate(seed,mats){
  const R=rng(seed),solid=new Uint8Array(N*N).fill(1),cover=new Uint8Array(N*N),blk=new Int16Array(N*N).fill(-1),room=new Int16Array(N*N).fill(-1);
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
  blocks.forEach((b,i)=>{info.push({h:R.i(6,10),t:R.p(PAL),sk:R.c(.5)});for(let z=b[1];z<b[3];z++)for(let x=b[0];x<b[2];x++)blk[I(x,z)]=i});info.push({h:11,t:PAL[0],sk:false});
  const B=(x,z)=>info[inb(x,z)&&blk[I(x,z)]>=0?blk[I(x,z)]:info.length-1];
  const inSq=(x,z)=>x>=sq[0]-1&&x<=sq[2]&&z>=sq[1]-1&&z<=sq[3];
  // upper floors that bridge the alley and turn it into a tunnel
  for(let z=2;z<N-2;z++)for(let x=2;x<N-2;x++){const i=I(x,z);if(solid[i]||inSq(x,z))continue;const ns=solid[I(x,z-1)]&&solid[I(x,z+1)],ew=solid[I(x-1,z)]&&solid[I(x+1,z)];
    if((ns||ew)&&((x*7+z*13+seed)%9<2||(cover[i-1]&&R.c(.4))||(cover[i-N]&&R.c(.4))))cover[i]=1}
  const isS=(x,z,f)=>!inb(x,z)||(f<0?true:solid[I(x,z)]?f<B(x,z).h:cover[I(x,z)]?f>=1&&f<4+((x+z)%3):false);

  /* ---- geometry batches, one per chunk and material */
  const CH=8,batch=new Map(),lights=[];let rm=-1,tint=[1,1,1],glow=0,col=[];
  const bat=(mt,x,z)=>{const k=mt+','+floor(x/C/CH)+','+floor(z/C/CH);let b=batch.get(k);if(!b)batch.set(k,b={mt,p:[],n:[],u:[],t:[],g:[],r:[],ix:[]});return b};
  const quad=(mt,a,b,c,d,uv,sub=1,sv=sub)=>{ // a bottom-left, b bottom-right, c top-right, d top-left
    const g=bat(mt,(a[0]+c[0])/2,(a[2]+c[2])/2),e=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],f=[d[0]-a[0],d[1]-a[1],d[2]-a[2]];
    let n=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]],l=hypot(...n)||1;n=n.map(v=>v/l);const s=g.p.length/3;
    for(let j=0;j<=sv;j++)for(let i=0;i<=sub;i++){const u=i/sub,v=j/sv;for(let k=0;k<3;k++)g.p.push((a[k]*(1-u)+b[k]*u)*(1-v)+(d[k]*(1-u)+c[k]*u)*v);g.n.push(...n);g.u.push(uv[0]+(uv[2]-uv[0])*u,uv[3]+(uv[1]-uv[3])*v);g.t.push(...tint);g.g.push(glow);g.r.push(rm)}
    for(let j=0;j<sv;j++)for(let i=0;i<sub;i++){const o=s+j*(sub+1)+i;g.ix.push(o,o+1,o+sub+1,o+1,o+sub+2,o+sub+1)}};
  const A=(x0,y0,x1,y1)=>[(x0+.6)/2048,(y0+.6)/2048,(x1-.6)/2048,(y1-.6)/2048], tile=(t,b)=>A(t%4*256+b[0],(t>>2)*256+b[1],t%4*256+b[2],(t>>2)*256+b[3]);
  const LIT={0:0,1:1,2:2,3:3,4:4,5:5,12:6,13:7},lit=(t,b)=>{const k=LIT[t],x=1152+k%4*224,y=1024+(k>>2)*224,s=.875;return A(x+b[0]*s,y+b[1]*s,x+b[2]*s,y+b[3]*s)};
  const Pr=(x0,y0,x1,y1)=>A(x0,1024+y0,x1,1024+y1), Tr=(y0,y1,len,o=0)=>[o,y0/1024,o+len,y1/1024];
  const TR={pipe:[29,99],cable:[146,242],ledge:[260,380],rail:[394,510],tin:[522,626],mosaic:[644,766],wood:[790,876],gutter:[936,1004]}, tr=(k,len,o=0)=>Tr(...TR[k],len,o);
  const IN={floor:[1026,2,1534,508],paper:[1540,2,2046,508],green:[1026,516,1534,1022],ceil:[1540,518,2046,1022]};
  // local frame on a wall: u to the right as you face it, v up, n outward
  function frame(cx,cz,d){const[nx,nz]=DIR[d],ux=nz,uz=-nx,ox=(cx+.5)*C+nx*C/2-ux*C/2,oz=(cz+.5)*C+nz*C/2-uz*C/2;return{at:(u,v,n)=>[ox+ux*u+nx*n,v,oz+uz*u+nz*n],nx,nz,ux,uz,ox,oz}}
  const pan=(F,mt,u0,v0,u1,v1,n,uv,s,t)=>quad(mt,F.at(u0,v0,n),F.at(u1,v0,n),F.at(u1,v1,n),F.at(u0,v1,n),uv,s,t);
  const wuv=(F,u0,v0,u1,v1)=>{const o=(F.ox*F.ux+F.oz*F.uz);return[(o+u0)/4.4+tint[2]*7,-v1/4.4,(o+u1)/4.4+tint[2]*7,-v0/4.4]};
  const wall=(F,u0,v0,u1,v1,n=0,s=1,t=1)=>pan(F,0,u0,v0,u1,v1,n,wuv(F,u0,v0,u1,v1),s,t);
  // box: front face plus sides, top and bottom
  const box=(F,mt,u0,v0,n0,u1,v1,n1,uv,us=uv,ut=us)=>{const a=F.at;pan(F,mt,u0,v0,u1,v1,n1,uv);
    quad(mt,a(u0,v0,n0),a(u0,v0,n1),a(u0,v1,n1),a(u0,v1,n0),us);quad(mt,a(u1,v0,n1),a(u1,v0,n0),a(u1,v1,n0),a(u1,v1,n1),us);
    quad(mt,a(u0,v1,n1),a(u1,v1,n1),a(u1,v1,n0),a(u0,v1,n0),ut);quad(mt,a(u0,v0,n0),a(u1,v0,n0),a(u1,v0,n1),a(u0,v0,n1),ut)};
  const wb=(F,u0,v0,n0,u1,v1,n1)=>box(F,0,u0,v0,n0,u1,v1,n1,wuv(F,u0,v0,u1,v1),wuv(F,0,v0,n1-n0,v1),wuv(F,u0,0,u1,n1-n0));
  const tube=(p,q,r,k,len,n=6)=>{const d=[q[0]-p[0],q[1]-p[1],q[2]-p[2]],l=hypot(...d);const up=abs(d[1])>l*.7?[1,0,0]:[0,1,0];let a=[d[1]*up[2]-d[2]*up[1],d[2]*up[0]-d[0]*up[2],d[0]*up[1]-d[1]*up[0]],al=hypot(...a);a=a.map(v=>v/al);const b=[(d[1]*a[2]-d[2]*a[1])/l,(d[2]*a[0]-d[0]*a[2])/l,(d[0]*a[1]-d[1]*a[0])/l],y=TR[k];
    for(let i=0;i<n;i++){const s=i/n*2*PI,t=(i+1)/n*2*PI,o=w=>[0,1,2].map(j=>(a[j]*cos(w)+b[j]*sin(w))*r),e=o(s),f=o(t),v0=y[0]+(y[1]-y[0])*abs(1-i/n*2),v1=y[0]+(y[1]-y[0])*abs(1-(i+1)/n*2);
      const P=(c,o)=>[c[0]+o[0],c[1]+o[1],c[2]+o[2]];quad(2,P(p,e),P(q,e),P(q,f),P(p,f),[0,v1/1024,len??l/2.2,v0/1024])}};
  const withT=(t,f)=>{const o=tint;tint=t.map((v,i)=>v*o[i]);f();tint=o},pure=(t,f)=>{const o=tint;tint=t;f();tint=o},lum=(g,f)=>{const o=glow;glow=g;f();glow=o};
  const light=(p,c,r,k=1)=>lights.push({p,c:c.map(v=>v*k),r,room:rm});
  const bulb=(p,c)=>{const F={at:(u,v,n)=>[p[0]+u,p[1]+v,p[2]+n]};pure(c.map(v=>.6+v*.5),()=>lum(1.6,()=>box(F,0,-.05,-.07,-.05,.05,.07,.05,[.4,.4,.42,.42])))};

  /* ---- colliders */
  const cols=new Map(),addC=(x0,z0,x1,z1)=>{if(x0>x1)[x0,x1]=[x1,x0];if(z0>z1)[z0,z1]=[z1,z0];for(let i=floor(x0/C);i<=floor(x1/C);i++)for(let j=floor(z0/C);j<=floor(z1/C);j++){const k=j*N+i;(cols.get(k)||cols.set(k,[]).get(k)).push([x0,z0,x1,z1])}};
  const colF=(F,u0,n0,u1,n1)=>{const a=F.at(u0,0,n0),b=F.at(u1,0,n1);addC(a[0],a[2],b[0],b[2])};

  /* ---- facade parts */
  const hole=(F,y,u0,v0,u1,v1,dp)=>{wall(F,0,y,u0,y+H,0,1,2);wall(F,u1,y,C,y+H,0,1,2);wall(F,u0,y,u1,y+v0);wall(F,u0,y+v1,u1,y+H);const a=F.at,r=wuv(F,0,0,dp,v1-v0);withT([.7,.7,.7],()=>{
    quad(0,a(u0,y+v0,0),a(u0,y+v0,-dp),a(u0,y+v1,-dp),a(u0,y+v1,0),r);quad(0,a(u1,y+v0,-dp),a(u1,y+v0,0),a(u1,y+v1,0),a(u1,y+v1,-dp),r);quad(0,a(u0,y+v0,0),a(u1,y+v0,0),a(u1,y+v0,-dp),a(u0,y+v0,-dp),r);quad(0,a(u0,y+v1,-dp),a(u1,y+v1,-dp),a(u1,y+v1,0),a(u0,y+v1,0),r)})};
  const W=[[0,[80,45,176,208],1.0,1.62],[2,[80,58,176,212],1.05,1.6],[3,[66,48,188,200],1.3,1.5]];
  const win=(F,y,k,on,u=C/2)=>{const[t,b,w,h]=W[k],u0=u-w/2,u1=u+w/2,v0=.72;hole(F,y,u0,v0,u1,v0+h,.16);
    lum(on?.95:0,()=>pan(F,1,u0,y+v0,u1,y+v0+h,-.16,on?lit(t,b):tile(t,b)));
    if(k==0){const s=tile(0,[24,45,76,207]),s2=tile(0,[180,45,232,207]);if(R.c(.75)){box(F,1,u0-.52,y+v0,0,u0-.02,y+v0+h,.05,s);box(F,1,u1+.02,y+v0,0,u1+.52,y+v0+h,.05,s2)}box(F,1,u0-.15,y+v0-.13,0,u1+.15,y+v0,.16,tile(0,[62,208,194,224]))}
    if(k==1){box(F,1,u0-.2,y+v0+h,0,u1+.2,y+v0+h+.2,.16,tile(2,[48,20,208,50]));box(F,1,u0-.2,y+v0-.14,0,u1+.2,y+v0,.15,tile(2,[54,216,208,236]))}};
  const ac=(F,y,u,n=0)=>{box(F,1,u,y,n+.05,u+.78,y+.56,n+.36,Pr(72,50,248,182),Pr(400,52,472,180))};
  const cage=(F,y,on)=>{const dp=R.r(.55,.75),u0=.32,u1=C-.32,v0=.5,v1=2.25,a=F.at;win(F,y,1,on);
    box(F,2,u0,y+v0-.13,0,u1,y+v0,dp,tr('ledge',1.1),tr('ledge',.3));const hh=(v1-v0)/2;
    for(let k=0;k<2;k++){const y0=y+v0+k*hh,y1=y0+hh;pan(F,2,u0,y0,u1,y1,dp,tr('rail',.5));quad(2,a(u0,y0,0),a(u0,y0,dp),a(u0,y1,dp),a(u0,y1,0),tr('rail',.168));quad(2,a(u1,y0,dp),a(u1,y0,0),a(u1,y1,0),a(u1,y1,dp),tr('rail',.168))}
    quad(2,a(u0-.12,y+v1-.04,dp+.15),a(u1+.12,y+v1-.04,dp+.15),a(u1+.12,y+v1+.22,0),a(u0-.12,y+v1+.22,0),tr('tin',1.1));
    if(R.c(.4))ac(F,y+v0,u0+.1,dp-.42);if(R.c(.5))pure(R.p([[.8,.3,.25],[.3,.55,.6],[.9,.8,.55],[.5,.6,.4]]),()=>pan(F,0,u1-.8,y+v0+.75,u1-.15,y+v1-.15,dp-.12,[.1,.1,.35,.5]))};
  const bump=(F,y,on)=>{const dp=R.r(.55,.85),u0=.2,u1=C-.2,a=F.at;wall(F,0,y,C,y+H);withT(R.p([[.8,.95,.95],[1,.85,.75],[.9,.9,.8]]),()=>{
    if(R.c(.5)){const h=(H-.55)/2;for(let k=0;k<2;k++){pan(F,2,u0,y+.25+k*h,u1,y+.25+k*h+h,dp,tr('tin',1));quad(2,a(u0,y+.25+k*h,0),a(u0,y+.25+k*h,dp),a(u0,y+.25+k*h+h,dp),a(u0,y+.25+k*h+h,0),tr('tin',.3));quad(2,a(u1,y+.25+k*h,dp),a(u1,y+.25+k*h,0),a(u1,y+.25+k*h+h,0),a(u1,y+.25+k*h+h,dp),tr('tin',.3))}}else wb(F,u0,y+.25,0,u1,y+H-.3,dp)});
    lum(on?.95:0,()=>box(F,1,.75,y+.85,dp,2.05,y+2.1,dp+.04,on?lit(3,[66,48,188,200]):tile(3,[66,48,188,200])));
    box(F,2,u0-.05,y+.12,0,u1+.05,y+.26,dp+.05,tr('wood',1),tr('wood',.3));quad(2,a(u0-.1,y+H-.34,dp+.18),a(u1+.1,y+H-.34,dp+.18),a(u1+.1,y+H-.1,0),a(u0-.1,y+H-.1,0),tr('tin',1.2))};
  const awning=(F,y,w=.95)=>{const a=F.at;withT(R.p([[1,1,1],[1.1,.8,.7],[.8,1,1]]),()=>quad(2,a(.1,y-.28,w),a(C-.1,y-.28,w),a(C-.1,y,0),a(.1,y,0),tr('tin',1.3,R())));for(const u of[.2,C-.2])tube(a(u,y-.5,0),a(u,y-.27,w-.06),.018,'gutter',.3,4)};
  const hsign=(F,y,i,u0=.3,u1=C-.3)=>{const X=i%4*256,Y=(i>>2)*100,uv=[(X+2)/1024,(Y+2)/1024,(X+254)/1024,(Y+98)/1024],h=(u1-u0)*.39;pure([1,1,1],()=>lum(1.25,()=>pan(F,4,u0,y,u1,y+h,.2,uv)));box(F,2,u0,y,0,u1,y+h,.19,tr('wood',1),tr('wood',.1));light(F.at(C/2,y+.1,.95),hex(NEON[i%6]),5.2,.95)};
  const vsign=(F,y,i,u)=>{const uv=[(i*100+2)/1024,514/1024,(i*100+98)/1024,910/1024],n0=.28,n1=.98,h=2.7,a=F.at;pure([1,1,1],()=>lum(1.3,()=>{quad(4,a(u-.06,y,n0),a(u-.06,y,n1),a(u-.06,y+h,n1),a(u-.06,y+h,n0),uv);quad(4,a(u+.06,y,n1),a(u+.06,y,n0),a(u+.06,y+h,n0),a(u+.06,y+h,n1),uv)}));
    for(const v of[y+.25,y+h-.25])tube(a(u,v,0),a(u,v,n0),.03,'pipe',.3,4);quad(2,a(u-.06,y,n1),a(u+.06,y,n1),a(u+.06,y+h,n1),a(u-.06,y+h,n1),tr('wood',.05));light(a(u,y+h*.4,.7),hex(NEON[i%6]),6,1)};

  /* ---- props that stand on the ground: local box around x,z */
  const L=(x,z,r=0)=>{const c=cos(r),s=sin(r);return{at:(u,v,n)=>[x+c*u+s*n,v,z-s*u+c*n],ox:x,oz:z,ux:1,uz:0}};
  const stool=(x,z,r,y=0)=>{const F=L(x,z,r),a=F.at,uv=Pr(94,470,238,622),w=.15,b=.19;pure([1,1,1],()=>{box(F,1,-w,y+.40,-w,w,y+.44,w,Pr(120,462,212,474));for(let k=0;k<4;k++){const c=cos(k*PI/2),s=sin(k*PI/2),p=(u,v,n)=>a(c*u+s*n,v,-s*u+c*n);quad(1,p(-b,y,b),p(b,y,b),p(w,y+.42,w),p(-w,y+.42,w),uv)}})};
  const gas=(x,z)=>{const F=L(x,z,R()*6),a=F.at,uv=Pr(948,492,1044,626);pure([1,1,1],()=>{for(let i=0;i<8;i++){const s=i/8*2*PI,t=(i+1)/8*2*PI,e=(uv[2]-uv[0]),u0=uv[0]+e*abs(1-i/4),u1=uv[0]+e*abs(1-(i+1)/4);quad(1,a(.16*cos(s),0,.16*sin(s)),a(.16*cos(t),0,.16*sin(t)),a(.16*cos(t),.5,.16*sin(t)),a(.16*cos(s),.5,.16*sin(s)),[u0,uv[1],u1,uv[3]]);quad(1,a(.16*cos(s),.5,.16*sin(s)),a(.16*cos(t),.5,.16*sin(t)),a(.07*cos(t),.57,.07*sin(t)),a(.07*cos(s),.57,.07*sin(s)),Pr(980,500,1010,520))}for(let k=0;k<2;k++){const c=k?0:.09,s=k?.09:0;quad(1,a(-c,.55,-s),a(c,.55,s),a(c,.72,s),a(-c,.72,-s),Pr(968,450,1026,496))}});addC(x-.15,z-.15,x+.15,z+.15)};
  const cart=(x,z,r)=>{const F=L(x,z,r),a=F.at;pure([1,1,1],()=>{box(F,1,-.8,.32,-.35,.8,.9,.35,Pr(658,772,804,824),Pr(966,772,1028,824));box(F,1,.05,.9,-.25,.6,1.3,.2,Pr(742,726,790,766));box(F,1,-.65,.9,-.2,-.2,1.08,.2,Pr(670,748,712,766));
    for(const u of[-.72,.72])for(const n of[-.32,.32])tube(a(u,.9,n),a(u,2.0,n),.022,'pipe',.4,4);for(const s of[-1,1])quad(1,a(-.95*1,1.92,s*.6),a(.95,1.92,s*.6),a(.95,2.25,0),a(-.95,2.25,0),Pr(650,664,812,700));
    for(const n of[-.38,.38]){quad(1,a(-.66,0,n),a(-.12,0,n),a(-.12,.54,n),a(-.66,.54,n),Pr(669,795,719,845))}});const p=a(-.3,1.75,0);bulb(p,[1,.75,.4]);light(p,[1,.68,.34],6,1.25);const e=a(-.8,0,-.4),f=a(.8,0,.4);addC(e[0],e[2],f[0],f[2])};
  const crate=(x,z,s,r=0,y=0)=>{const F=L(x,z,r);withT(R.p([[1,1,1],[.7,.95,.95],[1,.8,.65]]),()=>box(F,2,-s,y,-s,s,y+s*1.3,s,tr('wood',.22,.2)));if(!y)addC(x-s,z-s,x+s,z+s)};
  const tank=(x,y,z)=>{const F=L(x,z),a=F.at,uv=Pr(948,56,1046,158);for(let i=0;i<8;i++){const s=i/8*2*PI,t=(i+1)/8*2*PI,e=uv[2]-uv[0];quad(1,a(.7*cos(s),y+.7,.7*sin(s)),a(.7*cos(t),y+.7,.7*sin(t)),a(.7*cos(t),y+2.1,.7*sin(t)),a(.7*cos(s),y+2.1,.7*sin(s)),[uv[0]+e*abs(1-i/4),uv[1],uv[0]+e*abs(1-(i+1)/4),uv[3]])}};

  /* ---- rooms: every one has a working doorway */
  const rooms=[];
  const LEAF=[[6,[74,40,182,240]],[7,[72,38,186,240]],[8,[74,42,182,240]],[9,[74,46,182,234]]];
  function makeRoom(F,cx,cz,d,depth,bi){
    const id=rooms.length,kind=R.p(['flat','flat','shop','shop','tea','clinic','workshop']),dl=.85,dr=1.95,dh=2.14,D=depth*C-.12,hh=2.52,w0=.1,w1=C-.1,a=F.at;
    const sg=kind=='flat'?-1:kind=='tea'?R.p([0,2,6,12]):kind=='clinic'?R.p([1,3,7]):kind=='workshop'?R.p([10,11,13,15]):R.p([4,5,8,9,14]);
    rooms.push({id,kind,sign:sg,F,D,door:[a((dl+dr)/2,0,0)[0],a((dl+dr)/2,0,0)[2]],nx:F.nx,nz:F.nz,cells:Array.from({length:depth},(_,k)=>I(cx-DIR[d][0]*k,cz-DIR[d][1]*k))});
    // outside
    tint=info[bi].t;wall(F,0,0,dl,H,0,1,2);wall(F,dr,0,C,H,0,1,2);wall(F,dl,dh,dr,H);
    withT(R.p([[1,1,1],[.7,.95,.95],[1,.75,.65]]),()=>{box(F,2,dl-.1,0,-.14,dl,dh,.06,[0,.8,.05,.85]);box(F,2,dr,0,-.14,dr+.1,dh,.06,[0,.8,.05,.85]);box(F,2,dl-.12,dh,-.14,dr+.12,dh+.13,.09,tr('wood',.5))});
    if(info[bi].sk)for(const[u0,u1]of[[0,dl-.1],[dr+.1,C]])pan(F,2,u0,0,u1,.42,.012,tr('mosaic',(u1-u0)/3.4));
    if(sg>=0){hsign(F,2.36,sg);if(R.c(.5))awning(F,H+.45)}else{if(R.c(.4))awning(F,2.75,.7);const p=a(dr+.35,2.2,.16);bulb(p,[1,.7,.35]);light(a(dr+.35,2.2,.4),[1,.62,.3],4.2,.8)}
    quad(2,a(dl,.006,.03),a(dr,.006,.03),a(dr,.006,-.13),a(dl,.006,-.13),tr('wood',.45));
    // inside
    rm=id;const green=kind=='clinic'||kind=='workshop'||R.c(.35),wu=green?IN.green:IN.paper;tint=[1,1,1];
    const wl=(p,q)=>quad(1,p,q,[q[0],hh,q[2]],[p[0],hh,p[2]],A(...wu),3,3);
    for(let k=0;k<depth;k++){const n0=-.12-k*(D-.12)/depth,n1=-.12-(k+1)*(D-.12)/depth;wl(a(w0,0,n0),a(w0,0,n1));wl(a(w1,0,n1),a(w1,0,n0));
      quad(1,a(w0,.005,n0),a(w1,.005,n0),a(w1,.005,n1),a(w0,.005,n1),A(...IN.floor),3,3);quad(1,a(w0,hh,n1),a(w1,hh,n1),a(w1,hh,n0),a(w0,hh,n0),A(...IN.ceil),3,3)}
    wl(a(w0,0,-D),a(w1,0,-D));{const p=(u0,v0,u1,v1)=>quad(1,a(u1,v0,-.13),a(u0,v0,-.13),a(u0,v1,-.13),a(u1,v1,-.13),A(wu[0]+u0/C*500,wu[3]-v1/hh*500,wu[0]+u1/C*500,wu[3]-v0/hh*500),1,2);p(w0,0,dl,hh);p(dr,0,w1,hh);p(dl,dh,dr,hh)}
    const lf=R.p(LEAF);{const u=dl+.03;box({...F,at:(u_,v,n)=>a(u-n,v,-.14-u_)},1,0,.02,0,1.05,dh-.02,.04,tile(lf[0],lf[1]))}
    const lp=a(C/2,hh-.35,-D*.55),lc=kind=='clinic'?[.75,.95,1]:R.p([[1,.72,.4],[1,.78,.5],[1,.6,.36]]);tube(a(C/2,hh,-D*.55),[lp[0],lp[1]+.05,lp[2]],.01,'cable',.1,3);bulb(lp,lc);light(lp,lc,6.5,1.35);light(a(C/2,1.4,-D*.25),lc,4,.4);
    // furniture; u across, n into the room is negative
    const col=(u0,n0,u1,n1)=>colF(F,u0,n0,u1,n1),wood=(u0,v0,n0,u1,v1,n1,t=[1,1,1])=>pure(t,()=>box(F,2,u0,v0,n0,u1,v1,n1,tr('wood',abs(u1-u0)/2+.05,R()),tr('wood',abs(n1-n0)/2+.05,R())));
    const goods=(u0,u1,v,n0,n1)=>{for(let u=u0+.03;u<u1-.12;){const w=R.r(.08,.2),h=R.r(.1,.26);pure(R.p([[.85,.3,.22],[.95,.72,.3],[.3,.6,.6],[.9,.85,.7],[.4,.5,.3],[.75,.5,.6]]),()=>box(F,0,u,v,n0,u+w,v+h,n1,[.2,.2,.35,.35]));u+=w+R.r(.01,.06)}};
    const shelf=(u0,u1,n)=>{for(const v of[.05,.62,1.18,1.72]){wood(u0,v,n,u1,v+.04,n+.32);if(v>.05||R.c(.6))goods(u0,u1,v+.04,n+.04,n+.26)}for(const u of[u0,u1-.04])wood(u,0,n,u+.04,2.05,n+.32);col(u0,n,u1,n+.32)};
    const poster=(u,v,i)=>{const X=(i%10)*100;pure([.9,.85,.8],()=>quad(4,a(w0+.012,v,-u),a(w0+.012,v,-u-.28),a(w0+.012,v+1.0,-u-.28),a(w0+.012,v+1.0,-u),[(X+2)/1024,514/1024,(X+98)/1024,910/1024]))};
    const table=(u0,n0,u1,n1,h=.74)=>{wood(u0,h-.05,n0,u1,h,n1);for(const u of[u0+.04,u1-.1])for(const n of[n0+.04,n1-.1])wood(u,0,n,u+.06,h-.05,n+.06);col(u0,n0,u1,n1)};
    const st=(u,n)=>{const p=a(u,0,n);stool(p[0],p[2],R()*3)};
    if(kind=='flat'){const n=-D+.02,b=R.p([[.75,.3,.28],[.3,.5,.55],[.8,.7,.45],[.45,.5,.6]]);wood(.14,.0,n,2.05,.34,n+.95);pure(b,()=>box(F,0,.16,.34,n+.02,2.03,.5,n+.93,[.1,.1,.8,.2],[.1,.1,.4,.2],[.1,.1,.8,.5]));pure([.95,.92,.85],()=>box(F,0,.2,.5,n+.15,.6,.62,n+.8,[.3,.3,.4,.35]));col(.12,n,2.07,n+.97);
      wood(2.12,0,n,2.66,1.9,n+.5,[.8,.7,.65]);col(2.12,n,2.66,n+.5);if(depth>1){table(1.95,-2.6,2.66,-1.6);st(1.65,-2.1);pure([.35,.33,.34],()=>box(F,0,2.1,.74,-2.5,2.55,1.12,-2.05,[.1,.1,.2,.2]));pure([.7,.9,1],()=>lum(1.2,()=>quad(0,a(2.09,.79,-2.1),a(2.09,.79,-2.45),a(2.09,1.07,-2.45),a(2.09,1.07,-2.1),[.4,.1,.5,.2])));light(a(1.8,1,-2.3),[.45,.7,1],2.4,.7);poster(1.4,.9,R.i(0,9))}}
    else if(kind=='tea'){const n=-D+.9;pure([1,1,1],()=>box(F,2,.12,0,n-.02,1.9,.95,n+.4,tr('mosaic',.6),tr('mosaic',.15),tr('wood',.6)));col(.1,n-.02,1.9,n+.4);shelf(.3,2.5,-D+.02);if(depth>1){table(1.9,-2.3,2.62,-1.55);st(1.62,-1.9);table(.2,-2.95,.9,-2.2);st(1.1,-2.6)}else st(2.3,-1.0);poster(1.3,1,R.i(0,9));rooms[id].keep=[1.3,n-.32]}
    else if(kind=='clinic'){wood(1.1,.42,-D+.6,1.75,.52,-D+1.9,[.5,.85,.85]);wood(1.2,0,-D+.9,1.6,.42,-D+1.5,[.7,.75,.8]);wood(1.1,.5,-D+.55,1.75,1.15,-D+.68,[.5,.85,.85]);col(1.05,-D+.5,1.8,-D+1.95);shelf(1.95,2.68,-D+.02);const p=a(1.95,1.8,-D+1.3);bulb(p,[.85,.95,1]);light(p,[.7,.9,1],2.5,.7);poster(1.2,1,2);if(depth>1)rooms[id].keep=[.6,-D+1.4]}
    else{pure([1,1,1],()=>box(F,1,.7,0,-D+1.05,2.68,.92,-D+1.45,tile(12,[14,150,240,216]),tr('wood',.2),tile(12,[38,36,212,62])));col(.7,-D+1.05,2.7,-D+1.45);goods(1.5,2.6,.92,-D+1.1,-D+1.35);shelf(.14,2.66,-D+.02);if(depth>1){const n=-2.4;for(const v of[.3,.8,1.3]){pure([1,1,1],()=>box({...F,at:(u,v_,n_)=>a(w1-n_,v_,n-u+.6)},2,0,v,0,1.2,v+.04,.3,tr('wood',.5)))}col(w1-.3,n-.6,w1,n+.6);poster(1.5,.95,R.i(0,9))}rooms[id].keep=[1.7,-D+.72]}
    if(R.c(.4)){const p=a(.32,0,-.42-R()*.2);pure([.75,.25,.2],()=>lum(.9,()=>box(L(p[0],p[2]),0,-.1,0,-.1,.1,.22,.1,[.1,.1,.2,.2])));light([p[0],.4,p[2]],[1,.18,.12],1.8,.8)}
    rm=-1;light(a((dl+dr)/2,1.2,.7),lc,3,.5);
    // walls of the room
    colF(F,0,-.14,dl,0);colF(F,dr,-.14,C,0);colF(F,0,-D-.12,w0,0);colF(F,w1,-D-.12,C,0);colF(F,0,-D-.12,C,-D);colF(F,dl,-1.2,dl+.09,-.14);
  }
  /* ---- walk every exposed face of the city */
  const roomAt=(x,z,d)=>{const[a,b]=DIR[d];let n=0;while(n<2){const X=x-a*n,Z=z-b*n;if(X<1||Z<1||X>N-2||Z>N-2||!solid[I(X,Z)]||room[I(X,Z)]>=0||(n&&DIR.some(([p,q])=>!solid[I(X+p,Z+q)]&&0)))break;n++}return n};
  const order=[];for(let z=0;z<N;z++)for(let x=0;x<N;x++)for(let d=0;d<4;d++)order.push([x,z,d]);
  const ground=new Map();
  for(const[x,z,d]of[...order].sort((a,b)=>((a[0]*31+a[1]*17+a[2]*7+seed)%97)-((b[0]*31+b[1]*17+b[2]*7+seed)%97))){const[a,b]=DIR[d];if(!solid[I(x,z)]||!inb(x+a,z+b)||solid[I(x+a,z+b)])continue;const n=roomAt(x,z,d);if(n&&R.c(inSq(x+a,z+b)?.8:.4)){const id=rooms.length+ground.size*0;for(let k=0;k<n;k++)room[I(x-a*k,z-b*k)]=ground.size;ground.set(x+','+z+','+d,n)}}
  const claimed=room.slice();room.fill(-1);
  for(const[x,z,d]of order){const s=I(x,z),[a,b]=DIR[d];if(!solid[s]&&!cover[s])continue;const bi=blk[s]>=0?blk[s]:info.length-1;let any=false;
    const F=frame(x,z,d),top=solid[s]?B(x,z).h:7,style=R();
    for(let f=0;f<top;f++){if(!isS(x,z,f)||isS(x+a,z+b,f))continue;const y=f*H;tint=info[bi].t;any=true;
      if(f==0){const n=ground.get(x+','+z+','+d);
        if(n){const id=rooms.length;for(let k=0;k<n;k++)room[I(x-a*k,z-b*k)]=id;makeRoom(F,x,z,d,n,bi);continue}
        const k=R();if(k<.2){const t=R.p([10,11]);wall(F,0,0,C,H,0,2,2);pan(F,1,.3,0,2.5,2.2,.02,tile(t,[36,52,222,244]));box(F,1,.2,2.12,0,2.6,2.5,.3,tile(t,[22,16,234,54]));if(R.c(.6))hsign(F,2.55,R.i(0,15),.5,2.3)}
        else if(k<.36){const t=R.p([12,13]),on=R.c(.6);wall(F,0,0,C,H,0,2,2);lum(on?.9:0,()=>box(F,1,.1,0,0,2.7,2.7,.1,on?lit(t,[4,16,250,250]):tile(t,[4,16,250,250]),tr('wood',.03)));if(on)light(F.at(C/2,1.3,.8),[1,.66,.32],4,.7);if(R.c(.5))awning(F,3)}
        else if(k<.46){wall(F,0,0,C,H,0,2,2);box(F,1,.85,.7,0,2.05,1.9,.14,tile(14,[36,36,220,222]),tile(14,[36,36,60,222]))}
        else if(k<.6){wall(F,0,0,C,H,0,2,2);box(F,1,.75,.9,0,1.95,2.15,.18,tile(15,[52,46,206,210]),tile(15,[60,60,90,200]));for(const u of[.95,1.2,1.6])tube(F.at(u,2.1,.07),F.at(u,H,.07),.03,'gutter',.3,5)}
        else if(k<.68&&!cover[I(x+a,z+b)]){wall(F,0,0,C,H,0,2,2);pure([1,1,1],()=>box(F,1,.7,.75,0,2.1,1.95,.25,Pr(70,670,262,826),Pr(402,672,456,826)))}
        else if(k<.86&&claimed[s]<0)win(F,0,2,R.c(.5));else wall(F,0,0,C,H,0,2,3);
        if(info[bi].sk)pan(F,2,0,0,C,.42,.012,tr('mosaic',.82));
      }else{const on=R.c(.42);if(f>=6){R.c(.35)?wall(F,0,y,C,y+H):(wall(F,0,y,C,y+H),lum(on?.95:0,()=>{const t=R.p([0,1,2,3]);const b=[[20,28,236,244],[40,12,220,240],[44,16,212,240],[50,30,206,216]][t];pan(F,1,.4,y+.3,2.4,y+2.35,.02,on?lit(t,b):tile(t,b))}))}
        else{const k=R();if(k<.2)win(F,y,0,on);else if(k<.38)win(F,y,1,on);else if(k<.5)win(F,y,2,on);else if(k<.73)cage(F,y,on);else if(k<.9)bump(F,y,on);else wall(F,0,y,C,y+H);
          if(R.c(.3))ac(F,y+.06,R.r(.05,1.9));
          if(f<4&&R.c(.13))vsign(F,y+R.r(-.2,.2),R.i(0,9),R.p([.12,C-.12]))}}
      if(f&&f%2==0)box(F,2,0,y-.12,0,C,y+.1,.09,tr('ledge',.9,x*.9+z*.9),tr('ledge',.05));
    }
    if(any&&solid[s]){ // plumbing runs the height of the building
      const y0=isS(x+a,z+b,0)?H:cover[I(x+a,z+b)]?-1:0;if(y0==0){if(style<.5)tube(F.at(.1,0,.1),F.at(.1,top*H,.1),.07,'pipe',top*1.0,6);if(style<.25){tube(F.at(.27,.3,.08),F.at(.27,top*H,.08),.045,'gutter',top*1.1,5)}if(style>.8)for(let f=0;f<4;f++)quad(2,F.at(C-.3,f*H,.03),F.at(C-.1,f*H,.03),F.at(C-.1,f*H+H,.03),F.at(C-.3,f*H+H,.03),tr('gutter',.05));}
      if(R.c(.45)){const y=R.r(2.9,3.3);tube(F.at(0,y,.14),F.at(C,y,.14),.05,'pipe',1.1,5)}}
  }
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
        else{for(let s=0;s<4;s++){const p=P(.1+s*.2),q2=P(.1+s*.2+.16),h=R.r(.45,.8);pure(R.p([[.95,.92,.86],[.75,.28,.25],[.35,.55,.62],[.92,.75,.42],[.5,.6,.45],[.6,.45,.6]]),()=>quad(0,[p[0]+.03,p[1]-h,p[2]+.03],[q2[0],q2[1]-h,q2[2]],q2,p,[.1,.1,.3,.4],1,2))}tube(P(0),P(1),.008,'cable',.2,3)}}}
    // clutter hugging the walls
    if(!inSq(x,z))DIR.forEach(([a,b],d)=>{if(cellFree(x+a,z+b)||room[I(x+a,z+b)]>=0||!R.c(.3))return;const u=R.r(-.9,.9),px=mx+a*(C/2-.28)+(b?u:0),pz=mz+b*(C/2-.28)+(a?u:0),k=R();if(k<.3)gas(px,pz);else if(k<.75){const s=R.r(.16,.24);crate(px,pz,s,0);if(R.c(.5))crate(px+R.r(-.04,.04),pz+R.r(-.04,.04),s*.85,R.r(-.3,.3),s*1.3)}else stool(px,pz,R()*3)});
  }
  { // the square
    const X=(sq[0]+sq[2])/2*C,Z=(sq[1]+sq[3])/2*C;cart(X-3.1,Z-1.4,.25);cart(X+3.4,Z+1.9,-2.6);for(const[a,b]of[[-3.9,.1],[-2.6,.1],[-3.2,.6],[3.1,.6],[4,.8]])stool(X+a,Z+b,a);
    const F=L(X-3.2,Z+1.6);pure([1,1,1],()=>{box(F,2,-.5,.68,-.4,.5,.73,.4,tr('wood',.5));for(const u of[-.42,.36])for(const n of[-.34,.28])box(F,2,u,0,n,u+.06,.68,n+.06,tr('wood',.04))});addC(X-3.7,Z+1.2,X-2.7,Z+2);stool(X-4,Z+1.6,1);stool(X-2.4,Z+1.8,2);gas(X+4.3,Z+2.6)}
  for(let k=0;k<26;k++){const[x,z]=R.p(open);const[a,b]=R.p(DIR);if(inb(x+a,z+b)&&solid[I(x+a,z+b)])tank((x+a+.5)*C,B(x+a,z+b).h*H,(z+b+.5)*C)}

  /* ---- bake light into vertices */
  const LG=new Map(),LC=4;for(const l of lights)for(let i=floor((l.p[0]-l.r)/LC);i<=floor((l.p[0]+l.r)/LC);i++)for(let j=floor((l.p[2]-l.r)/LC);j<=floor((l.p[2]+l.r)/LC);j++){const k=i*1000+j;(LG.get(k)||LG.set(k,[]).get(k)).push(l)}
  const none=[],near=(x,z)=>LG.get(floor(x/LC)*1000+floor(z/LC))||none;
  const amb=(y,ny,r,o)=>{if(r>=0){o[0]=.20;o[1]=.18;o[2]=.17;return}const h=min(1,y/24),k=.42+h*.95,s=.62+.38*ny;o[0]=(.27*s+.05)*k;o[1]=(.27*s+.03)*k;o[2]=(.40*s+.02)*k};
  const group=new T.Group();let verts=0;const am=[0,0,0];
  for(const b of batch.values()){const n=b.p.length/3,c=new Uint8Array(n*4);verts+=n;
    for(let i=0;i<n;i++){const x=b.p[i*3],y=b.p[i*3+1],z=b.p[i*3+2],nx=b.n[i*3],ny=b.n[i*3+1],nz=b.n[i*3+2],r=b.r[i];amb(y,ny,r,am);let[R_,G_,B_]=am;
      for(const l of near(x,z)){if(l.room!==r)continue;const dx=l.p[0]-x,dy=l.p[1]-y,dz=l.p[2]-z,d2=dx*dx+dy*dy+dz*dz,q=l.r*l.r;if(d2>=q)continue;const d=Math.sqrt(d2)||1,f=1-d2/q,w=abs(dx*nx+dy*ny+dz*nz)/d,s=(dx*nx+dy*ny+dz*nz)/d,k=f*f*(.3+.7*(s>0?s:w*.35));R_+=l.c[0]*k;G_+=l.c[1]*k;B_+=l.c[2]*k}
      const g=b.g[i];if(g){R_=max(R_,g);G_=max(G_,g);B_=max(B_,g)}
      if(r<0&&!g&&y<.5&&ny<.5){const o=.72+.28*y*2;R_*=o;G_*=o;B_*=o}
      const sh=v=>v>1?1+(v-1)*.55:v;c[i*4]=min(255,sh(R_)*b.t[i*3]*127);c[i*4+1]=min(255,sh(G_)*b.t[i*3+1]*127);c[i*4+2]=min(255,sh(B_)*b.t[i*3+2]*127);c[i*4+3]=255}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));g.setAttribute('uv',new T.Float32BufferAttribute(b.u,2));g.setAttribute('col',new T.BufferAttribute(c,4,true));g.setIndex(n>65535?new T.Uint32BufferAttribute(b.ix,1):new T.Uint16BufferAttribute(b.ix,1));g.computeBoundingSphere();const me=new T.Mesh(g,mats[b.mt]);me.matrixAutoUpdate=false;group.add(me)}

  const cellOf=(x,z)=>I(floor(x/C),floor(z/C));
  const region=(x,z)=>{const i=floor(x/C),j=floor(z/C);if(!inb(i,j))return -2;const k=I(i,j);if(!solid[k])return -1;const r=room[k];if(r<0)return -2;const q=rooms[r],n=(x-q.F.ox)*q.nx+(z-q.F.oz)*q.nz;return n<.03&&n>-q.D?r:-2};
  return{group,verts,lights,near,rooms,open,sq,solid,cover,room,cellFree,region,seed,
    spawn:[(sq[0]+sq[2])/2*C,(sq[1]+sq[3])/2*C],
    ambient(x,y,z,r){const o=[0,0,0];amb(y,.4,r,o);if(r<0&&cover[cellOf(x,z)]){o[0]*=.7;o[1]*=.7;o[2]*=.7}return o},
    collide(p,r){for(let it=0;it<2;it++){const ci=floor(p.x/C),cj=floor(p.z/C);for(let j=cj-1;j<=cj+1;j++)for(let i=ci-1;i<=ci+1;i++){const push=b=>{const qx=max(b[0],min(p.x,b[2])),qz=max(b[1],min(p.z,b[3])),dx=p.x-qx,dz=p.z-qz,d=hypot(dx,dz);if(d>=r)return;if(d>1e-5){p.x=qx+dx/d*r;p.z=qz+dz/d*r}else{const e=[p.x-b[0],b[2]-p.x,p.z-b[1],b[3]-p.z],k=e.indexOf(min(...e));if(k==0)p.x=b[0]-r;else if(k==1)p.x=b[2]+r;else if(k==2)p.z=b[1]-r;else p.z=b[3]+r}};
      if(!inb(i,j)||(solid[I(i,j)]&&room[I(i,j)]<0))push([i*C,j*C,(i+1)*C,(j+1)*C]);const l=inb(i,j)&&cols.get(I(i,j));if(l)for(const b of l)push(b)}}},
    // how far a camera can pull back from a point before it meets a wall
    clear(o,d,L){let r=region(o.x,o.z);if(r==-2)return .3;for(let t=.08;t<L;t+=.07){const x=o.x+d.x*t,y=o.y+d.y*t,z=o.z+d.z*t,q=region(x,z);if(y<.12)return t-.1;
        if(q==-2)return t-.14;if(q!==r){const rm=rooms[q>=0?q:r],s=abs((x-rm.door[0])*rm.F.ux+(z-rm.door[1])*rm.F.uz);if(s>.48||y>2.05)return t-.14;r=q}
        if(q>=0&&y>2.42)return t-.1;if(q==-1&&y>H-.2&&cover[cellOf(x,z)])return t-.1}return L}}}
