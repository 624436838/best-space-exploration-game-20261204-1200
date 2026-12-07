# Starlight Survey — pilot the Kestrel across the Veridia Reach

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/624436838/best-space-exploration-game-20261204-1200/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/624436838/best-space-exploration-game-20261204-1200/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

A complete, original space exploration game for the make.fun bounty
**“Make the best space exploration game”**
([bounty page](https://make.fun/bounty/best-space-exploration-game-20261204-1200)).
One HTML page, no install, no network: serve `game/` and open `index.html` in
desktop Chrome.

## The story

The Veridia Reach holds six uncharted worlds — and one silent derelict. You are
the pilot of the survey ship **Kestrel**, launched from **Harborlight Station**.
Chart every world, gather what each one offers, watch your fuel, and bring the
chart home.

## How to play

1. **Click a world** — the Kestrel flies there on autopilot and surveys it on
   arrival. Each survey takes a moment, then the world is charted and its
   resource is added to your hold.
2. **Click Harborlight Station** to dock and refuel to 100%. Fuel burns with
   every pixel flown, and the debris belt between the worlds will scrape your
   hull if you cross it carelessly.
3. **WASD / arrow keys** steer by hand when you want the wheel yourself.
   **Esc** cancels the autopilot, **P** pauses, **M** mutes the sound.
4. Chart **all six worlds**, then dock at Harborlight to complete the chart
   and win. Run out of fuel away from home and the Kestrel drifts, stranded.

- The **survey log** (bottom left) records every discovery with the mission
  clock; the HUD shows fuel, resources, worlds charted, and mission time.
- The derelict **Hollow Ark** is worth a detour: +25 salvage for the hold.
- A full run takes a few minutes. Your best resource haul is remembered on
  this machine.

## The game

- One star map, drawn entirely in code on a canvas: six original worlds
  (Vireo, Tessell, Morrow, Caldera, Pelagos, Sirocco), the Hollow Ark, a
  drifting debris belt, nebulae, and a twinkling seeded starfield.
- Synthesised sound only (WebAudio, no audio files): survey blips, discovery
  chimes, the docking clunk, a hull scrape, and a win arpeggio.
- A small complete game loop with a clear goal and a win state, reachable in a
  few minutes, plus a lose state (stranded, out of fuel) and restart.

## Files

| File | Job |
| --- | --- |
| `game/index.html` | The page: one canvas, one module script, nothing else to load |
| `game/src/config.js` | Tuning numbers, palette, the six worlds and the station |
| `game/src/random.js` | The seeded generator behind the starfield and debris |
| `game/src/world.js` | The rules: flying, surveying, fuel, the log, win and stranded |
| `game/src/render.js` | Everything the eye sees, painted in 2D |
| `game/src/input.js` | Mouse clicks and keyboard |
| `game/src/sound.js` | Every sound, synthesised with WebAudio |
| `game/src/shots.js` | The four screenshot scenes (`?shot=start\|play\|survey\|won`) |
| `game/src/main.js` | Boot and the one game loop |
| `main.ts` | Hands the game in: copies `game/` and `screenshots/`, writes `dossier.json` |
| `serve.ts` | Serves `game/` locally on http://localhost:8080 |
| `shots.json` | The four screenshots and the `?shot=` scene behind each |

## Run it

```sh
node serve.ts            # then open http://localhost:8080
# or open game/index.html directly in desktop Chrome
```

Screenshots are staged scenes of the real game (`?shot=` with `&seed=1`), taken in
a headless browser by `tools/shoot.mjs` in the work directory (not part of the repo).
`main.ts` is the hand-in: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`.

## License

MIT — see `LICENSE`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=b0yva5b9&utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards</sub>
