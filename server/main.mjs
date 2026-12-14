import http from 'node:http';
import https from 'node:https';
import { pathToFileURL } from 'node:url';
import { randomInt } from 'node:crypto';
import { serve } from './http.mjs';
import { gateway } from './gateway.mjs';
import { localIP, tlsFiles, isPrivate } from './lan.mjs';

export function createApp(host, port, tls, cobalt) {
  const origin = (tls ? 'https://' : 'http://') + host + ':' + port;
  const pin = tls ? String(randomInt(10000000, 100000000)) : null;
  const handle = gateway({ origin, pin, cobalt });
  const server = tls ? https.createServer(tls) : http.createServer();
  serve(server, origin, handle, tls ? isPrivate : null);
  return { server, origin, pin };
}

function listen(host, port, tls) {
  const { server, origin, pin } = createApp(host, port, tls);
  server.on('error', e => { console.error(origin, e.code); process.exit(1); });
  server.listen(port, host, () => {
    console.log('Cloudload ·', origin, pin ? '· Код iPhone / Pairing code ' + pin : '· Ctrl+C ⏹');
  });
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv[2] !== '--lan-only') listen('127.0.0.1', 8765);
  if (['--lan','--lan-only'].includes(process.argv[2])) {
    const ip = localIP(process.argv[3]);
    listen(ip, 8766, tlsFiles(ip));
  }
}
