# Kam Shing: design direction

Source ids are in SOURCES.md. GK = general knowledge, not source-checked. Effort: S = one system, mostly data. M = two or three systems. L = new content and systems across the game.

## Pillars
1. **A vertical village.** The city is the main character. Every floor has its own work, noise and smell.
2. **Everything shared is argued over.** Water, power, stairs, roofs and quiet. That is our conflict; it replaces combat.
3. **You become useful, then known.** Progress is people leaving the door open, not bigger numbers.
4. **Small, exact and funny.** One ruler-maker beats twenty mystery cults.
5. **Any errand can matter.** But no errand is endless.

## Core loop
**Minute.** See or hear something odd, walk to it, look or talk, get a topic, a rumour or a small task. Every flight of stairs needs one thing worth stopping for.

**Ten minutes.** Take a lead, find the person where they are *at this hour*, make one choice or check, and see one visible change.

**Session, one in-game day.** Morning: water, notices, who needs what. Midday: paid work or a quest. Evening: tea house, roof, rumours, the pump. Then bed, with a short "today" page: who now likes you, what changed, one open lead. That page is the natural place to stop.

**Whole game.** Yau's tap leads to the pump, the pump to the meeting, and the vote to a changed city. Then that life **ends**: the quarter is cleared, and a child or sibling takes the key, the bag and the money into a new story. See GENERATIONS.md.

**Clock.** Suggest one game minute per real second, stopped during talk, menus and the bag. A day lasts 24 real minutes; sleeping or sitting in the tea house skips ahead. Nothing important may expire without two warnings.

## The 15, in order

### 1. A clock, and neighbours with a day
- **Feels:** "Kwok isn't here. It's noon, so he's at the pump."
- **Works:** `g.hour`. Residents look up their block in schedules.json when seen; nothing is simulated off screen. The 18 named people get hand-written blocks, plus one rule: whoever the tracked quest needs is always findable, and a neighbour knows where. On a change, move people out of sight or walk them if close.
- **Light:** tint sky, fog and roofs only. Alleys and corridors barely change, which is also historically true (K10, K16).
- **Data:** schedules.json, named schedules, one "where is X?" topic.
- **Effort M. Risk:** quests assume fixed places. Do the residents first, then named people one by one.
- **Support:** E6: shipped Oblivion ran on simple time blocks; needs were mostly for show. G5: detail only near the player.
- **Skip:** hunger simulation, theft, planning AI.

### 2. Water and power as city weather
- **Feels:** The pipes knock at noon and everyone grabs a bucket, including you.
- **Works:** each building has `water` 0-3 and `load` 0-3, recalculated each day from the pump, votes, loans and your fixes. Two kinds of water: well water for washing, standpipe water for drinking (K1). Two pump windows: noon, and 4am, because Lau already starts her boiler then. Low water means dry taps, stairs full of buckets, a thinner tea menu and short tempers. High load means evening flicker and one dark stair.
- **Player's part:** carry, mend, reschedule, persuade. Offer three concrete deals, such as "Tsang cuts before six".
- **Data:** two numbers per building, 6-8 modifiers, one standpipe, a pump-keeper job.
- **Effort M. Risk:** becoming a chore. No thirst bar, ever. Eastshade dropped depleting bars because they fought its calm pace (G1).

### 3. Rumours that lead somewhere
- **Feels:** Gossip is a map.
- **Works:** give a rumour `lead:{place|npc|item, unlock}`. Hearing it adds a line on a Leads page, not a quest. About 60% true, 25% out of date, 15% wrong but still taking you somewhere good. Nobody ever lies about a main-quest step. Two or three rumours arrive each day, from people whose job makes sense: post, tea, barber, stairs.
- **Data:** 40 leads. Each ends in something: a scene, a shortcut, an item, a joke with a face.
- **Effort M. Risk:** thin payoffs. Write the payoff first.
- **Support:** E3 (accounts that disagree), G3 (small conditional scenes), E12 (players tire of generated jobs).

### 4. Skills you can see working
- **Feels:** "I couldn't have done that last week."
- **Works:** keep skill-by-use. Add one unlock at levels 4, 6 and 8:
  - *Talk:* hear a second rumour; ask someone to swap a favour; speak for a neighbour at the meeting.
  - *Wits:* read the postmen's painted marks; spot a wrong figure; see which topic matters to a person.
  - *Nimble:* cross narrow planks; carry two cans; use ladder shortcuts.
  - *Craft:* mend taps and fuses; build home upgrades; split a circuit.
