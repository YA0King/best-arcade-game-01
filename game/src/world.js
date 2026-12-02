// The world: screens (title / play / paused / over), the update loop, all
// collisions, scoring, combo, graze and wave-clear bonuses. The renderer
// only paints what this builds.
import { COMBO, FIELD, GRAZE, POWERUP, STEP } from './config.js';
import { createPlayer, updatePlayer } from './player.js';
import { KIND_MINI, KIND_SPLITTER, drawEnemy, spawnEnemy, updateEnemy } from './enemies.js';
import { createShots } from './bullets.js';
import { createParticles } from './particles.js';
import { createPowerups, PU_BOMB, PU_RAPID, PU_SHIELD, PU_SPREAD } from './powerups.js';
import { createDirector } from './waves.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

export const EVENT_HIT = 'hit';
export const EVENT_OVER = 'over';

export function createWorld(rng, audio) {
  const shots = createShots();
  const fx = createParticles();
  const powerups = createPowerups();
  const director = createDirector(rng);

  const state = {
    screen: SCREEN_TITLE,
    time: 0,
    score: 0,
    lives: 3,
    combo: 0,
    comboTimer: 0,
    best: 0,
    shake: 0,
    flash: 0,
    muted: false,
    player: createPlayer(),
    enemies: [],
    shots,
    fx,
    powerups,
    director,
    events: [],
    stats: { kills: 0, grazes: 0, wavesCleared: 0 },
    starfield: [],
  };

  for (let i = 0; i < 90; i += 1) {
    state.starfield.push({
      x: rng.next() * FIELD.width,
      y: rng.next() * FIELD.height,
      size: 0.6 + rng.next() * 1.8,
      twinkle: rng.next() * Math.PI * 2,
      speed: 6 + rng.next() * 18,
    });
  }

  function multiplier() {
    return 1 + Math.min(state.combo, 28) * COMBO.perKill;
  }

  function addScore(base, x, y, label = null) {
    const pts = Math.round(base * multiplier());
    state.score += pts;
    if (label) fx.text(x, y, `${label} +${pts}`, '#ffd94d', 14);
    return pts;
  }

  function killEnemy(e, award = true) {
    const idx = state.enemies.indexOf(e);
    if (idx === -1) return;
    state.enemies.splice(idx, 1);
    fx.burst(e.x, e.y, e.color, e.kind === KIND_SPLITTER ? 26 : 16);
    fx.ring(e.x, e.y, e.color, 60);
    audio.explode();
    state.stats.kills += 1;
    if (award) {
      state.combo += 1;
      state.comboTimer = COMBO.windowSeconds;
      addScore(e.score, e.x, e.y);
    }
    if (e.kind === KIND_SPLITTER) {
      for (let i = 0; i < 2; i += 1) {
        const m = spawnEnemy(KIND_MINI, e.x + (i === 0 ? -14 : 14), e.y, state.director.wave, rng);
        state.enemies.push(m);
      }
    } else {
      powerups.drop(e.x, e.y, rng);
    }
  }

  function damagePlayer() {
    const p = state.player;
    if (p.invuln > 0) return;
    if (p.shield > 0) {
      p.shield = 0;
      p.invuln = 1;
      fx.ring(p.x, p.y, '#5cffef', 80);
      fx.text(p.x, p.y - 24, 'SHIELD DOWN', '#5cffef', 15);
      audio.hit();
      return;
    }
    state.lives -= 1;
    state.combo = 0;
    state.comboTimer = 0;
    state.shake = 0.35;
    state.flash = 0.25;
    fx.burst(p.x, p.y, '#5cffef', 30, 300);
    fx.ring(p.x, p.y, '#ff4d6d', 110);
    audio.hit();
    state.events.push(EVENT_HIT);
    if (state.lives <= 0) {
      state.screen = SCREEN_OVER;
      state.events.push(EVENT_OVER);
      audio.over();
      if (state.score > state.best) state.best = state.score;
    } else {
      p.invuln = 2;
    }
  }

  function detonateBomb() {
    const p = state.player;
    if (p.bombs <= 0) return;
    p.bombs -= 1;
    fx.ring(p.x, p.y, '#ffd94d', 420);
    state.flash = 0.3;
    state.shake = 0.3;
    audio.bomb();
    const copy = [...state.enemies];
    for (const e of copy) {
      state.combo += 1;
      state.comboTimer = COMBO.windowSeconds;
      addScore(Math.round(e.score / 2), e.x, e.y);
      killEnemy(e, false);
    }
    state.shots.orbs.length = 0;
  }

  function applyPowerup(kind) {
    const p = state.player;
    if (kind === PU_SPREAD) p.spread = POWERUP.durationSeconds;
    if (kind === PU_RAPID) p.rapid = POWERUP.durationSeconds;
    if (kind === PU_SHIELD) p.shield = 99;
    if (kind === PU_BOMB) {
      p.bombs = Math.min(3, p.bombs + 1);
      fx.text(p.x, p.y - 28, 'BOMB +1', '#ff4d6d', 15);
      return;
    }
    fx.text(p.x, p.y - 28, powerups.label(kind), powerups.color(kind), 16);
    audio.power();
  }

  function startGame() {
    state.screen = SCREEN_PLAY;
    state.time = 0;
    state.score = 0;
    state.lives = 3;
    state.combo = 0;
    state.comboTimer = 0;
    state.player = createPlayer();
    state.enemies.length = 0;
    state.shots.bullets.length = 0;
    state.shots.orbs.length = 0;
    state.powerups.list.length = 0;
    state.stats = { kills: 0, grazes: 0, wavesCleared: 0 };
    director.startWave(1, state.enemies, () => {});
    audio.wave();
  }

  function update(dt, input) {
    state.time += dt;
    for (const s of state.starfield) {
      s.y += s.speed * dt;
      if (s.y > FIELD.height) {
        s.y = -2;
        s.x = rng.next() * FIELD.width;
      }
    }
    fx.update(dt);
    // Screen shake and the hit flash decay on every screen, so a game-over
    // frame staged after a death is not left washed white.
    if (state.shake > 0) state.shake -= dt;
    if (state.flash > 0) state.flash -= dt;

    if (state.screen === SCREEN_TITLE) return;
    if (state.screen === SCREEN_OVER) return;
    if (state.screen === SCREEN_PAUSED) return;

    // Combo decay.
    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) state.combo = 0;
    }

    const p = state.player;
    updatePlayer(p, input, dt, (x, y, angle, spread) => {
      shots.firePlayer(x, y, angle, spread);
      audio.shoot();
    });

    const actions = input.actions();
    if (actions.has('bomb')) detonateBomb();
    if (actions.has('mute')) state.muted = audio.toggleMute();
    if (actions.has('pause')) state.screen = SCREEN_PAUSED;

    director.update(dt, state.enemies, () => {});
    if (director.cleared && state.enemies.length === 0) {
      const bonus = 500 * director.wave;
      state.score += bonus;
      fx.text(FIELD.width / 2, FIELD.height / 2 - 40, `WAVE ${director.wave} CLEAR  +${bonus}`, '#ffd94d', 20);
      state.stats.wavesCleared += 1;
      audio.wave();
      director.startIntermission();
    }

    for (const e of [...state.enemies]) {
      updateEnemy(e, p, dt, state.time, director.wave, (x, y, a) => shots.fireOrb(x, y, a));
    }
    shots.update(dt);
    powerups.update(dt, p);

    // Player bullets vs enemies.
    for (let i = shots.bullets.length - 1; i >= 0; i -= 1) {
      const b = shots.bullets[i];
      let consumed = false;
      for (const e of [...state.enemies]) {
        const dx = e.x - b.x;
        const dy = e.y - b.y;
        const rr = e.radius + b.radius;
        if (dx * dx + dy * dy <= rr * rr) {
          e.hp -= 1;
          fx.burst(b.x, b.y, e.color, 4, 120);
          consumed = true;
          if (e.hp <= 0) killEnemy(e);
          break;
        }
      }
      if (consumed) shots.bullets.splice(i, 1);
    }

    // Enemies vs player: graze first, then collision.
    for (const e of [...state.enemies]) {
      const dx = e.x - p.x;
      const dy = e.y - p.y;
      const dist = Math.hypot(dx, dy);
      const rr = e.radius + p.radius;
      if (dist < rr) {
        if (p.invuln <= 0) {
          killEnemy(e, false);
          damagePlayer();
        }
      } else if (!e.grazed && dist < rr + GRAZE.distance) {
        e.grazed = true;
        state.stats.grazes += 1;
        state.combo += 1;
        state.comboTimer = COMBO.windowSeconds;
        addScore(GRAZE.points, p.x, p.y - 20, 'GRAZE');
        audio.graze();
      }
    }

    // Enemy orbs vs player.
    for (let i = shots.orbs.length - 1; i >= 0; i -= 1) {
      const o = shots.orbs[i];
      const dx = o.x - p.x;
      const dy = o.y - p.y;
      const rr = o.radius + p.radius;
      if (dx * dx + dy * dy <= rr * rr) {
        shots.orbs.splice(i, 1);
        if (p.invuln <= 0) damagePlayer();
      }
    }

    // Power-up pickups.
    for (let i = powerups.list.length - 1; i >= 0; i -= 1) {
      const pu = powerups.list[i];
      const dx = pu.x - p.x;
      const dy = pu.y - p.y;
      if (dx * dx + dy * dy <= (pu.radius + p.radius) * (pu.radius + p.radius)) {
        powerups.list.splice(i, 1);
        applyPowerup(pu.kind);
      }
    }
  }

  return {
    state,
    startGame,
    detonateBomb,
    update,
    multiplier,
    resume() {
      if (state.screen === SCREEN_PAUSED) state.screen = SCREEN_PLAY;
    },
    toTitle() {
      state.screen = SCREEN_TITLE;
    },
  };
}
