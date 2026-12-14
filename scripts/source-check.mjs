// Opt-in smoke test for the isolated Mac preview. A local list is consumed once.
// Never store original links, credentials, captions or tunnel addresses in reports.
import { readFile, writeFile, rename } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { download } from '../docs/media.js';
import { publicationLink } from '../docs/links.js';
import { sourceClient } from '../docs/cobalt.js';
import { endpoint } from '../server/cobalt.mjs';

async function storyDiagnostic(api, url) {
  // Only run on the dedicated cookie-free, pinned, local test instance.
  // The shipping client never requests unsupported Stories.
  if (api.origin !== 'http://127.0.0.1:9001') return 'skipped';
  const res = await fetch(api,{method:'POST', redirect:'error',
    headers:{Accept:'application/json','Content-Type':'application/json'},
    body:JSON.stringify({url, alwaysProxy:true,localProcessing:'disabled'}),
    signal:AbortSignal.timeout(15000)});
  const code = (await res.json()).error?.code;
  return /^error\.api\.[\w.]{1,80}$/.test(code) ? code : 'unverified';
}

function checkFile(file, bytes) {
  const audio = file.blob.type.startsWith('audio/');
  const maps = audio ? ['-map','0:a:0'] : ['-map','0:v:0','-map','0:a:0?'];
  const ffmpeg = '.local/cobalt/api/node_modules/ffmpeg-static/ffmpeg';
  const result = spawnSync(ffmpeg,['-nostdin','-v','error','-xerror','-i','pipe:0',...maps,'-f','null','-'],
    {input:bytes,stdio:['pipe','ignore','ignore'],timeout:90000});
  // Some valid MP4s require seeking. Record pipe failures separately from stream integrity.
  return {mime:file.blob.type, bytes:bytes.length, sha256:createHash('sha256').update(bytes).digest('hex'),
    decodedFromPipe:result.status===0};
}

export async function checkSources(origin) {
  if (origin !== 'http://127.0.0.1:8767') return;
  const src = '.local/source-checks.txt', used = '.local/source-checks.used';
  try { await rename(src,used); } catch (e) { if (e.code === 'ENOENT') return; throw e; }
  const rows = [];
  const client = sourceClient({origin,request:(url,init)=>{
    init.headers.set('Origin',origin);
    return fetch(url,init);
  }});
  for (const raw of (await readFile(used,'utf8')).trim().split(/\s+/).slice(0,10)) {
    const row = {sample:rows.length+1, files:[]};
    rows.push(row);
    try {
      const publication = publicationLink(raw);
      row.service = publication?.service || 'direct';
      row.kind = publication?.kind || 'direct';
      if (publication?.kind === 'story') {
        row.result = await storyDiagnostic(endpoint(), publication.href);
      } else {
        const signal = AbortSignal.timeout(150000);
        const nasa = !publication && new URL(raw).origin === 'https://svs.gsfc.nasa.gov';
        if (!publication && !nasa) throw new Error('invalid');
        const readers = nasa ? [onProgress=>download(raw,{signal,onProgress,
          request:(url,init)=>fetch(url,{...init,redirect:'error'})})] : await client(publication,signal);
        for (const read of readers) {
          let progress = 0;
          const file = await read(n=>progress=n);
          const bytes = Buffer.from(await file.blob.arrayBuffer());
          if (!bytes.length || progress !== bytes.length) throw new Error('invalid');
          row.files.push(checkFile(file,bytes));
        }
        row.result = row.files.every(f=>f.decodedFromPipe) ? 'decoded' : 'received';
      }
    } catch(e) {
      row.result = e.code || e.name;
      if (/^(?:error\.api\.[\w.]{1,80}|(?:HTTP )?\d{3})$/.test(e.status)) row.detail = e.status;
    }
    console.log('CHECK',row.sample,row.service,row.kind,row.result,row.files.length);
    await writeFile('.local/source-results.json', JSON.stringify(rows,null,2)+'\n',{mode:0o600});
  }
}