- Show the locked reply greyed out with its reason. Failure should cost time or pride and open another way.
- **Fix now:** complimenting any resident trains Talk once per person per day, so Talk can be farmed by walking a corridor. Train only on checks that matter, or cap at one level a day.
- **Data:** 12 unlocks, a `needs` field on options and shortcuts.
- **Effort S-M. Risk:** gates that block. Every main step needs a no-skill route.
- **Support:** E15; grinding is the known weakness of use-based skills (GK).

### 5. Sound before more graphics
- **Feels:** You could cross the city with your eyes shut.
- **Works:** four layers.
  1. *Bed:* wire hum and drips, changed by water and load.
  2. *Floor:* lathe, sewing machine, chopping, radio, mahjong, muffled through doors.
  3. *Events:* pipes knocking before water, a shutter at nine, and a jet low over the roof (K13) that makes talk pause.
  4. *Music:* sparse, only at arrivals, dusk, the meeting and endings. Never loop it.
- Keep quiet places: a stair at 3am, the roof at dawn. Contrast does the work.
- **Data:** about 40 short sounds with 3-5 variants, tagged by place, hour and weather. Web Audio, distance and a low-pass filter for walls. Captions for any sound that carries information.
- **Effort M. Risk:** licences; record or make them ourselves. Space the jets more widely than the real ten minutes.
- **Support:** E14 (rules by region, hour and weather; sparse interiors), K10, K12.

### 6. Flats that say who lives there
- **Feels:** You know the tenant before they speak.
- **Works:** replace random dressing with **recipes**: household + trade + one trouble + one joy. Example: two sisters, buttonholes, a leaking ceiling, a singing competition. Rules:
  1. Three objects must agree, and one must surprise.
  2. Something must be in use now: a warm kettle, a half-done collar.
  3. Every flat shows how it stores water.
  4. Large things repeat freely; small odd things may not repeat within a building.
  5. One flat in eight has a tiny before-and-after you can work out.
  6. Never use squalor, sickness or crime as decoration.
  7. The door hints at the room: shoes, smell, sound, a mat.
- **Data:** 24 recipes, 60 trait props, about 30 one-line "look" texts. Recipe and resident must come from the same seed.
- **Effort M. Risk:** 700 samey rooms. Lock many doors, hand-check 40 rooms and keep good seeds.
- **Support:** G6, G9, G4 (sameness; keep good seeds), E13 (people notice repeated clutter first).

### 7. Four groups of ordinary people
- **Feels:** You like both sides, and only one can have the evening current.

| group | wants | clashes with |
|---|---|---|
| Pump rota (Kwok, Lau) | dues paid, fixed hours | workshops |
| Workshops (Tsang, Leung, Fook On trades) | water and power by day and night | stairs |
| Stairs (Yip, Lo, Ng: families) | quiet, light, safe steps | workshops, roofs |
| Roofs (Mak, Ka-yan: birds, children, washing) | open roofs | rota, which wants tanks and locks |

