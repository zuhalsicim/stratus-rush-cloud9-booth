class ArcadeSynth {
  private ctx: AudioContext | null = null;
  public muted = false;

  private ensure(): AudioContext | null {
    if (this.muted || typeof window === "undefined") return null;
    if (!this.ctx) {
      const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (Ctor) this.ctx = new Ctor();
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tone(freq: number, endFreq: number, duration: number, type: OscillatorType, gainPeak = 0.08): void {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    gain.gain.setValueAtTime(gainPeak, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  shoot(): void {
    this.tone(760, 290, 0.065, "triangle", 0.045);
  }

  hit(combo: number): void {
    const base = 360 + Math.min(combo, 16) * 44;
    this.tone(base, base * 1.35, 0.09, "sine", 0.065);
  }

  dash(): void {
    this.tone(240, 620, 0.12, "sawtooth", 0.05);
  }

  clutch(): void {
    this.tone(520, 1180, 0.22, "sine", 0.09);
  }

  overdrive(): void {
    this.tone(110, 880, 0.42, "sawtooth", 0.11);
    this.tone(660, 1320, 0.35, "triangle", 0.08);
  }

  damage(): void {
    this.tone(170, 55, 0.2, "sawtooth", 0.1);
  }

  bossAlert(): void {
    this.tone(420, 210, 0.28, "square", 0.07);
  }

  fanfare(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      setTimeout(() => this.tone(n, n * 1.02, 0.18, "triangle", 0.08), i * 95);
    });
  }
}

export const synth = new ArcadeSynth();
