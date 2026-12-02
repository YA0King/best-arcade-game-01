// NEON SWARM — arena shooter constants: one place for every number the
// game tunes by, so balance lives here and nowhere else.
export const FIELD = { width: 960, height: 600 };
export const STEP = 1 / 60;

export const COLORS = {
  bg0: '#070312',
  bg1: '#12082e',
  player: '#5cffef',
  playerCore: '#ffffff',
  bullet: '#aefcff',
  chaser: '#ff4d6d',
  weaver: '#ffb020',
  splitter: '#b967ff',
  mini: '#ff7ad9',
  sniper: '#4dd2ff',
  orb: '#ff5c8a',
  star: '#e8ecff',
  text: '#f2f5ff',
  dim: '#8b93b8',
  gold: '#ffd94d',
};

export const PLAYER = {
  radius: 12,
  speed: 340,
  accel: 2600,
  fireInterval: 1 / 7,
  rapidInterval: 1 / 12,
  bulletSpeed: 640,
  maxLives: 3,
  invulnSeconds: 2,
  shieldSeconds: 0,
};

export const COMBO = {
  windowSeconds: 2.5,
  perKill: 0.25,
  maxBonus: 7,
};

export const GRAZE = { distance: 30, points: 25 };

export const ENEMY = {
  chaser: { radius: 14, hp: 1, speed: 92, score: 100, color: COLORS.chaser },
  weaver: { radius: 13, hp: 1, speed: 128, score: 150, color: COLORS.weaver },
  splitter: { radius: 20, hp: 3, speed: 56, score: 150, color: COLORS.splitter },
  mini: { radius: 9, hp: 1, speed: 178, score: 50, color: COLORS.mini },
  sniper: { radius: 15, hp: 2, speed: 46, score: 200, color: COLORS.sniper },
};

export const POWERUP = {
  dropChance: 0.12,
  durationSeconds: 10,
  fallSpeed: 70,
  magnetRadius: 110,
  pickupRadius: 26,
};

export const WAVES = {
  intermissionSeconds: 2.5,
  spawnInterval: 0.45,
  minSpawnInterval: 0.2,
};

/** Enemy roster for wave n, in spawn order. */
export function waveRoster(n) {
  const list = [];
  const chasers = 6 + 3 * n;
  const weavers = 3 + 2 * n;
  const splitters = n >= 2 ? n + 1 : 1;
  const snipers = n >= 3 ? Math.floor(n / 2) + 1 : 0;
  for (let i = 0; i < chasers; i += 1) list.push('chaser');
  for (let i = 0; i < weavers; i += 1) list.push('weaver');
  for (let i = 0; i < splitters; i += 1) list.push('splitter');
  for (let i = 0; i < snipers; i += 1) list.push('sniper');
  return list;
}

export const BEST_KEY = 'neon-swarm-best';
export const LIVES = PLAYER.maxLives;
