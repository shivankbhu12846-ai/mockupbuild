// Local test server: serves site/ and runs the Netlify Function against a local Blobs server.
// Usage: node test/server.mjs [port]
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BlobsServer } from '@netlify/blobs/server';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = Number(process.argv[2] || 8888);
const dir = fs.mkdtempSync('/tmp/vie-blobs-');
// The local Blobs server checks If-Match and writes in two async steps, so it is not atomic.
// Netlify's hosted Blobs is. Queue writes here so local tests behave like production.
const origPut = BlobsServer.prototype.put;
let q = Promise.resolve();
BlobsServer.prototype.put = function (req) { const r = q.then(() => origPut.call(this, req)); q = r.catch(() => {}); return r; };
const blobs = new BlobsServer({ directory: dir, token: 'local', port: port + 1 });
await blobs.start();
globalThis.__VIE_BLOBS__ = { edgeURL: `http://localhost:${port + 1}`, token: 'local', siteID: 'local' };
const { default: handler } = await import(path.join(ROOT, 'netlify/functions/api.mjs'));

http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${port}`);
  if (url.pathname.startsWith('/api/')) {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const body = chunks.length ? Buffer.concat(chunks) : undefined;
    const r = await handler(new Request(url, { method: req.method, headers: req.headers, body: req.method === 'GET' ? undefined : body }));
    res.writeHead(r.status, Object.fromEntries(r.headers));
    res.end(Buffer.from(await r.arrayBuffer()));
    return;
  }
  const f = path.join(ROOT, 'site', url.pathname === '/' ? 'index.html' : url.pathname);
  if (!f.startsWith(path.join(ROOT, 'site')) || !fs.existsSync(f)) { res.writeHead(404); res.end('404'); return; }
  res.writeHead(200, { 'content-type': f.endsWith('.html') ? 'text/html; charset=utf-8' : 'application/octet-stream' });
  res.end(fs.readFileSync(f));
}).listen(port, () => console.log(`http://localhost:${port}  (blobs in ${dir})`));
