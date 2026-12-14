// Only trust the TCP peer, never a client-provided forwarding header.
export function publicApp({ handle, now = Date.now }) {
  const peers = new Map();
  let reset = 0, resolutions = 0, streams = 0;
  const busy = () => Response.json({error:'rate'}, {
    status:429, headers:{'Retry-After':'60'}
  });
  return async (req, peer, lifetime = req.signal) => {
    const path = new URL(req.url).pathname;
    const resolve = req.method === 'POST' && path === '/api/resolve';
    const file = req.method === 'GET' && /^\/api\/file\/[a-f0-9]{36}$/.test(path);
    if (resolve || file) {
      const time = now();
      if (time >= reset) {
        reset = time + 60000;
        resolutions = 0;
        peers.clear();
      }
      let usage = peers.get(peer);
      if (!usage) {
        if (peers.size >= 1024) return busy();
        usage = {links:0, files:0};
        peers.set(peer, usage);
      }
      // Leave enough requests for a full 20-item carousel.
      if (resolve && (usage.links >= 8 || resolutions >= 24)) return busy();
      if (file && usage.files >= 60) return busy();
      if (streams >= 4) return busy();
      if (resolve) { usage.links++; resolutions++; }
      if (file) usage.files++;
      if (lifetime.aborted) return new Response('Cancelled', {status:408});
      streams++;
      // serve() aborts this signal on response close, including a completed stream.
      lifetime.addEventListener('abort', () => { streams--; }, {once:true});
    }
    const response = await handle(req);
    response.headers.set('X-Robots-Tag','noindex, nofollow, noarchive');
    return response;
  };
}
