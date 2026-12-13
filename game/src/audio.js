// Synthesised WebAudio: sword, bow, ember, mend, UI — no audio files.
let ctx = null, muted = false;
export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }
function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type = 'sine', vol = 0.12, slide = 0, delay = 0) {
  if (muted) return;
  const c = ac(); if (!c) return;
  const t = c.currentTime + delay;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination);
  o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, vol = 0.1, freq = 900, delay = 0) {
  if (muted) return;
  const c = ac(); if (!c) return;
  const t = c.currentTime + delay;
  const len = Math.floor(c.sampleRate * dur);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource(); src.buffer = buf;
  const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq;
  const g = c.createGain(); g.gain.value = vol;
  src.connect(f).connect(g).connect(c.destination);
  src.start(t);
}
export const sfx = {
  select: () => tone(660, 0.07, 'triangle', 0.06),
  move: () => noise(0.12, 0.05, 500),
  sword: () => { noise(0.16, 0.14, 2400); tone(190, 0.14, 'square', 0.05, -90); },
  bow: () => { noise(0.1, 0.1, 1600); tone(880, 0.12, 'sine', 0.05, -420); },
  ember: () => { noise(0.4, 0.16, 420); tone(120, 0.4, 'sawtooth', 0.07, 160); },
  heal: () => { tone(523, 0.18, 'sine', 0.08); tone(784, 0.24, 'sine', 0.08, 0, 0.1); },
  miss: () => noise(0.14, 0.07, 3000),
  crit: () => { tone(1180, 0.16, 'square', 0.07, -500); noise(0.2, 0.16, 2000); },
  death: () => tone(220, 0.5, 'triangle', 0.1, -150),
  guard: () => tone(330, 0.2, 'square', 0.06),
  turn: () => tone(440, 0.09, 'triangle', 0.05),
  win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.32, 'triangle', 0.1, 0, i * 0.13)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.4, 'triangle', 0.1, 0, i * 0.16)),
};
