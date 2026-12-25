// Synthesized sound: a gentle plucked-string vale theme, birdsong, water and UI chimes.
// Everything is WebAudio oscillators and filtered noise — no audio files, works offline.
export class ValeAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.nextNote = 0;
    this.noteIndex = 0;
    this.mode = 'day';
  }
  /** Must be called from a user gesture. Safe to call repeatedly. */
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = 0.34;
    // A soft echo makes single plucks feel like a valley.
    const delay = this.ctx.createDelay(1);
    delay.delayTime.value = 0.34;
    const feedback = this.ctx.createGain(); feedback.gain.value = 0.32;
    const wet = this.ctx.createGain(); wet.gain.value = 0.35;
    this.musicGain.connect(this.master);
    this.musicGain.connect(delay); delay.connect(feedback); feedback.connect(delay);
    delay.connect(wet); wet.connect(this.master);
    this.nextNote = this.ctx.currentTime + 0.4;
    this.startWind();
  }
  startWind() {
    const ctx = this.ctx;
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < data.length; i++) { // pinkish noise
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.2;
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer; src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 420;
    this.windGain = ctx.createGain(); this.windGain.gain.value = 0.05;
    src.connect(filter); filter.connect(this.windGain); this.windGain.connect(this.master);
    src.start();
    // Slow breathing of the breeze.
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07;
    const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.025;
    lfo.connect(lfoGain); lfoGain.connect(this.windGain.gain);
    lfo.start();
  }
  setWeather(weather) {
    if (!this.ctx) return;
    const target = weather === 'rain' ? 0.14 : weather === 'fog' ? 0.03 : 0.05;
    this.windGain.gain.setTargetAtTime(target, this.ctx.currentTime, 1.2);
  }
  pluck(freq, time, gain = 0.5, decay = 1.6) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    osc.type = 'triangle'; osc.frequency.value = freq;
    const osc2 = ctx.createOscillator();
    osc2.type = 'sine'; osc2.frequency.value = freq * 2;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, time);
    g.gain.linearRampToValueAtTime(gain, time + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, time + decay);
    const g2 = ctx.createGain(); g2.gain.value = 0.25;
    osc.connect(g); osc2.connect(g2); g2.connect(g);
    g.connect(this.musicGain);
    osc.start(time); osc.stop(time + decay + 0.1);
    osc2.start(time); osc2.stop(time + decay + 0.1);
  }
  /** The vale theme: a wandering pentatonic melody over soft bass notes. */
  update(night) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    if (now < this.nextNote) return;
    const scale = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];
    const melody = [4, 5, 4, 2, 3, 4, 1, 2, 0, 2, 3, 2, 4, 5, 7, 5, 4, 3, 2, 1, 2, 0, -1, 0];
    const step = melody[this.noteIndex % melody.length];
    const bar = Math.floor(this.noteIndex / 4);
    if (this.noteIndex % 4 === 0) {
      const bass = [130.81, 98.0, 110.0, 87.31][bar % 4];
      this.pluck(bass, now, 0.32, 3.2);
    }
    if (step >= 0 && Math.random() > (night > 0.6 ? 0.35 : 0.12)) {
      this.pluck(scale[step], now, 0.26, 1.9);
      if (Math.random() > 0.72) this.pluck(scale[step] * 1.5, now + 0.21, 0.1, 1.4);
    }
    this.noteIndex++;
    this.nextNote = now + (night > 0.6 ? 0.62 : 0.46);
    // Occasional birdsong by day, crickets by night.
    if (Math.random() < 0.05) (night > 0.6 ? this.cricket() : this.birdsong());
  }
  birdsong() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const base = 2400 + Math.random() * 1400;
    for (let i = 0; i < 3; i++) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      const t0 = now + i * 0.13;
      osc.frequency.setValueAtTime(base, t0);
      osc.frequency.exponentialRampToValueAtTime(base * 1.35, t0 + 0.05);
      osc.frequency.exponentialRampToValueAtTime(base * 0.9, t0 + 0.1);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0, t0);
      g.gain.linearRampToValueAtTime(0.045, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.11);
      osc.connect(g); g.connect(this.master);
      osc.start(t0); osc.stop(t0 + 0.14);
    }
  }
  cricket() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    for (let i = 0; i < 5; i++) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine'; osc.frequency.value = 4200;
      const t0 = now + i * 0.07;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.016, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.04);
      osc.connect(g); g.connect(this.master);
      osc.start(t0); osc.stop(t0 + 0.05);
    }
  }
  tone(freq, dur = 0.18, gain = 0.2, type = 'sine', slideTo = null, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    osc.type = type; osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g); g.connect(this.master);
    osc.start(t0); osc.stop(t0 + dur + 0.05);
  }
  noise(dur = 0.2, gain = 0.12, freq = 900, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const buffer = this.ctx.createBuffer(1, this.ctx.sampleRate * dur, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    const src = this.ctx.createBufferSource(); src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass'; filter.frequency.value = freq;
    const g = this.ctx.createGain(); g.gain.value = gain;
    src.connect(filter); filter.connect(g); g.connect(this.master);
    src.start(t0);
  }
  coin() { this.tone(1318, 0.12, 0.14); this.tone(1760, 0.22, 0.12, 'sine', null, 0.07); }
  pickup() { this.tone(880, 0.14, 0.16); this.tone(1174, 0.24, 0.14, 'sine', null, 0.08); }
  shard() { [1046, 1318, 1568, 2093].forEach((f, i) => this.tone(f, 0.4, 0.13, 'sine', null, i * 0.08)); }
  talk() { this.tone(660, 0.09, 0.1, 'triangle'); }
  buy() { this.coin(); this.tone(784, 0.2, 0.12, 'triangle', null, 0.12); }
  denied() { this.tone(220, 0.22, 0.14, 'square', 185); }
  splash() { this.noise(0.32, 0.14, 700); }
  step(surface) {
    if (surface === 'water') this.noise(0.14, 0.05, 600);
    else if (surface === 'road' || surface === 'bridge') this.noise(0.06, 0.035, 1400);
    else this.noise(0.08, 0.03, 500);
  }
  beaconLit() {
    this.noise(1.1, 0.16, 500);
    [523, 659, 784, 1046, 1318].forEach((f, i) => this.tone(f, 0.9, 0.16, 'triangle', null, 0.12 + i * 0.13));
  }
  discover() { [784, 988, 1174].forEach((f, i) => this.tone(f, 0.5, 0.12, 'triangle', null, i * 0.1)); }
  questDone() { [659, 784, 988, 1318].forEach((f, i) => this.tone(f, 0.55, 0.14, 'triangle', null, i * 0.11)); }
  victory() {
    [523, 659, 784, 1046, 784, 1046, 1318, 1568].forEach((f, i) =>
      this.tone(f, 0.8, 0.16, 'triangle', null, i * 0.17));
    this.noise(0.5, 0.1, 1800, 0.3); this.noise(0.5, 0.1, 2200, 0.8);
  }
  eat() { this.noise(0.12, 0.08, 800); this.tone(523, 0.2, 0.1, 'triangle', 659, 0.14); }
  meow() { this.tone(720, 0.32, 0.12, 'sawtooth', 980); }
}
