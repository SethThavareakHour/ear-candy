// The opening: a jeweller's case. A silk pillow in a soft dish for each pair of earbuds. Point to lift one out, press to step inside.
import * as kit from '../lib/kit.js';
import { cups } from './cups.js';
import { backdrop } from './order.js';
const { THREE, clamp, damp, lerp, smooth, ease, TAU } = kit;

const CELL = 64, WELL = 27, PLUMP = 3.4, NEAR = 3.6, ROOM = 13.5; // how much higher and nearer the pairs lie on their pillows; how much taller the lid is than its rim, so that they fit under it as they lie

/** The fine gold line round a dish, and a silk pillow with gold piping in it. */
function well(color, gold) {
  const g = new THREE.Group(), ring = new THREE.Mesh(new THREE.TorusGeometry(WELL + 0.7, 0.42, 10, 120).rotateX(Math.PI / 2), gold); ring.position.y = 15.1;
  const silk = new THREE.MeshPhysicalMaterial({ color, vertexColors: true, roughness: 0.5, sheen: 0.35, sheenColor: new THREE.Color(color).lerp(new THREE.Color('#fff'), 0.6), sheenRoughness: 0.35, envMapIntensity: 0.7 });
  const edge = []; for (let k = 0; k < 4; k++) for (let i = 0; i < 24; i++) { const t = -1 + i / 12, [u, v] = [[t, -1], [1, t], [-t, 1], [-1, -t]][k], [x, z] = seam(u, v); edge.push(new THREE.Vector3(x, SEAM, z)); }
  const pillow = new THREE.Mesh(pillowShape(), silk), piping = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(edge, true), 200, 0.5, 8, true), gold);
  for (const o of [ring, pillow, piping]) o.castShadow = o.receiveShadow = true; g.add(ring, pillow, piping); g.userData.pillow = pillow; return g;
}
const HALF = 19.8, SEAM = 5; // half the pillow's width; how high its seam lies
/** A point of the unit square on the pillow: the sides curve in, the corners reach out. */
const seam = (u, v) => [HALF * u * (1 - 0.13 * (1 - v * v)), HALF * v * (1 - 0.13 * (1 - u * u))];
/** A square pillow, plump in the middle and pinched at the corners. `rest` = what lies on it, in the same space: the silk gives way under it. */
function pillowShape(rest) {
  const R = HALF + 0.5, N = 72, S = (2 * R) / (N - 1), low = new Float32Array(N * N).fill(1e3), puff = (u, v) => Math.pow(Math.max(0, (1 - u ** 4) * (1 - v ** 4)), 0.5) * (1 - 0.16 * (u * u + v * v)),
    crease = (u, v) => { const a = Math.abs(u), b = Math.abs(v); return smooth(0.95, 1.7, a + b) * (0.5 + 0.5 * Math.cos((a - b) * 15)) * smooth(0, 0.12, Math.min(1 - a, 1 - b)); }, // soft tucks at the corners
    plump = (u, v) => SEAM + 9.6 * puff(u, v) - 0.9 * crease(u, v);
  let dent = new Float32Array(N * N);
  if (rest) {
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(); rest.updateMatrixWorld(true); // the underside of the earbuds, as a small height map
    rest.traverse((o) => { if (!o.isMesh || !o.visible) return; const P = o.geometry.attributes.position, I = o.geometry.index, n = I ? I.count : P.count, at = (v, i) => v.fromBufferAttribute(P, I ? I.getX(i) : i).applyMatrix4(o.matrixWorld);
      for (let i = 0; i < n; i += 3) { at(a, i); at(b, i + 1); at(c, i + 2); if (Math.min(a.y, b.y, c.y) > 17) continue; const m = Math.min(12, Math.ceil(Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)) / S) + 1);
        for (let u = 0; u <= m; u++) for (let w = 0; w <= m - u; w++) { const q = m - u - w, x = Math.round(((a.x * u + b.x * w + c.x * q) / m + R) / S), z = Math.round(((a.z * u + b.z * w + c.z * q) / m + R) / S); if (x < 0 || z < 0 || x >= N || z >= N) continue; const y = (a.y * u + b.y * w + c.y * q) / m; if (y < low[z * N + x]) low[z * N + x] = y; } } });
    for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) { const X = (x * S - R) / HALF, Z = (z * S - R) / HALF; let u = X, v = Z; for (let k = 0; k < 4; k++) { u = clamp(X / (1 - 0.13 * (1 - v * v)), -1, 1); v = clamp(Z / (1 - 0.13 * (1 - u * u)), -1, 1); } dent[z * N + x] = Math.max(0, plump(u, v) - low[z * N + x] + 0.35); }
    const hard = dent.slice(); for (let k = 0; k < 9; k++) { const o = dent.slice(); for (let z = 1; z < N - 1; z++) for (let x = 1; x < N - 1; x++) { const i = z * N + x; o[i] = Math.max(hard[i], (dent[i] * 2 + dent[i - 1] + dent[i + 1] + dent[i - N] + dent[i + N]) / 6); } dent = o; } // cloth cannot turn sharp corners
  }
  const press = (x, z) => { const u = clamp((x + R) / S, 0, N - 1.001), w = clamp((z + R) / S, 0, N - 1.001), i = Math.floor(u), j = Math.floor(w), f = u - i, g = w - j, k = j * N + i; return lerp(lerp(dent[k], dent[k + 1], f), lerp(dent[k + N], dent[k + N + 1], f), g); };
  const M = 64, pos = [], tone = [], idx = [], geo = new THREE.BufferGeometry(), ease = (i) => Math.sin((i / M - 0.5) * Math.PI); // finer towards the seam
  for (const under of [0, 1]) for (let j = 0; j <= M; j++) for (let i = 0; i <= M; i++) {
    const u = ease(i), v = ease(j), [x, z] = seam(u, v), d = under ? 0 : press(x, z), n = under * (M + 1) ** 2 + j * (M + 1) + i, k = under ? 0.6 : (1 - 0.2 * crease(u, v)) * (1 - 0.045 * Math.min(d, 9)) * lerp(0.72, 1, smooth(0, 0.45, puff(u, v)));
    pos.push(x, under ? SEAM - 5.5 * puff(u, v) : Math.max(plump(u, v) - d, 0.2), z); tone.push(k, k * lerp(0.95, 1, k), k * lerp(0.88, 1, k));
    if (i < M && j < M) { const q = [n, n + M + 1, n + 1, n + 1, n + M + 1, n + M + 2]; idx.push(...(under ? q.reverse() : q)); }
  }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(tone, 3)); geo.setIndex(idx); geo.computeVertexNormals(); return geo;
}
const roundRect = (w, h, r, P = THREE.Shape, cx = 0, cy = 0) => { const s = new P(), x = cx - w / 2, y = cy - h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0); s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2); s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI); s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, 1.5 * Math.PI); return s; };

