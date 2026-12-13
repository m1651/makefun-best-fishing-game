// Tiny WebAudio synth: every sound is an oscillator blip, no audio files.
let ctx = null;
let muted = false;

export function ensureAudio() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}
export function toggleMute() { muted = !muted; return muted; }
export function isMuted() { return muted; }

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (muted || !ensureAudio()) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}

export const sfx = {
  cast()   { tone(520, 0.28, 'sine', 0.07, 180); },
  splash() { tone(300, 0.22, 'triangle', 0.12, 90); tone(720, 0.12, 'sine', 0.05, 420, 0.03); },
  plip()   { tone(880, 0.09, 'sine', 0.08, 620); },
  bite()   { tone(1180, 0.1, 'square', 0.06); tone(1180, 0.12, 'square', 0.06, null, 0.13); },
  hook()   { tone(392, 0.12, 'triangle', 0.12); tone(587, 0.16, 'triangle', 0.12, null, 0.09); },
  reel()   { tone(1400 + Math.random() * 300, 0.03, 'square', 0.018); },
  snap()   { tone(1600, 0.2, 'sawtooth', 0.1, 200); },
  escape() { tone(500, 0.35, 'sine', 0.09, 170); },
  coin()   { tone(1320, 0.09, 'square', 0.05); tone(1760, 0.16, 'square', 0.05, null, 0.08); },
  catchJingle(rare) {
    const notes = rare ? [523, 659, 784, 1047, 1319] : [523, 659, 784, 1047];
    notes.forEach((n, i) => tone(n, 0.22, 'triangle', 0.11, null, i * 0.1));
  },
};
