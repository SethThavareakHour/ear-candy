// A hushed house before the overture: the air of the hall, a few celesta notes that never line up the same way twice, and a cello breathing far below.
// Every note sits in its own silent loop of a different length, so the piece runs for ever without a timer.
export default function (ac, out, { bed = false } = {}) { // bed: only the air of the hall, to lie under a recording
  const t0 = ac.currentTime, { sin, exp, PI, random, min, max } = Math, master = ac.createGain(), nodes = [], all = [master];
  master.gain.setValueAtTime(0.0001, t0); master.gain.linearRampToValueAtTime(0.84, t0 + 1.8); master.connect(out);
  const add = (n) => (all.push(n), n), gain = (v, to) => { const g = add(ac.createGain()); g.gain.value = v; g.connect(to); return g; };
  const loop = (buf, to, when = 0, offset = 0) => { const s = add(ac.createBufferSource()); s.buffer = buf; s.loop = true; s.connect(to); s.start(t0 + when, offset); nodes.push(s); return s; };

  // the hall itself: a soft, dark three second reverberation
  const sr = ac.sampleRate, n = Math.floor(sr * 2.8), ir = ac.createBuffer(2, n, sr); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0; for (let i = 0; i < n; i++) { const t = i / sr, k = 0.62 * exp(-t * 1.1) + 0.06; lp += k * ((random() * 2 - 1) - lp); d[i] = lp * exp(-t * 1.9) * min(1, t * 90 + 0.05); } }
  const hall = add(ac.createConvolver()); hall.buffer = ir; hall.connect(gain(0.85, master));

  // air
  { const m = Math.floor(16000 * 7), b = ac.createBuffer(2, m, 16000); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let a = 0, z = 0; for (let i = 0; i < m; i++) { a += 0.05 * (random() * 2 - 1 - a); z += 0.4 * (a - z); d[i] = z; } for (let i = 0; i < 4000; i++) { const k = i / 4000; d[i] *= k; d[m - 1 - i] *= k; } }
    const hp = add(ac.createBiquadFilter()); hp.type = 'highpass'; hp.frequency.value = 90; hp.connect(gain(0.2, master)); loop(b, hp); loop(b, hp, 0, 3.4); } // two copies half a turn apart hide each other's seams

  // celesta: struck steel over a wooden box
  const pluck = (f, len, vel) => { const r = 24000, b = ac.createBuffer(1, Math.floor(r * len), r), d = b.getChannelData(0), parts = [[1, 1, 1.35], [2.004, 0.16, 2.6], [3.01, 0.22, 3.6], [6.18, 0.05, 8]];
    const m = min(d.length, r * 4.5); for (const [h, a, k] of parts) if (f * h < r * 0.45) { const w = (2 * PI * f * h) / r, q = exp((-k * (0.8 + f / 1800)) / r), c2 = 2 * Math.cos(w) * q, q2 = q * q; let y1 = 0, y0 = vel * a * sin(w) * q; for (let i = 1; i < m; i++) { d[i] += y0 * min(1, i / 48); const y = c2 * y0 - q2 * y1; y1 = y0; y0 = y; } } // a ringing resonator, no sines to compute
    for (let i = 0; i < 260; i++) d[i] += (random() * 2 - 1) * 0.02 * (1 - i / 260); return b; };
  if (!bed) [[587.33, 13.1, 0.9, 2.0, -0.35, 1], [739.99, 11.3, 0.72, 5.4, 0.3, 0.8], [880, 15.7, 0.7, 8.6, -0.1, 0.85], [1318.51, 17.9, 0.36, 4.1, 0.55, 0.7], [440, 19.3, 0.85, 10.9, 0.12, 0.9], [987.77, 14.3, 0.55, 12.6, -0.55, 0.75], [1479.98, 23.9, 0.28, 7.3, 0.4, 0.6]].forEach(([f, len, vel, at, pan, wet]) => {
    const p = add(ac.createStereoPanner()); p.pan.value = pan; p.connect(gain(0.17, master)); p.connect(gain(0.36 * wet, hall)); loop(pluck(f, len, vel), p, at); });

  // cello: slow bows on low strings, an octave of warmth and no hurry
  const T = 2048, table = (tilt) => Float32Array.from({ length: T + 1 }, (_, i) => { let v = 0; for (let h = 1; h < 9; h++) v += (sin((2 * PI * h * i) / T + h * 0.7) / h ** tilt) * (h === 1 ? 0.8 : h === 2 ? 1.15 : 1); return v; }), dark = table(1.54), bright = table(1.4);
  const bow = (f, len, on) => { const r = 11025, b = ac.createBuffer(1, Math.floor(r * len), r), d = b.getChannelData(0), m = Math.floor(r * on); let ph = 0;
    for (let i = 0; i < m; i++) { const t = i / r, x = t / on, env = sin(PI * x) ** 1.6, vib = 1 + 0.0032 * sin(2 * PI * 5.1 * t) * min(1, max(0, (t - 1.4) / 1.5)); ph = (ph + (T * f * vib) / r) % T; const j = ph | 0, k = ph - j, D = dark[j] + (dark[j + 1] - dark[j]) * k, B = bright[j] + (bright[j + 1] - bright[j]) * k; d[i] = (D + (B - D) * env) * env; } return b; };
  if (!bed) [[73.42, 21.7, 9.5, 0.6, -0.2, 0.5], [110, 26.3, 8.5, 9.2, 0.22, 0.34], [98, 33.1, 9, 17.4, 0, 0.36], [146.83, 29.9, 7.5, 13.8, 0.3, 0.2]].forEach(([f, len, on, at, pan, v]) => {
    const p = add(ac.createStereoPanner()); p.pan.value = pan; p.connect(gain(0.2 * v, master)); p.connect(gain(0.2 * v, hall)); loop(bow(f, len, on), p, at); });

  let done = false;
  return { stop() { if (done) return; done = true; const t = ac.currentTime; master.gain.cancelScheduledValues(t); master.gain.setValueAtTime(master.gain.value, t); master.gain.linearRampToValueAtTime(0, t + 1); nodes.forEach((s) => s.stop(t + 1.05)); nodes[0].onended = () => all.forEach((x) => x.disconnect()); } };
}

const step = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); }, slide = (a, b, k) => a * (b / a) ** k;
/** Behind the curtain it is muffled; it blooms as the curtain parts, and is shut away again when it falls. */
export const follow = (p) => { const on = step(0.05, 0.15, p) * (1 - step(0.885, 0.955, p)); return { cut: slide(620, 19000, on), gain: 0.8 + 0.2 * on }; };
export const answer = { kind: 'celesta', from: 76, to: 88, late: 0, loud: 0.26, plain: [587.33, 880, 698.46] };
