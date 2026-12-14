import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';

export function serve(server, origin, handle, allowPeer) {
  const authority = new URL(origin).host;
  server.requestTimeout = 15000;
  server.headersTimeout = 10000;
  server.on('request', async (req, res) => {
    if (req.headers.host !== authority || !/^\/(?!\/)/.test(req.url) ||
        !['POST','GET'].includes(req.method) || allowPeer && !allowPeer(req.socket.remoteAddress)) {
      return res.writeHead(403).end();
    }
    const ctrl = new AbortController();
    res.on('close', () => ctrl.abort());
    try {
      let body = '';
      if (req.method === 'POST') {
        let length = 0;
        for await (const chunk of req) {
          length += chunk.length;
          if (length > 2048) return res.writeHead(413).end();
          body += chunk.toString('utf8');
        }
      }
      const request = new Request(origin + req.url, { method: req.method, signal: ctrl.signal,
        headers: req.headers, body: body || undefined });
      const response = await handle(request, req.socket.remoteAddress, ctrl.signal);
      res.writeHead(response.status, {
        ...Object.fromEntries(response.headers), 'Cache-Control': 'no-store',
        'Referrer-Policy': 'no-referrer', 'X-Content-Type-Options': 'nosniff',
        'Cross-Origin-Resource-Policy': 'same-origin', 'X-Frame-Options': 'DENY'
      });
      await pipeline(Readable.fromWeb(response.body), res);
    } catch {
      if (!res.headersSent) res.writeHead(400).end();
      else res.destroy();
    }
  });
}
