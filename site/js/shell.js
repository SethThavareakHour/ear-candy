import { Stage, safeRect, panelAlpha } from '../lib/stage.js';
import { clamp, damp, lerp, smooth, ease, loadShare } from '../lib/kit.js';
import { order, entrance } from './order.js';

const $ = (s, r = document) => r.querySelector(s), el = (t, a = {}, ...kids) => { const n = Object.assign(document.createElement(t), a); n.append(...kids.filter((k) => k != null)); return n; };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const infos = new Map((await Promise.all(order.map((s) => import(`../worlds/${s}/info.js`).then((m) => [s, m.default], () => null)))).filter(Boolean));
const slugs = order.filter((s) => infos.has(s));

// ───────── text: one section per world, three panels each
const holder = $('#worlds'), sections = new Map();
const link = (href) => el('link', { rel: 'stylesheet', href });
for (const slug of slugs) {
  const i = infos.get(slug), [a, b, c] = i.sides, side = (s) => (s === 'right' ? 'right' : 'left');
  document.head.append(link(import.meta.resolve(`../worlds/${slug}/world.css`)));
  const panels = [
    el('div', { className: `panel title ${side(a)}` }, el('p', { className: 'maker', textContent: i.maker }), el('h2', { textContent: i.name }), el('p', { textContent: i.intro }), i.hint ? el('p', { className: 'hint', textContent: i.hint }) : null),
    el('div', { className: `panel story ${side(b)}` }, el('h3', { textContent: i.story.title }), el('p', { textContent: i.story.text })),
    el('div', { className: `panel facts ${side(c)}` }, el('h3', { textContent: i.facts.title }), el('dl', {}, ...i.facts.rows.flatMap(([k, v]) => [el('dt', { textContent: k }), el('dd', { textContent: v })])),
      el('a', { href: i.link.href, textContent: i.link.label, target: '_blank', rel: 'noopener' })),
  ];
  const pin = el('div', { className: 'pin' }, ...panels), sec = el('section', { id: slug, className: 'world' }, pin);
  sec.dataset.world = slug; sec.setAttribute('aria-label', `${i.maker} ${i.name}`);
  sec.style.setProperty('--paper', i.paper); sec.style.setProperty('--ink', i.ink); sec.style.color = i.ink;
  holder.append(sec); sections.set(slug, { sec, pin, panels, i });
}
// ───────── the end: the three side by side over their case, then the small print
{
  const out = (href, textContent) => el('a', { href, textContent, target: '_blank', rel: 'noopener' }), src = slugs.flatMap((s) => (infos.get(s).sources || []).map((u) => [s, u]));
  $('#end').append(el('div', { className: 'pin' }, el('h2', { textContent: 'All three, side by side' }),
    ...slugs.map((s) => { const i = infos.get(s), c = i.compare, n = el('article', { className: 'pair' }, el('h3', {}, el('a', { href: `#${s}`, textContent: i.name })), el('p', { textContent: c.loveIt }), el('p', { className: 'brief', textContent: `${c.price}. ${/^\d/.test(c.weight) ? c.weight.replace(' ', '\u00a0') + '\u00a0each' : 'Weight not published'}. ${c.battery.replace(/ h/g, '\u00a0h')}.` }), el('dl', {}, ...[['Price', c.price], ['One bud', c.weight], ['Battery', c.battery.replace(/ h/g, '\u00a0h')]].flatMap(([k, v]) => [el('dt', { textContent: k }), el('dd', { textContent: v })]))); n.dataset.slug = s; return n; }),
    el('div', { className: 'bye' }, el('p', { textContent: 'Meli is honey. Melos is song. Thank you for listening.' }), el('a', { href: '#box', textContent: 'Open the case again' }))));
  $('#foot').append(el('p', { className: 'note', textContent: 'An independent study, not connected with any of the makers. The 3D models were made from public photographs and leave out the logos. Prices and figures were checked in December 2026 and can change.' }),
    el('details', {}, el('summary', { textContent: 'The music' }), el('ul', { className: 'music' }, ...slugs.map((s) => { const m = infos.get(s).music; return el('li', {}, out(m.href, m.title), `, ${m.by} (`, m.terms ? out(m.terms, m.licence) : m.licence, ')'); }))),
    el('details', {}, el('summary', { textContent: 'Where the facts come from' }), el('ul', {}, ...src.map(([s, u]) => el('li', {}, el('span', { textContent: infos.get(s).name + ' ' }), out(u, new URL(u).hostname.replace('www.', '')))))));
}
const fonts = new Set();
const useFonts = (slug) => { const f = infos.get(slug)?.fonts; if (f && !fonts.has(f)) { fonts.add(f); document.head.append(link(`https://fonts.googleapis.com/css2?${f}&display=swap`)); } };

