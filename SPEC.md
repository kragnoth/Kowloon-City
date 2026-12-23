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

## greebles.js (greeble agent)
`export const dress = {wall(c),room(c),corridor(c),stairs(c),alley(c),roof(c)}`; city.js calls each hook once per matching spot while it builds (see `deco` and `stamp` in city.js). Leave a hook out to skip it.
A part ("greeble") is `{parts:[{mt,p:[x,y,z...],n:[...],u:[...],ix:[...],t?:[r,g,b],glow?}],w,h,d}`: x right, y up, z out of the wall, origin at the centre of its back. mt: 0 wall.webp (repeats), 1 city.webp atlas, 2 trims.webp (repeats sideways), 5 extra.webp, 6 greebles.webp (yours, up to 1024x1024 RGBA). Triangles are counter-clockwise seen from the front; both sides draw.
`c` always has: F (frame: F.at(u,v,n)), R (seeded random: R(), R.r(a,b), R.i(a,b), R.p(list), R.c(chance)), C, H (cell width and floor height, 2.8), level, stamp(part,{u,v,n,rot,s,t,glow}), stampOn(frame,part,opts), light(u,v,n,[r,g,b],radius,strength), solid(u0,n0,u1,n1,height) for collision.
- wall: outside wall of one floor, u 0..C, v 0..H, n outward. kind: door, lobby, shop, shutter, vent, meter, mail, window, cage, bump, blank. sign, covered. Doorways are u .85-1.95, v 0-2.2; signs sit at v 2.3-2.95. Windows sit about u .4-2.4, v .6-2.4. Cages and bumps stick out up to .85.
- room: walls.left/right/back {F,w}, h 2.52, surfaces [{F,w,d,v}] (tabletops: v = up from the top, n = across the depth), ceiling (n = down), kind flat/tea/clinic/shop/workshop, depth 1-2, named. Furniture stands along the back wall; the door is in the front wall; the left wall near the front has the open door leaf.
- corridor: one inside wall, u 0..C, v 0..h. taken: '', 'window' or 'panel' (something already hangs mid-wall). named lobbies need v .6-2.0 kept free.
- stairs: back wall of the stairwell above the half landing (v 1.4 and up is visible).
- alley: ground cell, centre origin; `across` true means walls stand at n = -1.4 and n = +1.4; covered means a ceiling at v 2.8.
- roof: roof cell, centre origin; free true means nothing stands here; edges [{F}] are parapet inner faces (u 0..C, parapet top at v .85).

## Families
Owner of this text: story agent. Engine side: rpg.js and site/family.js. Design: agents/design/GENERATIONS.md.
`site/story.js` exports `default` (the first story), `stories={tap,address}` and `free`. It imports `site/story2.js` (`makeAddress(helpers)`); nothing else needs to import that file.
`T` = string | g=>string | [{if?,text}], first match wins. `P` = array of T, or g=>array. `{heir}` and `{parent}` in a text become names. No pronouns for the player or the heir, and no years.

**Every story object** has the shape above, plus `id`, `next` (story id or null), `main` (quest id; its done stages are the endings), `ends:{stage:{name,text}}`. The last story has `after:{title,text:P,line}`. `free` is the same shape with `quests:{}` and `main:null`.
`intro` entries may be functions of g. `greet[].text` and topic `label` may be functions too.
**Items:** every story uses the same `items` object. Never delete or rename an id. Later stories prefix quest ids and flags with `ad_`.
**farewell** (first story): `ask:P, notice:P, tableIntro:P, tableEmpty:P, table:[{npc,dish,text:T,if?}], keepsakes:[{id,item?,name,if?,lines:[3 strings]}], key:P, later:{child:P,sibling:P,ward:P}, remembered:[{id,if?,text}], fates:{npc:[{if?,id:'stayed|upstairs|away|handed',text}]}, facts:g=>plain JSON`.
- Nothing starts until the player says yes to `ask`. A guest without `if` comes at a liking of 55 or more. Lau always comes.
- 1 to 3 keepsakes; the player picks one of three lines for each.
- `facts`: bucketWho, bucketWhoName, wore, stopped, chess, end, told, letters, cert, nine, kite, fund, lights, ballet (stages), exposed, organ, line, better, bucket.

