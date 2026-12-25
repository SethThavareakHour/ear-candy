// Small struck sounds: the music box in the jewel case, and the note that answers a tap inside a world.
const RATE = 24000, made = new WeakMap(), TAU = Math.PI * 2;
// what rings: partials as [ratio, loudness, seconds it lasts]; bend: a drop of water slides up into its note
const KINDS = {
  tine: { parts: [[1, 1, 1.1], [2.0, 0.10, 0.6], [5.42, 0.16, 0.16], [8.9, 0.05, 0.06]], tick: 0.05 },
  drop: { parts: [[1, 1, 0.75], [1.004, 0.5, 1.1], [2.74, 0.12, 0.3]], bend: 0.09 },
  wood: { parts: [[1, 1, 0.42], [3.98, 0.22, 0.09], [9.4, 0.07, 0.03]], tick: 0.16 },
  celesta: { parts: [[1, 1, 0.8], [2.004, 0.16, 0.42], [3.01, 0.20, 0.30], [6.18, 0.05, 0.12]], tick: 0.03 },
};
/** One struck note at 440 Hz; every other pitch is this one played faster or slower. */
function sample(ac, kind) {
  const all = made.get(ac) || made.set(ac, {}).get(ac); if (all[kind]) return all[kind];
  const { parts, tick = 0, bend = 0 } = KINDS[kind], n = RATE * 4, b = ac.createBuffer(1, n, RATE), d = b.getChannelData(0); let seed = 9;
  for (const [ratio, a, last] of parts) { let ph = 0; for (let i = 0; i < n; i++) { const t = i / RATE; ph += (TAU * 440 * ratio * (1 - bend * Math.exp(-t * 30))) / RATE; d[i] += Math.sin(ph) * a * Math.exp(-t / last) * Math.min(1, t / 0.002); } }
  for (let i = 0; i < 300; i++) { seed = (seed * 16807) % 2147483647; d[i] += (seed / 1073741823 - 1) * tick * (1 - i / 300) * Math.min(1, i / 40); }
  return (all[kind] = b);
}
export function strike(ac, out, kind, hz, when, loud = 1, pan = 0) {
  const s = ac.createBufferSource(), g = ac.createGain(), p = ac.createStereoPanner(); s.buffer = sample(ac, kind); s.playbackRate.value = hz / 440; g.gain.value = loud; p.pan.value = pan; s.connect(g).connect(p).connect(out); s.start(when); s.onended = () => p.disconnect(); return s;
}

const hz = (m) => 440 * 2 ** ((m - 69) / 12);
// [beat, note, loudness]. The opening bars of the three pieces, each written long ago enough to belong to everybody.
const under = (bars, len, low, chord) => bars.flatMap((c, i) => [[i * len, c[0], 0.45], ...c.slice(1).map((n, k) => [i * len + low + k * 0.03, n, chord])]);
const TUNES = {
  'beo-grace': { title: 'Satie, Gymnopédie No. 1', beat: 0.82, long: 24, notes: [...under([[55, 71, 74, 78], [50, 69, 73, 78], [55, 71, 74, 78], [50, 69, 73, 78], [55, 71, 74, 78], [50, 69, 73, 78]], 3, 1, 0.16), [4, 90, 0.7], [5, 93, 0.8], [6, 91, 0.85], [7, 90, 0.75], [8, 85, 0.65], [9, 83, 0.7], [10, 85, 0.7], [11, 86, 0.75], [12, 81, 0.8]] },
  'noble-prestige': { title: 'Grieg, Morning Mood', beat: 0.34, long: 30, notes: [...[[52, 64, 68, 71], [52, 64, 68, 71], [49, 64, 68, 73], [52, 64, 68, 71]].flatMap((c, i) => c.map((n, k) => [i * 6 + k * 0.12, n, k ? 0.16 : 0.4])), ...[83, 80, 78, 76, 78, 80, 83, 80, 78, 76, 78, 80, 83, 80, 83, 85, 80, 85, 83, 80, 78, 76].map((n, i) => [i, n, i % 6 ? 0.62 : 0.85])] },
  'devialet-gemini': { title: 'Bizet, Habanera', beat: 0.62, long: 14, loud: 0.6, notes: [...[0, 2, 4, 6, 8].flatMap((b) => [[b, 50, 0.42], [b + 0.75, 57, 0.26], [b + 1, 65, 0.32], [b + 1.5, 57, 0.26]]), [10, 50, 0.4], [4, 86, 0.8], [4.5, 85, 0.75], [5, 84, 0.8], [5.5, 84, 0.6], [5.75, 84, 0.6], [6, 83, 0.75], [6.5, 82, 0.72], [7, 81, 0.85]] },
};
/** Plays the three tunes in turn, with a breath between them. pick(slug) plays that pair's own. `say` is told what sounds. */
export function musicBox(ac, out, slugs, say) {
  const all = ac.createGain(), dull = ac.createBiquadFilter(); all.gain.value = 0.34; dull.type = 'lowpass'; dull.frequency.value = 9000; all.connect(dull).connect(out);
  const list = slugs.filter((s) => TUNES[s]); let at = 0, next = ac.currentTime + 0.4, now = null, done = false, shut = 0;
  const begin = (slug) => {
    const T = TUNES[slug], g = ac.createGain(), t0 = ac.currentTime + 0.06; g.connect(all); const s = T.notes.map(([b, n, v]) => strike(ac, g, 'tine', hz(n), t0 + b * T.beat, v * (T.loud || 1), (n - 74) / 60));
    now = { slug, g, s, end: t0 + T.long * T.beat }; next = now.end + 2.6; at = list.indexOf(slug) + 1; say?.(T.title);
  };
  const hush = (sec) => { if (!now) return; const { g, s } = now, t = ac.currentTime; g.gain.setValueAtTime(1, t); g.gain.linearRampToValueAtTime(0, t + sec); for (const x of s) x.stop(t + sec); setTimeout(() => g.disconnect(), sec * 1000 + 200); now = null; };
  return {
    /** Called every frame. closed: 0..1, how far the lid has come down; under it the box runs out. */
    tick(closed = 0) { if (done) return; if (Math.abs(closed - shut) > 0.004) { shut = closed; const t = ac.currentTime; dull.frequency.setTargetAtTime(9000 * (0.045 ** closed), t, 0.06); all.gain.setTargetAtTime(0.34 * (1 - 0.75 * closed), t, 0.06); } if (now && ac.currentTime > now.end + 1.5) { now.g.disconnect(); now = null; } if (ac.currentTime > next && closed < 0.5) begin(list[at % list.length]); },
    pick(slug) { if (done || !TUNES[slug] || (now?.slug === slug && ac.currentTime < now.end)) return; hush(0.35); begin(slug); },
    stop() { if (done) return; done = true; hush(0.8); setTimeout(() => dull.disconnect(), 1200); },
  };
}