// ───────── stage
const canvas = $('#stage'); let stage = null;
try { stage = new Stage(canvas, { calm }); } catch (e) { document.documentElement.classList.add('flat'); console.error(e); for (const s of slugs) $('#tray').append(el('li', {}, el('a', { href: `#${s}` }, el('span', { textContent: infos.get(s).name }), el('small', { textContent: infos.get(s).maker })))); }
const input = { pointer: { x: 0, y: 0 }, yaw: 0, pitch: 0, vy: 0, tap: false, down: null, audio: null }, met = new Set(), shown = { turn: -1, at: 0 }; // met: worlds whose earbud has been touched; shown: the slow turn that says it can be
const point = (e) => { input.pointer.x = (e.clientX / innerWidth) * 2 - 1; input.pointer.y = 1 - (e.clientY / innerHeight) * 2; };
export const shell = { stage, seen: new Set(), slugs, infos, sections, input, home: null, veil: null, look: { paper: '#f5f0e8', ink: '#2c3a36' } };
shell.setLook = (l) => { Object.assign(shell.look, l); for (const k of ['paper', 'ink']) { document.documentElement.style.setProperty('--home-' + k, shell.look[k]); if (!cur) document.body.style.setProperty('--' + k, shell.look[k]); } };
// say what is going on: null = all is well, otherwise a reason
shell.waiting = (why) => { window.__opened = true; window.__status(why && { models: 'The earbuds could not be downloaded. Check your connection, then reload the page.', world: 'This world could not be downloaded. Check your connection, then reload the page.', lost: 'The 3D picture stopped, which can happen when a phone runs low on memory. Reload the page to bring it back.', no3d: 'This browser cannot show 3D, so here are the words on their own. To see the earbuds, open this page in Chrome or Safari, and check that hardware acceleration is on.', broken: 'The 3D part of this page did not start. Reload it, or try another browser.' }[why]); shell.stuck = !!why; };
if (!stage) { $('#box').append($('#wait')); shell.waiting('no3d'); } canvas.addEventListener('webglcontextlost', () => shell.waiting('lost')); canvas.addEventListener('webglcontextrestored', () => { // the light, the fur and the plaster were painted on the chip and are gone: start afresh, at the same place, but never over and over
  const k = 'meli-again', now = Date.now(); let last = 0; try { last = +sessionStorage.getItem(k) || 0; sessionStorage.setItem(k, now); } catch { last = now; } if (now - last > 20000) location.reload(); else shell.waiting(null); });

for (const { pin } of sections.values()) {
  pin.addEventListener('pointerdown', (e) => { if (e.target.closest('a,button')) return; point(e); if (shown.turn >= 0) { input.yaw += shown.at; shown.turn = -1; shown.at = 0; } input.down = { x: e.clientX, y: e.clientY, yaw: input.yaw, pitch: input.pitch, moved: 0 }; pin.setPointerCapture(e.pointerId); });
  pin.addEventListener('pointermove', (e) => {
    point(e);
    const d = input.down; if (!d) return; const dx = e.clientX - d.x, dy = e.clientY - d.y; d.moved = Math.max(d.moved, Math.hypot(dx, dy));
    if (d.moved > 40) met.add(pin.parentNode.id); const yaw = d.yaw + (dx / innerWidth) * 6.5; input.vy = lerp(input.vy, yaw - input.yaw, 0.5); input.yaw = yaw; input.pitch = clamp(d.pitch + (dy / innerHeight) * 2.4, -0.9, 0.9);
  });
  const up = () => { if (input.down && input.down.moved < 6) { input.tap = true; met.add(pin.parentNode.id); } input.down = null; };
  pin.addEventListener('pointerup', up); pin.addEventListener('pointercancel', () => (input.down = null));
}

