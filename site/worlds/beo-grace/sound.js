// Metal bowls struck very far away, single drops, and long pure tones. Three loops of unequal length drift against each other, so nothing needs a timer.
export default function (ac, out, { bed = false } = {}) { // bed: only the drops, to lie under a recording
  const sr = Math.max(16000, ac.sampleRate / 2), now = ac.currentTime, nodes = [], live = [];
  const keep = (n) => (nodes.push(n), n), gain = (v, to) => { const g = keep(ac.createGain()); g.gain.value = v; if (to) g.connect(to); return g; };
  let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

  const master = gain(0, out); master.gain.setValueAtTime(0, now); master.gain.linearRampToValueAtTime(0.52, now + 2);
  // a wide, soft room: everything is heard mostly through it
  const room = keep(ac.createConvolver()), hi = ac.sampleRate, len = Math.floor(hi * 3.8), ir = ac.createBuffer(2, len, hi);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0, bright = 0.62, env = 1.1; const db = Math.exp(-0.9 / hi), de = Math.exp(-1.35 / hi), rise = 1 / (0.03 * hi); for (let i = 0; i < len; i++) { bright *= db; env *= de; lp += (rnd() * 2 - 1 - lp) * (bright * 0.68 + 0.03); d[i] = lp * env * Math.min(1, i * rise); } }
  room.buffer = ir; const wet = gain(1.0, master), dry = gain(0.32, master); room.connect(wet);

  // a decaying sine by recursion: two multiplications a sample
  const ring = (d, at, f, amp, decay, attack = 0) => { const n0 = Math.floor(at * sr), w = (2 * Math.PI * f) / sr, r = Math.exp(-1 / (decay * sr)), a = 2 * r * Math.cos(w), b = r * r; let y1 = 0, y2 = -Math.sin(w) * amp; const n = Math.min(d.length, Math.floor(decay * 5 * sr));
    const L = d.length, m = attack ? Math.exp(-1 / (attack * sr)) : 0; let e = 1, j = n0;
    for (let i = 0; i < n; i++) { const y = a * y1 - b * y2; y2 = y1; y1 = y; e = e < 1e-5 ? 0 : e * m; d[j] += y * (1 - e); if (++j === L) j = 0; } };
  const bowl = (d, at, f, v) => [[1, 1, 3.6], [1.0035, 0.7, 3.4], [2.74, 0.34, 1.9], [2.752, 0.22, 1.7], [5.21, 0.10, 0.8], [8.3, 0.035, 0.35]].forEach(([k, a, t]) => ring(d, at, f * k, v * a, t * Math.sqrt(220 / f), 0.006));
  const drop = (d, at, f, v) => { let ph = 0; const n = Math.floor(0.22 * sr), n0 = Math.floor(at * sr); for (let i = 0; i < n; i++) { const t = i / sr; ph += (2 * Math.PI * f * (1 + 0.55 * (1 - Math.exp(-t * 38)))) / sr; d[(n0 + i) % d.length] += Math.sin(ph) * v * Math.exp(-t * 26) * Math.min(1, t / 0.0015); } };
  const loop = (seconds, pan, write, level) => { const b = ac.createBuffer(1, Math.floor(seconds * sr), sr); write(b.getChannelData(0)); const s = keep(ac.createBufferSource()), p = keep(ac.createStereoPanner()), g = gain(level); s.buffer = b; s.loop = true; p.pan.value = pan; s.connect(g).connect(p); p.connect(room); p.connect(dry); s.start(now + 0.15); live.push(s); };

  if (!bed) loop(26.7, -0.35, (d) => { bowl(d, 0.6, 220, 0.5); bowl(d, 7.9, 329.63, 0.34); bowl(d, 13.4, 146.83, 0.5); bowl(d, 20.8, 293.66, 0.36); }, 0.30);
  if (!bed) loop(34.3, 0.4, (d) => { bowl(d, 4.2, 440, 0.26); bowl(d, 11.6, 246.94, 0.36); bowl(d, 17.7, 369.99, 0.26); bowl(d, 28.1, 220, 0.4); }, 0.30);
  loop(19.1, 0.1, (d) => { drop(d, 2.3, 980, 0.5); drop(d, 2.52, 1320, 0.2); drop(d, 6.1, 1174.7, 0.36); drop(d, 9.7, 880, 0.46); drop(d, 15.2, 1318.5, 0.34); drop(d, 15.38, 1760, 0.14); }, 0.16);

  // long tones that swell and fade like light on metal
  if (!bed) [[146.83, 0.040, 0.043, 0], [220, 0.030, 0.031, 1.7], [293.66, 0.020, 0.057, 3.1], [440.6, 0.009, 0.071, 4.4]].forEach(([f, a, rate, phase]) => { const o = keep(ac.createOscillator()), g = gain(a, wet), l = keep(ac.createOscillator()), lg = gain(a * 0.85, g.gain), lag = keep(ac.createDelay(40)); o.frequency.value = f; l.frequency.value = rate; lag.delayTime.value = phase; l.connect(lag).connect(lg); o.connect(g); o.start(now); l.start(now); live.push(o, l); });

  let done = false;
  return { stop() { if (done) return; done = true; const t = ac.currentTime; master.gain.cancelScheduledValues(t); master.gain.setValueAtTime(master.gain.value, t); master.gain.linearRampToValueAtTime(0, t + 1); for (const s of live) s.stop(t + 1.05); live[0].onended = () => { for (const n of nodes) n.disconnect(); }; } };
}

const step = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); }, slide = (a, b, k) => a * (b / a) ** k;
/** The music goes under with the earbud, and comes up as the silver gathers. */
export const follow = (p) => { const under = step(0.335, 0.385, p) * (1 - step(0.452, 0.50, p)); return { cut: slide(19000, 430, under), gain: 1 + 0.5 * under, sway: under }; };
export const answer = { kind: 'drop', from: 74, to: 86, late: 0.46, loud: 0.30, plain: [587.33, 880, 739.99] }; // the drop needs a moment to fall
