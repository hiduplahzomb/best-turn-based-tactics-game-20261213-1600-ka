// Procedural WebAudio sound: no audio files. Starts on the first user

let ctx = null;
let master = null;

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.32;
  master.connect(ctx.destination);
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.5, slideTo = null, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noiseBurst(dur, filterFreq, gain = 0.4, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = filterFreq;
  const g = ctx.createGain();
  g.gain.value = gain;
  src.connect(filter).connect(g).connect(master);
  src.start(t0);
}

export const sfx = {
  click() { tone(660, 0.07, 'triangle', 0.35, 520); },
  select() { tone(880, 0.09, 'sine', 0.3); tone(1320, 0.08, 'sine', 0.18, null, 0.05); },
  step() { noiseBurst(0.09, 420, 0.22); },
  splash() { noiseBurst(0.22, 900, 0.3); tone(300, 0.18, 'sine', 0.15, 160); },
  swing() { noiseBurst(0.14, 1800, 0.3); },
  shoot() { noiseBurst(0.12, 2600, 0.4); tone(1400, 0.1, 'square', 0.12, 300); },
  hit() { tone(180, 0.16, 'square', 0.35, 90); noiseBurst(0.1, 700, 0.3); },
  crit() { tone(240, 0.22, 'sawtooth', 0.35, 80); noiseBurst(0.18, 1200, 0.4); },
  miss() { noiseBurst(0.12, 2200, 0.18); },
  heal() { tone(523, 0.22, 'sine', 0.28); tone(659, 0.24, 'sine', 0.24, null, 0.1); tone(784, 0.3, 'sine', 0.2, null, 0.2); },
  shield() { tone(392, 0.2, 'triangle', 0.3); tone(587, 0.26, 'triangle', 0.22, null, 0.08); },
  burn() { noiseBurst(0.3, 600, 0.32); tone(220, 0.25, 'sawtooth', 0.12, 140); },
  stun() { tone(1100, 0.14, 'square', 0.16, 700); tone(1100, 0.14, 'square', 0.14, 700, 0.16); },
  bell() { tone(196, 1.1, 'sine', 0.5); tone(294, 0.9, 'sine', 0.28); tone(392, 0.7, 'sine', 0.18); },
  death() { tone(320, 0.5, 'triangle', 0.35, 70); noiseBurst(0.3, 500, 0.3); },
  panic() { tone(740, 0.12, 'square', 0.18, 980); tone(740, 0.12, 'square', 0.18, 980, 0.14); },
  victory() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.34, 'triangle', 0.32, null, i * 0.14)); },
  defeat() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.4, 'triangle', 0.3, null, i * 0.18)); },
  turn() { tone(440, 0.12, 'triangle', 0.25); tone(587, 0.14, 'triangle', 0.22, null, 0.09); },
};
