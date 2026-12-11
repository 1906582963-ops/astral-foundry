// 100% procedural Web Audio pinball sound synthesizer for Astral Foundry.
// Synthesizes mechanical solenoids, brass bumper chimes, slingshot rubber snaps,
// whirling metallic spinner ticks, ramp synth arpeggios, and multiball fanfares.

class PinballAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensureContext() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return null;
      this.ctx = new AudioCtor();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  playTone(freqStart, freqEnd, duration, type = 'triangle', gainPeak = 0.14, delay = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(24, freqEnd), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.015);
  }

  playNoiseBurst(duration, cutoffHz = 1200, gainPeak = 0.12) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (sampleCount * 0.35));
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = cutoffHz;
    const gain = ctx.createGain();
    gain.gain.value = gainPeak;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();
  }

  playFlipperUp() {
    this.playTone(175, 68, 0.06, 'square', 0.12);
    this.playNoiseBurst(0.04, 1600, 0.09);
  }

  playFlipperDown() {
    this.playTone(105, 52, 0.045, 'triangle', 0.06);
  }

  playPlungerLaunch(power) {
    const base = 130 + power * 180;
    this.playTone(base, base * 2.1, 0.16, 'sawtooth', 0.11);
    this.playNoiseBurst(0.09, 950, 0.11);
  }

  playBumperHit(bumperId) {
    const pitchMap = {
      'bumper-ignite': 523.25,
      'bumper-forge': 659.25,
      'bumper-core': 783.99,
    };
    const root = pitchMap[bumperId] ?? 587.33;
    this.playTone(135, 52, 0.08, 'sine', 0.19);
    this.playTone(root, root * 1.03, 0.16, 'triangle', 0.14);
    this.playTone(root * 2, root * 1.98, 0.11, 'sine', 0.06);
  }

  playSlingshotKick() {
    this.playTone(230, 88, 0.075, 'sawtooth', 0.13);
    this.playNoiseBurst(0.05, 1900, 0.1);
  }

  playRolloverChime(index) {
    const notes = [587.33, 698.46, 880.0];
    const freq = notes[index % notes.length];
    this.playTone(freq, freq * 1.01, 0.13, 'sine', 0.11);
  }

  playDropTarget() {
    this.playTone(440, 220, 0.09, 'square', 0.1);
    this.playNoiseBurst(0.045, 2200, 0.08);
  }

  playSpinnerTick(speed) {
    const freq = 950 + Math.min(1200, speed * 26);
    this.playTone(freq, freq * 0.78, 0.025, 'triangle', 0.055);
  }

  playKickback() {
    this.playTone(120, 480, 0.16, 'sawtooth', 0.16);
    this.playTone(540, 810, 0.14, 'triangle', 0.11, 0.05);
  }

  playRampAscent() {
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((n, idx) => this.playTone(n, n * 1.02, 0.14, 'triangle', 0.09, idx * 0.045));
  }

  playRampComplete(combo) {
    const lift = 1 + Math.min(6, combo - 1) * 0.08;
    const chord = [523.25, 659.25, 783.99, 1046.5];
    chord.forEach((n, idx) => this.playTone(n * lift, n * lift, 0.22, 'triangle', 0.11, idx * 0.05));
  }

  playVaultCapture() {
    this.playTone(310, 620, 0.22, 'sine', 0.12);
    this.playTone(465, 930, 0.2, 'triangle', 0.08, 0.08);
  }

  playVaultEject() {
    this.playTone(150, 72, 0.1, 'square', 0.14);
    this.playNoiseBurst(0.06, 1300, 0.12);
  }

  playSkillShot() {
    const notes = [587.33, 739.99, 880, 1174.66];
    notes.forEach((n, idx) => this.playTone(n, n, 0.26, 'triangle', 0.12, idx * 0.06));
  }

  playBankClear() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => this.playTone(n, n, 0.24, 'sine', 0.12, idx * 0.055));
  }

  playMultiballFanfare() {
    const fanfare = [392.0, 523.25, 659.25, 783.99, 1046.5, 1318.5];
    fanfare.forEach((n, idx) => this.playTone(n, n * 1.01, 0.34, 'sawtooth', 0.09, idx * 0.07));
  }

  playJackpot() {
    const notes = [659.25, 783.99, 1046.5, 1318.5, 1567.98];
    notes.forEach((n, idx) => this.playTone(n, n, 0.3, 'triangle', 0.13, idx * 0.055));
  }

  playNudgeThump() {
    this.playTone(92, 38, 0.11, 'sine', 0.18);
    this.playNoiseBurst(0.06, 420, 0.14);
  }

  playTiltAlarm() {
    this.playTone(220, 110, 0.36, 'sawtooth', 0.15);
    this.playTone(165, 82, 0.36, 'square', 0.12, 0.12);
  }

  playBallDrain() {
    const notes = [392.0, 329.63, 261.63, 196.0];
    notes.forEach((n, idx) => this.playTone(n, n * 0.94, 0.22, 'triangle', 0.1, idx * 0.085));
  }

  playStartChime() {
    const notes = [392.0, 493.88, 587.33, 783.99];
    notes.forEach((n, idx) => this.playTone(n, n, 0.22, 'triangle', 0.11, idx * 0.055));
  }
}

globalThis.AstralFoundry = globalThis.AstralFoundry || {};
globalThis.AstralFoundry.audio = { PinballAudio };
