// Static server for dist/site. As a script: node tools/serve.mjs [port]
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, normalize } from 'node:path';
const dir = new URL('../dist/site', import.meta.url).pathname, T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.mp4': 'video/mp4' };
export const serve = (port = 0) => new Promise((ok) => { const s = createServer(async (q, r) => { const p = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)).replace(/\/$/, '/index.html'); try { if (p.includes('..')) throw 0; const b = await readFile(dir + p); const type = { 'content-type': T[extname(p)] || 'application/octet-stream', 'accept-ranges': 'bytes' }, m = /bytes=(\d+)-(\d*)/.exec(q.headers.range || ''); // iPhones will not play video without ranges
  if (m) { const a = +m[1], z = m[2] ? Math.min(+m[2], b.length - 1) : b.length - 1; r.writeHead(206, { ...type, 'content-range': `bytes ${a}-${z}/${b.length}`, 'content-length': z - a + 1 }); r.end(b.subarray(a, z + 1)); } else { r.writeHead(200, { ...type, 'content-length': b.length }); r.end(b); } } catch { r.writeHead(404); r.end('Not found'); } }); s.listen(port, '127.0.0.1', () => ok({ url: `http://127.0.0.1:${s.address().port}`, close: () => s.close() })); });
if (process.argv[1]?.endsWith('serve.mjs')) console.log((await serve(+process.argv[2] || 8080)).url);
