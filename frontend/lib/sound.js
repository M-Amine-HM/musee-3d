// Sound made in code with the Web Audio API (no audio file to download).
// - ambient: a soft, slow pad (two detuned notes through a breathing low-pass filter)
// - chime: three short bell notes when an invention is discovered
// Browsers only allow audio after a user gesture: everything starts from a click/key press.
let ctx = null;
let master = null;
let ambient = null; // { nodes, gain }

function audio() {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.9;
    master.connect(ctx.destination);
  }
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
  return ctx;
}

export function startAmbient() {
  const ac = audio();
  if (!ac || ambient) return;
  const gain = ac.createGain();
  gain.gain.setValueAtTime(0, ac.currentTime);
  gain.gain.linearRampToValueAtTime(0.05, ac.currentTime + 2.5); // slow fade in
  const filter = ac.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 600;
  filter.Q.value = 0.7;
  // the filter "breathes" every ~12 s
  const lfo = ac.createOscillator();
  const lfoGain = ac.createGain();
  lfo.frequency.value = 0.08;
  lfoGain.gain.value = 250;
  lfo.connect(lfoGain).connect(filter.frequency);
  const oscs = [110, 110.6, 164.8, 220.4].map((f, i) => {
    const o = ac.createOscillator();
    o.type = i % 2 ? "triangle" : "sine";
    o.frequency.value = f;
    o.connect(filter);
    o.start();
    return o;
  });
  lfo.start();
  filter.connect(gain).connect(master);
  ambient = { nodes: [...oscs, lfo], gain };
}

export function stopAmbient() {
  if (!ctx || !ambient) return;
  const { nodes, gain } = ambient;
  ambient = null;
  const t = ctx.currentTime;
  gain.gain.cancelScheduledValues(t);
  gain.gain.setValueAtTime(gain.gain.value, t);
  gain.gain.linearRampToValueAtTime(0, t + 0.6);
  nodes.forEach((n) => n.stop(t + 0.7));
}

/** Short rising chime (discovery reward). */
export function chime(big = false) {
  const ac = audio();
  if (!ac) return;
  const notes = big ? [523.25, 659.25, 783.99, 1046.5] : [659.25, 783.99, 1046.5];
  notes.forEach((f, i) => {
    const t = ac.currentTime + i * 0.09;
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = "sine";
    o.frequency.value = f;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.08, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
    o.connect(g).connect(master);
    o.start(t);
    o.stop(t + 1);
  });
}
