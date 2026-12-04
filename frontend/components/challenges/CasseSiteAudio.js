// Optional WebAudio sound effects for Casse-site: Memories of the Future.
// Gracefully no-ops if browser audio context is unavailable or suspended.

class CasseSiteAudio {
  constructor() {
    this.ctx = null;
    this.muted = true; // off until the user turns the shared "Son" setting on
  }

  _getCtx() {
    if (this.muted || typeof window === "undefined") return null;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!this.ctx) this.ctx = new AudioCtx();
      if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
      return this.ctx;
    } catch {
      return null;
    }
  }

  _tone(freqStart, freqEnd, duration = 0.09, type = "sine", gainVal = 0.04) {
    const ctx = this._getCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
      gain.gain.setValueAtTime(gainVal, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.01);
    } catch {
      /* Ignore audio errors */
    }
  }

  paddle() {
    this._tone(320, 480, 0.06, "triangle", 0.04);
  }

  wall() {
    this._tone(210, 140, 0.05, "square", 0.025);
  }

  crack() {
    this._tone(680, 320, 0.08, "sawtooth", 0.035);
  }

  glassShatter() {
    this._tone(1180, 420, 0.14, "triangle", 0.045);
    setTimeout(() => this._tone(1520, 620, 0.12, "sine", 0.03), 30);
  }

  restore() {
    this._tone(523, 784, 0.13, "sine", 0.045);
    setTimeout(() => this._tone(784, 1046, 0.15, "triangle", 0.035), 65);
  }

  golden() {
    this._tone(587, 880, 0.14, "sine", 0.05);
    setTimeout(() => this._tone(880, 1175, 0.16, "sine", 0.045), 60);
    setTimeout(() => this._tone(1175, 1760, 0.2, "triangle", 0.035), 120);
  }

  glitch() {
    this._tone(760, 190, 0.11, "sawtooth", 0.04);
  }

  fog() {
    this._tone(280, 520, 0.18, "sine", 0.035);
  }

  powerup() {
    this._tone(440, 880, 0.12, "triangle", 0.045);
    setTimeout(() => this._tone(660, 1320, 0.14, "sine", 0.04), 70);
  }

  lifeLost() {
    this._tone(280, 95, 0.25, "sawtooth", 0.045);
  }

  levelComplete() {
    [523, 659, 784, 1046].forEach((f, idx) => {
      setTimeout(() => this._tone(f, f * 1.02, 0.18, "triangle", 0.04), idx * 90);
    });
  }
}

export const soundFX = new CasseSiteAudio();
