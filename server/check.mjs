import { setTimeout as delay } from 'node:timers/promises';
import { createServer } from 'node:net';
import { endpoint, inspect } from './cobalt.mjs';

const url = endpoint();
if (process.argv.includes('--web')) {
  for (let attempt = 0; ; attempt++) {
    const r = await fetch('http://127.0.0.1:8765/', {
      redirect: 'error', signal: AbortSignal.timeout(1000)
    }).catch(() => null);
    if (r?.ok && (await r.text()).includes('Cloudload 0.2.0 · dev.3')) break;
    if (attempt >= 24) throw new Error('Cloudload is not ready');
    await delay(200);
  }
} else if (process.argv.includes('--free')) {
  const probe = createServer();
  probe.on('error', e => {
    console.error('Порт Cobalt недоступен / Cannot bind 127.0.0.1:9000', e.code);
    process.exitCode = 1;
  });
  probe.listen(9000, '127.0.0.1', () => probe.close());
} else {
  for (let attempt = 0; ; attempt++) {
    try {
      const version = await inspect(url);
      console.log('Cobalt', version, '· Instagram ·', url.origin);
      break;
    } catch (e) {
      if (attempt >= 39 || !e.cause) {
        console.error('Сбой проверки Cobalt / Cobalt check failed', e.cause?.code || e.message);
        process.exitCode = 1;
        break;
      }
      await delay(500);
    }
  }
}
