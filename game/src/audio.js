// Compound Cauldron — every sound is synthesized with WebAudio, so the
// game ships no audio files and makes no network request. Short oscillator
// blips: a rising chime for a forge, a low buzz for a fizzle, a tick for a
// pick, and a little fanfare for the end of a round.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  /** The AudioContext only starts after a user gesture; call on any click. */
  unlock() {
    if (!this.ctx) {
      try {
        const Ctor = window.AudioContext ?? window.webkitAudioContext;
        this.ctx = new Ctor();
      } catch {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') void this.ctx.resume();
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  blip(freq, at, dur, type = 'sine', gain = 0.08) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + at;
    const osc = this.ctx.createOscillator();
    const amp = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    amp.gain.setValueAtTime(0, t0);
    amp.gain.linearRampToValueAtTime(gain, t0 + 0.012);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(amp).connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  click() {
    this.blip(660, 0, 0.06, 'triangle', 0.05);
  }

  pick() {
    this.blip(520, 0, 0.07, 'triangle', 0.06);
    this.blip(780, 0.05, 0.08, 'triangle', 0.05);
  }

  forge() {
    // A rising arpeggio: the cauldron bubbling over.
    [523, 659, 784, 1047].forEach((f, i) => this.blip(f, i * 0.07, 0.22, 'sine', 0.09));
    this.blip(1568, 0.3, 0.3, 'sine', 0.05);
  }

  link() {
    [784, 988, 1175].forEach((f, i) => this.blip(f, i * 0.06, 0.18, 'triangle', 0.07));
  }

  fizzle() {
    this.blip(180, 0, 0.25, 'sawtooth', 0.07);
    this.blip(120, 0.08, 0.3, 'sawtooth', 0.06);
  }

  hint() {
    this.blip(880, 0, 0.1, 'sine', 0.05);
    this.blip(1108, 0.08, 0.12, 'sine', 0.05);
  }

  tick() {
    this.blip(980, 0, 0.05, 'square', 0.03);
  }

  fanfare() {
    [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => this.blip(f, i * 0.11, 0.25, 'triangle', 0.08));
  }
}
