// Loopback-only preview for Test-Sources.command. Check the selected local
// engine without requesting any post or saving a signed address in the report.
import { mkdir, writeFile } from 'node:fs/promises';
import { checkSources } from './source-check.mjs';
import { createApp } from '../server/main.mjs';
import { endpoint } from '../server/cobalt.mjs';
import { services } from '../docs/sources.js';
const { server, origin } = createApp('127.0.0.1', 8767);
server.on('error', e => { console.error(e.code); process.exitCode = 1; });
server.listen(8767, '127.0.0.1', async () => {
  console.log('Cloudload ·', origin);
  try {
    const api = endpoint();
    const { cobalt } = await (await fetch(api,{ redirect:'error',signal:AbortSignal.timeout(3000) })).json();
    if (new URL(cobalt.url).origin !== api.origin || !cobalt.version.startsWith('11.')) throw new Error('Wrong instance');
    const aliases = { bsky:'bluesky', twitch:'twitch clips' };
    const enabled = ['instagram',...services].filter(key=>cobalt.services.includes(aliases[key] || key));
    const web = await fetch(origin + '/sw.js', {redirect:'error',signal:AbortSignal.timeout(4000)});
    const shell = [...(await web.text()).matchAll(/'(\.\/[^']*)'/g)].map(m=>m[1]);
    if (!shell.length) throw new Error('Shell missing');
    const assets = await Promise.all(shell.map(async path=>{
      const resp = await fetch(new URL(path,origin), {redirect:'error',signal:AbortSignal.timeout(4000)});
      if (!resp.ok || resp.headers.get('cache-control') !== 'no-store' ||
          (path.endsWith('.js') && !resp.headers.get('content-type')?.includes('javascript'))) return false;
      return (await resp.arrayBuffer()).byteLength > 0;
    }));
    const report = { version:cobalt.version, enabled, assets: assets.length,
      available:assets.filter(Boolean).length, checkedAt:new Date().toISOString() };
    await mkdir('.local',{recursive:true,mode:0o700});
    await writeFile('.local/source-status.json',JSON.stringify(report,null,2)+'\n',{mode:0o600});
    console.log('Cloudload ·', enabled.length, 'services');
  } catch { console.warn('Local service list unavailable'); return; }
  await checkSources(origin).catch(()=>console.warn('Source check incomplete'));
});
