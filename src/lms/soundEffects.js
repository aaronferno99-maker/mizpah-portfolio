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
