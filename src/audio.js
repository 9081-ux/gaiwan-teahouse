export class TeaAudio {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.master = null;
    this.ambientTimer = null;
  }
  ensure() {
    if (!this.enabled) return false;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;
      this.ctx = new AudioCtx();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.42;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return true;
  }
  setEnabled(enabled) {
    this.enabled = enabled;
    if (!enabled) this.stopAmbient();
    if (enabled) this.ensure();
  }
  tone(freq, duration = 0.16, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
    if (!this.ensure()) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const amp = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + duration);
    amp.gain.setValueAtTime(0.0001, t0);
    amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.018);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(amp).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + duration + 0.03);
  }
  noise(duration = 0.35, gain = 0.08, filterFreq = 1800, delay = 0) {
    if (!this.ensure()) return;
    const t0 = this.ctx.currentTime + delay;
    const length = Math.max(1, Math.floor(this.ctx.sampleRate * duration));
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    filter.Q.value = 0.8;
    const amp = this.ctx.createGain();
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    source.connect(filter).connect(amp).connect(this.master);
    source.start(t0);
  }
  click() { this.tone(620, 0.06, 'triangle', 0.045, 520); }
  seat() { this.noise(0.16, 0.035, 700); this.tone(240, 0.12, 'sine', 0.05, 190, 0.03); }
  pour() { this.noise(0.65, 0.09, 2400); this.tone(880, 0.35, 'sine', 0.025, 1320, 0.08); }
  clink(quality = 70) {
    const base = quality >= 92 ? 1760 : quality >= 70 ? 1390 : 880;
    this.tone(base, 0.22, 'sine', 0.07);
    this.tone(base * 1.5, 0.16, 'sine', 0.035, null, 0.025);
    if (quality >= 92) [784, 988, 1175].forEach((f, i) => this.tone(f, 0.24, 'triangle', 0.045, null, i * 0.07));
  }
  coin() { this.tone(1568, 0.09, 'square', 0.025); this.tone(2093, 0.13, 'square', 0.02, null, 0.055); }
  bad() { this.tone(220, 0.24, 'triangle', 0.055, 164); }
  event() { [523, 659, 784].forEach((f, i) => this.tone(f, 0.28, 'triangle', 0.04, null, i * 0.09)); }
  startAmbient() {
    if (!this.ensure() || this.ambientTimer) return;
    const chirp = () => {
      if (!this.enabled) return;
      const base = 1900 + Math.random() * 900;
      this.tone(base, 0.11, 'sine', 0.012, base * 1.22);
      this.tone(base * 1.08, 0.09, 'sine', 0.009, base * 0.92, 0.13);
      this.ambientTimer = setTimeout(chirp, 2600 + Math.random() * 5200);
    };
    chirp();
  }
  stopAmbient() {
    if (this.ambientTimer) clearTimeout(this.ambientTimer);
    this.ambientTimer = null;
  }
}
