// The swarm: five enemy kinds, each with its own shape, movement and job.
// Chasers hunt, weavers zigzag, splitters break into minis, snipers keep
// their distance and shoot back.
import { ENEMY, FIELD } from './config.js';

export const KIND_CHASER = 'chaser';
export const KIND_WEAVER = 'weaver';
export const KIND_SPLITTER = 'splitter';
export const KIND_MINI = 'mini';
export const KIND_SNIPER = 'sniper';

let nextId = 1;

export function spawnEnemy(kind, x, y, wave, rng = null) {
  const def = ENEMY[kind];
  const speed = def.speed + wave * 6;
  const rand = rng ? () => rng.next() : Math.random;
  return {
    id: nextId,
    kind,
    x, y,
    vx: 0, vy: 0,
    radius: def.radius,
    hp: def.hp,
    speed,
    score: def.score,
    color: def.color,
    phase: rand() * Math.PI * 2,
    fireTimer: 1.5 + rand() * 1.5,
    grazed: false,
    wobble: 0,
  };
}

export function updateEnemy(e, player, dt, time, wave, onShoot) {
  const dx = player.x - e.x;
  const dy = player.y - e.y;
  const dist = Math.hypot(dx, dy) || 1;
  const ux = dx / dist;
  const uy = dy / dist;
  e.wobble += dt;

  if (e.kind === KIND_CHASER || e.kind === KIND_MINI) {
    e.vx = ux * e.speed;
    e.vy = uy * e.speed;
  } else if (e.kind === KIND_WEAVER) {
    const px = -uy;
    const py = ux;
    const sway = Math.sin(e.wobble * 4 + e.phase) * 0.8;
    e.vx = (ux + px * sway) * e.speed;
    e.vy = (uy + py * sway) * e.speed;
  } else if (e.kind === KIND_SPLITTER) {
    e.vx = ux * e.speed;
    e.vy = uy * e.speed;
  } else if (e.kind === KIND_SNIPER) {
    // Hold about 260 px away, strafing slowly, and shoot.
    const want = 260;
    const toward = dist > want + 30 ? 1 : dist < want - 30 ? -1 : 0;
    e.vx = ux * e.speed * toward + -uy * 30;
    e.vy = uy * e.speed * toward + ux * 30;
    e.fireTimer -= dt;
    if (e.fireTimer <= 0 && dist < 520) {
      e.fireTimer = 2.4;
      onShoot(e.x, e.y, Math.atan2(dy, dx));
    }
  }
  e.x += e.vx * dt;
  e.y += e.vy * dt;
  e.x = Math.min(FIELD.width - e.radius, Math.max(e.radius, e.x));
  e.y = Math.min(FIELD.height - e.radius, Math.max(e.radius, e.y));
}

function glow(ctx, color) {
  ctx.shadowColor = color;
  ctx.shadowBlur = 14;
}

export function drawEnemy(ctx, e, time) {
  ctx.save();
  ctx.translate(e.x, e.y);
  glow(ctx, e.color);
  ctx.fillStyle = e.color;
  ctx.strokeStyle = e.color;
  ctx.lineWidth = 2;
  const pulse = 1 + Math.sin(time * 5 + e.phase) * 0.08;
  ctx.scale(pulse, pulse);

  if (e.kind === KIND_CHASER) {
    ctx.rotate(Math.atan2(e.vy, e.vx));
    ctx.beginPath();
    ctx.moveTo(e.radius + 4, 0);
    ctx.lineTo(-e.radius, e.radius * 0.8);
    ctx.lineTo(-e.radius * 0.4, 0);
    ctx.lineTo(-e.radius, -e.radius * 0.8);
    ctx.closePath();
    ctx.fill();
  } else if (e.kind === KIND_WEAVER) {
    ctx.rotate(e.wobble * 2);
    ctx.beginPath();
    ctx.moveTo(0, -e.radius);
    ctx.lineTo(e.radius, 0);
    ctx.lineTo(0, e.radius);
    ctx.lineTo(-e.radius, 0);
    ctx.closePath();
    ctx.fill();
  } else if (e.kind === KIND_SPLITTER) {
    ctx.rotate(e.wobble * 0.6);
    ctx.beginPath();
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      const x = Math.cos(a) * e.radius;
      const y = Math.sin(a) * e.radius;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (e.kind === KIND_MINI) {
    ctx.beginPath();
    ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (e.kind === KIND_SNIPER) {
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-e.radius * 0.75, -e.radius * 0.75, e.radius * 1.5, e.radius * 1.5);
    ctx.rotate(-Math.PI / 4);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
