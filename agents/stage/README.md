# Staged moments (site/stage.js)
**Install:** `python3 agents/stage/apply.py site --check`, then without `--check`. It adds the small hooks to rpg.js, rpg.css, main.js, family.js and the four cues to story.js, or writes nothing if one spot has changed. Safe to run twice.
**Cue**, on any dialogue or examine node: `stage:{fx,actor,clip,shot,secs,cap,if,once}`
- `fx`: jet, plate, kite, tap, table. Ready scenes; every other field may override them (see SCENES).
- Without `fx`: `actor` (npc id or 'me'), `clip` (people.js), `shot` 'wide' | 'two' | 'face' | 'high' | 'low' | 'front', or a list `[['wide',6],['low',11]]`, `secs`.
- `cap`: one line, or timed lines `[[0,'...'],[8,'...']]`. `if`: g=>bool. `once`: one time per life (flag `staged_<fx>`).
- The node's `do` runs first, so skipping never loses anything. The window always steps aside; `hide` is accepted and ignored.
**Behaviour:** any key, click, tap or pad button skips after 0.25 s. If no good shot exists or anything fails, the talk goes on at once. Reduced motion: one still picture, 5.5 s. No sound yet; the jet passes from 8.2 to 17.2 s.
**Invented for the picture, for the story agent to approve:** all captions; Mok and Ka-yan step to the openest bit of roof for the scene; the farewell table stands in the square, because eleven people do not fit in the tea house.
