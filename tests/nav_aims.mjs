// who the pointer leads to, for every step of every quest: node tests/nav_aims.mjs
import{createRequire}from'node:module';import {register} from 'node:module';import{pathToFileURL}from'node:url';import path from'node:path';
register('data:text/javascript,'+encodeURIComponent(`export async function resolve(s,c,n){return s==='three'?{url:'file://../three_pkg/build/three.module.js',shortCircuit:true}:n(s,c)}`));
const site=path.resolve(process.env.SITE||new URL('../site',import.meta.url).pathname)+'/',at=f=>import(pathToFileURL(site+f));
const{JSDOM}=createRequire('/tmp/rt/x.js')('jsdom');const w=new JSDOM('<canvas tabindex=0></canvas><div id=r></div>',{pretendToBeVisual:true}).window;Object.assign(globalThis,{window:w,document:w.document,addEventListener:w.addEventListener.bind(w)});
const{createRPG}=await at('rpg.js'),{targetsOf}=await at('nav.js'),tales=await at('story.js');
for(const[n,story]of Object.entries(tales.stories||{tap:tales.default})){story.id=n;for(const[id,q]of Object.entries(story.quests)){const out=[];for(const s of Object.keys(q.stages).map(Number)){if((q.done||[]).includes(s))continue;const m={};const r=createRPG({story,root:document.getElementById('r'),save:{get:k=>m[k],set:(k,v)=>m[k]=v},playerName:'X'});r.newGame(story.backgrounds[0].id);r.g.setStage(id,s);const x=r.quests().find(x=>x.id==id);out.push(s+': '+targetsOf(story,x,{g:r.g,heard:r.heard,unheard:r.unheard,here:k=>k[0]=='@'?r.objActive(k.slice(1)):r.npcActive(k)}).join(' ')+(x.place?` [${x.place}]`:''))}console.log(n,id,'|',out.join(' | '))}}
process.exit(0);
