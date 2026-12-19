# Archipelago Flight

[![make.fun](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/itserwe/archipelago-flight/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/itserwe/archipelago-flight/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)

A complete flight game in the browser: pilot a red-and-cream seaplane in
chase view over a tropical archipelago, thread three target rings between
the islands, watch your fuel and hull, then land on the Home Field runway.

## Play

Open `game/index.html` in a desktop browser (or serve `game/` with any
static file server). It plays fully offline — every file it loads is in
this repository, and all art and sound are generated in code.

- **↑ ↓ / W S** — pitch · **← → / A D** — bank and turn · **Q / E** — rudder
- **Shift / Ctrl** (or R / F) — throttle · **B** — brake
- **Hold the mouse** — steer toward the pointer
- **Enter** — start / fly again · **P** — pause · **C** — camera · **M** — mute

Fly too slowly and the wing stalls; burn fuel carelessly and the engine
quits; meet an island at speed and the sortie ends early. Score rewards
centred ring passes, a gentle touchdown, fuel in the tank and an unbent
airframe, and every sortie ends with a pilot grade.

## Layout

- `game/src/world.js` — islands, runway, clouds and the mission route
- `game/src/terrain.js` — sky, sea, islands, runway and rings (perspective projection)
- `game/src/aircraft.js` — the seaplane, its shadow and vapour trail
- `game/src/flight.js` — flight model, stall, fuel, collisions, landing
- `game/src/hud.js` — compass, tapes, lit dashboard gauges, minimap, panels
- `game/src/input.js` / `game/src/audio.js` — controls and procedural sound
- `game/src/main.js` — game loop and deterministic `?shot=1..4` scenes
- `main.ts` — copies `game/` + `screenshots/` to the output and writes `dossier.json`
- `vendor/makefun-game.ts` — the make.fun dossier library, unchanged from the kit

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

MIT licensed; see `LICENSE`.
