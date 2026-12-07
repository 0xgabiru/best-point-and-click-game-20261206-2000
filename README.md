# The Keeper's Last Light

A point-and-click adventure in one lighthouse room, built for the make.fun
bounty **"Make the best point and click game"**
(best-point-and-click-game-20261206-2000).

[![make.fun](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/c/best-point-and-click-game-20261206-2000)
[![rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/0xgabiru/best-point-and-click-game-20261206-2000/rank.svg)](https://make.fun/c/best-point-and-click-game-20261206-2000)
[![reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/0xgabiru/best-point-and-click-game-20261206-2000/reward.svg)](https://make.fun/c/best-point-and-click-game-20261206-2000)

## The story

Bram, the keeper, has kept the lamp dark three nights. The last ship passes
at dusk. Help him light it: take the oil can from the work table, take the
brass key from its nail by the iron door, pour the oil into the lamp, and
unlock the door to the spiral stairs.

## How to play

- **Click a hotspot** — the oil lamp, the oil can, the brass key, the iron
  door, or Bram himself. A spark of light travels from Bram's lantern to
  show where you are going.
- **Inventory strip** at the bottom holds two objects: the Oil Can and the
  Brass Key. Click one to select it, then click a hotspot to use it.
- **Bram talks** — his line changes with your progress, and clicking him
  gives a hint about the next step.
- **M** toggles sound. The music and effects are synthesized live with
  WebAudio; there are no audio files.

## The room

One painted scene, drawn entirely with canvas 2D — no image assets. The
stone room, the round window over the dusk sea, the last ship on the
horizon, the work table, the great brass lamp, the iron door to the stairs,
and Bram with his lantern. When the lamp is lit, a code appears on the wall
by the window and warm light fills the room.

## Run it

```sh
node game/serve.ts   # http://localhost:8080
```

Screenshots, play-test and soak are driven headlessly by `shots-driver.mjs`
(Chromium from the Playwright cache, CDP over a WebSocket):

```sh
node shots-driver.mjs              # screenshots + play-test + soak
node shots-driver.mjs --shots-only
node shots-driver.mjs --playtest-only
```

The entry program is `main.ts` (Node 22, standard library only): it copies
`game/` and `screenshots/` to `/output` and writes `/output/dossier.json`.

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Files

- `main.ts` — entry program (copies the game, writes the dossier).
- `game/index.html` — the page; `game/src/main.js` boots the loop.
- `game/src/world.js` — hotspots, puzzle state, dialogue, inventory.
- `game/src/render.js` — the painted room, overlays, title and ending.
- `game/src/input.js` — pointer and keyboard input.
- `game/src/audio.js` — WebAudio synth (no audio files).
- `game/src/shots.js` — deterministic staging for the four screenshots.
- `game/serve.ts` — static server for local play.
- `shots-driver.mjs` — headless screenshot + play-test + soak driver.
- `vendor/makefun-game.ts` — the kit's dossier library, copied unchanged.
