// Tiny WebAudio synth. The context is created on the first user gesture; M toggles mute.
let ac = null;
let master = null;
let muted = false;

export function initAudio() {
  if (ac) return;
  const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!AC) return;
  ac = new AC();
  master = ac.createGain();
  master.gain.value = muted ? 0 : 0.35;
  master.connect(ac.destination);
}
export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.35;
  return muted;
}
export const isMuted = () => muted;

function tone(freq, dur, { type = 'sine', vol = 0.5, at = 0, slide = 0, attack = 0.005 } = {}) {
  if (!ac || muted) return;
  const t0 = ac.currentTime + at;
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(master);
  o.start(t0);
  o.stop(t0 + dur + 0.05);
}
function noise(dur, { vol = 0.3, at = 0, freq = 1200, q = 1 } = {}) {
  if (!ac || muted) return;
  const t0 = ac.currentTime + at;
  const len = Math.floor(ac.sampleRate * dur);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const f = ac.createBiquadFilter();
  f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
  const g = ac.createGain();
  g.gain.value = vol;
  src.connect(f).connect(g).connect(master);
  src.start(t0);
}

const SFX = {
  card: () => { noise(0.12, { vol: 0.25, freq: 2400, q: 0.8 }); tone(660, 0.08, { type: 'triangle', vol: 0.15 }); },
  hit: (n = 6) => { tone(140, 0.18, { type: 'square', vol: 0.18, slide: -90 }); noise(0.15, { vol: 0.3 + Math.min(0.3, n / 60), freq: 500 }); },
  block: () => { tone(880, 0.25, { type: 'triangle', vol: 0.15 }); tone(1320, 0.2, { type: 'sine', vol: 0.08, at: 0.02 }); },
  draw: () => tone(1200 + Math.random() * 300, 0.05, { type: 'sine', vol: 0.05 }),
  bell: () => { for (const [f, v] of [[523, 0.3], [1046, 0.15], [1568, 0.08]]) tone(f, 1.6, { vol: v }); tone(392, 1.8, { vol: 0.2, at: 0.35 }); },
  victory: () => [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.4, { type: 'triangle', vol: 0.22, at: i * 0.11 })),
  lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.5, { type: 'sawtooth', vol: 0.1, at: i * 0.18 })),
  click: () => tone(520, 0.05, { type: 'square', vol: 0.06 }),
  coin: () => { tone(988, 0.08, { type: 'square', vol: 0.08 }); tone(1318, 0.25, { type: 'square', vol: 0.08, at: 0.07 }); },
  curse: () => tone(220, 0.6, { type: 'sawtooth', vol: 0.12, slide: -120 }),
  die: () => noise(0.5, { vol: 0.3, freq: 300, q: 0.5 }),
  phase: () => { tone(110, 1.2, { type: 'sawtooth', vol: 0.2, slide: -50 }); SFX.bell(); },
  turn: () => tone(330, 0.12, { type: 'triangle', vol: 0.1, slide: 110 }),
  whistle: () => { tone(740, 0.5, { type: 'sine', vol: 0.12, attack: 0.05 }); tone(932, 0.5, { type: 'sine', vol: 0.1, attack: 0.05 }); },
};

export function sfx(name, arg) {
  try { SFX[name]?.(arg); } catch { /* audio is best-effort */ }
}