**Read by the second story, always with a fallback:** `g.parent.{name,end,facts}`, `g.heir`, `g.fate(id)`, `g.keepsake(item or keepsake id)`.
**Carried over:** flags `home_*` (upgrades; `home_sign` is the door sign), `carryFlags`, money, ordinary items, flatkey. Same npc id = same person; `childOf:'lau'` = that person's successor.

**Options:** `needs:{skill,level}` always comes with `when` (the plain condition) and `if` (both together). Greyed: show if `when(g)`, enable if the skill is high enough. Ignoring `needs` is safe.
**Rumours:** `lead:{place?,npc?,item?}`. Those with an `id` disappear once flag `l_<id>` is set.
**Npc:** `clip:'ballet'` = the dance loop to play while standing.
**Bucket:** `story.bucket={item,like,vendors:{npc:{under,caught,clean}},neighbours}`. Flag `bucket_<npc>` = money owed (0 = settled), `bucketcaught_<npc>` = day.
**Shifts and meals:** two paid shifts a day, a third after a meal (flags shiftday, shifts, fed). Being poor never costs anything else.
**Test:** `node tests/story_check.mjs [size]` plays every story to every ending, also with every check failed and no money at all.

**Last days.** The quest `farewell` belongs to family.js (5 = notice rolled up, 10 = notice up). Both stories fill its hooks: `farewell.from, place, lead, door, goodbye:{npcId:T}`. After the goodbye (`bye_<npc>`) each person has one more line of their own.
- Residents: `small.leavingHello` (first words) and `small.leaving` (talk), to use while the notice is up. Some rumours only pass then.
**Which life.** Ending numbers repeat between stories, so never read `g.parent.end` without checking `g.parent.story`. story2.js looks up the first life through `g.family` (if the engine offers it) or through `facts.tap`, which each farewell hands on.
**Heirlooms.** A keepsake keeps its id when it is passed on. If `g.keepsakes` ([{id,item,by,line}]) exists, each reason quotes what the owners before said.
**Nights and clocks.** Life one: `pumpday` (six days, then `pumpstop`), `meetday`, `danceday`, `postday`, `ordday`. Life two: `ad_due` (five days, then `ad_late`), `ad_decday`, `ad_fongday`. Running out costs a story, never the ending. New stages: ballet 25, letters 35, ad_address 60. Quest `stages` may be functions, so the days left show in the journal.
**Aims.** A quest may carry `aim:{stage: npc | [npc] | g=>[npc]}`.
**Scenes.** A node may carry `stage:{fx?,actor?,clip?,shot?,secs?,cap?,once?}` (shape: site/stage.js). The text always stands alone. Used: jet (mok/dance), plate (yip/garlic), kite (kayan/kiteback), tap (me/kettle). With their own shots and captions, and room for a ready scene of the same name: meeting (ng/floor), letter (cheung/real), son (cheung/real4), bell (kayan/ring), dark (kayan/e110 in life two).
**Buckets.** `facts.wore` lists who wore one, taken from `bucketday_<npc>`.
`g.hour` is optional everywhere.

**Third story** (`site/story3.js`, id `kettle`, quest and flag prefix `th_`, main quest `th_order`, endings 100/110/120). `story.js` exports `stories={tap,address,kettle}`; `free` is now built from the third story.
- It reads earlier lives by story id, from `g.family` if present, otherwise through the nested `facts` that each farewell hands on (`facts.tap`, `facts.address`).
- Clock: `th_jet` (six days, then `th_flown`), `th_when` (the evening itself), `th_meetday`. New shared item: `th_whistle`.
- Scenes with their own shots and captions, and room for a ready one of the same name: `last` (kayan/e100, e110, e120), `note` (object stove/note).
- Owner's rule, by proxy: the kettle and its label stay in the flat in every ending. The label's second line is only read on the last page.
- `story_check` plays all three lives in a chain and fails if any later life mixes up an earlier ending.
- Added in the last round: scene name `names` (kayan/e100, own shots and captions). Object `doors` (lobbyB, slot 0) exists only on the evening before the forty are settled; flags `ad_told_*`. Second route through "An Address": object `tank`, node `count`, flag `ad_saw`.
- Journal texts are read at the moment a stage is set, so set the date flag first. `story_check` tests this.
