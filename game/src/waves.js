// The wave director: builds each wave's roster, trickles enemies in from
// the edges, and calls out the wave banner and the clear bonus.
import { FIELD, WAVES, waveRoster } from './config.js';
import { spawnEnemy } from './enemies.js';

export function createDirector(rng) {
  return {
    wave: 0,
    queue: [],
    spawnTimer: 0,
    intermission: 0,
    banner: 0,
    bannerText: '',
    active: false,

    startWave(n, enemies = null, onSpawn = null) {
      this.wave = n;
      this.queue = waveRoster(n);
      // Shuffle the queue so the mix is not predictable.
      for (let i = this.queue.length - 1; i > 0; i -= 1) {
        const j = Math.floor(rng.next() * (i + 1));
        [this.queue[i], this.queue[j]] = [this.queue[j], this.queue[i]];
      }
      this.spawnTimer = 0.4;
      this.intermission = 0;
      this.banner = 2.2;
      this.bannerText = `WAVE ${n}`;
      this.active = true;
      // A wave opens with a rush: the first three of the roster arrive at
      // once, so the player is never staring at an empty field.
      if (enemies && onSpawn) {
        for (let i = 0; i < 3 && this.queue.length > 0; i += 1) {
          const kind = this.queue.shift();
          const at = this.edgeSpawn(rng);
          const e = spawnEnemy(kind, at.x, at.y, this.wave, rng);
          enemies.push(e);
          onSpawn(e);
        }
      }
    },
    startIntermission() {
      this.active = false;
      this.intermission = WAVES.intermissionSeconds;
      this.banner = 0;
    },
    edgeSpawn(rng) {
      const side = Math.floor(rng.next() * 4);
      const m = 30;
      if (side === 0) return { x: rng.range(m, FIELD.width - m), y: m };
      if (side === 1) return { x: rng.range(m, FIELD.width - m), y: FIELD.height - m };
      if (side === 2) return { x: m, y: rng.range(m, FIELD.height - m) };
      return { x: FIELD.width - m, y: rng.range(m, FIELD.height - m) };
    },
    update(dt, enemies, onSpawn) {
      if (this.banner > 0) this.banner -= dt;
      if (!this.active) {
        if (this.intermission > 0) {
          this.intermission -= dt;
          if (this.intermission <= 0) this.startWave(this.wave + 1, enemies, onSpawn);
        }
        return;
      }
      if (this.queue.length > 0) {
        this.spawnTimer -= dt;
        if (this.spawnTimer <= 0) {
          const kind = this.queue.shift();
          const at = this.edgeSpawn(rng);
          const e = spawnEnemy(kind, at.x, at.y, this.wave, rng);
          enemies.push(e);
          onSpawn(e);
          const interval = Math.max(WAVES.minSpawnInterval, WAVES.spawnInterval - this.wave * 0.05);
          this.spawnTimer = interval;
        }
      }
    },
    get cleared() {
      return this.active && this.queue.length === 0;
    },
  };
}
