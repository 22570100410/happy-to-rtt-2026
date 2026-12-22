/* ==========================================================================
   Pure Web Audio Christmas Music Box + Cozy Micro-SFX (Zero external MP3s)
   ========================================================================== */
(function (global) {
  const AudioCtx = global.AudioContext || global.webkitAudioContext;

  // Soft celesta/music-box note frequencies (Hz)
  const N = {
    C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.00, A4: 440.00, B4: 493.88,
    C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.00, B5: 987.77,
    C6: 1046.50, R: 0
  };

  // Gentle "We Wish You a Merry Christmas" music-box loop [freq, beats]
  const MELODY = [
    [N.G4, 1],
    [N.C5, 1], [N.C5, 0.5], [N.D5, 0.5], [N.C5, 0.5], [N.B4, 0.5],
    [N.A4, 1], [N.A4, 1], [N.A4, 1],
    [N.D5, 1], [N.D5, 0.5], [N.E5, 0.5], [N.D5, 0.5], [N.C5, 0.5],
    [N.B4, 1], [N.G4, 1], [N.G4, 1],
    [N.E5, 1], [N.E5, 0.5], [N.F5, 0.5], [N.E5, 0.5], [N.D5, 0.5],
    [N.C5, 1], [N.A4, 1], [N.G4, 0.5], [N.G4, 0.5],
    [N.A4, 1], [N.D5, 1], [N.B4, 1],
    [N.C5, 2.5], [N.R, 0.5],
    // Gentle second phrase
    [N.G4, 1],
    [N.C5, 1], [N.C5, 1], [N.C5, 1],
    [N.B4, 2], [N.B4, 1],
    [N.C5, 1], [N.B4, 1], [N.A4, 1],
    [N.G4, 2], [N.D5, 1],
    [N.E5, 1], [N.D5, 0.5], [N.D5, 0.5], [N.C5, 0.5], [N.C5, 0.5],
    [N.G5, 1], [N.G4, 1], [N.G4, 0.5], [N.G4, 0.5],
    [N.A4, 1], [N.D5, 1], [N.B4, 1],
    [N.C5, 2.5], [N.R, 1.5]
  ];

  const SoundEngine = {
    ctx: null,
    playing: false,
    timer: null,
    stepIndex: 0,
    tempoMs: 430,

    ensureContext() {
      if (!AudioCtx) return null;
      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    },

    playBell(freq, duration = 0.9, volume = 0.06, delay = 0) {
      const ctx = this.ensureContext();
      if (!ctx || !freq) return;
      const now = ctx.currentTime + delay;

      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();

      osc1.type = "sine";
      osc1.frequency.setValueAtTime(freq, now);

      osc2.type = "triangle";
      osc2.frequency.setValueAtTime(freq * 2, now);

      const g2 = ctx.createGain();
      g2.gain.setValueAtTime(0.18, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(volume, now + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc1.connect(gain);
      osc2.connect(g2);
      g2.connect(gain);
      gain.connect(ctx.destination);

      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + duration + 0.04);
      osc2.stop(now + duration + 0.04);
    },

    startMusic() {
      const ctx = this.ensureContext();
      if (!ctx) return false;
      if (this.playing) return ctx.state === "running";
      // If browser hasn't unlocked AudioContext yet, wait until resumed
      if (ctx.state === "suspended") {
        ctx.resume().catch(() => {});
      }
      this.playing = true;
      const tick = () => {
        if (!this.playing) return;
        if (this.ctx && this.ctx.state === "running") {
          const [freq, beats] = MELODY[this.stepIndex % MELODY.length];
          if (freq > 0) {
            this.playBell(freq, Math.min(1.4, beats * 0.55 + 0.35), 0.045, 0);
            if (this.stepIndex % 4 === 0) {
              this.playBell(freq / 2, 1.0, 0.018, 0.02);
            }
          }
          this.stepIndex++;
          this.timer = setTimeout(tick, beats * this.tempoMs);
        } else {
          // Retry softly once audio unlocks
          this.timer = setTimeout(tick, 220);
        }
      };
      tick();
      return true;
    },

    stopMusic() {
      this.playing = false;
      if (this.timer) {
        clearTimeout(this.timer);
        this.timer = null;
      }
    },

    toggleMusic() {
      if (this.playing) {
        this.stopMusic();
        return false;
      } else {
        this.startMusic();
        return true;
      }
    },

    playUnlockChime() {
      [N.C5, N.E5, N.G5, N.C6].forEach((f, idx) => {
        this.playBell(f, 1.0, 0.075, idx * 0.09);
      });
    },

    playSparkle() {
      [N.G5, N.B5, N.C6].forEach((f, idx) => {
        this.playBell(f, 0.65, 0.055, idx * 0.06);
      });
    },

    playTypeTick() {
      this.playBell(880 + Math.random() * 140, 0.07, 0.018, 0);
    },

    playShatter() {
      [N.C6, N.A5, N.F5, N.E5, N.G5, N.C6].forEach((f, idx) => {
        this.playBell(f, 0.55, 0.05, idx * 0.045);
      });
    },

    playFirework() {
      [N.C5, N.G5, N.E5, N.C6, N.G5].forEach((f, idx) => {
        this.playBell(f, 1.1, 0.065, idx * 0.08);
      });
    }
  };

  global.SoundEngine = SoundEngine;
})(window);
