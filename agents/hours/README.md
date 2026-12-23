# Hours (site/hours.js, site/schedules.json)
**Install:** `python3 agents/hours/apply.py site --check`, then without `--check`. Patches main.js, rpg.js and city.js, or writes nothing if one spot has changed. Safe to run twice.
- Clock: one game minute a second, paused while busy() (talk, menus) . `g.hour` 0-24, saved in the game state and with `pos`. Sleep sets 7:00. Dawn without sleep does NOT start a new day: both stories count deadlines in days and write a missed one into the ending.
- Light: city.js bakes a second vertex colour `sk` (sky share, openness, glow kind); everything else is uniforms, keyframes in `K`. No rebaking.
- Weather: `weather(day,hour,seed)`; day 1 is wet, later about two days in five.
- Timetable: schedules.json is cut from agents/design/schedules.json. Only unnamed people move, and only while hidden from the camera.
- Meeting: 11 listeners and 6 at windows while the first story's `water` is at 80 and the day has reached `meetday`.
- Generation: `generate(seed,mats,gen)` changes paint, signs, stock, pipes and house A's lobby; streets, houses and places stay.
**Pictures:** `HOURS=7,12.5 DAY=3 MODE=ps3 GEN=2 SITE=... python3 tests/hours_shot.py name views...`