/** Which section owns the viewport, and how far through it we are. */
function where() {
  const vh = innerHeight; if ($('#box').getBoundingClientRect().bottom > vh * 0.5) return { slug: null, home: true };
  for (const [slug, s] of sections) {
    const r = s.sec.getBoundingClientRect(), span = r.height - vh;
    if (r.top <= vh * 0.5 && r.bottom > vh * 0.5) return { slug, p: clamp(-r.top / span, 0, 1), over: r.top > 0 ? r.top / vh : r.bottom < vh ? (vh - r.bottom) / vh : 0 };
  }
  const r = $('#end').getBoundingClientRect(); return { slug: null, end: { q: clamp(-r.top / (r.height - vh), 0, 1), over: Math.max(0, r.top / vh), past: Math.max(0, vh - r.bottom) } };
}
/** One slow turn as each pair is introduced, until somebody has turned one: this can be touched. */
function invite(slug, p, dt) {
  const hero = p > 0.12 && p < 0.32; if (shown.slug !== slug) Object.assign(shown, { slug, turn: -1, at: 0, still: 0, done: false });
  shown.still = hero && open > 0.95 ? shown.still + dt : 0; if (!calm && !shown.done && !met.has(slug) && shown.turn < 0 && shown.still > 2.2 && p < 0.29) shown.turn = 0;
  if (shown.turn >= 0) { shown.done = true; if (hero) { shown.turn += dt / 6.5; shown.at = Math.PI * 2 * ease.sine(shown.turn); if (shown.turn >= 1) { shown.turn = -1; shown.at = 0; } } else { shown.at = damp(shown.at, 0, 4, dt); if (shown.at < 0.01) { shown.turn = -1; shown.at = 0; } } }
  sections.get(slug).sec.classList.toggle('touched', met.has(slug) || shown.still < 1.2);
}
// how a world opens and closes: see js/entrances/. Whoever asks for less motion gets the plain one.
const way = calm ? 'v1' : (new URLSearchParams(location.search).get('entrance') || entrance).replace(/[^a-z0-9-]/g, ''), gate = stage && (await import(`./entrances/${way}.js`)).default({ canvas, stage });
let cur = null, open = 0, born = 0, held = 0;
function paint(slug, p, over, dt, extra = {}) {
  const s = sections.get(slug), i = s.i, portrait = innerHeight > innerWidth, al = panelAlpha(p);
  document.body.style.setProperty('--paper', i.paper); document.body.style.setProperty('--ink', i.ink);
  const early = extra.settled ? null : gate?.warm(slug, stage.worlds.get(slug)?.ok); if (early != null) stage.draw(slug, { p: early, dt: 0 });
  if (!extra.settled) invite(slug, p, dt); if (input.tap && !extra.settled) shell.struck?.(slug);
  const ok = stage?.draw(slug, { p, dt, safe: safeRect(p, i.sides, portrait), pointer: input.pointer, drag: { yaw: input.yaw + (extra.settled ? 0 : shown.at), pitch: input.pitch }, tap: input.tap, audio: input.audio, skipRender: !extra.settled && !!gate?.covers(slug, stage.worlds.get(slug)?.ok), ...extra });
  input.tap = false; open = extra.settled ? 1 : damp(open, ok ? 1 : 0, 3.2, dt); born = extra.settled ? 1 : damp(born, ok ? 1 : 0, 5, dt);
  canvas.style.visibility = ok ? 'visible' : 'hidden'; const gone = gate ? smooth(0.7, 1, gate.draw({ slug, info: i, p, over, dt, ok, open, born, ...extra })) : 1;
  s.panels.forEach((n, k) => { const o = al[k] * gone; n.style.opacity = o; n.style.visibility = o > 0.01 ? 'visible' : 'hidden'; });
  if (ok) { document.documentElement.dataset.live = slug; if (p > 0.15) shell.seen.add(slug); if (p > 0.5 && slug === slugs.at(-1)) shell.dusk?.(); }
  if (!stage || shell.stuck) return; const box = $('#wait'); held = ok ? 0 : held + dt;
  if (ok) { if (box.classList.contains('inside')) { box.classList.remove('inside'); window.__status(''); } }
  else if (held > 0.3) { window.__opened = true; box.classList.add('inside'); const w = stage.worlds.get(slug); if (!w || (w.error && performance.now() - w.failed > 4000)) stage.load(slug).catch(() => {}); if (w?.error || stage.tries.get(slug)) return window.__status(navigator.onLine === false ? 'You are offline. This world opens as soon as the connection is back.' : `${i.name} could not be downloaded. Trying again…`); const k = loadShare(slug); window.__status(k >= 1 ? 'Setting the scene…' : `Entering ${i.name}` + (k > 0 ? `, ${Math.round(k * 100)}%` : '…'), k); }
}

