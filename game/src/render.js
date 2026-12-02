// Everything the eye sees: the starfield, the entities, the HUD (score on
// top, lives in a corner, wave number), the title screen and game over.
// No game logic here — it only paints the world state.
import { COLORS, FIELD } from './config.js';
import { drawPlayer } from './player.js';
import { drawEnemy } from './enemies.js';
import { SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './world.js';

export const SCREEN = { TITLE: SCREEN_TITLE, PLAY: SCREEN_PLAY, PAUSED: SCREEN_PAUSED, OVER: SCREEN_OVER };

function drawBackground(ctx, state) {
  const g = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  g.addColorStop(0, COLORS.bg0);
  g.addColorStop(1, COLORS.bg1);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);

  // Nebula blobs.
  ctx.save();
  ctx.globalAlpha = 0.24;
  const blobs = [
    [180, 140, 150, '#b967ff'],
    [760, 420, 180, '#4dd2ff'],
    [520, 90, 110, '#ff4d6d'],
    [420, 500, 170, '#ff7ad9'],
    [880, 110, 130, '#ffd94d'],
    [80, 480, 120, '#5cffef'],
  ];
  for (const [x, y, r, c] of blobs) {
    const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, c);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  ctx.restore();

  for (const s of state.starfield) {
    const a = 0.35 + 0.65 * Math.abs(Math.sin(state.time * 1.5 + s.twinkle));
    ctx.globalAlpha = a;
    ctx.fillStyle = COLORS.star;
    ctx.fillRect(s.x, s.y, s.size, s.size);
  }
  ctx.globalAlpha = 1;
}

function drawHud(ctx, state) {
  const p = state.player;
  ctx.save();
  ctx.textBaseline = 'alphabetic';

  // Score, top centre.
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 30px "Segoe UI", system-ui, sans-serif';
  ctx.shadowColor = '#5cffef';
  ctx.shadowBlur = 12;
  ctx.fillText(String(state.score).padStart(6, '0'), FIELD.width / 2, 38);
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.dim;
  ctx.font = 'bold 11px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('S C O R E', FIELD.width / 2, 56);

  // Combo meter under the score.
  if (state.combo > 1) {
    const mult = 1 + Math.min(state.combo, 28) * 0.25;
    ctx.fillStyle = COLORS.gold;
    ctx.font = 'bold 15px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`COMBO x${mult.toFixed(2)}  ·  ${state.combo} CHAIN`, FIELD.width / 2, 78);
    const w = 120;
    const frac = Math.max(0, state.comboTimer / 2.5);
    ctx.fillStyle = 'rgba(255,217,77,0.25)';
    ctx.fillRect(FIELD.width / 2 - w / 2, 84, w, 5);
    ctx.fillStyle = COLORS.gold;
    ctx.fillRect(FIELD.width / 2 - w / 2, 84, w * frac, 5);
  }

  // Lives, top left as hearts.
  ctx.textAlign = 'left';
  ctx.font = '22px "Segoe UI", system-ui, sans-serif';
  for (let i = 0; i < 3; i += 1) {
    ctx.fillStyle = i < state.lives ? '#ff5c8a' : 'rgba(255,92,138,0.25)';
    ctx.fillText('♥', 18 + i * 28, 36);
  }
  ctx.fillStyle = COLORS.dim;
  ctx.font = 'bold 11px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('LIVES', 18, 56);

  // Wave, top right.
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 24px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`WAVE ${Math.max(1, state.director.wave)}`, FIELD.width - 18, 36);
  ctx.fillStyle = COLORS.dim;
  ctx.font = 'bold 11px "Segoe UI", system-ui, sans-serif';
  const remaining = state.director.queue.length + state.enemies.length;
  ctx.fillText(remaining > 0 ? `${remaining} HOSTILES LEFT` : 'SECTOR CLEAR', FIELD.width - 18, 56);

  // Bombs, bottom left.
  ctx.textAlign = 'left';
  ctx.fillStyle = state.player.bombs > 0 ? '#ff4d6d' : COLORS.dim;
  ctx.font = 'bold 14px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`BOMB [B]  × ${state.player.bombs}`, 18, FIELD.height - 16);

  // Active power-up timers, bottom right.
  const timers = [];
  if (p.spread > 0) timers.push(`SPREAD ${Math.ceil(p.spread)}s`);
  if (p.rapid > 0) timers.push(`RAPID ${Math.ceil(p.rapid)}s`);
  if (p.shield > 0) timers.push('SHIELD');
  if (timers.length > 0) {
    ctx.textAlign = 'right';
    ctx.fillStyle = COLORS.gold;
    ctx.font = 'bold 14px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(timers.join('   '), FIELD.width - 18, FIELD.height - 16);
  }
  ctx.restore();
}

