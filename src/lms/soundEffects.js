let audioCtx = null;

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playTone({ freq = 520, duration = 0.12, type = 'sine', gain = 0.06 } = {}) {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    amp.gain.setValueAtTime(gain, ctx.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
    osc.connect(amp);
    amp.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  } catch {
    // Ignore audio errors if blocked
  }
}

export function playSlideChime() {
  playTone({ freq: 587.33, duration: 0.11, type: 'triangle', gain: 0.05 });
  setTimeout(() => playTone({ freq: 880, duration: 0.14, type: 'sine', gain: 0.045 }), 70);
}

export function playPageTurn() {
  playTone({ freq: 340, duration: 0.07, type: 'sine', gain: 0.035 });
  setTimeout(() => playTone({ freq: 440, duration: 0.08, type: 'triangle', gain: 0.03 }), 45);
}

let noiseBuffer = null;

function getNoise(ctx) {
  if (!noiseBuffer || noiseBuffer.sampleRate !== ctx.sampleRate) {
    const length = Math.floor(ctx.sampleRate * 0.8);
    noiseBuffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    // Slightly "crinkly" noise: white noise with random crackle spikes
    for (let i = 0; i < length; i += 1) {
      const crackle = Math.random() < 0.004 ? (Math.random() - 0.5) * 3 : 0;
      data[i] = (Math.random() * 2 - 1) * 0.6 + crackle;
    }
  }
  return noiseBuffer;
}

function noiseBurst(ctx, { start, duration, from, to, q = 0.9, peak = 0.3, attack = 0.04, type = 'bandpass' }) {
  const src = ctx.createBufferSource();
  src.buffer = getNoise(ctx);
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.Q.value = q;
  filter.frequency.setValueAtTime(from, start);
  filter.frequency.exponentialRampToValueAtTime(to, start + duration);
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(0.0001, start);
  amp.gain.exponentialRampToValueAtTime(peak, start + attack);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  src.connect(filter);
  filter.connect(amp);
  amp.connect(ctx.destination);
  src.start(start, Math.random() * 0.2, duration + 0.05);
}

/** A paper page being turned: a soft swish as the page lifts and sweeps, then a light slap as it lands. */
export function playPaperFlip() {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const t = ctx.currentTime + 0.01;
    noiseBurst(ctx, { start: t, duration: 0.42, from: 900, to: 3800, q: 0.7, peak: 0.22, attack: 0.12 });
    noiseBurst(ctx, { start: t + 0.05, duration: 0.3, from: 5200, to: 2500, q: 1.4, peak: 0.07, attack: 0.08 });
    noiseBurst(ctx, { start: t + 0.4, duration: 0.09, from: 1600, to: 600, q: 0.8, peak: 0.16, attack: 0.008, type: 'lowpass' });
  } catch {
    // Ignore audio errors if blocked
  }
}

/** A bright bell "ding" for a right answer. */
export function playDing() {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const t = ctx.currentTime + 0.01;
    [
      [1318.5, 0.22, 0.9],
      [2637, 0.08, 0.6],
      [3951, 0.04, 0.35],
      [1760, 0.12, 0.7],
    ].forEach(([freq, gain, dur], i) => {
      const osc = ctx.createOscillator();
      const amp = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t + (i === 3 ? 0.11 : 0));
      const start = t + (i === 3 ? 0.11 : 0);
      amp.gain.setValueAtTime(0.0001, start);
      amp.gain.exponentialRampToValueAtTime(gain, start + 0.005);
      amp.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      osc.connect(amp);
      amp.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + dur + 0.05);
    });
  } catch {
    // Ignore audio errors if blocked
  }
}

/** A short game-show "buzz" for a wrong answer. */
export function playBuzz() {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const t = ctx.currentTime + 0.01;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 900;
    const amp = ctx.createGain();
    amp.gain.setValueAtTime(0.0001, t);
    amp.gain.exponentialRampToValueAtTime(0.12, t + 0.02);
    amp.gain.setValueAtTime(0.12, t + 0.38);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + 0.48);
    filter.connect(amp);
    amp.connect(ctx.destination);
    [110, 116.5].forEach((freq) => {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, t);
      osc.connect(filter);
      osc.start(t);
      osc.stop(t + 0.5);
    });
  } catch {
    // Ignore audio errors if blocked
  }
}

export function playCardFlip() {
  playTone({ freq: 480, duration: 0.08, type: 'sine', gain: 0.04 });
}

export function playSuccessChord() {
  playTone({ freq: 523.25, duration: 0.14, type: 'triangle', gain: 0.05 });
  setTimeout(() => playTone({ freq: 659.25, duration: 0.14, type: 'triangle', gain: 0.05 }), 90);
  setTimeout(() => playTone({ freq: 783.99, duration: 0.22, type: 'sine', gain: 0.055 }), 180);
}

/**
 * Mechanical clockwork gear-tooth escapement tick/tock synthesized via Web Audio.
 */
export function playGearTickSound(stepIndex = 0) {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const isTock = Math.abs(stepIndex) % 2 === 1;

    // 1. Filtered noise ratchet transient (escapement click)
    const bufferSize = Math.floor(ctx.sampleRate * 0.025);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const channel = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i += 1) {
      channel[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.28));
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(isTock ? 1750 : 2350, now);
    filter.Q.setValueAtTime(3.2, now);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.16, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.026);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noise.start(now);

    // 2. Crisp brass cogwheel tooth resonance
    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(isTock ? 680 : 860, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.032);
    oscGain.gain.setValueAtTime(0.055, now);
    oscGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.035);
    osc.connect(oscGain);
    oscGain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.038);
  } catch {
    // Ignore audio errors when autoplay hasn't been unlocked yet
  }
}

/**
 * Latch click + warm chime played when touching a rotatable dial card to open its essay.
 */
export function playGearOpenChime() {
  playGearTickSound(0);
  setTimeout(() => playTone({ freq: 659.25, duration: 0.12, type: 'triangle', gain: 0.05 }), 45);
  setTimeout(() => playTone({ freq: 880, duration: 0.18, type: 'sine', gain: 0.045 }), 115);
}