// Keep it fluid on modest graphics chips: shed resolution before shedding frames, and take it back when there is room.
// Some browsers hold themselves to 30 frames a second to save power: if a smaller picture makes nothing faster, it was not to blame and becomes sharp again.
const fit = { times: [], limit: 1 / 48, trial: null, good: 0, wait: 6 };
function adapt(dt) {
  const { times } = fit; times.push(dt); if (times.length < 50) return; const mid = times.slice().sort((a, b) => a - b)[25], slow = times.filter((t) => t > fit.limit).length > 22, to = (s) => { stage.scale = s; stage.resize(innerWidth, innerHeight); }; times.length = 0;
  if (fit.trial) { const T = fit.trial; if (mid < T.mid * 0.87) fit.trial = null; else if (T.steps < 2 && stage.scale > 0.6) { T.steps++; return to(stage.scale * 0.8); } else { fit.trial = null; fit.limit = mid * 1.3; return to(T.scale); } }
  if (slow) { fit.good = 0; if (stage.scale > 0.6) { fit.trial = { mid, scale: stage.scale, steps: 1 }; to(stage.scale * 0.8); } }
  else { if (fit.limit > 1 / 48 && mid < 1 / 48) fit.limit = 1 / 48; if (stage.scale < 1 && ++fit.good >= fit.wait) { fit.good = 0; fit.wait = Math.min(fit.wait * 2, 96); to(Math.min(1, stage.scale / 0.8)); } }
}
let last = performance.now();
function tick(now) {
  if (shell.manual) return;
  requestAnimationFrame(tick);
  const dt = Math.min((now - last) / 1000, 0.1); last = now;
  const { slug, p, over, home, end } = where(); shell.at = slug;
  if (!input.down) { input.yaw += input.vy; input.vy *= Math.exp(-4 * dt); input.pitch = damp(input.pitch, 0, 1.6, dt); }
  if (slug !== cur) {
    cur = slug; open = born = 0; gate?.reset(); if (slug) gate?.prepare(slug); for (const [k, s] of sections) { s.sec.classList.toggle('here', k === slug); if (k !== slug) for (const n of s.panels) { n.style.opacity = 0; n.style.visibility = 'hidden'; } } if (!slug) { document.body.style.setProperty('--paper', shell.look.paper); document.body.style.setProperty('--ink', shell.look.ink); } input.yaw = input.pitch = input.vy = 0; shell.onchange?.(slug);
    if (slug) { const n = slugs.indexOf(slug); useFonts(slug); useFonts(slugs[n + 1]); stage?.keep([slug, slugs[n + 1], slugs[n - 1]].filter(Boolean).slice(0, 2)); stage?.load(slug).then(() => cur === slug && setTimeout(() => cur === slug && slugs[n + 1] && stage.load(slugs[n + 1]), way === 'v1' ? 1200 : 4500) /* not while the entrance plays */, () => {}); }
  }
  shell.listen?.(p, end ? smooth(0.5, 0.64, end.q) : 0);
  if (slug) paint(slug, p, over, dt); else if ((home || end) && shell.home) { if (held) { held = 0; $('#wait').classList.remove('inside'); if (!shell.stuck) window.__status(''); } if (home) delete document.documentElement.dataset.live; else document.documentElement.dataset.live = end.q > 0.4 ? 'last' : 'end'; shell.home(dt, end); } else canvas.style.visibility = 'hidden';
  if (stage && (slug || end || (home && shell.opened)) && document.visibilityState === 'visible') adapt(dt);
}
addEventListener('resize', () => stage?.resize(innerWidth, innerHeight));

