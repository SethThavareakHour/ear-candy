// The recording that belongs to a showcase. Fetched only when somebody has turned the sound on, and kept packed so that coming back is instant.
const MUSIC = 'mp3'; // tools/pack.mjs turns this into 'js': the same recording as text, for viewers that cannot be served sound files
const packed = new Map();
const fetched = (slug) => { if (!packed.has(slug)) { const url = new URL(`../music/${slug}.${MUSIC}`, import.meta.url).href, get = async () => { if (MUSIC === 'mp3') { const r = await fetch(url); if (!r.ok) throw new Error(r.status + ' ' + url); return r.arrayBuffer(); } const t = atob((await import(url)).default), b = new Uint8Array(t.length); for (let i = 0; i < b.length; i++) b[i] = t.charCodeAt(i); return b.buffer; };
  packed.set(slug, get().catch((e) => { packed.delete(slug); throw e; })); } return packed.get(slug); };
/** Unpacked for playing: about 30 MB, so let go of it when the showcase closes. */
export const load = async (ac, slug) => ac.decodeAudioData((await fetched(slug)).slice(0));
const OPEN = 19000;
/** Fades in, goes round for ever, and fades out on stop(). It is heard through whatever the scene puts in between: see tone(). */
export function play(ac, out, buffer, start = {}) {
  const s = ac.createBufferSource(), g = ac.createGain(), lid = ac.createBiquadFilter(), horn = ac.createBiquadFilter(), v = ac.createGain(), ear = ac.createAnalyser(), t = ac.currentTime; let done = false, was = {}, seen = null, turn = 0;
  s.buffer = buffer; s.loop = true; lid.type = 'lowpass'; lid.Q.value = 0.4; lid.frequency.value = start.cut ?? OPEN; horn.type = 'highpass'; horn.Q.value = 0.4; horn.frequency.value = start.low ?? 10; v.gain.value = start.gain ?? 1; ear.fftSize = 16384; ear.smoothingTimeConstant = 0;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 0.4); s.connect(lid).connect(horn).connect(v).connect(g).connect(out); s.connect(ear); s.start(t + 0.05); s.onended = () => { g.disconnect(); ear.disconnect(); };
  return {
    /** cut: nothing above this many Hz; low: nothing below; gain; sway: how much the pitch wanders, as under water. */
    tone({ cut = OPEN, low = 10, gain = 1, sway = 0 }) { if (done) return; const t = ac.currentTime, to = (k, param, x, by) => { if (was[k] === undefined || Math.abs(x - was[k]) > by * Math.max(Math.abs(was[k]), 1e-3)) { was[k] = x; param.setTargetAtTime(x, t, 0.07); } };
      to('cut', lid.frequency, cut, 0.015); to('low', horn.frequency, low, 0.015); to('gain', v.gain, gain, 0.01); const c = sway * 9 * Math.sin(t * 1.7); if (Math.abs(c - (was.sway || 0)) > 0.4 || (!sway && was.sway)) { was.sway = sway ? c : 0; s.detune.setTargetAtTime(was.sway, t, 0.08); } },
    /** The notes that sound at this moment, strongest first, so that an answer can be in tune with them. Each call moves on to the next. */
    note(from, to) { ear.getFloatFrequencyData((seen ||= new Float32Array(ear.frequencyBinCount))); const w = ac.sampleRate / ear.fftSize, best = new Map();
      for (let i = Math.ceil(240 / w); i < 1500 / w; i++) { const a = seen[i]; if (a < -85 || a < seen[i - 1] || a < seen[i + 1]) continue; const n = Math.round(69 + 12 * Math.log2((i * w) / 440)), k = ((n % 12) + 12) % 12; if (!best.has(k) || best.get(k) < a) best.set(k, a); }
      const top = Math.max(...best.values()), all = [...best].filter(([, a]) => a > top - 16).sort((a, b) => b[1] - a[1]).slice(0, 3); if (!all.length) return null; let n = all[turn++ % all.length][0]; while (n < from) n += 12; while (n > to) n -= 12; return 440 * 2 ** ((n - 69) / 12); },
    stop() { if (done) return; done = true; const t = ac.currentTime; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + 1); s.stop(t + 1.05); },
  };
}
