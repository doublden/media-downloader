// Resolve the two upstream YouTube tests, without following media URLs or saving videos.
import { endpoint, inspect } from '../server/cobalt.mjs';
import { mkdir, writeFile } from 'node:fs/promises';
const api = endpoint();
const result = { version: await inspect(api), checkedAt: new Date().toISOString() };
const examples = {
  youtube: 'https://www.youtube.com/watch?v=vPwaXytZcgI',
  shorts: 'https://www.youtube.com/shorts/r5FpeOJItbw'
};
for (const [kind, url] of Object.entries(examples)) {
  try {
    const response = await fetch(api, { method: 'POST', redirect: 'error', signal: AbortSignal.timeout(30000),
      headers:{ Accept:'application/json','Content-Type':'application/json' },
      body: JSON.stringify({ url, localProcessing: 'disabled', alwaysProxy: true }) });
    const data = await response.json();
    result[kind] = { http: response.status, status: data.status, code: data.error?.code };
  } catch (e) { result[kind] = { error: e.cause?.code || e.name }; }
  console.log(kind, result[kind]);
}
await mkdir('.local', {recursive:true});
await writeFile('.local/youtube-probe.json',JSON.stringify(result,null,2) + '\n',{mode:0o600});
