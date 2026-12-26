# Lantern Vale — The Open Vale

[![make.fun bounty](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/Av1anJay/lantern-vale-20261224/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/Av1anJay/lantern-vale-20261224)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/Av1anJay/lantern-vale-20261224/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/Av1anJay/lantern-vale-20261224)

An original open-world exploration game in one static page. The Lantern Vale is a
hand-placed valley — village, windmill, farms, forest, a winding river with two
bridges, Mirror Lake with its lighthouse, a castle, snowpeak and a desert ruin —
much larger than the screen, crossed on foot, by pony cart, or by sail boat.
Relight the five sleeping beacons in any order you choose; the route is yours.
A letterboxed opening sweep glides from the festival square to the first
sleeping beacon before handing you control (any key skips it), lit beacons
throw pillars of light across the vale with firework rings when they catch,
and a golden edge arrow always points toward your objective.

Pure static HTML/canvas: no libraries, no image or audio files, nothing fetched.
Every tree, house, character, cart, boat and sound is generated in code
(vector art + WebAudio synthesis), and the whole game runs offline in a desktop
browser at 1280×720, CSS-scaled to fit the window. `?seed=N` reproduces a vale.

## How to play

- **Main quest:** relight the five beacons — Hearth Hill, Snowpeak, Lake Isle,
  Brighthold and the Sunken Ruin — in any order. The quest tracker always points
  to the nearest sleeping beacon, and the golden route follows real roads
  (Dijkstra over the road graph), so route choice is a real decision: cart roads
  are fast, the boat crosses the lake, shortcuts cross wild country.
- **Travel:** walk and sprint (stamina), swim slowly, board the lantern cart
  (roads make it fly) or Fisher Wren's sail boat. Lit beacons are fast-travel
  points from the full map. Click anywhere to set a waypoint.
- **The living vale:** a day–night cycle with lanterns, windows and beacon light
  columns after dark; festival bunting and paper lanterns dress the village
  square; blossom petals drift by day; weather rolls through (sun, cloud, rain,
  fog); ten named villagers wander, chat and hand out errands; sheep, chickens,
  ducks, deer and one lost ginger cat roam; birds, butterflies and fireflies
  fill the air.
- **Side errands:** deliver Postmaster Pip's parcel, find Miso the cat in the
  Whisperwood, gather moonherbs for Herbalist Sella.
- **Systems:** coins along the roads, a market shop (trail boots, star compass,
  vale map, bright lantern oil, food), 12 star shards hidden at beautiful
  places, health / energy / stamina, landmark discovery, journal, pack,
  minimap + full parchment map with legend, autosave with Continue, and a
  victory screen with a Keeper-of-the-Lanterns rating when the fifth beacon
  catches fire.

### Controls

| Input | Action |
| --- | --- |
| W A S D / Arrows | Move (camera looks ahead) |
| Shift | Sprint / gallop |
| E (or F / Space) | Talk, light a beacon, board or leave cart/boat, shop |
| M | Full map — click a lit beacon to fast-travel |
| J / Tab | Journal / traveller's pack |
| Q | Eat food (restores energy) |
| Mouse click | Set a waypoint (X clears) |
| Mouse wheel | Zoom the camera |
| 1–3 | Dialogue choices |
| Esc | Pause / close panels |

## Run it

```sh
node serve.ts        # then open the printed local address
```

Or open `game/index.html` directly in a browser. The entry program
(`node main.ts`, with `MAKEFUN_OUTPUT_DIR` set locally) copies `game/` and
`screenshots/` to the output directory and writes `dossier.json`.

## Layout

- `game/index.html` — the page and canvas.
- `game/src/config.js` — view/world sizes, speeds, palette, math helpers.
- `game/src/random.js` — seeded RNG and value noise (`?seed=N`).
- `game/src/worldgen.js` — landmarks, beacons, road graph, terrain painting,
  scatter, colliders, surfaces.
- `game/src/art.js` — all vector art: nature, buildings, people, cart, boat, animals.
- `game/src/entities.js` — villagers, animals, particles, ambient life.
- `game/src/quests.js` — quest state, shop catalogue, objectives, route finding.
- `game/src/render.js` — scene renderer: terrain, route line, day–night, weather, light.
- `game/src/hud.js` — quest tracker, minimap, full map, journal, pack, shop,
  dialogue, title, pause, help, victory.
- `game/src/audio.js` — synthesized vale theme, birdsong, water and chimes.
- `game/src/input.js` — keyboard/mouse normalised into game actions.
- `game/src/shots.js` — screenshot scene staging (`?shot=cover|map|village|beacon`).
- `game/src/main.js` — game state, update loop, interactions, saving.
- `screenshots/` — the four staged scenes, first by name is the cover.
