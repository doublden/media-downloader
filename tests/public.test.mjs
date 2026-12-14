import test from 'node:test';
import assert from 'node:assert/strict';
import { publicApp } from '../server/public.mjs';
import { gateway } from '../server/gateway.mjs';
import { createCobalt } from '../server/cobalt.mjs';
const origin = 'https://192.0.2.1';
const peer = '192.0.2.2';
const options = {
  method:'POST', headers:{Origin:origin, 'Content-Type':'application/json','X-Cloudload':'1'},
  body:JSON.stringify({url:'https://www.instagram.com/reel/test/'})
};
const post = () => new Request(origin+'/api/resolve',options);

test('open page, no login or session, closed upstream, origin checks preserved', async()=>{
  const cobalt = createCobalt({request:async()=>Response.json({status:'tunnel',url:'http://127.0.0.1:9000/tunnel?id=abc'})});
  const handle=publicApp({handle:gateway({origin,cobalt})});
  const get = path => handle(new Request(origin+path),peer);
  const home = await get('/');
  assert.match(await home.text(),/Cloudload 0\.2\.0/);
  assert.equal(home.headers.get('set-cookie'),null);
  assert.match(home.headers.get('x-robots-tag'),/noindex/);
  for(const path of ['/login','/tunnel?id=abc','/deploy/public.enabled','/private/code']) assert.equal((await get(path)).status,404);
  const invalid = post(); invalid.headers.set('Origin','https://example.org');
  assert.equal((await handle(invalid, peer)).status,403);
  const probe = await handle(new Request(origin+'/api/file/'+'0'.repeat(36),{headers:{'X-Cloudload':'1',Origin:origin}}),peer);
  assert.equal(probe.status,410);
  const data=await (await handle(post(),peer)).json();
  assert.deepEqual(Object.keys(data.files[0]).sort(),['id','type']);
});
test('limit simultaneous API streams and release on disconnect',async()=>{
  const gate=publicApp({handle:()=>new Response('ok')});
  const pipes=[];
  for(let i=0;i<4;i++){
    const abort = new AbortController();pipes.push(abort);
    assert.equal((await gate(post(),peer,abort.signal)).status,200);
  }
  assert.equal((await gate(post(),peer)).status,429);
  pipes[0].abort();
  assert.equal((await gate(post(),peer)).status,200);
});
test('per-IP rate limit ignores forwarded addresses, global budget resets with the minute',async()=>{
  let clock=0;
  const gate=publicApp({handle:()=>new Response('ok'),now:()=>clock});
  async function send(ip) {
    const req=post(), ctrl=new AbortController();
    req.headers.set('X-Forwarded-For',String(Math.random()));
    const r=await gate(req,ip,ctrl.signal);
    ctrl.abort();return r.status;
  }
  for(let i=0;i<3;i++){
    for(let k=0;k<8;k++)assert.equal(await send('192.0.2.'+i),200);
    assert.equal(await send('192.0.2.'+i),429);
  }
  assert.equal(await send('192.0.2.99'),429);
  clock=60001;
  assert.equal(await send('192.0.2.99'),200);
});
