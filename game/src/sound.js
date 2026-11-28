// All sound is WebAudio oscillators, made on the spot: no audio files, no network.
// The context is created on the first user gesture, so browsers that block autoplay
// before input still hear the game once it starts.
let context = null;
let muted = false;

function ensure() {
  if (context !== null) return context;
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    context = new AudioContext();
  } catch {
    context = null;
  }
  return context;
}

function tone(freq, at, dur, type, vol) {
  const ctx = ensure();
  if (ctx === null || muted) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime + at);
  gain.gain.setValueAtTime(0, ctx.currentTime + at);
  gain.gain.linearRampToValueAtTime(vol, ctx.currentTime + at + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + at + dur);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(ctx.currentTime + at);
  osc.stop(ctx.currentTime + at + dur + 0.05);
}

export function unlockSound() {
  const ctx = ensure();
  if (ctx !== null && ctx.state === 'suspended') ctx.resume();
}

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

export function soundJump() {
  tone(320, 0, 0.14, 'square', 0.08);
  tone(520, 0.05, 0.12, 'square', 0.06);
}

export function soundCorn() {
  tone(880, 0, 0.09, 'sine', 0.12);
  tone(1318, 0.07, 0.12, 'sine', 0.1);
}

export function soundFeather() {
  tone(660, 0, 0.1, 'triangle', 0.1);
  tone(880, 0.08, 0.1, 'triangle', 0.1);
  tone(1318, 0.16, 0.16, 'triangle', 0.1);
}

export function soundHeart() {
  tone(523, 0, 0.12, 'sine', 0.12);
  tone(784, 0.1, 0.18, 'sine', 0.12);
}

export function soundHit() {
  tone(140, 0, 0.22, 'sawtooth', 0.16);
  tone(90, 0.05, 0.25, 'square', 0.12);
}

export function soundStage() {
  tone(587, 0, 0.1, 'triangle', 0.09);
  tone(880, 0.09, 0.14, 'triangle', 0.09);
}

export function soundCaught() {
  tone(392, 0, 0.18, 'sawtooth', 0.12);
  tone(311, 0.16, 0.18, 'sawtooth', 0.12);
  tone(233, 0.32, 0.36, 'sawtooth', 0.12);
}

export function soundEscaped() {
  tone(523, 0, 0.14, 'triangle', 0.12);
  tone(659, 0.12, 0.14, 'triangle', 0.12);
  tone(784, 0.24, 0.14, 'triangle', 0.12);
  tone(1046, 0.36, 0.3, 'triangle', 0.12);
}

export function soundClick() {
  tone(700, 0, 0.06, 'square', 0.06);
}
