// Gather exactly what the page needs into dist/ : node tools/pack.mjs
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'; import { dirname, join, relative, resolve } from 'node:path';
import { order, backdrop, entrance } from '../site/js/order.js';
const S = resolve('site'), D = resolve('dist'), files = new Set(), todo = [];
const add = (f) => { f = resolve(f); if (files.has(f)) return; if (!existsSync(f)) throw new Error('missing ' + f); files.add(f); if (f.endsWith('.js')) todo.push(f); };
for (const f of ['index.html', 'css/site.css', 'js/shell.js', 'js/home.js', `js/backdrops/${backdrop}.js`, 'js/entrances/v1.js', 'js/entrances/v2.js', 'vendor/three/LICENSE']) if (existsSync(join(S, f))) add(join(S, f)); else console.log('no', f);
for (const s of order) { for (const f of ['world.js', 'info.js', 'sound.js', 'dress.js', 'world.css']) add(join(S, 'worlds', s, f)); add(join(S, 'music', s + '.mp3')); add(join(S, 'models', s + '.glb')); add(join(S, 'models/lite', s + '.glb')); add(join(S, 'models/mid', s + '.glb')); }
while (todo.length) { const f = todo.pop(), src = readFileSync(f, 'utf8'); for (const m of src.matchAll(/(?:^|[\s;])(?:import|export)\b[^'"`;]*?from\s*['"]([^'"]+)['"]|^\s*import\s*['"]([^'"]+)['"]|import\(\s*['"]([^'"`$]+)['"]\s*\)/gm)) { const q = m[1] || m[2] || m[3];
  if (q === 'three') add(join(S, 'vendor/three/build/three.module.js')); else if (q.startsWith('three/addons/')) add(join(S, 'vendor/three/addons', q.slice(13))); else if (q.startsWith('.')) add(join(dirname(f), q)); else console.log('?', q, 'in', relative(S, f)); } }
rmSync(D, { recursive: true, force: true }); let n = 0; for (const f of files) { const t = join(D, relative(S, f)); mkdirSync(dirname(t), { recursive: true });
  if (/\.(glb|mp3)$/.test(f)) { const o = t.replace(/(glb|mp3)$/, 'js'); writeFileSync(o, `export default '${readFileSync(f).toString('base64')}';\n`); n += statSync(o).size; }
  else if (f.endsWith('kit.js')) { const a = readFileSync(f, 'utf8'), b = a.replace("const MODEL = 'glb'", "const MODEL = 'js'"); if (a === b) throw new Error('model switch not found'); writeFileSync(t, b); n += b.length; }
  else if (f.endsWith('music.js')) { const a = readFileSync(f, 'utf8'), b = a.replace("const MUSIC = 'mp3'", "const MUSIC = 'js'"); if (a === b) throw new Error('music switch not found'); writeFileSync(t, b); n += b.length; }
  else if (f.endsWith('index.html')) { const b = readFileSync(f, 'utf8').replace(/,"\.\/[^"]+":"[^"]+\?v=\w+"/g, '').replace(/\?v=\w+/g, '') /* there every version already has its own files */.replace(/rel="preload" as="fetch" crossorigin (href="[^"]*)\.glb/g, 'rel="modulepreload" $1.js'); writeFileSync(t, b); n += b.length; }
  else { cpSync(f, t); n += statSync(f).size; } }
console.log(files.size, 'files', (n / 1e6).toFixed(2), 'MB'); for (const f of [...files].sort()) console.log(' ', relative(S, f).replaceAll('\\', '/'), statSync(f).size);