- The Water Department and Goldwell are pressures from outside, not groups to join.
- **Works:** `standing[group]` 0-100, moved by about eight **agreements** (who gets the 6pm current, are roof doors locked at night). Before you choose, the game says who gains and who loses. An agreement changes timetables, sounds and prices.
- **Data:** 4 numbers, 8 agreements, 2 reaction lines per group each.
- **Effort M. Risk:** becoming a meter to fill. Do not sell standing for gifts, and do not add ranks.
- **Support:** E1 (its designer found the world barely reacted to the player's moral choices), K9 (elders settling disputes); Morrowind's guilds giving clashing orders (GK).

### 8. Yau's flat, then Yau's bench
- **Feels:** The flat stops being his and becomes yours, but you keep the kettle.
- **Works:** nine upgrades, each a visible object *and* a use: water jar (tea for guests), second lamp, shelf, hot plate, radio (one extra rumour), folding bed (a guest scene), window box, bench, sign on the door. The bench turns the home into a mending shop: neighbours bring broken things, up to two a day.
- **Balance:** the four daily jobs now pay roughly $63-78 a day, sleep is free, and there is little to buy. Add a meal ($8), power ($3) and dues ($5 a week), with upgrades at $40-180 plus a neighbour's help. Never fail a player for being poor; dues can be worked off.
- **Data:** 9 objects, 12 mendable things, one shared mend scene with varied parts.
- **Effort M. Risk:** crafting grind. No repeat crafting for skill, no material stacks.
- **Support:** E15, G2 (one system for many jobs), K5 (living where you work).

### 9. Directions, beside the GPS
- **Feels:** Being told the way by a person, and getting there.
- **Works:** three settings: **Pointer** (default; the owner wants it and it is right for most), **Area** (building and floor only), **Neighbours** (words only). Build directions from what the generator knows: front door, floor, side, sign, sound, smell. "Fook On, second floor. If you smell fish you've gone too far." The journal keeps the words. Asking again on the way shortens the route.
- **Rule:** generate the words from the same route as the pointer, so they cannot be wrong.
- **Data:** 25 sentence parts, a smell and a sound tag per place.
- **Effort S-M. Risk:** changing seeds; never write directions by hand.
- **Support:** E5 (few players want words only), K12, K9.

### 10. Persuade by knowing people
- **Feels:** You won them over because you listened.
- **Works:** retire the generic compliment. Each named person has two likes, one sore point and one pride, learned from their room, their topics or a friend. Using the right one works once. Gifts are items, not $5.
- **Data:** 4 tags each for 18 people; 6 temperaments for residents.
- **Effort S. Risk:** little.
- **Support:** E8 (the wheel is readable but forces you to use all four moves).

### 11. A first quarter-hour that teaches by doing
- **Works:** tap, lobby, Kwok, roof, view, first low jet. In that walk the player uses move, look, talk, topic, one check, the bag, the pointer and one shortcut. No tutorial windows beyond a single line each. Ask new players to talk aloud and say nothing yourself.
- **Data:** 8 one-line hints, each shown once.
- **Effort S. Support:** E4 (Morrowind's harsh start), G1 (paid strangers' playthroughs were very valuable), G7.

### 12. Comfort, saving and a story checker
- **Works:** text size, remappable keys, camera speed, reduced motion, sound captions, separate volumes, no colour-only signals. Three save slots, autosave on sleep and stage change, export and import as a file (browser storage can vanish), a version number that is actually read, with upgrades (now needed for family saves). A checker script walks every quest and flags dead nodes, stages nobody sets, items never given and main steps with no unskilled route.
- **Effort S-M. Support:** G7, E2 (our stages in tens, moving only forward, already match good practice), G1 (regressions hurt).

### 13. Shortcuts as the travel network
- **Works:** no teleport. Six known routes open through people: a back stair, a workshop let-through, a ladder, a plank, a passage, a window. Marked on the map once walked. Later, a porter leads you anywhere you have been, with a line of gossip on the way.
- **Data:** 6 links, 6 favours.
- **Effort S-M. Risk:** needs generator support for every seed. **Support:** K9, K16; Morrowind's in-world transport (GK).

### 14. A family, not a replay
- **Feels:** "You're Mei's girl." Your kettle was somebody's.
- **Works:** full plan in GENERATIONS.md. Each life has a real ending. The heir keeps all items, money and the home; quests, flags and standings reset, and the city is years older. The four endings decide the next story. Each background still gets one private quest and one door only it opens.
- **Data:** a table scene, an heir creator, a family book, fates for named people, one new story.
- **Effort L; the small version is M. Risk:** content appetite. Hand-write three stories, then use the template.
- **Support:** owner's decision; G3, G4, E10 (no single right answer), E9 (the world should not rise to match you: fixed checks, never scaled).

### 15. The letter with a date in it
- **Works:** the clearance notice closes every life. You help people decide, carry, argue and record. Some are relieved, some are not. Clear by quarters, so the city stays playable, and say who is gone.
- **Effort M. Risk:** needs care and a knowledgeable reader. Build it with 14, after the first slice works.
- **Support:** K12, K14, K5.

## Skip
Combat, stealth, hunger and thirst bars, gangs as a faction, endless generated errands, 700 speaking tenants, romance, scaled difficulty, full voice acting, a skill tree screen, multiplayer. Do not port engines until one building is fun: a port solves none of the problems above.

## Build one slice first
Lucky Court only, one day, a fresh player, no help. Include the clock, noon water, eight timetabled residents, ten recipe flats, sound layers 1-3, one agreement and three rumours. If players climb to the roof without being told, build out to the other houses. If they do not, fix that before adding anything.

**Four questions for playtests:** Where did you want to go next, and why? Whom do you remember by name? When were you lost, and was it nice? What would you do tomorrow?

## Owner's decisions (23 December 2026)

- Kam Shing stays free. Choose engines and libraries on that basis.
- The kettle always stays with the family. No heir can give it away: home is where family is.
- The farewell table stands in the square, under the lanterns.
- Next up when work resumes: sound, then the owner's own notes from playing.
