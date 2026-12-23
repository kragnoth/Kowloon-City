# Kowloon City

A retro 3D RPG in the browser: walk a generated walled city of stacked flats, caged balconies and neon signs, with a character creator in the spirit of late-90s RPGs. The look blends the N64, PS2/PS3 and 3DS eras.

By Kragnoth. Reference art generated with Gemini.

## Run it
The game is plain ES modules with no build step. It loads three.js and two fonts from public CDNs.

    cd game
    python3 -m http.server 8000

Then open http://localhost:8000

## Layout
- `game/` the game itself. `city.js` generates the city, `people.js` the residents, `main.js` runs the loop.
- `tools/` Python scripts that turn the art sheets into meshes and textures. Run them from inside `tools/`. They need numpy, scipy, opencv and Pillow.
- `art/gemini/` the source sheets.
- `tests/` browser tests and screenshot scripts.
- `SPEC.md` the data formats shared by the story, the dialogue system and the world.
