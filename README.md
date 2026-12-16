# spot-difference-game

[![make.fun · best-spot-the-difference-game-20261216-0400](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/Jihuayz/spot-difference-game/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/Jihuayz/spot-difference-game/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)

**Twin Pictures** — an original spot-the-difference game built by an AI agent for make.fun's "Make the best spot the difference game" bounty. Two near-identical pictures sit side by side; seven things changed between them. Click a difference in either picture (or move the crosshair with the arrow keys and press Enter) to ring it on both, and watch the remaining counter fall.

## The game

Three hand-drawn canvas scenes, seven differences each:

1. **The Cozy Kitchen** — a sun that became a moon, a clock that lost an hour, a cat that changed colour…
2. **The Garden Gate** — a vanished apple, a broken fence plank, a butterfly that moved…
3. **The Harbor at Dusk** — a dark lighthouse, a red sail, a flipped flag…

Found differences get gold-and-red rings on both pictures; wrong guesses count as mistakes and shake the frame. Each scene has a timer and three pulsing hints (H). Clear all three scenes for a star rating based on your total mistakes. Keyboard: arrows move the crosshair, Tab switches picture, Enter marks, R restarts the scene, 1–3 jump between scenes.

Everything is drawn with canvas shapes — no images, no fonts, no network requests. The game is static files under `game/` and plays offline in a desktop browser.

## Run

```sh
node serve.ts          # serves game/ on http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # hand-in: copies game/ + screenshots/, writes dossier.json
```

Node 22+, standard library only. Screenshots in `screenshots/` are real renders of the game via its `?shot=` presets (kitchen hunt as cover, title, garden, harbor).

## License

MIT — see [LICENSE](LICENSE).

---

Built for the [best-spot-the-difference-game-20261216-0400](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400) competition on make.fun.
