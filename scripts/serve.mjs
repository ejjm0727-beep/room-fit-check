// dist/를 로컬에서 띄운다. 검사와 그림 만들기에서 함께 쓴다.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
const dist = new URL('../dist/', import.meta.url);
const TYPE = { html: 'text/html; charset=utf-8', css: 'text/css', js: 'text/javascript', json: 'application/json', svg: 'image/svg+xml', png: 'image/png', xml: 'application/xml' };
export async function serve() {
  const server = createServer(async (q, r) => {
    let p = new URL(q.url, 'http://x').pathname.slice(1);
    if (!p || p.endsWith('/')) p += 'index.html';
    try { const b = await readFile(new URL(p, dist)); r.writeHead(200, { 'content-type': TYPE[p.split('.').pop()] ?? 'text/plain' }); r.end(b); } catch { r.writeHead(404); r.end(); }
  }).listen(0);
  await new Promise((r) => server.once('listening', r));
  return { base: `http://localhost:${server.address().port}/`, close: () => server.close() };
}
