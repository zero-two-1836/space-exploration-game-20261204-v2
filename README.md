# The Meridian Survey

[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/zero-two-1836/space-exploration-game-20261204-v2/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/zero-two-1836/space-exploration-game-20261204-v2/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

A complete space exploration game that runs in a desktop browser from its
own static files — no build step, no network requests, no library.

## The game

You pilot the survey ship **Meridian** out of Station Halo into a system of
seven worlds. Chart every world, recover three relic signals, and come home
before your fuel or your hull runs out.

- **Fly** with WASD or the arrow keys — thrust and drift, not grid movement.
  Click anywhere to set a course and the ship steers itself there.
- **Scan** a world with E when you are in range. A scan beam and an
  expanding ring answer you, and a finished survey banks data and writes a
  line in the discovery log.
- **Mine** mineral shards drifting between the worlds, and dodge the
  asteroid belt — every strike costs hull.
- **Dock** at Station Halo (fly in slow, or press D close by) to refuel,
  sell survey data and minerals for credits, and buy engine, hull and
  scanner upgrades.
- **Win** by charting all seven worlds and recovering all three relic
  signals. **Lose** by running out of fuel adrift, or by breaking your hull
  on the rocks.

## The worlds

Aurelia (ocean), Kestrel (desert), Brume (ringed gas giant), Glacis (ice),
Pyra (lava), Verdant (jungle) and Cinder (barren) — each with its own
palette, surface and story, under coloured nebulae and a three-layer
parallax starfield. The sector map tracks what is charted and where the
relic signals wait.

## Play it

```sh
node serve.ts
```

Then open http://localhost:8080 in desktop Chrome. Keyboard and mouse.

`?seed=N` fixes the system's layout; `?shot=title|play|scan|win` stages a
screenshot scene from the real game.

## Layout

- `game/index.html` — the page; a full-window canvas.
- `game/src/config.js` — tuning, the seven worlds, the economy.
- `game/src/random.js` — the seeded generator behind the system.
- `game/src/world.js` — the state and the rules: flight, survey, docking,
  trade, win and lose.
- `game/src/ship.js` — how the survey ship looks, its trail and sparks.
- `game/src/render.js` — the sky, nebulae, planets, station, scan effects
  and the title, docked, win and lose screens.
- `game/src/hud.js` — the resource bar, the discovery log, the sector map.
- `game/src/input.js` — keyboard and mouse.
- `game/src/audio.js` — sound effects made with the Web Audio API.
- `game/src/shots.js` — the four screenshot scenes, played by autopilot.
- `game/src/main.js` — boot and the one loop.
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to
  `/output` and writes `/output/dossier.json`.
- `screenshots/` — four real renders of the game, taken in a browser.

## License

MIT — see `LICENSE`.
