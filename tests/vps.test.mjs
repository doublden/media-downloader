import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { Duplex } from 'node:stream';
import { once } from 'node:events';
import { serve } from '../server/http.mjs';
import { privateApp } from '../server/access.mjs';
import { gateway } from '../server/gateway.mjs';
import { instagramClient } from '../docs/cobalt.js';
import { instagramLink } from '../docs/media.js';

const ip='192.0.2.1', origin='https://'+ip;
const code=randomBytes(12).toString('hex');
const request = (path, init) => new Request(origin+path,init);
const login=(value, from=origin)=>request('/login',{
  method:'POST',headers:{Origin:from,'Content-Type':'application/x-www-form-urlencoded'},body:'code='+value
});
const session = async handle => {
  const response=await handle(login(code.match(/.{4}/g).join('-')));
  assert.equal(response.status,303);
  const set=response.headers.get('Set-Cookie');
  assert.ok(!set.includes(code));
  assert.match(set,/^__Host-cloudload=.*Path=\/; Secure; HttpOnly; SameSite=Strict;/);
  return set.split(';')[0];
};
test('VPS refuses insecure or incomplete settings', () => {
  for (const bad of [{origin:'http://'+ip,code},{origin,code:''},{origin:origin+'/',code}]) {
    assert.throws(()=>privateApp(bad));
  }
});
test('No access to the app or API without a valid cookie, including after expiry',async()=>{
  let time=Date.now();
  const app=privateApp({origin,code,now:()=>time,handle:gateway({origin,cobalt:{}})});
  const html=await (await app(request('/'))).text();
  assert.match(html,/action="\/login"/);
  assert.ok(!html.includes(code));
  const cookie=await session(app);
  for(const path of ['/api/file/'+ 'a'.repeat(36),'/app.js','/api/resolve','/tunnel?id=1','/sw.js']){
    assert.equal((await app(request(path))).status,401);
  }
  const protectedHome = value => app(request('/',{headers:{cookie:value}})).then(r=>r.text());
  assert.match(await protectedHome(cookie),/Cloudload 0\.2\.0/);
  assert.match(await protectedHome(cookie+'x'),/\/login/);
  assert.equal((await app(login(code,'https://other.example'))).status,403);
  time+=31*86400*1000;
  assert.match(await protectedHome(cookie),/\/login/);
});
test('Incorrect access codes are throttled', async()=>{
  let time=Date.now();
  const app=privateApp({origin,code,now:()=>time});
  for(let n=0;n<10;n++)assert.equal((await app(login('invalid'))).status,401);
  assert.equal((await app(login(code))).status,429);
  time+=60001;
  await session(app);
});
test('VPS signs in through the HTTP parser and enforces the exact public Host',async()=>{
  const server=createServer();
  serve(server,origin,privateApp({origin,code,handle:gateway({origin,cobalt:{}})}));
  const result=async(host)=>{
    const response=[];
    const sock=new Duplex({read(){},write(chunk,enc,cb){response.push(chunk);cb()}});
    const done=once(sock,'finish');
    server.emit('connection',sock);
    const body='code='+code;
    sock.push(['POST /login HTTP/1.1','Host: '+host,'Connection: close','Origin: '+origin,
      'Content-Type: application/x-www-form-urlencoded','Content-Length: '+body.length,'',body].join('\r\n'));
    await done; sock.destroy();
    return Buffer.concat(response).toString();
  };
  assert.match(await result('other.example'),/^HTTP\/1.1 403/);
  const answer=await result(ip);
  assert.match(answer,/^HTTP\/1.1 303/);
  assert.match(answer,/set-cookie: __Host-cloudload=/i);
  assert.match(answer,/cache-control: no-store/i);
});
test('Instagram requests use only same-origin credentials for both resolve and stream', async()=>{
  const png=await readFile(new URL('../docs/icons/192.png',import.meta.url));
  const fileID='f'.repeat(36);
  const app=privateApp({origin,code,handle:gateway({origin,cobalt:{
    resolve:async()=>[{id:fileID,type:'photo'}],
    open:async id=>{assert.equal(id,fileID);return new Response(png,{headers:{'content-type':'image/png'}})}
  }})});
  const cookie=await session(app);
  const client=instagramClient({origin,request:async(url,init)=>{
    assert.equal(init.credentials,'same-origin');
    assert.equal(init.mode,'same-origin');
    assert.equal(new URL(url).origin,origin);
    init.headers.set('Origin',origin);init.headers.set('Cookie',cookie);
    return app(new Request(url,init));
  }});
  const [load]=await client(instagramLink('https://www.instagram.com/p/example/'),new AbortController().signal);
  const {blob}=await load(()=>{});
  assert.deepEqual(Buffer.from(await blob.arrayBuffer()),png);
});