const nav = $('#dots');
for (const slug of slugs) { const i = infos.get(slug), a = el('a', { href: `#${slug}` }); a.style.setProperty('--c', i.paper); a.setAttribute('aria-label', `${i.maker} ${i.name}`); a.dataset.slug = slug; nav.append(a); }
shell.onchange = (slug) => { for (const a of nav.children) a.toggleAttribute('aria-current', a.dataset.slug === slug); };

/** Used by tools/shoot.mjs: draw one exact, repeatable frame of one world. */
window.__show = async (slug, p, { t = 4, yaw = 0, pitch = 0, tap = false, level = 0, text = true, settle = 1, at } = {}) => {
  shell.manual = true; useFonts(slug); if (shell.shown !== slug) { stage.keep([slug]); shell.shown = slug; }
  const s = await stage.load(slug); if (!s) throw new Error('world did not load');
  for (const x of sections.values()) x.sec.style.display = x === sections.get(slug) ? '' : 'none';
  $('#box').style.display = $('#end').style.display = $('#foot').style.display = 'none';
  const sec = sections.get(slug).sec; scrollTo(0, p * (sec.offsetHeight - innerHeight));
  input.yaw = yaw; input.pitch = pitch; const A = { level, low: level, high: level }, safe = safeRect(p, infos.get(slug).sides, innerHeight > innerWidth), step = 1 / 60;
  const run = (n, tp = false) => { for (let k = 0; k < n; k++) stage.draw(slug, { p, dt: step, safe, drag: { yaw, pitch }, pointer: input.pointer, audio: A, tap: tp && k === 0, skipRender: true }); };
  run(Math.max(0, Math.round((t - s.f.t) * 60))); run(Math.round(settle * 60)); if (tap) run(30, true);
  sec.style.visibility = text ? '' : 'hidden'; input.audio = A; paint(slug, p, 0, step, { settled: true, at }); shell.onchange(slug);
  await document.fonts.ready; return s.f.t;
};
/** Mean GPU+CPU cost of one frame in ms. */
window.__cost = (slug, p, n = 40) => {
  const gl = stage.renderer.getContext(), px = new Uint8Array(4), one = () => { stage.draw(slug, { p, dt: 1 / 60, safe: safeRect(p, infos.get(slug).sides, innerHeight > innerWidth) }); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); };
  one(); const a = performance.now(); for (let k = 0; k < n; k++) one(); const i = stage.renderer.info; return { ms: +((performance.now() - a) / n).toFixed(2), calls: i.render.calls, tris: i.render.triangles, textures: i.memory.textures };
};
// ───────── moving between places
let ride = null;
const stopRide = () => (ride = null);
for (const e of ['wheel', 'touchstart', 'keydown', 'pointerdown']) addEventListener(e, stopRide, { passive: true });
/** Go to a world: land at its porthole, then drift in to its introduction. */
export function go(slug) {
  const s = sections.get(slug); if (!s) return;
  const top = s.sec.offsetTop, span = s.sec.offsetHeight - innerHeight; history.replaceState(null, '', `#${slug}`);
  scrollTo(0, top + 1); const to = top + span * 0.2; if (calm) return scrollTo(0, to);
  let t0 = performance.now(); const time = way === 'v1' ? 2600 : 4400, run = (n) => { if (ride !== run) return; const w = stage?.worlds.get(slug); if (stage && !w?.ok && !w?.error) t0 = n; /* the ride waits for the world, so that nobody misses its entrance */ const k = clamp((n - t0 - 350) / time, 0, 1); scrollTo(0, lerp(top + 1, to, 0.5 - 0.5 * Math.cos(Math.PI * k))); if (k < 1) requestAnimationFrame(run); else ride = null; };
  ride = run; requestAnimationFrame(run);
}
addEventListener('click', (e) => { const a = e.target.closest('a[href^="#"]'); if (!a || e.defaultPrevented) return; const id = a.getAttribute('href').slice(1); if (sections.has(id)) { e.preventDefault(); go(id); } else if (id === 'box') { e.preventDefault(); history.replaceState(null, '', '#box'); scrollTo({ top: 0 }); } });
addEventListener('hashchange', () => sections.has(location.hash.slice(1)) && go(location.hash.slice(1)));

