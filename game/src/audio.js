// Synthesised sound effects with WebAudio: no audio files, nothing to load.
// Everything is guarded so a browser without audio (or a headless shot) just
// stays silent instead of throwing.
export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.22;
      master.connect(ctx.destination);
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, endFreq, seconds, type, volume, when = 0) {
    if (muted) return;
    const c = ensure();
    if (!c || !master) return;
    try {
      const t0 = c.currentTime + when;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (endFreq !== freq) osc.frequency.exponentialRampToValueAtTime(Math.max(1, endFreq), t0 + seconds);
      gain.gain.setValueAtTime(volume, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
      osc.connect(gain);
      gain.connect(master);
      osc.start(t0);
      osc.stop(t0 + seconds + 0.02);
    } catch {
      // Audio is decoration; never let it break the game.
    }
  }

  return {
    unlock() {
      const c = ensure();
      if (c && c.state === 'suspended') c.resume().catch(() => {});
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    get muted() {
      return muted;
    },
    shoot() {
      tone(720, 240, 0.07, 'square', 0.12);
    },
    hit() {
      tone(220, 60, 0.16, 'sawtooth', 0.2);
    },
    explode() {
      tone(160, 40, 0.3, 'triangle', 0.3);
      tone(90, 30, 0.4, 'sine', 0.25, 0.03);
    },
    power() {
      tone(520, 520, 0.08, 'sine', 0.2);
      tone(780, 780, 0.08, 'sine', 0.2, 0.08);
      tone(1040, 1040, 0.12, 'sine', 0.2, 0.16);
    },
    graze() {
      tone(1200, 1600, 0.05, 'sine', 0.1);
    },
    wave() {
      tone(392, 392, 0.1, 'triangle', 0.18);
      tone(523, 523, 0.1, 'triangle', 0.18, 0.1);
      tone(659, 659, 0.16, 'triangle', 0.18, 0.2);
    },
    over() {
      tone(330, 330, 0.18, 'triangle', 0.22);
      tone(262, 262, 0.18, 'triangle', 0.22, 0.18);
      tone(196, 110, 0.4, 'triangle', 0.22, 0.36);
    },
    bomb() {
      tone(80, 24, 0.6, 'sine', 0.4);
      tone(1200, 100, 0.5, 'sawtooth', 0.14, 0.02);
    },
  };
}
