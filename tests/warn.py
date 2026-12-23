from up import *
def f(pg):
    print(pg.evaluate("""()=>{W.enter&&0;const c=W.city();const gl=document.getElementById('c').getContext('webgl2');let out=[];const bad=[];W.hero.p.root.parent.traverse(o=>{if(!o.geometry||!o.material)return;const g=o.geometry,v=o.material.vertexShader||'';for(const m of v.matchAll(/attribute\\s+\\w+\\s+([\\w,]+);/g))for(const a of m[1].split(','))if(!g.attributes[a]||!g.attributes[a].count)bad.push(o.type+':'+a+':'+(g.attributes.position?.count))});return JSON.stringify([...new Set(bad)].slice(0,10))}"""))
    for i in range(4):pg.evaluate("for(let i=0;i<10;i++){W.step(.03);W.render()}")
session2(f,640,360)
