import { readFile } from 'node:fs/promises';
import { createCobalt, Fault } from './cobalt.mjs';

const assets = new Map([
  ['/', 'text/html; charset=utf-8'], ['/index.html', 'text/html; charset=utf-8'],
  ['/manifest.webmanifest', 'application/manifest+json'], ['/style.css', 'text/css'],
  ...['192','512','apple'].map(x => ['/icons/' + x + '.png', 'image/png']),
  ...['app','cobalt','storage','strings','media','sw','export','batch','links','sources','extra-media'].map(x => ['/' + x + '.js', 'text/javascript'])
]);

export function gateway({ origin, pin, cobalt = createCobalt() }) {
  let misses = 0, reset = 0;
  return async function handle(req) {
    try {
      const url = new URL(req.url);
      const { pathname } = url;
      const h = req.headers;
      if (url.origin !== origin || (h.has('origin') && h.get('origin') !== origin) ||
          h.get('sec-fetch-site') === 'cross-site' && h.get('sec-fetch-mode') !== 'navigate') {
        throw new Fault('forbidden', 403);
      }
      if (req.method === 'GET' && assets.has(pathname)) {
        const file = pathname === '/' ? '/index.html' : pathname;
        const bytes = await readFile(new URL('../docs' + file, import.meta.url));
        return new Response(bytes, { headers: {
          'Content-Type': assets.get(pathname), 'Content-Length': String(bytes.length)
        } });
      }
      if (!pathname.startsWith('/api/') || url.search) throw new Fault('missing', 404);
      if (h.get('x-cloudload') !== '1' || (req.method === 'POST' && h.get('origin') !== origin)) {
        throw new Fault('forbidden', 403);
      }
      if (pin) {
        if (Date.now() >= reset) { misses = 0; reset = Date.now() + 60000; }
        if (misses >= 5) throw new Fault('rate', 429);
        if (h.get('x-cloudload-pair') !== pin) {
          if (h.has('x-cloudload-pair')) misses++;
          throw new Fault('pair', 401);
        }
      }
      if (req.method === 'POST' && pathname === '/api/resolve') {
        if (h.get('content-type') !== 'application/json') throw new Fault('invalid', 415);
        const body = await req.json().catch(() => null);
        const files = await cobalt.resolve(body?.url, req.signal);
        return Response.json({ files });
      }
      const id = /^\/api\/file\/([a-f0-9]{36})$/.exec(pathname)?.[1];
      if (req.method === 'GET' && id) return await cobalt.open(id, req.signal);
      throw new Fault('missing', 404);
    } catch (e) {
      const fault = e instanceof Fault ? e : new Fault('protocol');
      return Response.json({ error: fault.message, detail: fault.detail }, { status: fault.status });
    }
  };
}