export async function openBox(shell, { slugs, infos, go }) {
  const { stage } = shell, words = document.querySelector('#box > p'), r = stage.renderer, calm = stage.calm, scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(20, 1, 10, 4000);
  scene.environment = kit.studio(r, { top: ['#fff4f2', 1.9], mid: '#c79aa0', low: '#4a2a2e', size: 512, cards: [{ pos: [-10, 16, 8], size: [12, 8], power: 7 }, { pos: [14, 12, -6], size: [4, 16], power: 6, color: '#fff0dc' }, { pos: [2, 14, 16], size: [16, 3], power: 4 }] });
  scene.environmentIntensity = 0.85;
  const sun = new THREE.DirectionalLight('#fff1e2', 2.6); sun.position.set(-180, 320, 140); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 5; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.4; scene.add(sun, sun.target);
  const box = new THREE.Group(); scene.add(box);

  const n = slugs.length; let cols = 0, W = 0, D = 0; const cells = [], tray = new THREE.Group(); box.add(tray);
  const suede = new THREE.MeshPhysicalMaterial({ color: '#efe6d8', roughness: 0.95, sheen: 0.25, sheenColor: '#fffaf2', sheenRoughness: 0.5, envMapIntensity: 0.6 }), card = new THREE.MeshStandardMaterial({ color: '#f0aebd', roughness: 0.62 }), gold = kit.patch(new THREE.MeshStandardMaterial({ color: '#e2b36b', metalness: 1, roughness: 0.28 }), { color: 'float gs = sin(vWorld.x * .031 + vWorld.z * .045 + .7); diffuseColor.rgb *= .52 + .62 * gs * gs;' });
  const layout = () => {
    const c = Math.min(n, innerWidth / innerHeight < (n > 3 ? 1 : 0.64) ? (n > 3 ? 2 : 1) : n > 3 ? 5 : 3); if (c === cols) return; cols = c;
    const rows = Math.ceil(n / cols); W = cols * CELL + 8; D = rows * CELL + 8;
    for (const m of [...tray.children]) { m.geometry.dispose(); tray.remove(m); }
    const add = (g, m, y) => { const o = new THREE.Mesh(g.rotateX(-Math.PI / 2), m); o.position.y = y; o.castShadow = o.receiveShadow = true; tray.add(o); };
    const top = roundRect(W, D, 5);
    for (let i = 0; i < cols * rows; i++) { const [x, z] = spot(i); const o = new THREE.Path(); o.absarc(x, -z, WELL + 0.4, 0, TAU); top.holes.push(o); }
    add(new THREE.ExtrudeGeometry(top, { depth: 14, bevelEnabled: true, bevelSize: 0.7, bevelThickness: 0.7, bevelSegments: 3, curveSegments: 48 }), suede, 4);
    add(new THREE.ExtrudeGeometry(roundRect(W, D, 5), { depth: 1, bevelEnabled: false }), suede, 2);
    const wall = (o, t, h, m, y) => { const s = roundRect(W + o * 2, D + o * 2, 5 + o); s.holes.push(roundRect(W + (o - t) * 2, D + (o - t) * 2, 5 + o - t, THREE.Path)); add(new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelSize: 0.3, bevelThickness: 0.3, bevelSegments: 2, curveSegments: 10 }), m, y); };
    wall(3.4, 2, 24, card, 0); wall(3.8, 2.7, 0.7, gold, 24.2);
    cells.forEach((k, i) => { const [x, z] = spot(i); k.g.position.set(x, 4, z); });
    const s = Math.max(W, D) * 0.8; Object.assign(sun.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 50, far: 900 }); sun.shadow.camera.updateProjectionMatrix();
  };
  const spot = (i) => { const rows = Math.ceil(n / cols), c = i % cols, q = Math.floor(i / cols); return [(c - (cols - 1) / 2) * CELL, (q - (rows - 1) / 2) * CELL]; };

  // the lid: lifts away once everything is in place
  const lid = new THREE.Group(); box.add(lid); let lidFor = 0;
  const makeLid = () => {
    if (lidFor === cols) return; lidFor = cols; for (const m of [...lid.children]) { m.geometry.dispose(); lid.remove(m); }
    const top = new THREE.Mesh(new THREE.ExtrudeGeometry(roundRect(W + 8.6, D + 8.6, 9), { depth: 1.6, bevelEnabled: true, bevelSize: 0.8, bevelThickness: 0.8, bevelSegments: 4, curveSegments: 14 }).rotateX(-Math.PI / 2), card); top.position.y = 12 + ROOM;
    const ring = roundRect(W + 8.6, D + 8.6, 9); ring.holes.push(roundRect(W + 6, D + 6, 7.6, THREE.Path)); const side = new THREE.Mesh(new THREE.ExtrudeGeometry(ring, { depth: 13 + ROOM, bevelEnabled: false, curveSegments: 14 }).rotateX(-Math.PI / 2), card); side.position.y = 0;
    const band = (o, t) => { const q = roundRect(W + o, D + o, 7); q.holes.push(roundRect(W + o - t, D + o - t, 6, THREE.Path)); const m = new THREE.Mesh(new THREE.ExtrudeGeometry(q, { depth: 0.3, bevelEnabled: false, curveSegments: 14 }).rotateX(-Math.PI / 2), gold); m.position.y = 14.35 + ROOM; return m; }; lid.userData.top = 14.4 + ROOM;
    lid.add(top, side, band(-10, 1.6), band(-16, 0.7)); lid.traverse((o) => (o.castShadow = o.receiveShadow = true));
  };
  let warm = 0; const list = document.querySelector('#tray'), title = [document.querySelector('#box h1'), words]; list.replaceChildren();
  slugs.forEach((slug, i) => {
    const inf = infos.get(slug), c = cups[slug] || cups._, g = new THREE.Group(), pair = new THREE.Group(); const dish = well(c.well, gold); g.add(dish, pair); box.add(g);
    const a = document.createElement('a'); a.href = `#${slug}`; a.innerHTML = '<span></span><small></small>'; a.children[0].textContent = c.short || inf.name; a.children[1].textContent = inf.maker;
    const li = document.createElement('li'); li.append(a); list.append(li);
    const cell = { slug, g, pair, pillow: dish.userData.pillow, a, c, lift: 0, want: 0, spin: 0, seen: 0, ok: false }; cells.push(cell);
    a.addEventListener('pointerenter', () => { if (!kit.eager) return; clearTimeout(warm); warm = setTimeout(() => { if (shell.at) return; /* already inside a world */ stage.keep([slug]); stage.load(slug).catch(() => {}); }, 180); }); // hovering is a promise: get that world ready
    for (const [e, v] of [['pointerenter', 1], ['pointerleave', 0], ['focus', 1], ['blur', 0]]) a.addEventListener(e, () => { cell.want = v; if (v) shell.pick?.(slug); });
    a.addEventListener('click', (e) => { e.preventDefault(); dive(i); });
  });
  layout(); makeLid();
  const fill = async (cell) => {
    const m = await kit.loadModel(cell.slug, { lite: true });
    try { (await import(`../worlds/${cell.slug.trim()}/dress.js`)).dress(m, { ...kit, renderer: r }, { lite: true }); } catch (e) { console.warn(cell.slug, e); }
    for (const k in m.groups) if (k !== 'bud') m.groups[k].visible = false;
    const b = m.group('bud'), bx = new THREE.Box3().setFromObject(b), ctr = bx.getCenter(new THREE.Vector3()), rad = bx.getSize(new THREE.Vector3()).length() / 2; m.root.position.sub(ctr);
    const s = (c) => (18 / rad) * (c.scale || 1), one = new THREE.Group(), two = new THREE.Group(), L = kit.mirrored(m.root);
    one.add(m.root); two.add(L); one.scale.setScalar(s(cell.c)); two.scale.setScalar(s(cell.c));
    const p = cell.c.pose || cups._.pose; one.position.set(...p.right.at); one.rotation.set(...p.right.rot); two.position.set(...p.left.at); for (const o of [one, two]) { o.position.y += PLUMP; o.position.z += NEAR; } two.rotation.set(...p.left.rot);
    const both = new THREE.Group(); both.add(one, two); { const p = cell.pillow, was = p.geometry; p.geometry = pillowShape(both); was.dispose(); } await first; stage.apply(look); await stage.compile(both, cam, scene); cell.pair.add(both); cell.one = one; cell.two = two; cell.ok = true;
  };

  // everything around the box: see backdrops/README.md
  const name = (new URLSearchParams(location.search).get('backdrop') || backdrop).replace(/[^a-z-]/g, ''), back = await (await import(`./backdrops/${name}.js`)).default({ THREE, kit, scene, renderer: r, calm, box, lid, sun, mats: { card, gold, suede }, cam });
  shell.setLook(back.look); const bf = { t: 0, dt: 0, open: 0, hover: -1, hoverK: 0, pointer: { x: 0, y: 0 }, away: 0, dive: 0, spots: [] };
  // the closed box first, then the earbuds one pair at a time; one lost model must not keep the box shut
  const look = { exposure: 1, toneMapping: THREE.NeutralToneMapping }; let drawable = false; stage.apply(look); const first = stage.compile(scene, cam).catch((e) => console.error(e)).then(() => (drawable = true)), ready = Promise.all(cells.map((c) => fill(c).catch((e) => console.error(c.slug, e))));
  let t = 0, open = 0, diving = null, loaded = false; ready.then(() => { loaded = true; shell.waiting?.(cells.every((c) => !c.ok) ? 'models' : null); });
  const v = new THREE.Vector3(), at = new THREE.Vector3(), pos = new THREE.Vector3();
  function dive(i) { if (diving) return; if (calm) return go(cells[i].slug); diving = { i, k: 0 }; clearTimeout(warm); stage.keep([cells[i].slug]); stage.load(cells[i].slug).catch(() => {}); document.body.style.setProperty('--paper', infos.get(cells[i].slug).paper); }
  // the same case, met again at the end in evening light: see evening.js. `end` says how far through it we are
  let late = false, eve = null, evening = null; const last = document.querySelector('#end'), blocks = [...last.querySelectorAll('.pair')], head = last.querySelector('h2'), bye = last.querySelector('.bye');
  blocks.forEach((b) => { const c = cells.find((c) => c.slug === b.dataset.slug); for (const [e, v] of [['pointerenter', 1], ['pointerleave', 0], ['focusin', 1], ['focusout', 0]]) b.addEventListener(e, () => { c.want = v; if (v) shell.pick?.(c.slug); }); });
  /** Get the ending ready while the last world is still being looked at. */
  shell.dusk = () => (eve ||= ready.then(() => first).then(() => import('./evening.js')).then(async (m) => { back.prepare?.(); await new Promise((r) => setTimeout(r, 60)); return m; }).then((m) => m.evening({ box, lid, stage, cam, scene, slugs, look })).then((e) => (evening = e)).catch((e) => console.error('evening', e)));
  function frame(dt, end) {
    if (!drawable) return; layout(); makeLid(); const w = innerWidth, h = innerHeight, portrait = h > w, y = end ? end.past : scrollY; t += dt; if (loaded) open = Math.min(1, open + dt / (calm ? 0.01 : 2.6));
    if (late !== !!end) { late = !!end; const l = back.evening?.(late) || back.look; Object.assign(shell.look, l); document.body.style.setProperty('--paper', l.paper); document.body.style.setProperty('--ink', l.ink); cells.forEach((c) => (c.want = c.lift = 0)); bf.hover = -1; bf.hoverK = 0; if (late) shell.dusk(); }
    const q = end?.q ?? 0, turn = end ? smooth(0.40, 0.56, q) : 0, shut = end ? clamp((q - 0.45) / 0.2, 0, 1) : 0; // turn: from comparing to the closing picture; shut: how far the lid has come down again
    // the box sits in the lower part of the page, under the title
    const one = cols === 1, tallest = end && !one ? Math.max(...blocks.map((b) => b.offsetHeight)) : 0, under = end ? (head.offsetTop + head.offsetHeight + (one ? 0 : tallest + 30)) / h : 0;
    const areaTop = end ? lerp(under + 0.01, one ? 0.075 : portrait ? 0.12 : 0.08, turn) : (words.offsetTop + words.offsetHeight) / h + (portrait ? 0.015 : 0.03), areaH = (end ? lerp(0.985, Math.min(one ? 0.83 : portrait ? 0.76 : 0.80, bye.offsetTop / h - 0.02), turn) : 0.985) - areaTop, tilt = lerp(portrait ? 1.05 : 0.86, portrait ? 1.16 : 1.08, turn), half = Math.tan((10 * Math.PI) / 180);
    const needW = (W + (portrait ? 62 : 44) + turn * (one ? 0 : portrait ? -20 : 40)) / 2 / (half * (w / h)), needH = (D * Math.sin(tilt) + (one ? lerp(44, 14, turn) : 44)) / 2 / half / areaH, dist = Math.max(needW, needH);
    at.set(0, 13, 0); pos.set(0, 13 + Math.sin(tilt) * dist, Math.cos(tilt) * dist);
    if (diving) { diving.k = Math.min(1, diving.k + dt / 0.95); const e = ease.inOut(diving.k), c = cells[diving.i]; c.want = 1; c.g.getWorldPosition(v); v.y += 26; at.lerp(v, e); pos.lerp(v.clone().add(new THREE.Vector3(0, 120, 90)), e); }
    cam.aspect = w / h; cam.position.copy(pos); cam.lookAt(at); const off = (areaTop + areaH / 2 - 0.5) * (diving ? 1 - ease.inOut(diving.k) : 1); const shift = portrait && cols === 1 && !diving ? 0.19 * (1 - turn) : 0; cam.setViewOffset(w, h, shift * w, -off * h + (diving ? 0 : y), w, h); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const off2 = Math.min(ease.inOut(clamp(open * 1.25 - 0.06, 0, 1)), end ? (1 - shut) ** 2.2 : 1); const clear = smooth(-0.02, 0.2, off2); lid.position.set(0, 14.5 + off2 * 170 + 34 * smooth(0, 0.16, off2), -off2 * 330 * clear); lid.rotation.x = -off2 * 0.5 * clear; /* straight up first, clear of the earbuds, then away */ lid.visible = off2 < 0.995;
    cells.forEach((c, i) => {
      if (end && q > 0.36) c.want = 0; /* the lid is coming */ c.lift = damp(c.lift, c.want, 6, dt); c.spin = damp(c.spin, c.want ? c.spin + 1.1 : Math.round(c.spin / TAU) * TAU, 2.2, dt);
      if (!c.ok) return; c.pair.position.y = c.lift * 17; c.pair.rotation.y = c.spin;
      const px = (a, b, d) => { v.set(a, b, d).project(cam); return [(v.x * 0.5 + 0.5) * w, (0.5 - v.y * 0.5) * h + (diving ? 0 : y)]; }, { x: gx, z: gz } = c.g.position;
      const l = px(gx - CELL / 2, 24, gz)[0], rr = px(gx + CELL / 2, 24, gz)[0], up = px(gx, 28, gz - CELL / 2)[1], dn = px(gx, 6, gz + CELL / 2)[1], foot = px(gx, 1, D / 2 + 4)[1], brow = px(gx, 23, D / 2 + 4)[1], tall = c.a.children[0].offsetHeight + c.a.children[1].offsetHeight, row = cols === 1;
      const R = row ? px(W / 2 + 6, 24, gz)[0] + 12 : 0;
      if (end) { const b = blocks[i], fade = 1 - smooth(0.36, 0.44, q); b.style.cssText = (row ? `left:${R}px;top:${up}px;width:${w - R - 10}px;height:${dn - up}px;` : `left:${l + 10}px;top:${px(gx, 27, -D / 2 - 4)[1] - 20 + y}px;width:${rr - l - 20}px;translate:0 -100%;`) + `opacity:${fade};visibility:${fade > 0.01 ? 'visible' : 'hidden'}`; b.classList.toggle('row', row); return; }
      c.a.style.cssText = row ? `left:${l}px;top:${up}px;width:${w - l - 8}px;height:${dn - up}px;padding-left:${R - l}px` : `left:${l}px;top:${up}px;width:${rr - l}px;` + (portrait ? `padding-top:${foot - up + 18}px` : `height:${foot - up}px;padding-bottom:${Math.max(0, (foot - brow - tall) / 2)}px`); /* centred on the front of the case */ /* a tall window has room for the names below the box */ c.a.classList.toggle('row', row);
      c.a.classList.toggle('up', c.want > 0);
    });
    if (end) { evening?.update({ q, t, dt, cells, seen: shell.seen, rise: 1, W, D, calm }); head.style.opacity = 1 - smooth(0.36, 0.44, q); const g = smooth(0.90, 0.985, q); bye.style.opacity = g; bye.style.visibility = g > 0.01 ? 'visible' : 'hidden'; } else evening?.hide();
    const away = end ? clamp(end.over * 2, 0, 1) : clamp(y / (h * 0.42), 0, 1), fade = 1 - smooth(0.1, 0.8, away); list.style.opacity = diving ? 1 - diving.k * 3 : smooth(0.75, 1, open) * fade;
    if (!end) for (const n of title) n.style.opacity = diving ? 1 - smooth(0, 0.4, diving.k) : 1; if (!end && kit.eager && open >= 1 && !diving && !warm) warm = setTimeout(() => shell.at || stage.load(slugs[0]).catch(() => {}), 900);
    shell.opened = open >= 1;
    if (!loaded && !end) { // the status sits on the lid, or beside it when the box is a column
      const P = (a, b, d) => { v.set(a, b, d).project(cam); return [(v.x * 0.5 + 0.5) * w, (0.5 - v.y * 0.5) * h]; }, m = P(0, 28 + ROOM, 0), e = P(W / 2 + 6, 24, 0)[0], q = document.querySelector('#wait').style, put = (x, y, z) => { q.setProperty('--wx', x + 'px'); q.setProperty('--wy', y + 'px'); q.setProperty('--ww', z + 'px'); };
      if (cols === 1) put((e + w - 44) / 2, m[1], w - 60 - e); else put(m[0], m[1], Math.min(380, w - 72));
    }
    const k = 1 - ease.sine(away), e = diving ? 1 - smooth(0.62, 1, diving.k) : 1, R = Math.hypot(w, h) * 0.55 * Math.min(k, e);
    stage.canvas.style.visibility = 'visible'; stage.canvas.style.clipPath = R > Math.hypot(w, h) * 0.54 ? 'none' : `circle(${R}px at 50% ${h * 0.5 + (end ? end.over * h * 0.5 : -y * 0.4)}px)`;
    if (away < 1) {
      const on = cells.findIndex((c) => c.want > 0); if (on >= 0) bf.hover = on; bf.hoverK = damp(bf.hoverK, on >= 0 ? 1 : 0, 4, dt);
      Object.assign(bf, { t, dt, quiet: !!end, open: end ? 1 : open, away: end ? 0 : away, dive: diving?.k ?? 0, w, h, portrait, W, D, cam }); bf.pointer.x = damp(bf.pointer.x, shell.input.pointer.x, 3, dt); bf.pointer.y = damp(bf.pointer.y, shell.input.pointer.y, 3, dt); bf.spots.length = 0; for (const c of cells) bf.spots.push(c.g.position); back.update?.(bf);
      stage.apply(look); r.info.reset(); r.render(scene, cam); }
    if (diving?.k >= 1) { const s = cells[diving.i].slug; diving = null; cells.forEach((c) => (c.want = 0)); go(s); }
  }
  shell.home = frame; shell.homeReady = ready;
  return { settle: () => { open = 1; } };
}
