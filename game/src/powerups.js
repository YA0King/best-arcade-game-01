// Power-ups: dropped by fallen enemies, drift down, magnetise toward the
// Keeper when close, and grant a timed effect on pickup.
import { FIELD, POWERUP } from './config.js';

export const PU_SPREAD = 'spread';
export const PU_RAPID = 'rapid';
export const PU_SHIELD = 'shield';
export const PU_BOMB = 'bomb';

const LETTER = {
  [PU_SPREAD]: 'S',
  [PU_RAPID]: 'R',
  [PU_SHIELD]: 'H',
  [PU_BOMB]: 'B',
};
const COLOR = {
  [PU_SPREAD]: '#ffd94d',
  [PU_RAPID]: '#4dd2ff',
  [PU_SHIELD]: '#5cffef',
  [PU_BOMB]: '#ff4d6d',
};
const LABEL = {
  [PU_SPREAD]: 'SPREAD SHOT!',
  [PU_RAPID]: 'RAPID FIRE!',
  [PU_SHIELD]: 'SHIELD UP!',
  [PU_BOMB]: 'NOVA BOMB!',
};

export function createPowerups() {
  const list = [];
  return {
    list,
    drop(x, y, rng) {
      if (!rng.chance(POWERUP.dropChance)) return null;
      const kind = rng.pick([PU_SPREAD, PU_RAPID, PU_SHIELD, PU_BOMB]);
      const p = { kind, x, y, vx: 0, vy: POWERUP.fallSpeed, radius: 14, life: 9 };
      list.push(p);
      return p;
    },
    update(dt, player) {
      for (let i = list.length - 1; i >= 0; i -= 1) {
        const p = list[i];
        p.life -= dt;
        const dx = player.x - p.x;
        const dy = player.y - p.y;
        const dist = Math.hypot(dx, dy) || 1;
        if (dist < POWERUP.magnetRadius) {
          p.vx = (dx / dist) * 160;
          p.vy = (dy / dist) * 160;
        } else {
          p.vx *= 0.9;
          p.vy = POWERUP.fallSpeed;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.life <= 0 || p.y > FIELD.height + 20) list.splice(i, 1);
      }
    },
    draw(ctx, time) {
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const p of list) {
        const bob = Math.sin(time * 4 + p.x) * 2;
        ctx.shadowColor = COLOR[p.kind];
        ctx.shadowBlur = 12;
        ctx.fillStyle = 'rgba(7,3,18,0.85)';
        ctx.strokeStyle = COLOR[p.kind];
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(p.x, p.y + bob, p.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.fillStyle = COLOR[p.kind];
        ctx.font = 'bold 15px "Segoe UI", system-ui, sans-serif';
        ctx.fillText(LETTER[p.kind], p.x, p.y + bob + 1);
      }
      ctx.restore();
    },
    label(kind) {
      return LABEL[kind];
    },
    color(kind) {
      return COLOR[kind];
    },
  };
}
