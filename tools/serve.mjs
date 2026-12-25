// Static server for site/. `npm start` then open http://localhost:5173
import http from 'node:http'; import { readFile } from 'node:fs/promises'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '../site');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg' };
export const serve = (port = 5173) => new Promise((ok) => {
  const s = http.createServer(async (q, r) => {
    const u = decodeURIComponent(new URL(q.url, 'http://x').pathname), f = path.normalize(path.join(root, u.endsWith('/') ? u + 'index.html' : u));
    if (!f.startsWith(root)) { r.writeHead(403).end(); return; }
    try { const b = await readFile(f); r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }).end(b); } catch { r.writeHead(404).end('not found'); }
  }).listen(port, '127.0.0.1', () => ok({ port: s.address().port, close: () => s.close() }));
});
if (import.meta.url === pathToFileURL(process.argv[1]).href) { const { port } = await serve(+process.env.PORT || 5173); console.log(`http://localhost:${port}`); }
