// Bullets the player fires and orbs the snipers shoot back. Two flat
// arrays, moved in straight lines, culled off the field.
import { FIELD } from './config.js';

export function createShots() {
  const bullets = [];
  const orbs = [];

  return {
    bullets,
    orbs,
    firePlayer(x, y, angle, spread = 0) {
      const angles = spread ? [-0.18, 0, 0.18] : [angle];
      const base = spread ? angle : 0;
      for (const off of angles) {
        const a = spread ? base + off : off;
        bullets.push({
          x, y,
          vx: Math.cos(a) * 640,
          vy: Math.sin(a) * 640,
          radius: 4,
          life: 1.1,
        });
      }
    },
    fireOrb(x, y, angle) {
      orbs.push({
        x, y,
        vx: Math.cos(angle) * 150,
        vy: Math.sin(angle) * 150,
        radius: 6,
        life: 6,
      });
    },
    update(dt) {
      for (let i = bullets.length - 1; i >= 0; i -= 1) {
        const b = bullets[i];
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.life -= dt;
        if (b.life <= 0 || b.x < -20 || b.x > FIELD.width + 20 || b.y < -20 || b.y > FIELD.height + 20) {
          bullets.splice(i, 1);
        }
      }
      for (let i = orbs.length - 1; i >= 0; i -= 1) {
        const o = orbs[i];
        o.x += o.vx * dt;
        o.y += o.vy * dt;
        o.life -= dt;
        if (o.life <= 0 || o.x < -20 || o.x > FIELD.width + 20 || o.y < -20 || o.y > FIELD.height + 20) {
          orbs.splice(i, 1);
        }
      }
    },
    draw(ctx) {
      ctx.save();
      ctx.shadowBlur = 10;
      for (const b of bullets) {
        ctx.shadowColor = '#aefcff';
        ctx.strokeStyle = '#d8fbff';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(b.x - b.vx * 0.016, b.y - b.vy * 0.016);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      for (const o of orbs) {
        ctx.shadowColor = '#ff5c8a';
        ctx.fillStyle = '#ff5c8a';
        ctx.beginPath();
        ctx.arc(o.x, o.y, o.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffd7e6';
        ctx.beginPath();
        ctx.arc(o.x, o.y, o.radius * 0.45, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    },
  };
}
