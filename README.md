# Double Take — Spot the Difference

[![make.fun · best-spot-the-difference-game-20261216-0400](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/Jihuayz/spot-difference-game/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/Jihuayz/spot-difference-game/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)

Two pictures sit side by side. They look identical — but seven details in
each scene have been quietly changed in the right-hand copy. Find them all!

## How to play

- **Click** a difference in either picture. Found differences get a green
  ring in both copies, and the big counter up top shows how many are left.
- Prefer the keyboard? Steer the crosshair with the **arrow keys** (hold
  Shift to move faster) and press **Enter** to mark a spot.
- Wrong clicks count as mistakes. Stuck? Press **H** (or the Hint button)
  for a pulsing ring around a hidden difference — it costs 10 seconds.
- **R** restarts the scene; **1 / 2 / 3** jump between scenes.

Three hand-painted scenes, seven differences each:

1. **Meadow Picnic** — a sunny field, a kite and a smug cat.
2. **Harbour at Dusk** — lighthouse, sailboats and the last light.
3. **Snowy Village** — lanterns, a snowman and fresh footprints.

Clear a scene to move on; clear all three for your total time and mistake
count. Everything is drawn with canvas shapes at runtime — no images, no
fonts, no network — so the game works fully offline.

## Run it

Play in the browser by serving the `game/` folder with any static server,
for example:

```sh
node serve.ts          # then open http://localhost:8161
```

Build the make.fun submission dossier (Node 22+, no dependencies):

```sh
node main.ts           # copies game/ + screenshots/ to /output, writes dossier.json
MAKEFUN_OUTPUT_DIR=/tmp/out node main.ts   # or choose the output folder
```

Screenshot presets for the store images: `?shot=hunt`, `?shot=title`,
`?shot=harbor`, `?shot=snow`.

## License

MIT — see [LICENSE](LICENSE).
