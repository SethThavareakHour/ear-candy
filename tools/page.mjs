// Photograph the live page as a visitor sees it: node tools/page.mjs [--phone] [--at box,end@0.2,#slug@0.2] [--wait 3500]
import { chromium } from 'playwright-core'; import { mkdirSync } from 'node:fs'; import { serve } from './serve.mjs';
const a = process.argv.slice(2), opt = (k, d) => { const i = a.indexOf('--' + k); return i < 0 ? d : a[i + 1]?.startsWith('--') || a[i + 1] === undefined ? true : a[i + 1]; };
mkdirSync('shots/page', { recursive: true }); const phone = opt('phone'), [w, h] = phone ? [390, 844] : String(opt('size', '1440x900')).split('x').map(Number);
const srv = await serve(0), b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--force_high_performance_gpu'] });
const pg = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: phone ? 2 : 1, hasTouch: !!phone, isMobile: !!phone }); const errs = new Set();
pg.on('console', (m) => ['error', 'warning'].includes(m.type()) && !/GPU stall|GL Driver/.test(m.text()) && errs.add(m.text().slice(0, 600))); pg.on('pageerror', (e) => errs.add('pageerror ' + e.message)); pg.on('response', (r) => r.status() >= 400 && errs.add(r.status() + ' ' + r.url()));
await pg.goto(`http://127.0.0.1:${srv.port}/`); await pg.waitForFunction('window.__ready'); 
for (const at of String(opt('at', 'box')).split(',')) {
  if (at.startsWith('#')) { const [s, p] = at.slice(1).split('@'); await pg.evaluate(([s, p]) => { const e = document.getElementById(s); scrollTo(0, e.offsetTop + p * (e.offsetHeight - innerHeight)); }, [s, +(p ?? 0.2)]); }
  else if (at.startsWith('end')) await pg.evaluate((q) => { const e = document.getElementById('end'); __shell.slugs.forEach((s) => __shell.seen.add(s)); scrollTo(0, e.offsetTop + q * (e.offsetHeight - innerHeight)); }, +(at.split('@')[1] ?? 0.2)); else if (at.startsWith('y')) await pg.evaluate((k) => scrollTo(0, k * innerHeight), +at.slice(1));
  await pg.waitForTimeout(+opt('wait', 3500)); const f = `shots/page/${phone ? 'phone' : 'wide'}-${at.replace(/\W+/g, '_')}.png`; await pg.screenshot({ path: f }); console.log(f);
}
for (const e of errs) console.log('⚠', e); await b.close(); srv.close(); process.exit(0);
