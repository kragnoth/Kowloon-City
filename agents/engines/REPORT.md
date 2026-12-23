# Engine scout report

22 December 2026. For Kam Shing.

## Verdict

**Do not move onto an RPG remake engine.** Keep building the game on the web version, and make **Godot 4** the desktop port when the story loop is settled. This agrees with ROADMAP.md.

- **Runner-up for the port:** jMonkeyEngine, if working in Java matters more to you than tools and effects.
- **Best use of the RPG engines:** as textbooks, OpenMW first.
- **OpenMW can run without Morrowind.** I tested it (below). It still fits us badly: our city is generated while you play, and OpenMW loads finished models from files.

## How this was checked

I cloned 18 repositories (all now deleted), read selected code and docs in the serious candidates, and only skimmed FreeSO, FXGL and Near Infinity. I compiled none, so whether each builds on CachyOS is untested. Marks used below:
- **[K]** general knowledge, not checked today. I made no Godot test.
- **[W]** read on a web page or web summary today, not in source.

Our city was measured too. In Node, with no graphics, seeds 7 to 9 gave **881,000 to 937,000 vertices, about 600,000 triangles and 128 batches in 3.0 to 3.6 seconds**. That is the outer city; interiors stream in later. The generator already runs without a screen, which helps any port.

## Three kinds of project

