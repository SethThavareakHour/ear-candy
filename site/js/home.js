// The opening: a confectioner's box. Foil cups, a pair of earbuds in each. Point to lift one out, press to step inside.
import * as kit from '../lib/kit.js';
import { cups } from './cups.js';
import { backdrop } from './order.js';
const { THREE, clamp, damp, lerp, smooth, ease, TAU } = kit;

const CELL = 64, R_TOP = 27, R_BOT = 18, CUP_H = 21;
const SHADE = (a, b, k) => `diffuseColor.rgb *= mix(${k}, 1., smoothstep(${a.toFixed(1)}, ${b.toFixed(1)}, vWorld.y));`;

function foilCup(color) {
  const N = 44, seg = N * 8, rings = 14, pos = [], idx = [], g = new THREE.BufferGeometry();
  for (let j = 0; j <= rings; j++) for (let i = 0; i <= seg; i++) {
    const t = j / rings, a = (i / seg) * TAU, w = Math.abs(((i / 8) % 1) * 2 - 1) * 2 - 1, h = smooth(0.12, 1, t), flare = t * t * 1.6;
    const r = lerp(R_BOT, R_TOP, t) + w * 1.25 * (0.35 + 0.65 * t) * smooth(0, 0.15, t) + flare;
    pos.push(Math.cos(a) * r, t * CUP_H + (t > 0.98 ? w * 0.5 : 0) + h * 0, Math.sin(a) * r);
    if (j < rings && i < seg) { const a0 = j * (seg + 1) + i, b0 = a0 + seg + 1; idx.push(a0, b0, a0 + 1, b0, b0 + 1, a0 + 1); }
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); const f = g.toNonIndexed(); f.computeVertexNormals();
  const mat = kit.patch(new THREE.MeshStandardMaterial({ color, metalness: 0.7, roughness: 0.32, side: THREE.DoubleSide, envMapIntensity: 1.5 }), { color: SHADE(2, 25, 0.38) }), grp = new THREE.Group();
  const wall = new THREE.Mesh(f, mat); wall.castShadow = wall.receiveShadow = true;
  const base = new THREE.Mesh(new THREE.CircleGeometry(R_BOT + 0.4, 64).rotateX(-Math.PI / 2), kit.patch(new THREE.MeshStandardMaterial({ color, metalness: 0.7, roughness: 0.42 }), { color: 'float d = length(vLocal.xz); diffuseColor.rgb *= mix(.5, .22, smoothstep(4., 18., d)) * (1. + .16 * sin(d * 2.4));' })); base.position.y = 0.3; base.receiveShadow = true;
  grp.add(wall, base); return grp;
}
const roundRect = (w, h, r, P = THREE.Shape, cx = 0, cy = 0) => { const s = new P(), x = cx - w / 2, y = cy - h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0); s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2); s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI); s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, 1.5 * Math.PI); return s; };