function drawBanner(ctx, state) {
  if (state.director.banner <= 0) return;
  const a = Math.min(1, state.director.banner);
  ctx.save();
  ctx.globalAlpha = a;
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 52px "Segoe UI", system-ui, sans-serif';
  ctx.shadowColor = '#b967ff';
  ctx.shadowBlur = 24;
  ctx.fillText(state.director.bannerText, FIELD.width / 2, FIELD.height / 2 - 40);
  ctx.restore();
}

function drawTitle(ctx, state) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.text;
  ctx.shadowColor = '#5cffef';
  ctx.shadowBlur = 28;
  ctx.font = 'bold 64px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('NEON SWARM', FIELD.width / 2, 168);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#b967ff';
  ctx.font = 'bold 20px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('— THE KEEPER’S LAST STAND —', FIELD.width / 2, 204);

  ctx.fillStyle = COLORS.text;
  ctx.font = '16px "Segoe UI", system-ui, sans-serif';
  const lines = [
    'WASD / ARROWS — fly     MOUSE — aim     HOLD CLICK / SPACE — fire',
    'Chain kills for COMBO multipliers · skim enemies for GRAZE bonuses',
    'Grab S spread · R rapid · H shield · B nova bomb — then detonate with B',
    'Survive the waves. Three lives. No mercy.',
  ];
  lines.forEach((line, i) => {
    ctx.fillStyle = i === 3 ? COLORS.gold : COLORS.text;
    ctx.fillText(line, FIELD.width / 2, 268 + i * 30);
  });

  const pulse = 0.6 + 0.4 * Math.sin(state.time * 4);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 24px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('PRESS ENTER TO LAUNCH', FIELD.width / 2, 448);
  ctx.globalAlpha = 1;
  if (state.best > 0) {
    ctx.fillStyle = COLORS.dim;
    ctx.font = '15px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`BEST SCORE  ${state.best}`, FIELD.width / 2, 486);
  }
  ctx.restore();
}

function drawOver(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(7,3,18,0.72)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff4d6d';
  ctx.shadowColor = '#ff4d6d';
  ctx.shadowBlur = 26;
  ctx.font = 'bold 58px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('GAME OVER', FIELD.width / 2, 190);
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 20px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('FINAL SCORE', FIELD.width / 2, 252);
  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 54px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(String(state.score), FIELD.width / 2, 316);
  ctx.fillStyle = COLORS.dim;
  ctx.font = '16px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(
    `WAVES CLEARED ${state.stats.wavesCleared}   ·   KILLS ${state.stats.kills}   ·   GRAZES ${state.stats.grazes}`,
    FIELD.width / 2,
    356,
  );
  const isBest = state.score > 0 && state.score >= state.best;
  ctx.fillStyle = isBest ? COLORS.gold : COLORS.dim;
  ctx.font = 'bold 18px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(isBest ? '★ NEW BEST SCORE ★' : `BEST  ${state.best}`, FIELD.width / 2, 396);
  const pulse = 0.6 + 0.4 * Math.sin(state.time * 4);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 22px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('PRESS ENTER TO FLY AGAIN', FIELD.width / 2, 458);
  ctx.restore();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  return {
    draw(state, screen, best) {
      ctx.save();
      if (state.shake > 0) {
        const mag = state.shake * 22;
        ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
      }
      drawBackground(ctx, state);

      if (screen === SCREEN_TITLE) {
        // Title keeps a few drifters behind it for life.
        for (const e of state.enemies) drawEnemy(ctx, e, state.time);
        drawTitle(ctx, { ...state, best });
      } else {
        state.shots.draw(ctx);
        state.powerups.draw(ctx, state.time);
        for (const e of state.enemies) drawEnemy(ctx, e, state.time);
        if (state.screen !== SCREEN_OVER) drawPlayer(ctx, state.player, state.time);
        state.fx.draw(ctx);
        drawHud(ctx, state);
        drawBanner(ctx, state);
        if (screen === SCREEN_PAUSED) {
          ctx.fillStyle = 'rgba(7,3,18,0.6)';
          ctx.fillRect(0, 0, FIELD.width, FIELD.height);
          ctx.textAlign = 'center';
          ctx.fillStyle = COLORS.text;
          ctx.font = 'bold 44px "Segoe UI", system-ui, sans-serif';
          ctx.fillText('PAUSED', FIELD.width / 2, FIELD.height / 2);
          ctx.font = '16px "Segoe UI", system-ui, sans-serif';
          ctx.fillText('Press P to resume', FIELD.width / 2, FIELD.height / 2 + 36);
        }
        if (screen === SCREEN_OVER) drawOver(ctx, { ...state, best });
      }
      ctx.restore();

      if (state.flash > 0) {
        ctx.fillStyle = `rgba(255,255,255,${Math.min(0.5, state.flash * 1.6)})`;
        ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      }
    },
  };
}
