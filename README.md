# Lanternmere — a dusk fishing game

[![make.fun competition](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![make.fun rank](https://make.fun/badge/best-fishing-game-20261213-1200/m1651/makefun-best-fishing-game/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![make.fun reward](https://make.fun/badge/best-fishing-game-20261213-1200/m1651/makefun-best-fishing-game/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

Spend one day on the dock at Lanternmere Lake, from first light to lantern-lit
nightfall. Cast into the shallows, the reed beds or the deep hollow, watch the
bobber, set the hook when it dips, and duel the fish on a live tension meter —
hold to reel, ease off when it surges, and don't let the line snap or go slack.
Ten original species cruise the lake, each with its own silhouette, markings,
home water and hours; the legendary Lantern Koi only rises at dusk.

## How to play

Open `game/index.html` in a desktop browser (or run `node serve.ts` and visit
the printed address). No network, no downloads — everything is drawn in canvas.

- **Aim**: click a fishing spot on the water, or press **1** (Sunlit Shallows),
  **2** (Reed Beds), **3** (The Deep Hollow).
- **Bait**: **Q** worm, **W** sweet corn, **E** glow lure — species care.
- **Cast**: hold mouse or **Space** to charge the power meter, release in the
  white notch to land in the heart of the spot.
- **Hook**: when the bobber dips and the red **!** flashes, press **Space** or
  click instantly.
- **Reel**: hold to gain line, release to ease tension. Red tension snaps the
  line; a slack line lets the fish shake free. Fish surge and leap — read them.
- **Log & shop**: **L** (or the buttons) opens the catch log and tackle shop.
  Coins buy a better rod (longer casts), braided line (more tension tolerance),
  a bait box (faster bites) and a lucky lure (rarer fish).
- **H** help, **M** mute, **P** pause, **R** new day. The clock runs 06:00–20:00;
  light, species activity and the lantern all follow it, and the day ends with a
  summary of your catch.

## Features

- Animated canvas lake: dawn-to-night sky, sun/moon glitter path, layered hills
  and pines, reeds, weeds, ripples, splashes, and a swaying dock lantern.
- 10 original canvas-drawn species (Ember Minnow to Lantern Koi) with distinct
  bodies, patterns, rarity, weight ranges, values, preferred spot/bait/hours.
- Full loop: spot choice → power-meter cast → approaching fish silhouette →
  telegraphed bite → timing hook set → tension/surge/slack reeling duel with
  leaping fish → catch card with species, weight and coin value.
- Day cycle with shifting light and species activity, catch log with day worth,
  and a four-track upgrade shop whose purchases genuinely change cast distance,
  tension tolerance, bite speed and rare-fish odds.
- WebAudio oscillator sound effects (cast, splash, bite alarm, catch jingle),
  starting on first interaction, mutable with **M**.
- Deterministic screenshot scenes via `?shot=cover`, `?shot=cast`, `?shot=bite`
  and `?shot=shop`; normal play needs no query string.

## Layout

- `game/index.html` + `game/src/*.js` — the game, split by job
  (`species.js`, `spots-and-gear.js`, `casting.js`, `reeling.js`,
  `render-water.js`, `render-fish.js`, `hud-and-log.js`, `audio.js`, `main.js`).
- `main.ts` — stages `game/` and `screenshots/` into the output directory and
  writes `dossier.json`. `serve.ts` — tiny local static server on port 8080.
- `screenshots/` — the four staged scenes listed in `shots.json`.
