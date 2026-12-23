// Walks the whole city in small steps with the game's own collision, and reports anything that cannot be reached on foot.
import {register} from 'node:module';
const here=new URL('..',import.meta.url).href;
register('data:text/javascript,'+encodeURIComponent(`export async function resolve(s,c,n){return s==='three'?{url:'${process.env.THREE||'file://../three_pkg/build/three.module.js'}',shortCircuit:true}:n(s,c)}`));
const {generate,H}=await import(here+(process.env.SITE||'site')+'/city.js');
const M=Array(6).fill(null).map(()=>({})),S=+(process.env.STEP||.22),q=v=>Math.round(v/S);let bad=0;
for(const seed of (process.argv[2]||'1987,5,4242,77').split(',').map(Number)){const c=generate(seed,M);for(const h of c.houses)for(let f=0;f<=h.h;f++)c.buildLevel(h,f);
 const key=(x,y,z)=>(q(x)*512+q(z))*64+Math.round(y/.7),seen=new Set(),pts=new Map(),st=[[c.spawn[0],0,c.spawn[1]]];seen.add(key(...st[0]));let steep=0;
 while(st.length){const[x,y,z]=st.pop();const cell=Math.floor(x/1)*1000+Math.floor(z/1)+','+Math.round(y/H*2);pts.set(cell,(pts.get(cell)||0)+1);
  for(let k=0;k<8;k++){const p={x:x+Math.cos(k*Math.PI/4)*S,y,z:z+Math.sin(k*Math.PI/4)*S};c.collide(p,.22);const fy=c.floorY(p.x,p.z,y);if(fy===null){steep++;continue}p.y=fy;const K=key(p.x,p.y,p.z);if(!seen.has(K)){seen.add(K);st.push([p.x,p.y,p.z])}}}
 const P=[...seen];const near=(o,r=.75)=>{for(let a=-3;a<=3;a++)for(let b=-3;b<=3;b++){if(Math.hypot(a,b)*S>r)continue;const X=q(o.x)+a,Z=q(o.z)+b;for(const e of[0,-1,1])if(seen.has((X*512+Z)*64+Math.round(o.y/.7)+e))return true}return false};
 const miss=[];for(const pl of Object.values(c.places))pl.npc.forEach((n,i)=>{if(!near(n,1.25))miss.push(pl.id+'/npc'+i)});
 for(const pl of Object.values(c.places))pl.obj.forEach((o,i)=>{const s={...o.surf,y:pl.level*H};if(!near(s,1.2))miss.push(pl.id+'/obj'+i)});
 let rm=0,ex=[];for(const r of c.rooms){const p=r.F.at(1.4,0,-.9);if(!near({x:p[0],y:p[1],z:p[2]})){rm++;ex.push([r.house,r.level,r.kind,r.cx,r.cz,r.d,r.depth].join(':'))}}if(rm)console.log(ex.join(' '),JSON.stringify(c.houses.filter(h=>ex.some(e=>+e.split(':')[0]==h.i)).map(h=>({x:h.x,z:h.z,d:h.d,h:h.h,cor:h.cor,fl:h.fl}))));
 let rf=0;for(const h of c.houses){const p=h.G.at(1.4,0,1.2);if(!near({x:p[0],y:p[1],z:p[2]}))rf++}
 let br=0;const B=new Set(c.bridge.values());for(const b of B){const p={x:(b.x+(b.ax?.5:b.L/2))*2.8,y:(b.h0+b.h1)/2*H,z:(b.z+(b.ax?b.L/2:.5))*2.8};if(!near(p))br++}
 console.log(seed,'states',seen.size,'missing places',miss.join(' ')||'none','| rooms',rm+'/'+c.rooms.length,'| roofs',rf+'/'+c.houses.length,'| bridges',br+'/'+B.size,'| blocked steps',steep);bad+=miss.length+rm+rf}
process.exit(bad?1:0)
