# Ashen Banner — Tactics of the Ember Vale

[![make.fun](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/Aldy1993/ashen-banner-tactics-20261213/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/Aldy1993/ashen-banner-tactics-20261213/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)

A complete turn-based tactics game in the browser, built for the make.fun
[best turn-based tactics game bounty](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600).
Five heroes, three maps, one stolen banner: cross the Ember Ford, break the
ambush in Pine Hollow, and defeat Vex, the Ash Warlord, in the Ashen Keep.

## Play

Open `game/index.html` in desktop Chrome, or serve it:

```
node serve.ts   # http://localhost:8080
```

No network, no assets — all art and sound are generated in code.

## How it plays

- Units act in **turn order**, fastest first (the strip at top-right). On a
  hero's turn: click a blue tile to **move**, press **A** to attack a foe in
  the red band, **Q** for the class ability, **Space** to wait, **U** to undo
  a move before attacking.
- Five hero classes with distinct silhouettes, movement and ranges: Knight
  (Shield Wall), Archer (Piercing Volley), Embermage (Ember Nova), Cleric
  (Mend), Scout (Shadowstep) — against husks, stingers, spitters, cinder
  brutes and the Warlord.
- **Terrain changes the plan**: pinewood gives +2 DEF and 15% evade, high
  ridges +2 ATK and +1 range for ranged units, ruin walls +3 DEF, the banner
  fort heals, and ashwater is impassable except by bridge.
- Every attack shows a **forecast** first — damage, hit %, crit %, cover and
  the counter — and a miss tells you why it missed.
- The enemy AI scores every tile it can reach by expected damage, kills,
  cover and exposure, hunts your soft units, and keeps its spitters at range.
- Between maps you pick **one of three boons**; wounds carry over, so mend
  before the last blow. Clear all three maps for a rank from S to D.

## Hand in

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to the output directory and writes `dossier.json` with the
vendored `vendor/makefun-game.ts`.

## Source layout

- `game/src/config.js` — unit classes, terrain rules, the three maps, boons
- `game/src/battle.js` — pure rules: movement, forecast, abilities, enemy AI
- `game/src/render.js` — board, terrain and unit silhouettes
- `game/src/panels.js` — HUD, turn order, forecast panel, title/boon/results
- `game/src/main.js` — flow, input, animation, enemy turns
- `game/src/audio.js` — synthesised WebAudio sound effects
- `game/src/shots.js` — staged real states for the screenshots
- `game/src/rng.js` — seeded RNG for deterministic battles

MIT licensed.
