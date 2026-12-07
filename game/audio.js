// All sounds are WebAudio, no audio files: a kick thump, the whistle and a
// crowd cheer made of filtered noise.
let ctx = null;
let muted = false;

function ac() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function kickSound(power = 1) {
  if (muted) return;
  try {
    const c = ac();
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(160 + 60 * power, c.currentTime);
    o.frequency.exponentialRampToValueAtTime(55, c.currentTime + 0.12);
    g.gain.setValueAtTime(0.35, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.14);
    o.connect(g).connect(c.destination);
    o.start();
    o.stop(c.currentTime + 0.15);
  } catch (e) { /* audio unavailable: the game plays on silently */ }
}

export function whistleSound(blasts = 1) {
  if (muted) return;
  try {
    const c = ac();
    for (let b = 0; b < blasts; b++) {
      const t0 = c.currentTime + b * 0.35;
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = 'square';
      o.frequency.setValueAtTime(2350, t0);
      o.frequency.setValueAtTime(2650, t0 + 0.08);
      o.frequency.setValueAtTime(2350, t0 + 0.16);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.12, t0 + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.28);
      o.connect(g).connect(c.destination);
      o.start(t0);
      o.stop(t0 + 0.3);
    }
  } catch (e) { /* audio unavailable */ }
}

export function cheerSound() {
  if (muted) return;
  try {
    const c = ac();
    const dur = 1.6;
    const buf = c.createBuffer(1, c.sampleRate * dur, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    const src = c.createBufferSource();
    src.buffer = buf;
    const f = c.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 900;
    f.Q.value = 0.6;
    const g = c.createGain();
    g.gain.setValueAtTime(0.25, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    src.connect(f).connect(g).connect(c.destination);
    src.start();
  } catch (e) { /* audio unavailable */ }
}
