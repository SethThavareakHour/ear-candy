// Look at your work.
//   node tools/shoot.mjs model <slug> [--group bud] [--views front,back,side,top,q1,q2] [--zoom 1] [--bg #cfd3d8] [--raw]
//   node tools/shoot.mjs world <slug> [--p 0.02,0.22,0.52,0.84] [--size 1440x900 | --phone] [--t 4] [--yaw 0] [--tap] [--level 0] [--notext] [--sheet] [--cost]
// Writes PNGs to shots/<slug>/ and prints their paths, console errors and timings.
import { chromium } from 'playwright-core'; import { mkdirSync } from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import sharp from 'sharp'; import { serve } from './serve.mjs';
const [mode, slug, ...rest] = process.argv.slice(2), opt = (k, d) => { const i = rest.indexOf('--' + k); return i < 0 ? d : rest[i + 1]?.startsWith('--') || rest[i + 1] === undefined ? true : rest[i + 1]; };
if (!slug) { console.error('usage: node tools/shoot.mjs model|world <slug> [options]'); process.exit(1); }
const here = path.dirname(fileURLToPath(import.meta.url)), out = path.join(here, '../shots', slug); mkdirSync(out, { recursive: true });
const srv = await serve(0), b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--hide-scrollbars'] });
const [w, h] = (opt('phone') ? '390x844' : String(opt('size', mode === 'model' ? '900x900' : '1440x900'))).split('x').map(Number);
const pg = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: opt('phone') ? 2 : 1 }), errs = [];
pg.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|GL Driver Message/.test(m.text())) errs.push(`${m.type()}: ${m.text()}`.slice(0, 1500)); }); pg.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
pg.on('requestfailed', (r) => errs.push('failed: ' + r.url())); pg.setDefaultTimeout(55000);
let code = 0; const files = [];
try {
  if (mode === 'model') {
    await pg.goto(`http://127.0.0.1:${srv.port}/model.html?slug=${slug}&raw=${opt('raw') ? 1 : ''}&bg=${encodeURIComponent(opt('bg', '#cfd3d8'))}`); await pg.waitForFunction('window.__ready || window.__fail'); const f = await pg.evaluate('window.__fail'); if (f) throw new Error(f);
    console.log(await pg.evaluate(() => window.__info));
    for (const v of String(opt('views', 'front,back,side,top,q1,q2')).split(',')) { await pg.evaluate(([v, g, z]) => window.__view(v, g, z), [v, opt('group', ''), +opt('zoom', 1)]); const f = path.join(out, `model-${opt('group', 'all').replace(/\W/g, '_')}-${v}.png`); await pg.screenshot({ path: f }); files.push(f); }
  } else {
    await pg.goto(`http://127.0.0.1:${srv.port}/?manual`); await pg.waitForFunction('window.__ready');
    for (const p of String(opt('p', '0.02,0.22,0.52,0.84')).split(',').map(Number)) {
      await pg.evaluate(([s, p, o]) => window.__show(s, p, o), [slug, p, { t: +opt('t', 4), yaw: +opt('yaw', 0), pitch: +opt('pitch', 0), tap: !!opt('tap', false), level: +opt('level', 0), text: !opt('notext', false) }]);
      await pg.waitForTimeout(250); const f = path.join(out, `${opt('phone') ? 'phone' : 'wide'}-p${p}${opt('tap') ? '-tap' : ''}${opt('yaw') ? '-y' + opt('yaw') : ''}.png`); await pg.screenshot({ path: f }); files.push(f);
      if (opt('cost')) console.log(`p ${p}`, JSON.stringify(await pg.evaluate(([s, p]) => window.__cost(s, p), [slug, p])));
    }
  }
  if (files.length > 1 && (opt('sheet') || mode === 'model')) {
    const cols = Math.min(files.length, opt('phone') ? 4 : mode === 'model' ? 3 : 2), k = opt('phone') ? 0.5 : mode === 'model' ? 0.6 : 0.6, W = Math.round(w * k * (opt('phone') ? 2 : 1) * (opt('phone') ? 0.5 : 1)), H = Math.round((W * h) / w), rows = Math.ceil(files.length / cols);
    const tiles = await Promise.all(files.map(async (f, i) => ({ input: await sharp(f).resize(W, H).toBuffer(), left: (i % cols) * (W + 6), top: Math.floor(i / cols) * (H + 6) })));
    const f = path.join(out, `sheet-${mode}${opt('phone') ? '-phone' : ''}${opt('group') ? '-' + String(opt('group')).replace(/\W/g, '_') : ''}.png`); await sharp({ create: { width: cols * (W + 6) - 6, height: rows * (H + 6) - 6, channels: 3, background: '#fff' } }).composite(tiles).png().toFile(f); console.log('sheet', f);
  }
  for (const f of files) console.log(f);
} catch (e) { code = 1; console.error('✗', e.message); }
for (const e of [...new Set(errs)].slice(0, 12)) console.log('⚠', e);
await b.close(); srv.close(); process.exit(code);
