# Wires bag.js and interact.js into a copy of the game: python3 tests/interact_wire.py <site dir>. Every edit is checked, so a changed main.js fails loudly.
import sys
d=sys.argv[1]
def edit(f,*rs):
    s=open(f'{d}/{f}').read()
    for a,b in rs:
        assert s.count(a)==1,(f,s.count(a),a[:70]);s=s.replace(a,b)
    open(f'{d}/{f}','w').write(s)
edit('index.html',('href="rpg.css">','href="rpg.css"><link rel="stylesheet" href="interact.css">'))
edit('main.js',("import story from './story.js';","import story from './story.js';\nimport {createBag} from './bag.js';\nimport {createInteract} from './interact.js';"),
 ("busy=()=>!play||rpg.isOpen()||","busy=()=>!play||rpg.isOpen()||bag?.isOpen()||ix?.isOpen()||"),
 ("let talking=null;","let talking=null,bag,ix;"),
 ("rpg.onClose(()=>setTimeout","bag=createBag({root:$('ui'),rpg,story,save:store});bag.mount($('ui'));ix=createInteract({root:$('ui'),rpg,story,bag});rpg.onClose(()=>setTimeout"),
 ("else if(a=='menu')rpg.openTab();","else if(a=='bag')bag.open();else if(a=='menu')rpg.openTab();"),
 ("window.W={","window.W={bag,ix,"))
