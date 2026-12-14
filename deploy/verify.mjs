// Called inside the web container. Verify the public IP certificate on the local listener.
import { request } from 'node:https';
import { checkServerIdentity } from 'node:tls';
import { existsSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { endpoint, inspect } from '../server/cobalt.mjs';

const ip = readFileSync('/run/cloudload/ipv4','utf8').trim();
const origin = 'https://' + ip;
const isPublic = existsSync(new URL('./public.enabled', import.meta.url));

async function call(path, { body, type, cookie } = {}) {
  const headers = { Host: ip, Origin: origin, 'X-Cloudload':'1', Connection: 'close' };
  if (cookie) headers.Cookie = cookie;
  if (body) {
    headers['Content-Type'] = type || 'application/json';
    headers['Content-Length'] = String(Buffer.byteLength(body));
  }
  return new Promise((resolve, reject) => {
    const req = request({
      host:'127.0.0.1', port:8443, method:body ? 'POST':'GET', path, headers,
      checkServerIdentity: (_, cert) => checkServerIdentity(ip, cert),
      signal:AbortSignal.timeout(120000)
    }, resolve);
    req.on('error',reject);
    req.end(body);
  });
}
async function bodyOf(r) {
  let data = '';
  for await (const chunk of r) {
    data += chunk;
    if (data.length > 128000) throw Error('response too large');
  }
  return data;
}
const check = (ok,msg) => { if (!ok) throw Error(msg); };
let cookie;
if (isPublic) {
  const missing = await call('/api/file/'+'0'.repeat(36));
  check(missing.statusCode === 410 && JSON.parse(await bodyOf(missing)).error === 'expired', 'public API check failed');
} else {
  const code = readFileSync('/run/cloudload/code','utf8').trim();
  const anon = await call('/api/resolve',{body:'{}'});
  check(anon.statusCode === 401 && JSON.parse(await bodyOf(anon)).error === 'signin', 'private API check failed');
  const login = await call('/login',{body:'code='+code,type:'application/x-www-form-urlencoded'});
  cookie = login.headers['set-cookie']?.[0].split(';')[0];
  login.resume();
  check(login.statusCode === 303 && cookie, 'sign in failed');
}
const home = await call('/',{cookie});
check(home.statusCode === 200 && (await bodyOf(home)).includes('Cloudload 0.2.0'), 'app missing');
const version = await inspect(endpoint());
console.log('CHECK HTTPS=ok '+(isPublic ? 'public' : 'private')+'=ok Cobalt='+version);
if (process.argv.includes('--media')) {
  for (const [i, url] of process.argv.slice(3).entries()) {
    const sample = i + 1;
    try {
      const result = await call('/api/resolve',{cookie,body:JSON.stringify({url})});
      const data = JSON.parse(await bodyOf(result));
      if (result.statusCode !== 200) {
        console.log('SAMPLE', sample, result.statusCode, data.error, data.detail || '-');
        continue;
      }
      const id = data.files[0].id;
      check(/^[a-f0-9]{36}$/.test(id),'invalid file ticket');
      const media = await call('/api/file/'+id,{cookie});
      if (media.statusCode !== 200) {
        const failure = JSON.parse(await bodyOf(media));
        console.log('SAMPLE',sample,media.statusCode,failure.error,failure.detail || '-');
        continue;
      }
      let bytes = 0, start = Buffer.alloc(0);
      const hash = createHash('sha256');
      for await (const chunk of media) {
        if (start.length < 32) start = Buffer.concat([start,chunk.subarray(0,32)]);
        hash.update(chunk);
        bytes += chunk.length;
      }
      const expected = Number(media.headers['content-length']);
      check(bytes > 1000 && (!expected || bytes === expected),'truncated');
      const kind = start.toString('ascii',4,8)==='ftyp' ? 'MP4' :
        start[0]===255 && start[1]===216 ? 'JPEG' :
        start.toString('ascii',1,4)==='PNG' ? 'PNG' :
        start.toString('ascii',8,12)==='WEBP' ? 'WebP' : 'unknown';
      check(kind !== 'unknown' && (!url.includes('/reel/') || kind === 'MP4'),'wrong media type');
      console.log('SAMPLE',sample,kind,'bytes='+bytes,'items='+data.files.length,'sha256='+hash.digest('hex'));
    } catch (err) {
      console.log('SAMPLE',sample,'failed',err.name,err.code||'stream');
    }
  }
}
