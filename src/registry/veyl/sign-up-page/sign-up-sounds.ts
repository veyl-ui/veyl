/**
 * The soft sounds of the sign-up page. Everything is made live with the Web Audio API,
 * so there are no audio files to download.
 *
 * Nothing is created until `enable()` is called. Browsers only allow sound after a click or
 * a key press, so call `resume()` from a pointer or key event as well.
 */
export class SignUpSounds {
  /** True while the sound is switched on. */
  enabled = false;

  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private sleep: ReturnType<typeof setTimeout> | null = null;

  /** Switch the sound on. */
  async enable() {
    if (typeof window === 'undefined') return;
    if (!this.ctx) this.build();
    if (!this.ctx || !this.master) return;
    if (this.sleep) clearTimeout(this.sleep);
    this.enabled = true;
    this.master.gain.setTargetAtTime(0.9, this.ctx.currentTime, 0.1);
    try {
      await this.ctx.resume();
    } catch {
      /* the browser still wants a click, resume() will be called again on the next one */
    }
  }

  /** Fade the sound out and pause the audio engine. */
  disable() {
    this.enabled = false;
    if (!this.ctx || !this.master) return;
    this.master.gain.setTargetAtTime(0, this.ctx.currentTime, 0.1);
    this.sleep = setTimeout(() => {
      if (!this.enabled) void this.ctx?.suspend();
    }, 500);
  }

  /** Call from any click or key press, so a browser that paused the audio lets it run. */
  resume() {
    if (this.enabled && this.ctx?.state === 'suspended') void this.ctx.resume();
  }

  /** Stop everything. Call this when the page is removed. */
  dispose() {
    this.enabled = false;
    if (this.sleep) clearTimeout(this.sleep);
    void this.ctx?.close();
    this.ctx = null;
    this.master = null;
  }

  /** A tiny bright tick, for a field that has just become valid. */
  tick() {
    this.note(988, 0.035, 0.25);
  }

  /** A soft tap, for choosing a chip, a size or a plan. */
  tap() {
    this.note(523, 0.035, 0.18);
  }

  /** Two quick notes, for moving to another step. */
  page() {
    this.note(392, 0.035, 0.3);
    setTimeout(() => this.note(587, 0.03, 0.3), 70);
  }

  /** A low, soft "not yet", for a step that is not complete. */
  nope() {
    const ctx = this.ctx;
    if (!this.enabled || !ctx || !this.master) return;
    const t = ctx.currentTime;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.06, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(190, t);
    o.frequency.exponentialRampToValueAtTime(150, t + 0.26);
    o.connect(gain);
    gain.connect(this.master);
    o.start(t);
    o.stop(t + 0.35);
  }

  /** A gentle rising run of notes, for a finished sign up. */
  chime() {
    [262, 330, 392, 523, 659].forEach((f, i) => setTimeout(() => this.note(f, 0.05, 1.2), i * 90));
  }

  /** One soft plucked note. */
  private note(freq: number, volume: number, seconds: number) {
    const ctx = this.ctx;
    if (!this.enabled || !ctx || !this.master) return;
    const t = ctx.currentTime;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(volume, t + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
    const o = ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.value = freq;
    o.connect(gain);
    gain.connect(this.master);
    o.start(t);
    o.stop(t + seconds + 0.05);
  }

  private build() {
    const Ctor = window.AudioContext ?? (window as unknown as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
    if (!Ctor) return;
    const ctx = new Ctor();
    const master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
    this.ctx = ctx;
    this.master = master;
  }
}