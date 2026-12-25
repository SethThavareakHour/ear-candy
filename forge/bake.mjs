// node forge/bake.mjs <slug> [--only partA,partB] [--draft]
// Meshes every part in parallel workers, caches each, writes site/models/<slug>.glb.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { mkdirSync, writeFileSync, existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import v8 from 'node:v8';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url)), root = path.join(here, '..');
const load = async (slug) => (await import(new URL(`./${slug}.mjs`, import.meta.url))).default;

if (!isMainThread) {
  const { slug, draft } = workerData, spec = await load(slug), { meshSDF, meshGeometry } = await import('./mesh.js');
  parentPort.on('message', async ({ i, slab }) => {
    const p = spec.parts[i], t = performance.now(), k = draft ? 2 : 1;
    try {
      const o = { ...p, cell: (p.cell ?? 0.14) * k, tol: (p.tol ?? 0.006) * k };
      const mesh = p.sdf ? await meshSDF(p.sdf, o, slab) : await meshGeometry(typeof p.geometry === 'function' ? p.geometry() : p.geometry, p);
      parentPort.postMessage({ i, slab, mesh, ms: performance.now() - t });
    } catch (e) { parentPort.postMessage({ i, slab, error: e.stack }); }
  });
  parentPort.postMessage({ ready: true });
} else {
  const args = process.argv.slice(2), slug = args.find((a) => !a.startsWith('--')), draft = args.includes('--draft');
  const oi = args.indexOf('--only'), only = oi >= 0 ? args[oi + 1].split(',') : null, slugs = slug && slug !== only?.join(',') ? slug : null;
  if (!slugs) { console.error('usage: node forge/bake.mjs <slug> [--only a,b] [--draft]'); process.exit(1); }
  const t0 = performance.now(), spec = await load(slug), cache = path.join(here, '.cache', slug); mkdirSync(cache, { recursive: true });
  const file = (p) => path.join(cache, p.name.replace(/\W/g, '_') + '.bin'), jobs = [], out = [];
  spec.parts.forEach((p, i) => {
    if (only && !only.includes(p.name) && existsSync(file(p))) out[i] = v8.deserialize(readFileSync(file(p))); else if (!p.sdf) jobs.push({ i, slab: null });
    else { const d = [0, 1, 2].map((k) => (p.bounds[1][k] - p.bounds[0][k]) / ((p.cell ?? 0.14) * (draft ? 2 : 1))), n = Math.max(1, Math.min(8, Math.floor(d[2] / 8), Math.ceil((d[0] * d[1] + d[1] * d[2] + d[0] * d[2]) / 9000))); for (let q = 0; q < n; q++) jobs.push({ i, slab: [q, n] }); }
  });
  const { assemble } = await import('./mesh.js'), pieces = new Map(), left = new Map(), cpu = new Map(), finishing = [];
  for (const j of jobs) left.set(j.i, (left.get(j.i) || 0) + 1);
  const report = (i, mesh) => { const p = spec.parts[i]; out[i] = mesh; writeFileSync(file(p), v8.serialize(mesh)); console.log(`${p.name.padEnd(22)} ${(mesh.index.length / 3 | 0).toString().padStart(7)} tris (raw ${mesh.raw})  ${(cpu.get(i) / 1000).toFixed(1)}s cpu ${mesh.warn.map((s) => '⚠ ' + s).join(' ')}`); };
  let bad = 0;
  await Promise.all(Array.from({ length: Math.min(8, jobs.length) }, () => new Promise((res, rej) => {
    const w = new Worker(fileURLToPath(import.meta.url), { workerData: { slug, draft } });
    const next = () => { const i = jobs.shift(); if (i === undefined) { w.terminate(); res(); } else w.postMessage(i); };
    w.on('error', rej);
    w.on('message', (m) => {
      if (m.ready) return next();
      const p = spec.parts[m.i], k = draft ? 2 : 1; next();
      if (m.error) { bad++; console.error(`✗ ${p.name}: ${m.error}`); return; }
      cpu.set(m.i, (cpu.get(m.i) || 0) + m.ms);
      if (!m.slab) return report(m.i, m.mesh);
      if (!pieces.has(m.i)) pieces.set(m.i, []); pieces.get(m.i)[m.slab[0]] = m.mesh; left.set(m.i, left.get(m.i) - 1);
      if (!left.get(m.i)) finishing.push(assemble(pieces.get(m.i), { ...p, tol: (p.tol ?? 0.006) * k }).then((mesh) => report(m.i, mesh), (e) => { bad++; console.error(`✗ ${p.name}: ${e.message}`); }));
    });
  })));
  await Promise.all(finishing);
  if (bad) { console.error(`${bad} part(s) failed, no file written`); process.exit(1); }
  const { writeGLB } = await import('./glb.js');
  const glb = writeGLB({ name: slug, materials: spec.materials, pivots: spec.pivots, parts: spec.parts.map((p, i) => ({ ...p, mesh: out[i] })) });
  mkdirSync(path.join(root, 'site/models'), { recursive: true });
  writeFileSync(path.join(root, 'site/models', `${slug}.glb`), glb);
  // a light copy (~10x smaller) for the opening box, which never shows the charging case
  const { MeshoptSimplifier } = await import('meshoptimizer/simplifier'); await MeshoptSimplifier.ready;
  // and a medium one for phones, where nobody can see the last hundredth of a millimetre
  const lighter = (parts, err, w) => parts.map((p) => {
    const m = out[spec.parts.indexOf(p)], [I] = MeshoptSimplifier.simplifyWithAttributes(new Uint32Array(m.index), m.position, 3, m.normal, 3, [w, w, w], null, 0, err, ['ErrorAbsolute']);
    const map = new Map(), idx = new Uint32Array(I.length); I.forEach((v, k) => { if (!map.has(v)) map.set(v, map.size); idx[k] = map.get(v); });
    const pick = (a, n) => { const o = new Float32Array(map.size * n); for (const [v, k] of map) for (let c = 0; c < n; c++) o[k * n + c] = a[v * n + c]; return o; };
    return { ...p, mesh: { position: pick(m.position, 3), normal: pick(m.normal, 3), uv: m.uv && pick(m.uv, 2), index: idx } };
  }).filter((p) => p.mesh.index.length);
  for (const [dir, parts] of [['lite', lighter(spec.parts.filter((p) => !p.noLite && !/^(case|lid)/.test(p.group || '')), 0.045, 0.35)], ['mid', lighter(spec.parts, 0.014, 0.35)]]) {
    mkdirSync(path.join(root, 'site/models', dir), { recursive: true }); const g = writeGLB({ name: slug, materials: spec.materials, pivots: spec.pivots, parts }); writeFileSync(path.join(root, 'site/models', dir, `${slug}.glb`), g);
    console.log(`site/models/${dir}/${slug}.glb  ${(g.length / 1e3).toFixed(0)} KB  ${parts.reduce((s, p) => s + p.mesh.index.length / 3, 0)} tris`);
  }
  const tris = out.reduce((s, m) => s + m.index.length / 3, 0);
  console.log(`site/models/${slug}.glb  ${(glb.length / 1e6).toFixed(2)} MB  ${tris} tris  ${((performance.now() - t0) / 1000).toFixed(1)}s`);
  process.exit(0);
}
