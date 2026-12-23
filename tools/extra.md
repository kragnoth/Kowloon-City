# extra.webp: sources and licence
Built by `python3 agents/extra.py` (about 1 min; needs numpy, scipy, opencv, pillow, cairocffi). No outside textures were downloaded, so there is no third-party licence. Everything is the owner's Gemini sheets (index as in names.py) or drawn by the script.

| # | tile | source |
|---|---|---|
| 0 | mosaic | real tiles cut from trims sheet 16, recoloured; grout and layout drawn |
| 1 | painted brick | drawn |
| 2 | patched tin | drawn |
| 3 | bare concrete | wall sheet 13 repainted grey; form lines and tie holes drawn |
| 4 | risers | drawn; order down: red, teal, ochre, green; each strip wraps sideways |
| 5 | tread/landing | wall sheet 13 repainted; joint line on the tile border drawn |
| 6 | corridor wall | interiors sheet 29 (lower left); moulding replaced by a painted line, skirting and scuffs drawn; wraps sideways only |
| 7 | hex floor | drawn |
| 8 | roof felt | drawn |
| 9 | roof concrete | wall sheet 13 repainted; puddles, cracks, moss drawn |
| 10 | wire mesh | drawn; wraps sideways only; alpha |
| 11 | folding gate | drawn; one full gate per tile; alpha |
| 12 | meter panel | drawn |
| 13 | pigeon coop | drawn |
| 14 | wall shrine | drawn; wall behind from sheet 13; no writing |
| 15 | notice board | frame from trims sheet 16 timber; papers drawn, all blank |

Colour is bled under transparent pixels in 10 and 11, so no halo; alphaTest around 0.4 works. Rebuild some tiles only: `python3 agents/extra.py 5 10` (uses agents/.cache).
