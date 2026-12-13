# Tide & Timber — dusk lake fishing

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/azkia13/best-fishing-game-20261213-01/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/azkia13/best-fishing-game-20261213-01/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

Entry for the make.fun bounty **Make the best fishing game**:
https://make.fun/bounty/best-fishing-game-20261213-1200

A one-screen fishing game on a pine lake at dusk. Cast into shallow, mid or deep
water, watch the bobber, hook on the dip, then reel against a fish that fights in
character while you keep the tension needle in the green. Every catch is counted
on a card (species, weight, rarity, coins), logged in a ten-species collection,
and the coins buy bait, rod and line upgrades with real effects. The sky cycles
dusk → night → dawn, and different species feed at different times and depths —
the legendary Old King Sturgeon only wakes in deep water at night.

## How to play

1. **Hold and release** (mouse, touch or Space) to charge and throw the cast.
   Farther casts land in deeper water with rarer, stronger fish.
2. **Click / tap / Space** the instant the bobber dips and the `!` appears to hook.
3. **Hold to reel, release to ease off** — keep the tension needle in the green
   zone. Too much tension for too long snaps the line; too much slack lets the
   fish slip the hook. Strong fish surge, darting fish burst, steady fish pull even.

- Buy gear with coins: click a shop row or press **1** (bait: faster bites, rarer
  fish), **2** (rod: wider green zone, faster reel), **3** (line: big fish snap
  you far less). Three tiers each.
- Daily goal: catch **10 fish** or bank **500 coins**. **P** pauses, **R**
  restarts, **M** mutes. Leave it alone for 5 seconds and the angler fishes by
  himself (autopilot) until you press anything.

## Running it

Static files, no build step, no network: serve `game/` with any static HTTP
server and open `game/index.html` in desktop Chrome. Screenshots are staged with
`?shot=cast|reel|catch|night&seed=1`. `node main.ts` (with
`MAKEFUN_OUTPUT_DIR` set outside the grader) copies `game/` and `screenshots/`
to the output and writes the dossier.

## Layout

- `game/src/config.js` — species, zones, upgrades, palettes
- `game/src/world.js` — state, fish school, day cycle, scenery
- `game/src/fishing.js` — cast/bite/hook/reel/catch loop and the shop economy
- `game/src/render.js` — sky, shore, water, boat, angler, line, fish
- `game/src/hud.js` — status bar, collection log, shop, meters, catch card
- `game/src/input.js`, `particles.js`, `audio.js`, `random.js`, `shots.js`, `main.js`

MIT licensed (see `LICENSE`).