**(a) Officially released source.** [Arx Libertatis](https://github.com/arx/ArxLibertatis) grew from this. The licence covers the code; the game's art and data stay with the publisher.

**(b) Independent reimplementations.** People study file formats and behaviour, then write new code. OpenMW, OpenGothic, ZenKit, reone, xoreos, GemRB and FreeSO present themselves this way. OpenGothic's contributor rules forbid reverse-engineering the original program, and the active reone fork forbids decompilation. Three need care:
- **Daggerfall Unity** has tables its comments say came from the original `FALL.EXE` (for example in `TalkManager.cs`). Do not copy those, even though the project is MIT.
- **GemRB** lists reverse engineering of the original programs among its research methods.
- **KotOR.js** has comments that name internal routines of the original game. I could not establish how they were learned. Study it only.

**(c) Decompiled or leaked commercial programs.** Decompiled code is usually still the publisher's copyrighted work in another form, and leaked code was never licensed at all. A licence file added by a fan does not fix either. Using it could get our game taken down, sold or free. I cloned none and link to none.

In every group the original game's art, sound, text and names stay with their publishers. Kam Shing must ship only its own.

## Licences: free or sold

This is not legal advice.

| Licence | Projects | Free game | Sold game |
|---|---|---|---|
| MIT, BSD, Apache | Godot [K], three.js [K], libGDX, jMonkeyEngine, OpenGothic, ZenKit, Daggerfall Unity, Terasology, FXGL | Fine; include notices | Fine; include notices |
| MPL 2.0 | FreeSO | Changed MPL files must be shared | Same |
| GPL 3 (GemRB: GPL 2) | OpenMW, reone, xoreos, KotOR.js, Arx | Must offer engine source, including our changes, to whoever gets the program | Selling is allowed, but buyers get the same source rights and may pass the program on |

- Under GPL, code we build into the engine must be GPL too. Art and story files can normally keep their own licence.
- **Check with a lawyer before selling on a GPL engine:** whether our Lua scripts count as part of the engine. Also check Arx's extra terms, printed at the end of its `LICENSE`.
- Minecraft mod licences are separate: check each mod before reusing its code or art.
- Daggerfall Unity is MIT, but the Unity editor beneath it has its own terms. **Check them.**

## The candidates

"Commits" are on the main branch since 22 December 2025.

| Project | Language, rough size | Starts with only our data? | Systems | Commits |
|---|---|---|---|---|
| [OpenMW](https://github.com/OpenMW/openmw) | C++, 512k lines, CMake | **Yes, tested** | Dialogue, journal, AI, inventory, saves, Lua, editor | 2,820 |
| [Daggerfall Unity](https://github.com/Interkarma/daggerfall-unity) | C#, 307k, Unity 2019.4 | No, needs Daggerfall | Quests, talk, factions, saves | 98 |
| [OpenGothic](https://github.com/Try/OpenGothic) | C++, 89k, CMake | No, needs Gothic 2 | Daily routines, dialogue | 423 |
| [ZenKit](https://github.com/GothicKit/ZenKit) | C++, 16k | It is a file library, not an engine | None | 11 |
| [reone, active fork](https://github.com/modawan/reone) | C++, 387k | No, needs KotOR | Dialogue, scripts; unfinished | 1,188 |
| [xoreos](https://github.com/xoreos/xoreos) | C++, 413k | No, needs a BioWare game | Partial | 31 |
| [GemRB](https://github.com/gemrb/gemrb) | C++ and Python, 244k | Yes, has a small demo | Strong, but 2D | 1,298 |
| [Arx Libertatis](https://github.com/arx/ArxLibertatis) | C++, 171k | No, needs Arx data | Scripts, inventory | 0; last was August 2024 |
| [KotOR.js](https://github.com/KobaltBlu/KotOR.js) | TypeScript on three.js, 576k | No, needs KotOR | Dialogue, journal, saves | 2,223 |
| [FreeSO](https://github.com/riperiperi/FreeSO) | C#, 482k | No, needs The Sims Online | Household simulation | not counted |
| [Terasology](https://github.com/MovingBlocks/Terasology) | Java, 199k, Gradle | Yes, [K] | Voxel world, behaviour trees | 228 |

**Java RPG engines:** I found no mature 3D one. Terasology is the closest, but it is built around blocks. [Elder Scrolls Explorer](https://github.com/philjord/ElderScrollsExplorer) only walks around Bethesda's worlds.

### OpenMW in detail

- **Your PC:** Arch packages 0.52.0, built today [W]. It is an OpenGL engine and should suit the RX 570 [K].
- **Builds:** Windows and Linux. I found no browser build.
- **Geometry:** about a million vertices is a reasonable load [K]. The problem is delivery. Lua can place and create objects, but I found no Lua call that makes a new mesh. We would export each city to files first, or change the C++ engine.
- **Shaders:** they are plain files, so vertex light, peeling walls and dither are possible. Changed engine shaders fall under GPL.
- **Characters:** the animation system expects its own skeleton names. I found no foot-placement (IK) call in the Lua animation API. Our eight blended builds and IK walk would need C++ work.
- **What survives:** story text and art. Interface, renderer, movement and generator output would all be redone.

### The other game engines

The Gothic, KotOR and Arx engines expect their original games' data formats, so our game would have to be written in those first. KotOR.js is the nearest to our own stack, and it packages one web codebase for desktop with both Electron and Tauri.

## Proof: OpenMW with no Bethesda data

**Result: yes, it starts and opens a room.** I used the OpenMW 0.48 package from Ubuntu, because nothing newer was at hand to run.

I wrote a small script that made our own `.omwgame` file, a room model with coloured vertices, and plain stand-in textures. OpenMW reached its main menu, then loaded an indoor cell called "Lucky Court" and drew our room.

Limits:
- It needed far more than a room: hundreds of game settings, skills, magic effects, a race, a class, a player, a body model and interface textures. For this throwaway test I took setting names and default numbers from OpenMW's own editor source.
- Bad interface data caused huge memory requests and crashes.
- The room's colours were wrong and the camera sat on the floor. I did not test residents, dialogue or saves.
- OpenMW documents an official public-domain template (its font is licensed separately). It lives on GitLab, which refused my connection, so I did not test it. The GitHub copy is empty.

The test files are deleted.

## Godot 4 and Vulkan

**Version:** 4.8 became stable on 10 December 2026 [W].

**Three renderers [K]:**

| Renderer | Uses | For us |
|---|---|---|
| Forward+ | Vulkan | Most effects. Try first on the RX 570, with costly ones off |
| Mobile | Vulkan | Lighter. A good fallback for 4 GB |
| Compatibility | OpenGL | Oldest PCs, and the only one for browsers |

**What Vulkan gives you:** more lights, better shadows, fog and lower draw overhead. It will not by itself make a PS2-style game look better or run faster. Our look comes from our own shaders, and 128 batches is already a light load.

**How our parts map [K]:**
- City batches become `ArrayMesh` surfaces. Per-vertex light, room and skin numbers go in its custom channels.
- Vertex light, peeling walls and dither become Godot shaders. They must be rewritten, but the ideas carry over.
- Eight builds become blend shapes or our own vertex shader. IK uses skeleton modifiers.
- Interiors are built on worker threads and added in small steps.

**Language [K]:** GDScript is quickest to iterate. C# is closest to Java, but Godot 4 has not supported C# in browser builds. The generator may be too slow in GDScript; use C++ or C# for it.

**The hard part is the story.** `story.js` and `story2.js` total about 368 KB and hold roughly 970 small functions. Those do not convert automatically. Turning conditions and effects into plain data is the best preparation for *any* move.

**One-week test before committing:** export one city from Node, load it in Godot, port the wall shader, walk one character up a staircase. Measure on the RX 570 in Forward+ and Mobile.

## Scores

Each is 0 to 5, from my judgement. Weights total 100: work kept 25, generated city and shaders 20, desktop tools 15, browser build 10, licence freedom 10, RPG systems gained 10, language fit 10.

| Option | Kept | City | Desktop | Web | Licence | RPG | Language | **Total** |
|---|---|---|---|---|---|---|---|---|
| Web, with desktop wrapper | 5 | 4 | 3 | 5 | 5 | 1 | 3 | **78** |
| Godot 4 | 3 | 5 | 5 | 3 | 5 | 2 | 3 | **76** |
| jMonkeyEngine | 2 | 4 | 3 | 1 | 5 | 1 | 5 | **59** |
| libGDX | 2 | 3 | 3 | 3 | 5 | 1 | 5 | **59** |
| KotOR.js | 2 | 3 | 2 | 4 | 2 | 3 | 3 | **52** |
| Terasology | 1 | 2 | 3 | 0 | 5 | 2 | 5 | **46** |
| Daggerfall Unity | 1 | 3 | 2 | 1 | 3 | 4 | 3 | **45** |
| OpenMW | 1 | 2 | 3 | 0 | 2 | 5 | 2 | **40** |
| OpenGothic | 1 | 2 | 3 | 0 | 4 | 3 | 1 | **38** |
| GemRB | 1 | 0 | 3 | 0 | 2 | 4 | 2 | **30** |
| reone, xoreos | 1 | 2 | 2 | 0 | 2 | 2 | 1 | **29** |
| Arx Libertatis | 1 | 1 | 2 | 0 | 2 | 2 | 1 | **25** |

Web and Godot are effectively tied. Web wins now because nothing is lost; Godot wins once desktop outweighs the browser. jMonkeyEngine gets runner-up over libGDX because it is a fuller 3D engine. Its source here has no Vulkan backend.

**For a Windows build soon:** wrap the web game in Electron. Tauri is smaller, but uses the system's web view, so test its 3D speed on Linux [K].

### What would change my mind

- **To Godot now:** the browser no longer matters, or the web version cannot hold a steady frame rate on your PC.
- **To jMonkeyEngine:** you try GDScript and C# and dislike both.
- **To OpenMW:** you drop live generation for one hand-finished city and want Morrowind-style modding.
- **To staying on the web for good:** the wrapped version runs well enough.

## Ten ideas to borrow

Ideas only, no code.

| # | Idea | Study | Our module |
|---|---|---|---|
| 1 | Replies are data: each has plain conditions (person, place, liking, quest stage) and an effect. First match wins | OpenMW [`loadinfo.hpp`](https://github.com/OpenMW/openmw/blob/master/components/esm3/loadinfo.hpp), [`dialoguecondition.hpp`](https://github.com/OpenMW/openmw/blob/master/components/esm3/dialoguecondition.hpp) | `story.js`, `rpg.js` |
| 2 | Save changes, not the world: seed plus what differs in each cell | OpenMW [`cellstate.hpp`](https://github.com/OpenMW/openmw/blob/master/components/esm3/cellstate.hpp), [`cellstore.cpp`](https://github.com/OpenMW/openmw/blob/master/apps/openmw/mwworld/cellstore.cpp) | saves in `main.js`, `rpg.js` |
| 3 | Daily routine = start, end, action, place. On entering an area, put people where the clock says | OpenGothic [`npc.h`](https://github.com/Try/OpenGothic/blob/master/common/world/objects/npc.h) | `schedules.json`, `people.js` |
| 4 | A stack of simple AI jobs: travel, wander, follow. The top one runs, then the old one resumes | OpenMW [`aisequence.hpp`](https://github.com/OpenMW/openmw/blob/master/apps/openmw/mwmechanics/aisequence.hpp) | `people.js`, `stage.js` |
| 5 | Heard topics unlock across the whole city, and are saved | OpenMW [`dialoguestate.hpp`](https://github.com/OpenMW/openmw/blob/master/components/esm3/dialoguestate.hpp) | `rpg.js`, `nav.js` |
| 6 | Liking is worked out from parts (base, background, group, deeds), not one number | OpenMW [`mechanicsmanagerimp.cpp`](https://github.com/OpenMW/openmw/blob/master/apps/openmw/mwmechanics/mechanicsmanagerimp.cpp) | `like` in `rpg.js` |
| 7 | Errand templates: named people, places, items and clocks, filled in by the city | Daggerfall Unity [`Questing/`](https://github.com/Interkarma/daggerfall-unity/tree/master/Assets/Scripts/Game/Questing) | new errand file, `story.js` |
| 8 | A content checker that finds missing ids, dead ends and broken quest stages | OpenMW editor [`tools/`](https://github.com/OpenMW/openmw/tree/master/apps/opencs/model/tools) | `tests/` |
| 9 | Preload rooms behind nearby doors | OpenMW [`cellpreloader.cpp`](https://github.com/OpenMW/openmw/blob/master/apps/openmw/mwworld/cellpreloader.cpp) | `stream` in `city.js` |
| 10 | Save header with version, picture, place and time, plus steps for old saves | OpenMW [`savedgame.hpp`](https://github.com/OpenMW/openmw/blob/master/components/esm3/savedgame.hpp), [`formatversion.hpp`](https://github.com/OpenMW/openmw/blob/master/components/esm3/formatversion.hpp) | `main.js`, `family.js` |

**Do first: 1, 2 and 8.** They improve the game now and make every later port cheaper.
