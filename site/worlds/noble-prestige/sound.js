// Night air, a few wooden bars, now and then a knock. Everything is written into looping buffers of
// unequal length, so it never quite repeats and needs no clock.
const RATE = 24000, seeded = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

export default function (ac, out, { bed = false } = {}) { // bed: only the night air and the needle in the groove, to lie under a recording
  const rnd = seeded(5), t0 = ac.currentTime, nodes = [], keep = (n) => (nodes.push(n), n), gain = (v, to) => { const g = keep(ac.createGain()); g.gain.value = v; g.connect(to); return g; };
  const master = keep(ac.createGain()); master.gain.setValueAtTime(0.0001, t0); master.gain.exponentialRampToValueAtTime(1, t0 + 1.8); master.connect(out);
  const buffer = (sec, rate = RATE) => ac.createBuffer(1, Math.round(sec * rate), rate);
  const loop = (buf, to, offset = 0) => { const s = keep(ac.createBufferSource()); s.buffer = buf; s.loop = true; s.connect(to); s.start(t0, offset); return s; };
  const pan = (p, to) => { const n = keep(ac.createStereoPanner()); n.pan.value = p; n.connect(to); return n; };

  // the clearing: a dark, soft tail
  const room = keep(ac.createConvolver()), ir = ac.createBuffer(2, Math.round(2.6 * ac.sampleRate), ac.sampleRate);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0; for (let i = 0; i < d.length; i++) { const t = i / ac.sampleRate, k = 0.30 * Math.exp(-t * 1.6) + 0.03; lp += (rnd() * 2 - 1 - lp) * k; d[i] = lp * Math.exp(-t * 2.5) * Math.min(1, t / 0.012); } }
  room.buffer = ir; room.connect(gain(0.9, master)); const dry = gain(0.75, master), send = gain(0.55, room), wood = gain(1, dry); wood.connect(send);

  // one struck bar: the first overtone of a tuned bar lies two octaves up, the next about three and a bit
  const bar = (d, at, f, v) => { const i0 = Math.round(at * RATE), n = Math.min(Math.round(2.4 * RATE), d.length), w = 2 * Math.PI * f / RATE, tau = 1.15 * Math.sqrt(220 / f); let noise = 0; for (let i = 0; i < n; i++) { const t = i / RATE, a = Math.min(1, i / 60); noise += ((rnd() * 2 - 1) - noise) * 0.22;
      d[(i0 + i) % d.length] += v * a * (Math.sin(w * i) * Math.exp(-t / (0.62 * tau)) + 0.24 * Math.sin(w * 3.98 * i) * Math.exp(-t / 0.085) + 0.07 * Math.sin(w * 9.4 * i) * Math.exp(-t / 0.028) + 0.35 * noise * Math.exp(-t / 0.007)); } };
  const knock = (d, at, f, v) => { const i0 = Math.round(at * RATE), n = Math.round(0.32 * RATE); let lp = 0; for (let i = 0; i < n; i++) { const t = i / RATE; lp += ((rnd() * 2 - 1) - lp) * 0.3; d[(i0 + i) % d.length] += v * Math.min(1, i / 30) * (Math.sin(2 * Math.PI * f * t * (1 + 0.25 * Math.exp(-t * 60))) * Math.exp(-t / 0.055) + 0.4 * Math.sin(2 * Math.PI * f * 2.42 * t) * Math.exp(-t / 0.026) + 0.5 * lp * Math.exp(-t / 0.010)); } };

  // two slow phrases, 31 and 43 seconds long, on the notes of one open chord
  const low = [146.83, 220, 246.94, 293.66], high = [329.63, 369.99, 440, 493.88, 587.33];
  if (!bed) { const b = buffer(31), d = b.getChannelData(0); let t = 0.5, k = 0; while (t < 30) { bar(d, t, low[[0, 2, 1, 3, 1, 0, 3, 2][k % 8]], 0.24 + 0.07 * rnd()); if (k % 3 === 1) bar(d, t + 0.34, low[(k + 1) % 4] * 1.5, 0.10); t += 2.2 + rnd() * 1.6; k++; } loop(b, pan(-0.22, wood)); }
  if (!bed) { const b = buffer(43), d = b.getChannelData(0); let t = 1.7, k = 0; while (t < 42) { const n = (rnd() * high.length) | 0; bar(d, t, high[n], 0.11 + 0.05 * rnd()); if (rnd() < 0.4) bar(d, t + 0.26 + 0.1 * rnd(), high[Math.max(0, n - 1)], 0.075); t += 2.6 + rnd() * 3.4; k++; } loop(b, pan(0.3, wood)); }
  if (!bed) { const b = buffer(23), d = b.getChannelData(0); knock(d, 3.1, 118, 0.34); knock(d, 9.7, 104, 0.30); knock(d, 9.98, 104, 0.16); knock(d, 16.4, 131, 0.28); knock(d, 20.6, 96, 0.26); loop(b, pan(0.05, wood)); }

  // night air: brown-pink noise that swells, and the faint warmth of a needle in a groove
  { const b = buffer(11), d = b.getChannelData(0); let a = 0, c = 0; for (let i = 0; i < d.length; i++) { const w = rnd() * 2 - 1; a += (w - a) * 0.012; c += (w - c) * 0.09; d[i] = a * 2.4 + c * 0.22; } for (let i = 0; i < 6000; i++) { const k = i / 6000; d[i] = d[i] * k + d[d.length - 6000 + i] * (1 - k); } const short = buffer(11 - 6000 / RATE), e = short.getChannelData(0); e.set(d.subarray(0, e.length));
    const air = gain(0.085, master), f = keep(ac.createBiquadFilter()); f.type = 'lowpass'; f.frequency.value = 620; f.Q.value = 0.4; f.connect(air); loop(short, f); const lfo = keep(ac.createOscillator()), amt = keep(ac.createGain()); lfo.frequency.value = 0.07; amt.gain.value = 0.035; lfo.connect(amt).connect(air.gain); lfo.start(t0); }
  { const b = buffer(13), d = b.getChannelData(0); for (let k = 0; k < 85; k++) { const i0 = (rnd() * d.length) | 0, v = 0.05 + 0.32 * rnd() ** 5, w = 0.25 + rnd() * 0.5; for (let i = 0; i < 90; i++) d[(i0 + i) % d.length] += v * Math.sin(i * w) * Math.exp(-i / (6 + 14 * rnd())); } const f = keep(ac.createBiquadFilter()); f.type = 'bandpass'; f.frequency.value = 1500; f.Q.value = 0.5; f.connect(gain(0.20, master)); loop(b, f); }

  let done = false;
  return { stop() { if (done) return; done = true; const t = ac.currentTime; master.gain.cancelScheduledValues(t); master.gain.setValueAtTime(Math.max(master.gain.value, 0.0001), t); master.gain.exponentialRampToValueAtTime(0.0001, t + 1); for (const n of nodes) if (n.stop) n.stop(t + 1.05); const last = nodes.find((n) => n.stop); if (last) last.onended = () => { for (const n of nodes) n.disconnect(); }; } };
}

const step = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); }, slide = (a, b, k) => a * (b / a) ** k;
/** Far off between the trees, until the earbud touches the wood like a needle. */
export const follow = (p) => { const on = step(0.408, 0.432, p); return { cut: slide(1700, 19000, on), low: slide(230, 10, on), gain: 0.72 + 0.28 * on }; };
export const answer = { kind: 'wood', from: 64, to: 76, late: 0, loud: 0.42, plain: [329.63, 493.88, 440] };
