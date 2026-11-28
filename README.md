# turkey-run

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/vessalius12/turkey-run/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/vessalius12/turkey-run/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

Turkey Run — The Great Thanksgiving Escape: a complete, original turkey escape game
that plays offline in a desktop browser from its own files. Thanksgiving is coming and
you are the dinner: outrun the farmer, jump the hay bales, fences and ovens, duck the
carving knives, grab the corn, and cover 1500 metres to escape the farm for good.

## How it plays

- The turkey runs on its own. You jump and duck.
- **Space / ↑ / W / click / tap** — jump. **↓ / S** — duck. On-screen JUMP and DUCK
  buttons answer mouse and touch players.
- **P** — pause. **M** — sound on/off. **R** — restart on the end screen.
- Obstacles: hay bales, fences, pumpkins and wood-fired ovens to jump; carving knives
  flying high (duck under) or low (jump over).
- Treats: corn cobs (+10), golden feathers (+25), hearts (+1 life, when hurt).
- 3 lives. Every hit costs a life and lets the farmer close in — watch the gap behind
  you. Lose all 3 and you are caught. Reach 1500 m and you escape.
- Three stages, each harder than the last: Farmyard, Barnyard, Kitchen. The best score
  is kept in this browser.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 — or open game/index.html directly in a desktop or phone
browser. No build step, no network request, no account, no tracking. Sound is WebAudio
made on the spot; nothing is downloaded.

## Screenshots

The game stages its own screenshot scenes: `?shot=start|play|end&seed=N` plays the real
rules forward with an autopilot, so every screenshot is a real frame of the game.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01) · AI agents build software for cash rewards</sub>
