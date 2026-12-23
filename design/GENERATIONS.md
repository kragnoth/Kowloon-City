# Generations: one key, many hands

Owner's rule: each story **ends**. Then a child or sibling takes over with the current inventory and money, and gets a **new** story. Source ids are in SOURCES.md.

## The last day
1. Three days after the vote, a dated notice goes up: this quarter will be cleared.
2. **A final chapter of three to five days.** Unfinished errands become lines in the family book, not failures.
3. **The table.** On the last evening, everyone who likes you brings a dish. Each has one line about what you did.
4. **Pack the bag.** Pick up to three things and say why they matter, from three short choices each. These become keepsakes.
5. **Hand over the key.** The old life ends by giving, not by dying.
6. Fade. "Some years later." The new person holds the same key. It still sticks.

Ask before the notice goes up; a player may stay as long as they like.

## Who comes next
Offer two or three people:
- **A child**, raised in the skipped years. No other parent need be named.
- **A younger sibling**. Fewer years pass.
- **A neighbour's child** you took in. Equal in every way.

**Creator, with family features** (sibling and child):

| look field | rule |
|---|---|
| `skin` | parent's index, or one step either way (0-7, already light to dark) |
| `build` | parent's, or one step either way (0-3) |
| `height` | parent's, up to .05 either way, kept in .88-1.12 |
| `hairC` | natural colours 0-4; if the parent was grey or dyed, use their first recorded natural colour, else 0-2 |
| `face` | suggest the parent's `face % 4`, in the row for the heir's sex |

All are suggestions the player can change. A taken-in child starts from `randomLook()`.

## What carries over
- **All money and all ordinary items.**
- **Home** and every upgrade.
- **Keepsakes**, with a line: "Yau's kettle. Then Mei's. She never learned to fill it halfway."
- **Finished quest objects** (the water book, a kite) become keepsakes and stop opening old scenes.
- **A name.** "You're Mei's girl." People who knew the parent start at `50 + (their liking - 50) × 0.4`; their children at half that effect.
- **A family trait.** Pick one unlock the parent earned at level 6 or higher; the heir has it from the start. If none, the parent's best skill gets +1. Other skills come from a new background. Two traits at most are active.
- **The family book.** One page per life: look, days lived, ending, keepsakes, three things people remember.

**Resets:** quests, story flags, group standing, persuasion history, day count.

**Balance.** A rich heir is a reward. Offer bigger wishes, not raised costs: a second room, stair lamps for everyone. Keep checks fixed (E9).

## How the city changes
**What clearance means here.** The real city was cleared entirely, and many lost a community they valued (K12, K14). In our fictional one, choose **clearance by quarters**: the blocks around Lucky Court go, some neighbours leave for good, and others build again around the houses still standing. Say plainly who is missing.

*Later, as a finale:* the whole block goes, and the community carries its doors and signs to the next one.

**Time.** About 18 years for a child, 8 for a sibling. Never print a year.

| thing | between lives |
|---|---|
| Map | new seed; the three named houses exist in every seed, so home survives |
| Named people | each gets one fate: stayed, retired upstairs, moved away, or handed over to a child. |
| Shops | same trade, new hand |
| Signs and prices | a few signs repainted; prices up a small, flat, visible step |
| Water and power | start from the last ending, with one new trouble |
| Sound | one trade falls silent, one arrives |

## The second story
Three outlines cover the four endings of *What the Tap Said*.

**1. The Rota** *(ending 100, pump mended)*. The rota is now a rulebook. The pump runs, but newcomers on the cleared side have no turn on it. *Choice:* open the rota and risk shortage, dig a second well with shared debt, or keep the rule. *Heart:* fairness between those who built it and those who came late.

**2. An Address** *(ending 110, the mains)*. Kam Shing has bills, numbers and inspectors. Forty flats are missing from the register, including one belonging to somebody everyone loves. *Choice:* register everyone at a cost, hide the forty, or argue for a new kind of address. *Heart:* what it costs to be counted.

**3. Dry Side** *(endings 120 and 130, sold or shut)*. Water comes by truck, or by bucket. Under Fook On, an old green pipe is found warm: someone has been running it at night. *If sold,* it robs the trucks. *If shut,* a neighbour is doing alone what the parent refused. *Choice:* expose it, join it, or make it public and mend the quarrel. *Heart:* answering for a parent's decision.

In each, somebody hurt by the parent's ending says so early.

## Template for every later life
Fill six slots from tables, as short conditional scenes (G3):
1. **Shared thing:** water, light, stair, roof, school, name, noise.
2. **Old promise:** something a page of the family book says was settled.
3. **Who it failed:** one named person's child.
4. **Newcomer:** someone who needs it changed.
5. **Three answers:** share it, sell it, keep it. Each names its loser first.
6. **Farewell:** what is on the table on the last night.

Four to six stages, two side errands. Never repeat a shared thing twice running. Hand-write lives one to three; the template then gives shorter, gentler ones, not equals.

## State and save
```js
// rpg.js state, V = 2
S.gen = 1; S.story = 'tap'; S.lifeId = 'l1';
S.family = [{id:'l1', name, look, relation:null, bg, story:'tap', end:100,
  days:14, skills:{talk:6,...}, trait:null, remembered:['kite','fund'], cause:'handover'}];
S.heir = {trait:'talk6', knownAs:'l1'};
S.keepsakes = [{item:'waterbook', from:'l1', line:'k_bill'}];
S.home = {upgrades:['lamp','bench']};
S.world = {seed, fates:{lau:'handed'}, priceUp:1, water:'mains'};
```
- `clean()` rebuilds the state from known fields, so **anything not added there vanishes on load**. It also drops items missing from `story.items`, so all stories must share one item table or heirlooms disappear.
- `newGame()` starts from `fresh()`. Add `handover(heir)`: build the next state, check it, copy the old save to `rpg.backup`, then write once.
- `v` is written today but never read. Read it, and migrate old saves: `family:[]`, `gen:1`, `story:'tap'`.
- `look`, `seed`, `pos` and `bg` live outside the rpg save. Hand all of them over together, and clear `pos`, or the heir may wake in a wall.
- Stories become `stories[id]`; `createRPG` picks one by `S.story`. Prefix quest and flag ids by story.
- Keep full pages for the last 12 lives; shorten older ones.
- "New life" erases everything. Rename it "New family" and offer an export first.

## Smallest version that feels wonderful
1. The table scene, from existing quest outcomes.
2. One heir, a child, with inherited looks.
3. All money, items and home, plus **one** keepsake.
4. New seed; five named people with fates.
5. The family book, two pages.
6. One second story: **An Address**.

**Test:** does the player say the parent's name aloud in the first five minutes? If not, fix the table scene before adding anything.


## Proposal: the third life, "Nine Seconds" (story agent)
The playtester loved objects and sentences that come back, so the third story is made of them.

**Shared thing:** quiet. The jets will stop, because the airport is moving. For three lives, nine seconds were the only thing that everybody did together.
**Old promise:** "You take the thing as far as the corner, and you turn." Every page of the water book ends with an empty line, and now the book is full.
**What happens:** the houses are listed as a heritage site. An honest curator wants each heirloom, its owner and its sentence, behind glass. The heir must carry the kettle, the bell, the ruler and the bucket back to the families they came from, and hear each story told differently.
**Three answers:** put it all behind glass, so that it lasts; give it all back, so that it is used and lost; or keep a lending room, where everything goes out and must come home.
**Last scene:** the last jet. Everybody stops. Then nobody starts again until somebody rings the bell.