// ───────── sound: each world has a famous piece of music, over its own quiet air
const snd = { ac: null, now: null, box: null, song: null, scene: null, p: 0, on: false, bus: null, an: null, buf: null, turn: 0 }, btn = $('#sound'), tuneName = $('#tune');
async function tune(slug) {
  const turn = ++snd.turn, mine = () => turn === snd.turn, { ac, bus } = snd, playing = []; snd.now?.stop(); snd.now = { stop() { for (const s of playing.splice(0)) s.stop(); } }; tuneName.textContent = ''; snd.box = snd.song = snd.scene = null; if (!snd.on) return;
  if (!slug) { const m = await import('../lib/musicbox.js').catch(() => null); if (m && mine()) playing.push((snd.box = m.musicBox(ac, bus, slugs, (title) => { if (mine()) tuneName.textContent = title; }))); return; } // the jewel case is a music box
  const air = import(`../worlds/${slug}/sound.js`).then((m) => { if (mine()) { snd.scene = m; playing.push(m.default(ac, bus, { bed: true })); } return m; }); air.catch(() => {}); const say = setTimeout(() => { if (mine()) tuneName.textContent = 'Loading the music…'; }, 400);
  try { const m = await import('../lib/music.js'), b = await m.load(ac, slug); if (mine()) { playing.push((snd.song = m.play(ac, bus, b, snd.scene?.follow?.(snd.p)))); tuneName.textContent = infos.get(slug).music.title; } }
  catch (e) { console.warn('music', slug, e); if (mine()) { tuneName.textContent = ''; const m = await air.catch(() => null); if (m && mine()) { snd.now.stop(); playing.push(m.default(ac, bus)); } } } // no recording: the world plays its own quiet piece
  clearTimeout(say);
}
btn.addEventListener('click', async () => {
  snd.on = !snd.on; btn.textContent = snd.on ? 'Sound on' : 'Sound off'; btn.setAttribute('aria-pressed', snd.on);
  if (snd.on && !snd.ac) { try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {} /* asked for by a press, so an iPhone on silent may play it */ const ac = (snd.ac = new AudioContext()); snd.bus = ac.createGain(); snd.an = ac.createAnalyser(); snd.an.fftSize = 1024; snd.an.smoothingTimeConstant = 0.82; snd.buf = new Uint8Array(512); snd.bus.connect(snd.an).connect(ac.destination); }
  await snd.ac?.resume(); tune(cur);
});
document.addEventListener('visibilitychange', () => { if (document.hidden) snd.ac?.suspend(); else if (snd.on) snd.ac?.resume(); }); // no music from a page nobody is looking at
const band = (a, b) => { let s = 0; for (let i = a; i < b; i++) s += snd.buf[i]; return s / (b - a) / 255; };
/** An answer to a tap, in tune with what is playing. */
shell.struck = async (slug) => { if (!snd.on || !snd.ac) return; const { ac, bus } = snd, t = ac.currentTime, A = snd.scene?.answer, m = A && (await import('../lib/musicbox.js').catch(() => null)); if (m && snd.on && shell.at === slug) m.strike(ac, bus, A.kind, snd.song?.note(A.from, A.to) || A.plain[(snd.taps = (snd.taps || 0) + 1) % A.plain.length], Math.max(ac.currentTime, t + A.late), A.loud, input.pointer.x * 0.4); };
shell.pick = (slug) => snd.box?.pick(slug);
shell.listen = (p = 0, closed = 0) => { snd.p = p; if (!snd.on || !snd.an) return (input.audio = null); snd.box?.tick(closed); if (snd.song && snd.scene?.follow) snd.song.tone(snd.scene.follow(p)); snd.an.getByteFrequencyData(snd.buf); input.audio = { level: clamp(band(1, 180) * 2.4, 0, 1), low: clamp(band(1, 14) * 1.5, 0, 1), high: clamp(band(60, 260) * 3.4, 0, 1) }; };
const mark = shell.onchange; shell.onchange = (slug) => { mark(slug); tune(slug); };

window.__shell = shell; window.__go = go; window.__ready = true;
if (!new URLSearchParams(location.search).has('manual')) {
  requestAnimationFrame(tick);
  if (stage) import('./home.js').then((m) => m.openBox(shell, { slugs, infos, go })).catch((e) => { console.error(e); shell.waiting('broken'); });
  if (sections.has(location.hash.slice(1))) go(location.hash.slice(1));
}
