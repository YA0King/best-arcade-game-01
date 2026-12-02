// The Keeper: the little light-ship the player flies. Movement, aim, fire
// cadence, shield and the brief invulnerability after a hit live here.
import { FIELD, PLAYER } from './config.js';

export function createPlayer() {
  return {
    x: FIELD.width / 2,
    y: FIELD.height / 2 + 80,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    radius: PLAYER.radius,
    fireTimer: 0,
    invuln: 0,
    shield: 0,
    spread: 0,
    rapid: 0,
    bombs: 1,
    alive: true,
    flame: 0,
  };
}

export function updatePlayer(p, input, dt, onFire) {
  const axes = input.axes();
  const len = Math.hypot(axes.x, axes.y) || 1;
  const nx = axes.x / len;
  const ny = axes.y / len;
  const moving = axes.x !== 0 || axes.y !== 0;
  p.vx += nx * PLAYER.accel * dt * (moving ? 1 : 0);
  p.vy += ny * PLAYER.accel * dt * (moving ? 1 : 0);
  p.vx *= Math.pow(0.0001, dt);
  p.vy *= Math.pow(0.0001, dt);
  const speed = Math.hypot(p.vx, p.vy);
  if (speed > PLAYER.speed) {
    p.vx = (p.vx / speed) * PLAYER.speed;
    p.vy = (p.vy / speed) * PLAYER.speed;
  }
  p.x = Math.min(FIELD.width - p.radius, Math.max(p.radius, p.x + p.vx * dt));
  p.y = Math.min(FIELD.height - p.radius, Math.max(p.radius, p.y + p.vy * dt));
  p.flame = moving ? 1 : Math.max(0, p.flame - dt * 6);

  p.angle = Math.atan2(input.mouse.y - p.y, input.mouse.x - p.x);

  p.fireTimer -= dt;
  if (p.spread > 0) p.spread -= dt;
  if (p.rapid > 0) p.rapid -= dt;
  if (p.invuln > 0) p.invuln -= dt;
  if (p.shield > 0) p.shield -= dt;

  if (input.firing() && p.fireTimer <= 0) {
    const interval = p.rapid > 0 ? PLAYER.rapidInterval : PLAYER.fireInterval;
    p.fireTimer = interval;
    onFire(p.x + Math.cos(p.angle) * 16, p.y + Math.sin(p.angle) * 16, p.angle, p.spread > 0);
  }
}

export function drawPlayer(ctx, p, time) {
  ctx.save();
  ctx.translate(p.x, p.y);
  if (p.invuln > 0 && Math.floor(time * 14) % 2 === 0) ctx.globalAlpha = 0.35;
  if (p.shield > 0) {
    ctx.strokeStyle = 'rgba(92,255,239,0.75)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, p.radius + 10 + Math.sin(time * 6) * 2, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Engine flame.
  if (p.flame > 0) {
    ctx.rotate(p.angle);
    ctx.fillStyle = '#ffb020';
    ctx.beginPath();
    ctx.moveTo(-p.radius - 2, 5);
    ctx.lineTo(-p.radius - 12 - p.flame * 8, 0);
    ctx.lineTo(-p.radius - 2, -5);
    ctx.closePath();
    ctx.fill();
    ctx.rotate(-p.angle);
  }
  ctx.rotate(p.angle);
  ctx.shadowColor = '#5cffef';
  ctx.shadowBlur = 16;
  ctx.fillStyle = '#5cffef';
  ctx.beginPath();
  ctx.moveTo(p.radius + 6, 0);
  ctx.lineTo(-p.radius, p.radius * 0.85);
  ctx.lineTo(-p.radius * 0.45, 0);
  ctx.lineTo(-p.radius, -p.radius * 0.85);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(2, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
