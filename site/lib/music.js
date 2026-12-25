// The recording that belongs to a showcase. Fetched only when somebody has turned the sound on, and kept packed so that coming back is instant.
const MUSIC = 'mp3'; // tools/pack.mjs turns this into 'js': the same recording as text, for viewers that cannot be served sound files
const packed = new Map();
const fetched = (slug) => { if (!packed.has(slug)) { const url = new URL(`../music/${slug}.${MUSIC}`, import.meta.url).href, get = async () => { if (MUSIC === 'mp3') { const r = await fetch(url); if (!r.ok) throw new Error(r.status + ' ' + url); return r.arrayBuffer(); } const t = atob((await import(url)).default), b = new Uint8Array(t.length); for (let i = 0; i < b.length; i++) b[i] = t.charCodeAt(i); return b.buffer; };
  packed.set(slug, get().catch((e) => { packed.delete(slug); throw e; })); } return packed.get(slug); };
/** Unpacked for playing: about 30 MB, so let go of it when the showcase closes. */
export const load = async (ac, slug) => ac.decodeAudioData((await fetched(slug)).slice(0));
/** Fades in, goes round for ever, and fades out on stop(). */
export function play(ac, out, buffer) {
  const s = ac.createBufferSource(), g = ac.createGain(), t = ac.currentTime; let done = false; s.buffer = buffer; s.loop = true; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 0.4); s.connect(g).connect(out); s.start(t + 0.05); s.onended = () => g.disconnect();
  return { stop() { if (done) return; done = true; const t = ac.currentTime; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + 1); s.stop(t + 1.05); } };
}
