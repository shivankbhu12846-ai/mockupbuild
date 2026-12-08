// Netlify Function: shared data for the VIE Innovate prototype.
// Storage: Netlify Blobs (one JSON state document + one blob per uploaded image).
import { getStore } from '@netlify/blobs';
import { applyAction, emptyState } from './reducer.mjs';

const KEY = 'state-v1';
const store = () => {
  const o = globalThis.__VIE_BLOBS__; // set by the local test server only
  return getStore(o ? { ...o, name: 'vie' } : { name: 'vie', consistency: 'strong' });
};
const json = (o, status = 200) =>
  new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export default async (req) => {
  const url = new URL(req.url);
  const path = url.pathname.replace(/^\/api/, '').replace(/\/$/, '');
  try {
    const st = store();

    if (req.method === 'GET' && path === '/state') {
      const r = await st.getWithMetadata(KEY, { type: 'json' });
      const s = r ? r.data : emptyState();
      const since = url.searchParams.get('v');
      if (since !== null && Number(since) === s.v) return json({ same: true, v: s.v });
      return json({ state: s });
    }

    if (req.method === 'POST' && path === '/action') {
      const len = Number(req.headers.get('content-length') || 0);
      if (len > 20000) return json({ error: 'too large' }, 413);
      const body = await req.json();
      // optimistic concurrency: re-read and retry if someone else wrote in between
      for (let k = 0; k < 8; k++) {
        const r = await st.getWithMetadata(KEY, { type: 'json' });
        const s = applyAction(r ? r.data : emptyState(), body.action);
        const w = r ? await st.setJSON(KEY, s, { onlyIfMatch: r.etag }) : await st.setJSON(KEY, s, { onlyIfNew: true });
        if (w.modified) return json({ state: s });
        await sleep(40 + Math.random() * 160);
      }
      return json({ error: 'busy, please retry' }, 503);
    }

    if (req.method === 'POST' && path === '/img') {
      const ct = (req.headers.get('content-type') || '').split(';')[0];
      if (!/^image\/(jpeg|png|webp)$/.test(ct)) return json({ error: 'unsupported type' }, 415);
      const buf = await req.arrayBuffer();
      if (buf.byteLength > 700000) return json({ error: 'image too large' }, 413);
      const id = 'im' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
      await st.set('img/' + id, buf, { metadata: { ct } });
      return json({ id });
    }

    if (req.method === 'GET' && path.startsWith('/img/')) {
      const id = path.slice(5);
      if (!/^\w{1,48}$/.test(id)) return json({ error: 'bad id' }, 400);
      const r = await st.getWithMetadata('img/' + id, { type: 'arrayBuffer' });
      if (!r) return new Response('not found', { status: 404 });
      return new Response(r.data, { headers: { 'content-type': r.metadata.ct || 'image/jpeg', 'cache-control': 'public, max-age=31536000, immutable' } });
    }

    return json({ error: 'not found' }, 404);
  } catch (e) {
    return json({ error: String((e && e.message) || e) }, e && e.invalid ? 400 : 500);
  }
};

export const config = { path: '/api/*' };
