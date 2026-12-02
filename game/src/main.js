// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps (several in a slow frame, none in a fast one), and the
// renderer paints what is there. The game moves between four screens:
// title, play, paused and game over.
//
// ?seed=N fixes the spawn pattern. ?shot=start|play|end (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './world.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, createInput } from './input.js';
import { createRenderer } from './render.js';
import { createAudio } from './audio.js';
import { stageShot } from './autopilot.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const audio = createAudio();
const world = createWorld(createRandom(seed), audio);
const renderer = createRenderer(canvas);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

world.state.best = readBest();

function runShot(name) {
  const scene = stageShot(name, world);
  if (scene.best > world.state.best) world.state.best = scene.best;
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, world.state.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

if (shot) {
  runShot(shot);
} else {
  const input = createInput(canvas);
  let last = performance.now();
  let savedOver = false;

  function frame(now) {
    const elapsed = Math.min(MAX_FRAME, (now - last) / 1000);
    last = now;
    // Read edge-triggered actions once; the world sees the same set through
    // the wrapper so pause / bomb / mute are not lost to a second read.
    const actions = input.actions();
    const frameInput = { ...input, actions: () => actions };
    audio.unlock();
    if (actions.has(ACTION_MUTE)) world.state.muted = audio.toggleMute();

    const screen = world.state.screen;
    if (screen === SCREEN_TITLE && actions.has(ACTION_CONFIRM)) {
      world.startGame();
      savedOver = false;
    } else if (screen === SCREEN_OVER && actions.has(ACTION_CONFIRM)) {
      world.startGame();
      savedOver = false;
    } else if (screen === SCREEN_PAUSED && (actions.has(ACTION_CONFIRM) || actions.has(ACTION_PAUSE))) {
      world.resume();
    }

    let remaining = elapsed;
    while (remaining > 0) {
      const dt = Math.min(STEP, remaining);
      world.update(dt, frameInput);
      remaining -= dt;
    }
    if (world.state.screen === SCREEN_OVER && !savedOver) {
      saveBest(world.state.best);
      savedOver = true;
    }
    renderer.draw(world.state, world.state.screen, world.state.best);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
