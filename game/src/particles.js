// Particles, shockwave rings and floating score text: all the juice that
// makes a hit feel like a hit. Pure data + update + draw, no game logic.
export function createParticles() {
  const parts = [];
  const rings = [];
  const texts = [];

  return {
    burst(x, y, color, count, speed = 220) {
      for (let i = 0; i < count; i += 1) {
        const a = Math.random() * Math.PI * 2;
        const v = speed * (0.3 + Math.random() * 0.7);
        parts.push({
          x, y,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v,
          life: 0.35 + Math.random() * 0.35,
          age: 0,
          size: 1.5 + Math.random() * 2.5,
          color,
        });
      }
      if (parts.length > 400) parts.splice(0, parts.length - 400);
    },
    ring(x, y, color, maxRadius = 90) {
      rings.push({ x, y, color, radius: 6, maxRadius, age: 0, life: 0.45 });
    },
    text(x, y, str, color = '#f2f5ff', size = 15) {
      texts.push({ x, y, str, color, size, age: 0, life: 0.9 });
    },
    update(dt) {
      for (let i = parts.length - 1; i >= 0; i -= 1) {
        const p = parts[i];
        p.age += dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.96;
        p.vy *= 0.96;
        if (p.age >= p.life) parts.splice(i, 1);
      }
      for (let i = rings.length - 1; i >= 0; i -= 1) {
        const r = rings[i];
        r.age += dt;
        r.radius = 6 + (r.maxRadius - 6) * (r.age / r.life);
        if (r.age >= r.life) rings.splice(i, 1);
      }
      for (let i = texts.length - 1; i >= 0; i -= 1) {
        const t = texts[i];
        t.age += dt;
        t.y -= 42 * dt;
        if (t.age >= t.life) texts.splice(i, 1);
      }
    },
    draw(ctx) {
      for (const p of parts) {
        const a = 1 - p.age / p.life;
        ctx.globalAlpha = a;
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      }
      for (const r of rings) {
        const a = 1 - r.age / r.life;
        ctx.globalAlpha = a * 0.9;
        ctx.strokeStyle = r.color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.textAlign = 'center';
      for (const t of texts) {
        const a = 1 - t.age / t.life;
        ctx.globalAlpha = a;
        ctx.fillStyle = t.color;
        ctx.font = `bold ${t.size}px "Segoe UI", system-ui, sans-serif`;
        ctx.fillText(t.str, t.x, t.y);
      }
      ctx.globalAlpha = 1;
    },
    get count() {
      return parts.length;
    },
  };
}
