// Screenshot scenes behind ?shot=start|play|end. Each one plays the real
// rules forward from a fresh world for a fixed number of steps, steered by
// an autopilot, so the frame is what a short real game looks like and the
// same seed always gives the same frame. The play pilot flies well and keeps
// its lives; the end pilot is reckless, so it is caught out once the waves
// speed up — as a hurried player is.
import { FIELD, STEP } from './config.js';
import { createRandom } from './random.js';
import { spawnEnemy } from './enemies.js';
import { createPilotInput } from './input.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './world.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 26;
const END_LIMIT_SECONDS = 600;
const SAMPLE = 1 / 30;

/** Steer the pilot: chase the nearest enemy while keeping clear of the rest. */
function pilotAxes(world, recklessness) {
  const p = world.state.player;
  const enemies = world.state.enemies;
  if (enemies.length === 0) {
    const cx = FIELD.width / 2 - p.x;
    const cy = FIELD.height / 2 - p.y;
    return { x: Math.abs(cx) > 20 ? Math.sign(cx) : 0, y: Math.abs(cy) > 20 ? Math.sign(cy) : 0 };
  }
  // Nearest enemy is the target; the rest are threats to keep away from.
  let target = enemies[0];
  let best = Infinity;
  for (const e of enemies) {
    const d = Math.hypot(e.x - p.x, e.y - p.y);
    if (d < best) {
      best = d;
      target = e;
    }
  }
  let mx = (target.x - p.x) / (best || 1);
  let my = (target.y - p.y) / (best || 1);
  // Keep a preferred range of ~220 px from the target.
  if (best < 180) {
    mx = -mx;
    my = -my;
  }
  for (const e of enemies) {
    if (e === target) continue;
    const dx = p.x - e.x;
    const dy = p.y - e.y;
    const d = Math.hypot(dx, dy) || 1;
    const danger = 90 + recklessness * 40;
    if (d < danger) {
      const push = (danger - d) / danger;
      mx += (dx / d) * push * 1.6;
      my += (dy / d) * push * 1.6;
    }
  }
  // Stay inside the field with a margin.
  if (p.x < 80) mx += 1;
  if (p.x > FIELD.width - 80) mx -= 1;
  if (p.y < 80) my += 1;
  if (p.y > FIELD.height - 80) my -= 1;
  const len = Math.hypot(mx, my) || 1;
  return { x: mx / len, y: my / len };
}

function pilotMouse(world, input, fire = true, aimError = 0) {
  const p = world.state.player;
  let target = null;
  let best = Infinity;
  for (const e of world.state.enemies) {
    const d = Math.hypot(e.x - p.x, e.y - p.y);
    if (d < best) {
      best = d;
      target = e;
    }
  }
  if (target) {
    // A real player does not lead a target perfectly: the error keeps some
    // shots missing, so the swarm closes in and the frame stays busy.
    const a = Math.atan2(target.y - p.y, target.x - p.x);
    const ex = Math.cos(a + Math.PI / 2) * aimError;
    const ey = Math.sin(a + Math.PI / 2) * aimError;
    input.mouse.x = target.x + ex;
    input.mouse.y = target.y + ey;
  } else {
    input.mouse.x = FIELD.width / 2;
    input.mouse.y = FIELD.height / 2 - 100;
  }
  input.mouse.down = fire && world.state.enemies.length > 0;
}

function runSteps(world, input, seconds, recklessness, fire = true, aimError = 0) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    if (world.state.screen === SCREEN_OVER) break;
    const axes = pilotAxes(world, recklessness);
    input._ax = Math.abs(axes.x) > 0.25 ? Math.sign(axes.x) : 0;
    input._ay = Math.abs(axes.y) > 0.25 ? Math.sign(axes.y) : 0;
    pilotMouse(world, input, fire, aimError);
    world.update(STEP, input);
  }
}

export function stageShot(name, world) {
  const input = createPilotInput();
  if (name === 'start') {
    world.state.screen = SCREEN_TITLE;
    world.state.best = 24680;
    // A swarm drifts behind the title so it is alive, not frozen: ten
    // mixed enemies scattered across the field, drawn but never updated.
    const drift = createRandom(777);
    const kinds = ['chaser', 'weaver', 'splitter', 'sniper', 'mini', 'chaser', 'weaver', 'splitter', 'chaser', 'weaver'];
    for (const kind of kinds) {
      const e = spawnEnemy(kind, drift.range(60, FIELD.width - 60), drift.range(90, FIELD.height - 130), 1, drift);
      world.state.enemies.push(e);
    }
    // Let the starfield drift so the title is alive, not frozen.
    for (let i = 0; i < Math.floor(START_SECONDS / SAMPLE); i += 1) {
      world.update(SAMPLE, input);
    }
    return { screen: SCREEN_TITLE, best: world.state.best };
  }
  if (name === 'play') {
    world.startGame();
    // Hold fire for the first 10 seconds so the swarm builds up, then open
    // fire with a human-like aim error: the frame shows a real fight with
    // the swarm closing in, not an empty field the pilot already cleared.
    runSteps(world, input, 10, 0, false);
    for (let t = 0; t < 30; t += 1) {
      runSteps(world, input, 1, 0, true, 16);
      if (world.state.screen !== SCREEN_PLAY) break;
      if (world.state.enemies.length >= 12 && world.state.score > 0) break;
    }
    return { screen: SCREEN_PLAY, best: world.state.best };
  }
  // end: a hurried pilot that fires at the wrong target and keeps too little
  // distance, so it scores a little, then is overrun once the waves speed up.
  world.startGame();
  const limit = Math.floor(END_LIMIT_SECONDS / STEP);
  for (let i = 0; i < limit; i += 1) {
    if (world.state.screen === SCREEN_OVER) break;
    const axes = pilotAxes(world, 1.6);
    input._ax = Math.abs(axes.x) > 0.25 ? Math.sign(axes.x) : 0;
    input._ay = Math.abs(axes.y) > 0.25 ? Math.sign(axes.y) : 0;
    // Aim at the farthest enemy: shots chase the wrong threat.
    const p = world.state.player;
    let far = null;
    let farD = -1;
    for (const e of world.state.enemies) {
      const d = Math.hypot(e.x - p.x, e.y - p.y);
      if (d > farD) {
        farD = d;
        far = e;
      }
    }
    if (far) {
      input.mouse.x = far.x;
      input.mouse.y = far.y;
    }
    input.mouse.down = world.state.enemies.length > 0;
    world.update(STEP, input);
  }
  // Let the death flash fade so the game-over frame is clean.
  for (let i = 0; i < 30; i += 1) world.update(STEP, input);
  return { screen: SCREEN_OVER, best: world.state.best };
}
