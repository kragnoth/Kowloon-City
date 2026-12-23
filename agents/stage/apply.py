#!/usr/bin/env python3
"""Hooks for site/stage.js. Usage: apply.py SITE_DIR [--check]. Refuses to write anything unless every spot is found exactly once."""
import sys,os
d=sys.argv[1];check='--check' in sys.argv
E={
'rpg.js':[
 ("  const row=(n,text,hint,on,o={})=>","""  // a staged moment: the window steps aside, still open underneath, and comes back when the scene ends or is skipped
  let stager=null;function stage(q){if(!stager||!win||!q)return false;const w=win,end=()=>{layer.classList.remove('staged');if(win!==w)return;w.grab=null;settle();(w.querySelector('.rpg-replies:not([hidden]) button:not(:disabled),.rpg-topics button:not(:disabled),.fam-foot button:not(:disabled)')||w).focus({preventScroll:true})};
    try{if(!pass(q))return false;layer.classList.add('staged');w.grab=()=>stager.skip();if(stager.play(q,end))return true}catch(e){console.error('stage:',e)}end();return false}
  const row=(n,text,hint,on,o={})=>"""),
 ("    choose(opts.length?opts:null)}\n","    choose(opts.length?opts:null);if(n.stage&&C===c)stage(n.stage)}\n"),
 ("setTrade:f=>{ext=f},","setTrade:f=>{ext=f},setStager:f=>{stager=f},stage,"),
],
'rpg.css':[(".rpg-layer{position:fixed;",".rpg-layer.staged{visibility:hidden}\n.rpg-layer{position:fixed;")],
'main.js':[
 ("import {createInteract} from './interact.js';","import {createInteract} from './interact.js';\nimport {createStage} from './stage.js';"),
 ("let talking=null,bag,ix,cut=true;","let talking=null,bag,ix,stage=null,cut=true;"),
 ("  sky.position.copy(cam.position);\n","  if(stage?.on){stage.step(dt);if(stage.on)h.root.visible=stage.heroSeen}\n  sky.position.copy(cam.position);\n"),
 ("((talking==n&&rpg.isOpen()?1:0)-(q.talk||0))","((talking==n&&rpg.isOpen()&&!stage?.on?1:0)-(q.talk||0))"),
 ("if(n.clip){const go=","if(n.clip&&!stage?.on){const go="),
 ("abs(a)>.5&&!q.spd&&!n.dance)turn(","abs(a)>.5&&!q.spd&&!n.dance&&!stage?.on)turn("),
 ("else if(d>3&&n.home!=null&&","else if(d>3&&n.home!=null&&!stage?.on&&"),
 ("  const way=b[12]||ly<-.5","  if(stage?.on){if([0,1,2,3,9].some(hit))stage.skip();return null}\n  const way=b[12]||ly<-.5"),
 ("  const hush=()=>","  stage=createStage({scene,cam,city:()=>city,npcs:()=>npcs,hero:()=>hero,people:()=>people,rpg,settings,story,blob,small,onEnd:()=>{cut=true}});rpg.setStager(stage);\n  const hush=()=>"),
 ("window.W={","window.W={stage,"),
],
'family.js':[("  function table(){const l=guests(),n=Math.min(mine().dish,l.length);","  function table(){const l=guests(),n=Math.min(mine().dish,l.length),first=stage()!='table'&&!n;"),
 ("table()}),btn('Not tonight',close)])}\n","table()}),btn('Not tonight',close)]);if(first&&at()=='tea')rpg.stage?.({fx:'table'})}\n")],
'story.js':[
 ("    yes:{text:'(On the night there are people","    yes:{stage:{fx:'jet',actor:'mok'},text:'(On the night there are people"),
 ("    garlic:{text:'(A silence. Then a plate","    garlic:{stage:{fx:'plate',actor:'yip'},text:'(A silence. Then a plate"),
 ("    kiteback:{text:'You got it!","    kiteback:{stage:{fx:'kite',actor:'kayan'},text:'You got it!"),
 ("verb:'Turn the tap',start:'a',nodes:{a:{text:","verb:'Turn the tap',start:'a',nodes:{a:{stage:{fx:'tap',actor:'me',once:true,if:g=>[100,110,130].includes(g.stage('water'))},text:"),
]}
out={};bad=[]
for f,l in E.items():
    s=open(os.path.join(d,f),encoding='utf-8').read()
    for a,b in l:
        if b in s: continue          # already there
        if s.count(a)!=1: bad.append(f'{f}: {s.count(a)}x  {a[:70]!r}');continue
        s=s.replace(a,b)
    out[f]=s
if bad: print('NOT applied, nothing written:\n '+'\n '.join(bad));sys.exit(1)
if not check:
    for f,s in out.items(): open(os.path.join(d,f),'w',encoding='utf-8').write(s)
print('ok' if check else 'applied to '+d)
