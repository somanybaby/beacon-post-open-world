# Beacon Post — 灯塔信使

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/somanybaby/beacon-post-open-world/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/somanybaby/beacon-post-open-world/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

An original open world game in plain JavaScript and Canvas 2D — no libraries,
no assets, no network. You are the island messenger: cross one big island
(7680 × 5760) on foot or by wind sail cart and relight its 5 dark beacons.

## Play

Serve `game/` with any static file server and open `game/index.html` in a
desktop browser. Everything loads from local files.

- **WASD / arrow keys** — walk or drive
- **E** — get on / off the sail cart (fast on roads, slow in forest and snow)
- **Enter** — light a beacon, open a supply cache
- **M** — full island map (roads, beacons, caches, villages, your position)
- **R** — restart after completing the quest

## The world

- Terrain zones that read at a distance: coast sand, grass and meadows,
  pine forest, a lake with a causeway, a desert canyon, a snow cap and
  ember rocks — each ground type changes your speed.
- Landmarks that pull you forward: 5 beacons (lit ones throw a beam of
  light), a snow peak, an old volcano, a windmill village and a lake tower.
- A dirt road network joining 3 villages and every beacon, with rough
  shortcuts for players who leave the road.
- Main quest: relight all 5 beacons (HUD target, compass and distance).
  Side discovery: 12 supply caches hidden just off the roads.
- Sound is synthesised live with WebAudio — no audio files.

## Hand in

`node main.ts` copies `game/` and `screenshots/` to the output directory
(`MAKEFUN_OUTPUT_DIR`, or `/output`) and writes `dossier.json` with the
vendored `vendor/makefun-game.ts`. Screenshots are real frames of the game
taken through its deterministic `?shot=cover|map|drive|beacon&seed=7`
scenes (see `shots.json`). MIT licensed — see `LICENSE`.