export async function openBox(shell, { slugs, infos, go }) {
  const { stage } = shell, words = document.querySelector('#box > p'), r = stage.renderer, calm = stage.calm, scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(20, 1, 10, 4000);
  scene.environment = kit.studio(r, { top: ['#fff4f2', 1.9], mid: '#c79aa0', low: '#4a2a2e', size: 512, cards: [{ pos: [-10, 16, 8], size: [12, 8], power: 7 }, { pos: [14, 12, -6], size: [4, 16], power: 6, color: '#fff0dc' }, { pos: [2, 14, 16], size: [16, 3], power: 4 }] });
  scene.environmentIntensity = 0.85;
  const sun = new THREE.DirectionalLight('#fff1e2', 2.6); sun.position.set(-180, 320, 140); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 5; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.4; scene.add(sun, sun.target);
  const box = new THREE.Group(); scene.add(box);

  const n = slugs.length; let cols = 0, W = 0, D = 0; const cells = [], tray = new THREE.Group(); box.add(tray);
  const cocoa = kit.patch(new THREE.MeshPhysicalMaterial({ color: '#4a231d', roughness: 0.5, sheen: 0.6, sheenColor: '#c98a72', sheenRoughness: 0.4 }), { color: SHADE(2, 19, 0.16) }), card = new THREE.MeshStandardMaterial({ color: '#f0aebd', roughness: 0.62 }), gold = kit.patch(new THREE.MeshStandardMaterial({ color: '#e2b36b', metalness: 1, roughness: 0.28 }), { color: 'float gs = sin(vWorld.x * .031 + vWorld.z * .045 + .7); diffuseColor.rgb *= .52 + .62 * gs * gs;' });
  const layout = () => {
    const c = Math.min(n, innerWidth / innerHeight < (n > 3 ? 1 : 0.64) ? (n > 3 ? 2 : 1) : n > 3 ? 5 : 3); if (c === cols) return; cols = c;
    const rows = Math.ceil(n / cols); W = cols * CELL + 8; D = rows * CELL + 8;
    for (const m of [...tray.children]) { m.geometry.dispose(); tray.remove(m); }
    const add = (g, m, y) => { const o = new THREE.Mesh(g.rotateX(-Math.PI / 2), m); o.position.y = y; o.castShadow = o.receiveShadow = true; tray.add(o); };
    const top = roundRect(W, D, 5);
    for (let i = 0; i < cols * rows; i++) { const [x, z] = spot(i); top.holes.push(roundRect(CELL - 5, CELL - 5, 9, THREE.Path, x, -z)); }
    add(new THREE.ExtrudeGeometry(top, { depth: 14, bevelEnabled: true, bevelSize: 0.7, bevelThickness: 0.7, bevelSegments: 3, curveSegments: 10 }), cocoa, 4);
    add(new THREE.ExtrudeGeometry(roundRect(W, D, 5), { depth: 1, bevelEnabled: false }), cocoa, 2);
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
    const top = new THREE.Mesh(new THREE.ExtrudeGeometry(roundRect(W + 8.6, D + 8.6, 9), { depth: 1.6, bevelEnabled: true, bevelSize: 0.8, bevelThickness: 0.8, bevelSegments: 4, curveSegments: 14 }).rotateX(-Math.PI / 2), card); top.position.y = 12;
    const ring = roundRect(W + 8.6, D + 8.6, 9); ring.holes.push(roundRect(W + 6, D + 6, 7.6, THREE.Path)); const side = new THREE.Mesh(new THREE.ExtrudeGeometry(ring, { depth: 13, bevelEnabled: false, curveSegments: 14 }).rotateX(-Math.PI / 2), card); side.position.y = 0;
    const band = (o, t) => { const q = roundRect(W + o, D + o, 7); q.holes.push(roundRect(W + o - t, D + o - t, 6, THREE.Path)); const m = new THREE.Mesh(new THREE.ExtrudeGeometry(q, { depth: 0.3, bevelEnabled: false, curveSegments: 14 }).rotateX(-Math.PI / 2), gold); m.position.y = 14.35; return m; };
    lid.add(top, side, band(-10, 1.6), band(-16, 0.7)); lid.traverse((o) => (o.castShadow = o.receiveShadow = true));
  };
  let warm = 0; const list = document.querySelector('#tray'), title = [document.querySelector('#box h1'), words]; list.replaceChildren();
  slugs.forEach((slug, i) => {
    const inf = infos.get(slug), c = cups[slug] || cups._, g = new THREE.Group(), pair = new THREE.Group(); g.add(foilCup(c.foil || inf.paper), pair); box.add(g);
    const a = document.createElement('a'); a.href = `#${slug}`; a.innerHTML = '<span></span><small></small>'; a.children[0].textContent = c.short || inf.name; a.children[1].textContent = inf.maker;
    const li = document.createElement('li'); li.append(a); list.append(li);
    const cell = { slug, g, pair, a, c, lift: 0, want: 0, spin: 0, seen: 0, ok: false }; cells.push(cell);
    a.addEventListener('pointerenter', () => { if (!kit.eager) return; clearTimeout(warm); warm = setTimeout(() => { stage.keep([slug]); stage.load(slug).catch(() => {}); }, 180); }); // hovering is a promise: get that world ready
    for (const [e, v] of [['pointerenter', 1], ['pointerleave', 0], ['focus', 1], ['blur', 0]]) a.addEventListener(e, () => (cell.want = v));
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
    const p = cell.c.pose || cups._.pose; one.position.set(...p.right.at); one.rotation.set(...p.right.rot); two.position.set(...p.left.at); two.rotation.set(...p.left.rot);
    const both = new THREE.Group(); both.add(one, two); await first; stage.apply(look); await stage.compile(both, cam, scene); cell.pair.add(both); cell.one = one; cell.two = two; cell.ok = true;
  };

  // everything around the box: see backdrops/README.md
  const name = (new URLSearchParams(location.search).get('backdrop') || backdrop).replace(/[^a-z-]/g, ''), back = await (await import(`./backdrops/${name}.js`)).default({ THREE, kit, scene, renderer: r, calm, box, lid, sun, mats: { card, gold, cocoa }, cam });
  shell.setLook(back.look); const bf = { t: 0, dt: 0, open: 0, hover: -1, hoverK: 0, pointer: { x: 0, y: 0 }, away: 0, dive: 0, spots: [] };
  // the closed box first, then the earbuds one pair at a time; one lost model must not keep the box shut
  const look = { exposure: 1, toneMapping: THREE.NeutralToneMapping }; let drawable = false; stage.apply(look); const first = stage.compile(scene, cam).catch((e) => console.error(e)).then(() => (drawable = true)), ready = Promise.all(cells.map((c) => fill(c).catch((e) => console.error(c.slug, e))));
  let t = 0, open = 0, diving = null, loaded = false; ready.then(() => { loaded = true; shell.waiting?.(cells.every((c) => !c.ok) ? 'models' : null); });
  const v = new THREE.Vector3(), at = new THREE.Vector3(), pos = new THREE.Vector3();
  function dive(i) { if (diving) return; if (calm) return go(cells[i].slug); diving = { i, k: 0 }; clearTimeout(warm); stage.keep([cells[i].slug]); stage.load(cells[i].slug).catch(() => {}); document.body.style.setProperty('--paper', infos.get(cells[i].slug).paper); }
  function frame(dt) {
    if (!drawable) return; layout(); makeLid(); const w = innerWidth, h = innerHeight, portrait = h > w, y = scrollY; t += dt; if (loaded) open = Math.min(1, open + dt / (calm ? 0.01 : 2.6));
    // the box sits in the lower part of the page, under the title
    const areaTop = (words.offsetTop + words.offsetHeight) / h + (portrait ? 0.015 : 0.03), areaH = 1 - areaTop - 0.015, tilt = portrait ? 1.05 : 0.86, half = Math.tan((10 * Math.PI) / 180);
    const needW = (W + (portrait ? 62 : 44)) / 2 / (half * (w / h)), needH = (D * Math.sin(tilt) + 44) / 2 / half / areaH, dist = Math.max(needW, needH);
    at.set(0, 13, 0); pos.set(0, 13 + Math.sin(tilt) * dist, Math.cos(tilt) * dist);
    if (diving) { diving.k = Math.min(1, diving.k + dt / 0.95); const e = ease.inOut(diving.k), c = cells[diving.i]; c.want = 1; c.g.getWorldPosition(v); v.y += 26; at.lerp(v, e); pos.lerp(v.clone().add(new THREE.Vector3(0, 120, 90)), e); }
    cam.aspect = w / h; cam.position.copy(pos); cam.lookAt(at); const off = (areaTop + areaH / 2 - 0.5) * (diving ? 1 - ease.inOut(diving.k) : 1); const shift = portrait && cols === 1 && !diving ? 0.19 : 0; cam.setViewOffset(w, h, shift * w, -off * h + (diving ? 0 : y), w, h); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const off2 = ease.inOut(clamp(open * 1.25 - 0.06, 0, 1)); lid.position.set(0, 14.5 + off2 * 170, -off2 * 330); lid.rotation.x = -off2 * 0.5; lid.visible = off2 < 0.995;
    cells.forEach((c, i) => {
      const drop = smooth(0.3 + i * 0.08, 0.86 + i * 0.05, open); c.lift = damp(c.lift, c.want, 6, dt); c.spin = damp(c.spin, c.want ? c.spin + 1.1 : Math.round(c.spin / TAU) * TAU, 2.2, dt);
      if (!c.ok) return; const rise = smooth(0.12, 0.62, open); c.pair.scale.setScalar(lerp(0.58, 1, rise)); /* small under the lid, then offered */ c.pair.position.y = c.lift * 17 + Math.sin(drop * Math.PI) * 5 - 3 * (1 - rise); c.pair.rotation.y = lerp(-0.9, 0, drop) + c.spin;
      const px = (a, b, d) => { v.set(a, b, d).project(cam); return [(v.x * 0.5 + 0.5) * w, (0.5 - v.y * 0.5) * h + (diving ? 0 : y)]; }, { x: gx, z: gz } = c.g.position;
      const l = px(gx - CELL / 2, 24, gz)[0], rr = px(gx + CELL / 2, 24, gz)[0], up = px(gx, 28, gz - CELL / 2)[1], dn = px(gx, 6, gz + CELL / 2)[1], foot = px(gx, 1, D / 2 + 4)[1], row = cols === 1;
      const R = row ? px(W / 2 + 6, 24, gz)[0] + 12 : 0; c.a.style.cssText = row ? `left:${l}px;top:${up}px;width:${w - l - 8}px;height:${dn - up}px;padding-left:${R - l}px` : `left:${l}px;top:${up}px;width:${rr - l}px;` + (portrait ? `padding-top:${foot - up + 18}px` : `height:${foot - up}px`); /* a tall window has room for the names below the box */ c.a.classList.toggle('row', row);
      c.a.classList.toggle('up', c.want > 0);
    });
    const away = clamp(y / (h * 0.42), 0, 1), fade = 1 - smooth(0.1, 0.8, away); list.style.opacity = diving ? 1 - diving.k * 3 : smooth(0.75, 1, open) * fade;
    for (const n of title) n.style.opacity = diving ? 1 - smooth(0, 0.4, diving.k) : 1; if (kit.eager && open >= 1 && !diving && !warm) warm = setTimeout(() => stage.load(slugs[0]).catch(() => {}), 900);
    shell.opened = open >= 1;
    if (!loaded) { // the status sits on the lid, or beside it when the box is a column
      const P = (a, b, d) => { v.set(a, b, d).project(cam); return [(v.x * 0.5 + 0.5) * w, (0.5 - v.y * 0.5) * h]; }, m = P(0, 28, 0), e = P(W / 2 + 6, 24, 0)[0], q = document.querySelector('#wait').style, put = (x, y, z) => { q.setProperty('--wx', x + 'px'); q.setProperty('--wy', y + 'px'); q.setProperty('--ww', z + 'px'); };
      if (cols === 1) put((e + w - 44) / 2, m[1], w - 60 - e); else put(m[0], m[1], Math.min(380, w - 72));
    }
    const k = 1 - ease.sine(away), e = diving ? 1 - smooth(0.62, 1, diving.k) : 1, R = Math.hypot(w, h) * 0.55 * Math.min(k, e);
    stage.canvas.style.visibility = 'visible'; stage.canvas.style.clipPath = R > Math.hypot(w, h) * 0.54 ? 'none' : `circle(${R}px at 50% ${h * (diving ? 0.5 : 0.5) - y * 0.4}px)`;
    if (away < 1) {
      const on = cells.findIndex((c) => c.want > 0); if (on >= 0) bf.hover = on; bf.hoverK = damp(bf.hoverK, on >= 0 ? 1 : 0, 4, dt);
      Object.assign(bf, { t, dt, open, away, dive: diving?.k ?? 0, w, h, portrait, W, D, cam }); bf.pointer.x = damp(bf.pointer.x, shell.input.pointer.x, 3, dt); bf.pointer.y = damp(bf.pointer.y, shell.input.pointer.y, 3, dt); bf.spots.length = 0; for (const c of cells) bf.spots.push(c.g.position); back.update?.(bf);
      stage.apply(look); r.info.reset(); r.render(scene, cam); }
    if (diving?.k >= 1) { const s = cells[diving.i].slug; diving = null; cells.forEach((c) => (c.want = 0)); go(s); }
  }
  shell.home = frame; shell.homeReady = ready;
  return { settle: () => { open = 1; } };
}
