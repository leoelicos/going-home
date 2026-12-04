/** Tiny synthesized sound effects (Web Audio). No audio files needed. */

const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98, 1760];

type WebkitWindow = Window & { webkitAudioContext?: typeof AudioContext };

export class Sfx {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  muted = false;

  /** Must be called from a user gesture the first time. */
  unlock(): void {
    if (!this.ctx) {
      const AC = window.AudioContext ?? (window as WebkitWindow).webkitAudioContext;
      if (!AC) return;
      try {
        this.ctx = new AC();
      } catch {
        return;
      }
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.7;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
  }

  setMuted(m: boolean): void {
    this.muted = m;
    if (this.master) this.master.gain.value = m ? 0 : 0.7;
  }

  private ready(): AudioContext | null {
    if (!this.ctx || !this.master || this.muted) return null;
    return this.ctx;
  }

  private tone(freq: number, delay: number, dur: number, type: OscillatorType, vol: number, slideTo?: number): void {
    const ctx = this.ready();
    if (!ctx || !this.master) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  /** A bell-like happy note. `step` climbs a pentatonic scale, so any tapping sounds nice. */
  chime(step: number, vol = 0.22): void {
    const f = PENTATONIC[((step % PENTATONIC.length) + PENTATONIC.length) % PENTATONIC.length];
    this.tone(f, 0, 0.7, "sine", vol);
    this.tone(f * 2, 0, 0.35, "sine", vol * 0.35);
    this.tone(f * 3, 0, 0.18, "sine", vol * 0.12);
  }

  pop(): void {
    this.tone(320, 0, 0.14, "sine", 0.3, 760);
  }

  squish(): void {
    this.tone(200, 0, 0.12, "triangle", 0.2, 120);
  }

  fanfare(): void {
    [0, 2, 4, 5, 7, 9].forEach((n, i) => {
      this.tone(PENTATONIC[n], i * 0.09, 0.6, "triangle", 0.2);
      this.tone(PENTATONIC[n] * 2, i * 0.09, 0.4, "sine", 0.08);
    });
  }

  whoosh(): void {
    const ctx = this.ready();
    if (!ctx || !this.master) return;
    if (!this.noise) {
      this.noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = this.noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.Q.value = 1.2;
    bp.frequency.setValueAtTime(400, t);
    bp.frequency.exponentialRampToValueAtTime(2400, t + 0.7);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.22, t + 0.3);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
    src.connect(bp).connect(g).connect(this.master);
    src.start(t);
    src.stop(t + 1);
  }

  jingle(): void {
    for (let i = 0; i < 6; i++) {
      const f = 1800 + Math.random() * 1800;
      this.tone(f, i * 0.07 + Math.random() * 0.03, 0.25, "sine", 0.07);
    }
  }

  /** "Ho ho ho!" three warm low notes. */
  hoho(): void {
    for (let i = 0; i < 3; i++) {
      const base = 190 - i * 14;
      this.tone(base, i * 0.36, 0.3, "sawtooth", 0.16, base * 0.72);
      this.tone(base * 2, i * 0.36, 0.22, "sine", 0.06, base * 1.4);
    }
  }
}
