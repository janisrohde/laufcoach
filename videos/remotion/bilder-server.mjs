// Nur lokal: liefert public/uebungen an Remotion (node bilder-server.mjs)
import http from 'node:http'; import { createReadStream, existsSync } from 'node:fs'; import path from 'node:path';
const root = path.resolve('public');
http.createServer((q, r) => {
  const p = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  if (!p.startsWith(root) || !existsSync(p)) { r.writeHead(404, { 'access-control-allow-origin': '*' }); return r.end(); }
  r.writeHead(200, { 'access-control-allow-origin': '*', 'cache-control': 'no-store', 'content-type': p.endsWith('.png') ? 'image/png' : 'application/json' });
  createReadStream(p).pipe(r);
}).listen(4599, '127.0.0.1', () => console.log('bereit'));
