# Walled city RPG: shared spec
Browser game, plain ES modules, three.js 0.160 (import name `three`), no build step. Repo: /home/claude/city. Served files: ../game.
Existing: city.js (generator), people.js + people.json/webp (characters, built by ../people.py), main.js (loop), art.py (atlases). Read before you change anything.
Setting: a fictional, crowded, stacked walled city at dusk, 1980s, inspired by Kowloon. Name in game: **Kam Shing**. Fictional people only. Respectful, human, specific; no gang-glamour, no stereotypes. Tone: Morrowind-like RPG, talk and errands, no combat. Suitable for teens.
Owners (edit ONLY your files):
- lead: city.js, main.js, index.html
- art agent: agents/extra.py -> site/extra.webp ; agents/extra.md
- character agent: people.py, prof.py, site/people.js, site/people.json, site/people.webp
- story agent: site/story.js
- systems agent: site/rpg.js, site/rpg.css, tests/rpg_test.mjs
Do not publish anything, do not touch /mnt/user-data, do not spawn agents. Comments short. Test tool: tests/shot.py (playwright + swiftshader; use your own port if you start a server: replace 8123).

## extra.webp
2048x2048 RGBA, 4x4 tiles of 512 px, no gaps, order left to right, top to bottom:
0 mosaic wall tile, faded green+cream, some missing (seamless) | 1 painted brick, peeling teal (seamless) | 2 patched corrugated metal, rust (seamless) | 3 stained bare concrete (seamless)
4 stair riser strip: 4 stacked risers each 512x128, worn concrete with a coloured nosing line | 5 stair tread/landing concrete from above (seamless) | 6 corridor wall: lower half painted green, upper cream, scuffed, seamless left-right | 7 corridor floor: small worn terrazzo/hex tile (seamless)
8 roof tar/felt patched (seamless) | 9 cracked roof concrete with puddle stains (seamless) | 10 wire mesh fence, transparent background (seamless left-right) | 11 folding metal security gate, transparent background
12 fuse box/meter panel front (full tile) | 13 pigeon coop front with mesh and pigeons (full tile) | 14 small red wall shrine front, incense, oranges (full tile) | 15 notice board with torn blank papers (full tile, no readable text)
Style: must sit beside city.webp/trims.webp/wall.webp: hand-painted, dark brown outlines, muted teal/rust/cream, flat light.

## places (the city guarantees these for every seed)
square, cart (food cart in the square), tea (tea house, ground), pharmacy, hardware, pawn (ground shops), clinic (ground)
lobbyA, home (player's flat, building A floor 2), A3 (flat, floor 3), A4 (flat, floor 4), roofA
lobbyB, B2, B4 (flats), roofB | lobbyC, C3 (flat), roofC | passage (a covered alley)
Buildings: A "Lucky Court", B "Fook On House", C "Jade Mansion". Roofs of A, B and C can also be reached from each other by plank bridges.
Each place has NPC slots 0-2 and object slots 0-2.
Object looks available: fusebox, valve, watertank, coop, crate, shrine, parcel, radio, kettle, notice, cat, toolbox, letterbox, kite, bed

## story.js
`export default story` where conditions/effects are functions of the game API `g`:
{ title, intro:[paragraphs], start:g=>void,
  backgrounds:[{id,name,desc,skills:{talk,wits,nimble,craft} (sum 12, each 1-6),items:{id:n},money}],
  items:{id:{name,desc,value,use?:g=>string}},
  quests:{id:{title,stages:{10:"journal line",20:...},done:[stages that complete it],where?:{stage:placeId}}},
  npcs:{id:{name,job,look:{partial look, see people.js randomLook keys},place,slot,if?:g=>bool,like?:0-100 (start 50),greet:[{if?,text}] (first match wins),topics:[{id,label,if?,node}],nodes:{nodeId:node},shop?:{sells:{itemId:price},buys:0.5}}},
  objects:{id:{name,look,place,slot,if?,verb,node|nodes+start}},
  rumours:[{if?,text}], small:{byJob:{job:[lines]},any:[lines]} }
node: {text:string|g=>string, do?:g=>void, options?:[{text,if?,check?:{skill,dc},do?,to?:nodeId,fail?:nodeId,end?:true}]}
No options = return to topic list. `to` missing + no end = topic list. check: chance shown as a percentage; success -> to, failure -> fail.
API g: stage(q) (0 if not started), setStage(q,n) (journals the line, toasts), has(item,n=1), give(item,n=1), take(item,n=1), money, pay(n)->bool, earn(n), flag(k), setFlag(k,v=true), skill(k), train(k,amount), like(npc), addLike(npc,n), name (player), bg (background id), place (current placeId or null), sleep() (rest at home, advances day), day

## rpg.js
`export function createRPG({story,root,save,playerName})` ->
{ g, state, hasGame(), newGame(bgId), load(), reset(),
  talk(npcId), talkResident({name,job,say}), examine(objId), openJournal(), openBag(), close(), isOpen(),
  npcActive(id), objActive(id), objective() -> {quest,title,text,place}|null, quests(), markers() -> [placeId],
  setPlace(id), onChange(fn), onOpen(fn), onClose(fn), toast(text) }
UI is DOM inside `root`, styles in rpg.css. The game pauses movement while isOpen().
