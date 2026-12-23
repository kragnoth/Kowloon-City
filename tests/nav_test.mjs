// Plans walks over whole cities and then walks them with the game's own collision and floors. node tests/nav_test.mjs [seeds] [pairs]
import {register} from 'node:module';
const root=process.env.SITE||new URL('../site/',import.meta.url).href;
register('data:text/javascript,'+encodeURIComponent(`export async function resolve(s,c,n){return s==='three'?{url:'${process.env.THREE||'file://../three_pkg/build/three.module.js'}',shortCircuit:true}:n(s,c)}`));
const {generate,C,H,BID}=await import(root+'city.js'),{planner,AIM}=await import(root+'nav.js'),story=(await import(root+'story.js')).default;
const M=Array(8).fill(null).map(()=>({})),{sin,cos,hypot,atan2,abs,min,max,exp,PI}=Math;let bad=0,worst=0;const PAIRS=+(process.argv[3]||30);
for(const seed of(process.argv[2]||'1987,5,4242,77,31337,9001').split(',').map(Number)){const c=generate(seed,M);for(const o of Object.values(story.objects)){const p=c.places[o.place];c.prop(o.look,p.obj[o.slot||0],p.space)}
  const solidN=Object.values(story.npcs).filter(n=>!n.if||1).map(n=>({id:n,...c.places[n.place].npc[n.slot||0]}));
  let t0=performance.now();const nav=planner(c),tb=performance.now()-t0;const s={},ts=[];
  // the same steps as step() in main.js: turn towards the heading, speed up, slide along walls, take the floor under you
  function walk(from,to,run){to={...to};Object.assign(s,{x:from.x,z:from.z,gy:from.y||0,yaw:0,spd:0});for(let i=0;i<9;i++)c.stream({x:s.x,y:s.gy,z:s.z});
    let t=performance.now(),r=nav.route({x:s.x,y:s.gy,z:s.z},[to]);ts.push(performance.now()-t);if(!r)return'no route';const len=r.len;let pr=0,re=0,T=0,still=0,dt=1/30;const o={};
    while(T<len/1.2+40){T+=dt;const g=nav.progress(r,{x:s.x,y:s.gy,z:s.z},pr);pr=g.s;if(g.d>1.6||(r.room!==1&&c.space(s.x,s.gy+.1,s.z)==to.space&&to.space<BID&&to.space>=0)){const was=r.room;t=performance.now();r=nav.route({x:s.x,y:s.gy,z:s.z},[to]);ts.push(performance.now()-t);if(!r)return'lost the route';if(g.d>1.6)re++;pr=0;if(c.space(s.x,s.gy+.1,s.z)==to.space)r.room=1}
      if(pr>r.len-.35)break;nav.posAt(r,min(r.len,pr+(still>1?.3:.55)),o);const want=atan2(o.x-s.x,o.z-s.z),d=atan2(sin(want-s.yaw),cos(want-s.yaw)),k=max(-5.5,min(5.5,d*9))*dt;s.yaw+=abs(k)>abs(d)?d:k;const v=(run?3.9:1.45)*(cos(d)>.7?1:.15);s.spd+=(v-s.spd)*(1-exp(-dt*(v>s.spd?6:9)));
      const px=s.x,pz=s.z,q={x:s.x+sin(s.yaw)*s.spd*dt,z:s.z+cos(s.yaw)*s.spd*dt,y:s.gy};
      c.collide(q,.22);const y=c.floorY(q.x,q.z,s.gy);if(y!==null){s.x=q.x;s.z=q.z;s.gy=y}if(hypot(s.x-px,s.z-pz)<.002){if((still+=dt)>4)return`stuck at ${[s.x,s.gy,s.z].map(v=>v.toFixed(2))} after ${pr.toFixed(1)} of ${r.len.toFixed(1)} next ${r.pts.find(p=>p.s>pr)?.k}`}else still=0;if(re>4)return'keeps losing the route';
      if(Math.random()<.4)c.stream({x:s.x,y:s.gy,z:s.z})}
    const d=hypot(s.x-to.x,s.z-to.z);return d<(to.reach||1.75)&&abs(s.gy-(to.y||0))<1.2?len:`ended ${d.toFixed(2)} m away at ${[s.x,s.gy,s.z].map(v=>v.toFixed(2))}, wanted ${[to.x,to.y,to.z].map(v=>v.toFixed(2))}`}
  const out=[],P=c.places,sq={x:c.spawn[0],y:0,z:c.spawn[1]};let n=0,sum=0;const go=(a,b,name,run)=>{const r=walk(a,b,run);n++;if(typeof r=='string'){out.push(name+': '+r);bad++}else sum+=r};
  for(const p of Object.values(P)){const q=p.npc[0];go(sq,{x:q.x,y:q.y,z:q.z,space:p.space},'square to '+p.id,n%2)}
  for(const[id,o]of Object.entries(story.objects)){const p=P[o.place],a=p.obj[o.slot||0],w=['fusebox','notice','shrine','letterbox'].includes(o.look)?a.wall:a.surf;go(sq,{x:w.x,y:p.level*H,z:w.z,space:p.space,reach:1.8},'square to @'+id,1)}
  let R=seed;const rnd=()=>(R=R*48271%2147483647)/2147483647,pick=()=>{const k=rnd();if(k<.35){const r=c.rooms[Math.floor(rnd()*c.rooms.length)],q=r.F.at(1.45,0,-.75);return{x:q[0],y:q[1],z:q[2],space:r.id}}const l=k<.6?c.open.map(([x,z])=>[x,z,0]):c.roofCells;for(;;){const[x,z,h]=l[Math.floor(rnd()*l.length)],q={x:(x+.5)*C,y:h*H,z:(z+.5)*C,space:-1};if(nav.ok(q.x,q.y,q.z))return q}};
  // roofs that no stair or plank reaches are left out
  const reach=q=>isFinite(nav.weigh(sq,[q])[0].len);let sk=0;
  for(let i=0;i<PAIRS;i++){let a,b;do a=pick();while(!reach(a)&&++sk);do b=pick();while(!reach(b)&&++sk);go(a,b,'pair '+i+' '+JSON.stringify([a,b].map(q=>[q.x.toFixed(1),q.y.toFixed(1),q.z.toFixed(1),q.space])),i%2)}
  ts.sort((a,b)=>a-b);worst=max(worst,ts[Math.floor(ts.length*.95)]);console.log(seed,`${n-out.length}/${n} walked, ${Math.round(sum)} m`,`| graph ${nav.size} nodes in ${tb.toFixed(0)} ms, plan ${ts[ts.length>>1].toFixed(1)} ms median, ${ts[ts.length-1].toFixed(1)} worst`,`| unattached ${nav.lost.join(', ')||'none'} | skipped ${sk}`);for(const l of out)console.log('   ',l)}
process.exit(bad?1:0)
