// Tiny WebAudio synth: splashes, plucks, coins and a soft dawn chime.
// No audio files — every sound is a few oscillators, so the game stays
// self-contained and silent until the first interaction.
let ctx = null;
let muted = false;

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }

function tone(freq, dur, type, gain, slideTo) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const t = ac.currentTime;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noiseBurst(dur, gain, freq) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const t = ac.currentTime;
  const len = Math.floor(ac.sampleRate * dur);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = freq;
  const g = ac.createGain();
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(filter).connect(g).connect(ac.destination);
  src.start(t);
}

export function sfx(name) {
  if (name === 'plant') { tone(180, 0.09, 'sine', 0.12, 90); noiseBurst(0.06, 0.05, 600); }
  else if (name === 'water') { noiseBurst(0.35, 0.14, 1800); tone(520, 0.2, 'sine', 0.03, 300); }
  else if (name === 'harvest') { tone(660, 0.08, 'triangle', 0.1); tone(880, 0.12, 'triangle', 0.08); }
  else if (name === 'compost') { noiseBurst(0.12, 0.08, 400); tone(140, 0.1, 'sine', 0.08, 80); }
  else if (name === 'buy') { tone(990, 0.06, 'square', 0.04); }
  else if (name === 'sell') { tone(880, 0.07, 'triangle', 0.09); tone(1175, 0.07, 'triangle', 0.09); tone(1568, 0.12, 'triangle', 0.07); }
  else if (name === 'deny') { tone(160, 0.12, 'sawtooth', 0.05, 120); }
  else if (name === 'dawn') { tone(523, 0.16, 'sine', 0.07); tone(659, 0.16, 'sine', 0.06); tone(784, 0.24, 'sine', 0.06); }
}
