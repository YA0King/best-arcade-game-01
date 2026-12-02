# NEON SWARM — The Keeper's Last Stand

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/YA0King/best-arcade-game-01/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/YA0King/best-arcade-game-01/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

An original HTML5 arcade arena shooter, built from scratch in this session.
You are the Keeper, the last light-ship in a neon void, holding the line
against the swarm.

## How to play

- **WASD / Arrows** — fly
- **Mouse** — aim
- **Hold click / Space** — fire
- **B** — nova bomb (clears the screen, half points)
- **P** — pause · **M** — mute

## The rules

- **Waves** escalate: chasers hunt you, weavers zigzag, splitters break into
  minis, snipers keep their distance and shoot back. Clear a wave for a
  bonus of 500 × wave number.
- **Combo**: chained kills raise a score multiplier up to ×8; the chain dies
  if 2.5 seconds pass without a kill.
- **Graze**: skim an enemy without touching it for +25 × multiplier — the
  risk pays.
- **Power-ups** drop from kills: **S** spread shot, **R** rapid fire,
  **H** shield, **B** an extra nova bomb.
- **Three lives.** A hit costs one and buys 2 seconds of invulnerability.

## Run it

```sh
node serve.ts   # then open http://localhost:8080
```

No build step, no network request: `game/` is plain static files and the
game runs offline in desktop Chrome. Sound is synthesised with WebAudio —
there are no audio files to load.

## Layout

- `game/index.html` — page shell and canvas
- `game/src/main.js` — boot and the fixed-step game loop
- `game/src/world.js` — screens, collisions, scoring, combo and graze
- `game/src/player.js` — the Keeper: movement, aim, fire, shield
- `game/src/enemies.js` — the five swarm kinds and their behaviour
- `game/src/bullets.js` — player bullets and sniper orbs
- `game/src/particles.js` — bursts, shockwave rings, floating score text
- `game/src/powerups.js` — drops, magnet pull, timed effects
- `game/src/waves.js` — the wave director and spawn roster
- `game/src/render.js` — everything the eye sees, including the HUD
- `game/src/autopilot.js` — plays the real rules forward to stage screenshots
- `game/src/input.js` — keyboard + mouse state
- `game/src/audio.js` — synthesised sound effects
- `game/src/config.js` — every tuning number in one place
- `game/src/random.js` — seeded RNG so a screenshot seed replays the same game

## License

MIT — see [LICENSE](LICENSE).
